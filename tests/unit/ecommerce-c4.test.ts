import { describe, expect, it } from "vitest";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { themeVars } from "@/templates/theme";
import { BLUEPRINTS } from "@/templates/catalog";
import { ProductCard, showsFromPrice } from "@/modules/ecommerce/ui/product-card";
import { orderPageTitle } from "@/modules/ecommerce/ui/order-summary";
import { RX_INK, RX_NOTE, dosageFormLabel } from "@/modules/ecommerce/ui/medical-ui";
import { prescriptionInputSchema } from "@/modules/ecommerce/schemas";
import type { ProductDTO, VariantDTO } from "@/modules/ecommerce/types";

/**
 * Round-5 storefront fixes (cluster C4): product cards (one tab stop per product, AA title hover, "From" prices),
 * prescription notes in theme colours, the order page title, the prescription form's phone check and Urdu dosage forms.
 */

const rgb = (h: string) => {
  const s = h.length <= 5 ? h.slice(1, 4).split("").map((ch) => ch + ch).join("") : h.slice(1, 7);
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
};
const hex = (c: number[]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
/** `a` mixed with `b` at `share` in sRGB (as `color-mix(in srgb, a share, b)` and `bg-a/NN` over `b` are drawn) */
const mix = (a: string, b: string, share: number) => hex(rgb(a).map((v, i) => v * share + rgb(b)[i] * (1 - share)));
function contrast(a: string, b: string): number {
  const lum = (h: string) => {
    const [r, g, bl] = rgb(h).map((v) => v / 255).map((s) => (s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

const variant = (id: string, price: number | null, isActive = true): VariantDTO => ({ id, name: id, options: { Weight: id }, price, sku: null, stock: 5, imageUrl: null, isActive });
const product = (over: Partial<ProductDTO> = {}): ProductDTO => ({
  id: "p1",
  slug: "rubber-hex",
  name: { en: "Rubber Hex Dumbbell", ur: "ربڑ ہیکس ڈمبل" },
  shortDesc: { en: "" },
  description: { en: "" },
  price: 9800,
  comparePrice: null,
  sku: null,
  stock: 5,
  trackStock: true,
  images: ["https://images.example.test/a.jpg"],
  attributes: [],
  specs: [],
  tags: [],
  isFeatured: false,
  requiresPrescription: false,
  genericName: null,
  manufacturer: null,
  dosageForm: null,
  strength: null,
  category: null,
  variants: [],
  seo: {},
  createdAt: "2026-12-01T00:00:00.000Z",
  codAllowed: true,
  madeToOrder: false,
  leadTimeDays: null,
  advanceType: "NONE",
  advanceValue: 0,
  ...over,
});

describe("showsFromPrice", () => {
  it("shows 'From' when the base price is the cheapest option (sports-02: 5 kg 9,800 / 7.5 kg 13,800)", () => {
    expect(showsFromPrice(product({ variants: [variant("5 kg", null), variant("7.5 kg", 13800)] }))).toBe(true);
  });
  it("shows 'From' when a variant is cheaper than the base price", () => {
    expect(showsFromPrice(product({ variants: [variant("S", 8000), variant("M", null)] }))).toBe(true);
  });
  it("shows a bare price when every option costs the same, even below the base price", () => {
    expect(showsFromPrice(product({ variants: [variant("S", null), variant("M", null)] }))).toBe(false);
    expect(showsFromPrice(product({ variants: [variant("S", 8000), variant("M", 8000)] }))).toBe(false);
  });
  it("ignores inactive variants and products without variants", () => {
    expect(showsFromPrice(product({ variants: [variant("S", null), variant("XL", 15000, false)] }))).toBe(false);
    expect(showsFromPrice(product())).toBe(false);
  });
});

describe("ProductCard links", () => {
  const html = (layout: "grid" | "list" | "minimal") => renderToStaticMarkup(React.createElement(ProductCard, { product: product(), ctx: { lang: "en" }, layout }));
  it.each(["grid", "list", "minimal"] as const)("%s: the photo link is out of the tab order, the title link is the named one", (layout) => {
    const out = html(layout);
    const links = [...out.matchAll(/<a [^>]*href="\/shop\/rubber-hex"[^>]*>/g)].map((m) => m[0]);
    const photo = links.filter((a) => a.includes('tabindex="-1"'));
    expect(photo).toHaveLength(1);
    expect(photo[0]).toContain('aria-hidden="true"');
    expect(photo[0]).not.toContain("aria-label");
    // every other link to the product is reachable and named by its text
    const named = links.filter((a) => !a.includes('tabindex="-1"'));
    expect(named.length).toBeGreaterThanOrEqual(1);
    expect(out).toContain(">Rubber Hex Dumbbell</a>");
  });
  it.each(["grid", "list", "minimal"] as const)("%s: title hover uses the AA primary ink", (layout) => {
    const out = html(layout);
    expect(out).toContain("hover:text-t-primary-ink");
    expect(out).not.toMatch(/hover:text-t-primary[" ]/);
  });
  it("a 'From' price on a card whose base price is the cheapest variant", () => {
    const out = renderToStaticMarkup(React.createElement(ProductCard, { product: product({ variants: [variant("5 kg", null), variant("7.5 kg", 13800)] }), ctx: { lang: "en" } }));
    expect(out).toContain("From");
  });
});

describe("prescription notes in theme colours", () => {
  it("no fixed sky colours", () => {
    expect(`${RX_INK} ${RX_NOTE}`).not.toMatch(/sky-/);
    expect(RX_NOTE).toContain(RX_INK.slice("text-".length));
  });
  it("the note text is AA on the page, cards, muted bands and its own wash for every template palette", () => {
    const share = Number(/_(\d+)%/.exec(RX_INK)![1]) / 100;
    const wash = Number(/bg-t-secondary\/(\d+)/.exec(RX_NOTE)![1]) / 100;
    const fails: string[] = [];
    for (const b of BLUEPRINTS) {
      const v = themeVars(b.theme);
      const ink = mix(v["--t-secondary"], v["--t-fg"], share);
      const surfaces = [v["--t-bg"], v["--t-card"], v["--t-muted"], mix(v["--t-secondary"], v["--t-bg"], wash), mix(v["--t-secondary"], v["--t-card"], wash)];
      const worst = Math.min(...surfaces.map((s) => contrast(ink, s)));
      if (worst < 4.5) fails.push(`${b.id} ${worst.toFixed(2)}`);
    }
    expect(BLUEPRINTS.length).toBe(84);
    expect(fails).toEqual([]);
  });
});

describe("orderPageTitle (h1, crumb and <title>)", () => {
  it("confirmation right after checkout, status for a verified order, tracker otherwise", () => {
    expect(orderPageTitle(true, true, "en")).toBe("Order confirmation");
    expect(orderPageTitle(true, false, "en")).toBe("Order status");
    expect(orderPageTitle(false, true, "en")).toBe("Track your order");
    expect(orderPageTitle(false, false, "ur")).toBe("اپنا آرڈر ٹریک کریں");
    expect(orderPageTitle(true, true, "ur")).toBe("آرڈر کی تصدیق");
  });
});

describe("prescription form: every field error at once", () => {
  it("a short number and a missing file both come back (medical-01: only the file error did)", () => {
    const r = prescriptionInputSchema.safeParse({ name: "Ali Raza", phone: "0300123", notes: "", mediaId: "" });
    expect(r.success).toBe(false);
    const paths = new Set(r.error!.issues.map((i) => i.path.join(".")));
    expect(paths.has("phone")).toBe(true);
    expect(paths.has("mediaId")).toBe(true);
  });
  it("accepts Pakistani mobile numbers in the usual forms", () => {
    for (const phone of ["0300-1234567", "03001234567", "+92 300 1234567"]) {
      expect(prescriptionInputSchema.safeParse({ name: "Ali Raza", phone, notes: "", mediaId: "m1" }).success, phone).toBe(true);
    }
  });
});

describe("dosageFormLabel", () => {
  it("translates common forms on Urdu pages, any case, singular or plural", () => {
    expect(dosageFormLabel("Tablet", "ur")).toBe("گولی");
    expect(dosageFormLabel("tablets", "ur")).toBe("گولی");
    expect(dosageFormLabel("Effervescent tablet", "ur")).toBe("جوش دار گولی");
    expect(dosageFormLabel(" Capsule ", "ur")).toBe("کیپسول");
    expect(dosageFormLabel("Injection", "ur")).toBe("انجکشن");
    expect(dosageFormLabel("Eye Drops", "ur")).toBe("آنکھ کے قطرے");
    expect(dosageFormLabel("Syrup", "ur")).toBe("شربت");
  });
  it("keeps English pages and unknown forms as entered", () => {
    expect(dosageFormLabel("Tablet", "en")).toBe("Tablet");
    expect(dosageFormLabel("Transdermal patch", "ur")).toBe("Transdermal patch");
    expect(dosageFormLabel("constructor", "ur")).toBe("constructor");
  });
});
