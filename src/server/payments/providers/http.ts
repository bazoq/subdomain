import "server-only";
import { createHash } from "node:crypto";
import type { TenantContext } from "@/server/tenant";
import { getCurrentTenant } from "@/server/tenant";
import { esc } from "./shared";
import type { IncomingRequest } from "./adapter";

/**
 * Request / response plumbing for the /api/pay/<provider>/* route handlers (C2). These pages are served under their own
 * CSP (next.config.ts rule for /api/pay/:path*): the only script allowed is AUTO_SUBMIT_SCRIPT, by hash.
 */

/** The one inline script the gateway pages run; next.config.ts allows exactly this text by its SHA-256 hash. */
export const AUTO_SUBMIT_SCRIPT = 'document.getElementById("pay").submit()';
export function autoSubmitScriptHash(): string {
  return `sha256-${createHash("sha256").update(AUTO_SUBMIT_SCRIPT, "utf8").digest("base64")}`;
}

const MAX_BODY = 64 * 1024;

/** Tenant of an /api/pay request (ecommerce stores only). */
export async function payTenant(): Promise<TenantContext | null> {
  const tc = await getCurrentTenant();
  return tc && tc.category.modules.includes("ecommerce") && tc.tenant.status !== "SUSPENDED" ? tc : null;
}

/** "http(s)://host[:port]" of the request, only when its host is the tenant's host (never a foreign Host header). */
export function requestOrigin(req: Request, tc: TenantContext): string {
  const raw = (req.headers.get("host") ?? "").toLowerCase();
  const hostOnly = raw.replace(/:\d{1,5}$/, "");
  const host = hostOnly === tc.host && /^[a-z0-9.-]+(:\d{1,5})?$/.test(raw) ? raw : tc.host;
  const local = tc.host === "localhost" || tc.host.endsWith(".localhost");
  return `${local ? "http" : "https"}://${host}`;
}

/** Read a return / callback once (form, JSON or query), capped at 64 KB. */
export async function readIncoming(req: Request, kind: IncomingRequest["kind"]): Promise<IncomingRequest | null> {
  const url = new URL(req.url);
  let rawBody = "";
  if (req.method === "POST") {
    if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return null;
    rawBody = await req.text();
    if (rawBody.length > MAX_BODY) return null;
  }
  const type = (req.headers.get("content-type") ?? "").toLowerCase();
  let form: URLSearchParams | null = null;
  let json: Record<string, unknown> | null = null;
  if (rawBody) {
    if (type.includes("application/json") || /^\s*\{/.test(rawBody)) {
      try {
        const v = JSON.parse(rawBody);
        json = v && typeof v === "object" && !Array.isArray(v) ? v : null;
      } catch {
        json = null;
      }
    } else form = new URLSearchParams(rawBody);
  }
  return { kind, method: req.method, query: url.searchParams, form, json, rawBody, headers: req.headers };
}

const STYLE =
  "body{font:16px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;margin:0;display:grid;place-items:center;min-height:100vh;background:#f8fafc;color:#0f172a}" +
  "main{max-width:28rem;padding:2rem 1.25rem;text-align:center}h1{font-size:1.25rem;margin:0 0 .5rem}p{margin:.25rem 0 1rem;color:#334155}" +
  "button{font:inherit;min-height:44px;padding:.6rem 1.25rem;margin:.25rem;border-radius:.5rem;border:1px solid #0f172a;background:#0f172a;color:#fff;cursor:pointer}" +
  "button.alt{background:#fff;color:#0f172a}.amt{font-size:1.75rem;font-weight:700;margin:.5rem 0 1.25rem}";

export function htmlPage(title: string, body: string, status = 200): Response {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)}</title><style>${STYLE}</style></head><body><main>${body}</main></body></html>`;
  return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer" } });
}

/** A page that posts `fields` to `action` at once (button as a fallback when scripts are blocked). */
export function autoPostPage(action: string, fields: Record<string, string>, text = "Taking you to the secure payment page…"): Response {
  const inputs = Object.entries(fields)
    .map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`)
    .join("");
  return htmlPage(
    "Redirecting to payment",
    `<h1>${esc(text)}</h1><form id="pay" method="post" action="${esc(action)}">${inputs}<button type="submit">Continue</button></form><script>${AUTO_SUBMIT_SCRIPT}</script>`,
  );
}

export function seeOther(url: string): Response {
  return new Response(null, { status: 303, headers: { location: url, "cache-control": "no-store" } });
}
