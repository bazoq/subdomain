import { describe, expect, it, vi } from "vitest";
import { localizedText, localizedTexts } from "@/modules/shared/content-types";
import { cleanLocalizedLabel, cleanLocalizedLabels, zLocalizedLabel, zLocalizedName } from "@/modules/shared/validation";
import { contactPlace, joinAddress, parseSettings, tenantSettingsWriteSchema } from "@/lib/tenant-settings";
import { pkCityUr } from "@/lib/pk-cities";
import { demoAddress, demoAddressUr, demoCityUr } from "../../prisma/seed/demo-data";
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

  it("translates product values, keeps brand names, and gives technical specs Urdu units only", () => {
    expect(seedAttributes({ brand: "Samsung", warranty: "1 year", specs: { ram: "8 GB", cpu: "Core i5-1235U" } })).toEqual({
      brand: "Samsung",
      warranty: { en: "1 year", ur: "1 سال" },
      // techUr(): units read in Urdu so every spec chip matches; a value without units stays a plain string.
      specs: { ram: { en: "8 GB", ur: "8 جی بی" }, cpu: "Core i5-1235U" },
    });
  });
});

describe("person names (TeamMember.name / Testimonial.name)", () => {
  const name = zLocalizedName(2, 80);

  it("render in the page language; legacy plain-string rows (pre-migration) still render", () => {
    expect(localizedText({ en: "Advocate Sadia Nawaz", ur: "ایڈووکیٹ سعدیہ نواز" }, "ur")).toBe("ایڈووکیٹ سعدیہ نواز");
    expect(localizedText({ en: "Advocate Sadia Nawaz", ur: "ایڈووکیٹ سعدیہ نواز" }, "en")).toBe("Advocate Sadia Nawaz");
    expect(localizedText({ en: "Bilal Hussain" }, "ur")).toBe("Bilal Hussain");
    expect(localizedText("Bilal Hussain", "ur")).toBe("Bilal Hussain");
  });

  it("the writer accepts a plain string as English and trims both languages", () => {
    expect(name.parse("  Hira Baig ")).toEqual({ en: "Hira Baig" });
    expect(name.parse({ en: " Hira Baig ", ur: " حرا بیگ " })).toEqual({ en: "Hira Baig", ur: "حرا بیگ" });
    expect(cleanLocalizedLabel(name.parse({ en: "Hira Baig", ur: " " }))).toEqual({ en: "Hira Baig" });
  });

  it("requires the English name (it seeds the /team slug) and limits both languages", () => {
    const missing = name.safeParse({ en: " ", ur: "حرا بیگ" });
    expect(missing.success).toBe(false);
    expect(missing.error?.issues[0]?.path).toEqual(["en"]);
    expect(name.safeParse(null).success).toBe(false);
    expect(name.safeParse({ en: "Ali", ur: "ی".repeat(81) }).success).toBe(false);
    expect(zLocalizedName(1, 80).safeParse("A").success).toBe(true);
  });
});

describe("contact address / city in Urdu (settings.contact.addressUr / cityUr)", () => {
  const contact = { address: "Shop 4, Main Boulevard, Gulberg III", city: "Lahore", addressUr: "دکان 4، مین بلیوارڈ، گلبرگ 3", cityUr: "لاہور" };

  it("English pages keep the English address; Urdu pages use the Urdu one", () => {
    expect(contactPlace(contact, "en")).toEqual({ address: contact.address, city: "Lahore", full: "Shop 4, Main Boulevard, Gulberg III, Lahore", fullEn: "Shop 4, Main Boulevard, Gulberg III, Lahore" });
    expect(contactPlace(contact, "ur")).toEqual({ address: contact.addressUr, city: "لاہور", full: "دکان 4، مین بلیوارڈ، گلبرگ 3، لاہور", fullEn: "Shop 4, Main Boulevard, Gulberg III, Lahore" });
  });

  it("falls back to the Urdu name of a known city, and never mixes scripts in the full line", () => {
    const enOnly = { address: "Shop 4, Main Boulevard", city: "Karachi" };
    expect(contactPlace(enOnly, "ur")).toMatchObject({ address: "Shop 4, Main Boulevard", city: "کراچی", full: "Shop 4, Main Boulevard, Karachi" });
    expect(contactPlace({ address: "", city: "Multan" }, "ur")).toMatchObject({ city: "ملتان", full: "ملتان" });
    expect(contactPlace({ address: "", city: "Kotli Loharan" }, "ur").city).toBe("Kotli Loharan");
    expect(contactPlace({ address: "", city: "" }, "ur")).toEqual({ address: "", city: "", full: "", fullEn: "" });
  });

  it("joinAddress does not repeat the city and joins Urdu with the Urdu comma", () => {
    expect(joinAddress("Plot 21, Main Boulevard, Lahore", "Lahore")).toBe("Plot 21, Main Boulevard, Lahore");
    expect(joinAddress("دکان 4، گلبرگ، لاہور", "لاہور")).toBe("دکان 4، گلبرگ، لاہور");
    expect(joinAddress("دکان 4، گلبرگ", "لاہور")).toBe("دکان 4، گلبرگ، لاہور");
    expect(pkCityUr(" rahim  yar khan ")).toBe("رحیم یار خان");
    expect(pkCityUr("لاہور")).toBeUndefined();
  });

  it("settings: legacy documents without the Urdu fields still parse; the writer trims and drops blanks", () => {
    expect(parseSettings({ contact: { phone: "+923001234567", address: "Shop 4", city: "Lahore" } }).contact.addressUr).toBeUndefined();
    expect(parseSettings({ contact: { address: "Shop 4", city: "Lahore", addressUr: "دکان 4", cityUr: "لاہور" } }).contact).toMatchObject({ addressUr: "دکان 4", cityUr: "لاہور" });
    const write = tenantSettingsWriteSchema.shape.contact;
    const ok = write.parse({ phone: "0300 1234567", whatsapp: "", email: "", address: "Shop 4", city: "Lahore", addressUr: "  دکان 4 ", cityUr: " " });
    expect(ok.addressUr).toBe("دکان 4");
    expect(ok.cityUr).toBeUndefined();
    const long = write.safeParse({ phone: "0300 1234567", whatsapp: "", email: "", address: "", city: "", addressUr: "ی".repeat(301) });
    expect(long.success).toBe(false);
    expect(long.error?.issues[0]?.path).toEqual(["addressUr"]);
  });

  it("demo seed: Urdu address of the same shape as the English one, and the Urdu city", () => {
    expect(demoAddress("Lahore", "law")).toBe("Office 7, 2nd Floor, Main Boulevard, Gulberg III");
    expect(demoAddressUr("Lahore", "law")).toBe("آفس 7، دوسری منزل، مین بلیوارڈ، گلبرگ 3");
    expect(demoAddressUr("Rawalpindi", "gym")).toBe("پہلی منزل، پلاٹ 21، مری روڈ، سیٹلائٹ ٹاؤن");
    expect(demoAddressUr("Karachi", "pizza")).toBe("دکان 4، خیابانِ اتحاد، ڈی ایچ اے فیز 6");
    expect(demoCityUr("Wazirabad")).toBe("وزیرآباد");
  });
});
