/**
 * Order quote / payment-rule engine. PURE (no DB, no server-only imports): the checkout form runs it for the live
 * estimate and `placeOrder` runs it again on database data (authoritative). Unit tests: tests/unit/ecommerce-quote.test.ts.
 *
 * All amounts are integer PKR. Definitions (one order):
 *
 *   lineTotal_i   = unitPrice_i × qty_i
 *   subtotal      = Σ lineTotal_i
 *   discount      = couponDiscount(coupon, subtotal)                    0 ≤ discount ≤ subtotal
 *   shipping      = computeShipping(zone/city, subtotal − discount)      free-shipping thresholds compare the amount
 *                                                                         AFTER the coupon (a coupon can drop an order
 *                                                                         back under the threshold)
 *   total         = subtotal − discount + shipping                       ≥ 0
 *
 *   lineAdvance_i (product rule, independent of madeToOrder):
 *     NONE    → 0
 *     PERCENT → ceil(lineTotal_i × p / 100), p clamped to 0..100      (rounded UP to whole rupees)
 *     FIXED   → min(value × qty_i, lineTotal_i)                        (never more than the line itself)
 *     FULL    → lineTotal_i
 *
 *   COD is allowed ⇔ the store has COD on ∧ every line has codAllowed ∧ (no COD limit ∨ total ≤ limit).
 *
 *   If COD is allowed:
 *     requiredAdvance = Σ lineAdvance_i + (store asks the delivery charge in advance ? shipping : 0)
 *     advanceDue      = min(requiredAdvance, total)
 *   else (the whole order is prepaid):
 *     advanceDue      = total
 *   balanceDue        = total − advanceDue   (≥ 0 by construction; paid in cash on delivery)
 *
 *   Coupon + shipping vs the advance: the advance comes from the line totals only (plus the delivery charge when the
 *   store asks for it in advance); the coupon discount and the shipping fee are settled in the balance, so the balance
 *   = (subtotal − Σ lineAdvance) + shipping − discount. When the discount is larger than that, the advance is capped at
 *   the total and the balance is 0 (e.g. a FULL-advance item with a coupon: pay the discounted total, nothing on
 *   delivery). Nothing is ever negative.
 *
 *   Methods: when advanceDue = 0 and COD is allowed, the customer may pick COD (pay everything on delivery) or any
 *   prepay method (pay everything now). When advanceDue > 0, only prepay methods are offered: they pay advanceDue now
 *   and balanceDue (if any) in cash on delivery. No method available → the order cannot be placed (`blocked`).
 *
 *   Made-to-order lines: orderable at stock 0 and their stock is never decremented (or restored) — see priceLines in
 *   actions.ts. Lead time = max leadTimeDays over the made-to-order lines (null when none is set).
 */
import type { TenantSettings } from "@/lib/tenant-settings";
import type { PaymentMethodKey } from "@/server/payments/types";
import { computeShipping, couponDiscount, type CouponLike } from "./pricing";
import type { ShippingZoneDTO } from "./types";

export type AdvanceTypeValue = "NONE" | "PERCENT" | "FIXED" | "FULL";
export const ADVANCE_TYPES: readonly AdvanceTypeValue[] = ["NONE", "PERCENT", "FIXED", "FULL"];

/** Per-product payment / fulfilment rules (Product columns of the same names). */
export interface ProductPaymentRules {
  codAllowed: boolean;
  madeToOrder: boolean;
  leadTimeDays: number | null;
  advanceType: AdvanceTypeValue;
  advanceValue: number;
}

export const DEFAULT_PAYMENT_RULES: ProductPaymentRules = { codAllowed: true, madeToOrder: false, leadTimeDays: null, advanceType: "NONE", advanceValue: 0 };

export interface QuoteLine {
  unitPrice: number;
  qty: number;
  rules: ProductPaymentRules;
}

