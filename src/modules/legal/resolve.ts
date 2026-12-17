import type { Lang } from "@/lib/i18n";
import { safeLinkHref, slugify } from "@/lib/utils";
import { isTokenKey, policyTitle, ZONES_TOKEN, type PolicySlug, type TokenKey } from "./meta";
import { overrideText, type LegalSettings } from "./settings";
import type { DefBlock, PolicyDef, Profile } from "./content/dsl";
import type { TokenValues } from "./tokens";

/**
 * Policy text pipeline (pure, client-safe, unit-tested):
 *
 *   default content (./content, EN+UR)  ─ selectDefault ─┐
 *   owner override (markdown-like text) ─ parseMarkdown ─┴→ SourceDoc ─ resolveDoc(values) → resolved blocks → React
 *
 * Text rules, the same for defaults and overrides:
 *  - `{token}` is replaced by its live value (./tokens.ts). Values are inserted as text nodes after the markup is
 *    parsed, so a store name can never inject markup.
 *  - A line (paragraph line, list item, heading) that needs a missing token is dropped, never shown with a gap or a
 *    raw token. `[[ … ]]` marks an optional part: only that part is dropped when its token is missing.
 *  - Unknown tokens count as missing (the admin save rejects them in the first place).
 *  - Markup: `## Section`, `### Sub-heading`, `- item`, `1. item`, blank line = new paragraph, `**bold**`,
 *    `[label](https://… | /path | mailto: | tel:)`. A paragraph that is only `{deliveryZones}` is the zones table.
 */

/* ───────────── types ───────────── */

export type Inline =
  | { k: "text"; v: string }
  | { k: "br" }
  | { k: "strong"; c: Inline[] }
  | { k: "link"; href: string; external: boolean; c: Inline[] }
  | { k: "token"; key: TokenKey; v: string };

export type RBlock = { k: "p"; c: Inline[] } | { k: "ul" | "ol"; items: Inline[][] } | { k: "h3"; c: Inline[] } | { k: "zones" };

export interface RSection {
  id: string;
  title: Inline[];
  titleText: string;
  blocks: RBlock[];
}

export type SBlock = { k: "p"; text: string } | { k: "ul" | "ol"; items: string[] } | { k: "h3"; text: string } | { k: "zones" };
export interface SSection {
  id?: string;
  title: string;
  blocks: SBlock[];
}
export interface SourceDoc {
  intro: SBlock[];
  sections: SSection[];
}

export interface ResolvedPolicy {
  slug: PolicySlug;
  /** page language (h1, labels) */
  lang: Lang;
  /** language of the body text: differs from `lang` only when the owner wrote custom text in the other language only */
  contentLang: Lang;
  /** owner text instead of the default */
  custom: boolean;
  title: string;
  summary: string;
  effectiveDate: string;
  intro: RBlock[];
  sections: RSection[];
}

/* ───────────── token lines ───────────── */

const TOKEN_RE = /\{([A-Za-z][A-Za-z0-9]*)\}/g;
const OPTIONAL_RE = /\[\[([\s\S]*?)\]\]/g;
const INLINE_RE = /\*\*([^*\n]+?)\*\*|\[([^\]\n]+)\]\(([^)\s]+)\)|\{([A-Za-z][A-Za-z0-9]*)\}/g;

function value(values: TokenValues, key: string): string {
  return isTokenKey(key) ? (values[key] ?? "").trim() : "";
}

function hasMissing(text: string, values: TokenValues): boolean {
  for (const m of text.matchAll(TOKEN_RE)) if (!value(values, m[1])) return true;
  return false;
}

/** Spaces / punctuation left behind by a removed optional part: "us  , or" → "us, or"; "()" → "". */
function tidy(s: string): string {
  return s
    .replace(/\(\s*\)/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+([,.;:!?،۔])/g, "$1")
    .trim();
}

