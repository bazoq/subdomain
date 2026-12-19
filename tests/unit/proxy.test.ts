import { NextRequest, type NextResponse } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { config, isProbePath, isRootHost, langSegment, normaliseHost, normalisePath, parseSiteLanguages, prefixNeedingLookup, resolveRewrite } from "@/proxy";

/**
 * Host-based routing in src/proxy.ts.
 *
 * The pure helpers (`normaliseHost`, `isRootHost`, `normalisePath`, `resolveRewrite`) are tested directly
 * with an explicit `root`. The request-level `proxy(req)` reads ROOT_DOMAIN / VERCEL at module load, so it is
 * imported after the env is stubbed and re-imported (fresh module) for the Vercel-specific behaviour.
 */
type ProxyModule = typeof import("@/proxy");
/** `proxy` for requests that need no language lookup: synchronous for those (see `syncProxy`). */
let proxy: (r: NextRequest) => NextResponse;
let proxyAsync: ProxyModule["proxy"];

function syncProxy(fn: ProxyModule["proxy"]): (r: NextRequest) => NextResponse {
  return (r) => {
    const res = fn(r);
    if (res instanceof Promise) throw new Error("proxy unexpectedly waited for a language lookup");
    return res;
  };
}

const ROOT = "example.pk";

function req(host: string, path = "/", extraHeaders: Record<string, string> = {}) {
  return new NextRequest(`https://internal.invalid${path}`, { headers: { host, ...extraHeaders } });
}

beforeAll(async () => {
  vi.stubEnv("ROOT_DOMAIN", "Example.PK");
  vi.stubEnv("VERCEL", "");
  vi.resetModules();
  ({ proxy: proxyAsync } = await import("@/proxy"));
  proxy = syncProxy(proxyAsync);
});
afterAll(() => vi.unstubAllEnvs());

describe("normaliseHost", () => {
  it("lowercases and strips port and trailing dot", () => {
    expect(normaliseHost("Shop.Example.PK.:443")).toBe("shop.example.pk");
    expect(normaliseHost("localhost:3000")).toBe("localhost");
    expect(normaliseHost("  pizza.example.pk ")).toBe("pizza.example.pk");
    expect(normaliseHost("xn--mgbh0fb.example.pk")).toBe("xn--mgbh0fb.example.pk");
  });

  it("accepts bracketed IPv6 literals with an optional port", () => {
    expect(normaliseHost("[::1]:3000")).toBe("::1");
    expect(normaliseHost("[2001:db8::1]")).toBe("2001:db8::1");
    expect(normaliseHost("[::1")).toBeNull();
    expect(normaliseHost("[::1]x")).toBeNull();
  });

  it("rejects malformed, hostile or over-long values", () => {
    for (const bad of [
      null,
      undefined,
      "",
      "a b.example.pk",
      "a.example.pk,b.example.pk",
      "example.pk/admin",
      "user@example.pk",
      "example.pk?x=1",
      "example.pk#frag",
      "example.pk%2e",
      "example.pk:abc",
      "example.pk:123456",
      "-bad.example.pk",
      "bad-.example.pk",
      "ünïcode.example.pk",
      `${"a".repeat(64)}.example.pk`,
      `${"a.".repeat(130)}pk`,
      "evil\r\nx-injected: 1",
    ]) {
      expect(normaliseHost(bad), String(bad)).toBeNull();
    }
  });
});

describe("isRootHost", () => {
  it("matches the root, www and Vercel preview hosts only", () => {
    expect(isRootHost("example.pk", ROOT)).toBe(true);
    expect(isRootHost("www.example.pk", ROOT)).toBe(true);
    expect(isRootHost("my-app-git-main-team.vercel.app", ROOT)).toBe(true);
    expect(isRootHost("pizza.example.pk", ROOT)).toBe(false);
    expect(isRootHost("example.pk.evil.com", ROOT)).toBe(false);
    expect(isRootHost("notexample.pk", ROOT)).toBe(false);
    expect(isRootHost("vercel.app.evil.com", ROOT)).toBe(false);
  });
});

describe("normalisePath", () => {
  it("percent-decodes, collapses slashes and lowercases so prefix checks cannot be bypassed", () => {
    expect(normalisePath("/%5Fsites/x")).toBe("/_sites/x");
    expect(normalisePath("//_sites//x")).toBe("/_sites/x");
    expect(normalisePath("\\_sites\\x")).toBe("/_sites/x");
    expect(normalisePath("/SUPER/Login")).toBe("/super/login");
  });

  it("returns null for undecodable or control-character paths", () => {
    expect(normalisePath("/%E0%A4%A")).toBeNull();
    expect(normalisePath("/a%00b")).toBeNull();
    expect(normalisePath("/a\u007fb")).toBeNull();
  });
});

