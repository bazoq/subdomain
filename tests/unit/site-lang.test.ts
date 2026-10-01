import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * `currentLang()` / `getSiteContext()` (src/server/site.ts): cookie wins, then the tenant's
 * `settings.languages.defaultLang`; Urdu is only honoured when the tenant enabled it. The tenant lookup
 * and Next's `cookies()` are mocked — no request scope, no database.
 */

type TenantStub = { settings: { languages: { urduEnabled: boolean; defaultLang?: "en" | "ur" }; business?: { nameUr?: string } } };

const state = vi.hoisted(() => ({
  cookie: undefined as string | undefined,
  tenant: null as null | TenantStub,
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (name === "sf_lang" && state.cookie !== undefined ? { name, value: state.cookie } : undefined) }),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  },
}));
vi.mock("@/server/tenant", () => ({ getCurrentTenant: async () => state.tenant }));
// The real SiteContext carries the tenant row and parsed settings; getSiteContext localizes `tenant.name` from them.
vi.mock("@/server/site-content", () => ({
  buildSiteContext: vi.fn(async (tc: TenantStub, lang: string) => ({ lang, tenant: { name: "Sugar & Flour" }, settings: tc.settings })),
}));

const { currentLang, getSiteContext, LANG_COOKIE } = await import("@/server/site");
const { buildSiteContext } = await import("@/server/site-content");

const tenant = (urduEnabled: boolean, defaultLang?: "en" | "ur", nameUr?: string): TenantStub => ({
  settings: { languages: { urduEnabled, defaultLang }, ...(nameUr === undefined ? {} : { business: { nameUr } }) },
});

beforeEach(() => {
  state.cookie = undefined;
  state.tenant = null;
});

describe("currentLang", () => {
  it("uses the tenant default language when the visitor has no cookie", async () => {
    state.tenant = tenant(true, "ur");
    expect(await currentLang()).toBe("ur");
    state.tenant = tenant(true, "en");
    expect(await currentLang()).toBe("en");
    state.tenant = tenant(true);
    expect(await currentLang()).toBe("en");
  });

  it("lets the visitor cookie override the tenant default", async () => {
    state.tenant = tenant(true, "ur");
    state.cookie = "en";
    expect(await currentLang()).toBe("en");
    state.tenant = tenant(true, "en");
    state.cookie = "ur";
    expect(await currentLang()).toBe("ur");
  });

  it("never returns Urdu when the tenant has not enabled it", async () => {
    state.tenant = tenant(false, "ur");
    expect(await currentLang()).toBe("en");
    state.cookie = "ur";
    expect(await currentLang()).toBe("en");
  });

  it("ignores garbage cookie values", async () => {
    state.tenant = tenant(true, "ur");
    state.cookie = "fr";
    expect(await currentLang()).toBe("ur");
    state.cookie = "";
    expect(await currentLang()).toBe("ur");
  });

  it("falls back to the cookie only when no tenant is resolved", async () => {
    expect(await currentLang()).toBe("en");
    state.cookie = "ur";
    expect(await currentLang()).toBe("ur");
    state.cookie = "xx";
    expect(await currentLang()).toBe("en");
  });

  it("reads the documented cookie name", () => {
    expect(LANG_COOKIE).toBe("sf_lang");
  });
});

describe("getSiteContext", () => {
  it("builds the site context in the resolved language (tenant default Urdu)", async () => {
    state.tenant = tenant(true, "ur");
    expect(await getSiteContext()).toMatchObject({ lang: "ur", tenant: { name: "Sugar & Flour" } });
    expect(buildSiteContext).toHaveBeenCalledWith(state.tenant, "ur");
  });

  it("forces English for tenants without Urdu even with an Urdu cookie", async () => {
    state.tenant = tenant(false, "ur");
    state.cookie = "ur";
    expect(await getSiteContext()).toMatchObject({ lang: "en" });
  });

  it("shows the Urdu business name (Settings › Business) on Urdu pages only, and only when it is in Urdu script", async () => {
    state.tenant = tenant(true, "ur", "شوگر اینڈ فلور");
    expect(await getSiteContext()).toMatchObject({ lang: "ur", tenant: { name: "شوگر اینڈ فلور" } });
    state.cookie = "en";
    expect(await getSiteContext()).toMatchObject({ lang: "en", tenant: { name: "Sugar & Flour" } });
    state.cookie = undefined;
    state.tenant = tenant(true, "ur", "Sugar and Flour");
    expect(await getSiteContext()).toMatchObject({ lang: "ur", tenant: { name: "Sugar & Flour" } });
  });

  it("calls notFound for unknown hosts", async () => {
    await expect(getSiteContext()).rejects.toThrow(/404/);
  });
});
