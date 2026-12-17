/**
 * Payment contract shared by checkout, order pages, admin and the gateway adapters (workstream C2).
 *
 * Client-safe: types + constants only (no "server-only", no DB). The storefront checkout and the admin payments page
 * import the method metadata from here.
 *
 * Method keys (stored in Order.paymentMethod and Payment.method):
 *  - "COD"                      cash on delivery (the whole order, or the balance after an advance)
 *  - manual prepay methods       the customer transfers the money, then submits the transaction reference (+ screenshot);
 *                                staff verify it in admin → Payment PENDING_VERIFICATION → PAID
 *  - "ONLINE:<provider>"         online gateways (C2), e.g. "ONLINE:safepay"; Payment.provider = "<provider>"
 */
import type { Lang, LocalizedString } from "@/lib/i18n";

// PAYMENT_LINK (C2): a hosted payment link from any gateway the platform has no adapter for (Bank Alfalah, HBL, PayFast …);
// the customer pays there and submits the reference, exactly like a transfer.
export const MANUAL_METHODS = ["BANK_TRANSFER", "JAZZCASH_WALLET", "EASYPAISA_WALLET", "RAAST", "NAYAPAY", "SADAPAY", "PAYMENT_LINK"] as const;
export type ManualMethodKey = (typeof MANUAL_METHODS)[number];
export type OnlineMethodKey = `ONLINE:${string}`;
export type PaymentMethodKey = "COD" | ManualMethodKey | OnlineMethodKey;

/** Payment row kinds / states and order payment statuses (mirror the Prisma enums; kept as plain unions for client code). */
export const PAYMENT_KINDS = ["ADVANCE", "FULL", "BALANCE", "REFUND"] as const;
export type PaymentKindValue = (typeof PAYMENT_KINDS)[number];
export const PAYMENT_STATES = ["PENDING", "PENDING_VERIFICATION", "PAID", "FAILED", "CANCELLED", "REFUNDED"] as const;
export type PaymentStateValue = (typeof PAYMENT_STATES)[number];
export const ORDER_PAYMENT_STATUSES = ["UNPAID", "PENDING_VERIFICATION", "PARTIALLY_PAID", "PAID", "REFUNDED", "FAILED"] as const;
export type OrderPaymentStatusValue = (typeof ORDER_PAYMENT_STATUSES)[number];

export function isManualMethod(key: string): key is ManualMethodKey {
  return (MANUAL_METHODS as readonly string[]).includes(key);
}
export function isOnlineMethod(key: string): key is OnlineMethodKey {
  return /^ONLINE:[a-z0-9_-]{2,32}$/.test(key);
}
export function isPaymentMethodKey(key: string): key is PaymentMethodKey {
  return key === "COD" || isManualMethod(key) || isOnlineMethod(key);
}
export function onlineMethodKey(provider: string): OnlineMethodKey {
  return `ONLINE:${provider}`;
}
/** "ONLINE:safepay" → "safepay"; null for COD / manual methods. */
export function providerOf(key: string): string | null {
  return isOnlineMethod(key) ? key.slice("ONLINE:".length) : null;
}

/** Icon names (lucide) used by the checkout radio cards and the admin page. */
export type PaymentIcon = "banknote" | "landmark" | "smartphone" | "zap" | "wallet" | "credit-card";

export interface PaymentMethodMeta {
  label: LocalizedString;
  /** one-line explanation under the label in checkout */
  description: LocalizedString;
  icon: PaymentIcon;
}

export const PAYMENT_METHOD_META: Record<"COD" | ManualMethodKey, PaymentMethodMeta> = {
  COD: {
    label: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" },
    description: { en: "Pay the rider in cash when your order arrives.", ur: "آرڈر پہنچنے پر رائیڈر کو نقد ادائیگی کریں۔" },
    icon: "banknote",
  },
  BANK_TRANSFER: {
    label: { en: "Bank transfer", ur: "بینک ٹرانسفر" },
    description: { en: "Transfer to our bank account (IBFT or Raast), then send us the transaction ID.", ur: "ہمارے بینک اکاؤنٹ میں رقم منتقل کریں (IBFT یا راست)، پھر ٹرانزیکشن آئی ڈی بھیجیں۔" },
    icon: "landmark",
  },
  JAZZCASH_WALLET: {
    label: { en: "JazzCash", ur: "جاز کیش" },
    description: { en: "Send money to our JazzCash account, then send us the transaction ID (TID).", ur: "ہمارے جاز کیش اکاؤنٹ میں رقم بھیجیں، پھر ٹرانزیکشن آئی ڈی (TID) بھیجیں۔" },
    icon: "smartphone",
  },
  EASYPAISA_WALLET: {
    label: { en: "Easypaisa", ur: "ایزی پیسہ" },
    description: { en: "Send money to our Easypaisa account, then send us the transaction ID.", ur: "ہمارے ایزی پیسہ اکاؤنٹ میں رقم بھیجیں، پھر ٹرانزیکشن آئی ڈی بھیجیں۔" },
    icon: "smartphone",
  },
  RAAST: {
    label: { en: "Raast", ur: "راست" },
    description: { en: "Pay instantly from any bank app to our Raast ID, then send us the transaction ID.", ur: "کسی بھی بینک ایپ سے ہماری راست آئی ڈی پر فوری ادائیگی کریں، پھر ٹرانزیکشن آئی ڈی بھیجیں۔" },
    icon: "zap",
  },
  NAYAPAY: {
    label: { en: "NayaPay", ur: "نیا پے" },
    description: { en: "Send money to our NayaPay account, then send us the transaction ID.", ur: "ہمارے نیا پے اکاؤنٹ میں رقم بھیجیں، پھر ٹرانزیکشن آئی ڈی بھیجیں۔" },
    icon: "wallet",
  },
  SADAPAY: {
    label: { en: "SadaPay", ur: "صدا پے" },
    description: { en: "Send money to our SadaPay account, then send us the transaction ID.", ur: "ہمارے صدا پے اکاؤنٹ میں رقم بھیجیں، پھر ٹرانزیکشن آئی ڈی بھیجیں۔" },
    icon: "wallet",
  },
  PAYMENT_LINK: {
    label: { en: "Card / online payment link", ur: "کارڈ / آن لائن ادائیگی لنک" },
    description: { en: "Pay on our secure payment page (card or wallet), then send us the transaction ID.", ur: "ہمارے محفوظ ادائیگی صفحے پر ادائیگی کریں (کارڈ یا والیٹ)، پھر ٹرانزیکشن آئی ڈی بھیجیں۔" },
    icon: "credit-card",
  },
};