describe("resolveRewrite (pure routing decision)", () => {
  it("answers 400 for a malformed host or path", () => {
    expect(resolveRewrite("a b", "/", ROOT)).toEqual({ kind: "bad", status: 400, reason: "host" });
    expect(resolveRewrite(null, "/", ROOT)).toEqual({ kind: "bad", status: 400, reason: "host" });
    expect(resolveRewrite("pizza.example.pk", "/%E0%A4%A", ROOT)).toEqual({ kind: "bad", status: 400, reason: "path" });
  });

  it("lets root hosts through and flags api/admin paths", () => {
    expect(resolveRewrite("EXAMPLE.PK:3000", "/super/login", ROOT)).toEqual({ kind: "root", host: "example.pk", isApi: false, isAdmin: true });
    expect(resolveRewrite("www.example.pk", "/api/lang", ROOT)).toMatchObject({ kind: "root", isApi: true, isAdmin: false });
    expect(resolveRewrite("preview-abc.vercel.app", "/", ROOT)).toMatchObject({ kind: "root", host: "preview-abc.vercel.app" });
  });

  it("blocks the internal tree on the root host, even when encoded", () => {
    expect(resolveRewrite("example.pk", "/_sites/foo.example.pk", ROOT)).toEqual({ kind: "block", status: 404 });
    expect(resolveRewrite("example.pk", "/%5Fsites", ROOT)).toEqual({ kind: "block", status: 404 });
    expect(resolveRewrite("example.pk", "//_sites/x", ROOT)).toEqual({ kind: "block", status: 404 });
    // `/_sitesx` is a different (legitimate) path, not the internal group.
    expect(resolveRewrite("example.pk", "/_sitesx", ROOT)).toMatchObject({ kind: "root" });
  });

  it("rewrites tenant pages, tags tenant API calls and blocks /_sites + /super on tenant hosts", () => {
    expect(resolveRewrite("Pizza.Example.PK", "/menu", ROOT)).toEqual({
      kind: "tenant",
      host: "pizza.example.pk",
      isApi: false,
      isAdmin: false,
      pathname: "/_sites/pizza.example.pk/d/menu",
    });
    expect(resolveRewrite("pizza.example.pk", "/", ROOT)).toMatchObject({ pathname: "/_sites/pizza.example.pk/d" });
    expect(resolveRewrite("pizza.example.pk", "/admin/products", ROOT)).toMatchObject({ kind: "tenant", isAdmin: true });
    expect(resolveRewrite("pizza.example.pk", "/api/media/presign", ROOT)).toEqual({
      kind: "tenant-api",
      host: "pizza.example.pk",
      isApi: true,
      isAdmin: false,
    });
    for (const p of ["/_sites/other.example.pk", "/%5Fsites", "/super", "/super/login", "/SUPER"]) {
      expect(resolveRewrite("pizza.example.pk", p, ROOT), p).toEqual({ kind: "block", status: 404 });
    }
    // Custom domains are tenants too.
    expect(resolveRewrite("www.karachipizza.com", "/shop/x", ROOT)).toMatchObject({ pathname: "/_sites/www.karachipizza.com/d/shop/x" });
  });

  it("answers exploit-scanner probes with a cheap 404 on every host, before any render", () => {
    const probes = [
      "/wp-login.php",
      "/wp-admin/setup-config.php",
      "/WP-ADMIN",
      "/wordpress/",
      "/xmlrpc.php",
      "/.env",
      "/.git/config",
      "/%2Eenv",
      "/shop/.DS_Store",
      "/backup.zip",
      "/db.sql",
      "/config.yml",
      "/phpmyadmin/index.php",
      "/cgi-bin/luci",
      "/vendor/phpunit/phpunit/src/Util/PHP/eval-stdin.php",
      "/index.aspx",
      "/actuator/health",
    ];
    for (const host of ["example.pk", "pizza.example.pk"]) {
      for (const p of probes) expect(resolveRewrite(host, p, ROOT), `${host}${p}`).toEqual({ kind: "block", status: 404 });
    }
    expect(isProbePath("/wp-login.php")).toBe(true);
  });

  it("never treats real routes as probes", () => {
    const real = [
      "/",
      "/shop/red-shoes",
      "/shop/c/men",
      "/blog/how-we-bake",
      "/p/about-us",
      "/robots.txt",
      "/sitemap.xml",
      "/manifest.webmanifest",
      "/.well-known/security.txt",
      "/admin/settings",
      "/templates/pizza/pizza-01",
      "/vendors-and-partners",
      "/api/media/presign",
    ];
    for (const p of real) expect(isProbePath(p.toLowerCase()), p).toBe(false);
    expect(resolveRewrite("pizza.example.pk", "/p/about-us", ROOT)).toMatchObject({ kind: "tenant" });
  });
});

