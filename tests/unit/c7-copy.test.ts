import { describe, expect, it } from "vitest";
import { formatDate } from "@/lib/utils";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { deliveryAreasSection, lawPack, plansSection, recruitingPack, restaurantPack } from "@/templates/shared/packs";
import { contactMetaDescription } from "@/app/%5Fsites/[host]/[lang]/(site)/contact/contact-meta";

/** Round-5 cluster C7: pack copy, page copy, i18n strings and the date format. */

const both = (v: LocalizedString | undefined) => [t(v, "en"), t(v, "ur")];
const sectionDefaults = (sections: { key: string; defaults: unknown }[], key: string) => sections.find((s) => s.key === key)?.defaults as Record<string, unknown> | undefined;

describe("formatDate with time (en)", () => {
  it("uses upper-case AM/PM, like the opening-hours tables", () => {
    // Pakistan time is UTC+5
    expect(formatDate(new Date("2026-12-07T10:44:00Z"), true, "en")).toBe("07 Dec 2026, 03:44 PM");
    expect(formatDate(new Date("2026-12-07T19:05:00Z"), true, "en")).toBe("08 Dec 2026, 12:05 AM");
    expect(formatDate(new Date("2026-12-07T07:00:00Z"), true, "en")).toBe("07 Dec 2026, 12:00 PM");
    expect(formatDate(new Date("2026-12-07T04:09:00Z"), true, "en")).toBe("07 Dec 2026, 09:09 AM");
  });

  it("keeps the date-only and Urdu formats", () => {
    expect(formatDate(new Date("2026-12-07T10:44:00Z"))).toBe("07 Dec 2026");
    expect(formatDate(new Date("2026-12-07T10:44:00Z"), true, "ur")).toBe("07 دسمبر 2026، \u2067دوپہر 3:44\u2069");
  });
});

describe("/contact meta description", () => {
  const base = { name: "Sweet Crumbs", address: "MM Alam Road, Lahore" };

  it("names one number for call and WhatsApp when they are the same (or only one is set)", () => {
    expect(contactMetaDescription({ ...base, phone: "0321 1234567", whatsapp: "0321 1234567", lang: "en" })).toBe(
      "Contact Sweet Crumbs: call or WhatsApp 0321 1234567 or visit us at MM Alam Road, Lahore.",
    );
    expect(contactMetaDescription({ ...base, phone: "", whatsapp: "0312 7654321", lang: "en" })).toBe("Contact Sweet Crumbs: call or WhatsApp 0312 7654321 or visit us at MM Alam Road, Lahore.");
    expect(contactMetaDescription({ ...base, phone: "0321 1234567", lang: "ur" })).toBe("Sweet Crumbs سے رابطہ کریں۔ فون / واٹس ایپ: 0321 1234567۔ پتہ: MM Alam Road, Lahore۔");
  });

  it("names the call and the WhatsApp number separately when they differ", () => {
    expect(contactMetaDescription({ ...base, phone: "0321 1234567", whatsapp: "0312 7654321", lang: "en" })).toBe(
      "Contact Sweet Crumbs: call 0321 1234567 or WhatsApp 0312 7654321, or visit us at MM Alam Road, Lahore.",
    );
    expect(contactMetaDescription({ ...base, phone: "0321 1234567", whatsapp: "0312 7654321", lang: "ur" })).toBe(
      "Sweet Crumbs سے رابطہ کریں۔ فون: 0321 1234567۔ واٹس ایپ: 0312 7654321۔ پتہ: MM Alam Road, Lahore۔",
    );
  });

  it("reads well without numbers or an address", () => {
    expect(contactMetaDescription({ name: "Sweet Crumbs", lang: "en" })).toBe("Contact Sweet Crumbs.");
    expect(contactMetaDescription({ name: "Sweet Crumbs", address: "Lahore", lang: "en" })).toBe("Contact Sweet Crumbs: visit us at Lahore.");
    expect(contactMetaDescription({ name: "Sweet Crumbs", phone: "0321 1234567", whatsapp: "0312 7654321", lang: "en" })).toBe("Contact Sweet Crumbs: call 0321 1234567 or WhatsApp 0312 7654321.");
    expect(contactMetaDescription({ name: "سویٹ کرمبز", lang: "ur" })).toBe("سویٹ کرمبز سے رابطہ کریں۔");
  });
});

describe("restaurant pack copy promises no delivery minutes", () => {
  // checkout estimates prep + the zone's ride time (~65–75 min); "30-min" / "30–45 minutes" / "30 منٹ" contradicted it
  const MINUTES = /\d[\d\s\-–\u2060]*(?:to|سے)?\s*\d*\s*-?\s*(?:min|منٹ)/i;

  it("the minutes pattern catches the old copy", () => {
    for (const s of ["30-min delivery", "in 30 minutes", "Delivery in 30\u2060–\u206045 minutes.", "30 سے 45 منٹ میں ڈیلیوری۔", "30 منٹ میں ڈیلیوری"]) expect(s).toMatch(MINUTES);
  });

  it("pizza hero, badges and CTA", () => {
    const { sections } = restaurantPack("pizza");
    const hero = sectionDefaults(sections, "hero") as { subtitle: LocalizedString; badges: { text: LocalizedString }[] };
    const cta = sectionDefaults(sections, "cta") as { text: LocalizedString };
    for (const s of [...both(hero.subtitle), ...hero.badges.flatMap((b) => both(b.text)), ...both(cta.text)]) expect(s, s).not.toMatch(MINUTES);
    // still a real Urdu translation for every badge
    for (const b of hero.badges) expect(t(b.text, "ur")).not.toBe(t(b.text, "en"));
  });

  it("delivery areas text (pizza and bakery)", () => {
    for (const s of both((deliveryAreasSection.defaults as { text: LocalizedString }).text)) expect(s, s).not.toMatch(MINUTES);
    for (const cat of ["pizza", "bakery"] as const) expect(sectionDefaults(restaurantPack(cat).sections, "deliveryAreas")).toBeDefined();
  });
});

describe("law and recruiting contact sections carry contact-form subjects", () => {
  it("has the subjects repeater (empty = the category list on /contact)", () => {
    for (const pack of [lawPack(), recruitingPack()]) {
      const contact = pack.sections.find((s) => s.key === "contact")!;
      expect(contact.fields.map((f) => f.key)).toContain("subjects");
      expect((contact.defaults as { subjects: unknown[] }).subjects).toEqual([]);
    }
    // the law heading override survives the switch
    expect(t((sectionDefaults(lawPack().sections, "contact") as { title: LocalizedString }).title, "en")).toBe("Speak to an advocate");
  });
});

describe("i18n titles are sentence case", () => {
  it("order number, coupon code, team and membership plans", () => {
    expect(t(ui.orderNumber, "en")).toBe("Order number");
    expect(t(ui.couponCode, "en")).toBe("Coupon code");
    expect(t(ui.team, "en")).toBe("Our team");
    expect(t(ui.plans, "en")).toBe("Membership plans");
  });

  it("/plans falls back to the pack's plans subtitle wording", () => {
    expect(both((plansSection.defaults as { subtitle: LocalizedString }).subtitle)).toEqual(["No hidden fees. Upgrade or pause any time.", "کوئی پوشیدہ فیس نہیں۔ کسی بھی وقت اپ گریڈ یا روکیں۔"]);
  });
});
