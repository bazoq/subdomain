import { db } from "@/server/db";
import { formatPKR } from "@/lib/utils";
import { autoPostPage, htmlPage, payTenant, requestOrigin } from "@/server/payments/providers/http";
import { mockAllowed, mockAnswer, type MockStatus } from "@/server/payments/providers/mock";
import { REF_RE, esc, verifyStartSignature } from "@/server/payments/providers/shared";

/**
 * /api/pay/mock/hosted — the MOCK gateway's "hosted payment page" (development / tests only; 404 in production and for
 * every real provider). GET shows Pay / Fail / Cancel; POST signs the chosen answer and posts it back to
 * /api/pay/mock/return, like a real gateway would.
 */
async function guard(req: Request, provider: string, ref: string, s: string | null) {
  if (provider !== "mock" || !mockAllowed()) return null;
  const tc = await payTenant();
  if (!tc || !REF_RE.test(ref) || !verifyStartSignature(tc.tenant.id, "mock", ref, s)) return null;
  const p = await db.payment.findFirst({ where: { tenantId: tc.tenant.id, provider: "mock", providerRef: ref }, select: { amount: true, status: true, order: { select: { number: true } } } });
  return p ? { tc, p, origin: requestOrigin(req, tc) } : null;
}

const notFound = () => htmlPage("Not found", "<h1>Not found</h1>", 404);

export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const url = new URL(req.url);
  const ref = url.searchParams.get("ref") ?? "";
  const s = url.searchParams.get("s");
  const g = await guard(req, (await params).provider, ref, s);
  if (!g) return notFound();
  const hidden = `<input type="hidden" name="ref" value="${esc(ref)}"><input type="hidden" name="s" value="${esc(s ?? "")}">`;
  return htmlPage(
    "Test payment",
    `<h1>Test payment gateway</h1><p>Development only — no real money moves.</p><p>Order #${g.p.order.number} · reference ${esc(ref)}</p><div class="amt">${esc(formatPKR(g.p.amount))}</div>` +
      `<form method="post">${hidden}<button name="action" value="PAID" type="submit">Pay</button><button class="alt" name="action" value="FAILED" type="submit">Fail</button><button class="alt" name="action" value="CANCELLED" type="submit">Cancel</button></form>`,
  );
}

export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const form = new URLSearchParams(await req.text());
  const ref = form.get("ref") ?? "";
  const g = await guard(req, (await params).provider, ref, form.get("s"));
  if (!g) return notFound();
  const action = form.get("action");
  if (action !== "PAID" && action !== "FAILED" && action !== "CANCELLED") return htmlPage("Invalid", "<h1>Invalid choice</h1>", 400);
  const answer = mockAnswer(g.tc.tenant.id, ref, g.p.amount, action as MockStatus);
  return autoPostPage(`${g.origin}/api/pay/mock/return`, { ...answer }, "Returning to the store…");
}
