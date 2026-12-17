import { gatewayFactories } from "@/server/payments/providers";
import { beginAttempt, orderResultPath } from "@/server/payments/providers/flow";
import { autoPostPage, htmlPage, payTenant, requestOrigin, seeOther } from "@/server/payments/providers/http";
import { REF_RE, verifyStartSignature } from "@/server/payments/providers/shared";

/**
 * GET /api/pay/<provider>/start?ref=<attempt reference>&s=<signature>   (tenant host)
 * The link placeOrder / "Pay now" hand to the browser. Opens the gateway session for that PENDING attempt and sends the
 * customer there: a 303 redirect (Safepay, mock) or an auto-submitting form (JazzCash).
 */
export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const tc = await payTenant();
  const url = new URL(req.url);
  const ref = url.searchParams.get("ref") ?? "";
  if (!tc || !(provider in gatewayFactories) || !REF_RE.test(ref) || !verifyStartSignature(tc.tenant.id, provider, ref, url.searchParams.get("s"))) {
    return htmlPage("Payment link not valid", "<h1>This payment link is not valid.</h1><p>Please open your order page again and use “Pay now”.</p>", 404);
  }
  const origin = requestOrigin(req, tc);
  const r = await beginAttempt(tc, provider, ref, origin);
  if (r.kind === "begin") return r.result.kind === "redirect" ? seeOther(r.result.url) : autoPostPage(r.result.action, r.result.fields);
  if (r.orderNumber) return seeOther(`${origin}${orderResultPath(tc.tenant.id, r.orderNumber, r.kind === "done" ? r.outcome : "error")}`);
  return htmlPage("Payment not available", "<h1>The payment page could not be opened.</h1><p>Please try again from your order page.</p>", 400);
}
