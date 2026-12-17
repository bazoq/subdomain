import { describe, expect, it, vi } from "vitest";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CATEGORY_MAP, type CategoryKey } from "@/lib/categories";
import { parseSettings } from "@/lib/tenant-settings";
import type { Lang } from "@/lib/i18n";
import type { TenantContext } from "@/server/tenant";
import { POLICY_SLUGS, aliasPolicy, type PolicySlug } from "@/modules/legal/meta";
import { DEFAULT_LEGAL, legalFieldErrors, legalSettingsWriteSchema, parseLegalSettings, toStoredLegal, type LegalSettings } from "@/modules/legal/settings";
import { buildTokenValues, type TokenValues } from "@/modules/legal/tokens";
import { inlineText, parseMarkdown, resolveDoc, resolveLine, resolvePolicy, selectDefault, toMarkdown, type Inline, type RBlock } from "@/modules/legal/resolve";
import { DEFAULT_POLICIES, profileFor, type Profile } from "@/modules/legal/content";
import { LegalConsentNote } from "@/modules/legal/ui/consent-note";

/**
 * Legal policies (src/modules/legal): token resolution with live store details and fallbacks, dropping of lines whose
 * details are missing, Urdu, owner overrides with tokens, settings validation, sitemap entries and /p alias redirects.
 * Prisma is mocked (server.ts → site-seo imports the db module); nothing touches a database.
 */

vi.mock("@/server/db", () => ({ db: {} }));
const server = await import("@/modules/legal/server");

const settings = (contact: Record<string, string> = {}, extra: Record<string, unknown> = {}) =>
  parseSettings({ contact: { phone: "", whatsapp: "", email: "", address: "", city: "", ...contact }, ...extra });

const FULL = settings(
  { phone: "+923001234567", whatsapp: "+923217654321", email: "info@damascusforge.pk", address: "12 Forge Road", city: "Wazirabad" },
  { business: { nameUr: "دمشق فورج" }, commerce: { defaultShippingFee: 250, freeShippingAbove: 10000 } },
);

function values(lang: Lang, opts: { s?: ReturnType<typeof settings>; legal?: Partial<LegalSettings>; name?: string } = {}): TokenValues {
  return buildTokenValues({
    tenantName: opts.name ?? "Damascus Forge",
    settings: opts.s ?? FULL,
    legal: { ...DEFAULT_LEGAL, ...opts.legal },
    lang,
    host: "damascusforge.pk",
    createdAt: new Date("2026-01-05T00:00:00Z"),
  });
}

/** Every text of a resolved block list, for "no raw token" checks. */
function allText(blocks: RBlock[]): string {
  return blocks
    .map((b) => (b.k === "p" || b.k === "h3" ? inlineText(b.c) : b.k === "zones" ? "" : b.items.map((i) => inlineText(i)).join("\n")))
    .join("\n");
}

describe("token values", () => {
  it("fills every token from the store row and settings; legalName falls back to the store name", () => {
    const v = values("en");
    expect(v).toMatchObject({
      storeName: "Damascus Forge",
      legalName: "Damascus Forge",
      tradingName: "",
      address: "12 Forge Road, Wazirabad",
      city: "Wazirabad",
      phone: "0300 1234567",
      whatsapp: "0321 7654321",
      email: "info@damascusforge.pk",
      domain: "damascusforge.pk",
      jurisdictionCity: "Wazirabad",
      returnDays: "7",
      minAge: "18",
      shippingFee: "Rs 250",
      freeShippingAbove: "Rs 10,000",
    });
    // no effective date set: the store's creation date
    expect(v.effectiveDate).toBe("05 Jan 2026");
  });

  it("uses the legal entity name and the trading name when they differ, and the owner's dates and numbers", () => {
    const v = values("en", { legal: { legalName: "DF Cutlery (Pvt.) Ltd.", jurisdictionCity: "Lahore", effectiveDate: "2026-12-16", returnDays: 14, minAge: 21 } });
    expect(v).toMatchObject({ legalName: "DF Cutlery (Pvt.) Ltd.", tradingName: "Damascus Forge", jurisdictionCity: "Lahore", returnDays: "14", minAge: "21" });
    expect(v.effectiveDate).toBe("16 Dec 2026");
  });

  it("Urdu: Urdu store name, Urdu city names, Urdu date and amounts; legal name falls back to the English one", () => {
    const v = values("ur", { legal: { legalName: "DF Cutlery (Pvt.) Ltd.", jurisdictionCity: "Lahore", effectiveDate: "2026-12-16" } });
    expect(v.storeName).toBe("دمشق فورج");
    expect(v.legalName).toBe("DF Cutlery (Pvt.) Ltd.");
    expect(v.jurisdictionCity).toBe("لاہور");
    expect(v.city).toBe("وزیرآباد");
    expect(v.address).toBe("12 Forge Road, Wazirabad"); // an English-only address keeps its English city (one script)
    expect(v.effectiveDate).toBe("16 دسمبر 2026");
    expect(v.shippingFee).toBe("250 روپے");
    // the Urdu legal name wins when set
    expect(values("ur", { legal: { legalName: "DF Cutlery", legalNameUr: "ڈی ایف کٹلری" } }).legalName).toBe("ڈی ایف کٹلری");
  });

  it("missing contact fields and zero amounts stay blank (their lines are dropped later)", () => {
    const v = values("en", { s: settings({}, { commerce: { defaultShippingFee: 0 } }) });
    for (const k of ["address", "city", "phone", "whatsapp", "email", "jurisdictionCity", "shippingFee", "freeShippingAbove"] as const) expect(v[k]).toBe("");
    expect(v.storeName).toBe("Damascus Forge");
  });
});

