import { describe, expect, it } from "vitest";
import { DEFAULT_PAYMENT_RULES, QuoteInputError, deliveryEstimate, lineAdvance, paymentSplit, percentCeil, quoteOrder, type PaymentRulesConfig, type ProductPaymentRules, type QuoteInput } from "@/modules/ecommerce/quote";
import { computeShipping, couponDiscount } from "@/modules/ecommerce/pricing";
import type { ShippingZoneDTO } from "@/modules/ecommerce/types";

/**
 * TESTPLAN §2 C2–C6 (calculations) for the order quote engine (src/modules/ecommerce/quote.ts).
 * Every expected number below is worked out by hand in the comment next to it.
 */

const rules = (o: Partial<ProductPaymentRules> = {}): ProductPaymentRules => ({ ...DEFAULT_PAYMENT_RULES, ...o });
const READY = rules();
const MTO30 = rules({ madeToOrder: true, leadTimeDays: 14, advanceType: "PERCENT", advanceValue: 30 });
const MTO_FULL_NO_COD = rules({ madeToOrder: true, leadTimeDays: 21, advanceType: "FULL", codAllowed: false });
const NO_COD = rules({ codAllowed: false });

const ZONES: ShippingZoneDTO[] = [
  { id: "z1", name: "Wazirabad", cities: ["Wazirabad"], fee: 150, freeAbove: 3000, etaDays: "1-2" },
  { id: "z2", name: "Lahore", cities: ["Lahore", " lahore cantt "], fee: 200, freeAbove: null, etaDays: "2-3" },
  { id: "z3", name: "Rest of Pakistan", cities: [], fee: 250, freeAbove: 5000, etaDays: "3-5" },
];
const PAY_ALL: PaymentRulesConfig = { codEnabled: true, codMaxTotal: null, shippingInAdvance: false, prepayMethods: ["BANK_TRANSFER", "JAZZCASH_WALLET"] };
const COMMERCE: QuoteInput["commerce"] = { freeShippingAbove: undefined, defaultShippingFee: 300 };

function q(lines: QuoteInput["lines"], o: Partial<QuoteInput> = {}) {
  return quoteOrder({ lines, coupon: null, zones: ZONES, city: "Lahore", commerce: COMMERCE, payments: PAY_ALL, ...o });
}

describe("percentCeil / lineAdvance", () => {
  it("rounds a percent advance UP to whole rupees, in integer arithmetic", () => {
    expect(percentCeil(1, 1)).toBe(1); // 1% of Rs 1 = 0.01 → 1
    expect(percentCeil(100, 1)).toBe(1); // exact
    expect(percentCeil(101, 1)).toBe(2); // 1.01 → 2
    expect(percentCeil(33_333, 30)).toBe(10_000); // 9,999.9 → 10,000
    expect(percentCeil(0, 50)).toBe(0);
    expect(percentCeil(99_999_999 * 99, 100)).toBe(99_999_999 * 99);
  });
  it("PERCENT / FIXED / FULL / NONE per line", () => {
    expect(lineAdvance({ advanceType: "PERCENT", advanceValue: 30 }, 25_000, 1)).toBe(7_500);
    expect(lineAdvance({ advanceType: "PERCENT", advanceValue: 30 }, 1_999, 3)).toBe(1_800); // 30% of 5,997 = 1,799.1 → 1,800
    expect(lineAdvance({ advanceType: "FIXED", advanceValue: 2_000 }, 9_000, 3)).toBe(6_000); // per unit × qty
    expect(lineAdvance({ advanceType: "FIXED", advanceValue: 5_000 }, 3_000, 2)).toBe(6_000); // capped at line total 6,000
    expect(lineAdvance({ advanceType: "FIXED", advanceValue: 9_000 }, 3_000, 2)).toBe(6_000); // 18,000 → capped 6,000
    expect(lineAdvance({ advanceType: "FULL", advanceValue: 0 }, 12_500, 2)).toBe(25_000);
    expect(lineAdvance({ advanceType: "NONE", advanceValue: 50 }, 12_500, 2)).toBe(0);
  });
  it("clamps owner-entered rule values (percent > 100, negative, NaN)", () => {
    expect(lineAdvance({ advanceType: "PERCENT", advanceValue: 150 }, 1_000, 1)).toBe(1_000);
    expect(lineAdvance({ advanceType: "PERCENT", advanceValue: -5 }, 1_000, 1)).toBe(0);
    expect(lineAdvance({ advanceType: "FIXED", advanceValue: Number.NaN }, 1_000, 1)).toBe(0);
    expect(lineAdvance({ advanceType: "PERCENT", advanceValue: 12.9 }, 1_000, 1)).toBe(120); // 12% (floor of the rule value)
  });
});

