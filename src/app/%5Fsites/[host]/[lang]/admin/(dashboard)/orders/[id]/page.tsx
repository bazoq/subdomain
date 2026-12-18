import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Hammer, MapPin, MessageCircle, Phone, Printer, User } from "lucide-react";
import { requireTenantAdmin } from "@/server/auth/guards";
import { db } from "@/server/db";
import { PageHeader, Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { OrderStatusForm } from "@/components/admin/ecommerce/order-status-form";
import { OrderPayments, type PaymentRowView } from "@/components/admin/ecommerce/order-payments";
import { PaymentStatusBadge, methodName } from "@/components/admin/ecommerce/order-labels";
import { asLocalized, asTimeline, toShippingZoneDTO } from "@/modules/ecommerce/mappers";
import { orderToken } from "@/modules/ecommerce/order-token";
import { computeShipping, normalizeCity, orderLabel } from "@/modules/ecommerce/pricing";
import { customerOrderMessage, expectedReadyDate, orderMoney, refundedTotal } from "@/modules/ecommerce/admin-helpers";
import type { OrderStatusValue } from "@/modules/ecommerce/types";
import { gatewayEntry } from "@/server/payments/providers/catalog";
import { isLang } from "@/lib/i18n";
import { formatDate, formatPKR, formatPkPhone, whatsappLink } from "@/lib/utils";

const rawObj = (raw: unknown): Record<string, unknown> => (raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {});
const rawNote = (raw: unknown): { note: string | null; rejections: number } => {
  const o = rawObj(raw);
  return { note: typeof o.note === "string" ? o.note : null, rejections: Array.isArray(o.rejections) ? o.rejections.length : 0 };
};
const str = (v: unknown, max = 40) => (typeof v === "string" ? v.slice(0, max) : "");

/** Online gateway rows (C2 providers): provider, gateway transaction id and the event trail — time, channel, result only. */
function gatewayView(p: { method: string; provider: string | null; providerRef: string | null; raw: unknown }): PaymentRowView["gateway"] {
  if (!p.method.startsWith("ONLINE:")) return null;
  const key = p.provider ?? p.method.slice("ONLINE:".length);
  const entry = gatewayEntry(key);
  const raw = rawObj(p.raw);
  const events = (Array.isArray(raw.events) ? raw.events : [])
    .slice(-10)
    .map((e) => rawObj(e))
    .map((e) => ({ at: str(e.at), source: str(e.source, 20), result: str(e.result, 20) }))
    .filter((e) => e.at && !Number.isNaN(Date.parse(e.at)));
  return { provider: key, name: entry?.name ?? key, providerRef: p.providerRef, txnId: str(raw.providerTxnId, 80) || null, portalUrl: entry?.portalUrl ?? null, events };
}

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [ctx, { id }] = await Promise.all([requireTenantAdmin(), params]);
  const tid = ctx.tenant.id;
  const [order, zones] = await Promise.all([
    db.order.findFirst({
      where: { id, tenantId: tid },
      include: {
        items: { include: { product: { select: { slug: true, leadTimeDays: true, name: true } } } },
        payments: { orderBy: [{ createdAt: "asc" }, { id: "asc" }], include: { verifiedBy: { select: { name: true } } } },
        prescription: true,
        customer: { select: { id: true, _count: { select: { orders: true } } } },
      },
    }),
    db.shippingZone.findMany({ where: { tenantId: tid, isActive: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] }),
  ]);
  if (!order) notFound();

  const label = orderLabel(ctx.settings.commerce.orderPrefix, order.number);
  const timeline = asTimeline(order.timeline);
  const proto = ctx.host.includes("localhost") ? "http" : "https";
  const trackingUrl = `${proto}://${ctx.host}/order/${order.number}?t=${orderToken("shop", tid, order.number)}`;
  const money = orderMoney(order);
  const refunded = refundedTotal(order.payments);
  const status = order.status as OrderStatusValue;
  const lang = isLang(order.lang) ? order.lang : "en";
  const waMsg = customerOrderMessage({ lang, storeName: ctx.tenant.name, customerName: order.customerName, label, status, trackUrl: trackingUrl, total: order.total, amountPaid: order.amountPaid, advanceDue: order.advanceDue });
  const waUrl = whatsappLink(order.customerPhone, waMsg);
  const mtoLines = order.items.filter((i) => i.madeToOrder);
  const readyBy = expectedReadyDate(timeline, order.createdAt, order.leadTimeDays);
  // which zone the address city matches today (zones can change after the order; the charged fee is the snapshot)
  const zoneNow = computeShipping({ zones: zones.map(toShippingZoneDTO), city: order.city, subtotal: order.subtotal - order.discount, commerce: ctx.settings.commerce });
  const payments: PaymentRowView[] = order.payments.map((p) => ({
    id: p.id,
    method: p.method,
    kind: p.kind,
    amount: p.amount,
    status: p.status,
    reference: p.reference,
    proofMediaId: p.proofMediaId,
    verifiedBy: p.verifiedBy?.name ?? null,
    verifiedAt: p.verifiedAt?.toISOString() ?? null,
    createdAt: p.createdAt.toISOString(),
    ...rawNote(p.raw),
    gateway: gatewayView(p),
  }));

  return (
    <>
      <PageHeader
        title={`Order ${label}`}
        description={`Placed ${formatDate(order.createdAt, true)} · ${methodName(order.paymentMethod)}${order.lang === "ur" ? " · ordered in Urdu" : ""}`}
        backHref="/admin/orders"
        actions={
          <>
            <StatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} amountPaid={order.amountPaid} />
            <Link href={`/admin/orders/${order.id}/print`} target="_blank" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-50">
              <Printer className="size-4" aria-hidden="true" /> Invoice<span className="sr-only"> (opens in a new tab)</span>
            </Link>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Items ({order.items.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ul className="divide-y divide-slate-100">
                {order.items.map((i) => {
                  const lead = i.product?.leadTimeDays ?? order.leadTimeDays;
                  const ready = i.madeToOrder ? expectedReadyDate(timeline, order.createdAt, lead) : null;
                  return (
                    <li key={i.id} className="flex gap-3 px-5 py-3">
                      <span className="size-12 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-50">
                        {i.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={i.imageUrl} alt="" className="h-full w-full object-cover" />
                        ) : null}
                      </span>
                      <div className="min-w-0 flex-1">
                        {i.productId && i.product ? (
                          <Link href={`/admin/products/${i.productId}`} className="font-medium text-slate-900 hover:underline">
                            {i.name}
                          </Link>
                        ) : (
                          <p className="font-medium text-slate-900">{i.name}</p>
                        )}
                        {i.variantName ? <p className="text-xs text-slate-600">{i.variantName}</p> : null}
                        <p className="text-xs text-slate-600">
                          {/* bdi: keeps "2 × Rs 9,000" in order inside the RTL (Urdu) admin */}
                          <bdi>
                            {i.quantity} × {formatPKR(i.unitPrice)}
                          </bdi>
                          {i.advance ? (
                            <>
                              {" · "}
                              <bdi>advance {formatPKR(i.advance)}</bdi>
                            </>
                          ) : null}
                        </p>
                        {i.madeToOrder ? (
                          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                            <Badge tone="purple">
                              <Hammer className="size-3" aria-hidden="true" /> Made to order{lead ? ` · ${lead} days` : ""}
                            </Badge>
                            {ready ? <span className="text-slate-700">Ready by {formatDate(ready)}</span> : null}
                          </p>
                        ) : null}
                      </div>
                      <p className="shrink-0 text-end font-medium tabular-nums">{formatPKR(i.total)}</p>
                    </li>
                  );
                })}
              </ul>
              <dl className="space-y-1 border-t border-slate-100 px-5 py-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-600">Subtotal</dt>
                  <dd className="tabular-nums">{formatPKR(order.subtotal)}</dd>
                </div>
                {order.discount ? (
                  <div className="flex justify-between gap-4 text-emerald-800">
                    <dt>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt>
                    <dd className="tabular-nums">−{formatPKR(order.discount)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-600">Shipping{zoneNow.zone ? ` (${zoneNow.zone.name})` : ""}</dt>
                  <dd className="tabular-nums">{order.shipping ? formatPKR(order.shipping) : "Free"}</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-slate-100 pt-2 text-base font-bold">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{formatPKR(money.total)}</dd>
                </div>
                {money.advanceDue ? (
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-600">Advance required{money.advanceDue >= money.total ? " (full payment)" : ""}</dt>
                    <dd className="tabular-nums">{formatPKR(money.advanceDue)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between gap-4 text-emerald-800">
                  <dt>Received</dt>
                  <dd className="tabular-nums">{formatPKR(money.paid + refunded)}</dd>
                </div>
                {refunded ? (
                  <>
                    <div className="flex justify-between gap-4 text-violet-900">
                      <dt>Refunded</dt>
                      <dd className="tabular-nums">−{formatPKR(refunded)}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-600">Kept</dt>
                      <dd className="tabular-nums">{formatPKR(money.paid)}</dd>
                    </div>
                  </>
                ) : null}
                <div className="flex justify-between gap-4 font-semibold">
                  <dt>Balance due</dt>
                  <dd className="tabular-nums">{money.closed ? <span title={`Order ${order.status.toLowerCase()}: nothing is due`}>—</span> : formatPKR(money.balance)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payments</CardTitle>
            </CardHeader>
            <CardContent>
              <OrderPayments orderId={order.id} orderStatus={order.status} total={order.total} amountPaid={order.amountPaid} advanceDue={order.advanceDue} payments={payments} canRefund={ctx.user.role === "OWNER" || ctx.user.role === "ADMIN"} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              {timeline.length === 0 ? <p className="text-sm text-slate-600">No updates yet.</p> : null}
              <ol className="space-y-4">
                {[...timeline].reverse().map((e, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-brand-600" aria-hidden="true" />
                    <div className="min-w-0">
                      <StatusBadge status={e.status} />
                      {e.note ? <p className="mt-1 break-words text-slate-800">{e.note}</p> : null}
                      <p className="text-xs text-slate-600">{e.at ? formatDate(e.at, true) : ""}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Update status</CardTitle>
            </CardHeader>
            <CardContent>
              <OrderStatusForm
                orderId={order.id}
                current={status}
                label={label}
                total={order.total}
                amountPaid={order.amountPaid}
                advanceDue={order.advanceDue}
                madeToOrder={mtoLines.length > 0}
                customerEmail={order.customerEmail}
                whatsappUrl={waUrl}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Customer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="font-semibold text-slate-900">
                {order.customer ? (
                  <Link href={`/admin/customers/${order.customer.id}`} className="inline-flex items-center gap-1 hover:underline">
                    <User className="size-4" aria-hidden="true" /> {order.customerName}
                  </Link>
                ) : (
                  order.customerName
                )}
                {order.customer && order.customer._count.orders > 1 ? (
                  <Link href={`/admin/orders?q=${encodeURIComponent(order.customerPhone)}`} className="ms-2 text-xs font-normal text-brand-700 underline">
                    {order.customer._count.orders} orders
                  </Link>
                ) : null}
              </p>
              <p dir="ltr" className="text-start">
                {formatPkPhone(order.customerPhone)}
              </p>
              {order.customerEmail ? <p className="break-all text-slate-700">{order.customerEmail}</p> : null}
              <p className="whitespace-pre-line pt-1 text-slate-800">
                {order.address}
                {"\n"}
                {order.city}
              </p>
              {order.notes ? <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-900">Note: {order.notes}</p> : null}
              {order.giftMessage ? <p className="rounded-md bg-pink-50 p-2 text-xs italic text-pink-900">Gift message: “{order.giftMessage}”</p> : null}
              {order.ageConfirmed ? <p className="text-xs text-slate-600">Age (18+) confirmed at checkout.</p> : null}
              {order.consentAt ? <p className="text-xs text-slate-600">Accepted the store policies at checkout ({order.consentVersion ?? "—"}).</p> : null}
              <div className="flex gap-2 pt-2">
                <a href={`tel:${order.customerPhone}`} className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-medium hover:bg-slate-50">
                  <Phone className="size-3.5" aria-hidden="true" /> Call
                </a>
                <a href={waUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-lg bg-green-700 px-3 text-xs font-medium text-white hover:bg-green-800">
                  <MessageCircle className="size-3.5" aria-hidden="true" /> WhatsApp<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="flex items-start gap-1.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-slate-500" aria-hidden="true" />
                <span>
                  City <strong>{order.city}</strong> →{" "}
                  {zoneNow.zone ? (
                    <>
                      zone <strong>{zoneNow.zone.name}</strong>
                      {zoneNow.zone.cities.length === 0 && normalizeCity(zoneNow.zone.name) !== normalizeCity(order.city) ? " (all other cities)" : ""}
                    </>
                  ) : (
                    "no zone (store default fee)"
                  )}
                </span>
              </p>
              <p className="text-slate-700">
                Charged {order.shipping ? formatPKR(order.shipping) : "free shipping"}
                {zoneNow.fee !== order.shipping ? <span className="text-amber-800"> · today this city would be charged {zoneNow.fee ? formatPKR(zoneNow.fee) : "nothing"} (zones changed since the order)</span> : null}
              </p>
              {order.shippingEta ? <p className="text-slate-700">Courier time: {order.shippingEta} days</p> : null}
              {mtoLines.length ? (
                <p className="rounded-md bg-violet-50 p-2 text-violet-900">
                  {mtoLines.length} made-to-order item{mtoLines.length === 1 ? "" : "s"}
                  {order.leadTimeDays ? ` · preparation ${order.leadTimeDays} days` : ""}
                  {readyBy ? ` · expected ready ${formatDate(readyBy)}` : ""}
                  {!timeline.some((e) => e.status === "CONFIRMED" || e.status === "PROCESSING") ? " (counted from the order date until it is confirmed)" : ""}
                </p>
              ) : null}
            </CardContent>
          </Card>

          {order.prescription ? (
            <Card>
              <CardHeader>
                <CardTitle>Prescription</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <StatusBadge status={order.prescription.status} />
                  <Link href="/admin/prescriptions" className="text-xs text-brand-700 hover:underline">
                    Manage
                  </Link>
                </div>
                <a href={`/api/media/${order.prescription.mediaId}`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-medium hover:bg-slate-50">
                  <Download className="size-3.5" aria-hidden="true" /> Download prescription
                </a>
              </CardContent>
            </Card>
          ) : null}

          <p className="break-all text-xs text-slate-600">
            IP {order.ip ?? "—"} · Customer order page:{" "}
            <a href={trackingUrl} target="_blank" rel="noreferrer" className="underline hover:text-slate-800">
              {trackingUrl}
            </a>
            {mtoLines.some((i) => i.product && asLocalized(i.product.name).en !== i.name) ? " · item names are as ordered" : ""}
          </p>
        </div>
      </div>
    </>
  );
}