describe("resolveLine", () => {
  const v: TokenValues = { storeName: "Forge **X**", phone: "0300 1234567", email: "", domain: "forge.pk" };

  it("replaces tokens with text nodes (a store name is never parsed as markup)", () => {
    const out = resolveLine("Welcome to {storeName}.", v)!;
    expect(out).toEqual([{ k: "text", v: "Welcome to " }, { k: "token", key: "storeName", v: "Forge **X**" }, { k: "text", v: "." }]);
  });

  it("drops a line that needs a missing token, and an unknown token counts as missing", () => {
    expect(resolveLine("Email: {email}", v)).toBeNull();
    expect(resolveLine("Fax: {fax}", v)).toBeNull();
    expect(resolveLine("", v)).toBeNull();
  });

  it("drops only the optional [[ ]] part and tidies the punctuation left behind", () => {
    const out = resolveLine("Contact us[[ by email at {email}]][[ or call {phone}]], any day.", v)!;
    expect(inlineText(out)).toBe("Contact us or call 0300 1234567, any day.");
    expect(inlineText(resolveLine("Courts[[ at {city}]].", v)!)).toBe("Courts.");
  });

  it("parses bold and safe links; unsafe links render as text", () => {
    const out = resolveLine("**Note:** see [terms](/policies/terms) or [x](javascript:alert).", v)!;
    expect(out[0]).toEqual({ k: "strong", c: [{ k: "text", v: "Note:" }] });
    expect(out.find((n) => n.k === "link")).toMatchObject({ href: "/policies/terms", external: false });
    expect(inlineText(out)).toBe("Note: see terms or x.");
    expect(out.filter((n: Inline) => n.k === "link")).toHaveLength(1);
  });
});

