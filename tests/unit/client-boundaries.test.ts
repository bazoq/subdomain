import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Storefront bundle boundaries (performance; see docs in src/templates/load.ts and the islands files).
 *
 * Turbopack puts every Client Component that a layout can reach — through static imports and the template
 * loaders' dynamic imports alike — into that layout's browser bundle. The tenant layout reaches all 84 templates,
 * so a Client Component imported directly by template code is downloaded on every page of every store.
 *
 *  1. Server code reachable from a template entry imports Client Components only through an `islands.tsx`
 *     (`next/dynamic`: server-rendered, its chunk loaded only by pages that render it) or from the short list of
 *     tiny components every template renders.
 *  2. Storefront Client Components (and everything they import, lazily or not) never pull in zod, the whole lucide
 *     icon set (`import * as … from "lucide-react"`, which the `@/templates/ui` barrel needs for icons by name),
 *     the zod-backed `@/lib/i18n-schema`, or a `server-only` module.
 *  3. Privacy and page weight: server code never passes the whole `SiteContext` / tenant context (or its `settings`)
 *     to a Client Component. Its props are written into the page, and the context holds every store setting (incl.
 *     the owner's private order-alert contacts) and all section content. See src/templates/client-ctx.ts.
 */

const ROOT = process.cwd();
const SRC = "src";

const EAGER_ALLOWED = new Set([
  "src/templates/ui/img.tsx", // <Img> fallback: rendered by every template
  "src/templates/ui/fab-avoid.tsx", // WhatsApp float + language link: every template
  "src/modules/marketing/ui/cookie-settings-link.tsx", // footer legal links: every template
  "src/modules/marketing/ui/trackers.tsx", // analytics events (the layout loads the marketing code anyway)
]);

type ImportRef = { spec: string; typeOnly: boolean; namespace: boolean; dynamic: boolean };

const files: string[] = [];
(function walk(dir: string) {
  for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const p = posix.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== "generated") walk(p);
    } else if (/\.tsx?$/.test(e.name) && !e.name.endsWith(".d.ts")) files.push(p);
  }
})(SRC);
const sources = new Map(files.map((f) => [f, readFileSync(join(ROOT, f), "utf8")]));

function directive(file: string, name: "use client" | "use server"): boolean {
  return new RegExp(`^\\s*(?:\\/\\/[^\\n]*\\n\\s*|\\/\\*[\\s\\S]*?\\*\\/\\s*)*["']${name}["']`).test(sources.get(file) ?? "");
}
const isClient = (file: string) => directive(file, "use client");
/** Server Action modules: the browser receives references to them, never their code (nor their imports). */
const isServerActions = (file: string) => directive(file, "use server");

function importsOf(file: string): ImportRef[] {
  const s = (sources.get(file) ?? "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const out: ImportRef[] = [];
  for (const m of s.matchAll(/^\s*(import|export)\s+(type\s+)?([\s\S]*?)\s+from\s+["']([^"']+)["']/gm)) {
    const clause = m[3].trim();
    const named = /^\{([\s\S]*)\}$/.exec(clause);
    const allTypes = !!named && named[1].split(",").map((x) => x.trim()).filter(Boolean).every((x) => x.startsWith("type "));
    out.push({ spec: m[4], typeOnly: !!m[2] || allTypes, namespace: /^\*\s+as\s/.test(clause), dynamic: false });
  }
  for (const m of s.matchAll(/^\s*import\s+["']([^"']+)["']/gm)) out.push({ spec: m[1], typeOnly: false, namespace: false, dynamic: false });
  for (const m of s.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)) out.push({ spec: m[1], typeOnly: false, namespace: false, dynamic: true });
  return out;
}

function resolve(from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = posix.join(SRC, spec.slice(2));
  else if (spec.startsWith(".")) base = posix.join(posix.dirname(from), spec);
  else return null;
  for (const ext of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    const p = base + ext;
    if (sources.has(p)) return p;
  }
  return null;
}

const templateEntries = files.filter((f) => /^src\/templates\/[a-z]+\/\d+\/index\.tsx$/.test(f));

/** Client files reached from the template entries through server-side static imports, with an importer each. */
function clientFilesReachedFromTemplates(): Map<string, string> {
  const reached = new Map<string, string>();
  const seen = new Set<string>();
  const queue = [...templateEntries];
  while (queue.length) {
    const f = queue.shift()!;
    if (seen.has(f)) continue;
    seen.add(f);
    for (const ref of importsOf(f)) {
      if (ref.typeOnly) continue;
      const r = resolve(f, ref.spec);
      if (!r) continue;
      if (isClient(r)) {
        if (!reached.has(r)) reached.set(r, f);
      } else queue.push(r);
    }
  }
  return reached;
}