describe("config.matcher", () => {
  /** Next turns the matcher into a regex anchored on the whole pathname; mirror that for the custom group. */
  function matches(path: string): boolean {
    const source = config.matcher[0];
    const inner = source.slice(source.indexOf("(") , source.lastIndexOf(")") + 1);
    return new RegExp(`^/${inner}$`).test(path);
  }

  it("skips static assets and host-independent handlers", () => {
    for (const p of ["/_next/static/chunks/a.js", "/_next/image", "/favicon.ico", "/logo.png", "/media/t/abc/public/x.webp", "/media/s/public/doc.pdf", "/api/health", "/api/cron/maintenance", "/api/csp-report"]) {
      expect(matches(p), p).toBe(false);
    }
  });

  it("still runs on pages, tenant SEO files, other API routes and the internal tree", () => {
    for (const p of ["/", "/menu", "/robots.txt", "/sitemap.xml", "/manifest.webmanifest", "/api/lang", "/api/media/presign", "/api/healthz", "/api/csp-reports", "/_sites/x/logo.png", "/admin/login"]) {
      expect(matches(p), p).toBe(true);
    }
  });
});

describe("proxy(req): root host", () => {
  it("passes root, www and Vercel preview hosts through untouched", () => {
    for (const host of ["example.pk", "www.example.pk", "EXAMPLE.PK", "example.pk:3000", "my-app-git-main.vercel.app"]) {
      const res = proxy(req(host, "/super/login"));
      expect(res.status, host).toBe(200);
      expect(res.headers.get("x-middleware-rewrite"), host).toBeNull();
      expect(res.headers.get("x-middleware-request-x-tenant-host"), host).toBeNull();
    }
  });

  it("blocks direct access to the internal _sites tree and rejects a malformed host", () => {
    expect(proxy(req("example.pk", "/_sites/foo.example.pk")).status).toBe(404);
    expect(proxy(req("bad host", "/")).status).toBe(400);
  });

  it("sends a nonce + report-only strict CSP on admin surfaces only", () => {
    const admin = proxy(req("example.pk", "/super/tenants"));
    const nonce = admin.headers.get("x-middleware-request-x-nonce");
    expect(nonce).toMatch(/^[A-Za-z0-9+/=]{16,}$/);
    const csp = admin.headers.get("content-security-policy-report-only") ?? "";
    expect(csp).toContain(`'nonce-${nonce}'`);
    expect(csp).toContain("report-uri /api/csp-report");
    expect(csp).toContain("frame-ancestors 'none'");
    // each request gets a fresh nonce
    expect(proxy(req("example.pk", "/super/tenants")).headers.get("x-middleware-request-x-nonce")).not.toBe(nonce);
  });

  it("sends no nonce and no report-only CSP on public (cacheable) pages or API routes", () => {
    // Public pages are prerendered / ISR: their HTML cannot carry a nonce, so a nonce policy would only
    // produce false violation reports (one function call per script per view).
    for (const path of ["/", "/pricing", "/templates/pizza/pizza-01", "/api/lang"]) {
      const res = proxy(req("example.pk", path));
      expect(res.headers.get("content-security-policy-report-only"), path).toBeNull();
      expect(res.headers.get("x-middleware-request-x-nonce"), path).toBeNull();
      expect(res.headers.get("x-middleware-request-content-security-policy-report-only"), path).toBeNull();
    }
    const tenantPage = proxy(req("pizza.example.pk", "/menu"));
    expect(tenantPage.headers.get("content-security-policy-report-only")).toBeNull();
    expect(tenantPage.headers.get("x-middleware-request-x-nonce")).toBeNull();

    const tenantAdmin = proxy(req("pizza.example.pk", "/admin/orders"));
    expect(tenantAdmin.headers.get("content-security-policy-report-only")).toContain("frame-ancestors 'none'");
    expect(tenantAdmin.headers.get("x-middleware-request-x-nonce")).toBeTruthy();
  });
});