describe("default policies", () => {
  const profiles: Profile[] = ["blades", "general"];
  const langs: Lang[] = ["en", "ur"];

  it("every policy, language and profile resolves with no raw token, bracket or empty section, and unique anchors", () => {
    for (const slug of POLICY_SLUGS)
      for (const lang of langs)
        for (const profile of profiles)
          for (const s of [FULL, settings()]) {
            const doc = resolveDoc(selectDefault(DEFAULT_POLICIES[slug], lang, profile), values(lang, { s }), { hasZones: true });
            const text = allText(doc.intro) + doc.sections.map((x) => x.titleText + allText(x.blocks)).join("\n");
            expect(text, `${slug}/${lang}/${profile}`).not.toMatch(/\{[A-Za-z]+\}|\[\[|\]\]|\*\*/);
            expect(doc.sections.length).toBeGreaterThan(3);
            expect(doc.sections.every((x) => x.blocks.length > 0 && x.titleText)).toBe(true);
            expect(new Set(doc.sections.map((x) => x.id)).size).toBe(doc.sections.length);
          }
  });

  it("English and Urdu defaults have the same structure (a translation never goes missing)", () => {
    for (const slug of POLICY_SLUGS)
      for (const profile of profiles) {
        const en = selectDefault(DEFAULT_POLICIES[slug], "en", profile);
        const ur = selectDefault(DEFAULT_POLICIES[slug], "ur", profile);
        expect(ur.sections.map((s) => s.id)).toEqual(en.sections.map((s) => s.id));
        expect(ur.sections.map((s) => s.blocks.length)).toEqual(en.sections.map((s) => s.blocks.length));
        for (const s of [...ur.intro, ...ur.sections.flatMap((x) => x.blocks)]) if (s.k === "p") expect(s.text).toMatch(/[؀-ۿ]/);
      }
  });

  it("the contact section keeps only the details that are set", () => {
    const sparse = settings({ email: "hello@forge.pk" });
    const doc = resolveDoc(selectDefault(DEFAULT_POLICIES.terms, "en", "blades"), values("en", { s: sparse }));
    const contact = allText(doc.sections.find((s) => s.id === "contact")!.blocks);
    expect(contact).toContain("Email: hello@forge.pk");
    expect(contact).toContain("Website: damascusforge.pk");
    expect(contact).not.toMatch(/Phone:|WhatsApp:|Address:/);
    // governing law without a city: no "at" clause, no gap
    const law = allText(doc.sections.find((s) => s.id === "governing-law")!.blocks);
    expect(law).toContain("The competent courts shall have exclusive jurisdiction");
  });

  it("blade clauses only for swords & knives stores", () => {
    expect(profileFor("blades")).toBe("blades");
    expect(profileFor("clothing")).toBe("general");
    const blades = allText(resolveDoc(selectDefault(DEFAULT_POLICIES.disclaimer, "en", "blades"), values("en")).sections.flatMap((s) => s.blocks));
    const general = allText(resolveDoc(selectDefault(DEFAULT_POLICIES.disclaimer, "en", "general"), values("en")).sections.flatMap((s) => s.blocks));
    expect(blades).toMatch(/swords, knives/);
    expect(general).not.toMatch(/sword|blade|knife|knives/i);
    expect(blades).toContain("not liable");
  });

  it("the shipping policy shows the zones table only when the store has zones, and the free-delivery line only when set", () => {
    const doc = (hasZones: boolean, s = FULL) => resolveDoc(selectDefault(DEFAULT_POLICIES.shipping, "en", "blades"), values("en", { s }), { hasZones });
    const zonesIn = (d: ReturnType<typeof doc>) => d.sections.some((s) => s.blocks.some((b) => b.k === "zones"));
    expect(zonesIn(doc(true))).toBe(true);
    expect(zonesIn(doc(false))).toBe(false);
    expect(allText(doc(true).sections.find((s) => s.id === "charges")!.blocks)).toContain("Orders of Rs 10,000 or more qualify for free delivery.");
    expect(allText(doc(true, settings()).sections.find((s) => s.id === "charges")!.blocks)).not.toContain("free delivery");
  });

  it("default text round-trips through the editor format", () => {
    for (const slug of POLICY_SLUGS) {
      const src = selectDefault(DEFAULT_POLICIES[slug], "ur", "blades");
      const back = parseMarkdown(toMarkdown(src));
      expect(back.sections.map((s) => s.title)).toEqual(src.sections.map((s) => s.title));
      expect(back.sections.map((s) => s.blocks)).toEqual(src.sections.map((s) => s.blocks));
      expect(back.intro).toEqual(src.intro);
    }
  });
});

