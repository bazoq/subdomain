import { NextResponse, type NextRequest } from "next/server";
import type { Lang } from "@/lib/i18n";
import { effectiveLang, isUnprefixedPath, siteDefaultLang, splitLangPrefix, type SiteLanguages } from "@/lib/lang-url";

/**
 * Host-based multi-tenant routing + per-request security headers.
 *
 *  ROOT_DOMAIN (and www.) -> super website + /super admin (served from app/(super))
 *  *.vercel.app           -> super website (preview deployments)
 *  any other host         -> tenant site, rewritten to app/%5Fsites/[host]/[lang]/... (URL `/_sites/<host>/<lang>`;
 *                            a plain `_folder` is private in the App Router and never routed). `<lang>` is the
 *                            visitor's `sf_lang` cookie (`en` | `ur`) or `d` (the tenant's default language).
 *                            `host` and `lang` are the tenant tree's root params: pages read them with
 *                            `next/root-params` instead of headers()/cookies(), so they can be ISR-cached per
 *                            host + language. The tenant's robots.txt / sitemap.xml / manifest.webmanifest are
 *                            rewritten without the language segment (app/%5Fsites/[host]/<file>).
 *
 * Language URLs (src/lib/lang-url.ts): the tenant's default language is unprefixed; the other language is served
 * under `/ur/…` (English-default store) or `/en/…` (Urdu-default store), so search engines can index both.
 *  - A prefixed request is rewritten to `/_sites/<host>/<lang>/<rest>` — the SAME internal path (and ISR entry) as
 *    the unprefixed URL with an `sf_lang=<lang>` cookie — and sets that cookie, so the visitor's later unprefixed
 *    navigation (every template link) stays in that language.
 *  - A prefix equal to the default language (or `/ur` on a store without Urdu) 308-redirects to the unprefixed URL.
 *    Only that decision needs the tenant's default language: it is looked up for prefixed requests only, through
 *    `/api/lang/default` (cached, see `siteLanguagesFor`). If the lookup fails the request is simply rewritten.
 *  - Admin, API, /media, feeds and the SEO files are never prefixed: `/ur/admin` → 308 `/admin`.
 *  - Unprefixed URLs keep the cookie-or-default behaviour above.
 *
 * Security posture of this file:
 *  - The request host is validated (RFC 1123 labels, optional port, IPv6 literal) and lowercased.
 *    Anything else is answered with 400 so a hostile `Host` never reaches the router or the DB.
 *  - `x-forwarded-host` is only trusted on Vercel, where the edge network sets it; elsewhere a
 *    client could forge it to impersonate another tenant.
 *  - Inbound `x-tenant-host`, `x-request-host` and `x-nonce` are stripped and re-set here, so
 *    server code can trust them.
 *  - `/_sites/**` (internal route group) and `/super/**` on tenant hosts are blocked, after
 *    percent-decoding and slash normalisation so `/%5Fsites` or `//_sites` cannot slip through.
 *  - Admin surfaces (`/admin/**`, `/super/**`, always dynamically rendered) get a per-request nonce
 *    and a strict CSP in *report-only* mode; Next.js reads the nonce from the request header and
 *    stamps it on every framework script. Public pages do NOT: they are prerendered / ISR-cached,
 *    so their HTML can never carry a per-request nonce and every script would be reported as a
 *    violation (measured 2026-11-28: ~27 report POSTs per page view). Public pages are protected by
 *    the enforced CSP in next.config.ts, which this file never weakens.
 *
 * The routing decision itself is a pure function (`resolveRewrite`) so it can be unit-tested
 * without a NextRequest. Nothing here touches the database: proxy must stay cheap (the language lookup above is a
 * memoised, CDN-cached HTTP call made for prefixed URLs only).
 * Runs in the Node.js runtime.
 */