describe("C2 coupon discount (amount; validity checks are in coupon.ts)", () => {
  it("percent and fixed, never more than the subtotal", () => {
    expect(couponDiscount({ type: "PERCENT", value: 10 }, 7_800)).toBe(780);
    expect(couponDiscount({ type: "PERCENT", value: 15 }, 999)).toBe(150); // 149.85 → 150 (half-up)
    expect(couponDiscount({ type: "PERCENT", value: 250 }, 1_000)).toBe(1_000); // capped at 100 %
    expect(couponDiscount({ type: "FIXED", value: 500 }, 2_000)).toBe(500);
    expect(couponDiscount({ type: "FIXED", value: 5_000 }, 2_000)).toBe(2_000); // never more than the subtotal
    expect(couponDiscount({ type: "FIXED", value: -50 }, 2_000)).toBe(0);
  });
  it("the quote applies it before shipping and never goes negative", () => {
    const r = q([{ unitPrice: 2_000, qty: 1, rules: READY }], { coupon: { type: "FIXED", value: 5_000 } });
    // subtotal 2,000 − discount 2,000 + Lahore 200 = 200
    expect([r.subtotal, r.discount, r.shipping, r.total]).toEqual([2_000, 2_000, 200, 200]);
  });
});

describe("C3 shipping", () => {
  const ship = (city: string, amount: number, commerce = COMMERCE, zones = ZONES) => computeShipping({ zones, city, subtotal: amount, commerce });
  it("zone by listed city (case / spacing insensitive) with its ETA", () => {
    expect(ship("Lahore", 1_000)).toMatchObject({ fee: 200, etaDays: "2-3", free: false });
    expect(ship("LAHORE   cantt", 1_000)).toMatchObject({ fee: 200, zone: { id: "z2" } });
    expect(ship("wazirabad", 1_000)).toMatchObject({ fee: 150, etaDays: "1-2" });
  });
  it("free above the zone threshold", () => {
    expect(ship("Wazirabad", 2_999)).toMatchObject({ fee: 150, free: false });
    expect(ship("Wazirabad", 3_000)).toMatchObject({ fee: 0, free: true });
  });
  it("unknown / typed 'other' city → the catch-all zone (empty city list), its fee + free-above rule", () => {
    expect(ship("Karachi", 1_000)).toMatchObject({ fee: 250, zone: { id: "z3" }, etaDays: "3-5" });
    expect(ship("Some Village", 5_000)).toMatchObject({ fee: 0, free: true });
  });
  it("no catch-all zone → store default fee; store-wide free threshold always wins", () => {
    const noCatchAll = ZONES.filter((z) => z.id !== "z3");
    expect(ship("Karachi", 1_000, COMMERCE, noCatchAll)).toMatchObject({ fee: 300, zone: null, etaDays: null });
    expect(ship("Lahore", 10_000, { freeShippingAbove: 10_000, defaultShippingFee: 300 })).toMatchObject({ fee: 0, free: true });
    expect(ship("Karachi", 9_999, { freeShippingAbove: 10_000, defaultShippingFee: 300 }, noCatchAll)).toMatchObject({ fee: 300 });
  });
  it("free-shipping threshold compares the amount AFTER the coupon", () => {
    // Rest of Pakistan: free above 5,000. Subtotal 5,100 − 10% (510) = 4,590 → not free: 250.
    const r = q([{ unitPrice: 5_100, qty: 1, rules: READY }], { city: "Karachi", coupon: { type: "PERCENT", value: 10 } });
    expect([r.subtotal, r.discount, r.shipping, r.shippingFree, r.total]).toEqual([5_100, 510, 250, false, 4_840]);
    // without the coupon it crosses the threshold
    const r2 = q([{ unitPrice: 5_100, qty: 1, rules: READY }], { city: "Karachi" });
    expect([r2.shipping, r2.shippingFree, r2.total]).toEqual([0, true, 5_100]);
  });
});