describe("owner overrides", () => {
  const legalWith = (slug: PolicySlug, override: { en?: string; ur?: string }): LegalSettings => ({
    ...DEFAULT_LEGAL,
    policies: { ...DEFAULT_LEGAL.policies, [slug]: { enabled: true, override } },
  });
  const md = "Intro for {storeName}.\n\n## About {legalName}\n\nCall {phone}[[ or WhatsApp {whatsapp}]].\nEmail {email}\n\n### Hours\n\n- Returns within {returnDays} days\n- Fax {fax}\n\n{deliveryZones}\n\n## Empty\n\nOnly {email}";

  it("replaces the default; tokens still resolve and missing lines/sections are dropped", () => {
    const s = settings({ phone: "03001234567" });
    const p = resolvePolicy({ def: DEFAULT_POLICIES.returns, lang: "en", profile: "blades", legal: legalWith("returns", { en: md }), values: (l) => values(l, { s }), hasZones: true });
    expect(p.custom).toBe(true);
    expect(p.contentLang).toBe("en");
    expect(allText(p.intro)).toBe("Intro for Damascus Forge.");
    expect(p.sections.map((x) => x.titleText)).toEqual(["About Damascus Forge"]); // "Empty" lost its only line
    expect(p.sections[0].id).toBe("about-damascus-forge");
    const body = p.sections[0].blocks;
    expect(inlineText((body[0] as { c: Inline[] }).c)).toBe("Call 0300 1234567.");
    expect(body.map((b) => b.k)).toEqual(["p", "h3", "ul", "zones"]);
    expect((body[2] as { items: Inline[][] }).items.map(inlineText)).toEqual(["Returns within 7 days"]);
  });

  it("Urdu override with tokens", () => {
    const legal = legalWith("terms", { en: "## Terms\n\nEnglish {storeName}.", ur: "## شرائط\n\n{storeName} کی شرائط۔ کم از کم عمر {minAge} سال۔" });
    const p = resolvePolicy({ def: DEFAULT_POLICIES.terms, lang: "ur", profile: "blades", legal, values: (l) => values(l) });
    expect(p.contentLang).toBe("ur");
    expect(p.title).toBe("شرائط و ضوابط");
    expect(p.sections[0].id).toBe("section-1");
    expect(allText(p.sections[0].blocks)).toBe("دمشق فورج کی شرائط۔ کم از کم عمر 18 سال۔");
  });

  it("custom text in one language only is shown on the other language's page too", () => {
    const p = resolvePolicy({ def: DEFAULT_POLICIES.terms, lang: "ur", profile: "blades", legal: legalWith("terms", { en: "## Terms\n\nOnly English for {storeName}." }), values: (l) => values(l) });
    expect(p.custom).toBe(true);
    expect(p.contentLang).toBe("en");
    expect(allText(p.sections[0].blocks)).toBe("Only English for Damascus Forge.");
    expect(p.title).toBe("شرائط و ضوابط"); // page chrome stays in the page language
  });
});

describe("legal settings", () => {
  it("reads leniently: defaults for a missing key, keeps valid fields next to a bad one", () => {
    expect(parseLegalSettings(undefined)).toEqual(DEFAULT_LEGAL);
    const s = parseLegalSettings({ legalName: "DF Ltd", returnDays: "abc", minAge: 5, policies: { privacy: { enabled: false, override: { en: "## X\n\nY" } }, terms: "bad" } });
    expect(s.legalName).toBe("DF Ltd");
    expect(s.returnDays).toBe(7);
    expect(s.minAge).toBe(18);
    expect(s.policies.privacy).toEqual({ enabled: false, override: { en: "## X\n\nY" } });
    expect(s.policies.terms.enabled).toBe(true);
  });

  const input = (patch: Record<string, unknown> = {}) => ({
    legalName: "  DF Ltd ",
    jurisdictionCity: "",
    effectiveDate: "2026-12-16",
    returnDays: "10",
    minAge: "18",
    policies: Object.fromEntries(POLICY_SLUGS.map((s) => [s, { enabled: s !== "disclaimer" }])),
    ...patch,
  });

  it("validates and stores: trims, blanks removed, numbers coerced, empty overrides dropped", () => {
    const r = legalSettingsWriteSchema.safeParse(input({ policies: { ...input().policies, terms: { enabled: true, override: { en: "## Mine\n\n{storeName}\r\n", ur: "  " } } } }));
    expect(r.success).toBe(true);
    const stored = toStoredLegal(r.data!, new Date("2026-12-16T10:00:00Z"));
    expect(stored).toMatchObject({ legalName: "DF Ltd", returnDays: 10, minAge: 18, effectiveDate: "2026-12-16", updatedAt: "2026-12-16T10:00:00.000Z" });
    expect(stored.jurisdictionCity).toBeUndefined();
    expect(stored.policies.terms).toEqual({ enabled: true, override: { en: "## Mine\n\n{storeName}" } });
    expect(stored.policies.disclaimer).toEqual({ enabled: false });
  });

  it("rejects unknown tokens, a misplaced zones token, unbalanced [[ ]], bad numbers and dates, with form keys", () => {
    const bad = legalSettingsWriteSchema.safeParse(
      input({
        returnDays: "0",
        minAge: "16",
        effectiveDate: "2026-02-30",
        policies: {
          ...input().policies,
          terms: { enabled: true, override: { en: "Hi {storeNmae}" } },
          privacy: { enabled: true, override: { en: "See {deliveryZones} here" } },
          returns: { enabled: true, override: { ur: "[[ {phone}" } },
        },
      }),
    );
    expect(bad.success).toBe(false);
    const errors = legalFieldErrors(bad.error!);
    expect(Object.keys(errors).sort()).toEqual(["effectiveDate", "minAge", "policies.privacy.override.en", "policies.returns.override.ur", "policies.terms.override.en", "returnDays"]);
    expect(errors["policies.terms.override.en"]).toContain("{storeNmae}");
  });
});

