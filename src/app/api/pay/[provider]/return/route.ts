import { gatewayFactories } from "@/server/payments/providers";
import { handleIncoming, orderResultPath } from "@/server/payments/providers/flow";
import { htmlPage, payTenant, readIncoming, requestOrigin, seeOther } from "@/server/payments/providers/http";

/**
 * /api/pay/<provider>/return   (tenant host; GET or POST from the gateway's page)
 * The customer's browser comes back here. The adapter verifies the signature and asks the gateway itself where it can;
 * then the customer lands on the order page with a localized result banner (?pay=paid|failed|cancelled|pending|error).
 */
async function handle(req: Request, provider: string) {
  const tc = await payTenant();
  if (!tc || !(provider in gatewayFactories)) return htmlPage("Not found", "<h1>Not found</h1>", 404);
  const origin = requestOrigin(req, tc);
  const incoming = await readIncoming(req, "return");
  if (!incoming) return htmlPage("Invalid request", "<h1>Invalid request</h1>", 413);
  const r = await handleIncoming(tc, provider, incoming);
  if (r.ok) return seeOther(`${origin}${orderResultPath(tc.tenant.id, r.orderNumber, r.outcome)}`);
  if (r.orderNumber) return seeOther(`${origin}${orderResultPath(tc.tenant.id, r.orderNumber, "error")}`);
  return htmlPage(
    "Payment not confirmed",
    `<h1>We could not confirm this payment.</h1><p>If money was taken from your account, it will be matched to your order automatically or by our team. Please open your order page or contact us.</p><p><a href="${origin}/">Back to the store</a></p>`,
    400,
  );
}

export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  return handle(req, (await params).provider);
}

export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  return handle(req, (await params).provider);
}
