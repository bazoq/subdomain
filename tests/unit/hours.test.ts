import { describe, expect, it } from "vitest";
import { dayName, isOpenNow, type DayHours } from "@/lib/hours";

/**
 * src/lib/hours.ts — shared by server components and the client renderers that recompute "open now" / "today"
 * from the visitor's clock on ISR-cached tenant pages. `now` is injected, so the answer never depends on the
 * machine running the test.
 */

const week = (open: string, close: string, closedDays: number[] = []): DayHours[] =>
  [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open, close, closed: closedDays.includes(day) }));

const at = (day: number, hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return { day, minutes: h * 60 + m };
};

describe("isOpenNow(hours, now)", () => {
  it("is null without configured hours", () => {
    expect(isOpenNow([], at(1, "12:00"))).toBeNull();
  });

  it("answers for a normal day range, open edge inclusive and close edge exclusive", () => {
    const h = week("10:00", "22:00");
    expect(isOpenNow(h, at(1, "09:59"))).toBe(false);
    expect(isOpenNow(h, at(1, "10:00"))).toBe(true);
    expect(isOpenNow(h, at(1, "21:59"))).toBe(true);
    expect(isOpenNow(h, at(1, "22:00"))).toBe(false);
  });

  it("handles ranges that run past midnight", () => {
    const h = week("18:00", "02:00");
    expect(isOpenNow(h, at(5, "23:30"))).toBe(true);
    expect(isOpenNow(h, at(5, "01:30"))).toBe(true);
    expect(isOpenNow(h, at(5, "03:00"))).toBe(false);
    expect(isOpenNow(h, at(5, "17:59"))).toBe(false);
  });

  it("is closed on a day marked closed or missing, null when the times are unreadable", () => {
    expect(isOpenNow(week("10:00", "22:00", [5]), at(5, "12:00"))).toBe(false);
    expect(isOpenNow([{ day: 1, open: "10:00", close: "22:00", closed: false }], at(2, "12:00"))).toBe(false);
    expect(isOpenNow([{ day: 1, open: "ten", close: "22:00", closed: false }], at(1, "12:00"))).toBeNull();
  });
});

describe("dayName", () => {
  it("names days in English and Urdu and wraps out-of-range indexes", () => {
    expect(dayName(0, "en")).toBe("Sunday");
    expect(dayName(5, "ur")).toBe("جمعہ");
    expect(dayName(7, "en")).toBe("Sunday");
    expect(dayName(-1, "en")).toBe("Saturday");
  });
});
