import type { Lang } from "@/lib/i18n";

/**
 * Language URLs of a tenant site (pure, no imports at runtime: src/proxy.ts uses this module too).
 *
 *  - The tenant's default language is unprefixed: `/shop`.
 *  - The other language carries a prefix: `/ur/shop` on an English-default store, `/en/shop` on an Urdu-default one.
 *  - A prefix equal to the default language is a duplicate and redirects (308) to the unprefixed URL (proxy.ts).
 *  - Admin, API, media, feeds and the SEO files are never prefixed (`isUnprefixedPath`).
 * Urdu exists on a site only when the tenant enabled it; otherwise English is the only (default) language.
 */

/** The language part of `settings.languages` this module needs. */
export interface SiteLanguages {
  urduEnabled: boolean;
  defaultLang?: Lang;
}

/** Both URL prefixes, in hreflang order. */
export const LANG_PREFIXES: readonly Lang[] = ["en", "ur"];

/** The language served without a prefix: the configured default when Urdu is enabled, else English. */
export function siteDefaultLang(site: SiteLanguages): Lang {
  return site.urduEnabled && site.defaultLang === "ur" ? "ur" : "en";
}

/** Language a requested language becomes on this site (Urdu only when the tenant enabled it). */
export function effectiveLang(choice: Lang, site: SiteLanguages): Lang {
  return choice === "ur" && !site.urduEnabled ? "en" : choice;
}

/** Languages the site publishes (both only when Urdu is enabled), default first. */
export function siteLangs(site: SiteLanguages): Lang[] {
  const def = siteDefaultLang(site);
  return site.urduEnabled ? [def, def === "en" ? "ur" : "en"] : ["en"];
}

/**
 * Split a leading `/en` or `/ur` segment off a request path. Exact lowercase segment only (`/urdu`, `/UR` are not
 * prefixes). `rest` keeps the remaining path as given (still percent-encoded), "/" when nothing follows.
 */
export function splitLangPrefix(pathname: string): { lang: Lang; rest: string } | null {
  const m = /^\/(en|ur)(?=\/|$)/.exec(pathname);
  if (!m) return null;
  return { lang: m[1] as Lang, rest: pathname.slice(m[0].length) || "/" };
}

/** Single files a tenant host answers outside the language tree. */
const UNPREFIXED_FILES = new Set(["/robots.txt", "/sitemap.xml", "/manifest.webmanifest", "/favicon.ico"]);
/** First path segments that never take a language prefix. */
const UNPREFIXED_ROOT_RE = /^\/(?:admin|super|api|media|feeds|_sites|_next|\.well-known)(?:\/|$)/;

/**
 * True for paths that are never language-prefixed: admin, super, API routes, /media files, product feeds,
 * robots/sitemap/manifest/favicon and the internal trees. `path` is a pathname (lowercase it first when it comes
 * from a request; query and hash are not expected).
 */
export function isUnprefixedPath(path: string): boolean {
  return UNPREFIXED_FILES.has(path) || UNPREFIXED_ROOT_RE.test(path);
}

/**
 * Public path of `path` in `lang` on this site: unprefixed for the default language, `/<lang>` + path otherwise.
 * Any existing language prefix is replaced first (idempotent), the query/hash is kept, the home page has no
 * trailing slash (`/ur`, `/ur?x=1`). Paths that are never prefixed (`isUnprefixedPath`) come back unprefixed.
 */
export function localizePath(path: string, lang: Lang, site: SiteLanguages): string {
  const raw = path.startsWith("/") ? path : `/${path}`;
  const cut = raw.search(/[?#]/);
  const pathname = cut < 0 ? raw : raw.slice(0, cut);
  const tail = cut < 0 ? "" : raw.slice(cut);
  const bare = splitLangPrefix(pathname)?.rest ?? pathname;
  const target = effectiveLang(lang, site);
  if (target === siteDefaultLang(site) || isUnprefixedPath(bare.toLowerCase())) return `${bare}${tail}`;
  return `/${target}${bare === "/" ? "" : bare}${tail}`;
}

/**
 * Where the language switch (/api/lang) sends the visitor: `back` (a safe same-origin path, query allowed) in the
 * target language's URL. Without the site's settings (platform host, unknown host, lookup failure) `back` only loses
 * a stale language prefix, and the cookie decides the language as before.
 */
export function switchLangTarget(back: string, to: Lang, site: SiteLanguages | null): string {
  if (site) return localizePath(back, to, site);
  const cut = back.search(/[?#]/);
  const pathname = cut < 0 ? back : back.slice(0, cut);
  const prefix = splitLangPrefix(pathname);
  return prefix ? `${prefix.rest}${cut < 0 ? "" : back.slice(cut)}` : back;
}

/** Canonical path of `path` in every language the site publishes, plus x-default (= the default language). */
export function languageAlternates(path: string, site: SiteLanguages): Partial<Record<Lang, string>> & { "x-default": string } {
  const langs = siteLangs(site);
  const out: Partial<Record<Lang, string>> = {};
  for (const l of LANG_PREFIXES) if (langs.includes(l)) out[l] = localizePath(path, l, site);
  return { ...out, "x-default": localizePath(path, siteDefaultLang(site), site) };
}
