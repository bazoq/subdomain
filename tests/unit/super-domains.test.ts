import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { validateHostname, validateSubdomain } = await import("@/server/super/provision");
const { dnsPointsToVercel, domainVerdict, isPrivateAddress } = await import("@/server/super/domain-status");

const { normaliseHost, resolveRewrite } = await import("@/proxy");

const ROOT = "baxoq.pk";

function host(raw: string) {
  const r = validateHostname(raw, ROOT);
  return r.ok ? r.hostname : `ERR ${r.error}`;
}

describe("validateHostname (super admin domain entry)", () => {
  it("normalises case, whitespace and a trailing dot", () => {
    expect(host("  WWW.Damascus-Forge.PK. ")).toBe("www.damascus-forge.pk");
    expect(host("damascusforge.com")).toBe("damascusforge.com");
  });

  it("reduces a pasted URL to its hostname but refuses paths, ports and logins", () => {
    expect(host("https://www.damascusforge.pk/")).toBe("www.damascusforge.pk");
    expect(host("http://damascusforge.pk")).toBe("damascusforge.pk");
    expect(host("https://damascusforge.pk/shop")).toMatch(/^ERR Enter a hostname only/);
    expect(host("https://damascusforge.pk:8443")).toMatch(/^ERR/);
    expect(host("https://user:pw@damascusforge.pk")).toMatch(/^ERR/);
    expect(host("ftp://damascusforge.pk")).toMatch(/^ERR/);
    expect(host("damascusforge.pk/shop")).toMatch(/^ERR Enter a hostname only/);
    expect(host("damascusforge.pk:3000")).toMatch(/port/);
  });

  it("converts internationalised names to punycode (what browsers send) and keeps punycode as is", () => {
    expect(host("café.pk")).toBe("xn--caf-dma.pk");
    expect(host("www.jérémie.fr")).toBe("www.xn--jrmie-bsab.fr");
    expect(host("xn--caf-dma.pk")).toBe("xn--caf-dma.pk");
  });

  it("refuses wildcards, IP addresses and malformed labels", () => {
    expect(host("*.damascusforge.pk")).toMatch(/^ERR Wildcard/);
    expect(host("*")).toMatch(/^ERR Wildcard/);
    expect(host("192.168.1.10")).toMatch(/IP address/);
    expect(host("shop.123")).toMatch(/IP address/);
    expect(host("-bad.pk")).toMatch(/not a valid DNS label/);
    expect(host("bad-.pk")).toMatch(/not a valid DNS label/);
    expect(host("a..pk")).toMatch(/not a valid DNS label/);
    expect(host("under_score.pk")).toMatch(/not a valid DNS label/);
    expect(host("localhost")).toMatch(/full hostname/);
    expect(host("")).toMatch(/required/);
    expect(host(`${"a".repeat(64)}.pk`)).toMatch(/not a valid DNS label/);
  });

  it("protects the platform's own hosts", () => {
    expect(host("baxoq.pk")).toMatch(/reserved for the platform/);
    expect(host("WWW.BAXOQ.PK.")).toMatch(/reserved for the platform/);
    expect(host("admin.baxoq.pk")).toMatch(/reserved/);
    expect(host("api.baxoq.pk")).toMatch(/reserved/);
    expect(host("a.b.baxoq.pk")).toMatch(/Only one level/);
    expect(host("shop.baxoq.pk")).toBe("shop.baxoq.pk");
    expect(host("my-app.vercel.app")).toMatch(/vercel\.app/);
    expect(host("vercel.app")).toMatch(/vercel\.app/);
    // a look-alike that merely ends with the root text is a different domain
    expect(host("notbaxoq.pk")).toBe("notbaxoq.pk");
  });
});

describe("validateSubdomain", () => {
  it("accepts a label or a pasted label.root, refuses reserved and malformed labels", () => {
    expect(validateSubdomain("Damascus-Forge", ROOT)).toEqual({ ok: true, label: "damascus-forge" });
    expect(validateSubdomain("damascus-forge.baxoq.pk", ROOT)).toEqual({ ok: true, label: "damascus-forge" });
    expect(validateSubdomain("www", ROOT)).toMatchObject({ ok: false });
    expect(validateSubdomain("super", ROOT)).toMatchObject({ ok: false });
    expect(validateSubdomain("a.b", ROOT)).toMatchObject({ ok: false });
    expect(validateSubdomain("", ROOT)).toMatchObject({ ok: false });
  });
});