describe("store integration (server helpers)", () => {
  function ctx(o: { category?: CategoryKey; isDemo?: boolean; legal?: unknown; status?: "ACTIVE" | "DRAFT" } = {}): TenantContext {
    const category = CATEGORY_MAP[o.category ?? "blades"];
    return {
      tenant: {
        id: "t_1",
        name: "Damascus Forge",
        category: category.key,
        templateId: `${category.key}-01`,
        status: o.status ?? "ACTIVE",
        isDemo: o.isDemo ?? false,
        settings: { legal: o.legal },
        createdAt: new Date("2026-01-05T00:00:00Z"),
        updatedAt: new Date("2026-12-01T00:00:00Z"),
      } as unknown as TenantContext["tenant"],
      settings: FULL,
      category,
      host: "damascusforge.pk",
    };
  }

  it("policies exist for stores only, minus the ones switched off", () => {
    expect(server.enabledPolicies(ctx({ category: "pizza" }))).toEqual([]);
    expect(server.enabledPolicies(ctx())).toEqual([...POLICY_SLUGS]);
    expect(server.enabledPolicies(ctx({ legal: { policies: { returns: { enabled: false } } } }))).toEqual(["terms", "privacy", "shipping", "disclaimer"]);
    expect(server.resolveTenantPolicy(ctx({ legal: { policies: { returns: { enabled: false } } } }), "returns", "en")).toBeNull();
    expect(server.resolveTenantPolicy(ctx(), "terms", "en")?.summary).toContain("Damascus Forge");
  });

  it("old /p/ legal pages redirect to the published policy only", () => {
    expect(aliasPolicy("Privacy-Policy")).toBe("privacy");
    expect(server.legalAliasTarget(ctx(), "privacy-policy")).toBe("/policies/privacy");
    expect(server.legalAliasTarget(ctx(), "terms")).toBe("/policies/terms");
    expect(server.legalAliasTarget(ctx(), "about")).toBeNull();
    expect(server.legalAliasTarget(ctx({ legal: { policies: { privacy: { enabled: false } } } }), "privacy-policy")).toBeNull();
    expect(server.legalAliasTarget(ctx({ category: "pizza" }), "terms")).toBeNull();
  });

  it("sitemap: adds the published policies, drops redirected /p/ pages, leaves non-indexable stores empty", () => {
    const base = [
      { url: "https://damascusforge.pk/" },
      { url: "https://damascusforge.pk/p/privacy-policy" },
      { url: "https://damascusforge.pk/p/warranty" },
    ];
    const urls = server.withPolicySitemap(ctx({ legal: { policies: { disclaimer: { enabled: false } } } }), base).map((e) => e.url);
    expect(urls).toEqual([
      "https://damascusforge.pk/",
      "https://damascusforge.pk/p/warranty",
      "https://damascusforge.pk/policies/terms",
      "https://damascusforge.pk/policies/privacy",
      "https://damascusforge.pk/policies/returns",
      "https://damascusforge.pk/policies/shipping",
    ]);
    expect(server.withPolicySitemap(ctx({ isDemo: true }), [])).toEqual([]);
    expect(server.withPolicySitemap(ctx({ category: "pizza" }), base)).toEqual(base);
  });
});

describe("checkout consent note", () => {
  it("links all five policies in a new tab with an accessible hint, in EN and UR", () => {
    const en = renderToStaticMarkup(React.createElement(LegalConsentNote, { lang: "en" }));
    expect(en).toContain("By placing this order you agree to our ");
    for (const slug of POLICY_SLUGS) expect(en).toContain(`href="/policies/${slug}"`);
    expect(en.match(/target="_blank"/g)).toHaveLength(5);
    expect(en.match(/rel="noopener"/g)).toHaveLength(5);
    expect(en.match(/\(opens in new tab\)/g)).toHaveLength(5);
    expect(en.replace(/<[^>]+>/g, "").replace(/\s*\(opens in new tab\)/g, "")).toBe(
      "By placing this order you agree to our Terms & Conditions, Privacy Policy, Returns Policy, Shipping Policy and Product Use Disclaimer.".replace("&", "&amp;"),
    );
    const ur = renderToStaticMarkup(React.createElement(LegalConsentNote, { lang: "ur", policies: ["terms", "privacy"] }));
    expect(ur).toContain("شرائط و ضوابط");
    expect(ur).toContain(" اور ");
    expect(ur).toContain("سے اتفاق کرتے ہیں۔");
    expect(ur.match(/<a /g)).toHaveLength(2);
  });
});