describe("C4 cash on delivery", () => {
  it("allowed when the store has COD and every line allows it: COD + prepay methods offered", () => {
    const r = q([{ unitPrice: 1_000, qty: 2, rules: READY }]);
    expect(r.codAllowed).toBe(true);
    expect(r.allowedMethods).toEqual(["COD", "BANK_TRANSFER", "JAZZCASH_WALLET"]);
    expect([r.advanceDue, r.balanceDue, r.total]).toEqual([0, 2_200, 2_200]);
  });
  it("one line without COD → whole order prepaid, COD not offered, the blocking line reported", () => {
    const r = q([
      { unitPrice: 1_000, qty: 1, rules: READY },
      { unitPrice: 4_000, qty: 1, rules: NO_COD },
    ]);
    expect([r.codAllowed, r.codBlockedReason, r.codBlockedLines]).toEqual([false, "product", [1]]);
    expect(r.allowedMethods).toEqual(["BANK_TRANSFER", "JAZZCASH_WALLET"]);
    expect([r.total, r.advanceDue, r.balanceDue]).toEqual([5_200, 5_200, 0]);
  });
  it("store COD off → 'disabled' wins over product reasons", () => {
    const r = q([{ unitPrice: 1_000, qty: 1, rules: NO_COD }], { payments: { ...PAY_ALL, codEnabled: false } });
    expect(r.codBlockedReason).toBe("disabled");
  });
  it("COD limit on the order total", () => {
    const pay = { ...PAY_ALL, codMaxTotal: 10_000 };
    expect(q([{ unitPrice: 9_800, qty: 1, rules: READY }], { payments: pay }).codAllowed).toBe(true); // 9,800 + 200 = 10,000 ≤ limit
    const r = q([{ unitPrice: 9_801, qty: 1, rules: READY }], { payments: pay }); // 10,001
    expect([r.codAllowed, r.codBlockedReason, r.advanceDue]).toEqual([false, "max_total", 10_001]);
  });
  it("no prepay method and COD impossible → blocked", () => {
    const r = q([{ unitPrice: 1_000, qty: 1, rules: NO_COD }], { payments: { ...PAY_ALL, prepayMethods: [] } });
    expect(r.allowedMethods).toEqual([]);
    expect(r.blocked).toBe(true);
  });
  it("COD is never listed twice, even if passed as a prepay method", () => {
    const r = q([{ unitPrice: 1_000, qty: 1, rules: READY }], { payments: { ...PAY_ALL, prepayMethods: ["COD", "BANK_TRANSFER", "BANK_TRANSFER"] } });
    expect(r.allowedMethods).toEqual(["COD", "BANK_TRANSFER"]);
  });
});

describe("C5 advance (made to order)", () => {
  it("PERCENT 30 %: advance from the line, balance carries shipping", () => {
    // 25,000 × 1; 30% = 7,500; Lahore shipping 200; total 25,200; balance 17,700
    const r = q([{ unitPrice: 25_000, qty: 1, rules: MTO30 }]);
    expect([r.subtotal, r.shipping, r.total, r.advanceDue, r.balanceDue]).toEqual([25_000, 200, 25_200, 7_500, 17_700]);
    expect(r.allowedMethods).toEqual(["BANK_TRANSFER", "JAZZCASH_WALLET"]); // COD alone is not offered: an advance is due
    expect([r.madeToOrder, r.leadTimeDays]).toEqual([true, 14]);
  });
  it("FIXED per unit × qty", () => {
    // 3 × 9,000 = 27,000; advance 3 × 2,000 = 6,000; total 27,200; balance 21,200
    const r = q([{ unitPrice: 9_000, qty: 3, rules: rules({ advanceType: "FIXED", advanceValue: 2_000 }) }]);
    expect([r.total, r.advanceDue, r.balanceDue]).toEqual([27_200, 6_000, 21_200]);
  });
  it("FULL with COD allowed: line prepaid, shipping on delivery", () => {
    const r = q([{ unitPrice: 10_000, qty: 1, rules: rules({ advanceType: "FULL" }) }]);
    expect([r.total, r.advanceDue, r.balanceDue]).toEqual([10_200, 10_000, 200]);
  });
  it("FULL + coupon: the advance is capped at the order total, balance 0, never negative", () => {
    // 10,000 − 10% (1,000) + 200 = 9,200; line advance 10,000 → capped 9,200
    const r = q([{ unitPrice: 10_000, qty: 1, rules: rules({ advanceType: "FULL" }) }], { coupon: { type: "PERCENT", value: 10 } });
    expect([r.total, r.requiredAdvance, r.advanceDue, r.balanceDue]).toEqual([9_200, 10_000, 9_200, 0]);
  });
  it("FULL without COD → everything prepaid", () => {
    const r = q([{ unitPrice: 40_000, qty: 1, rules: MTO_FULL_NO_COD }]);
    expect([r.total, r.advanceDue, r.balanceDue, r.codAllowed]).toEqual([40_200, 40_200, 0, false]);
  });
  it("1% of Rs 1 is Rs 1", () => {
    const r = q([{ unitPrice: 1, qty: 1, rules: rules({ advanceType: "PERCENT", advanceValue: 1 }) }], { city: "Wazirabad" });
    expect([r.total, r.advanceDue, r.balanceDue]).toEqual([151, 1, 150]);
  });
  it("delivery charge in advance (store option) adds shipping to the advance of COD orders", () => {
    const pay = { ...PAY_ALL, shippingInAdvance: true };
    const r = q([{ unitPrice: 3_000, qty: 1, rules: READY }], { payments: pay });
    expect([r.total, r.advanceDue, r.balanceDue]).toEqual([3_200, 200, 3_000]);
    expect(r.allowedMethods).toEqual(["BANK_TRANSFER", "JAZZCASH_WALLET"]);
    // free shipping → nothing in advance → plain COD offered again
    const r2 = q([{ unitPrice: 3_000, qty: 1, rules: READY }], { payments: pay, city: "Wazirabad" });
    expect([r2.shipping, r2.advanceDue, r2.allowedMethods[0]]).toEqual([0, 0, "COD"]);
  });
});