describe("proxy(req): tenant hosts", () => {
  it("rewrites tenant pages to /_sites/<host>/<lang>/<path> and forwards x-tenant-host", () => {
    const res = proxy(req("pizza.example.pk", "/menu?cat=deals"));
    const rewrite = res.headers.get("x-middleware-rewrite");
    expect(rewrite).toBeTruthy();
    const url = new URL(rewrite as string);
    expect(url.pathname).toBe("/_sites/pizza.example.pk/d/menu");
    expect(url.search).toBe("?cat=deals");
    expect(res.headers.get("x-middleware-request-x-tenant-host")).toBe("pizza.example.pk");
    expect(res.headers.get("x-middleware-request-x-request-host")).toBe("pizza.example.pk");
  });

  it("maps the tenant root path to /_sites/<host>/<lang> without a trailing slash", () => {
    const rewrite = proxy(req("pizza.example.pk", "/")).headers.get("x-middleware-rewrite");
    expect(new URL(rewrite as string).pathname).toBe("/_sites/pizza.example.pk/d");
  });

  it("normalises the Host header (port, trailing dot, case)", () => {
    const rewrite = proxy(req("Shop.Example.PK.:443", "/")).headers.get("x-middleware-rewrite");
    expect(new URL(rewrite as string).pathname).toBe("/_sites/shop.example.pk/d");
  });

  it("ignores a client-supplied x-forwarded-host when not running on Vercel", () => {
    const rewrite = proxy(req("real.example.pk", "/", { "x-forwarded-host": "victim.example.pk" })).headers.get("x-middleware-rewrite");
    expect(new URL(rewrite as string).pathname).toBe("/_sites/real.example.pk/d");
  });

  it("strips inbound routing/security headers a client could forge", () => {
    const res = proxy(
      req("pizza.example.pk", "/", {
        "x-tenant-host": "victim.example.pk",
        "x-request-host": "victim.example.pk",
        "x-nonce": "forged",
        "content-security-policy": "default-src *",
      }),
    );
    expect(res.headers.get("x-middleware-request-x-tenant-host")).toBe("pizza.example.pk");
    expect(res.headers.get("x-middleware-request-x-request-host")).toBe("pizza.example.pk");
    expect(res.headers.get("x-middleware-request-x-nonce")).not.toBe("forged");
    expect(res.headers.get("x-middleware-request-content-security-policy")).toBeNull();
  });

  it("rewrites the tenant SEO files (sitemap, robots, manifest) to the tenant handlers", () => {
    for (const p of ["/sitemap.xml", "/robots.txt", "/manifest.webmanifest"]) {
      const res = proxy(req("pizza.example.pk", p));
      expect(res.status, p).toBe(200);
      const rewrite = res.headers.get("x-middleware-rewrite");
      expect(rewrite, p).toBeTruthy();
      expect(new URL(rewrite as string).pathname, p).toBe(`/_sites/pizza.example.pk${p}`);
      expect(res.headers.get("x-middleware-request-x-tenant-host"), p).toBe("pizza.example.pk");
    }
    for (const p of ["/sitemap.xml", "/robots.txt", "/manifest.webmanifest"]) {
      expect(resolveRewrite("www.karachipizza.com", p, ROOT), p).toMatchObject({ kind: "tenant", pathname: `/_sites/www.karachipizza.com${p}` });
      // the language cookie never changes where the SEO files are served from
      expect(resolveRewrite("www.karachipizza.com", p, ROOT, "ur"), p).toMatchObject({ pathname: `/_sites/www.karachipizza.com${p}` });
    }
  });

  it("rewrites the product feeds to the tenant feed handlers (outside the language segment)", () => {
    for (const p of ["/feeds/google.xml", "/feeds/meta.csv", "/feeds/tiktok.xml"]) {
      const rewrite = proxy(req("pizza.example.pk", p)).headers.get("x-middleware-rewrite");
      expect(new URL(rewrite as string).pathname, p).toBe(`/_sites/pizza.example.pk${p}`);
      expect(resolveRewrite("www.karachipizza.com", p, ROOT, "ur"), p).toMatchObject({ kind: "tenant", pathname: `/_sites/www.karachipizza.com${p}` });
      expect(isProbePath(p), p).toBe(false);
    }
    // other paths under /feeds stay ordinary (language-segment) pages
    expect(resolveRewrite("pizza.example.pk", "/feeds/other.xml", ROOT)).toMatchObject({ pathname: "/_sites/pizza.example.pk/d/feeds/other.xml" });
    // the platform host never serves tenant feeds
    expect(resolveRewrite(ROOT, "/feeds/google.xml", ROOT)).toMatchObject({ kind: "root" });
  });

  it("puts the visitor's language choice (sf_lang cookie) into the internal path, `d` when there is none", () => {
    const at = (cookie?: string) => new URL(proxy(req("pizza.example.pk", "/menu", cookie ? { cookie } : {})).headers.get("x-middleware-rewrite") as string).pathname;
    expect(at()).toBe("/_sites/pizza.example.pk/d/menu");
    expect(at("sf_lang=ur")).toBe("/_sites/pizza.example.pk/ur/menu");
    expect(at("other=1; sf_lang=en")).toBe("/_sites/pizza.example.pk/en/menu");
    // anything else collapses to the default, so clients cannot create extra cache variants
    for (const bad of ["sf_lang=fr", "sf_lang=UR", "sf_lang=", "sf_lang=../x", "sf_lang=en%2Fadmin"]) expect(at(bad), bad).toBe("/_sites/pizza.example.pk/d/menu");
    // the admin is always English + LTR (src/components/admin/admin-lang.ts): `en` segment whatever the cookie or default
    for (const cookie of ["sf_lang=ur", "sf_lang=en", ""]) {
      const r = proxy(req("pizza.example.pk", "/admin/orders", cookie ? { cookie } : {}));
      expect(new URL(r.headers.get("x-middleware-rewrite") as string).pathname, cookie).toBe("/_sites/pizza.example.pk/en/admin/orders");
    }
    expect(new URL(proxy(req("pizza.example.pk", "/admin/login")).headers.get("x-middleware-rewrite") as string).pathname).toBe("/_sites/pizza.example.pk/en/admin/login");
  });

  it("the admin document script sets the same <html lang> the en segment renders (no hydration mismatch)", async () => {
    const { ADMIN_DOCUMENT_SCRIPT, ADMIN_HTML_LANG } = await import("@/components/admin/admin-lang");
    const { htmlLang } = await import("@/lib/i18n");
    expect(ADMIN_HTML_LANG).toBe(htmlLang("en"));
    const el = { lang: "ur-PK", dir: "rtl" };
    new Function("document", ADMIN_DOCUMENT_SCRIPT)({ documentElement: el });
    expect(el).toEqual({ lang: "en-PK", dir: "ltr" });
  });

  it("langSegment accepts exactly en, ur or nothing", () => {
    expect(langSegment("en")).toBe("en");
    expect(langSegment("ur")).toBe("ur");
    for (const v of [undefined, null, "", "EN", "fr", "ur ", "d"]) expect(langSegment(v), String(v)).toBe("d");
  });

  it("supports custom domains", () => {
    const rewrite = proxy(req("www.karachipizza.com", "/shop/x")).headers.get("x-middleware-rewrite");
    expect(new URL(rewrite as string).pathname).toBe("/_sites/www.karachipizza.com/d/shop/x");
  });

  it("blocks /_sites and /super on tenant hosts", () => {
    expect(proxy(req("pizza.example.pk", "/_sites/other.example.pk")).status).toBe(404);
    expect(proxy(req("pizza.example.pk", "/super")).status).toBe(404);
    expect(proxy(req("pizza.example.pk", "/super/login")).status).toBe(404);
  });

  it("does not rewrite shared API routes but still tags the tenant host", () => {
    const res = proxy(req("pizza.example.pk", "/api/media/presign"));
    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-rewrite")).toBeNull();
    expect(res.headers.get("x-middleware-request-x-tenant-host")).toBe("pizza.example.pk");
  });
});

