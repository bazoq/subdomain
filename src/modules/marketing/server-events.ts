import "server-only";
import { after } from "next/server";
import { cookies, headers } from "next/headers";
import type { TenantContext } from "@/server/tenant";
import { clientIp } from "@/server/rate-limit";
import { tenantUrl } from "@/server/site-seo";
import { errorFields, log } from "@/lib/log";
import { resolveMarketing } from "./ids";
import { CONSENT_COOKIE, effectiveConsent, parseConsent } from "./consent";
import { openMarketingToken } from "./secrets";
import { metaEventsUrl, metaPurchaseBody, tiktokPurchaseBody, TIKTOK_EVENTS_URL, type RequestMeta, type ServerPurchaseOrder } from "./capi";

export type { ServerPurchaseOrder, RequestMeta } from "./capi";

/** Per-vendor request timeout: the call runs after the response, but must not hold the function for long. */
const TIMEOUT_MS = 4000;

export interface CapturedRequest extends RequestMeta {
  /** visitor allowed advertising cookies (or the tenant uses "implied" consent) */
  adsConsent: boolean;
}

/**
 * Read what the server events need from the current request (Server Action / Route Handler): IP, user agent, the
 * pixels' browser cookies (_fbp, _fbc, _ttp), the page URL and the visitor's consent cookie.
 */
export async function captureRequest(tc: TenantContext, fallbackPath = "/checkout"): Promise<CapturedRequest> {
  const [h, jar, ip] = await Promise.all([headers(), cookies(), clientIp()]);
  const consent = effectiveConsent(resolveMarketing(tc.settings).consentMode, parseConsent(jar.get(CONSENT_COOKIE)?.value));
  const referer = h.get("referer");
  let url = tenantUrl(tc, fallbackPath);
  try {
    if (referer && new URL(referer).hostname === tc.host) url = referer.split("#")[0];
  } catch {
    /* keep the fallback */
  }
  const ck = (name: string) => {
    const v = jar.get(name)?.value;
    return v && v.length <= 300 ? v : null;
  };
  return {
    ip,
    userAgent: (h.get("user-agent") ?? "").slice(0, 500) || null,
    url,
    fbp: ck("_fbp"),
    fbc: ck("_fbc"),
    ttp: ck("_ttp"),
    ttclid: ck("ttclid"),
    adsConsent: consent.ads,
  };
}

async function post(vendor: "meta" | "tiktok", url: string, body: unknown, headersInit: Record<string, string>, tenantId: string): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headersInit },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    let ok = res.ok;
    // TikTok answers HTTP 200 with a non-zero `code` on errors
    if (ok && vendor === "tiktok") {
      const j = (await res.json().catch(() => null)) as { code?: number } | null;
      ok = j?.code === 0;
    }
    if (!ok) log.warn("marketing.server_event_rejected", { vendor, tenantId, status: res.status });
    return ok;
  } catch (err) {
    log.warn("marketing.server_event_failed", { vendor, tenantId, ...errorFields(err) });
    return false;
  }
}

/**
 * Send the purchase to the Meta Conversions API and the TikTok Events API (each only when its pixel ID and server
 * token are set). Never throws; failures are logged without tokens or customer data. Requires ads consent.
 */
export async function sendServerPurchase(tc: TenantContext, order: ServerPurchaseOrder, req: CapturedRequest): Promise<{ meta: boolean | null; tiktok: boolean | null }> {
  const result: { meta: boolean | null; tiktok: boolean | null } = { meta: null, tiktok: null };
  try {
    if (!req.adsConsent) return result;
    const cfg = resolveMarketing(tc.settings);
    const raw = tc.tenant.settings;
    const jobs: Promise<void>[] = [];
    if (cfg.metaPixelId) {
      const token = openMarketingToken(tc.tenant.id, raw, "metaCapi");
      if (token) jobs.push(post("meta", metaEventsUrl(cfg.metaPixelId), { ...metaPurchaseBody(order, req), access_token: token }, {}, tc.tenant.id).then((ok) => void (result.meta = ok)));
    }
    if (cfg.tiktokPixelId) {
      const token = openMarketingToken(tc.tenant.id, raw, "tiktokEvents");
      if (token) jobs.push(post("tiktok", TIKTOK_EVENTS_URL, tiktokPurchaseBody(order, req, cfg.tiktokPixelId), { "Access-Token": token }, tc.tenant.id).then((ok) => void (result.tiktok = ok)));
    }
    await Promise.all(jobs);
  } catch (err) {
    log.warn("marketing.server_event_failed", { vendor: "all", tenantId: tc.tenant.id, ...errorFields(err) });
  }
  return result;
}

/**
 * For placeOrder (C1): capture the request now, send after the response with `after()` — the customer never waits
 * for Meta / TikTok. Safe to call for every order: it does nothing without pixel IDs + tokens + ads consent.
 *
 *   await queueServerPurchase(tc, { number, total, shipping, couponCode, customerEmail, customerPhone, city, createdAt, items })
 */
export async function queueServerPurchase(tc: TenantContext, order: ServerPurchaseOrder): Promise<void> {
  try {
    const cfg = resolveMarketing(tc.settings);
    if (!cfg.metaPixelId && !cfg.tiktokPixelId) return;
    const req = await captureRequest(tc);
    if (!req.adsConsent) return;
    after(() => sendServerPurchase(tc, order, req));
  } catch (err) {
    log.warn("marketing.server_event_failed", { vendor: "queue", tenantId: tc.tenant.id, ...errorFields(err) });
  }
}
