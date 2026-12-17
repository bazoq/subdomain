import "server-only";
import { GATEWAY_ENDPOINTS } from "./catalog";
import { GatewayError, gatewayFetchJson, hmacHex, safeEqual, verifyStartSignature, type GatewayResult } from "./shared";
import type { AttemptRow, GatewayAdapter, GatewayConfigInput, IncomingRequest } from "./adapter";

/**
 * Safepay adapter (hosted checkout), built from Safepay's official Node SDK (github.com/getsafepay/safepay-node:
 * payments.create → order/v1/init, checkout.create → <checkout>/pay?env&beacon&source&order_id&redirect_url&cancel_url
 * &webhooks, verify.signature → HMAC-SHA256(tracker) hex, verify.webhook → X-SFPY-SIGNATURE = HMAC-SHA512(JSON(data))
 * hex) and the docs at safepay-docs.netlify.app (fetch tracker: GET /reporter/api/v1/payments/<tracker>, paid when
 * state = TRACKER_ENDED; X-SFPY-MERCHANT-SECRET header). Checked 2026-12-17.
 *
 * Trust model: neither the browser return nor the webhook decides the outcome. Both only pass their signature check and
 * then trigger the reporter lookup of OUR tracker (created server-side for this attempt's exact amount).
 */

export const TRACKER_RE = /^track_[A-Za-z0-9-]{8,80}$/;

/** Reporter / webhook amounts: Safepay's v3 docs use the lowest denomination (paisa); v1 init takes rupees. */
export function safepayRupees(value: unknown, expected: number): number | undefined {
  const n = typeof value === "string" ? Number(value) : typeof value === "number" ? value : NaN;
  if (!Number.isFinite(n)) return undefined;
  if (n === expected * 100 || n === expected) return expected;
  return n; // unknown unit or a different amount → the flow rejects it as an amount mismatch
}

/** First tracker token anywhere in the first three levels of a webhook payload. */
export function findTracker(v: unknown, depth = 0): string | null {
  if (typeof v === "string") return TRACKER_RE.test(v) ? v : null;
  if (!v || typeof v !== "object" || depth > 3) return null;
  const o = v as Record<string, unknown>;
  for (const k of ["tracker", "token", "beacon"]) {
    const hit = findTracker(o[k], depth + 1);
    if (hit) return hit;
  }
  for (const val of Object.values(o)) {
    const hit = typeof val === "object" ? findTracker(val, depth + 1) : null;
    if (hit) return hit;
  }
  return null;
}

/** Signatures Safepay may send for a webhook body: the SDK hashes JSON.stringify(body.data); the docs' sample the payload. */
export function safepayWebhookCandidates(secret: string, rawBody: string, json: Record<string, unknown> | null): string[] {
  const out = [hmacHex("sha512", secret, rawBody)];
  if (json) {
    out.push(hmacHex("sha512", secret, JSON.stringify(json)));
    if (json.data !== undefined) out.push(hmacHex("sha512", secret, JSON.stringify(json.data)));
  }
  return out;
}