/** Client files that storefront pages render directly (tenant site layouts and pages). */
function clientFilesOfSitePages(): string[] {
  const out = new Set<string>();
  const pages = files.filter((f) => /^src\/app\/%5Fsites\/\[host\]\/\[lang\]\/(\(site\)\/|layout\.tsx|not-found\.tsx)/.test(f) && !isClient(f));
  for (const f of pages)
    for (const ref of importsOf(f)) {
      const r = ref.typeOnly ? null : resolve(f, ref.spec);
      if (r && isClient(r)) out.add(r);
    }
  for (const f of pages) if (isClient(f)) out.add(f);
  return [...out];
}

const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** Does `file` export `name` itself (declaration or local export list)? */
function declaresExport(file: string, name: string): boolean {
  const s = stripComments(sources.get(file) ?? "");
  if (new RegExp(`^\\s*export\\s+(?:async\\s+)?(?:function|const|let|class)\\s+${name}\\b`, "m").test(s)) return true;
  return [...s.matchAll(/^\s*export\s*\{([^}]*)\}\s*;?\s*$/gm)].some((m) => m[1].split(",").some((p) => (p.trim().split(/\s+as\s+/)[1] ?? p.trim()) === name));
}

/** Is export `name` of `file` a Client Component (a "use client" export), following named and `*` re-exports? */
function isClientExport(file: string, name: string, depth = 0): boolean {
  if (isClient(file)) return declaresExport(file, name);
  if (depth > 10) return false;
  const s = stripComments(sources.get(file) ?? "");
  for (const m of s.matchAll(/^\s*export\s*\{([\s\S]*?)\}\s*from\s*["']([^"']+)["']/gm)) {
    for (const part of m[1].split(",").map((x) => x.trim()).filter((x) => x && !x.startsWith("type "))) {
      const [orig, alias] = part.split(/\s+as\s+/).map((x) => x.trim());
      if ((alias ?? orig) !== name) continue;
      const r = resolve(file, m[2]);
      return !!r && isClientExport(r, orig, depth + 1);
    }
  }
  for (const m of s.matchAll(/^\s*export\s*\*\s*from\s*["']([^"']+)["']/gm)) {
    const r = resolve(file, m[1]);
    if (r && isClientExport(r, name, depth + 1)) return true;
  }
  return false;
}

/** Local names under which a server file imports Client Components. */
function clientComponentsImportedBy(file: string): string[] {
  const s = stripComments(sources.get(file) ?? "");
  const out: string[] = [];
  for (const m of s.matchAll(/^\s*import\s+(?!type\s)([\s\S]*?)\s+from\s+["']([^"']+)["']/gm)) {
    const r = resolve(file, m[2]);
    if (!r) continue;
    const clause = m[1].trim();
    const def = /^([A-Z]\w*)\s*(?:,|$)/.exec(clause);
    if (def && isClient(r)) out.push(def[1]);
    const named = /\{([\s\S]*)\}/.exec(clause);
    if (!named) continue;
    for (const part of named[1].split(",").map((x) => x.trim()).filter((x) => x && !x.startsWith("type "))) {
      const [orig, alias] = part.split(/\s+as\s+/).map((x) => x.trim());
      if (/^[A-Z]/.test(alias ?? orig) && isClientExport(r, orig)) out.push(alias ?? orig);
    }
  }
  return out;
}

/** The attribute text of every `<Name …>` opening tag in `src` (braces and strings skipped). */
function openingTags(src: string, name: string): string[] {
  const out: string[] = [];
  for (const m of src.matchAll(new RegExp(`<${name}(?=[\\s/>])`, "g"))) {
    let i = m.index! + m[0].length;
    let depth = 0;
    let quote: string | null = null;
    for (; i < src.length; i++) {
      const c = src[i];
      if (quote) {
        if (c === quote && src[i - 1] !== "\\") quote = null;
      } else if (c === '"' || c === "'" || c === "`") quote = c;
      else if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && depth === 0) break;
    }
    out.push(src.slice(m.index! + m[0].length, i));
  }
  return out;
}

