/**
 * Ecommerce module — shared, serialisable types used by server queries, actions and the storefront kit.
 * Nothing in here touches the database, so it is safe to import from client components.
 */
import type { Lang, LocalizedString } from "@/lib/i18n";
import type { TenantSettings } from "@/lib/tenant-settings";
import type { SiteContext } from "@/templates/types";
import type { OrderPaymentStatusValue, PaymentKindValue, PaymentStateValue } from "@/server/payments/types";
import type { AdvanceTypeValue } from "./quote";

/* ---------- product data (DTOs produced by queries.ts) ---------- */

/** `{ Color: "Red", Size: "XL" }` */
export type VariantOptions = Record<string, string>;

export interface KeyValue {
  key: string;
  /** English value ("1 year"); also what templates match on */
  value: string;
  /** optional Urdu value ("1 سال"), shown on Urdu pages */
  valueUr?: string;
}

/** A stored attribute / spec value: plain text, or `{ en, ur }` when it has an Urdu translation. */
export type AttributeValue = string | { en: string; ur?: string };

/** Shape stored in `Product.attributes`: flat attributes plus an optional `specs` table. */
export interface ProductAttributes {
  specs?: Record<string, AttributeValue>;
  [key: string]: AttributeValue | Record<string, AttributeValue> | undefined;
}

export interface VariantDTO {
  id: string;
  name: string;
  options: VariantOptions;
  price: number | null;
  sku: string | null;
  stock: number;
  imageUrl: string | null;
  isActive: boolean;
}

export interface CategoryDTO {
  id: string;
  slug: string;
  name: LocalizedString;
  imageUrl: string | null;
  parentId: string | null;
  productCount: number;
}

export interface ProductDTO {
  id: string;
  slug: string;
  name: LocalizedString;
  shortDesc: LocalizedString;
  description: LocalizedString;
  price: number;
  comparePrice: number | null;
  sku: string | null;
  stock: number;
  trackStock: boolean;
  images: string[];
  attributes: KeyValue[];
  specs: KeyValue[];
  tags: string[];
  isFeatured: boolean;
  requiresPrescription: boolean;
  genericName: string | null;
  manufacturer: string | null;
  dosageForm: string | null;
  strength: string | null;
  category: { id: string; slug: string; name: LocalizedString } | null;
  variants: VariantDTO[];
  seo: { title?: string; description?: string };
  createdAt: string;
  /** payment / fulfilment rules (see quote.ts) */
  codAllowed: boolean;
  madeToOrder: boolean;
  leadTimeDays: number | null;
  advanceType: AdvanceTypeValue;
  advanceValue: number;
}

export interface ShippingZoneDTO {
  id: string;
  name: string;
  cities: string[];
  fee: number;
  freeAbove: number | null;
  etaDays: string | null;
}

/* ---------- cart ---------- */

export interface CartItem {
  productId: string;
  variantId?: string;
  slug: string;
  name: string;
  variantName?: string;
  imageUrl?: string;
  unitPrice: number;
  qty: number;
  requiresPrescription: boolean;
  /** hard cap for the quantity stepper (stock when tracked, otherwise 99) */
  maxQty: number;
}

export function cartKey(item: Pick<CartItem, "productId" | "variantId">): string {
  return `${item.productId}:${item.variantId ?? ""}`;
}

/* ---------- orders ---------- */

export const ORDER_STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED"] as const;
export type OrderStatusValue = (typeof ORDER_STATUSES)[number];

/**
 * Allowed status transitions for shop (COD) orders. CANCELLED and RETURNED are terminal because they
 * release stock; re-opening them would need a fresh stock check, so staff must place a new order instead.
 * SHIPPED -> CANCELLED covers the common "customer refused the parcel at the door" COD case.
 */
export const ORDER_TRANSITIONS: Record<OrderStatusValue, OrderStatusValue[]> = {
  PENDING: ["CONFIRMED", "PROCESSING", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "SHIPPED", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "RETURNED", "CANCELLED"],
  DELIVERED: ["RETURNED"],
  CANCELLED: [],
  RETURNED: [],
};

export function canTransitionOrder(from: OrderStatusValue, to: OrderStatusValue): boolean {
  return from === to || ORDER_TRANSITIONS[from].includes(to);
}

/** Statuses that hand stock back to the shelf. */
export const STOCK_RELEASING_STATUSES: readonly OrderStatusValue[] = ["CANCELLED", "RETURNED"];

/** Result of a successful `placeOrder` call. */
export interface PlacedOrder {
  number: number;
  label: string;
  /** access token for /order/[number]?t=… (non-guessable); empty when the submission was a bot */
  token: string;
  /** kept for older templates that build the tracking URL themselves */
  phoneLast4: string;
  /** online gateway (C2): send the customer here to pay instead of the order page */
  redirectUrl?: string;
}