describe("proxy(req) on Vercel", () => {
  let vercelProxy: (r: NextRequest) => NextResponse;
  beforeAll(async () => {
    vi.stubEnv("VERCEL", "1");
    vi.resetModules();
    vercelProxy = syncProxy((await import("@/proxy")).proxy);
  });

  it("prefers x-forwarded-host (set by the Vercel edge) over Host", () => {
    const rewrite = vercelProxy(req("ignored.example.pk", "/", { "x-forwarded-host": "Shop.Example.PK.:443" })).headers.get("x-middleware-rewrite");
    expect(new URL(rewrite as string).pathname).toBe("/_sites/shop.example.pk/d");
  });

  it("falls back to Host when x-forwarded-host is malformed", () => {
    const rewrite = vercelProxy(req("shop.example.pk", "/", { "x-forwarded-host": "bad host" })).headers.get("x-middleware-rewrite");
    expect(new URL(rewrite as string).pathname).toBe("/_sites/shop.example.pk/d");
  });
});

/* ───────────── language URLs (H, 2026-12-18): /ur + /en prefixes, see src/lib/lang-url.ts ───────────── */

const EN_SITE = { urduEnabled: true, defaultLang: "en" as const };
const UR_SITE = { urduEnabled: true, defaultLang: "ur" as const };
const EN_ONLY = { urduEnabled: false, defaultLang: "en" as const };

