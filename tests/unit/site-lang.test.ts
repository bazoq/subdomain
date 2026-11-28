import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Language + tenant resolution in src/server/site.ts.
 *
 *  - `currentLang()` (Server Actions / Route Handlers): `sf_lang` cookie wins, then the tenant's
 *    `settings.languages.defaultLang`; Urdu only when the tenant enabled it.
 *  - `siteLang()` / `getSiteContext()` (public page rendering, ISR): the same rule, but the visitor's choice comes
 *    from the tenant tree's `lang` root param (`en` | `ur` | `d`, set by proxy.ts) and the tenant from the cached
 *    lookup for the `host` root param. They must never touch cookies() or headers(), or the pages stop being
 *    cacheable — guarded below.
 * Next's request APIs, the root params and the tenant lookups are stubbed — no request scope, no database.
 */

type TenantStub = {
  tenant: { id: string; status: "ACTIVE" | "DRAFT" | "SUSPENDED" };
  settings: { languages: { urduEnabled: boolean; defaultLang?: "en" | "ur" }; business?: { nameUr?: string } };
};

const state = vi.hoisted(() => ({
  cookie: undefined as string | undefined,
  tenant: null as null | TenantStub,
  cookiesCalls: 0,
  cachedLookups: [] as string[],
  draftMode: false,
  staffSession: false,
  sessionLookups: 0,
}));

vi.mock("next/headers", () => ({
  cookies: async () => {
    state.cookiesCalls++;
    return { get: (name: string) => (name === "sf_lang" && state.cookie !== undefined ? { name, value: state.cookie } : undefined) };
  },
  draftMode: async () => ({ isEnabled: state.draftMode }),
}));
vi.mock("@/server/auth/session", () => ({
  getTenantSession: async () => {
    state.sessionLookups++;
    return state.staffSession ? { id: "staff" } : null;
  },
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  },
}));
vi.mock("@/server/tenant", () => ({
  getCurrentTenant: async () => state.tenant,
  getCachedTenantByHost: async (host: string) => {
    state.cachedLookups.push(host);
    return host === "bakery.example.pk" ? state.tenant : null;
  },
  isValidHostname: (h: string) => /^[a-z0-9.-]+$/.test(h) && h.length > 0,
}));
// The real SiteContext carries the tenant row and parsed settings; getSiteContext localizes `tenant.name` from them.
vi.mock("@/server/site-content", () => ({
  buildSiteContext: vi.fn(async (tc: TenantStub, lang: string) => ({ lang, tenant: { name: "Sugar & Flour" }, settings: tc.settings })),
}));

const { currentLang, getSiteContext, siteContentVisible, siteLang, LANG_COOKIE } = await import("@/server/site");
const { buildSiteContext } = await import("@/server/site-content");
// aliased to tests/stubs/root-params.ts by vitest.config.mts
const { setRootParams } = (await import("next/root-params")) as unknown as { setRootParams: (p: { host?: string; lang?: string }) => void };

const tenant = (urduEnabled: boolean, defaultLang?: "en" | "ur", nameUr?: string, status: TenantStub["tenant"]["status"] = "ACTIVE"): TenantStub => ({
  tenant: { id: "t1", status },
  settings: { languages: { urduEnabled, defaultLang }, ...(nameUr === undefined ? {} : { business: { nameUr } }) },
});

/** Render the "page" for host + lang segment (React's request cache does not exist in unit tests). */
function page(lang: "en" | "ur" | "d" | string, host = "bakery.example.pk") {
  setRootParams({ host, lang });
}

beforeEach(() => {
  state.cookie = undefined;
  state.tenant = null;
  state.cookiesCalls = 0;
  state.cachedLookups = [];
  state.draftMode = false;
  state.staffSession = false;
  state.sessionLookups = 0;
  page("d");
});

