import "server-only";
import { createHmac } from "node:crypto";
import { env } from "@/config/env";
import { GatewayError, hmacHex, safeEqual, startSignature } from "./shared";
import type { GatewayAdapter, GatewayConfigInput, IncomingRequest } from "./adapter";

/**
 * Mock gateway for local development and tests ONLY. It imitates a hosted gateway end to end:
 *   start → /api/pay/mock/hosted (tiny page: Pay / Fail / Cancel) → signed browser return to /api/pay/mock/return,
 *   plus server-to-server callbacks to /api/pay/mock/callback with the same signature.
 * Signature: hex HMAC-SHA256(per-tenant dev key, "ref|amount|currency|status|ts"). The key is derived from
 * SESSION_SECRET, so the mock needs no stored credentials (works without SETTINGS_ENCRYPTION_KEY).
 *
 * It can never run in production: it is not registered there (providers/index.ts), the admin refuses to save it, and
 * every entry point below throws when NODE_ENV === "production".
 */

export function mockAllowed(): boolean {
  return process.env.NODE_ENV !== "production";
}

export function assertMockAllowed(): void {
  if (!mockAllowed()) throw new GatewayError("disabled", "The mock payment gateway is not available in production.");
}

export const MOCK_STATUSES = ["PAID", "FAILED", "CANCELLED"] as const;
export type MockStatus = (typeof MOCK_STATUSES)[number];

/** Signed fields of a mock gateway answer. */
export interface MockPayload {
  ref: string;
  amount: string;
  currency: string;
  status: string;
  ts: string;
}

function mockKey(tenantId: string): string {
  assertMockAllowed();
  return createHmac("sha256", env.SESSION_SECRET).update(`mock-gateway:${tenantId}`).digest("hex");
}

export function mockSign(tenantId: string, p: MockPayload): string {
  return hmacHex("sha256", mockKey(tenantId), `${p.ref}|${p.amount}|${p.currency}|${p.status}|${p.ts}`);
}

/** A signed answer for `status` (used by the hosted page and by tests). */
export function mockAnswer(tenantId: string, ref: string, amount: number, status: MockStatus, now = Date.now()): MockPayload & { sig: string } {
  const p: MockPayload = { ref, amount: String(amount), currency: "PKR", status, ts: String(Math.floor(now / 1000)) };
  return { ...p, sig: mockSign(tenantId, p) };
}

/** Answers older than this are refused (a replay inside the window is harmless: the update is idempotent). */
export const MOCK_MAX_AGE_SEC = 24 * 3600;

function fieldsOf(req: IncomingRequest): Record<string, string> {
  const out: Record<string, string> = {};
  const src: Iterable<[string, unknown]> = req.form ?? (req.json ? Object.entries(req.json) : req.query);
  for (const [k, v] of src) if (typeof v === "string" || typeof v === "number") out[k] = String(v);
  return out;
}

export function createMockAdapter(cfg: GatewayConfigInput): GatewayAdapter {
  assertMockAllowed();
  return {
    provider: "mock",
    async begin(input) {
      assertMockAllowed();
      const origin = new URL(input.returnUrl).origin;
      return { kind: "redirect", url: `${origin}/api/pay/mock/hosted?ref=${encodeURIComponent(input.ref)}&s=${startSignature(cfg.tenantId, "mock", input.ref)}` };
    },
    locate(req) {
      const ref = fieldsOf(req).ref;
      return ref ? { ref } : null;
    },
    async verify(req, attempt) {
      assertMockAllowed();
      const f = fieldsOf(req);
      const p: MockPayload = { ref: f.ref ?? "", amount: f.amount ?? "", currency: f.currency ?? "", status: f.status ?? "", ts: f.ts ?? "" };
      if (!f.sig || !safeEqual(mockSign(cfg.tenantId, p), f.sig.toLowerCase())) throw new GatewayError("signature", "mock signature mismatch");
      if (p.ref !== attempt.providerRef) throw new GatewayError("reference", "mock ref does not match");
      const age = Math.floor(Date.now() / 1000) - Number(p.ts);
      if (!Number.isFinite(age) || age > MOCK_MAX_AGE_SEC || age < -300) throw new GatewayError("replay", "mock answer expired");
      if (!(MOCK_STATUSES as readonly string[]).includes(p.status)) throw new GatewayError("unknown", "mock status unknown");
      return {
        ref: p.ref,
        status: p.status as MockStatus,
        amount: Number(p.amount),
        currency: p.currency,
        providerTxnId: `MOCK-${p.ts}`,
        raw: { mockStatus: p.status },
        source: req.kind === "return" ? "return" : "callback",
      };
    },
    async testConnection() {
      assertMockAllowed();
      return { ok: true, message: "Test gateway ready (development only; never available on the live site)." };
    },
    callbackAck(ok) {
      return Response.json({ ok }, { status: ok ? 200 : 400 });
    },
  };
}