describe("resolveRewrite: language prefixes", () => {
  const H = "pizza.example.pk";

  it("rewrites the non-default prefix to the explicit language segment and asks to store the choice", () => {
    expect(resolveRewrite(H, "/ur/menu", ROOT, undefined, EN_SITE)).toEqual({ kind: "tenant", host: H, isApi: false, isAdmin: false, pathname: `/_sites/${H}/ur/menu`, setLang: "ur" });
    expect(resolveRewrite(H, "/ur", ROOT, undefined, EN_SITE)).toMatchObject({ kind: "tenant", pathname: `/_sites/${H}/ur`, setLang: "ur" });
    expect(resolveRewrite(H, "/ur/shop/c/men", ROOT, "en", EN_SITE)).toMatchObject({ pathname: `/_sites/${H}/ur/shop/c/men`, setLang: "ur" });
    // the cookie already says so: no Set-Cookie
    expect(resolveRewrite(H, "/ur/menu", ROOT, "ur", EN_SITE)).not.toHaveProperty("setLang");
    // Urdu-default store: English is the prefixed language
    expect(resolveRewrite(H, "/en/menu", ROOT, undefined, UR_SITE)).toMatchObject({ kind: "tenant", pathname: `/_sites/${H}/en/menu`, setLang: "en" });
    // percent-encoded slugs stay as sent
    expect(resolveRewrite(H, "/ur/shop/%D8%AA%D9%84%D9%88%D8%A7%D8%B1", ROOT, undefined, EN_SITE)).toMatchObject({ pathname: `/_sites/${H}/ur/shop/%D8%AA%D9%84%D9%88%D8%A7%D8%B1` });
  });

  it("308-redirects a prefix equal to the default language to the unprefixed URL", () => {
    expect(resolveRewrite(H, "/en/menu", ROOT, undefined, EN_SITE)).toEqual({ kind: "redirect", status: 308, host: H, isApi: false, isAdmin: false, location: "/menu", setLang: "en" });
    expect(resolveRewrite(H, "/en", ROOT, undefined, EN_SITE)).toMatchObject({ kind: "redirect", location: "/" });
    expect(resolveRewrite(H, "/en/menu", ROOT, "en", EN_SITE)).not.toHaveProperty("setLang");
    expect(resolveRewrite(H, "/ur/shop/x", ROOT, "en", UR_SITE)).toMatchObject({ kind: "redirect", location: "/shop/x", setLang: "ur" });
    // a store without Urdu: /ur is not a language of the site → its English page, no cookie
    const noUrdu = resolveRewrite(H, "/ur/shop", ROOT, undefined, EN_ONLY);
    expect(noUrdu).toMatchObject({ kind: "redirect", status: 308, location: "/shop" });
    expect(noUrdu).not.toHaveProperty("setLang");
    expect(resolveRewrite(H, "/en/shop", ROOT, undefined, EN_ONLY)).toMatchObject({ kind: "redirect", location: "/shop" });
  });

  it("without the site's settings (lookup failed) a prefix is rewritten, never redirected", () => {
    expect(resolveRewrite(H, "/en/menu", ROOT, undefined, null)).toMatchObject({ kind: "tenant", pathname: `/_sites/${H}/en/menu`, setLang: "en" });
    expect(resolveRewrite(H, "/ur/menu", ROOT)).toMatchObject({ kind: "tenant", pathname: `/_sites/${H}/ur/menu`, setLang: "ur" });
  });

  it("never prefixes admin, API, media, feeds or the SEO files: the prefix is dropped with a 308", () => {
    for (const rest of ["/admin", "/admin/orders/12", "/api/lang", "/media/t/x/public/a.webp", "/feeds/google.xml", "/robots.txt", "/sitemap.xml", "/manifest.webmanifest"]) {
      for (const site of [EN_SITE, UR_SITE, null]) {
        expect(resolveRewrite(H, `/ur${rest}`, ROOT, undefined, site), `/ur${rest}`).toEqual({ kind: "redirect", status: 308, host: H, isApi: false, isAdmin: false, location: rest });
        expect(resolveRewrite(H, `/en${rest}`, ROOT, undefined, site), `/en${rest}`).toMatchObject({ kind: "redirect", location: rest });
      }
    }
    // the internal tree and the super admin stay blocked behind a prefix too
    for (const p of ["/ur/_sites/other.example.pk", "/ur/%5Fsites", "/en/super", "/ur/super/login"]) expect(resolveRewrite(H, p, ROOT, undefined, EN_SITE), p).toEqual({ kind: "block", status: 404 });
    // probes are still answered before anything else
    expect(resolveRewrite(H, "/ur/wp-login.php", ROOT, undefined, EN_SITE)).toEqual({ kind: "block", status: 404 });
  });

  it("never builds a scheme-relative Location", () => {
    expect(resolveRewrite(H, "/en//evil.example", ROOT, undefined, EN_SITE)).toMatchObject({ kind: "redirect", location: "/evil.example" });
    expect(resolveRewrite(H, "/ur//admin", ROOT, undefined, EN_SITE)).toMatchObject({ kind: "redirect", location: "/admin" });
    expect(resolveRewrite(H, "/en/\\evil.example", ROOT, undefined, EN_SITE)).toMatchObject({ kind: "redirect", location: "/evil.example" });
  });

  it("only an exact lowercase /en or /ur segment is a prefix", () => {
    for (const p of ["/urdu", "/UR/menu", "/english", "/en-gb/menu", "/enx", "/menu/ur"]) {
      expect(resolveRewrite(H, p, ROOT, undefined, EN_SITE), p).toMatchObject({ kind: "tenant", pathname: `/_sites/${H}/d${p}` });
    }
  });

  it("prefixed and cookie requests for the same language share one internal path (one ISR entry); languages never mix", () => {
    const prefixed = resolveRewrite(H, "/ur/shop/x", ROOT, undefined, EN_SITE);
    const cookie = resolveRewrite(H, "/shop/x", ROOT, "ur");
    expect(prefixed).toMatchObject({ kind: "tenant" });
    expect((prefixed as { pathname: string }).pathname).toBe((cookie as { pathname: string }).pathname);
    const en = resolveRewrite(H, "/en/shop/x", ROOT, undefined, UR_SITE);
    expect((en as { pathname: string }).pathname).toBe((resolveRewrite(H, "/shop/x", ROOT, "en") as { pathname: string }).pathname);
    expect((en as { pathname: string }).pathname).not.toBe((prefixed as { pathname: string }).pathname);
    // unprefixed requests keep the cookie-or-default behaviour
    expect(resolveRewrite(H, "/shop/x", ROOT, undefined, EN_SITE)).toMatchObject({ pathname: `/_sites/${H}/d/shop/x` });
  });

  it("applies to every tenant host (custom domains, case) but never to the platform host", () => {
    expect(resolveRewrite("WWW.KarachiPizza.com:443", "/ur/shop/x", ROOT, undefined, EN_SITE)).toMatchObject({ pathname: "/_sites/www.karachipizza.com/ur/shop/x" });
    expect(resolveRewrite(ROOT, "/ur", ROOT, undefined, EN_SITE)).toMatchObject({ kind: "root" });
    expect(resolveRewrite(`www.${ROOT}`, "/en/pricing", ROOT)).toMatchObject({ kind: "root" });
  });

  it("prefixNeedingLookup: only prefixed tenant pages need the tenant's language settings", () => {
    expect(prefixNeedingLookup(H, "/ur/menu", ROOT)).toBe("ur");
    expect(prefixNeedingLookup(H, "/en", ROOT)).toBe("en");
    for (const [host, p] of [
      [H, "/menu"],
      [H, "/ur/admin"],
      [H, "/en/sitemap.xml"],
      [H, "/urdu"],
      [ROOT, "/ur"],
      ["bad host", "/ur"],
      [H, "/ur/%E0%A4%A"],
    ] as const) {
      expect(prefixNeedingLookup(host, p, ROOT), `${host} ${p}`).toBeNull();
    }
  });

  it("parseSiteLanguages accepts only the lookup's own answer", () => {
    expect(parseSiteLanguages({ found: true, urduEnabled: true, defaultLang: "ur" })).toEqual(UR_SITE);
    expect(parseSiteLanguages({ found: true, urduEnabled: false, defaultLang: "xx" })).toEqual(EN_ONLY);
    for (const bad of [null, "x", {}, { found: false }, { found: true }, { found: "yes", urduEnabled: true }]) expect(parseSiteLanguages(bad), JSON.stringify(bad)).toBeNull();
  });
});