function parseInline(s: string, values: TokenValues): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  const pushText = (v: string) => {
    if (!v) return;
    const prev = out[out.length - 1];
    if (prev?.k === "text") prev.v += v;
    else out.push({ k: "text", v });
  };
  for (const m of s.matchAll(INLINE_RE)) {
    const at = m.index ?? 0;
    pushText(s.slice(last, at));
    last = at + m[0].length;
    if (m[1] !== undefined) {
      out.push({ k: "strong", c: parseInline(m[1], values) });
    } else if (m[2] !== undefined) {
      const href = safeLinkHref(m[3].replace(TOKEN_RE, (_, key: string) => encodeURI(value(values, key))));
      const label = parseInline(m[2], values);
      if (href) out.push({ k: "link", href: href.href, external: href.external, c: label });
      else out.push(...label);
    } else if (m[4] !== undefined && isTokenKey(m[4])) {
      out.push({ k: "token", key: m[4], v: value(values, m[4]) });
    } else {
      pushText(m[0]);
    }
  }
  pushText(s.slice(last));
  return out;
}

/** One line of text → inline nodes, or null when it needs a missing token (or is empty once resolved). */
export function resolveLine(text: string, values: TokenValues): Inline[] | null {
  const withoutOptional = text.replace(OPTIONAL_RE, (_, inner: string) => (hasMissing(inner, values) ? "" : inner));
  if (hasMissing(withoutOptional, values)) return null;
  const s = tidy(withoutOptional);
  if (!s) return null;
  return parseInline(s, values);
}

/** A paragraph: each line is resolved on its own; lines that need a missing token disappear. */
function resolveLines(text: string, values: TokenValues): Inline[] | null {
  const lines = text
    .split("\n")
    .map((l) => resolveLine(l, values))
    .filter((l): l is Inline[] => l !== null);
  if (!lines.length) return null;
  return lines.flatMap((l, i) => (i ? [{ k: "br" } as Inline, ...l] : l));
}

export function inlineText(nodes: Inline[]): string {
  return nodes.map((n) => (n.k === "text" ? n.v : n.k === "br" ? " " : n.k === "token" ? n.v : inlineText(n.c))).join("");
}

/* ───────────── documents ───────────── */

function resolveBlocks(blocks: SBlock[], values: TokenValues, hasZones: boolean): RBlock[] {
  const out: RBlock[] = [];
  for (const b of blocks) {
    if (b.k === "zones") {
      if (hasZones) out.push(b);
    } else if (b.k === "p") {
      const c = resolveLines(b.text, values);
      if (c) out.push({ k: "p", c });
    } else if (b.k === "h3") {
      const c = resolveLine(b.text, values);
      if (c) out.push({ k: "h3", c });
    } else {
      const items = b.items.map((i) => resolveLines(i, values)).filter((i): i is Inline[] => i !== null);
      if (items.length) out.push({ k: b.k, items });
    }
  }
  // a sub-heading whose content was all dropped would stand alone
  return out.filter((b, i) => b.k !== "h3" || (out[i + 1] && out[i + 1].k !== "h3"));
}

export function resolveDoc(doc: SourceDoc, values: TokenValues, opts: { hasZones?: boolean } = {}): { intro: RBlock[]; sections: RSection[] } {
  const hasZones = Boolean(opts.hasZones);
  const used = new Set<string>();
  const sections: RSection[] = [];
  doc.sections.forEach((s, i) => {
    const title = resolveLine(s.title, values);
    if (!title) return;
    const blocks = resolveBlocks(s.blocks, values, hasZones);
    if (!blocks.length) return;
    const titleText = inlineText(title);
    let id = s.id || slugify(titleText) || `section-${i + 1}`;
    if (used.has(id)) id = `${id}-${i + 1}`;
    used.add(id);
    sections.push({ id, title, titleText, blocks });
  });
  return { intro: resolveBlocks(doc.intro, values, hasZones), sections };
}

/** Default content in one language and profile. */
export function selectDefault(def: PolicyDef, lang: Lang, profile: Profile): SourceDoc {
  const keep = (only?: Profile) => !only || only === profile;
  const blocks = (list: DefBlock[]): SBlock[] =>
    list.flatMap((b): SBlock[] => {
      if (b.k === "zones") return [b];
      if (!keep(b.only)) return [];
      if (b.k === "p" || b.k === "h3") return [{ k: b.k, text: b.text[lang] }];
      const items = b.items.filter((i) => keep(i.only)).map((i) => i[lang]);
      return items.length ? [{ k: b.k, items }] : [];
    });
  return {
    intro: blocks(def.intro),
    sections: def.sections.filter((s) => keep(s.only)).map((s) => ({ id: s.id, title: s.title[lang], blocks: blocks(s.blocks) })),
  };
}