const ROOT = (process.env.ROOT_DOMAIN ?? process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost").toLowerCase();
const ON_VERCEL = Boolean(process.env.VERCEL);
const IS_DEV = process.env.NODE_ENV !== "production";
const R2_ACCOUNT = (process.env.R2_ACCOUNT_ID ?? "").replace(/[^a-z0-9]/gi, "");

/** RFC 1123 hostname: labels of letters/digits/hyphen, 1-63 chars, no leading/trailing hyphen. Punycode (xn--) is plain ASCII and passes. */
const HOSTNAME_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/;
const IPV6_RE = /^[0-9a-f:.]{2,45}$/;

/* ───────────────────────── pure helpers (unit-testable) ───────────────────────── */

/**
 * Parse a `Host`-style header into a canonical hostname (lowercase, no port, no trailing dot).
 * Returns null for anything malformed: multiple values, whitespace, control chars, bad port,
 * non-ASCII, over-long names, URL fragments.
 */
export function normaliseHost(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let h = raw.trim().toLowerCase();
  if (h.length === 0 || h.length > 260) return null;
  if (/[\s,\\/@?#%]/.test(h)) return null; // header injection / list / URL fragments
  if (h.startsWith("[")) {
    const end = h.indexOf("]");
    if (end < 0) return null;
    const rest = h.slice(end + 1);
    if (rest && !/^:\d{1,5}$/.test(rest)) return null;
    const ip = h.slice(1, end);
    return IPV6_RE.test(ip) ? ip : null;
  }
  const colon = h.lastIndexOf(":");
  if (colon >= 0) {
    if (!/^\d{1,5}$/.test(h.slice(colon + 1))) return null;
    h = h.slice(0, colon);
  }
  h = h.replace(/\.$/, "");
  if (!h || h.length > 253) return null;
  return HOSTNAME_RE.test(h) ? h : null;
}

/** True for the platform's own hosts: ROOT_DOMAIN, www.ROOT_DOMAIN and Vercel preview deployments. */
export function isRootHost(host: string, root: string = ROOT): boolean {
  if (host === root || host === `www.${root}`) return true;
  // Vercel preview deployments render the super site.
  if (host.endsWith(".vercel.app")) return true;
  return false;
}

/** Percent-decode and normalise a path so prefix checks cannot be bypassed with encoding tricks. Null = malformed. */
export function normalisePath(pathname: string): string | null {
  let p = pathname;
  try {
    p = decodeURIComponent(p);
  } catch {
    return null;
  }
  p = p.replace(/\\/g, "/").replace(/\/{2,}/g, "/");
  for (let i = 0; i < p.length; i++) {
    const c = p.charCodeAt(i);
    if (c < 0x20 || c === 0x7f) return null; // control characters
  }
  return p.toLowerCase();
}

function isInternalPath(p: string) {
  return /^\/_sites(?:\/|$)/.test(p);
}

/** File extensions this app never serves through a page (exploit / backup / config scanners). */
const PROBE_EXT_RE = /\.(?:php\d?|phtml|aspx?|ashx|jspx?|cgi|pl|env|ini|sql|bak|old|swp|log|ya?ml|conf|config|zip|tar|gz|tgz|rar|7z)$/;
/** First path segments of well-known scanner targets; none of them is a route of this app. */
const PROBE_PREFIX_RE = /^\/(?:wp-[^/]*|wordpress|phpmyadmin|pma|cgi-bin|vendor|boaform|actuator)(?:\/|$)/;

/**
 * True for paths that only vulnerability scanners request (`/wp-login.php`, `/.env`, `/.git/config`,
 * `/backup.zip`, …). They would all end in a 404 anyway; answering them here skips a full server render.
 * Dot-segments are probes except `/.well-known/…`. `p` must already be normalised (`normalisePath`).
 */
export function isProbePath(p: string): boolean {
  if (PROBE_EXT_RE.test(p) || PROBE_PREFIX_RE.test(p)) return true;
  return p.split("/").some((seg) => seg.startsWith(".") && seg !== ".well-known");
}

export type RewriteDecision =
  /** malformed host or path */
  | { kind: "bad"; status: 400; reason: "host" | "path" }
  /** internal / forbidden path for this host */
  | { kind: "block"; status: 404 }
  /** platform host: continue as-is */
  | { kind: "root"; host: string; isApi: boolean; isAdmin: boolean }
  /** tenant host, shared API route: continue but tag tenant */
  | { kind: "tenant-api"; host: string; isApi: true; isAdmin: boolean }
  /** tenant host, page: rewrite to the internal tenant tree; `setLang`: store this language choice in `sf_lang` */
  | { kind: "tenant"; host: string; isApi: false; isAdmin: boolean; pathname: string; setLang?: Lang }
  /** tenant host, language-prefixed URL that must not exist: 308 to `location` (a path; the proxy keeps the query) */
  | { kind: "redirect"; status: 308; host: string; isApi: false; isAdmin: false; location: string; setLang?: Lang };

/** Same name as `LANG_COOKIE` in src/server/site.ts (proxy cannot import server-only modules). */
const LANG_COOKIE = "sf_lang";

/** Tenant files answered by Route Handlers outside the language segment (`app/%5Fsites/[host]/<file>`), incl. the
 * product feeds of src/modules/marketing/feeds. */
const TENANT_HOST_FILES = new Set(["/robots.txt", "/sitemap.xml", "/manifest.webmanifest", "/feeds/google.xml", "/feeds/meta.csv", "/feeds/tiktok.xml"]);

/**
 * Language segment of the internal tenant URL: the visitor's explicit choice (`sf_lang` cookie) or `d`, which
 * the pages resolve to the tenant's default language. Exactly three values, so a tenant page has at most three
 * cached variants and nothing a client sends can create more.
 */
export function langSegment(cookie: string | null | undefined): "en" | "ur" | "d" {
  return cookie === "en" || cookie === "ur" ? cookie : "d";
}

/**
 * Language prefix of a tenant request that needs the tenant's default language to be routed (see `resolveRewrite`):
 * the prefix of a valid, non-root host's page path, else null. Lets the proxy skip the lookup for everything else.
 */
export function prefixNeedingLookup(rawHost: string | null | undefined, pathname: string, root: string = ROOT): Lang | null {
  const prefix = splitLangPrefix(pathname);
  if (!prefix) return null;
  const host = normaliseHost(rawHost);
  if (!host || isRootHost(host, root)) return null;
  const rest = normalisePath(prefix.rest);
  if (rest === null || isUnprefixedPath(rest)) return null;
  return prefix.lang;
}

/**
 * Pure routing decision for a (host, pathname) pair. `rawHost` is the raw Host header value,
 * `pathname` the raw request path (as `req.nextUrl.pathname`), `langCookie` the raw `sf_lang` cookie,
 * `site` the tenant's language settings for a language-prefixed path (null / omitted = unknown: no redirect).
 * No side effects, no request object.
 */
export function resolveRewrite(
  rawHost: string | null | undefined,
  pathname: string,
  root: string = ROOT,
  langCookie?: string | null,
  site?: SiteLanguages | null,
): RewriteDecision {
  const host = normaliseHost(rawHost);
  if (!host) return { kind: "bad", status: 400, reason: "host" };

  const path = normalisePath(pathname);
  if (path === null) return { kind: "bad", status: 400, reason: "path" };
  if (isProbePath(path)) return { kind: "block", status: 404 };

  const isApi = pathname.startsWith("/api/");
  const isAdmin = path.startsWith("/admin") || path.startsWith("/super");

  if (isRootHost(host, root)) {
    // Never allow direct access to the internal tenant route group from the root host.
    if (isInternalPath(path)) return { kind: "block", status: 404 };
    return { kind: "root", host, isApi, isAdmin };
  }

  // Tenant host: block direct internal access and the super admin.
  if (isInternalPath(path) || /^\/super(?:\/|$)/.test(path)) return { kind: "block", status: 404 };

  // API routes are shared by all hosts; they read the tenant from x-tenant-host.
  if (isApi) return { kind: "tenant-api", host, isApi: true, isAdmin };

  // Language-prefixed URL (`/ur/shop`, `/en/shop`): see the header comment.
  const prefix = splitLangPrefix(pathname);
  if (prefix) {
    const rest = normalisePath(prefix.rest);
    if (rest === null) return { kind: "bad", status: 400, reason: "path" };
    if (isInternalPath(rest) || /^\/super(?:\/|$)/.test(rest)) return { kind: "block", status: 404 };
    // `/ur//evil.example` must never become a scheme-relative Location
    const location = `/${prefix.rest.replace(/^[/\\]+/, "")}`;
    // admin / api / media / feeds / SEO files are never prefixed
    if (isUnprefixedPath(rest)) return { kind: "redirect", status: 308, host, isApi: false, isAdmin: false, location };
    const setLang = langCookie === prefix.lang ? undefined : prefix.lang;
    // the default language (or Urdu on a store without it) lives at the unprefixed URL
    if (site && effectiveLang(prefix.lang, site) === siteDefaultLang(site)) {
      return { kind: "redirect", status: 308, host, isApi: false, isAdmin: false, location, ...(setLang && prefix.lang === siteDefaultLang(site) ? { setLang } : {}) };
    }
    return { kind: "tenant", host, isApi: false, isAdmin: false, pathname: `/_sites/${host}/${prefix.lang}${prefix.rest === "/" ? "" : prefix.rest}`, ...(setLang ? { setLang } : {}) };
  }

  if (TENANT_HOST_FILES.has(path)) return { kind: "tenant", host, isApi: false, isAdmin, pathname: `/_sites/${host}${path}` };
  // The tenant admin is English and left-to-right whatever the visitor's storefront language (decision in
  // src/components/admin/admin-lang.ts), so it always renders in the `en` segment: the root layout then writes
  // <html lang="en" dir="ltr"> itself, and an Urdu-default store's admin is not laid out right-to-left.
  const lang = isAdmin ? "en" : langSegment(langCookie);
  return { kind: "tenant", host, isApi: false, isAdmin, pathname: `/_sites/${host}/${lang}${pathname === "/" ? "" : pathname}` };
}

/* ───────────────────────── tenant language lookup (prefixed URLs only) ───────────────────────── */

const LANG_INFO_OK_MS = 5 * 60_000;
const LANG_INFO_FAIL_MS = 30_000;
const LANG_INFO_TIMEOUT_MS = 2_500;
const LANG_INFO_MAX = 500;
const langInfo = new Map<string, { value: SiteLanguages | null; exp: number }>();
const langInfoPending = new Map<string, Promise<SiteLanguages | null>>();

/**
 * Origin of the language lookup. Always the platform itself, never the request host (a forged Host must not make
 * the proxy call arbitrary servers); local development (`*.localhost` does not resolve in Node) uses localhost.
 */
function lookupOrigin(req: NextRequest): string {
  if (ROOT === "localhost" || ROOT.endsWith(".localhost")) return `http://localhost:${req.nextUrl.port || "3000"}`;
  return `https://${ROOT}`;
}

/** Parse the `/api/lang/default` answer; anything unexpected → null (unknown). */
export function parseSiteLanguages(body: unknown): SiteLanguages | null {
  if (!body || typeof body !== "object") return null;
  const b = body as { found?: unknown; urduEnabled?: unknown; defaultLang?: unknown };
  if (b.found !== true || typeof b.urduEnabled !== "boolean") return null;
  return { urduEnabled: b.urduEnabled, defaultLang: b.defaultLang === "ur" ? "ur" : "en" };
}

/**
 * Language settings of a tenant host, for language-prefixed requests. Memoised per proxy instance (5 min, failures
 * 30 s) with one request in flight per host; the endpoint itself answers from the tagged data cache and is
 * CDN-cacheable, so a tenant changing its default language is picked up within minutes. Null = unknown.
 */
async function siteLanguagesFor(host: string, req: NextRequest): Promise<SiteLanguages | null> {
  const now = Date.now();
  const hit = langInfo.get(host);
  if (hit && hit.exp > now) return hit.value;
  const pending = langInfoPending.get(host);
  if (pending) return pending;
  const run = (async () => {
    let value: SiteLanguages | null = null;
    let ok = false;
    try {
      const res = await fetch(`${lookupOrigin(req)}/api/lang/default?host=${encodeURIComponent(host)}`, {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(LANG_INFO_TIMEOUT_MS),
      });
      if (res.ok) {
        value = parseSiteLanguages(await res.json());
        ok = true;
      }
    } catch {
      // unknown: the request is rewritten without the redirect decision
    }
    if (langInfo.size >= LANG_INFO_MAX) langInfo.delete(langInfo.keys().next().value as string);
    langInfo.set(host, { value, exp: Date.now() + (ok ? LANG_INFO_OK_MS : LANG_INFO_FAIL_MS) });
    return value;
  })().finally(() => langInfoPending.delete(host));
  langInfoPending.set(host, run);
  return run;
}

/** Same attributes as the cookie set by /api/lang. */
const LANG_COOKIE_OPTIONS = { path: "/", sameSite: "lax", httpOnly: false, secure: !IS_DEV, maxAge: 60 * 60 * 24 * 365 } as const;

/* ───────────────────────── request plumbing ───────────────────────── */

function requestHost(req: NextRequest): string | null {
  // Vercel's edge sets x-forwarded-host from the client's Host; anywhere else it is client-controlled.
  const forwarded = ON_VERCEL ? req.headers.get("x-forwarded-host") : null;
  return forwarded && normaliseHost(forwarded) ? forwarded : req.headers.get("host");
}

function nonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

/**
 * Strict CSP for admin surfaces (report-only for now). Keep in sync with the enforced policy in next.config.ts.
 * Admin pages are never framed (`frame-ancestors 'none'`, same as the enforced admin policy).
 */
function strictAdminCsp(n: string) {
  const r2 = R2_ACCOUNT ? ` https://${R2_ACCOUNT}.r2.cloudflarestorage.com` : "";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${n}' 'strict-dynamic'${IS_DEV ? " 'unsafe-eval'" : ""}`,
    // Templates theme via inline style attributes; nonces do not cover style attributes.
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    `img-src 'self' data: blob: https:${IS_DEV ? " http://localhost:*" : ""}`,
    "font-src 'self' data: https://fonts.gstatic.com",
    "media-src 'self' blob: https:",
    `connect-src 'self'${r2}${IS_DEV ? " ws: wss:" : ""}`,
    "worker-src 'self' blob:",
    "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://www.google.com https://maps.google.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    "report-uri /api/csp-report",
  ].join("; ");
}

function bad(status: number, text: string) {
  return new NextResponse(text, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}

/**
 * Proxy entry. Synchronous for every request except a language-prefixed tenant page, which first needs the tenant's
 * language settings (memoised lookup, see `siteLanguagesFor`).
 */
export function proxy(req: NextRequest): NextResponse | Promise<NextResponse> {
  const rawHost = requestHost(req);
  if (prefixNeedingLookup(rawHost, req.nextUrl.pathname, ROOT)) {
    const host = normaliseHost(rawHost) as string;
    return siteLanguagesFor(host, req).then((site) => route(req, rawHost, site));
  }
  return route(req, rawHost, null);
}

function route(req: NextRequest, rawHost: string | null, site: SiteLanguages | null): NextResponse {
  const langCookie = req.cookies.get(LANG_COOKIE)?.value;
  const decision = resolveRewrite(rawHost, req.nextUrl.pathname, ROOT, langCookie, site);

  if (decision.kind === "bad") return bad(400, decision.reason === "host" ? "Invalid host" : "Invalid path");
  if (decision.kind === "block") return bad(404, "Not found");

  if (decision.kind === "redirect") {
    // Same-host absolute URL: Next turns it into a relative Location, so the visitor stays on the host they asked.
    const url = req.nextUrl.clone();
    url.pathname = decision.location;
    const res = NextResponse.redirect(url, 308);
    // The target depends on tenant settings that can change (default language, Urdu on/off): never cached.
    res.headers.set("cache-control", "no-store");
    if (decision.setLang) res.cookies.set(LANG_COOKIE, decision.setLang, LANG_COOKIE_OPTIONS);
    return res;
  }

  // A prefixed URL is an explicit language choice: the render below and the visitor's later requests see it.
  const setLang = decision.kind === "tenant" ? decision.setLang : undefined;
  if (setLang) req.cookies.set(LANG_COOKIE, setLang);

  const { host, isApi, isAdmin } = decision;

  // Never trust routing/security headers from the client.
  const headers = new Headers(req.headers);
  headers.delete("x-tenant-host");
  headers.delete("x-request-host");
  headers.delete("x-nonce");
  headers.delete("content-security-policy");
  headers.delete("content-security-policy-report-only");
  headers.set("x-request-host", host);

  // Nonce + strict report-only CSP on admin pages only (see the header comment: public pages are cached).
  const n = !isApi && isAdmin ? nonce() : null;
  const csp = n ? strictAdminCsp(n) : null;
  if (n && csp) {
    // Next.js extracts the nonce from the (report-only) CSP request header and applies it to its own scripts.
    headers.set("x-nonce", n);
    headers.set("content-security-policy-report-only", csp);
  }
  const decorate = (res: NextResponse) => {
    if (csp) res.headers.set("content-security-policy-report-only", csp);
    return res;
  };

  if (decision.kind === "root") return decorate(NextResponse.next({ request: { headers } }));

  headers.set("x-tenant-host", host);
  if (decision.kind === "tenant-api") return NextResponse.next({ request: { headers } });

  const url = req.nextUrl.clone();
  url.pathname = decision.pathname;
  url.search = req.nextUrl.search;
  const res = decorate(NextResponse.rewrite(url, { request: { headers } }));
  if (setLang) res.cookies.set(LANG_COOKIE, setLang, LANG_COOKIE_OPTIONS);
  return res;
}

export const config = {
  matcher: [
    // Skip Next internals, static assets and image optimisation. NB: inside a string the dot must be
    // written `\\.` — a single backslash collapses and `.*.(css|js|txt)$` would match `/roadmap`.
    // The `(?!_sites)` guard keeps `/_sites/**` inside the proxy even when the path looks like an
    // asset, so the internal tree can never be reached directly.
    // robots.txt / sitemap.xml / manifest are NOT excluded: tenant hosts must be able to serve their own.
    // Also skipped (host-independent handlers that read no proxy header): /media/** (public R2 files),
    // /api/health, /api/cron/**, /api/csp-report, /api/lang/default (the proxy's own language lookup: it reads
    // the host from its query). Every request the proxy skips is one Fluid compute invocation less (Routing
    // Middleware runs before the CDN cache, even for cached responses).
    "/((?!_next/static|_next/image|favicon.ico|media/|api/health$|api/cron/|api/csp-report$|api/lang/default$|(?!_sites).*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|avif|woff2?|ttf|otf|css|js|map)$).*)",
  ],
};
