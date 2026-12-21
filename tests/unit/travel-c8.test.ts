import { describe, expect, it, vi } from "vitest";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FileCheck2, Star } from "lucide-react";
import { themeVars } from "@/templates/theme";
import { BLUEPRINTS } from "@/templates/catalog";
import type { SiteContext } from "@/templates/types";
import type { TravelPackage } from "@/generated/prisma/client";
import { contrast } from "@/modules/shared/ui/section-blocks";

vi.mock("@/modules/travel/queries", () => ({ getFeaturedPackages: async () => [] }));
vi.mock("@/modules/travel/actions", () => ({ createBooking: async () => ({ ok: true }) }));

const { PackageGallery, galleryKeyStep } = await import("@/modules/travel/ui/gallery");
const { tabCountClass } = await import("@/modules/travel/ui/package-tabs");
const { BookingForm } = await import("@/modules/travel/ui/booking-form");
const { PackageCard } = await import("@/modules/travel/ui/package-card");
const { UMRAH_HIGHLIGHTS, UmrahHighlights, umrahHighlightItems } = await import("@/modules/travel/ui/umrah-highlights");

/**
 * Round-5 travel module fixes (cluster C8): the active kind tab's count chip, the package gallery in Urdu, the
 * booking form's field names, custom Umrah highlights and the 13px Urdu tag chips.
 */

const pkg = {
  id: "p1",
  slug: "hunza-valley-5-days",
  title: { en: "Hunza Valley – 5 days", ur: "وادی ہنزہ – 5 دن" },
  kind: "TOUR",
  isFeatured: true,
  images: ["/a.jpg"],
  destination: "Hunza",
  days: 5,
  nights: 4,
  price: 85000,
  priceNote: { en: "per person, twin sharing", ur: "فی کس، ڈبل شیئرنگ" },
  departures: [],
} as unknown as TravelPackage;

describe("kind tab count chip", () => {
  it("inverts the active chip (primary-fg ground, primary text) instead of a 20% tint", () => {
    expect(tabCountClass(true)).toContain("bg-t-primary-fg text-t-primary");
    expect(tabCountClass(true)).not.toContain("/20");
    expect(tabCountClass(false)).toContain("bg-t-muted text-t-muted-fg");
    expect(tabCountClass(true)).toContain("rtl:text-xs");
  });

  it("is as readable as the tab label on every travel theme (travel-02 emerald was 3.75:1 with the tint)", () => {
    const travel = BLUEPRINTS.filter((b) => b.id.startsWith("travel-"));
    expect(travel.length).toBeGreaterThan(0);
    for (const b of travel) {
      const v = themeVars(b.theme);
      expect(contrast(v["--t-primary-fg"], v["--t-primary"]), b.id).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("PackageGallery", () => {
  it("maps arrow keys to the reading direction", () => {
    expect(galleryKeyStep("ArrowRight", false)).toBe(1);
    expect(galleryKeyStep("ArrowLeft", false)).toBe(-1);
    expect(galleryKeyStep("ArrowLeft", true)).toBe(1);
    expect(galleryKeyStep("ArrowRight", true)).toBe(-1);
    expect(galleryKeyStep("Enter", true)).toBe(0);
  });

  it("labels the gallery in Urdu and mirrors the buttons", () => {
    const html = renderToStaticMarkup(React.createElement(PackageGallery, { images: ["/a.jpg", "/b.jpg"], alt: "وادی ہنزہ – 5 دن", lang: "ur" }));
    expect(html).toContain('aria-label="وادی ہنزہ – 5 دن کی تصاویر"');
    expect(html).toContain('aria-label="پچھلی تصویر"');
    expect(html).toContain('aria-label="اگلی تصویر"');
    expect(html).toContain('aria-label="تصویر 2 دکھائیں"');
    expect(html).not.toMatch(/gallery"|Previous image|Show image/);
    expect(html).toContain("absolute start-2");
    expect(html).toContain("absolute end-2");
    expect(html).not.toMatch(/absolute (left|right)-2 top/);
    expect(html.match(/rtl:rotate-180/g)).toHaveLength(2);
  });

  it("keeps the English labels", () => {
    const html = renderToStaticMarkup(React.createElement(PackageGallery, { images: ["/a.jpg", "/b.jpg"], alt: "Hunza" }));
    expect(html).toContain('aria-label="Hunza gallery"');
    expect(html).toContain('aria-label="Previous image"');
    expect(html).toContain('aria-label="Next image"');
    expect(html).toContain('aria-label="Show image 1"');
  });
});

describe("BookingForm", () => {
  it("names every field (autofill) and keeps the honeypot", () => {
    const html = renderToStaticMarkup(React.createElement(BookingForm, { packageId: "p1", ctx: { lang: "en" } }));
    for (const name of ["name", "phone", "email", "travellers", "date", "message", "website"]) expect(html).toContain(`name="${name}"`);
  });

  it("names the departure select too", () => {
    const html = renderToStaticMarkup(React.createElement(BookingForm, { packageId: "p1", ctx: { lang: "ur" }, departures: ["2030-01-05"] }));
    expect(html).toMatch(/<select[^>]*name="date"/);
  });
});

describe("Umrah highlights", () => {
  it("defaults to the six built-in cards", () => {
    expect(umrahHighlightItems()).toHaveLength(6);
    expect(umrahHighlightItems([])).toHaveLength(6);
    expect(umrahHighlightItems()[4].title).toEqual(UMRAH_HIGHLIGHTS[4].title);
  });

  it("takes a template's own cards, with the default icon at the same position when none is given", () => {
    const items = umrahHighlightItems([
      { title: { en: "Corporate groups", ur: "کارپوریٹ گروپس" }, text: "Invoices for your company." },
      { icon: Star, title: "Priority visas", text: "Fast track." },
    ]);
    expect(items).toHaveLength(2);
    expect(items[0].icon).toBe(FileCheck2);
    expect(items[1].icon).toBe(Star);
  });

  it("renders the given cards in the page language", async () => {
    const ctx = { lang: "ur", tenant: { id: "t1" } } as unknown as SiteContext;
    const el = await UmrahHighlights({ ctx, showHeading: false, showPackages: false, items: [{ title: { en: "Corporate groups", ur: "کارپوریٹ گروپس" }, text: { en: "x", ur: "کمپنی کے لیے انوائس" } }] });
    const html = renderToStaticMarkup(el);
    expect(html).toContain("کارپوریٹ گروپس");
    expect(html).not.toContain("فیملی اور گروپ پیکجز");
    expect(html.match(/<li/g)).toHaveLength(1);
  });
});

describe("Urdu tag chips", () => {
  it("package card chips and price note use the 13px Urdu step without tracking or case changes", () => {
    const html = renderToStaticMarkup(React.createElement(PackageCard, { pkg, ctx: { lang: "ur" } as unknown as SiteContext }));
    expect(html).toMatch(/text-\[11px\] font-semibold uppercase tracking-wide[^"]*rtl:text-xs rtl:tracking-normal rtl:normal-case/);
    expect(html).toMatch(/line-clamp-2 text-\[11px\] text-t-muted-fg rtl:text-xs/);
  });
});
