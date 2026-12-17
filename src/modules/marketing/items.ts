/**
 * Storefront data → tracking items. Client-safe and pure.
 *
 * IDs match the product feeds (src/modules/marketing/feeds): a product without variants is `product.id`; a variant is
 * `variant.id` with the product id as its group. A product page with variants reports the group (`group: true`, Meta /
 * TikTok `content_type: product_group`), so catalog ads match whichever variant the shopper later buys.
 * Names and categories are always the English ones so reports are not split by page language.
 */
import { t } from "@/lib/i18n";
import type { CartItem, OrderDTO, ProductDTO, VariantDTO } from "@/modules/ecommerce/types";
import type { EcommerceEvent, TrackItem } from "./events";

/** Product (optionally one variant) as a tracking item. */
export function productTrackItem(product: ProductDTO, opts: { variant?: VariantDTO | null; quantity?: number; price?: number } = {}): TrackItem {
  const v = opts.variant ?? null;
  return {
    id: v ? v.id : product.id,
    name: t(product.name, "en") || product.slug,
    category: product.category ? t(product.category.name, "en") || product.category.slug : null,
    variant: v?.name ?? null,
    price: opts.price ?? (v?.price ?? product.price),
    quantity: opts.quantity ?? 1,
    group: !v && product.variants.length > 0,
  };
}

/** Cart lines as tracking items (the cart stores no category). */
export function cartTrackItems(items: readonly CartItem[]): TrackItem[] {
  return items.map((i) => ({ id: i.variantId || i.productId, name: i.name, variant: i.variantName ?? null, price: i.unitPrice, quantity: i.qty }));
}

/** Order line as the purchase trackers need it; `productId` / `variantId` are optional on the DTO. */
export type PurchaseLine = { id?: string; productId?: string | null; variantId?: string | null; name: string; variantName?: string | null; unitPrice: number; quantity: number };

export interface PurchaseOrder {
  number: number | string;
  total: number;
  shipping?: number;
  couponCode?: string | null;
  paymentMethod?: string | null;
  /** ISO time the order was placed */
  createdAt: string;
  items: PurchaseLine[];
}

/** The purchase event of an order (transaction id = order number, shared with the server-side events). */
export function purchaseEvent(order: PurchaseOrder): Extract<EcommerceEvent, { name: "purchase" }> {
  return {
    name: "purchase",
    transactionId: String(order.number),
    value: order.total,
    shipping: order.shipping,
    coupon: order.couponCode ?? null,
    paymentType: order.paymentMethod ?? null,
    items: order.items.map((i) => ({ id: i.variantId || i.productId || i.id || i.name, name: i.name, variant: i.variantName ?? null, price: i.unitPrice, quantity: i.quantity })),
  };
}

/** `OrderDTO` (order page) → `PurchaseOrder`. */
export function purchaseOrderFromDto(order: Pick<OrderDTO, "number" | "total" | "shipping" | "couponCode" | "paymentMethod" | "createdAt"> & { items: PurchaseLine[] }): PurchaseOrder {
  return { number: order.number, total: order.total, shipping: order.shipping, couponCode: order.couponCode, paymentMethod: order.paymentMethod, createdAt: order.createdAt, items: order.items };
}
