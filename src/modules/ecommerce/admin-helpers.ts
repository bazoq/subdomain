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
  /** order status: a cancelled / returned order owes nothing (C2 ledger: amountPaid = what the store kept) */
  status?: string;
}

export interface OrderMoney {
  total: number;
  paid: number;
  /** up-front amount required at checkout (Order.advanceDue) */
  advanceDue: number;
  /** part of the advance not received yet */
  advanceOutstanding: number;
  /** everything still to be received (total − paid); 0 on a closed order */
  balance: number;
  /** cancelled / returned: nothing is due any more */
  closed: boolean;
}

export function orderMoney(o: OrderMoneyInput): OrderMoney {
  const total = Math.max(0, Math.floor(o.total));
  const paid = Math.max(0, Math.floor(o.amountPaid));
  const advanceDue = Math.max(0, Math.floor(o.advanceDue));
  const closed = isClosedStatus(o.status);
  return { total, paid, advanceDue, advanceOutstanding: closed ? 0 : Math.max(0, advanceDue - paid), balance: closed ? 0 : Math.max(0, total - paid), closed };
}

/** Cancelled / returned (stock released, nothing more is due). */
export function isClosedStatus(status: string | null | undefined): boolean {
  return !!status && (STOCK_RELEASING_STATUSES as readonly string[]).includes(status);
}

/* ───────────────────────── payment status labels ───────────────────────── */

const PAYMENT_STATUS_TEXT: Record<string, Record<Lang, string>> = {
  UNPAID: { en: "Unpaid", ur: "ادائیگی نہیں ہوئی" },
  PENDING_VERIFICATION: { en: "To verify", ur: "تصدیق باقی" },
  PARTIALLY_PAID: { en: "Part paid", ur: "جزوی ادائیگی" },
  PAID: { en: "Paid", ur: "ادا شدہ" },
  REFUNDED: { en: "Refunded", ur: "رقم واپس" },
  PART_REFUNDED: { en: "Part refunded", ur: "جزوی رقم واپس" },
  FAILED: { en: "Failed", ur: "ناکام" },
};

/**
 * Admin label of Order.paymentStatus. The ledger has no PARTIALLY_REFUNDED value: a closed order with a refund is
 * REFUNDED and amountPaid is what the store kept, so REFUNDED with amountPaid > 0 reads "Part refunded".
 */
export function paymentStatusText(status: string, amountPaid = 0, lang: Lang = "en"): string {
  const key = status === "REFUNDED" && amountPaid > 0 ? "PART_REFUNDED" : status;
  return PAYMENT_STATUS_TEXT[key]?.[lang] ?? prettyStatus(status);
}

