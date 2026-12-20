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
});
