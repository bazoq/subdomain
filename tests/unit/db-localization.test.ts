import { describe, expect, it, vi } from "vitest";
import { localizedText, localizedTexts } from "@/modules/shared/content-types";
import { cleanLocalizedLabel, cleanLocalizedLabels, zLocalizedLabel } from "@/modules/shared/validation";
import { knownDestinationUrdu, packageDestination } from "@/modules/travel/helpers";
import { packageSchema } from "@/modules/travel/schema";
import { experienceLabel, jobCountryLabel, jobExperience, jobSalary, jobTypeLabel } from "@/modules/recruiting/helpers";
import { jobSchema } from "@/modules/recruiting/schema";
import { attributeValue, buildAttributes, parseAttributes } from "@/modules/ecommerce/mappers";
import { SEED_URDU, seedAttributes, seedLabel } from "../../prisma/seed/urdu-labels";

/**
 * Display columns that used to be plain TEXT (zone names, price notes, job salary / experience, specialties,
 * testimonial role / city) are LocalizedString Json now. The contract: new `{ en, ur }` values render in the page
 * language, legacy plain strings and `{}` ("not set") still render, and writers accept plain strings from older
 * clients while storing a clean `{ en, ur? }` (or `{}`).
 */

describe("localizedText / localizedTexts (readers)", () => {
  it("resolves a LocalizedString with English fallback", () => {
    expect(localizedText({ en: "per session", ur: "فی سیشن" }, "ur")).toBe("فی سیشن");
    expect(localizedText({ en: "per session", ur: "فی سیشن" }, "en")).toBe("per session");
    expect(localizedText({ en: "per session" }, "ur")).toBe("per session");
  });

  it("renders legacy plain strings and treats {} / null as not set", () => {
    expect(localizedText("Lahore", "ur")).toBe("Lahore");
    expect(localizedText({}, "ur")).toBe("");
    expect(localizedText(null)).toBe("");
    expect(localizedText({ en: "  " }, "en")).toBe("");
  });

  it("reads LocalizedString[] and legacy string[] lists, dropping empties", () => {
    expect(localizedTexts([{ en: "Civil", ur: "دیوانی" }, { en: "Tax" }, { en: "" }], "ur")).toEqual(["دیوانی", "Tax"]);
    expect(localizedTexts(["Civil", "", "Tax"], "ur")).toEqual(["Civil", "Tax"]);
    expect(localizedTexts(null, "en")).toEqual([]);
  });
});

describe("zLocalizedLabel / cleanLocalizedLabel (writers)", () => {
  const z = zLocalizedLabel(20);

  it("accepts a plain string as English (older clients)", () => {
    expect(z.parse("  per 100 cards ")).toEqual({ en: "per 100 cards" });
  });

  it("accepts null / undefined as empty and trims both languages", () => {
    expect(z.parse(null)).toEqual({ en: "" });
    expect(z.parse({ en: " a ", ur: " ب " })).toEqual({ en: "a", ur: "ب" });
  });

  it("enforces the length limit on each language", () => {
    expect(z.safeParse({ en: "x".repeat(21) }).success).toBe(false);
    expect(z.safeParse({ en: "ok", ur: "ی".repeat(21) }).success).toBe(false);
  });

  it("stores {} when both languages are empty and drops an empty Urdu", () => {
    expect(cleanLocalizedLabel({ en: " ", ur: "" })).toEqual({});
    expect(cleanLocalizedLabel({ en: "Gulberg", ur: " " })).toEqual({ en: "Gulberg" });
    expect(cleanLocalizedLabel(null)).toEqual({});
  });

  it("cleans and de-duplicates label lists (specialties)", () => {
    expect(cleanLocalizedLabels([{ en: "Civil", ur: "دیوانی" }, { en: " civil " }, { en: "" }, { en: "", ur: "ٹیکس" }])).toEqual([
      { en: "Civil", ur: "دیوانی" },
      { en: "", ur: "ٹیکس" },
    ]);
  });

  it("admin schemas take localized price notes, salary text and experience", () => {
    const pkg = packageSchema.parse({ title: { en: "Hunza" }, destination: "Hunza", destinationUr: "ہنزہ", priceNote: "per person" });
    expect(pkg.priceNote).toEqual({ en: "per person" });
    expect(pkg.destinationUr).toBe("ہنزہ");
    const job = jobSchema.parse({ title: { en: "Nurse" }, location: "Riyadh", salaryText: { en: "SAR 2,500", ur: "2,500 ریال" }, experience: "2+ years" });
    expect(job.salaryText).toEqual({ en: "SAR 2,500", ur: "2,500 ریال" });
    expect(job.experience).toEqual({ en: "2+ years" });
  });
});

