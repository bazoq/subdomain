import { describe, expect, it, vi } from "vitest";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { t, ui } from "@/lib/i18n";
import { latinValueLang, specLabel } from "@/modules/ecommerce/ui/spec-labels";
import { contactPhoneOk, leadFieldErrors, leadMessages, requiredExtraMessage } from "@/modules/leads/ui/contact-form-check";
import { normalizeContactPhone } from "@/modules/shared/validation";
import { teamGridSizes } from "@/modules/shared/ui/team-block";
import { heroSection } from "@/templates/shared/sections";
import { accountCrumbs } from "@/app/%5Fsites/[host]/[lang]/(site)/account/account-crumbs";
import { ProductCard } from "@/modules/ecommerce/ui/product-card";
import type { ProductDTO } from "@/modules/ecommerce/types";

/**
 * Round-5 follow-ups (cluster FU1): Urdu spec labels and Latin values on the product page, the contact form's
 * client-side pre-check, team grid image sizes, sentence-case COD copy, account breadcrumbs and the /shop search name.
 */

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/server/site", () => ({ currentLang: vi.fn(async () => "en"), requireRequestTenant: vi.fn() }));
vi.mock("@/server/rate-limit", () => ({ rateLimit: vi.fn(), clientIp: vi.fn() }));

describe("specLabel (product page spec table)", () => {
  it("names the graphics card in Urdu (it stayed the Latin GPU)", () => {
    expect(specLabel("gpu", "ur")).toBe("گرافکس کارڈ");
    expect(specLabel("GPU", "en")).toBe("Graphics card");
    expect(specLabel("refresh_rate", "ur")).toBe("ریفریش ریٹ");
    expect(specLabel("os", "en")).toBe("Operating system");
  });

  it("keeps the existing labels and fallbacks", () => {
    expect(specLabel("cpu", "ur")).toBe("پروسیسر");
    expect(specLabel("blade_type", "en")).toBe("Blade type");
    expect(specLabel("hdmi", "en")).toBe("HDMI");
    expect(specLabel("Custom Key", "ur")).toBe("Custom Key");
  });
});

describe("latinValueLang (attribute and spec values)", () => {
  it("marks Latin-only values on Urdu pages", () => {
    for (const v of ["Sony", "Core i5-13400F", "8 GB", "RTX 4060 8GB"]) expect(latinValueLang(v, "ur"), v).toBe("en");
  });
  it("leaves Urdu, mixed and letter-free values, and English pages alone", () => {
    expect(latinValueLang("سونی", "ur")).toBeUndefined();
    expect(latinValueLang("1 سال", "ur")).toBeUndefined();
    expect(latinValueLang("Sony جاپان", "ur")).toBeUndefined();
    expect(latinValueLang("128", "ur")).toBeUndefined();
    expect(latinValueLang("Sony", "en")).toBeUndefined();
  });
});

describe("contact form pre-check (same rules and messages as submitLead)", () => {
  it("mirrors the server's public messages word for word", async () => {
    const { publicMessages } = await import("@/modules/shared/public-form");
    for (const k of ["fixFields", "invalidPhone", "enterName", "invalidEmail"] as const) expect(leadMessages[k]).toEqual(publicMessages[k]);
  });

  it("accepts and rejects the same phone numbers as normalizeContactPhone", () => {
    const corpus = [
      "0300 1234567", "03001234567", "+92 300 1234567", "0092 300 1234567", "923001234567", "300-1234567", "042 35761234",
      "0300123", "12", "", "abc", "+44 20 7946 0958", "0044 20 7946 0958", "+1 555 0100", "+92 12", "00 92 300", "+123456",
      "+1234567890123456", "0300-1234567 ext", "۰۳۰۰۱۲۳۴۵۶۷",
    ];
    for (const raw of corpus) expect(contactPhoneOk(raw), raw).toBe(normalizeContactPhone(raw) !== null);
  });

  it("reports every missing core field at once, in the page language", () => {
    expect(leadFieldErrors({ name: "", phone: "", email: "" }, [], "en")).toEqual({ name: "Please enter your name.", phone: "Please enter a valid mobile number (03XX-XXXXXXX)." });
    const ur = leadFieldErrors({ name: " A ", phone: "0300123", email: "x@" }, [], "ur");
    expect(ur).toEqual({ name: t(leadMessages.enterName, "ur"), phone: t(leadMessages.invalidPhone, "ur"), email: t(leadMessages.invalidEmail, "ur") });
  });

  it("sends a valid form (an empty email is optional)", () => {
    expect(leadFieldErrors({ name: "Ali Raza", phone: "0300 1234567", email: "" }, [], "en")).toEqual({});
    expect(leadFieldErrors({ name: "Ali Raza", phone: "+44 20 7946 0958", email: "ali@example.pk" }, [], "en")).toEqual({});
  });

  it("names an empty required extra field by its label (gym trial goal)", () => {
    const errors = leadFieldErrors({ name: "Ali Raza", phone: "0300 1234567", email: "" }, [{ key: "goal", label: "Your fitness goal *", kind: "select" }], "en");
    expect(errors).toEqual({ goal: "Please select your fitness goal." });
    expect(requiredExtraMessage("آپ کا مقصد *", "select", "ur")).toBe("براہ کرم آپ کا مقصد منتخب کریں۔");
    expect(requiredExtraMessage("CNIC number", "input", "en")).toBe("Please enter CNIC number.");
    expect(requiredExtraMessage("", "input", "ur")).toBe("براہ کرم یہ خانہ پُر کریں۔");
  });
});

