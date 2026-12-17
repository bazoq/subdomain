/**
 * Customer order confirmation e-mail (plain text; notify.ts turns it into minimal HTML). Pure: unit-tested.
 * Language = the checkout language. No secrets; the tracking link carries the order's own access token.
 */
import type { Lang } from "@/lib/i18n";
import { formatPKR } from "@/lib/utils";
import { paymentMethodLabel, type OnlineMethodInfo } from "@/server/payments/types";
import { deliveryEstimate } from "./quote";

export interface OrderEmailInput {
  lang: Lang;
  storeName: string;
  label: string;
  customerName: string;
  lines: { qty: number; name: string; variantName: string | null; total: number; madeToOrder?: boolean }[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  method: string;
  payNow: number;
  onDelivery: number;
  leadTimeDays: number | null;
  etaDays: string | null;
  trackUrl: string;
  storePhone: string | null;
  online?: OnlineMethodInfo[];
}

const T = {
  en: {
    subject: (label: string, store: string) => `Order ${label} received — ${store}`,
    hello: (name: string) => `Assalam o Alaikum ${name},`,
    thanks: (store: string, label: string) => `Thank you for your order at ${store}. Your order number is ${label}.`,
    items: "Items",
    subtotal: "Subtotal",
    shipping: "Shipping",
    free: "Free",
    discount: "Discount",
    total: "Total",
    payment: "Payment",
    payNow: (amount: string, method: string) => `Pay now: ${amount} by ${method}.`,
    manualHint: "Open your order page (link below) for our account details, then send us the transaction ID there.",
    onDelivery: (amount: string) => `On delivery: ${amount} in cash.`,
    codAll: (amount: string) => `Cash on delivery: pay ${amount} when your order arrives.`,
    made: (n: number) => `Made to order: prepared in about ${n} days.`,
    eta: (a: number, b: number) => (a === b ? `Estimated delivery: about ${a} days.` : `Estimated delivery: ${a}–${b} days.`),
    track: "Track your order",
    help: (phone: string) => `Questions? Call or WhatsApp ${phone}.`,
    madeTag: " (made to order)",
  },
  ur: {
    subject: (label: string, store: string) => `آرڈر ${label} موصول ہو گیا — ${store}`,
    hello: (name: string) => `السلام علیکم ${name}،`,
    thanks: (store: string, label: string) => `${store} سے آرڈر کرنے کا شکریہ۔ آپ کا آرڈر نمبر ${label} ہے۔`,
    items: "اشیاء",
    subtotal: "ذیلی کل",
    shipping: "ترسیل",
    free: "مفت",
    discount: "رعایت",
    total: "کل رقم",
    payment: "ادائیگی",
    payNow: (amount: string, method: string) => `ابھی ادا کریں: ${amount}، ${method} کے ذریعے۔`,
    manualHint: "ہمارے اکاؤنٹ کی تفصیل کے لیے نیچے دیا گیا آرڈر کا لنک کھولیں، پھر وہیں ٹرانزیکشن آئی ڈی بھیجیں۔",
    onDelivery: (amount: string) => `ڈیلیوری پر: ${amount} نقد۔`,
    codAll: (amount: string) => `کیش آن ڈیلیوری: آرڈر پہنچنے پر ${amount} ادا کریں۔`,
    made: (n: number) => `آرڈر پر تیار: تقریباً ${n} دن میں تیار ہوگا۔`,
    eta: (a: number, b: number) => (a === b ? `متوقع ترسیل: تقریباً ${a} دن۔` : `متوقع ترسیل: ${a} سے ${b} دن۔`),
    track: "اپنا آرڈر ٹریک کریں",
    help: (phone: string) => `کوئی سوال؟ ${phone} پر کال یا واٹس ایپ کریں۔`,
    madeTag: " (آرڈر پر تیار)",
  },
} as const;

export function buildOrderEmail(o: OrderEmailInput): { subject: string; text: string } {
  const L = T[o.lang === "ur" ? "ur" : "en"];
  const pkr = (n: number) => formatPKR(n, { lang: o.lang });
  const method = paymentMethodLabel(o.method, o.lang, o.online);
  const est = deliveryEstimate(o.leadTimeDays, o.etaDays);
  const lines: string[] = [
    L.hello(o.customerName),
    "",
    L.thanks(o.storeName, o.label),
    "",
    `${L.items}:`,
    ...o.lines.map((l) => `${l.qty} × ${l.name}${l.variantName ? ` (${l.variantName})` : ""}${l.madeToOrder ? L.madeTag : ""} — ${pkr(l.total)}`),
    "",
    `${L.subtotal}: ${pkr(o.subtotal)}`,
    `${L.shipping}: ${o.shipping ? pkr(o.shipping) : L.free}`,
    ...(o.discount ? [`${L.discount}: -${pkr(o.discount)}`] : []),
    `${L.total}: ${pkr(o.total)}`,
    "",
    `${L.payment}: ${method}`,
    ...(o.payNow > 0 ? [L.payNow(pkr(o.payNow), method), ...(o.method.startsWith("ONLINE:") ? [] : [L.manualHint])] : []),
    ...(o.payNow > 0 && o.onDelivery > 0 ? [L.onDelivery(pkr(o.onDelivery))] : []),
    ...(o.payNow === 0 && o.onDelivery > 0 ? [L.codAll(pkr(o.onDelivery))] : []),
    ...(o.leadTimeDays ? [L.made(o.leadTimeDays)] : []),
    ...(est && (o.leadTimeDays || o.etaDays) ? [L.eta(est.min, est.max)] : []),
    "",
    `${L.track}: ${o.trackUrl}`,
    ...(o.storePhone ? ["", L.help(o.storePhone)] : []),
    "",
    o.storeName,
  ];
  return { subject: L.subject(o.label, o.storeName), text: lines.join("\n") };
}