describe("travel destination labels", () => {
  it("keeps the English key on English pages", () => {
    expect(packageDestination({ destination: "Dubai, UAE", destinationLabel: { en: "Dubai, UAE", ur: "دبئی" } }, "en")).toBe("Dubai, UAE");
  });

  it("prefers the package's own Urdu label", () => {
    expect(packageDestination({ destination: "Hunza, Gilgit-Baltistan", destinationLabel: { en: "Hunza, Gilgit-Baltistan", ur: "ہنزہ، جی بی" } }, "ur")).toBe("ہنزہ، جی بی");
  });

  it("falls back to built-in names, part by part, then to the key", () => {
    expect(knownDestinationUrdu("Makkah & Madinah")).toBe("مکہ اور مدینہ");
    expect(knownDestinationUrdu("Dubai, UAE")).toBe("دبئی، متحدہ عرب امارات");
    expect(knownDestinationUrdu("Dubai, Atlantis")).toBeNull();
    expect(packageDestination({ destination: "Skardu", destinationLabel: {} }, "ur")).toBe("اسکردو");
    expect(packageDestination({ destination: "Chitral" }, "ur")).toBe("Chitral");
  });
});

describe("recruiting labels", () => {
  it("localizes experience levels and simple year counts", () => {
    expect(experienceLabel("3-5 years", "ur")).toBe("3 سے 5 سال");
    expect(experienceLabel("10+ years", "ur")).toBe("10+ سال");
    expect(experienceLabel("1 year", "ur")).toBe("1 سال");
    expect(experienceLabel("Fresh", "ur")).toBe("فریش (تجربہ ضروری نہیں)");
    expect(experienceLabel("BSN + 2 years", "ur")).toBe("BSN + 2 years");
    expect(experienceLabel("3-5 years", "en")).toBe("3-5 years");
  });

  it("shows the job's own Urdu experience, else a translated level, else English", () => {
    expect(jobExperience({ experience: { en: "BSN + 2 years", ur: "بی ایس این + 2 سال" } }, "ur")).toBe("بی ایس این + 2 سال");
    expect(jobExperience({ experience: { en: "5-10 years" } }, "ur")).toBe("5 سے 10 سال");
    expect(jobExperience({ experience: "2 years" }, "ur")).toBe("2 سال");
    expect(jobExperience({ experience: {} }, "ur")).toBe("");
  });

  it("uses localized salary text before the generated range", () => {
    const base = { salaryMin: 100_000, salaryMax: 150_000 };
    expect(jobSalary({ ...base, salaryText: { en: "SAR 2,500 + food", ur: "2,500 ریال + کھانا" } }, "ur")).toBe("2,500 ریال + کھانا");
    expect(jobSalary({ ...base, salaryText: "SAR 2,500" }, "ur")).toBe("SAR 2,500");
    expect(jobSalary({ ...base, salaryText: {} }, "en")).toBe("Rs 100,000 – Rs 150,000");
  });

  it("labels the job filter facets without changing their keys", () => {
    expect(jobTypeLabel("Full-time", "ur")).toBe("کل وقتی");
    expect(jobCountryLabel("Saudi Arabia", "ur")).toBe("سعودی عرب");
    expect(jobCountryLabel("Saudi Arabia", "en")).toBe("Saudi Arabia");
  });
});

describe("product attribute values", () => {
  it("round-trips Urdu values and keeps plain values plain", () => {
    const raw = { brand: "Anex", warranty: { en: "1 year", ur: "1 سال" }, specs: { ram: "8 GB", origin: { en: "Sialkot", ur: "سیالکوٹ" } } };
    const { attributes, specs } = parseAttributes(raw);
    expect(attributes).toEqual([
      { key: "brand", value: "Anex" },
      { key: "warranty", value: "1 year", valueUr: "1 سال" },
    ]);
    expect(specs).toEqual([
      { key: "ram", value: "8 GB" },
      { key: "origin", value: "Sialkot", valueUr: "سیالکوٹ" },
    ]);
    expect(buildAttributes(attributes, specs)).toEqual(raw);
  });

  it("shows the Urdu value on Urdu pages only when present", () => {
    expect(attributeValue({ value: "1 year", valueUr: "1 سال" }, "ur")).toBe("1 سال");
    expect(attributeValue({ value: "1 year", valueUr: "1 سال" }, "en")).toBe("1 year");
    expect(attributeValue({ value: "8 GB" }, "ur")).toBe("8 GB");
  });

  it("drops empty values, including an empty { en }", () => {
    expect(parseAttributes({ warranty: { en: " " }, brand: "" })).toEqual({ attributes: [], specs: [] });
  });
});

describe("seed Urdu labels", () => {
  it("has a non-empty Urdu text for every entry", () => {
    for (const [en, ur] of Object.entries(SEED_URDU)) expect(ur.trim(), en).not.toBe("");
  });

  it("warns about a label without Urdu instead of shipping it silently", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(seedLabel("per session")).toEqual({ en: "per session", ur: "فی سیشن" });
    expect(seedLabel("Brand-new label")).toEqual({ en: "Brand-new label" });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("translates product values but keeps brand names and technical specs as they are", () => {
    expect(seedAttributes({ brand: "Samsung", warranty: "1 year", specs: { ram: "8 GB" } })).toEqual({
      brand: "Samsung",
      warranty: { en: "1 year", ur: "1 سال" },
      specs: { ram: "8 GB" },
    });
  });
});