describe("C6 mixed carts", () => {
  it("ready + made-to-order 30 % + fixed: totals, advance, balance, max lead time", () => {
    const lines = [
      { unitPrice: 2_500, qty: 2, rules: READY }, // 5,000, adv 0
      { unitPrice: 33_333, qty: 1, rules: MTO30 }, // 33,333, adv ceil(9,999.9) = 10,000, lead 14
      { unitPrice: 7_000, qty: 2, rules: rules({ madeToOrder: true, leadTimeDays: 30, advanceType: "FIXED", advanceValue: 1_500 }) }, // 14,000, adv 3,000, lead 30
    ];
    const r = q(lines, { city: "Karachi", coupon: { type: "FIXED", value: 1_000 } });
    // subtotal 52,333 − 1,000 = 51,333 ≥ 5,000 → free shipping; total 51,333
    expect([r.subtotal, r.discount, r.shipping, r.total]).toEqual([52_333, 1_000, 0, 51_333]);
    expect(r.lines.map((l) => l.advance)).toEqual([0, 10_000, 3_000]);
    expect([r.advanceDue, r.balanceDue]).toEqual([13_000, 38_333]);
    expect([r.leadTimeDays, r.madeToOrder, r.etaDays]).toEqual([30, true, "3-5"]);
    expect(r.advanceDue + r.balanceDue).toBe(r.total);
  });
  it("mixed cart with one COD-disabled made-to-order line → full prepay", () => {
    const r = q([
      { unitPrice: 2_000, qty: 1, rules: READY },
      { unitPrice: 40_000, qty: 1, rules: MTO_FULL_NO_COD },
    ]);
    expect([r.total, r.advanceDue, r.balanceDue, r.codBlockedLines, r.leadTimeDays]).toEqual([42_200, 42_200, 0, [1], 21]);
  });
  it("lead time ignores ready lines and missing values", () => {
    const r = q([
      { unitPrice: 100, qty: 1, rules: rules({ leadTimeDays: 99 }) }, // not made to order
      { unitPrice: 100, qty: 1, rules: rules({ madeToOrder: true, leadTimeDays: null }) },
    ]);
    expect([r.madeToOrder, r.leadTimeDays]).toEqual([true, null]);
  });
  it("invariants over many random carts: 0 ≤ advance ≤ total, advance + balance = total", () => {
    let seed = 7;
    const rnd = (n: number) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return seed % n;
    };
    const types = ["NONE", "PERCENT", "FIXED", "FULL"] as const;
    for (let i = 0; i < 500; i++) {
      const lines = Array.from({ length: 1 + rnd(5) }, () => ({
        unitPrice: rnd(60_000),
        qty: 1 + rnd(10),
        rules: rules({ codAllowed: rnd(5) > 0, madeToOrder: rnd(2) === 0, leadTimeDays: rnd(40), advanceType: types[rnd(4)], advanceValue: rnd(120) * 50 }),
      }));
      const coupon = rnd(3) === 0 ? { type: rnd(2) ? "PERCENT" : "FIXED", value: rnd(2) ? rnd(100) : rnd(80_000) } : null;
      const r = q(lines, { coupon, city: ["Lahore", "Karachi", "Wazirabad"][rnd(3)], payments: { ...PAY_ALL, shippingInAdvance: rnd(2) === 0 } });
      expect(r.total).toBe(r.subtotal - r.discount + r.shipping);
      expect(r.discount).toBeLessThanOrEqual(r.subtotal);
      expect(r.advanceDue).toBeGreaterThanOrEqual(0);
      expect(r.advanceDue).toBeLessThanOrEqual(r.total);
      expect(r.balanceDue).toBeGreaterThanOrEqual(0);
      expect(r.advanceDue + r.balanceDue).toBe(r.total);
      if (!r.codAllowed) expect(r.balanceDue).toBe(0);
      for (const l of r.lines) expect(l.advance).toBeLessThanOrEqual(l.lineTotal);
      for (const m of r.allowedMethods) {
        const s = paymentSplit(r, m)!;
        expect(s.payNow + s.onDelivery).toBe(r.total);
        expect(s.payNow).toBeGreaterThanOrEqual(r.advanceDue);
      }
    }
  });
});