/** Store payment options that change the quote (see checkoutPaymentConfig in src/server/payments/settings.ts). */
export interface PaymentRulesConfig {
  codEnabled: boolean;
  /** COD only for totals up to this amount; null = no limit */
  codMaxTotal: number | null;
  /** COD orders pay the delivery charge up front */
  shippingInAdvance: boolean;
  /** enabled non-COD methods, display order */
  prepayMethods: readonly PaymentMethodKey[];
}

export interface QuoteInput {
  lines: readonly QuoteLine[];
  /** an already validated coupon (active, not expired, min order met) or null */
  coupon?: CouponLike | null;
  zones: ShippingZoneDTO[];
  city: string;
  commerce: Pick<TenantSettings["commerce"], "freeShippingAbove" | "defaultShippingFee">;
  payments: PaymentRulesConfig;
}

/** Why COD is not offered (first matching reason wins, in this order). */
export type CodBlockReason = "disabled" | "product" | "max_total";

export interface LineQuote {
  lineTotal: number;
  /** this line's advance before the order-total cap */
  advance: number;
  madeToOrder: boolean;
  codAllowed: boolean;
}

export interface OrderQuote {
  lines: LineQuote[];
  subtotal: number;
  discount: number;
  shipping: number;
  shippingFree: boolean;
  zone: ShippingZoneDTO | null;
  etaDays: string | null;
  total: number;
  /** Σ line advances (+ delivery charge when asked in advance); before the cap */
  requiredAdvance: number;
  /** minimum to pay before the order is processed */
  advanceDue: number;
  /** collected in cash on delivery */
  balanceDue: number;
  codAllowed: boolean;
  codBlockedReason: CodBlockReason | null;
  /** indexes of the lines whose product does not allow COD */
  codBlockedLines: number[];
  allowedMethods: PaymentMethodKey[];
  /** true when no payment method can take this order */
  blocked: boolean;
  /** max lead time over the made-to-order lines; null when none */
  leadTimeDays: number | null;
  madeToOrder: boolean;
}

/** Limits that keep every product below Number.MAX_SAFE_INTEGER (unit ≤ 10 crore × qty ≤ 999 × 50 lines). */
export const MAX_UNIT_PRICE = 100_000_000;
export const MAX_LINE_QTY = 999;

export class QuoteInputError extends RangeError {}

function assertInt(n: number, min: number, max: number, what: string) {
  if (!Number.isInteger(n) || n < min || n > max) throw new QuoteInputError(`${what} must be a whole number between ${min} and ${max} (got ${n})`);
}

/** ceil(a × p / 100) in integer arithmetic (a ≥ 0, 0 ≤ p ≤ 100): no floating-point rounding surprises. */
export function percentCeil(amount: number, percent: number): number {
  const x = amount * percent;
  const r = x % 100;
  return (x - r) / 100 + (r > 0 ? 1 : 0);
}

/** Advance for one line (before the order-total cap). Owner-entered rule values are clamped, never trusted blindly. */
export function lineAdvance(rules: Pick<ProductPaymentRules, "advanceType" | "advanceValue">, unitPrice: number, qty: number): number {
  const lineTotal = unitPrice * qty;
  const v = Number.isFinite(rules.advanceValue) ? Math.max(0, Math.floor(rules.advanceValue)) : 0;
  switch (rules.advanceType) {
    case "PERCENT":
      return percentCeil(lineTotal, Math.min(100, v));
    case "FIXED":
      return Math.min(lineTotal, v * qty);
    case "FULL":
      return lineTotal;
    default:
      return 0;
  }
}

