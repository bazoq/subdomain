/**
 * Pure pricing helpers shared by the checkout form (client, for the live estimate) and
 * `placeOrder` (server, authoritative). Keep them free of imports that are server-only.
 */
import type { TenantSettings } from "@/lib/tenant-settings";
import type { ProductDTO, ShippingZoneDTO, VariantDTO } from "./types";

export function normalizeCity(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

export interface ShippingQuote {
  fee: number;
  zone: ShippingZoneDTO | null;
  free: boolean;
  /** "2-3" days when the matched zone provides one */
  etaDays: string | null;
}

/**
 * Resolve the shipping fee for a city (`zones` = active zones in display order):
 *  1. the first zone whose `cities` list contains the city, case-insensitive; else a zone NAMED like the city
 *  2. otherwise the first catch-all zone (a zone with an empty city list, e.g. "Rest of Pakistan"): every city that no
 *     zone lists, including a typed "Other city", ships at the catch-all fee / free-above rule
 *  3. otherwise `settings.commerce.defaultShippingFee`
 *  4. `settings.commerce.freeShippingAbove` (store-wide) always wins when the amount reaches it
 * `subtotal` is the amount the free-shipping thresholds compare: the quote engine passes the subtotal AFTER the coupon.
 */
export function computeShipping(input: { zones: ShippingZoneDTO[]; city: string; subtotal: number; commerce: Pick<TenantSettings["commerce"], "freeShippingAbove" | "defaultShippingFee"> }): ShippingQuote {
  const city = normalizeCity(input.city);
  const zone =
    (city ? (input.zones.find((z) => z.cities.some((c) => normalizeCity(c) === city)) ?? input.zones.find((z) => normalizeCity(z.name) === city)) : undefined) ??
    input.zones.find((z) => !z.cities.some((c) => c.trim())) ??
    null;
  const storeFree = input.commerce.freeShippingAbove != null && input.commerce.freeShippingAbove > 0 && input.subtotal >= input.commerce.freeShippingAbove;
  if (zone) {
    const zoneFree = zone.freeAbove != null && zone.freeAbove > 0 && input.subtotal >= zone.freeAbove;
    const free = storeFree || zoneFree;
    return { fee: free ? 0 : zone.fee, zone, free, etaDays: zone.etaDays };
  }
  return { fee: storeFree ? 0 : input.commerce.defaultShippingFee, zone: null, free: storeFree, etaDays: null };
}

export type CouponLike = { type: string; value: number };

/** Discount in rupees (never more than the subtotal). */
export function couponDiscount(coupon: CouponLike, subtotal: number): number {
  const raw = coupon.type === "PERCENT" ? Math.round((subtotal * Math.min(coupon.value, 100)) / 100) : coupon.value;
  return Math.max(0, Math.min(subtotal, raw));
}

export function orderLabel(prefix: string, number: number): string {
  return `${prefix || "ORD"}-${number}`;
}

export function phoneLast4(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.slice(-4);
}

/** A variant's own price, or null when it has none (null, or a non-positive value that would read as "free"). */
function ownPrice(variant?: Pick<VariantDTO, "price"> | null): number | null {
  return variant?.price != null && variant.price > 0 ? variant.price : null;
}

/** Price a customer pays for a product / variant combination. */
export function effectivePrice(product: Pick<ProductDTO, "price">, variant?: Pick<VariantDTO, "price"> | null): number {
  return ownPrice(variant) ?? product.price;
}

/**
 * Anti-abuse caps for anonymous checkout (security review 1-A): one order can hold at most MAX_QTY_PER_LINE units of a
 * line, MAX_ORDER_LINES different lines and MAX_ORDER_UNITS units in all. Bigger orders go through WhatsApp / the store.
 */
export const MAX_QTY_PER_LINE = 10;
export const MAX_ORDER_LINES = 20;
export const MAX_ORDER_UNITS = 30;

/** Units available for a product / variant, `Infinity` when stock is not tracked or the product is made to order. */
export function availableStock(product: Pick<ProductDTO, "trackStock" | "stock" | "variants"> & { madeToOrder?: boolean }, variant?: Pick<VariantDTO, "stock"> | null): number {
  if (!product.trackStock || product.madeToOrder) return Number.POSITIVE_INFINITY;
  if (variant) return Math.max(0, variant.stock);
  if (product.variants.length) return product.variants.reduce((n, v) => n + Math.max(0, v.stock), 0);
  return Math.max(0, product.stock);
}

export function isInStock(product: Pick<ProductDTO, "trackStock" | "stock" | "variants"> & { madeToOrder?: boolean }): boolean {
  return availableStock(product) > 0;
}

/** Lowest price across variants (for "from Rs X" on cards). */
export function minPrice(product: Pick<ProductDTO, "price" | "variants">): number {
  const prices = product.variants.filter((v) => v.isActive).flatMap((v) => ownPrice(v) ?? []);
  return prices.length ? Math.min(product.price, ...prices) : product.price;
}

export function salePercent(price: number, comparePrice: number | null): number | null {
  if (!comparePrice || comparePrice <= price) return null;
  return Math.round(((comparePrice - price) / comparePrice) * 100);
}

/** Cap for the quantity stepper (stock, and never more than MAX_QTY_PER_LINE). */
export function maxQtyFor(product: Pick<ProductDTO, "trackStock" | "stock" | "variants"> & { madeToOrder?: boolean }, variant?: Pick<VariantDTO, "stock"> | null): number {
  const avail = availableStock(product, variant);
  return Number.isFinite(avail) ? Math.min(MAX_QTY_PER_LINE, avail) : MAX_QTY_PER_LINE;
}
