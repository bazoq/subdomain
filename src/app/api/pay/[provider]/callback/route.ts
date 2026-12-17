import { gatewayFactories } from "@/server/payments/providers";
import { gatewayAdapter } from "@/server/payments/providers/config";
import { handleIncoming } from "@/server/payments/providers/flow";
import { payTenant, readIncoming } from "@/server/payments/providers/http";

/**
 * POST /api/pay/<provider>/callback   (tenant host; server-to-server: Safepay webhook, JazzCash IPN, mock)
 * Signature verified by the adapter, outcome confirmed with the gateway where possible, applied idempotently.
 * Rejections (tampered / unknown reference / wrong amount) are logged as payment.callback_rejected and answered 400.
 */
export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const tc = await payTenant();
  if (!tc || !(provider in gatewayFactories)) return Response.json({ ok: false }, { status: 404 });
  const incoming = await readIncoming(req, "callback");
  if (!incoming) return Response.json({ ok: false }, { status: 413 });
  const r = await handleIncoming(tc, provider, incoming);
  const adapter = await gatewayAdapter(tc.tenant.id, tc.host, provider, false).catch(() => null);
  if (adapter?.callbackAck) {
    const ack = adapter.callbackAck(r.ok);
    return r.ok || ack.status !== 200 ? ack : new Response(ack.body, { status: 400, headers: ack.headers });
  }
  return Response.json({ ok: r.ok }, { status: r.ok ? 200 : 400 });
}

export async function GET() {
  return Response.json({ ok: false, error: "Use POST" }, { status: 405, headers: { allow: "POST" } });
}
