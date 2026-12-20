/**
 * blades-01 product card text helpers (redesign 12-20): the one-line key facts, the short category name on chips
 * and cards, and the photo key that lets the home link the hero photo to its product without showing it twice.
 */
import { describe, expect, it } from "vitest";
import { cardFacts, photoKey, shortName, steelOf } from "@/templates/blades/01/card";

const product = (specs: { key: string; value: string; valueUr?: string }[], extra: { attributes?: { key: string; value: string; valueUr?: string }[]; tags?: string[] } = {}) => ({
  specs,
  attributes: extra.attributes ?? [],
  tags: extra.tags ?? [],
});

describe("blades-01 card facts", () => {
  it("shortens the steel to its name and adds the blade length", () => {
    const p = product([
      { key: "Blade length", value: "71 cm", valueUr: "71 سینٹی میٹر" },
      { key: "Blade steel", value: "Damascus (1095 + 15N20), about 200 layers", valueUr: "دمشقی (1095 + 15N20)، تقریباً 200 تہیں" },
      { key: "Origin", value: "Wazirabad, Pakistan" },
    ]);
    expect(cardFacts(p, "en")).toBe("Damascus · 71 cm");
    expect(cardFacts(p, "ur")).toBe("دمشقی · 71 سینٹی میٹر");
  });

  it("cuts at the first comma, Latin or Urdu", () => {
    expect(cardFacts(product([{ key: "Blade steel", value: "1095 high-carbon, clay-tempered", valueUr: "1095 ہائی کاربن، مٹی سے ٹیمپر" }]), "en")).toBe("1095 high-carbon");
    expect(cardFacts(product([{ key: "Blade steel", value: "1095 high-carbon, clay-tempered", valueUr: "1095 ہائی کاربن، مٹی سے ٹیمپر" }]), "ur")).toBe("1095 ہائی کاربن");
  });

  it("takes the material of an accessory, never the handle material", () => {
    const sheath = product([
      { key: "Handle material", value: "Walnut" },
      { key: "Material", value: "Cowhide leather, waxed thread" },
      { key: "Length", value: "45 cm" },
    ]);
    expect(steelOf(sheath, "en")).toBe("Cowhide leather, waxed thread");
    expect(cardFacts(sheath, "en")).toBe("Cowhide leather · 45 cm");
  });

  it("reads plain attributes and falls back to a steel tag", () => {
    expect(cardFacts(product([], { attributes: [{ key: "material", value: "D2 steel" }, { key: "length", value: "25 cm" }] }), "en")).toBe("D2 steel · 25 cm");
    expect(cardFacts(product([], { tags: ["bestseller", "Damascus"] }), "en")).toBe("Damascus");
  });

  it("is empty when the product has no steel, material or length (the line is then left out)", () => {
    expect(cardFacts(product([{ key: "Turnaround", value: "7 days" }, { key: "Overall length", value: "103 cm" }]), "en")).toBe("");
  });

  it("ignores rows without a value", () => {
    expect(cardFacts(product([{ key: "Blade steel", value: "" }, { key: "Blade length", value: "" }]), "en")).toBe("");
  });
});

describe("blades-01 short category name", () => {
  it("drops a trailing parenthesis", () => {
    expect(shortName("Talwar (Mughal & Indo-Persian)")).toBe("Talwar");
    expect(shortName("تلوار (مغل اور ہند ایرانی)")).toBe("تلوار");
  });

  it("keeps names without one, and a name that is only a parenthesis", () => {
    expect(shortName("Shamshir & Scimitar")).toBe("Shamshir & Scimitar");
    expect(shortName("Hunting (fixed) & Outdoor")).toBe("Hunting (fixed) & Outdoor");
    expect(shortName("(Other)")).toBe("(Other)");
  });
});

describe("blades-01 photo key", () => {
  it("is the same for two sizes of one photo and differs between photos", () => {
    const hero = "https://images.unsplash.com/photo-1671015522549-e7aa41ded44f?w=1600&q=80&auto=format&fit=crop";
    const card = "https://images.unsplash.com/photo-1671015522549-e7aa41ded44f?w=800&q=80&auto=format&fit=crop";
    expect(photoKey(hero)).toBe(photoKey(card));
    expect(photoKey(hero)).not.toBe(photoKey("https://images.unsplash.com/photo-1711725637816-b0755c582c86?w=800"));
  });

  it("is empty for a missing photo, so two products without one never match", () => {
    expect(photoKey(undefined)).toBe("");
    expect(photoKey(null)).toBe("");
    expect(photoKey("")).toBe("");
  });
});
