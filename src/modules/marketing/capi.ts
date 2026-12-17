import { createHash } from "node:crypto";
import { CURRENCY, placeOrderEventId, purchaseEventId } from "./events";

/**
 * Server-side purchase events: Meta Conversions API and TikTok Events API 2.0 payloads. Pure (no network, no Next):
 * src/modules/marketing/server-events.ts sends them.
 *
 * Customer data is normalised and SHA-256 hashed as the platforms require; IP, user agent and click/browser ids are
 * sent as-is (they must not be hashed). Event ids equal the browser events' (`purchase.<number>`) for deduplication.
 *  - Meta: em = sha256(trimmed lowercase email); ph = sha256(digits with country code, no "+" / leading zeros,
 *    "0300…" → "92300…"); ct = sha256(lowercase city, letters only); country = sha256("pk").
 *  - TikTok: email = sha256(trimmed lowercase email); phone = sha256(E.164 "+92300…").
 */

export const META_GRAPH_VERSION = "v27.0"; // Graph API, released 2026-11-04 (check the changelog yearly)
export const TIKTOK_EVENTS_URL = "https://business-api.tiktok.com/open_api/v1.3/event/track/";

export const sha256 = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");

export function normalizeEmail(email: string | null | undefined): string | null {
  const e = (email ?? "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}

/** Pakistani (or already international) number → digits with country code, e.g. "0300 1234567" → "923001234567". */
export function normalizePhoneDigits(phone: string | null | undefined): string | null {
  let d = (phone ?? "").replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = `92${d.slice(1)}`;
  else if (d.length === 10 && d.startsWith("3")) d = `92${d}`;
  return d.length >= 10 && d.length <= 15 ? d : null;
}

export function normalizeCity(city: string | null | undefined): string | null {
  const c = (city ?? "").toLowerCase().normalize("NFKD").replace(/[^\p{L}]/gu, "");
  return c || null;
}

export interface ServerPurchaseOrder {
  number: number | string;
  total: number;
  shipping?: number;
  couponCode?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  city?: string | null;
  /** customer id (accounts, C3) → hashed external_id */
  customerId?: string | null;
  createdAt: Date | string;
  items: { productId?: string | null; variantId?: string | null; id?: string; name: string; unitPrice: number; quantity: number }[];
}

export interface RequestMeta {
  ip: string | null;
  userAgent: string | null;
  /** page the order was placed from (absolute URL) */
  url: string;
  fbp?: string | null;
  fbc?: string | null;
  ttp?: string | null;
  ttclid?: string | null;
}

const lineId = (i: ServerPurchaseOrder["items"][number]) => i.variantId || i.productId || i.id || i.name;
const unixSeconds = (d: Date | string) => Math.floor((typeof d === "string" ? Date.parse(d) : d.getTime()) / 1000);
const cleanIp = (ip: string | null) => (ip && ip !== "unknown" && /^[0-9a-f.:]{3,45}$/i.test(ip) ? ip : null);

/** Meta Conversions API body (`POST /{pixel}/events`). */
export function metaPurchaseBody(order: ServerPurchaseOrder, meta: RequestMeta, opts: { testEventCode?: string } = {}) {
  const email = normalizeEmail(order.customerEmail);
  const phone = normalizePhoneDigits(order.customerPhone);
  const city = normalizeCity(order.city);
  const user: Record<string, unknown> = { country: [sha256("pk")] };
  if (email) user.em = [sha256(email)];
  if (phone) user.ph = [sha256(phone)];
  if (city) user.ct = [sha256(city)];
  if (order.customerId) user.external_id = [sha256(order.customerId)];
  const ip = cleanIp(meta.ip);
  if (ip) user.client_ip_address = ip;
  if (meta.userAgent) user.client_user_agent = meta.userAgent;
  if (meta.fbp) user.fbp = meta.fbp;
  if (meta.fbc) user.fbc = meta.fbc;
  const numItems = order.items.reduce((n, i) => n + i.quantity, 0);
  return {
    data: [
      {
        event_name: "Purchase",
        event_time: unixSeconds(order.createdAt),
        event_id: purchaseEventId(order.number),
        action_source: "website",
        event_source_url: meta.url,
        user_data: user,
        custom_data: {
          currency: CURRENCY,
          value: Math.round(order.total),
          order_id: String(order.number),
          content_type: "product",
          content_ids: order.items.map(lineId),
          contents: order.items.map((i) => ({ id: lineId(i), quantity: i.quantity, item_price: Math.round(i.unitPrice) })),
          num_items: numItems,
        },
      },
    ],
    ...(opts.testEventCode ? { test_event_code: opts.testEventCode } : {}),
  };
}

export function metaEventsUrl(pixelId: string): string {
  return `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(pixelId)}/events`;
}

/** TikTok Events API 2.0 body: PlaceAnOrder + CompletePayment (same pair as the browser pixel). */
export function tiktokPurchaseBody(order: ServerPurchaseOrder, meta: RequestMeta, pixelId: string, opts: { testEventCode?: string } = {}) {
  const email = normalizeEmail(order.customerEmail);
  const phone = normalizePhoneDigits(order.customerPhone);
  const user: Record<string, unknown> = {};
  if (email) user.email = sha256(email);
  if (phone) user.phone = sha256(`+${phone}`);
  if (order.customerId) user.external_id = sha256(order.customerId);
  const ip = cleanIp(meta.ip);
  if (ip) user.ip = ip;
  if (meta.userAgent) user.user_agent = meta.userAgent;
  if (meta.ttp) user.ttp = meta.ttp;
  if (meta.ttclid) user.ttclid = meta.ttclid;
  const properties = {
    currency: CURRENCY,
    value: Math.round(order.total),
    order_id: String(order.number),
    content_type: "product",
    contents: order.items.map((i) => ({ content_id: lineId(i), content_type: "product", content_name: i.name, price: Math.round(i.unitPrice), quantity: i.quantity })),
  };
  const base = { event_time: unixSeconds(order.createdAt), user, page: { url: meta.url }, properties };
  return {
    event_source: "web",
    event_source_id: pixelId,
    ...(opts.testEventCode ? { test_event_code: opts.testEventCode } : {}),
    data: [
      { event: "PlaceAnOrder", event_id: placeOrderEventId(order.number), ...base },
      { event: "CompletePayment", event_id: purchaseEventId(order.number), ...base },
    ],
  };
}