describe("domain status classification", () => {
  const none = { a: [], aaaa: [], cname: [] };

  it("recognises Vercel DNS: project CNAME, legacy CNAME, the root's own A record and documented IPs", () => {
    expect(dnsPointsToVercel({ ...none, cname: ["d1d4fc829fe7bc7c.vercel-dns-017.com"] })).toBe(true);
    expect(dnsPointsToVercel({ ...none, cname: ["cname.vercel-dns.com"] })).toBe(true);
    expect(dnsPointsToVercel({ ...none, a: ["76.76.21.21"] })).toBe(true);
    expect(dnsPointsToVercel({ ...none, a: ["216.198.79.1"] })).toBe(true);
    expect(dnsPointsToVercel({ ...none, a: ["64.29.17.1"] }, ["64.29.17.1"])).toBe(true);
    expect(dnsPointsToVercel({ ...none, a: ["76.76.21.21", "185.10.10.10"] })).toBe(false); // an old host record left behind
    expect(dnsPointsToVercel({ ...none, a: ["185.10.10.10"] })).toBe(false);
    expect(dnsPointsToVercel({ ...none, cname: ["evilvercel-dns.com.example.org"] })).toBe(false);
    expect(dnsPointsToVercel(none)).toBe(false);
  });

  it("gives one verdict per situation", () => {
    const base = { hostname: "www.damascusforge.pk", records: none, httpStatus: null, healthOk: false };
    expect(domainVerdict({ ...base, hostname: "shop.localhost" }).verdict).toBe("local");
    expect(domainVerdict(base).verdict).toBe("dns_missing");
    expect(domainVerdict({ ...base, records: { ...none, a: ["185.10.10.10"] } }).verdict).toBe("dns_wrong");
    expect(domainVerdict({ ...base, records: { ...none, cname: ["x.vercel-dns-017.com"] }, tlsError: true }).verdict).toBe("waiting_ssl");
    expect(domainVerdict({ ...base, records: { ...none, cname: ["x.vercel-dns-017.com"] } }).verdict).toBe("waiting_ssl");
    expect(domainVerdict({ ...base, records: { ...none, a: ["76.76.21.21"] }, httpStatus: 404 }).verdict).toBe("error");
    expect(domainVerdict({ ...base, records: { ...none, a: ["76.76.21.21"] }, httpStatus: 308, location: "https://www.damascusforge.pk/api/health" })).toMatchObject({ verdict: "redirects" });
    const live = domainVerdict({ ...base, records: { a: ["76.76.21.21"], aaaa: ["2001:db8::1"], cname: [] }, httpStatus: 200, healthOk: true });
    expect(live.verdict).toBe("live");
    expect(live.advice).toMatch(/AAAA/);
  });

  it("treats private, loopback, link-local and mapped addresses as private", () => {
    for (const ip of ["10.0.0.1", "127.0.0.1", "169.254.169.254", "172.16.0.1", "172.31.255.255", "192.168.0.1", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"]) {
      expect(isPrivateAddress(ip), ip).toBe(true);
    }
    for (const ip of ["76.76.21.21", "216.198.79.1", "172.32.0.1", "8.8.8.8"]) expect(isPrivateAddress(ip), ip).toBe(false);
  });
});

describe("proxy host handling for attached custom domains", () => {
  it("serves apex and www of a custom domain as tenant hosts (the www/apex redirect is Vercel's, not the proxy's)", () => {
    expect(resolveRewrite("damascusforge.pk", "/", ROOT)).toMatchObject({ kind: "tenant", host: "damascusforge.pk", pathname: "/_sites/damascusforge.pk/d" });
    expect(resolveRewrite("www.damascusforge.pk", "/shop", ROOT)).toMatchObject({ kind: "tenant", host: "www.damascusforge.pk" });
  });

  it("canonicalises case, port and a trailing dot exactly like validateHostname stores them", () => {
    expect(resolveRewrite("WWW.DamascusForge.PK.:443", "/", ROOT)).toMatchObject({ kind: "tenant", host: "www.damascusforge.pk" });
    expect(normaliseHost("WWW.DamascusForge.PK.")).toBe(host("WWW.DamascusForge.PK."));
    expect(normaliseHost("xn--caf-dma.pk")).toBe(host("café.pk"));
  });

  it("refuses raw Unicode or wildcard Host headers (browsers send punycode) and keeps the platform hosts", () => {
    expect(resolveRewrite("café.pk", "/", ROOT)).toEqual({ kind: "bad", status: 400, reason: "host" });
    expect(resolveRewrite("*.damascusforge.pk", "/", ROOT)).toEqual({ kind: "bad", status: 400, reason: "host" });
    expect(resolveRewrite("baxoq.pk", "/super", ROOT)).toMatchObject({ kind: "root" });
    expect(resolveRewrite("www.baxoq.pk", "/", ROOT)).toMatchObject({ kind: "root" });
    // an unknown host still reaches the tenant tree, which answers "This site is not set up yet" (noindex)
    expect(resolveRewrite("not-attached.pk", "/", ROOT)).toMatchObject({ kind: "tenant", host: "not-attached.pk" });
    // the super admin is never reachable on a store's domain
    expect(resolveRewrite("www.damascusforge.pk", "/super/login", ROOT)).toMatchObject({ kind: "block", status: 404 });
  });
});
