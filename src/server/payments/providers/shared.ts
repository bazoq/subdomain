import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "@/config/env";
import { log } from "@/lib/log";

/**
 * Helpers shared by the gateway adapters (C2). Nothing here logs secrets or full payloads.
 */

/** Gateway call / signature problem. `code` goes to the logs; the customer only ever sees a generic message. */
export class GatewayError extends Error {
  constructor(
    public readonly code: "signature" | "amount" | "currency" | "reference" | "merchant" | "config" | "upstream" | "replay" | "disabled" | "unknown",
    message: string,
  ) {
    super(message);
    this.name = "GatewayError";
  }
}

/** Outcome of a verified return / callback / status inquiry (amounts in whole PKR). */
export interface GatewayResult {
  /** our per-attempt merchant reference (Payment.providerRef) */
  ref: string;
  status: "PAID" | "FAILED" | "CANCELLED" | "PENDING";
  /** amount the gateway reports (PKR); undefined when the gateway does not echo it */
  amount?: number;
  currency?: string;
  /** gateway transaction id (kept in Payment.raw) */
  providerTxnId?: string;
  /** sanitised, whitelisted fields for Payment.raw (no secrets, no card data) */
  raw: Record<string, string | number | boolean | null>;
  source: "return" | "callback" | "inquiry";
}

const B32 = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Per-attempt merchant reference: "<order number>X<10 random chars>", alphanumeric, ≤ 20 characters (JazzCash
 * pp_TxnRefNo limit). Carries the order number for support staff and ~50 random bits so references never repeat
 * across tenants (Payment @@unique([provider, providerRef]) is global).
 */
export function newProviderRef(orderNumber: number): string {
  const bytes = randomBytes(10);
  let tail = "";
  for (const b of bytes) tail += B32[b % B32.length];
  return `${Math.max(0, Math.floor(orderNumber))}X${tail}`.slice(-20);
}

/** Reference shape accepted from the outside (query strings, gateway posts). */
export const REF_RE = /^[0-9]{1,9}X[A-Z2-9]{10}$/;

function startMac(tenantId: string, provider: string, ref: string): string {
  return createHmac("sha256", env.SESSION_SECRET).update(`pay-start:${tenantId}:${provider}:${ref}`).digest("base64url").slice(0, 32);
}

/** Signature for /api/pay/<provider>/start?ref=…&s=… (the link placeOrder / retry hand to the browser). */
export function startSignature(tenantId: string, provider: string, ref: string): string {
  return startMac(tenantId, provider, ref);
}

export function verifyStartSignature(tenantId: string, provider: string, ref: string, sig: unknown): boolean {
  return typeof sig === "string" && safeEqual(startMac(tenantId, provider, ref), sig);
}

/** Relative start URL (works on any host / port; the checkout follows it with window.location.assign). */
export function startPath(tenantId: string, provider: string, ref: string): string {
  return `/api/pay/${provider}/start?ref=${encodeURIComponent(ref)}&s=${startSignature(tenantId, provider, ref)}`;
}

/** Constant-time string comparison (different lengths → false without leaking where they differ). */
export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(String(a), "utf8");
  const y = Buffer.from(String(b), "utf8");
  if (x.length !== y.length) {
    // still spend the same work as a real comparison
    timingSafeEqual(x, x);
    return false;
  }
  return timingSafeEqual(x, y);
}

export function hmacHex(algo: "sha256" | "sha512", key: string, message: string | Buffer): string {
  return createHmac(algo, key).update(message).digest("hex");
}

/** "yyyyMMddHHmmss" in Pakistan Standard Time (UTC+5, no DST). */
export function pktStamp(d: Date): string {
  const t = new Date(d.getTime() + 5 * 3600_000);
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${t.getUTCFullYear()}${p(t.getUTCMonth() + 1)}${p(t.getUTCDate())}${p(t.getUTCHours())}${p(t.getUTCMinutes())}${p(t.getUTCSeconds())}`;
}

/** Keep only the listed keys, as short strings / numbers / booleans (Payment.raw). */
export function pick(src: Record<string, unknown> | null | undefined, keys: readonly string[]): Record<string, string | number | boolean | null> {
  const out: Record<string, string | number | boolean | null> = {};
  if (!src) return out;
  for (const k of keys) {
    const v = src[k];
    if (v === undefined) continue;
    if (v === null || typeof v === "boolean" || (typeof v === "number" && Number.isFinite(v))) out[k] = v as never;
    else if (typeof v === "string") out[k] = v.slice(0, 200);
  }
  return out;
}

const DEFAULT_TIMEOUT_MS = 12_000;

/**
 * JSON request to a gateway with a timeout. Logs provider + path + status + duration only (never the body, which can
 * hold credentials). Throws GatewayError("upstream") on network errors, timeouts and non-JSON answers.
 */
export async function gatewayFetchJson(provider: string, url: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<{ status: number; json: unknown }> {
  const started = Date.now();
  const { timeoutMs, ...rest } = init;
  const path = (() => {
    try {
      return new URL(url).pathname;
    } catch {
      return "?";
    }
  })();
  try {
    const res = await fetch(url, { ...rest, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(timeoutMs ?? DEFAULT_TIMEOUT_MS) });
    const text = await res.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    log.info("payment.gateway_call", { provider, path, status: res.status, ms: Date.now() - started });
    return { status: res.status, json };
  } catch (e) {
    log.warn("payment.gateway_call_failed", { provider, path, ms: Date.now() - started, error: (e as Error).name });
    throw new GatewayError("upstream", `${provider} did not answer`);
  }
}

/** Minimal HTML escaping for the tiny pages the /api/pay routes render. */
export function esc(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}
