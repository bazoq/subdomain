/**
 * Pure helpers for the ecommerce admin (workstream C4). No DB and no server-only imports: the admin client components,
 * the server actions in admin-actions.ts and the unit tests (tests/unit/admin-ecom.test.ts) share them.
 */
import type { Lang } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { formatPKR } from "@/lib/utils";
import { lineAdvance, type AdvanceTypeValue } from "./quote";
import { productInputSchema } from "./schemas";
import { ORDER_TRANSITIONS, STOCK_RELEASING_STATUSES, type OrderStatusValue, type TimelineEntry } from "./types";
import { STATUS_LABEL, sui } from "./ui/strings";

/* ───────────────────────── product form ───────────────────────── */

export interface AdvanceRulesInput {
  codAllowed: boolean;
  advanceType: AdvanceTypeValue;
  advanceValue: number;
}

export interface AdvancePreview {
  /** paid before dispatch */
  now: number;
  /** cash on delivery */
  onDelivery: number;
  /** one-line explanation for the product form */
  text: string;
}

/**
 * What a customer pays for ONE unit of this product at `price` (shipping excluded: it depends on the city), with the
 * same rules as the checkout quote (quote.ts): an advance rule applies whenever advanceType ≠ NONE; a product without
 * COD (or a store without COD) is prepaid in full.
 */
export function advancePreview(rules: AdvanceRulesInput, price: number, storeCodEnabled = true): AdvancePreview {
  const unit = Number.isFinite(price) ? Math.max(0, Math.floor(price)) : 0;
  const pkr = (n: number) => formatPKR(n);
  if (unit <= 0) return { now: 0, onDelivery: 0, text: "Enter the selling price to see what the customer pays now and on delivery." };
  if (!storeCodEnabled) return { now: unit, onDelivery: 0, text: `Customer pays ${pkr(unit)} before dispatch (cash on delivery is off for the whole store).` };
  if (!rules.codAllowed) return { now: unit, onDelivery: 0, text: `Customer pays the full ${pkr(unit)} before dispatch (cash on delivery is off for this product).` };
  const now = lineAdvance({ advanceType: rules.advanceType, advanceValue: rules.advanceValue }, unit, 1);
  const onDelivery = unit - now;
  if (now <= 0) return { now: 0, onDelivery: unit, text: `Customer pays ${pkr(unit)} on delivery (cash on delivery), no advance.` };
  if (onDelivery <= 0) return { now, onDelivery: 0, text: `Customer pays the full ${pkr(now)} now, nothing on delivery.` };
  return { now, onDelivery, text: `Customer pays ${pkr(now)} now, ${pkr(onDelivery)} on delivery.` };
}

/**
 * Field errors of a product form value, with the server's own schema (productInputSchema): the form shows exactly the
 * errors the server would return, keyed the same way (`name.en`, `variants.0.name`, `advanceValue` …).
 */