/* ───────────── markdown-like owner text ───────────── */

const UL_RE = /^\s*[-*•]\s+/;
const OL_RE = /^\s*\d+[.)]\s+/;

/** Owner text → SourceDoc. Text before the first `## ` heading is the introduction. */
export function parseMarkdown(md: string): SourceDoc {
  const doc: SourceDoc = { intro: [], sections: [] };
  let target = doc.intro;
  let para: string[] = [];
  let list: { k: "ul" | "ol"; items: string[] } | null = null;

  const flush = () => {
    if (para.length) {
      const text = para.join("\n");
      target.push(text.trim() === `{${ZONES_TOKEN}}` ? { k: "zones" } : { k: "p", text });
      para = [];
    }
    if (list) {
      target.push(list);
      list = null;
    }
  };

  for (const raw of md.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flush();
      continue;
    }
    const heading = /^\s*(#{1,4})\s+(.+)$/.exec(line);
    if (heading) {
      flush();
      const text = heading[2].replace(/\s+#+\s*$/, "").trim();
      if (heading[1].length <= 2) {
        const s: SSection = { title: text, blocks: [] };
        doc.sections.push(s);
        target = s.blocks;
      } else {
        target.push({ k: "h3", text });
      }
      continue;
    }
    const kind = UL_RE.test(line) ? "ul" : OL_RE.test(line) ? "ol" : null;
    if (kind) {
      if (para.length) flush();
      if (list && list.k !== kind) flush();
      if (!list) list = { k: kind, items: [] };
      list.items.push(line.replace(kind === "ul" ? UL_RE : OL_RE, "").trim());
      continue;
    }
    if (list) {
      // an indented line continues the previous list item; anything else starts a paragraph
      if (/^\s{2,}\S/.test(raw) && list.items.length) {
        list.items[list.items.length - 1] += `\n${line.trim()}`;
        continue;
      }
      flush();
    }
    para.push(line.trim());
  }
  flush();
  return doc;
}

/** SourceDoc → owner-editable text (used for "Start from the default text" in the admin). */
export function toMarkdown(doc: SourceDoc): string {
  const block = (b: SBlock): string => {
    if (b.k === "zones") return `{${ZONES_TOKEN}}`;
    if (b.k === "p") return b.text;
    if (b.k === "h3") return `### ${b.text}`;
    return b.items.map((i, n) => `${b.k === "ul" ? "-" : `${n + 1}.`} ${i.replace(/\n/g, "\n   ")}`).join("\n");
  };
  const parts = [...doc.intro.map(block)];
  for (const s of doc.sections) parts.push(`## ${s.title}`, ...s.blocks.map(block));
  return parts.join("\n\n");
}

/* ───────────── a whole policy ───────────── */

export interface ResolvePolicyInput {
  def: PolicyDef;
  lang: Lang;
  profile: Profile;
  legal: LegalSettings;
  /** token values per language (the body may be in the other language, see `contentLang`) */
  values: (lang: Lang) => TokenValues;
  hasZones?: boolean;
}

/**
 * Owner text wins over the default. Custom text written in one language only is shown on both language versions
 * (the store's own wording is the binding one; the page says so), never the default in its place.
 */
export function resolvePolicy({ def, lang, profile, legal, values, hasZones }: ResolvePolicyInput): ResolvedPolicy {
  const other: Lang = lang === "ur" ? "en" : "ur";
  const own = overrideText(legal, def.slug, lang);
  const fallback = own ? "" : overrideText(legal, def.slug, other);
  const contentLang: Lang = own || !fallback ? lang : other;
  const custom = Boolean(own || fallback);
  const source = custom ? parseMarkdown(own || fallback) : selectDefault(def, lang, profile);
  const body = resolveDoc(source, values(contentLang), { hasZones });
  const pageValues = values(lang);
  const summary = resolveLine(def.summary[lang], pageValues);
  return {
    slug: def.slug,
    lang,
    contentLang,
    custom,
    title: policyTitle(def.slug, lang),
    summary: summary ? inlineText(summary) : "",
    effectiveDate: pageValues.effectiveDate ?? "",
    ...body,
  };
}