describe("teamGridSizes (team page and member page grids)", () => {
  it("sizes the two-per-row phone cards at half the screen (they asked for the full width)", () => {
    const four = teamGridSizes({ lg: 4 });
    expect(four).toMatch(/calc\(\(100vw - 44px\) \/ 2\)$/);
    // 4 columns of the 1280px container: (1280 - 2×32 padding - 3×24 gaps) / 4
    expect(four.startsWith("(min-width: 1280px) 286px")).toBe(true);
    expect(teamGridSizes({ lg: 3 }).startsWith("(min-width: 1280px) 390px")).toBe(true);
    expect(teamGridSizes({ lg: 3, xl: 4 })).toBe("(min-width: 1280px) calc((100vw - 136px) / 4), (min-width: 1024px) calc((100vw - 112px) / 3), (min-width: 640px) calc((100vw - 72px) / 2), calc((100vw - 44px) / 2)");
  });

  it("caps the narrow one- and two-card grids", () => {
    expect(teamGridSizes("pair")).toBe("(min-width: 816px) 372px, (min-width: 640px) calc((100vw - 72px) / 2), calc((100vw - 44px) / 2)");
    expect(teamGridSizes("single-pair")).toBe("(min-width: 640px) 384px, (min-width: 416px) 186px, calc((100vw - 44px) / 2)");
    expect(teamGridSizes("single")).toBe("(min-width: 416px) 384px, calc(100vw - 32px)");
  });
});

describe("sentence-case cash on delivery", () => {
  it("in the shared UI string and the hero's default badges", () => {
    expect(t(ui.cashOnDelivery, "en")).toBe("Cash on delivery");
    const badges = (heroSection.defaults.badges as { text: { en: string } }[]).map((b) => b.text.en);
    expect(badges).toEqual(["Cash on delivery", "Nationwide delivery"]);
  });
});

describe("account breadcrumbs", () => {
  it("links every visible crumb but the page itself", () => {
    expect(
      accountCrumbs([
        { label: "Account", path: "/account" },
        { label: "My orders", path: "/account/orders" },
        { label: "#1001", path: "/account/orders/1001" },
      ]),
    ).toEqual([{ label: "Account", href: "/account" }, { label: "My orders", href: "/account/orders" }, { label: "#1001" }]);
    expect(accountCrumbs([{ label: "Account", path: "/account/login" }])).toEqual([{ label: "Account" }]);
  });
});

describe("ProductCard badges (one row everywhere)", () => {
  const product = (over: Partial<ProductDTO>): ProductDTO =>
    ({
      id: "p1", slug: "lawn-suit", name: { en: "Lawn suit" }, shortDesc: { en: "" }, description: { en: "" }, price: 8800, comparePrice: null, sku: null, stock: 5,
      trackStock: true, images: ["https://images.example.test/a.jpg"], attributes: [], specs: [], tags: [], isFeatured: true, requiresPrescription: false,
      genericName: null, manufacturer: null, dosageForm: null, strength: null, category: null, variants: [], seo: {}, createdAt: "2026-12-01T00:00:00.000Z",
      codAllowed: true, madeToOrder: false, leadTimeDays: null, advanceType: "NONE", advanceValue: 0, ...over,
    }) as ProductDTO;
  const featuredPill = (p: ProductDTO) => {
    const html = renderToStaticMarkup(React.createElement(ProductCard, { product: p, ctx: { lang: "en" } }));
    expect(html).toContain("flex-wrap items-start gap-1 @container");
    return html.match(/<span class="([^"]*bg-t-primary [^"]*)"><svg[^>]*>.*?<\/svg> Featured/)?.[1] ?? "";
  };
  it("lets 'Featured' give way to the discount on cards too narrow for both", () => {
    expect(featuredPill(product({ comparePrice: 10000 }))).toContain("@max-[8rem]:hidden rtl:@max-[8.5rem]:hidden");
  });
  it("keeps 'Featured' alone at every width", () => {
    const cls = featuredPill(product({}));
    expect(cls).toContain("bg-t-primary");
    expect(cls).not.toContain("hidden");
  });
});

describe("ShopFilters search landmark", () => {
  it("is named, so it differs from a template's header search", async () => {
    const { ShopFilters } = await import("@/modules/ecommerce/ui/shop-filters");
    const html = (lang: "en" | "ur") => renderToStaticMarkup(React.createElement(ShopFilters, { ctx: { lang } as never, categories: [], current: {} }));
    expect(html("en")).toContain('role="search" aria-label="Search products"');
    expect(html("ur")).toContain('aria-label="مصنوعات تلاش کریں"');
  });
});
