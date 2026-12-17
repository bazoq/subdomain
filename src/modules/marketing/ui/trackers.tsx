"use client";

import * as React from "react";
import { useCart } from "@/modules/ecommerce/ui/cart-provider";
import { trackEvent, type TrackItem } from "../events";
import { cartTrackItems, purchaseEvent, type PurchaseOrder } from "../items";

/**
 * Self-contained event trackers. Each renders nothing and fires its event once per mount (per distinct input), so
 * they can be dropped into server-rendered (ISR) pages without touching the surrounding components.
 */

/** Product page: `view_item` (Meta / TikTok ViewContent). */
export function ViewItemTracker({ item }: { item: TrackItem }) {
  const key = `${item.id}:${item.price}`;
  const sent = React.useRef("");
  const fire = React.useEffectEvent(() => trackEvent({ name: "view_item", items: [item] }));
  React.useEffect(() => {
    if (sent.current === key) return; // once per product (dev StrictMode re-runs effects)
    sent.current = key;
    fire();
  }, [key]);
  return null;
}

/** Shop / category / search results: `view_item_list` (GA4 only). */
export function ViewItemListTracker({ items, listId, listName }: { items: TrackItem[]; listId: string; listName?: string }) {
  const key = `${listId}:${items.map((i) => i.id).join(",")}`;
  const sent = React.useRef("");
  const fire = React.useEffectEvent(() => {
    if (items.length) trackEvent({ name: "view_item_list", listId, listName, items: items.slice(0, 50) });
  });
  React.useEffect(() => {
    if (sent.current === key) return; // once per list (dev StrictMode re-runs effects)
    sent.current = key;
    fire();
  }, [key]);
  return null;
}

/** Checkout page: `begin_checkout` once the cart has been read from storage (and is not empty). */
export function BeginCheckoutTracker() {
  const cart = useCart();
  const fired = React.useRef(false);
  React.useEffect(() => {
    if (fired.current || !cart.hydrated || !cart.items.length) return;
    fired.current = true;
    trackEvent({ name: "begin_checkout", items: cartTrackItems(cart.items), value: cart.subtotal });
  }, [cart.hydrated, cart.items, cart.subtotal]);
  return null;
}

/**
 * Checkout payment step: `add_payment_info` once per payment method the shopper picks (C1 renders it next to the
 * payment-method choice: `<PaymentInfoTracker method={method} />`). Items / value default to the cart.
 */
export function PaymentInfoTracker({ method, items, value, coupon }: { method: string | null | undefined; items?: TrackItem[]; value?: number; coupon?: string | null }) {
  const cart = useCart();
  const sent = React.useRef(new Set<string>());
  React.useEffect(() => {
    if (!method || sent.current.has(method)) return;
    const lines = items ?? (cart.hydrated ? cartTrackItems(cart.items) : []);
    if (!lines.length) return;
    sent.current.add(method);
    trackEvent({ name: "add_payment_info", items: lines, value: value ?? (items ? undefined : cart.subtotal), coupon: coupon ?? null, paymentType: method });
  }, [method, items, value, coupon, cart.hydrated, cart.items, cart.subtotal]);
  return null;
}

const FIRED_KEY = "sf_trk_purchase";
/** An order page opened later (tracking link, another day) must not report the sale again. */
const PURCHASE_WINDOW_MS = 2 * 60 * 60 * 1000;

function firedOrders(): string[] {
  try {
    const raw = window.sessionStorage.getItem(FIRED_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Order confirmation: `purchase` (GA4 + Ads conversion, Meta Purchase, TikTok PlaceAnOrder + CompletePayment) exactly
 * once per order number per browser session (sessionStorage), and only within 2 hours of placing it. The event id is
 * `purchase.<number>`, the same one the server-side events use, so the platforms deduplicate the pair.
 */
export function PurchaseTracker({ order }: { order: PurchaseOrder }) {
  const number = String(order.number);
  const fire = React.useEffectEvent(() => {
    const placed = Date.parse(order.createdAt);
    if (!Number.isFinite(placed) || Date.now() - placed > PURCHASE_WINDOW_MS) return;
    const fired = firedOrders();
    if (fired.includes(number)) return;
    try {
      window.sessionStorage.setItem(FIRED_KEY, JSON.stringify([...fired, number].slice(-20)));
    } catch {
      /* storage unavailable: still report once for this page view */
    }
    trackEvent(purchaseEvent(order));
  });
  React.useEffect(() => {
    fire();
  }, [number]);
  return null;
}