/** Props that hand a Client Component the whole site / tenant context or the whole settings object. */
const WHOLE_CONTEXT = /=\{\s*(?:ctx|tc|siteCtx)(?:\.settings)?\s*\}|\{\s*\.\.\.(?:ctx|tc|siteCtx)\b/;

function forbiddenIn(file: string, ref: ImportRef): string | null {
  if (ref.typeOnly) return null;
  if (ref.spec === "zod" || ref.spec.startsWith("zod/")) return "zod";
  if (ref.spec === "server-only") return "server-only";
  if (ref.spec === "lucide-react" && ref.namespace) return "the whole lucide icon set (import * as)";
  const r = resolve(file, ref.spec);
  if (r === "src/templates/ui/index.tsx") return "the @/templates/ui barrel (icons by name: the whole lucide set)";
  if (r === "src/lib/i18n-schema.ts") return "@/lib/i18n-schema (zod)";
  return null;
}

describe("storefront client bundle boundaries", () => {
  it("parses the source tree", () => {
    expect(templateEntries).toHaveLength(84);
    expect(existsSync(join(ROOT, "src/templates/load.ts"))).toBe(true);
  });

  it("template code imports Client Components only through islands (or the every-template allowlist)", () => {
    const reached = clientFilesReachedFromTemplates();
    const offenders = [...reached]
      .filter(([f]) => !f.endsWith("/islands.tsx") && !EAGER_ALLOWED.has(f))
      .map(([f, by]) => `${f} (imported by ${by}): import it from ${posix.join(dirname(f).replace(/\\/g, "/"), "islands")}`);
    expect(offenders, offenders.join("\n")).toEqual([]);
    // the islands really are lazy: every value export is a next/dynamic() wrapper
    for (const f of reached.keys()) {
      if (!f.endsWith("/islands.tsx")) continue;
      const s = sources.get(f)!;
      expect(s, f).toMatch(/^"use client";/);
      const exported = [...s.matchAll(/^export\s+(?:const|function|let|class)\s+(\w+)/gm)].map((m) => m[1]);
      const lazy = [...s.matchAll(/^export const (\w+) = dynamic\(\(\) => import\("\.\/[\w-]+"\)\.then\(\(m\) => m\.\1\)\);$/gm)].map((m) => m[1]);
      expect(lazy, `${f}: export only next/dynamic wrappers`).toEqual(exported);
    }
  });

  it("storefront Client Components never ship zod, the whole icon set or server-only code", () => {
    const roots = new Set<string>([...clientFilesReachedFromTemplates().keys(), ...clientFilesOfSitePages()]);
    // walk everything the browser can load from those roots: static and dynamic imports
    const parent = new Map<string, string | null>([...roots].map((r) => [r, null]));
    const queue = [...roots];
    const problems: string[] = [];
    while (queue.length) {
      const f = queue.shift()!;
      for (const ref of importsOf(f)) {
        const bad = forbiddenIn(f, ref);
        if (bad) {
          const chain: string[] = [f];
          for (let p = parent.get(f); p; p = parent.get(p) ?? null) chain.push(p);
          problems.push(`${bad}: ${chain.reverse().join(" -> ")}`);
          continue;
        }
        if (ref.typeOnly) continue;
        const r = resolve(f, ref.spec);
        if (r && isServerActions(r)) continue;
        if (r && !parent.has(r)) {
          parent.set(r, f);
          queue.push(r);
        }
      }
    }
    expect(roots.size).toBeGreaterThan(40);
    expect(problems, problems.join("\n")).toEqual([]);
  });

  it("server code never hands a Client Component the whole site context or settings", () => {
    const problems: string[] = [];
    let checked = 0;
    for (const f of files) {
      // admin surfaces (tenant admin, super admin) show the owner their own settings behind a login
      if (isClient(f) || isServerActions(f) || f.endsWith(".ts") || /^src\/app\/\(super\)\/|\/admin\//.test(f)) continue;
      const src = stripComments(sources.get(f)!);
      for (const name of clientComponentsImportedBy(f)) {
        for (const attrs of openingTags(src, name)) {
          checked++;
          const bad = WHOLE_CONTEXT.exec(attrs);
          if (bad) problems.push(`${f}: <${name} … ${bad[0].trim()} …> — pass { lang: ctx.lang } or headerCtx(ctx) (src/templates/client-ctx.ts)`);
        }
      }
    }
    expect(checked).toBeGreaterThan(150);
    expect(problems, problems.join("\n")).toEqual([]);
  });
});
