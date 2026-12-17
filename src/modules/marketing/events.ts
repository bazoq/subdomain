/**
 * Ecommerce event tracking for the storefront: one call, every configured platform.
 *
 *   trackEvent({ name: "add_to_cart", items: [{ id, name, category, price, quantity }] })
 *
 * The event is handed to the tag loader (src/modules/marketing/ui/marketing-tags.tsx), which knows the tenant's IDs and
 * the visitor's consent and forwards it as:
 *
 * | event            | GA4 (gtag / GTM dataLayer) | Google Ads          | Meta (fbq)       | TikTok (ttq)                        |
 * |------------------|----------------------------|---------------------|------------------|-------------------------------------|
 * | view_item_list   | view_item_list             | –                   | –                | –                                   |
 * | view_item        | view_item                  | –                   | ViewContent      | ViewContent                         |
 * | add_to_cart      | add_to_cart                | –                   | AddToCart        | AddToCart                           |
 * | begin_checkout   | begin_checkout             | –                   | InitiateCheckout | InitiateCheckout                    |
 * | add_payment_info | add_payment_info           | –                   | AddPaymentInfo   | AddPaymentInfo                      |
 * | purchase         | purchase                   | conversion (label)  | Purchase         | PlaceAnOrder + CompletePayment      |
 *
 * Payload: value + currency PKR + items/contents (id, name, category, price, quantity). Every event carries an
 * `event_id` (Meta `eventID`, TikTok `event_id`, GA4 param) so server events (Conversions API / Events API) can be
 * deduplicated; purchase ids are deterministic (`purchaseEventId(orderNumber)`), shared with the server.
 *
 * Client-only at call time (no-op during SSR). Events tracked before the loader mounts (a tracker's effect runs before
 * the layout's loader effect) are queued and flushed when it attaches. Pure mappers are exported for unit tests.
 */

export const CURRENCY = "PKR";

export interface TrackItem {
  /** product id (variant id for a variant line when `variant` is set: content id = item id) */
  id: string;
  name: string;
  category?: string | null;
  variant?: string | null;
  /** unit price in PKR */
  price: number;
  quantity?: number;
  /** `id` is a product group (a product with variants, before one is chosen): Meta / TikTok content_type product_group */
  group?: boolean;
}

export type EcommerceEvent =
  | { name: "view_item_list"; items: TrackItem[]; listId?: string; listName?: string }
  | { name: "view_item"; items: TrackItem[]; value?: number }
  | { name: "add_to_cart"; items: TrackItem[]; value?: number }
  | { name: "begin_checkout"; items: TrackItem[]; value?: number; coupon?: string | null }
  | { name: "add_payment_info"; items: TrackItem[]; value?: number; coupon?: string | null; paymentType?: string | null }
  | { name: "purchase"; transactionId: string; items: TrackItem[]; value: number; shipping?: number; coupon?: string | null; paymentType?: string | null };

export type EcommerceEventName = EcommerceEvent["name"];

export type TrackedEvent = EcommerceEvent & { eventId: string };

/* ───────────── ids ───────────── */

