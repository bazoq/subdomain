import { describe, expect, it } from "vitest";
import { themeVars, DEFAULT_THEME } from "@/templates/theme";
import { BLUEPRINTS } from "@/templates/catalog";
import type { SiteContext, TemplateTheme } from "@/templates/types";
import { contrast, primaryHoverText, promoChipWash } from "@/modules/shared/ui/section-blocks";
import { contactSubmitLabel } from "@/modules/shared/ui/contact-block";
import { galleryPhotoName } from "@/modules/shared/ui/gallery-grid";

/**
 * Round-5 fixes in the shared section blocks (cluster C3): hover inks, the PromoStrip coupon chip, the testimonial
 * carousel dots, the consultation submit label and gallery photo names.
 */

const rgb = (h: string) => {
  const s = h.length <= 5 ? h.slice(1, 4).split("").map((ch) => ch + ch).join("") : h.slice(1, 7);
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
};
const hex = (c: number[]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
/** `fg` at `alpha` composited over `bg` (sRGB, as the browser draws `bg-x/NN` over a band) */
const over = (fg: string, bg: string, alpha: number) => hex(rgb(fg).map((v, i) => v * alpha + rgb(bg)[i] * (1 - alpha)));

const ctxFor = (theme: TemplateTheme) => ({ template: { theme }, settings: { branding: {} } }) as unknown as SiteContext;
const themeOf = (id: string) => BLUEPRINTS.find((b) => b.id === id)!.theme;

describe("primaryHoverText", () => {
  it("uses the AA primary ink for readable primaries (gym-01 red on near-black)", () => {
    const ctx = ctxFor(themeOf("gym-01"));
    expect(primaryHoverText(ctx)).toBe("hover:text-t-primary-ink");
    expect(primaryHoverText(ctx, true)).toBe("group-hover:text-t-primary-ink");
    // the ink gym-01 resolves to on its page and cards (the raw #dc2626 was ~4.3:1 on #121212)
    const v = themeVars(themeOf("gym-01"));
    for (const s of ["--t-bg", "--t-muted", "--t-card"]) expect(contrast(v["--t-primary-ink"], v[s])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(v["--t-primary-ink-dark"], v["--t-dark"])).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps the text-colour mix for light primaries (yellow on white)", () => {
    const ctx = ctxFor({ ...DEFAULT_THEME, colors: { ...DEFAULT_THEME.colors, primary: "#facc15", bg: "#ffffff" } });
    expect(primaryHoverText(ctx)).toBe("hover:text-[color-mix(in_srgb,var(--t-primary),var(--t-fg))]");
  });
});

describe("PromoStrip coupon chip", () => {
  it("blades-02: a dark wash under the white code keeps it AA (the white wash was 3.42:1)", () => {
    const th = themeOf("blades-02");
    const wash = promoChipWash(ctxFor(th), "border-y border-t-border [&_p]:font-heading [&_p]:text-lg");
    expect(wash).toBe("bg-black/20");
    const { accent, accentFg } = th.colors;
    expect(contrast(accentFg, over("#ffffff", accent, 0.2))).toBeLessThan(4.5);
    expect(contrast(accentFg, over("#000000", accent, 0.2))).toBeGreaterThanOrEqual(4.5);
  });

  it("never lowers the band text contrast on any catalogue accent band", () => {
    for (const b of BLUEPRINTS) {
      const { accent, accentFg } = b.theme.colors;
      const wash = promoChipWash(ctxFor(b.theme));
      const chip = wash === "bg-black/20" ? over("#000000", accent, 0.2) : over("#ffffff", accent, 0.3);
      expect(contrast(accentFg, chip), b.id).toBeGreaterThanOrEqual(contrast(accentFg, accent));
    }
  });

  it("a dark code on a light accent gets a white wash", () => {
    const ctx = ctxFor({ ...DEFAULT_THEME, colors: { ...DEFAULT_THEME.colors, accent: "#fbbf24", accentFg: "#0a0a0a" } });
    expect(promoChipWash(ctx)).toBe("bg-white/30");
  });

  it("a caller that restyles the band background keeps the old white wash (blades-01, clothing-01, shoes-04 …)", () => {
    const ctx = ctxFor(themeOf("blades-02"));
    expect(promoChipWash(ctx, "border-y border-t-primary/30 bg-t-card text-t-secondary [&_p+span]:bg-t-primary/10")).toBe("bg-white/20");
    expect(promoChipWash(ctx, "bg-t-dark text-t-dark-fg")).toBe("bg-white/20");
    expect(promoChipWash(ctx, "md:bg-t-secondary")).toBe("bg-white/20");
    // a chip-only override is not a band background
    expect(promoChipWash(ctx, "[&_p+span]:bg-t-primary/10")).toBe("bg-black/20");
  });
});

describe("testimonial carousel dots (WCAG 1.4.11, 3:1)", () => {
  it("inactive dots: muted text at 80% on every catalogue page, muted band and card", () => {
    for (const b of BLUEPRINTS) {
      const v = themeVars(b.theme);
      for (const s of ["--t-bg", "--t-muted", "--t-card"]) {
        expect(contrast(over(v["--t-muted-fg"], v[s], 0.8), v[s]), `${b.id} ${s}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("inactive dots on dark bands: white at 50% on every catalogue --t-dark", () => {
    for (const b of BLUEPRINTS) {
      const dark = themeVars(b.theme)["--t-dark"];
      expect(contrast(over("#ffffff", dark, 0.5), dark), b.id).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("ServicePrice stacked note", () => {
  it("travel-06: the muted note is AA on the white sidebar card (primary at 75% opacity was 3.25:1)", () => {
    const v = themeVars(themeOf("travel-06"));
    expect(contrast(over(v["--t-primary"], v["--t-card"], 0.75), v["--t-card"])).toBeLessThan(4.5);
    for (const s of ["--t-bg", "--t-muted", "--t-card"]) expect(contrast(v["--t-muted-fg"], v[s])).toBeGreaterThanOrEqual(4.5);
  });
});

describe("ContactBlock submit label", () => {
  it("the consultation form says what /consultation says; other forms keep ContactForm's default", () => {
    expect(contactSubmitLabel("consultation", "en")).toBe("Request consultation");
    expect(contactSubmitLabel("consultation", "ur")).toBe("مشاورت کی درخواست بھیجیں");
    expect(contactSubmitLabel("contact", "en")).toBeUndefined();
  });
});

describe("gallery photo names", () => {
  it("caption, else '<title> – photo N', else 'Open image N'", () => {
    expect(galleryPhotoName("Wedding cake", 0, "en", "Our cakes")).toBe("Wedding cake");
    expect(galleryPhotoName("", 2, "en", "Our cakes")).toBe("Our cakes – photo 3");
    expect(galleryPhotoName("", 2, "ur", "ہمارے کیک")).toBe("ہمارے کیک – تصویر 3");
    expect(galleryPhotoName("", 0, "en", "  ")).toBe("Open image 1");
    expect(galleryPhotoName("", 0, "ur")).toBe("تصویر کھولیں 1");
  });
});
