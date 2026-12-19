import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * GET /api/lang (language switch) and GET /api/lang/default (the proxy's language lookup).
 * The tenant lookups are stubbed: `currentHost()` is the proxy's x-tenant-host, `getCachedTenantByHost` the cached
 * host → tenant read.
 */

const state = vi.hoisted(() => ({
  host: "",
  tenants: {} as Record<string, { settings: { languages: { urduEnabled: boolean; defaultLang?: "en" | "ur" } } }>,
  fail: false,
  lookups: [] as string[],
}));

vi.mock("@/server/tenant", () => ({
  currentHost: async () => state.host,
  isValidHostname: (h: string) => /^[a-z0-9.-]{1,253}$/.test(h) && !h.startsWith("."),
  getCachedTenantByHost: async (h: string) => {
    state.lookups.push(h);
    if (state.fail) throw new Error("db down");
    return state.tenants[h] ?? null;
  },
}));

const { GET: switchLang } = await import("@/app/api/lang/route");
const { GET: defaultLang } = await import("@/app/api/lang/default/route");

function get(path: string, host = "shop.example.pk") {
  return new NextRequest(`https://${host}${path}`);
}

beforeEach(() => {
  state.host = "shop.example.pk";
  state.tenants = {
    "shop.example.pk": { settings: { languages: { urduEnabled: true, defaultLang: "en" } } },
    "urdu.example.pk": { settings: { languages: { urduEnabled: true, defaultLang: "ur" } } },
    "en-only.example.pk": { settings: { languages: { urduEnabled: false, defaultLang: "en" } } },
  };
  state.fail = false;
  state.lookups = [];
});

describe("GET /api/lang", () => {
  const go = async (query: string, host?: string) => {
    if (host) state.host = host;
    const res = await switchLang(get(`/api/lang?${query}`));
    return { status: res.status, location: res.headers.get("location"), cookie: res.cookies.get("sf_lang")?.value, cache: res.headers.get("cache-control") };
  };

  it("English-default store: Urdu goes to the /ur URL, English to the unprefixed one; cookie set as before", async () => {
    expect(await go(`to=ur&back=${encodeURIComponent("/shop?q=talwar&page=2")}`)).toEqual({ status: 303, location: "/ur/shop?q=talwar&page=2", cookie: "ur", cache: "no-store" });
    expect(await go(`to=en&back=${encodeURIComponent("/ur/shop?q=talwar")}`)).toMatchObject({ location: "/shop?q=talwar", cookie: "en" });
    expect(await go("to=ur&back=/")).toMatchObject({ location: "/ur" });
    expect(await go("to=en&back=/ur")).toMatchObject({ location: "/" });
    expect(state.lookups.every((h) => h === "shop.example.pk")).toBe(true);
  });

  it("Urdu-default store: English goes to /en, Urdu to the unprefixed URL", async () => {
    expect(await go("to=en&back=/policies/terms", "urdu.example.pk")).toMatchObject({ location: "/en/policies/terms", cookie: "en" });
    expect(await go("to=ur&back=/en/policies/terms", "urdu.example.pk")).toMatchObject({ location: "/policies/terms", cookie: "ur" });
  });

  it("admin paths and stores without Urdu are never prefixed", async () => {
    expect(await go("to=ur&back=/admin/orders")).toMatchObject({ location: "/admin/orders", cookie: "ur" });
    expect(await go("to=ur&back=/shop", "en-only.example.pk")).toMatchObject({ location: "/shop" });
  });

  it("keeps the open-redirect guard", async () => {
    for (const back of ["https://evil.example", "//evil.example", "/\\evil.example", "/%5Cevil", "javascript:alert(1)"]) {
      const r = await go(`to=ur&back=${encodeURIComponent(back)}`);
      expect(r.location, back).toBe("/ur");
    }
    // a prefix that would leave a scheme-relative path behind
    expect((await go(`to=en&back=${encodeURIComponent("/ur//evil.example")}`)).location).toBe("/");
    // anything other than "ur" means English
    expect(await go("to=xx&back=/shop")).toMatchObject({ location: "/shop", cookie: "en" });
  });

  it("platform host, unknown host or a failed lookup: back as given, minus a stale prefix", async () => {
    expect(await go("to=ur&back=/pricing", "example.pk")).toMatchObject({ location: "/pricing", cookie: "ur" });
    state.fail = true;
    expect(await go(`to=en&back=${encodeURIComponent("/ur/shop?x=1")}`)).toMatchObject({ location: "/shop?x=1", cookie: "en" });
    state.host = "";
    expect(await go("to=ur&back=/shop")).toMatchObject({ location: "/shop" });
  });
});

describe("GET /api/lang/default", () => {
  const ask = async (host: string) => {
    const res = await defaultLang(get(`/api/lang/default?host=${encodeURIComponent(host)}`, "example.pk"));
    return { status: res.status, body: await res.json(), cache: res.headers.get("cache-control") };
  };

  it("answers the site's language settings for a hostname, CDN-cacheable", async () => {
    expect(await ask("shop.example.pk")).toEqual({ status: 200, body: { found: true, urduEnabled: true, defaultLang: "en" }, cache: "public, max-age=0, s-maxage=300, stale-while-revalidate=600" });
    expect((await ask("Urdu.Example.PK")).body).toEqual({ found: true, urduEnabled: true, defaultLang: "ur" });
    expect((await ask("en-only.example.pk")).body).toEqual({ found: true, urduEnabled: false, defaultLang: "en" });
    expect((await ask("nobody.example.pk")).body).toEqual({ found: false });
  });

  it("rejects malformed hosts without a lookup and never caches a failure", async () => {
    for (const bad of ["", "a b", "evil.example/x"]) {
      const r = await ask(bad);
      expect(r.status, bad).toBe(400);
      expect(r.cache).toBe("no-store");
    }
    expect(state.lookups).toEqual([]);
    state.fail = true;
    expect(await ask("shop.example.pk")).toEqual({ status: 503, body: { found: false }, cache: "no-store" });
  });
});
