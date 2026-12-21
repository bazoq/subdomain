import { describe, expect, it, vi } from "vitest";

// the client form imports ContactForm (and through it the lead server action); only the pure helper is under test
vi.mock("@/modules/leads/ui/contact-form", () => ({ ContactForm: () => null }));

import { consultationCaseTypes } from "@/modules/law/ui/consultation-form-client";
import { memberWhatsappText, otherMembersHeading } from "@/app/%5Fsites/[host]/[lang]/(site)/team/[slug]/member-copy";

/** Round-5 cluster C6: /consultation case types, the team member page's "other members" heading and WhatsApp prefill. */

describe("consultationCaseTypes", () => {
  it("drops the generic case-type select when the firm lists its practice areas", () => {
    expect(consultationCaseTypes("en", ["Family Law", "Property Law"])).toBeNull();
    expect(consultationCaseTypes("ur", ["خاندانی قانون"])).toBeNull();
  });

  it("keeps it for a firm without practice areas, with a placeholder that asks for a choice", () => {
    const en = consultationCaseTypes("en", []);
    expect(en?.label).toBe("Case type");
    expect(en?.placeholder).toBe("Select case type");
    expect(en?.options).toContain("Civil");
    const ur = consultationCaseTypes("ur", []);
    expect(ur?.label).toBe("کیس کی قسم");
    expect(ur?.placeholder).toBe("کیس کی قسم منتخب کریں");
    expect(ur?.options).toContain("دیوانی");
    // the placeholder never repeats the label
    expect(en?.placeholder).not.toBe(en?.label);
    expect(ur?.placeholder).not.toBe(ur?.label);
  });
});

describe("otherMembersHeading", () => {
  it("English follows the /team label", () => {
    expect(otherMembersHeading("Our attorneys", "en")).toBe("More from our attorneys");
    expect(otherMembersHeading("Trainers", "en")).toBe("More from our trainers");
    expect(otherMembersHeading("Our agents", "en")).toBe("More from our agents");
    expect(otherMembersHeading("Our team", "en")).toBe("More from our team");
  });

  it("Urdu follows the same label instead of a fixed team line", () => {
    expect(otherMembersHeading("ہمارے وکلاء", "ur")).toBe("ہمارے دیگر وکلاء");
    expect(otherMembersHeading("ٹرینرز", "ur")).toBe("ہمارے دیگر ٹرینرز");
    expect(otherMembersHeading("اساتذہ", "ur")).toBe("ہمارے دیگر اساتذہ");
    expect(otherMembersHeading("ہمارے ایجنٹس", "ur")).toBe("ہمارے دیگر ایجنٹس");
    // ٹیم is feminine: the generic team keeps its own wording
    expect(otherMembersHeading("ہماری ٹیم", "ur")).toBe("ٹیم کے دیگر افراد");
  });
});

describe("memberWhatsappText", () => {
  it("writes the prefill in the page language with the names the visitor reads", () => {
    expect(memberWhatsappText("Farah Siddiqui", "Estate Prime", "en")).toBe("Hi Farah Siddiqui, I found you on Estate Prime's website.");
    const ur = memberWhatsappText("فرح صدیقی", "اسٹیٹ پرائم", "ur");
    expect(ur).toBe("السلام علیکم فرح صدیقی، میں نے اسٹیٹ پرائم کی ویب سائٹ پر آپ کا پروفائل دیکھا ہے۔");
    expect(ur).not.toMatch(/[A-Za-z]/);
  });
});
