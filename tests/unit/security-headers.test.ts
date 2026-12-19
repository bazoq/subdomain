import { describe, expect, it } from "vitest";
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import { buildCsp, securityHeaders, type HeaderRule } from "../../next.config";

/** Next's own matcher for header sources (custom-routes semantics), so regex sources are checked as Next runs them. */
function sourceMatches(source: string, path: string): boolean {
  return Boolean(getPathMatch(source, { strict: true, removeUnnamedParams: true })(path));
}

/** Same semantics as Next's matchHas for `type: "host"`: `^value$` on the lower-cased hostname without port. */
const hostMatches = (value: string, host: string) => new RegExp(`^${value}$`).test(host.split(":", 1)[0].toLowerCase());

/** Final response headers for a request (later rules override earlier ones with the same key). */
function headersFor(rules: HeaderRule[], host: string, path: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const r of rules) {
    if (!sourceMatches(r.source, path)) continue;
    if (r.has && !r.has.every((h) => hostMatches(h.value, host))) continue;
    if (r.missing && r.missing.some((h) => hostMatches(h.value, host))) continue;
    for (const h of r.headers) out[h.key.toLowerCase()] = h.value;
  }
  return out;
}

const directive = (csp: string, name: string) => csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";

describe("securityHeaders (production)", () => {
  const rules = securityHeaders({ rootDomain: "Baxoq.PK", isDev: false, r2Account: "abc123" });
  const at = (host: string, path = "/") => headersFor(rules, host, path);

  it("HSTS: includeSubDomains + preload only on the platform zone, plain max-age on tenant custom domains", () => {
    for (const h of ["baxoq.pk", "www.baxoq.pk", "damascus.baxoq.pk", "demo-blades-01.baxoq.pk", "a.b.baxoq.pk:443"])
      expect(at(h)["strict-transport-security"], h).toBe("max-age=63072000; includeSubDomains; preload");
    for (const h of ["damascusforge.pk", "www.damascusforge.pk", "baxoq.pk.evil.com", "evilbaxoq.pk", "baxoq-pk.com"])
      expect(at(h)["strict-transport-security"], h).toBe("max-age=31536000");
  });

  it("tenant public pages: tracking hosts allowed, framed only by itself and the platform root", () => {
    const csp = at("damascusforge.pk", "/shop")["content-security-policy"];
    expect(directive(csp, "script-src")).toContain("'unsafe-inline'");
    expect(directive(csp, "script-src")).not.toContain("'unsafe-eval'");
    for (const host of ["https://www.googletagmanager.com", "https://connect.facebook.net", "https://analytics.tiktok.com", "https://www.googleadservices.com"])
      expect(directive(csp, "script-src"), host).toContain(host);
    for (const host of ["https://*.google-analytics.com", "https://*.analytics.google.com", "https://www.facebook.com", "https://*.tiktokw.us", "https://*.g.doubleclick.net", "https://abc123.r2.cloudflarestorage.com"])
      expect(directive(csp, "connect-src"), host).toContain(host);
    expect(directive(csp, "frame-src")).toContain("https://td.doubleclick.net");
    expect(directive(csp, "frame-ancestors")).toBe("frame-ancestors 'self' https://baxoq.pk");
    expect(csp).not.toContain("*.baxoq.pk");
    expect(csp).toContain("upgrade-insecure-requests");
    expect(at("damascusforge.pk")["cross-origin-opener-policy"]).toBe("same-origin-allow-popups");
    // a tenant subdomain is a tenant too
    expect(directive(at("damascus.baxoq.pk")["content-security-policy"], "script-src")).toContain("https://connect.facebook.net");
  });

  it("platform host: no tracking hosts, framed only by itself", () => {
    for (const h of ["baxoq.pk", "www.baxoq.pk"]) {
      const csp = at(h, "/templates")["content-security-policy"];
      expect(csp, h).not.toContain("facebook");
      expect(csp, h).not.toContain("googletagmanager");
      expect(directive(csp, "frame-ancestors"), h).toBe("frame-ancestors 'self'");
    }
  });

  it("admin / super: never framed, no tracking hosts, COOP same-origin, noindex (on every host)", () => {
    for (const [h, p] of [
      ["damascusforge.pk", "/admin"],
      ["damascusforge.pk", "/admin/settings"],
      ["damascus.baxoq.pk", "/admin/orders/1"],
      ["baxoq.pk", "/super"],
      ["baxoq.pk", "/super/tenants"],
    ]) {
      const hd = at(h, p);
      expect(hd["x-frame-options"], p).toBe("DENY");
      expect(hd["cross-origin-opener-policy"], p).toBe("same-origin");
      expect(hd["x-robots-tag"], p).toContain("noindex");
      expect(directive(hd["content-security-policy"], "frame-ancestors"), p).toBe("frame-ancestors 'none'");
      expect(hd["content-security-policy"], p).not.toContain("facebook");
    }
    // "/administrator" is not an admin path
    expect(at("damascusforge.pk", "/administrator")["x-frame-options"]).toBe("SAMEORIGIN");
  });

  it("/media/* keeps its own headers; /api is no-store", () => {
    expect(at("damascusforge.pk", "/media/t/x/public/a.webp")).toEqual({});
    expect(at("damascusforge.pk", "/api/lang")["cache-control"]).toBe("no-store");
    expect(at("damascusforge.pk", "/api/pay/safepay/start")["cache-control"]).toBe("no-store");
    // the proxy's language lookup keeps the short CDN cache it sets itself
    expect(at("damascusforge.pk", "/api/lang/default")["cache-control"]).toBeUndefined();
  });

  it("host patterns are anchored and dots are escaped", () => {
    const hosts = rules.flatMap((r) => [...(r.has ?? []), ...(r.missing ?? [])]).map((h) => h.value);
    expect(hosts.length).toBeGreaterThan(0);
    for (const v of hosts) {
      expect(v).toContain("baxoq\\.pk");
      expect(() => new RegExp(`^${v}$`)).not.toThrow();
    }
  });
});

describe("securityHeaders (development)", () => {
  const rules = securityHeaders({ rootDomain: "localhost", isDev: true });
  it("no HSTS, dev allowances, tenant hosts under *.localhost keep the tenant policy", () => {
    const tenant = headersFor(rules, "demo-blades-01.localhost:3000", "/");
    expect(tenant["strict-transport-security"]).toBeUndefined();
    const csp = tenant["content-security-policy"];
    expect(directive(csp, "script-src")).toContain("'unsafe-eval'");
    expect(directive(csp, "script-src")).toContain("https://www.googletagmanager.com");
    expect(directive(csp, "connect-src")).toContain("ws:");
    expect(directive(csp, "frame-ancestors")).toBe("frame-ancestors 'self' http://localhost:*");
    expect(csp).not.toContain("upgrade-insecure-requests");
    expect(headersFor(rules, "localhost:3000", "/")["content-security-policy"]).not.toContain("googletagmanager");
  });
});

describe("buildCsp", () => {
  it("adds tracking hosts only when asked and strips junk from the R2 account id", () => {
    const env = { rootDomain: "baxoq.pk", isDev: false, r2Account: "ab c;1" };
    const plain = buildCsp(env, { frameAncestors: "'none'", tracking: false });
    expect(plain).not.toMatch(/facebook|tiktok|google-analytics/);
    expect(directive(plain, "connect-src")).toBe("connect-src 'self' https://abc1.r2.cloudflarestorage.com");
    expect(buildCsp(env, { frameAncestors: "'none'", tracking: true })).toContain("https://analytics.tiktok.com");
  });
});
