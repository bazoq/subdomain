import { describe, expect, it } from "vitest";
import { DESCRIPTION_MAX, TITLE_MAX, clampDescription, composeTitle, cutAtWord, shortNames } from "@/lib/seo-text";

describe("cutAtWord", () => {
  it("returns short text unchanged (whitespace collapsed)", () => {
    expect(cutAtWord("  Hand-forged\n knives  ", 60)).toBe("Hand-forged knives");
  });

  it("cuts at the last word boundary, drops dangling separators and adds an ellipsis", () => {
    const out = cutAtWord("Damascus steel chef knives, hunting knives, swords and collectibles", 40);
    expect(out.length).toBeLessThanOrEqual(40);
    expect(out).toBe("Damascus steel chef knives, hunting…");
  });

  it("keeps a whole last word when the cut falls right before a space", () => {
    expect(cutAtWord("aaaa bbbb cccc", 10)).toBe("aaaa bbbb…");
  });

  it("cuts a single long word hard", () => {
    expect(cutAtWord("x".repeat(30), 10)).toBe(`${"x".repeat(9)}…`);
  });

  it("works on Urdu (space-separated words)", () => {
    const ur = "دمشق فورج وزیرآباد — ہاتھ سے تیار دمشقی اور ہائی کاربن چاقو، تلواریں اور نوادرات";
    const out = cutAtWord(ur, 40);
    expect(out.length).toBeLessThanOrEqual(40);
    expect(out.endsWith("…")).toBe(true);
    expect(ur.startsWith(out.slice(0, -1))).toBe(true);
    expect(out).not.toMatch(/[،\s]…$/u);
  });
});

describe("clampDescription", () => {
  const en =
    "Damascus Forge Wazirabad — Damascus and high-carbon knives, swords and collectibles crafted by third-generation smiths. Order online with cash on delivery across Pakistan.";

  it("keeps descriptions within the limit untouched", () => {
    expect(clampDescription("Short and fine.")).toBe("Short and fine.");
  });

  it("drops whole trailing sentences when that keeps most of the room", () => {
    expect(en.length).toBeGreaterThan(DESCRIPTION_MAX);
    expect(clampDescription(en)).toBe("Damascus Forge Wazirabad — Damascus and high-carbon knives, swords and collectibles crafted by third-generation smiths.");
  });

  it("falls back to a word cut when the first sentence alone is too long", () => {
    const long = `${"word ".repeat(50).trim()}. Tail.`;
    const out = clampDescription(long);
    expect(out.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
    expect(out.endsWith("…")).toBe(true);
  });

  it("ends Urdu text on a full stop (۔)", () => {
    const ur = `${"دمشق فورج وزیرآباد میں ہاتھ سے تیار چاقو اور تلواریں ملتی ہیں۔ "}${"کیش آن ڈیلیوری کے ساتھ آن لائن آرڈر کریں، پورے پاکستان میں ڈیلیوری۔ ".repeat(2)}`;
    const out = clampDescription(ur);
    expect(out.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
    expect(out.endsWith("۔")).toBe(true);
  });
});

describe("composeTitle / shortNames", () => {
  it("lists shorter whole-word forms of the store name, at least two words", () => {
    expect(shortNames("Damascus Forge Wazirabad")).toEqual(["Damascus Forge"]);
    expect(shortNames("Karachi Pizza & Co.")).toEqual(["Karachi Pizza"]);
    expect(shortNames("Baxoq")).toEqual([]);
  });

  it("keeps the full suffix when it fits", () => {
    expect(composeTitle("Contact us", "Damascus Forge Wazirabad")).toBe("Contact us | Damascus Forge Wazirabad");
  });

  it("shortens the store suffix before dropping it", () => {
    const title = composeTitle('Damascus Chef Knife 8" – Rosewood Handle', "Damascus Forge Wazirabad");
    expect(title).toBe('Damascus Chef Knife 8" – Rosewood Handle | Damascus Forge');
    expect(title.length).toBeLessThanOrEqual(TITLE_MAX);
  });

  it("drops the suffix when even the short form does not fit, and cuts an over-long page title", () => {
    expect(composeTitle("Hand-forged Damascus hunting knife with walnut handle", "Damascus Forge Wazirabad")).toBe(
      "Hand-forged Damascus hunting knife with walnut handle",
    );
    const cut = composeTitle("A very long product name that goes on and on well beyond sixty characters", "Shop");
    expect(cut.length).toBeLessThanOrEqual(TITLE_MAX);
    expect(cut.endsWith("…")).toBe(true);
  });

  it("handles Urdu and empty parts", () => {
    expect(composeTitle("رابطہ کریں", "دمشق فورج وزیرآباد")).toBe("رابطہ کریں | دمشق فورج وزیرآباد");
    expect(composeTitle("", "Damascus Forge")).toBe("Damascus Forge");
    expect(composeTitle("Shop", "")).toBe("Shop");
  });
});