export function quoteOrder(input: QuoteInput): OrderQuote {
  const lines: LineQuote[] = input.lines.map((l, i) => {
    assertInt(l.unitPrice, 0, MAX_UNIT_PRICE, `line ${i + 1} price`);
    assertInt(l.qty, 1, MAX_LINE_QTY, `line ${i + 1} quantity`);
    return { lineTotal: l.unitPrice * l.qty, advance: lineAdvance(l.rules, l.unitPrice, l.qty), madeToOrder: !!l.rules.madeToOrder, codAllowed: l.rules.codAllowed !== false };
  });
  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);
  const discount = input.coupon ? couponDiscount(input.coupon, subtotal) : 0;
  const ship = computeShipping({ zones: input.zones, city: input.city, subtotal: subtotal - discount, commerce: input.commerce });
  const shipping = ship.fee;
  const total = subtotal - discount + shipping;

  const pay = input.payments;
  const codBlockedLines = lines.flatMap((l, i) => (l.codAllowed ? [] : [i]));
  const codBlockedReason: CodBlockReason | null = !pay.codEnabled
    ? "disabled"
    : codBlockedLines.length
      ? "product"
      : pay.codMaxTotal != null && pay.codMaxTotal > 0 && total > pay.codMaxTotal
        ? "max_total"
        : null;
  const codAllowed = codBlockedReason === null;

  const lineAdvances = lines.reduce((n, l) => n + l.advance, 0);
  const requiredAdvance = codAllowed ? lineAdvances + (pay.shippingInAdvance ? shipping : 0) : total;
  const advanceDue = Math.min(requiredAdvance, total);
  const balanceDue = total - advanceDue;

  const prepay = Array.from(new Set(pay.prepayMethods.filter((k) => k !== "COD")));
  const allowedMethods: PaymentMethodKey[] = codAllowed && advanceDue === 0 ? ["COD", ...prepay] : prepay;

  const leadTimes = input.lines.filter((l) => l.rules.madeToOrder && l.rules.leadTimeDays != null && l.rules.leadTimeDays > 0).map((l) => Math.floor(l.rules.leadTimeDays as number));

  return {
    lines,
    subtotal,
    discount,
    shipping,
    shippingFree: ship.free,
    zone: ship.zone,
    etaDays: ship.etaDays,
    total,
    requiredAdvance,
    advanceDue,
    balanceDue,
    codAllowed,
    codBlockedReason,
    codBlockedLines,
    allowedMethods,
    blocked: allowedMethods.length === 0,
    leadTimeDays: leadTimes.length ? Math.max(...leadTimes) : null,
    madeToOrder: lines.some((l) => l.madeToOrder),
  };
}

export interface PaymentSplit {
  /** paid before processing with the chosen method */
  payNow: number;
  /** cash on delivery */
  onDelivery: number;
  /** Payment.kind of the up-front payment (null when nothing is paid up front) */
  nowKind: "ADVANCE" | "FULL" | null;
}

/**
 * How the order total splits for the chosen method; null when the method is not allowed for this quote.
 *  - COD (only offered with no advance): nothing now, everything on delivery
 *  - a prepay method with advanceDue > 0: the advance now, the balance on delivery
 *  - a prepay method with advanceDue = 0 (customer chose to prepay a COD-able order): everything now
 */
export function paymentSplit(quote: Pick<OrderQuote, "allowedMethods" | "advanceDue" | "balanceDue" | "total">, method: string): PaymentSplit | null {
  if (!quote.allowedMethods.includes(method as PaymentMethodKey)) return null;
  if (method === "COD") return { payNow: 0, onDelivery: quote.total, nowKind: null };
  const payNow = quote.advanceDue > 0 ? quote.advanceDue : quote.total;
  const onDelivery = quote.total - payNow;
  return { payNow, onDelivery, nowKind: payNow <= 0 ? null : onDelivery === 0 ? "FULL" : "ADVANCE" };
}

/** "2-3" (shipping zone ETA) + lead time → `{ min, max }` days until delivery; null when nothing is known. */
export function deliveryEstimate(leadTimeDays: number | null, etaDays: string | null): { min: number; max: number } | null {
  const lead = leadTimeDays && leadTimeDays > 0 ? Math.floor(leadTimeDays) : 0;
  const m = etaDays ? /^\s*(\d{1,3})\s*(?:[-–—]\s*(\d{1,3}))?\s*$/.exec(etaDays) : null;
  if (!m && !lead) return null;
  const lo = m ? Number(m[1]) : 0;
  const hi = m ? Number(m[2] ?? m[1]) : 0;
  return { min: lead + Math.min(lo, hi), max: lead + Math.max(lo, hi) };
}