export function createSafepayAdapter(cfg: GatewayConfigInput): GatewayAdapter | null {
  const apiKey = typeof cfg.publicConfig.apiKey === "string" ? cfg.publicConfig.apiKey.trim() : "";
  const secretKey = cfg.secrets.secretKey ?? "";
  const webhookSecret = cfg.secrets.webhookSecret ?? "";
  if (!apiKey || !secretKey || !webhookSecret) return null;
  const ep = cfg.sandbox ? GATEWAY_ENDPOINTS.safepay.sandbox : GATEWAY_ENDPOINTS.safepay.live;
  const environment = cfg.sandbox ? "sandbox" : "production";

  async function init(amount: number): Promise<string> {
    const { status, json } = await gatewayFetchJson("safepay", `${ep.api}/order/v1/init`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ client: apiKey, amount, currency: "PKR", environment }),
    });
    const token = (json as { data?: { token?: unknown } } | null)?.data?.token;
    if (status < 200 || status >= 300 || typeof token !== "string" || !TRACKER_RE.test(token)) throw new GatewayError("upstream", `Safepay refused the payment session (HTTP ${status})`);
    return token;
  }

  /** Server-side truth for one tracker. Unreachable / unknown → PENDING (never PAID). */
  async function report(tracker: string, attempt: Pick<AttemptRow, "providerRef" | "amount">): Promise<GatewayResult> {
    let status = 0;
    let json: unknown = null;
    try {
      ({ status, json } = await gatewayFetchJson("safepay", `${ep.api}/reporter/api/v1/payments/${encodeURIComponent(tracker)}`, {
        headers: { "X-SFPY-MERCHANT-SECRET": secretKey, accept: "application/json" },
      }));
    } catch {
      return { ref: attempt.providerRef, status: "PENDING", raw: { tracker, reporter: "unreachable" }, source: "inquiry" };
    }
    const data = (json as { data?: Record<string, unknown> } | null)?.data;
    if (status !== 200 || !data || typeof data !== "object") return { ref: attempt.providerRef, status: "PENDING", raw: { tracker, reporter: status }, source: "inquiry" };
    if (typeof data.token === "string" && data.token !== tracker) throw new GatewayError("reference", "Safepay reported another tracker");
    const state = typeof data.state === "string" ? data.state : "";
    const totals = (data.purchase_totals as { quote_amount?: { amount?: unknown; currency?: unknown } } | undefined)?.quote_amount;
    const amountRaw = totals?.amount ?? data.amount;
    const currency = typeof totals?.currency === "string" ? totals.currency : typeof data.currency === "string" ? data.currency : undefined;
    return {
      ref: attempt.providerRef,
      status: state === "TRACKER_ENDED" ? "PAID" : "PENDING",
      amount: amountRaw === undefined ? undefined : safepayRupees(amountRaw, attempt.amount),
      currency,
      providerTxnId: tracker,
      raw: { tracker, state: state.slice(0, 40) },
      source: "inquiry",
    };
  }

  const trackerOf = (attempt: AttemptRow) => (typeof attempt.raw.tracker === "string" ? attempt.raw.tracker : "");

  return {
    provider: "safepay",
    async begin(input) {
      // a refresh of the start link reuses this attempt's tracker, so a return for the first one still matches
      const prev = input.previousRaw?.tracker;
      const tracker = typeof prev === "string" && TRACKER_RE.test(prev) ? prev : await init(input.amount);
      const q = new URLSearchParams({
        env: environment,
        beacon: tracker,
        source: "custom",
        order_id: input.ref,
        redirect_url: `${input.returnUrl}?ref=${encodeURIComponent(input.ref)}`,
        cancel_url: input.cancelUrl,
        webhooks: "true",
      });
      return { kind: "redirect", url: `${ep.checkout}/pay?${q.toString()}`, raw: { tracker } };
    },
    locate(req) {
      if (req.kind === "return") {
        const ref = req.query.get("ref") || req.form?.get("order_id") || "";
        return ref ? { ref } : null;
      }
      const tracker = findTracker(req.json?.data ?? req.json);
      return tracker ? { rawKey: { key: "tracker", value: tracker } } : null;
    },
    async verify(req: IncomingRequest, attempt) {
      const stored = trackerOf(attempt);
      if (!stored) throw new GatewayError("reference", "attempt has no Safepay tracker");
      if (req.kind === "return" && req.query.get("cancel") === "1") {
        // our own signed cancel link: the customer left Safepay's page; confirm nothing was captured meanwhile
        if (!verifyStartSignature(cfg.tenantId, "safepay", attempt.providerRef, req.query.get("s"))) throw new GatewayError("signature", "bad cancel link");
        const r = await report(stored, attempt);
        return r.status === "PAID" ? r : { ...r, status: "CANCELLED", source: "return" };
      }
      if (req.kind === "return") {
        const p = req.form ?? req.query;
        const tracker = p.get("tracker") ?? "";
        const sig = (p.get("sig") ?? "").toLowerCase();
        const orderId = p.get("order_id");
        if (tracker !== stored) throw new GatewayError("reference", "tracker does not belong to this attempt");
        if (orderId && orderId !== attempt.providerRef) throw new GatewayError("reference", "order_id does not match");
        const ok = [secretKey, webhookSecret].some((k) => safeEqual(hmacHex("sha256", k, tracker), sig));
        if (!ok) throw new GatewayError("signature", "Safepay return signature mismatch");
        return { ...(await report(stored, attempt)), source: "return" };
      }
      const sig = (req.headers.get("x-sfpy-signature") ?? "").trim().toLowerCase();
      if (!sig || !safepayWebhookCandidates(webhookSecret, req.rawBody, req.json).some((c) => safeEqual(c, sig))) throw new GatewayError("signature", "Safepay webhook signature mismatch");
      if (findTracker(req.json?.data ?? req.json) !== stored) throw new GatewayError("reference", "webhook tracker does not belong to this attempt");
      return { ...(await report(stored, attempt)), source: "callback" };
    },
    async inquire(attempt) {
      const stored = trackerOf(attempt);
      if (!stored) return { ref: attempt.providerRef, status: "PENDING", raw: {}, source: "inquiry" };
      return report(stored, attempt);
    },
    async testConnection() {
      try {
        const tracker = await init(1);
        const r = await report(tracker, { providerRef: "test", amount: 1 });
        return r.raw.reporter === undefined
          ? { ok: true, message: `Safepay ${environment}: API key and secret key accepted (test session ${tracker.slice(0, 14)}…, nothing charged).` }
          : { ok: false, message: `Safepay ${environment}: the API key works but the secret key was not accepted by the reporter API (${String(r.raw.reporter)}).` };
      } catch (e) {
        return { ok: false, message: `Safepay ${environment}: ${(e as Error).message}. Check the API key and the Sandbox switch.` };
      }
    },
    callbackAck(ok) {
      return Response.json({ ok }, { status: ok ? 200 : 400 });
    },
  };
}