export function productFormErrors(input: unknown): Record<string, string> {
  const r = productInputSchema.safeParse(input);
  if (r.success) return {};
  const out: Record<string, string> = {};
  for (const issue of r.error.issues) {
    const key = issue.path.join(".");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** Spec rows offered by the "Specifications" builder for a knife / sword store (keys are stored as typed). */
export const BLADE_SPEC_PRESETS: { key: string; placeholder: string }[] = [
  { key: "Blade length", placeholder: "e.g. 70 cm" },
  { key: "Overall length", placeholder: "e.g. 102 cm" },
  { key: "Blade steel", placeholder: "e.g. 1095 high-carbon / Damascus" },
  { key: "Hardness (HRC)", placeholder: "e.g. 58–60" },
  { key: "Handle material", placeholder: "e.g. Walnut wood, brass guard" },
  { key: "Weight", placeholder: "e.g. 1.1 kg" },
  { key: "Sheath included", placeholder: "e.g. Yes, leather" },
  { key: "Origin", placeholder: "e.g. Wazirabad, Pakistan" },
];

/** SEO length guidance (characters) shown by the counters. */
export const SEO_LIMITS = { title: { ideal: 60, max: 120 }, description: { ideal: 160, max: 300 } } as const;

/** "-copy", "-copy-2" … : first slug that is not taken. */
export function copySlug(slug: string, taken: ReadonlySet<string>): string {
  const base = `${slug.replace(/-copy(?:-\d+)?$/, "")}-copy`.slice(0, 74);
  if (!taken.has(base)) return base;
  for (let i = 2; i < 1000; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
  return `${base}-${Date.now().toString(36)}`;
}

/* ───────────────────────── orders: money ───────────────────────── */

export interface OrderMoneyInput {
  total: number;
  amountPaid: number;
  advanceDue: number;
}

export interface OrderMoney {
  total: number;
  paid: number;
  /** up-front amount required at checkout (Order.advanceDue) */
  advanceDue: number;
  /** part of the advance not received yet */
  advanceOutstanding: number;
  /** everything still to be received (total − paid) */
  balance: number;
}

export function orderMoney(o: OrderMoneyInput): OrderMoney {
  const total = Math.max(0, Math.floor(o.total));
  const paid = Math.max(0, Math.floor(o.amountPaid));
  const advanceDue = Math.max(0, Math.floor(o.advanceDue));
  return { total, paid, advanceDue, advanceOutstanding: Math.max(0, advanceDue - paid), balance: Math.max(0, total - paid) };
}

/** Payment.kind for money recorded by staff: the first payment covering everything is FULL, a first partial one ADVANCE. */
export function recordedKind(total: number, paidBefore: number, amount: number): "ADVANCE" | "FULL" | "BALANCE" {
  if (paidBefore <= 0) return amount >= total ? "FULL" : "ADVANCE";
  return "BALANCE";
}

/* ───────────────────────── orders: status ───────────────────────── */

export const prettyStatus = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

export interface StatusCheckInput extends OrderMoneyInput {
  status: OrderStatusValue;
  /** label for messages ("ORD-12") */
  label: string;
  /** made-to-order lines in the order */
  madeToOrder?: boolean;
}

export interface StatusCheck {
  allowed: boolean;
  /** confirmation to show before applying (null = apply directly) */
  confirm: { title: string; message: string; confirmLabel: string; danger: boolean } | null;
  /** cash still to collect when marking DELIVERED (offer "record cash received") */
  collectOnDelivery: number;
}

/** What the admin must confirm / may record when moving an order from its status to `next`. */
export function statusChangeCheck(o: StatusCheckInput, next: OrderStatusValue): StatusCheck {
  const allowed = o.status === next || ORDER_TRANSITIONS[o.status].includes(next);
  const money = orderMoney(o);
  const none: StatusCheck = { allowed, confirm: null, collectOnDelivery: 0 };
  if (!allowed || next === o.status) return none;
  if (STOCK_RELEASING_STATUSES.includes(next)) {
    const verb = next === "CANCELLED" ? "Cancel" : "Mark as returned";
    const refund = money.paid > 0 ? ` ${formatPKR(money.paid)} has been received for this order: record the refund in the Payments panel after you send it back.` : "";
    return {
      ...none,
      confirm: {
        title: `${verb} order ${o.label}?`,
        message: `Stock of ready-made items goes back to the shelf (made-to-order items are not counted), a coupon use is released and payments still awaited are cancelled. The order cannot be re-opened.${refund}`,
        confirmLabel: next === "CANCELLED" ? "Cancel order" : "Mark as returned",
        danger: true,
      },
    };
  }
  if ((next === "PROCESSING" || next === "SHIPPED") && money.advanceOutstanding > 0) {
    return {
      ...none,
      confirm: {
        title: "Advance not received yet",
        message: `This order needs ${formatPKR(money.advanceDue)} before ${next === "PROCESSING" ? (o.madeToOrder ? "production starts" : "processing") : "dispatch"}; ${formatPKR(money.paid)} is recorded as received. Verify or record the payment first, or continue only if you are sure the money has arrived.`,
        confirmLabel: `Mark as ${prettyStatus(next).toLowerCase()} anyway`,
        danger: false,
      },
    };
  }
  if (next === "DELIVERED") return { ...none, collectOnDelivery: money.balance };
  return none;
}

/** Day the made-to-order items should be ready: first confirmation (else the order date) + lead time. */
export function expectedReadyDate(timeline: readonly TimelineEntry[], createdAt: Date | string, leadTimeDays: number | null | undefined): Date | null {
  if (!leadTimeDays || leadTimeDays <= 0) return null;
  const confirmed = timeline.find((e) => e.status === "CONFIRMED" || e.status === "PROCESSING");
  const base = new Date(confirmed?.at || createdAt);
  if (Number.isNaN(base.getTime())) return null;
  return new Date(base.getTime() + Math.floor(leadTimeDays) * 86_400_000);
}

/* ───────────────────────── customer messages ───────────────────────── */

export interface CustomerMessageInput extends OrderMoneyInput {
  lang: Lang;
  storeName: string;
  customerName: string;
  label: string;
  status: OrderStatusValue;
  note?: string | null;
  trackUrl: string;
}

function statusText(status: OrderStatusValue, lang: Lang): string {
  const key = STATUS_LABEL[status];
  return key ? t(sui[key], lang) : prettyStatus(status);
}

/** Body of the WhatsApp message / e-mail to the customer about their order (status, amounts, tracking link). */
export function customerOrderMessage(m: CustomerMessageInput): string {
  const money = orderMoney(m);
  const amt = (n: number) => formatPKR(n, { lang: m.lang });
  const status = statusText(m.status, m.lang);
  const open = m.status !== "CANCELLED" && m.status !== "RETURNED";
  const note = m.note?.trim();
  if (m.lang === "ur") {
    return [
      `السلام علیکم ${m.customerName}، ${m.storeName} کی طرف سے۔`,
      `آپ کا آرڈر ${m.label} اب: ${status}۔`,
      note ? note : "",
      `کل رقم ${amt(money.total)} · ادا شدہ ${amt(money.paid)} · باقی ${amt(money.balance)}`,
      open && money.advanceOutstanding > 0 ? `آرڈر کنفرم کرنے کے لیے ${amt(money.advanceOutstanding)} ایڈوانس ادا کریں۔` : "",
      open && m.status !== "DELIVERED" && money.balance > 0 && money.advanceOutstanding === 0 ? `ڈیلیوری پر ${amt(money.balance)} نقد ادا کریں۔` : "",
      `آرڈر دیکھیں: ${m.trackUrl}`,
    ]
      .filter(Boolean)
      .join("\n");
  }
  return [
    `Assalam o Alaikum ${m.customerName}, this is ${m.storeName}.`,
    `Your order ${m.label} is now: ${status}.`,
    note ? note : "",
    `Total ${amt(money.total)} · Paid ${amt(money.paid)} · Balance due ${amt(money.balance)}`,
    open && money.advanceOutstanding > 0 ? `Please pay the advance of ${amt(money.advanceOutstanding)} to confirm your order.` : "",
    open && m.status !== "DELIVERED" && money.balance > 0 && money.advanceOutstanding === 0 ? `Please keep ${amt(money.balance)} in cash ready for the rider.` : "",
    `Track your order: ${m.trackUrl}`,
  ]
    .filter(Boolean)
    .join("\n");
}

/** E-mail subject + text for a status change (sent only when the customer gave an e-mail and Resend is configured). */
export function statusEmail(m: CustomerMessageInput): { subject: string; text: string } {
  const status = statusText(m.status, m.lang);
  const subject = m.lang === "ur" ? `${m.storeName}: آرڈر ${m.label} — ${status}` : `${m.storeName}: order ${m.label} is ${status.toLowerCase()}`;
  const sign = m.lang === "ur" ? `\n\nشکریہ،\n${m.storeName}` : `\n\nThank you,\n${m.storeName}`;
  return { subject, text: customerOrderMessage(m) + sign };
}