describe("siteContentVisible / getSiteContext gate (unpublished and suspended sites)", () => {
  it("shows ACTIVE sites without looking at any session", async () => {
    state.tenant = tenant(false);
    expect(await siteContentVisible()).toBe(true);
    expect(state.sessionLookups).toBe(0);
  });

  it("never renders a DRAFT site's content outside Draft Mode — not even for a signed-in visitor", async () => {
    state.tenant = tenant(false, "en", undefined, "DRAFT");
    state.staffSession = true;
    expect(await siteContentVisible()).toBe(false);
    await expect(getSiteContext()).rejects.toThrow(/404/);
    expect(state.sessionLookups).toBe(0); // the cached path never reads the session cookie
  });

  it("shows a DRAFT site in Draft Mode only to tenant staff", async () => {
    state.tenant = tenant(false, "en", undefined, "DRAFT");
    state.draftMode = true;
    expect(await siteContentVisible()).toBe(false);
    state.staffSession = true;
    expect(await siteContentVisible()).toBe(true);
    expect(await getSiteContext()).toMatchObject({ lang: "en" });
  });

  it("never renders a SUSPENDED site's content, whatever the mode", async () => {
    state.tenant = tenant(false, "en", undefined, "SUSPENDED");
    state.draftMode = true;
    state.staffSession = true;
    expect(await siteContentVisible()).toBe(false);
    await expect(getSiteContext()).rejects.toThrow(/404/);
  });

  it("is false for unknown hosts", async () => {
    page("d", "unknown.example.pk");
    expect(await siteContentVisible()).toBe(false);
  });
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

describe("siteLang (public page rendering)", () => {
  it("uses the tenant default for the `d` segment and the visitor's choice for `en` / `ur`", async () => {
    state.tenant = tenant(true, "ur");
    expect(await siteLang()).toBe("ur");
    page("en");
    expect(await siteLang()).toBe("en");
    state.tenant = tenant(true, "en");
    page("ur");
    expect(await siteLang()).toBe("ur");
  });

  it("never returns Urdu when the tenant has not enabled it", async () => {
    state.tenant = tenant(false, "ur");
    page("ur");
    expect(await siteLang()).toBe("en");
  });

  it("treats anything but en/ur as no choice", async () => {
    state.tenant = tenant(true, "ur");
    for (const seg of ["fr", "UR", "", "d"]) {
      page(seg);
      expect(await siteLang(), seg).toBe("ur");
    }
  });
});

describe("getSiteContext (public page rendering)", () => {
  it("builds the site context in the resolved language (tenant default Urdu)", async () => {
    state.tenant = tenant(true, "ur");
    expect(await getSiteContext()).toMatchObject({ lang: "ur", tenant: { name: "Sugar & Flour" } });
    expect(buildSiteContext).toHaveBeenCalledWith(state.tenant, "ur");
    expect(state.cachedLookups).toContain("bakery.example.pk");
  });

  it("forces English for tenants without Urdu even on an Urdu page", async () => {
    state.tenant = tenant(false, "ur");
    page("ur");
    expect(await getSiteContext()).toMatchObject({ lang: "en" });
  });

  it("shows the Urdu business name (Settings › Business) on Urdu pages only, and only when it is in Urdu script", async () => {
    state.tenant = tenant(true, "ur", "شوگر اینڈ فلور");
    expect(await getSiteContext()).toMatchObject({ lang: "ur", tenant: { name: "شوگر اینڈ فلور" } });
    page("en");
    expect(await getSiteContext()).toMatchObject({ lang: "en", tenant: { name: "Sugar & Flour" } });
    page("d");
    state.tenant = tenant(true, "ur", "Sugar and Flour");
    expect(await getSiteContext()).toMatchObject({ lang: "ur", tenant: { name: "Sugar & Flour" } });
  });

  it("calls notFound for unknown hosts and never looks up a malformed host", async () => {
    page("en", "unknown.example.pk");
    await expect(getSiteContext()).rejects.toThrow(/404/);
    state.cachedLookups = [];
    page("en", "BAD HOST/../x");
    await expect(getSiteContext()).rejects.toThrow(/404/);
    expect(state.cachedLookups).toEqual([]);
  });

  it("never reads cookies (or the page could not be ISR-cached), whatever the visitor's cookie says", async () => {
    state.tenant = tenant(true, "en");
    state.cookie = "ur";
    page("d");
    expect(await getSiteContext()).toMatchObject({ lang: "en" });
    expect(await siteLang()).toBe("en");
    expect(state.cookiesCalls).toBe(0);
  });
});