describe("input validation (qty / price)", () => {
  it.each([0, -1, 1.5, 1_000, Number.NaN, Number.POSITIVE_INFINITY])("rejects qty %s", (qty) => {
    expect(() => q([{ unitPrice: 100, qty, rules: READY }])).toThrow(QuoteInputError);
  });
  it.each([-1, 0.5, 100_000_001])("rejects unit price %s", (unitPrice) => {
    expect(() => q([{ unitPrice, qty: 1, rules: READY }])).toThrow(QuoteInputError);
  });
  it("huge but valid carts stay exact integers", () => {
    const r = q(Array.from({ length: 50 }, () => ({ unitPrice: 100_000_000, qty: 999, rules: rules({ advanceType: "PERCENT", advanceValue: 33 }) })));
    expect(Number.isSafeInteger(r.total)).toBe(true);
    expect(r.subtotal).toBe(50 * 100_000_000 * 999);
    expect(r.advanceDue).toBe(50 * percentCeil(100_000_000 * 999, 33));
  });
  it("Rs 0 items and a 0 total", () => {
    const r = q([{ unitPrice: 0, qty: 1, rules: READY }], { city: "Wazirabad", zones: [{ ...ZONES[0], fee: 0 }] });
    expect([r.total, r.advanceDue, r.balanceDue]).toEqual([0, 0, 0]);
  });
});

describe("paymentSplit", () => {
  it("COD, advance + balance, and full prepay of a COD-able order", () => {
    const cod = q([{ unitPrice: 1_000, qty: 1, rules: READY }]);
    expect(paymentSplit(cod, "COD")).toEqual({ payNow: 0, onDelivery: 1_200, nowKind: null });
    expect(paymentSplit(cod, "BANK_TRANSFER")).toEqual({ payNow: 1_200, onDelivery: 0, nowKind: "FULL" });
    const adv = q([{ unitPrice: 25_000, qty: 1, rules: MTO30 }]);
    expect(paymentSplit(adv, "JAZZCASH_WALLET")).toEqual({ payNow: 7_500, onDelivery: 17_700, nowKind: "ADVANCE" });
    expect(paymentSplit(adv, "COD")).toBeNull(); // not allowed: an advance is due
    expect(paymentSplit(adv, "EASYPAISA_WALLET")).toBeNull(); // not enabled by the store
  });
});

describe("deliveryEstimate (made-to-order ETA = lead time + shipping ETA)", () => {
  it("adds the lead time to the zone range", () => {
    expect(deliveryEstimate(14, "2-3")).toEqual({ min: 16, max: 17 });
    expect(deliveryEstimate(null, "3–5")).toEqual({ min: 3, max: 5 });
    expect(deliveryEstimate(10, null)).toEqual({ min: 10, max: 10 });
    expect(deliveryEstimate(7, "4")).toEqual({ min: 11, max: 11 });
    expect(deliveryEstimate(null, null)).toBeNull();
    expect(deliveryEstimate(5, "soon")).toEqual({ min: 5, max: 5 });
  });
});
