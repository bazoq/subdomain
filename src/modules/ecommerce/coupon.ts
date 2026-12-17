/**
 * Coupon validity rules (pure; used by placeOrder / validateCoupon in actions.ts and by the unit tests).
 * The coupon row is always looked up by the tenant of the request host (actions.ts `findCoupon`), so another store's
 * code of the same name never applies.
 */
import { formatPKR } from "@/lib/utils";
import type { Lang } from "@/lib/i18n";
import { m } from "./messages";
import { couponDiscount } from "./pricing";

export type CouponRow = { id: string; code: string; type: string; value: number; minOrder: number; maxUses: number | null; usedCount: number; expiresAt: Date | null; isActive: boolean };

export type CouponCheck = { ok: true; coupon: CouponRow; discount: number } | { ok: false; message: string };

/** Is `c` usable on an order of `subtotal` (before discount)? Order of checks: missing/inactive, expired, used up, minimum, no effect. */
export function checkCoupon(c: CouponRow | null, subtotal: number, lang: Lang, now: Date = new Date()): CouponCheck {
  if (!c || !c.isActive) return { ok: false, message: m("couponInvalid", lang) };
  if (c.expiresAt && c.expiresAt.getTime() < now.getTime()) return { ok: false, message: m("couponExpired", lang) };
  if (c.maxUses != null && c.usedCount >= c.maxUses) return { ok: false, message: m("couponUsedUp", lang) };
  if (subtotal < c.minOrder) return { ok: false, message: m("couponMin", lang, { amount: formatPKR(c.minOrder, { lang }) }) };
  const discount = couponDiscount(c, subtotal);
  if (discount <= 0) return { ok: false, message: m("couponNoEffect", lang) };
  return { ok: true, coupon: c, discount };
}