function randomId(): string {
  const c = typeof globalThis !== "undefined" ? (globalThis.crypto as Crypto | undefined) : undefined;
  if (c?.randomUUID) return c.randomUUID();
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

/** New event id, e.g. `add_to_cart.5f0c…`. */
export function newEventId(name: EcommerceEventName): string {
  return `${name}.${randomId()}`;
}

/** Shared browser/server dedupe id of an order's purchase event. */
export function purchaseEventId(orderNumber: string | number): string {
  return `purchase.${String(orderNumber)}`;
}

/** Shared dedupe id of TikTok's PlaceAnOrder sent alongside CompletePayment. */
export function placeOrderEventId(orderNumber: string | number): string {
  return `placeorder.${String(orderNumber)}`;
}

/* ───────────── pure mappers ───────────── */

const money = (n: number) => Math.round(Number.isFinite(n) ? n : 0);
const qty = (i: TrackItem) => Math.max(1, Math.floor(i.quantity ?? 1));

/** value of an event: explicit, else Σ price × quantity. */
export function eventValue(ev: EcommerceEvent): number {
  if ("value" in ev && typeof ev.value === "number") return money(ev.value);
  return money(ev.items.reduce((n, i) => n + i.price * qty(i), 0));
}

export interface Ga4Payload {
  name: EcommerceEventName;
  params: Record<string, unknown>;
}

/** GA4 recommended ecommerce event (gtag params; the GTM dataLayer uses the same object under `ecommerce`). */
export function toGa4(ev: TrackedEvent): Ga4Payload {
  const items = ev.items.map((i, index) => ({
    item_id: i.id,
    item_name: i.name,
    ...(i.category ? { item_category: i.category } : {}),
    ...(i.variant ? { item_variant: i.variant } : {}),
    price: money(i.price),
    quantity: qty(i),
    index,
  }));
  const params: Record<string, unknown> = { currency: CURRENCY, value: eventValue(ev), items, event_id: ev.eventId };
  if (ev.name === "view_item_list") {
    delete params.value;
    if (ev.listId) params.item_list_id = ev.listId;
    if (ev.listName) params.item_list_name = ev.listName;
  }
  if ((ev.name === "begin_checkout" || ev.name === "add_payment_info" || ev.name === "purchase") && ev.coupon) params.coupon = ev.coupon;
  if ((ev.name === "add_payment_info" || ev.name === "purchase") && ev.paymentType) params.payment_type = ev.paymentType;
  if (ev.name === "purchase") {
    params.transaction_id = ev.transactionId;
    if (typeof ev.shipping === "number") params.shipping = money(ev.shipping);
  }
  return { name: ev.name, params };
}

/** Google Ads purchase conversion (`gtag('event', 'conversion', …)`), only for purchase with an Ads ID + label. */
export function toAdsConversion(ev: TrackedEvent, adsId: string | null, label: string | null): Record<string, unknown> | null {
  if (ev.name !== "purchase" || !adsId || !label) return null;
  return { send_to: `${adsId}/${label}`, value: eventValue(ev), currency: CURRENCY, transaction_id: ev.transactionId };
}

const contentType = (items: TrackItem[]) => (items.length > 0 && items.every((i) => i.group) ? "product_group" : "product");

const META_NAMES: Partial<Record<EcommerceEventName, string>> = {
  view_item: "ViewContent",
  add_to_cart: "AddToCart",
  begin_checkout: "InitiateCheckout",
  add_payment_info: "AddPaymentInfo",
  purchase: "Purchase",
};

export interface PixelCall {
  name: string;
  params: Record<string, unknown>;
  eventId: string;
}

/** Meta Pixel standard event (`fbq('track', name, params, { eventID })`); null for events Meta has no match for. */
export function toMeta(ev: TrackedEvent): PixelCall | null {
  const name = META_NAMES[ev.name];
  if (!name) return null;
  const params: Record<string, unknown> = {
    content_ids: ev.items.map((i) => i.id),
    content_type: contentType(ev.items),
    contents: ev.items.map((i) => ({ id: i.id, quantity: qty(i), item_price: money(i.price) })),
    value: eventValue(ev),
    currency: CURRENCY,
  };
  if (ev.items.length === 1) {
    params.content_name = ev.items[0].name;
    if (ev.items[0].category) params.content_category = ev.items[0].category;
  }
  if (ev.name === "begin_checkout" || ev.name === "purchase") params.num_items = ev.items.reduce((n, i) => n + qty(i), 0);
  if (ev.name === "purchase") params.order_id = ev.transactionId;
  return { name, params, eventId: ev.eventId };
}

const TIKTOK_NAMES: Partial<Record<EcommerceEventName, string>> = {
  view_item: "ViewContent",
  add_to_cart: "AddToCart",
  begin_checkout: "InitiateCheckout",
  add_payment_info: "AddPaymentInfo",
  purchase: "CompletePayment",
};

/** TikTok Pixel standard event(s) (`ttq.track(name, params, { event_id })`); purchase → PlaceAnOrder + CompletePayment. */
export function toTikTok(ev: TrackedEvent): PixelCall[] {
  const name = TIKTOK_NAMES[ev.name];
  if (!name) return [];
  const params: Record<string, unknown> = {
    contents: ev.items.map((i) => ({
      content_id: i.id,
      content_type: i.group ? "product_group" : "product",
      content_name: i.name,
      ...(i.category ? { content_category: i.category } : {}),
      price: money(i.price),
      quantity: qty(i),
    })),
    content_type: contentType(ev.items),
    value: eventValue(ev),
    currency: CURRENCY,
  };
  if (ev.name !== "purchase") return [{ name, params, eventId: ev.eventId }];
  const withOrder = { ...params, order_id: ev.transactionId };
  return [
    { name: "PlaceAnOrder", params: withOrder, eventId: placeOrderEventId(ev.transactionId) },
    { name, params: withOrder, eventId: ev.eventId },
  ];
}

/* ───────────── runtime: queue → loader ───────────── */

export type EventSink = (ev: TrackedEvent) => void;

interface MarketingGlobal {
  q: TrackedEvent[];
  sink?: EventSink;
  /** true while the consent banner can be reopened (tags configured, "ask" mode): CookieSettingsLink shows itself */
  consentUi?: boolean;
}

declare global {
  interface Window {
    __sfMarketing?: MarketingGlobal;
  }
}

const MAX_QUEUE = 50;

function globalState(): MarketingGlobal | null {
  if (typeof window === "undefined") return null;
  window.__sfMarketing ??= { q: [] };
  return window.__sfMarketing;
}

/**
 * Track an ecommerce event on every configured platform (respecting consent). Returns the event id (also for the
 * caller's own server-side event). No-op on the server and when the tenant has no tags (events are dropped).
 */
export function trackEvent(ev: EcommerceEvent, opts: { eventId?: string } = {}): string {
  const eventId = opts.eventId ?? (ev.name === "purchase" ? purchaseEventId(ev.transactionId) : newEventId(ev.name));
  const g = globalState();
  if (!g || !ev.items.length) return eventId;
  const tracked = { ...ev, eventId } as TrackedEvent;
  if (g.sink) {
    try {
      g.sink(tracked);
    } catch {
      /* a vendor stub must never break the storefront */
    }
  } else {
    g.q.push(tracked);
    if (g.q.length > MAX_QUEUE) g.q.shift();
  }
  return eventId;
}

/** Used by the tag loader: receive every event (queued ones first). Returns the detach function. */
export function attachEventSink(sink: EventSink): () => void {
  const g = globalState();
  if (!g) return () => undefined;
  g.sink = sink;
  for (const ev of g.q.splice(0)) {
    try {
      sink(ev);
    } catch {
      /* ignore */
    }
  }
  return () => {
    if (g.sink === sink) g.sink = undefined;
  };
}