describe("proxy(req): language prefixes with the tenant lookup", () => {
  let proxyFn: ProxyModule["proxy"];
  const calls: string[] = [];
  let answer: (host: string) => Response | Promise<Response> = () => Response.json({ found: true, urduEnabled: true, defaultLang: "en" });

  beforeAll(async () => {
    vi.stubEnv("VERCEL", "");
    vi.stubGlobal("fetch", async (url: string | URL) => {
      calls.push(String(url));
      return answer(new URL(String(url)).searchParams.get("host") ?? "");
    });
    vi.resetModules();
    ({ proxy: proxyFn } = await import("@/proxy"));
  });
  afterAll(() => vi.unstubAllGlobals());

  it("rewrites /ur/... with the query kept, sets sf_lang and forwards the choice to the render", async () => {
    const res = await proxyFn(req("pizza.example.pk", "/ur/menu?cat=deals"));
    const url = new URL(res.headers.get("x-middleware-rewrite") as string);
    expect(url.pathname).toBe("/_sites/pizza.example.pk/ur/menu");
    expect(url.search).toBe("?cat=deals");
    expect(res.cookies.get("sf_lang")).toMatchObject({ value: "ur", path: "/", sameSite: "lax", maxAge: 31536000 });
    expect(res.headers.get("x-middleware-request-cookie")).toContain("sf_lang=ur");
    expect(res.headers.get("x-middleware-request-x-tenant-host")).toBe("pizza.example.pk");
    // the lookup goes to the platform origin, never to the request host
    expect(calls).toEqual(["https://example.pk/api/lang/default?host=pizza.example.pk"]);
  });

  it("308-redirects /en/... on an English-default store, keeping the query, uncached, with the cookie", async () => {
    const res = await proxyFn(req("pizza.example.pk", "/en/menu?cat=deals&x=1"));
    expect(res.status).toBe(308);
    const loc = new URL(res.headers.get("location") as string);
    expect(`${loc.pathname}${loc.search}`).toBe("/menu?cat=deals&x=1");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.cookies.get("sf_lang")?.value).toBe("en");
    expect(res.headers.get("x-middleware-rewrite")).toBeNull();
    // memoised: one lookup per host
    expect(calls.filter((c) => c.includes("host=pizza.example.pk"))).toHaveLength(1);
  });

  it("Urdu-default store: /en/... is the prefixed language, /ur/... redirects", async () => {
    answer = () => Response.json({ found: true, urduEnabled: true, defaultLang: "ur" });
    const en = await proxyFn(req("urdu-store.example.pk", "/en/shop"));
    expect(new URL(en.headers.get("x-middleware-rewrite") as string).pathname).toBe("/_sites/urdu-store.example.pk/en/shop");
    const ur = await proxyFn(req("urdu-store.example.pk", "/ur/shop", { cookie: "sf_lang=ur" }));
    expect(ur.status).toBe(308);
    expect(new URL(ur.headers.get("location") as string).pathname).toBe("/shop");
    expect(ur.headers.get("set-cookie")).toBeNull();
  });

  it("a failed lookup only skips the redirect decision", async () => {
    answer = () => {
      throw new Error("network down");
    };
    const res = await proxyFn(req("down.example.pk", "/en/menu"));
    expect(res.status).toBe(200);
    expect(new URL(res.headers.get("x-middleware-rewrite") as string).pathname).toBe("/_sites/down.example.pk/en/menu");
    answer = () => new Response("oops", { status: 503 });
    const res2 = await proxyFn(req("busy.example.pk", "/en/menu"));
    expect(new URL(res2.headers.get("x-middleware-rewrite") as string).pathname).toBe("/_sites/busy.example.pk/en/menu");
  });

  it("unprefixed, excluded and platform requests never call the lookup and stay synchronous", () => {
    const before = calls.length;
    for (const [host, p] of [
      ["pizza.example.pk", "/menu"],
      ["pizza.example.pk", "/ur/admin/orders"],
      ["pizza.example.pk", "/ur/robots.txt"],
      ["example.pk", "/ur"],
    ] as const) {
      const res = proxyFn(req(host, p));
      expect(res instanceof Promise, `${host}${p}`).toBe(false);
    }
    expect(calls.length).toBe(before);
    const admin = proxyFn(req("pizza.example.pk", "/ur/admin/orders?x=1")) as NextResponse;
    expect(admin.status).toBe(308);
    const loc = new URL(admin.headers.get("location") as string);
    expect(`${loc.pathname}${loc.search}`).toBe("/admin/orders?x=1");
  });
});

describe("config.matcher: language lookup endpoint", () => {
  function matches(path: string): boolean {
    const source = config.matcher[0];
    const inner = source.slice(source.indexOf("("), source.lastIndexOf(")") + 1);
    return new RegExp(`^/${inner}$`).test(path);
  }

  it("skips /api/lang/default (it reads its host from the query) but still runs on /api/lang and prefixed pages", () => {
    expect(matches("/api/lang/default")).toBe(false);
    for (const p of ["/api/lang", "/ur", "/ur/shop/x", "/en/menu", "/ur/sitemap.xml"]) expect(matches(p), p).toBe(true);
  });
});
