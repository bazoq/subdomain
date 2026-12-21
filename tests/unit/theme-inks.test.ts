import { describe, expect, it } from "vitest";
import { aaOn, DEFAULT_THEME, primaryInk, themeVars } from "@/templates/theme";
import { theme as catalogTheme } from "@/templates/catalog";
import type { TemplateTheme } from "@/templates/types";

/**
 * AA inks emitted by themeVars() (src/templates/theme.ts) and consumed by globals.css: the primary ink must pass on the
 * page, the muted bands and the cards; dark bands get their own lighter ink; the accent gets an ink of its own.
 * The palettes are the round-5 reports (gifts-01, kitchen-04, bakery-03, clothing-01).
 */

function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((s) => (s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

const palette = (colors: Partial<TemplateTheme["colors"]>, dark?: string): TemplateTheme => ({
  ...DEFAULT_THEME,
  colors: { ...DEFAULT_THEME.colors, ...colors },
  ...(dark ? { dark } : {}),
});

describe("primary ink on the page, muted bands and cards", () => {
  const cases = [
    // id, primary, bg, muted, card, expected ink (the raw primary was 4.28 / 4.36 / 4.28:1 on the muted band)
    ["gifts-01", "#e11d48", "#fffafb", "#fff1f2", "#ffffff", "#d61c44"],
    ["kitchen-04", "#0d8073", "#fffdf7", "#e6f7f5", "#ffffff", "#0c7a6d"],
    ["bakery-03", "#e0007a", "#ffffff", "#fff0f7", "#ffffff", "#d50074"],
  ] as const;

  it.each(cases)("%s: deepens the primary until it is AA on the muted band too", (_id, primary, bg, muted, card, ink) => {
    expect(contrast(primary, muted)).toBeLessThan(4.5);
    expect(primaryInk(primary, bg, muted, card)).toBe(ink);
    for (const s of [bg, muted, card]) expect(contrast(ink, s)).toBeGreaterThanOrEqual(4.5);
    expect(themeVars(palette({ primary, bg, muted, card }))["--t-primary-ink"]).toBe(ink);
  });

  it("keeps a primary that already passes everywhere, and the old two-argument call", () => {
    expect(primaryInk("#1d4ed8", "#ffffff", "#f1f5f9", "#ffffff")).toBe("#1d4ed8");
    expect(primaryInk("#e0007a", "#ffffff")).toBe("#e0007a"); // 5.2:1 on white alone
  });

  it("lightens on a dark page and ignores light surfaces there", () => {
    const ink = primaryInk("#dc2626", "#000000", "#161616", "#ffffff");
    expect(contrast(ink, "#000000")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(ink, "#161616")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("dark-surface primary ink", () => {
  it("bakery-03: #e0007a on #111 (4.0:1) becomes an AA pink; a primary that passes stays raw", () => {
    const vars = themeVars(palette({ primary: "#e0007a", muted: "#fff0f7" }, "#111111"));
    expect(vars["--t-primary-ink-dark"]).toBe("#e63395");
    expect(contrast("#e63395", "#111111")).toBeGreaterThanOrEqual(4.5);
    // blades-01 gold on its near-black: unchanged
    expect(themeVars(palette({ primary: "#d6a54a", bg: "#0f0e0c", muted: "#161412", card: "#1a1815" }, "#090807"))["--t-primary-ink-dark"]).toBe("#d6a54a");
  });

  it("is readable even when the primary is the dark colour itself", () => {
    const ink = themeVars(palette({ primary: "#1c1917" }, "#1c1917"))["--t-primary-ink-dark"];
    expect(contrast(ink, "#1c1917")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("accent ink", () => {
  it("clothing-01: gold #c8a97e (2.2:1 on white) gets an AA shade; dark bands get their own", () => {
    const vars = themeVars(palette({ primary: "#1c1917", accent: "#c8a97e", bg: "#ffffff", muted: "#f7f5f2", card: "#ffffff" }, "#1c1917"));
    expect(vars["--t-accent-ink"]).toBe("#78654c");
    for (const s of ["#ffffff", "#f7f5f2"]) expect(contrast(vars["--t-accent-ink"], s)).toBeGreaterThanOrEqual(4.5);
    expect(vars["--t-accent-ink-dark"]).toBe("#c8a97e"); // 7.5:1 on #1c1917 already
  });

  it("aaOn leaves a passing colour alone", () => {
    expect(aaOn("#111111", ["#ffffff", "#f1f5f9"])).toBe("#111111");
  });
});

describe("RTL Latin stacks", () => {
  it("puts the Latin-only system sans after a sans template family, not after a serif one", () => {
    const vars = themeVars(palette({}), undefined);
    expect(vars["--t-font-body-latin"]).toBe('"Inter", "Baxoq Latin Sans"');
    const serif = themeVars({ ...DEFAULT_THEME, fonts: { heading: "Playfair Display", body: "Baloo 2" } });
    expect(serif["--t-font-heading-latin"]).toBe('"Playfair Display"');
    expect(serif["--t-font-body-latin"]).toBe('"Baloo 2", "Baxoq Latin Sans"');
    // Arabic-script families are unchanged: the alias alone (sans) or nothing (serif)
    const arabic = themeVars({ ...DEFAULT_THEME, fonts: { heading: "Amiri", body: "Rubik" } });
    expect(arabic["--t-font-heading-latin"]).toBeUndefined();
    expect(arabic["--t-font-body-latin"]).toBe('"Baxoq Latin Sans"');
  });
});

describe("template token pins", () => {
  it("keeps blades-01 on the 9/7 Urdu button padding and adds nothing for other ids", () => {
    const b01 = themeVars(DEFAULT_THEME, undefined, { templateId: "blades-01" });
    expect(b01["--t-btn-ur-pt"]).toBe("0.5625rem");
    expect(b01["--t-btn-ur-pb"]).toBe("0.4375rem");
    for (const id of ["bakery-02", "constructor", "__proto__", "toString", ""]) {
      const v = themeVars(DEFAULT_THEME, undefined, { templateId: id });
      expect(Object.keys(v).filter((k) => k.startsWith("--t-btn-")), id).toEqual([]);
    }
    expect(Object.keys(themeVars(DEFAULT_THEME)).filter((k) => k.startsWith("--t-btn-"))).toEqual([]);
  });
});

describe("catalog theme()", () => {
  it("passes font weights through only when given", () => {
    const base = { heading: "DM Sans", body: "DM Sans" };
    expect(catalogTheme(base).fonts).toEqual({ heading: "DM Sans", body: "DM Sans", urdu: undefined });
    expect(catalogTheme({ ...base, headingWeights: [300, 400], bodyWeights: [500] }).fonts).toMatchObject({ headingWeights: [300, 400], bodyWeights: [500] });
  });
});