/** An online gateway offered at checkout (C2 builds the list from enabled PaymentGatewayConfig rows). */
export interface OnlineMethodInfo {
  key: OnlineMethodKey;
  label: LocalizedString;
  description: LocalizedString;
  icon?: PaymentIcon;
}

/** Label of any method key (online ones fall back to the provider name until C2 supplies a label). */
export function paymentMethodLabel(key: string, lang: Lang, online: OnlineMethodInfo[] = []): string {
  if (key === "COD" || isManualMethod(key)) {
    const meta = PAYMENT_METHOD_META[key];
    return (lang === "ur" && meta.label.ur) || meta.label.en;
  }
  const o = online.find((x) => x.key === key);
  if (o) return (lang === "ur" && o.label.ur) || o.label.en;
  const p = providerOf(key);
  return p ? p.charAt(0).toUpperCase() + p.slice(1) : key;
}

/* ───────────────────────── provider interface (C1 manual · C2 online) ───────────────────────── */

/** What a provider needs to know about the order. Amounts are integer PKR. */
export interface PaymentOrderRef {
  id: string;
  tenantId: string;
  number: number;
  /** "ORD-12" */
  label: string;
  total: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  lang: Lang;
  /** absolute URL of the tokenised order page (/order/<n>?t=…): where gateways send the customer back */
  returnUrl: string;
}

/** One line of manual payment instructions ("Account number: 0123…", with a copy button when `copy`). */
export interface PaymentDetailLine {
  label: LocalizedString;
  value: string;
  copy?: boolean;
  /** render left-to-right even on Urdu pages (numbers, IBANs) */
  ltr?: boolean;
  /** https link the customer opens (PAYMENT_LINK method, C2): rendered as a button */
  href?: string;
}

export interface PaymentInstructions {
  kind: "instructions";
  method: ManualMethodKey;
  amount: number;
  /** account blocks: one per bank account, or one for a wallet */
  accounts: { heading: LocalizedString; lines: PaymentDetailLine[] }[];
  /** owner's extra instructions (optional) */
  note: LocalizedString | null;
  /** the customer should submit a transaction reference (always true for manual methods) */
  needsReference: boolean;
}

export type CreatePaymentResult =
  | { kind: "redirect"; url: string; providerRef?: string }
  | PaymentInstructions
  | { kind: "form-post"; action: string; fields: Record<string, string>; providerRef?: string };

/** A gateway callback / IPN after signature + amount verification by the adapter. */
export interface VerifiedCallback {
  providerRef: string;
  /** amount the gateway reports as paid (PKR); compared against the Payment row before marking it PAID */
  amount: number;
  status: "PAID" | "FAILED" | "CANCELLED" | "PENDING";
  /** our Payment.id when the gateway echoes it back (order reference field) */
  paymentId?: string;
  /** sanitised payload kept in Payment.raw (no secrets, no card data) */
  raw?: Record<string, unknown>;
}

export interface PaymentProvider {
  /** method key this provider serves ("BANK_TRANSFER", "ONLINE:safepay" …) */
  key: PaymentMethodKey;
  kind: "manual" | "online";
  /** Start a payment for `amount` of `order` (an ADVANCE, FULL or BALANCE payment). Must not mutate the DB. */
  createPayment(order: PaymentOrderRef, amount: number, kind: PaymentKindValue): Promise<CreatePaymentResult>;
  /** Online providers only: verify a callback / IPN request (signature, amount, status). Throws on a tampered request. */
  handleCallback?(req: Request): Promise<VerifiedCallback>;
}