/** Money sent back to the customer: REFUND rows that went out (REFUNDED, or PAID from older rows). */
export function refundedTotal(rows: readonly { kind: string; status: string; amount: number }[]): number {
  return rows.filter((r) => r.kind === "REFUND" && (r.status === "REFUNDED" || r.status === "PAID")).reduce((n, r) => n + Math.max(0, Math.floor(r.amount)), 0);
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

/**
 * Statuses that need the up-front payment first: production starts (PROCESSING) or the parcel leaves (SHIPPED). The
 * up-front payment is Order.advanceDue: the made-to-order / product advance, or the whole order when it is prepaid.
 */
export const ADVANCE_GATED_STATUSES: readonly OrderStatusValue[] = ["PROCESSING", "SHIPPED"];

/** Advance still missing when moving the order to `next` (0 = nothing blocks the move). Server guard and UI share it. */
export function advanceBlocks(o: OrderMoneyInput & { status: OrderStatusValue }, next: OrderStatusValue): number {
  if (o.status === next || !ADVANCE_GATED_STATUSES.includes(next)) return 0;
  return orderMoney(o).advanceOutstanding;
}

/** The server refusal when the advance is missing and the admin did not confirm "continue anyway" (EN + UR). */
export function advanceGuardMessage(outstanding: number): string {
  const en = `The advance of ${formatPKR(outstanding)} has not been received yet. Verify or record the payment first, or confirm that you want to continue anyway.`;
  const ur = `ایڈوانس ${formatPKR(outstanding, { lang: "ur" })} ابھی موصول نہیں ہوا۔ پہلے ادائیگی کی تصدیق یا اندراج کریں، یا تصدیق کریں کہ آپ پھر بھی آگے بڑھنا چاہتے ہیں۔`;
  return `${en}\n${ur}`;
}

export interface StatusCheck {
  allowed: boolean;
  /** the move needs the advance and the admin confirmed anyway: send `allowWithoutAdvance` with it */
  advanceOverride: boolean;
  /** confirmation to show before applying (null = apply directly) */
  confirm: { title: string; message: string; confirmLabel: string; danger: boolean } | null;
  /** cash still to collect when marking DELIVERED (offer "record cash received") */
  collectOnDelivery: number;
}

/** What the admin must confirm / may record when moving an order from its status to `next`. */
export function statusChangeCheck(o: StatusCheckInput, next: OrderStatusValue): StatusCheck {
  const allowed = o.status === next || ORDER_TRANSITIONS[o.status].includes(next);
  const money = orderMoney(o);
  const none: StatusCheck = { allowed, advanceOverride: false, confirm: null, collectOnDelivery: 0 };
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
  if (advanceBlocks(o, next) > 0) {
    return {
      ...none,
      advanceOverride: true,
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

/* ───────────────────────── categories ───────────────────────── */

/**
 * Confirmation before pausing a category (owner rule 12-18: a paused category hides its products everywhere: shop,
 * search, product pages, sitemap, feeds and checkout). `products` counts the products of the category and of all its
 * sub-categories. EN + UR.
 */
export function pauseCategoryConfirm(name: string, products: number, subCategories: number, lang: Lang = "en"): { title: string; message: string; confirmLabel: string; cancelLabel: string } {
  if (lang === "ur") {
    const subs = subCategories ? `، اس کی ${subCategories} ${subCategories === 1 ? "ذیلی کیٹیگری" : "ذیلی کیٹیگریز"}` : "";
    const what = products > 0 ? `یہ کیٹیگری${subs} اور اس کی ${products} ${products === 1 ? "پروڈکٹ" : "پروڈکٹس"} (ذیلی کیٹیگریز سمیت) اسٹور سے چھپ جائیں گی` : `یہ کیٹیگری${subs.replace("،", " اور")} اسٹور سے ${subs ? "چھپ جائیں گی" : "چھپ جائے گی"}`;
    const empty = products > 0 ? "" : " اس میں ابھی کوئی پروڈکٹ نہیں۔";
    return {
      title: `"${name}" کو روکیں؟`,
      message: `روکے جانے کے دوران ${what}: شاپ، سرچ، پروڈکٹ صفحات، سائٹ میپ، فیڈز اور چیک آؤٹ۔${empty} بغیر کیٹیگری والی پروڈکٹس نظر آتی رہیں گی۔ آپ کسی بھی وقت دوبارہ چالو کر سکتے ہیں۔`,
      confirmLabel: "کیٹیگری روکیں",
      cancelLabel: "منسوخ",
    };
  }
  const subs = subCategories ? `, its ${subCategories} sub-categor${subCategories === 1 ? "y" : "ies"}` : "";
  const what =
    products > 0
      ? `this category${subs} and its ${products} product${products === 1 ? "" : "s"} (including those in sub-categories) are hidden from the store`
      : `this category${subs ? subs.replace(", ", " and ") + " are" : " is"} hidden from the store`;
  const empty = products > 0 ? "" : " It has no products yet.";
  return {
    title: `Pause "${name}"?`,
    message: `While paused, ${what}: shop, search, product pages, sitemap, feeds and checkout.${empty} Uncategorised products stay visible. You can resume at any time.`,
    confirmLabel: "Pause category",
    cancelLabel: "Cancel",
  };
}
