/**
 * Product page "Payment & delivery" preview: what the visitor pays now and on delivery for the selected variant and
 * quantity, from the same engine the checkout uses (quote.ts quoteOrder / lineAdvance), for the product alone
 * (no delivery charge, no coupon: the checkout adds those). Pure and client-safe.
 */
import { t, type Lang, type LocalizedString } from "@/lib/i18n";
import { PAYMENT_METHOD_META, isManualMethod, type PaymentMethodKey } from "@/server/payments/types";
import type { CheckoutPaymentConfig } from "@/server/payments/settings";
import { deliveryEstimate, quoteOrder, type CodBlockReason, type ProductPaymentRules } from "../quote";
import type { ShippingZoneDTO } from "../types";

/** Store payment options the preview needs (a serialisable slice of CheckoutPaymentConfig). */
export interface PaymentPreviewConfig {
  codEnabled: boolean;
  codMaxTotal: number | null;
  prepayMethods: PaymentMethodKey[];
  /** labels of the methods in `prepayMethods`, in order ("Bank transfer", "JazzCash" …) */
  methodLabels: LocalizedString[];
  /** delivery days over the store's zones ("1-4"), null when unknown */
  etaDays: string | null;
}

export type PaymentPreviewKind = "cod" | "split" | "full" | "none";

export interface PaymentPreview {
  kind: PaymentPreviewKind;
  total: number;
  /** to pay before the order is processed */
  now: number;
  /** cash on delivery */
  later: number;
  /** why paying everything on delivery is not offered ("advance": the product asks for one) */
  codReason: CodBlockReason | "advance" | null;
  /** made to order: days to prepare, else null */
  leadDays: number | null;
  /** days from the order until delivery, when known */
  delivery: { min: number; max: number } | null;
}

export function paymentPreview(rules: ProductPaymentRules, unitPrice: number, qty: number, cfg: PaymentPreviewConfig): PaymentPreview {
  const q = quoteOrder({
    lines: [{ unitPrice: Math.max(0, Math.round(unitPrice)), qty: Math.max(1, Math.floor(qty)), rules }],
    coupon: null,
    zones: [],
    city: "",
    commerce: { defaultShippingFee: 0 },
    payments: { codEnabled: cfg.codEnabled, codMaxTotal: cfg.codMaxTotal, shippingInAdvance: false, prepayMethods: cfg.prepayMethods },
  });
  const leadDays = rules.madeToOrder && rules.leadTimeDays && rules.leadTimeDays > 0 ? Math.floor(rules.leadTimeDays) : null;
  const kind: PaymentPreviewKind = q.blocked ? "none" : q.codAllowed && q.advanceDue === 0 ? "cod" : q.balanceDue > 0 ? "split" : "full";
  const codReason = q.codBlockedReason ?? (q.advanceDue > 0 ? "advance" : null);
  return {
    kind,
    total: q.total,
    now: kind === "cod" ? 0 : q.advanceDue,
    later: kind === "cod" ? q.total : q.balanceDue,
    codReason,
    leadDays,
    delivery: deliveryEstimate(leadDays, cfg.etaDays),
  };
}

/** "1-2" and "2-4" → "1-4": the delivery days over every zone (fastest to slowest), null when no zone has an ETA. */
export function zonesEta(zones: Pick<ShippingZoneDTO, "etaDays">[]): string | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (const z of zones) {
    const m = z.etaDays ? /^\s*(\d{1,3})\s*(?:[-–—]\s*(\d{1,3}))?\s*$/.exec(z.etaDays) : null;
    if (!m) continue;
    const a = Number(m[1]);
    const b = Number(m[2] ?? m[1]);
    lo = Math.min(lo, a, b);
    hi = Math.max(hi, a, b);
  }
  return Number.isFinite(lo) ? (lo === hi ? String(lo) : `${lo}-${hi}`) : null;
}

/** Date `days` after `from` (whole days), for "expected dispatch by …". */
export function addDays(from: Date, days: number): Date {
  const d = new Date(from.getTime());
  d.setDate(d.getDate() + Math.max(0, Math.floor(days)));
  return d;
}

/** "12 Jan" / "12 جنوری" (Urdu month names; the day stays a Western digit like the rest of the store). */
export function shortDate(d: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "ur" ? "ur-PK" : "en-GB", { day: "numeric", month: "short" }).format(d);
}

/** "Bank transfer, JazzCash or Payment link" from the method labels. */
export function methodList(labels: LocalizedString[], lang: Lang): string {
  const xs = labels.map((l) => t(l, lang)).filter(Boolean);
  if (xs.length < 2) return xs.join("");
  const or = lang === "ur" ? " یا " : " or ";
  return `${xs.slice(0, -1).join(lang === "ur" ? "، " : ", ")}${or}${xs.at(-1)}`;
}

/** The preview slice of the checkout payment config, with the method labels resolved (manual methods, then gateways). */
export function previewConfig(cfg: CheckoutPaymentConfig, zones: Pick<ShippingZoneDTO, "etaDays">[]): PaymentPreviewConfig {
  return {
    codEnabled: cfg.codEnabled,
    codMaxTotal: cfg.codMaxTotal,
    prepayMethods: cfg.prepayMethods,
    methodLabels: cfg.prepayMethods.map((k) => (isManualMethod(k) ? PAYMENT_METHOD_META[k].label : (cfg.online.find((o) => o.key === k)?.label ?? { en: k }))),
    etaDays: zonesEta(zones),
  };
}