/**
 * `placeOrder` refused because the totals the customer saw are stale (security 1-F): nothing was created. The form
 * updates the cart prices and shows the fresh amounts; the customer confirms by placing the order again.
 */
export interface PriceChanged {
  priceChanged: true;
  lines: { productId: string; variantId: string | null; unitPrice: number }[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  payNow: number;
  onDelivery: number;
}

export type PlaceOrderData = PlacedOrder | PriceChanged;

export function isPriceChanged(d: PlaceOrderData | undefined | null): d is PriceChanged {
  return !!d && (d as PriceChanged).priceChanged === true;
}

export interface TimelineEntry {
  status: string;
  at: string;
  note?: string;
}

export interface OrderItemDTO {
  id: string;
  /** catalogue ids (null when the product was deleted): purchase events use variantId ?? productId = the feed ids */
  productId: string | null;
  variantId: string | null;
  name: string;
  /** current English product name when the row was loaded with it (analytics item names); else undefined */
  nameEn?: string;
  variantName: string | null;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  total: number;
  slug?: string | null;
  madeToOrder?: boolean;
}

/** Customer-safe view of one Payment row (no gateway payload, no staff ids). */
export interface OrderPaymentDTO {
  id: string;
  method: string;
  kind: PaymentKindValue;
  amount: number;
  status: PaymentStateValue;
  /** reference typed by the customer (manual methods) */
  reference: string | null;
  hasProof: boolean;
  createdAt: string;
}

/** Public-safe order view (what the customer sees on /order/[number]). */
export interface OrderDTO {
  id: string;
  number: number;
  status: OrderStatusValue;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  address: string;
  city: string;
  notes: string | null;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  couponCode: string | null;
  paymentMethod: string;
  giftMessage: string | null;
  hasPrescription: boolean;
  timeline: TimelineEntry[];
  items: OrderItemDTO[];
  createdAt: string;
  /* payments (Order columns; see quote.ts for the definitions) */
  paymentStatus: OrderPaymentStatusValue;
  amountPaid: number;
  /** to be prepaid before processing (0 for plain COD) */
  advanceDue: number;
  /** cash on delivery: total − advanceDue */
  balanceDue: number;
  leadTimeDays: number | null;
  shippingEta: string | null;
  payments: OrderPaymentDTO[];
}

/* ---------- serialisable slice of SiteContext for client components ---------- */

/**
 * `SiteContext` holds a Prisma `Tenant` (BigInt fields) and functions, so it cannot cross the
 * server → client boundary. Client components in this kit take a `StoreCtx` instead; server
 * components can build one with `toStoreCtx(ctx)`.
 */
export interface StoreCtx {
  host: string;
  lang: Lang;
  dir: "ltr" | "rtl";
  tenantName: string;
  categoryKey: string;
  modules: string[];
  commerce: TenantSettings["commerce"];
  contact: { phone: string; whatsapp: string };
  urduEnabled: boolean;
}

export function toStoreCtx(ctx: SiteContext): StoreCtx {
  return {
    host: ctx.host,
    lang: ctx.lang,
    dir: ctx.dir,
    tenantName: ctx.tenant.name,
    categoryKey: ctx.category.key,
    modules: ctx.category.modules,
    commerce: ctx.settings.commerce,
    contact: { phone: ctx.settings.contact.phone, whatsapp: ctx.settings.contact.whatsapp },
    urduEnabled: ctx.settings.languages.urduEnabled,
  };
}

/** Minimal ctx accepted by server-safe presentational components (satisfied by both SiteContext and StoreCtx). */
export type LangCtx = { lang: Lang };

/** Well-known Pakistani cities offered as suggestions in address forms and shipping zone editors. */
export const PK_CITIES = [
  "Karachi",
  "Lahore",
  "Islamabad",
  "Rawalpindi",
  "Faisalabad",
  "Multan",
  "Peshawar",
  "Quetta",
  "Gujranwala",
  "Sialkot",
  "Hyderabad",
  "Sukkur",
  "Bahawalpur",
  "Sargodha",
  "Abbottabad",
  "Mardan",
  "Sahiwal",
  "Okara",
  "Gujrat",
  "Jhelum",
  "Sheikhupura",
  "Rahim Yar Khan",
  "Dera Ghazi Khan",
  "Mirpur (AJK)",
  "Muzaffarabad",
  "Gilgit",
  "Larkana",
  "Nawabshah",
  "Kasur",
  "Wah Cantt",
] as const;
