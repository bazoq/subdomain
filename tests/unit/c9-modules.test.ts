import { describe, expect, it } from "vitest";
import { t } from "@/lib/i18n";
import { jobExperience, keepNumbersWithUnits } from "@/modules/recruiting/helpers";
import { rs } from "@/modules/recruiting/strings";
import { timetableGridClass } from "@/modules/gym/ui/class-timetable-client";

/**
 * Round-5 fixes in the recruiting / gym modules (cluster C9): experience values that never break between a number
 * and its unit, the "Apply by" fact of an open-ended job, the employer form wording and the one-class timetable day.
 */

const NBSP = "\u00A0";

describe("keepNumbersWithUnits", () => {
  it("keeps the Urdu '+ 12 سال' on one line (recruiting-06 wrapped it at 390)", () => {
    expect(keepNumbersWithUnits("CA / ACCA + 12 سال")).toBe(`CA / ACCA +${NBSP}12${NBSP}سال`);
  });

  it("joins every number to the word after it, in both languages", () => {
    expect(keepNumbersWithUnits("3 سے 5 سال")).toBe(`3${NBSP}سے 5${NBSP}سال`);
    expect(keepNumbersWithUnits("BSN + 2 years")).toBe(`BSN +${NBSP}2${NBSP}years`);
    expect(keepNumbersWithUnits("10+ years")).toBe(`10+${NBSP}years`);
    expect(keepNumbersWithUnits("1-2 years in a hospital")).toBe(`1-2${NBSP}years in a hospital`);
  });

  it("leaves text without numbers (and empty values) alone", () => {
    expect(keepNumbersWithUnits("فریش (تجربہ ضروری نہیں)")).toBe("فریش (تجربہ ضروری نہیں)");
    expect(keepNumbersWithUnits("")).toBe("");
  });

  it("does not change jobExperience itself (JSON-LD and the admin form keep plain spaces)", () => {
    expect(jobExperience({ experience: { en: "5-10 years" } }, "ur")).toBe("5 سے 10 سال");
  });
});

describe("recruiting strings", () => {
  it("names the employer headcount field neutrally (executive search, not volume staffing)", () => {
    expect(t(rs.headcount, "en")).toBe("Number of positions");
    expect(t(rs.headcount, "ur")).toBe("آسامیوں کی تعداد");
  });

  it("has an 'open until filled' value for jobs without a deadline", () => {
    expect(t(rs.openUntilFilled, "en")).toBe("Open until filled");
    expect(t(rs.openUntilFilled, "ur")).toBe("آسامی پُر ہونے تک");
  });
});

describe("timetableGridClass", () => {
  it("pairs the class cards from md up only when the day has two or more", () => {
    expect(timetableGridClass(2)).toContain("md:grid-cols-2");
    expect(timetableGridClass(5)).toContain("md:grid-cols-2");
  });

  it("gives a lone class one column at a readable width instead of half an empty row", () => {
    const one = timetableGridClass(1);
    expect(one).not.toContain("md:grid-cols-2");
    expect(one).toContain("max-w-xl");
  });
});
