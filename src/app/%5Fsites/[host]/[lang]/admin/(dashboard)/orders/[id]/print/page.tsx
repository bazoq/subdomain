import { notFound } from "next/navigation";
import { requireTenantAdmin } from "@/server/auth/guards";
import { db } from "@/server/db";
import { PrintButton } from "@/components/admin/ecommerce/print-button";
import { methodName } from "@/components/admin/ecommerce/order-labels";
import { orderLabel } from "@/modules/ecommerce/pricing";
import { orderMoney, paymentStatusText, prettyStatus, refundedTotal } from "@/modules/ecommerce/admin-helpers";
import { enabledPolicies, legalOf } from "@/modules/legal/server";
import { policyPath, policyShortTitle } from "@/modules/legal/meta";
import { formatDate, formatPKR, formatPkPhone } from "@/lib/utils";

/**
 * Invoice / packing slip. Store details, totals and policy links are read live (settings, legal settings, order
 * snapshot and Payment ledger), so a reprint always shows what was received so far. Everything outside #invoice is
 * hidden when printing.
 */
export default async function OrderPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const [ctx, { id }] = await Promise.all([requireTenantAdmin(), params]);
  const order = await db.order.findFirst({ where: { id, tenantId: ctx.tenant.id }, include: { items: { orderBy: { id: "asc" } }, payments: { select: { kind: true, status: true, amount: true } } } });
  if (!order) notFound();
  const label = orderLabel(ctx.settings.commerce.orderPrefix, order.number);
  const contact = ctx.settings.contact;
  const legal = legalOf(ctx);
  const legalName = legal.legalName?.trim() || "";
  const money = orderMoney(order);
  const refunded = refundedTotal(order.payments);
  const proto = ctx.host.includes("localhost") ? "http" : "https";
  const policies = enabledPolicies(ctx);
  const cod = order.paymentMethod === "COD";

  const row = (name: string, value: string, strong = false) => (
    <tr className={strong ? "text-base font-bold" : ""}>
      <td colSpan={3} className="py-1 text-end text-slate-600">
        {name}
      </td>
      <td className="py-1 text-end tabular-nums">{value}</td>
    </tr>
  );

  return (
    <>
      <style>{`@media print { body * { visibility: hidden; } #invoice, #invoice * { visibility: visible; } #invoice { position: absolute; inset: 0; margin: 0; padding: 24px; max-width: none; box-shadow: none; border: 0; } }`}</style>
      <div className="mb-4 flex items-center justify-between print:hidden">
        <p className="text-sm text-slate-600">Invoice preview</p>
        <PrintButton label="Print invoice" />
      </div>
      <div id="invoice" dir="ltr" tabIndex={0} role="region" aria-label={`Invoice ${label}`} className="mx-auto max-w-3xl overflow-x-auto rounded-xl border border-slate-200 bg-white p-5 text-start text-sm text-slate-900 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-slate-200 pb-6">
          <div className="min-w-0">
            {ctx.settings.branding.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={ctx.settings.branding.logoUrl} alt={ctx.tenant.name} className="mb-2 h-10 w-auto object-contain" />
            ) : null}
            <h1 className="text-xl font-bold">{ctx.tenant.name}</h1>
            {legalName && legalName !== ctx.tenant.name ? <p className="text-slate-700">{legalName}</p> : null}
            <p className="whitespace-pre-line text-slate-600">
              {[contact.address, contact.city].filter(Boolean).join(", ")}
              {contact.phone ? `\nPhone: ${formatPkPhone(contact.phone)}` : ""}
              {contact.whatsapp && contact.whatsapp !== contact.phone ? `\nWhatsApp: ${formatPkPhone(contact.whatsapp)}` : ""}
              {contact.email ? `\n${contact.email}` : ""}
              {`\n${proto}://${ctx.host}`}
            </p>
          </div>
          <div className="text-end">
            <p className="text-xs uppercase tracking-wide text-slate-600">Invoice / Packing slip</p>
            <p className="text-2xl font-bold">{label}</p>
            <p className="text-slate-600">{formatDate(order.createdAt, true)}</p>
            <p className="mt-1 inline-block rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold">{prettyStatus(order.status)}</p>
          </div>
        </div>

        <div className="grid gap-6 py-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Deliver to</p>
            <p className="mt-1 font-semibold">{order.customerName}</p>
            <p>{formatPkPhone(order.customerPhone)}</p>
            {order.customerEmail ? <p className="break-all">{order.customerEmail}</p> : null}
            <p className="mt-1 whitespace-pre-line">
              {order.address}
              {"\n"}
              {order.city}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Payment</p>
            <p className="mt-1 font-semibold">{methodName(order.paymentMethod)}</p>
            <p>Status: {paymentStatusText(order.paymentStatus, order.amountPaid)}</p>
            {money.advanceOutstanding > 0 ? (
              <p className="mt-1 font-semibold text-amber-800">Advance still due before dispatch: {formatPKR(money.advanceOutstanding)}</p>
            ) : null}
            <p className="mt-1">
              {money.closed ? (
                <strong>
                  Order {prettyStatus(order.status).toLowerCase()} — nothing to collect{refunded ? `; ${formatPKR(refunded)} refunded` : ""}
                </strong>
              ) : money.balance > 0 ? (
                <>
                  {cod ? "Amount to collect on delivery" : "Balance due"}: <strong>{formatPKR(money.balance)}</strong>
                </>
              ) : (
                <strong>Paid in full — collect nothing on delivery</strong>
              )}
            </p>
            {order.notes ? (
              <>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-600">Customer notes</p>
                <p className="break-words">{order.notes}</p>
              </>
            ) : null}
            {order.giftMessage ? (
              <>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-600">Gift message</p>
                <p className="break-words italic">“{order.giftMessage}”</p>
              </>
            ) : null}
          </div>
        </div>

        <table className="w-full min-w-[480px] border-t border-slate-200">
          <thead>
            <tr className="text-start text-xs uppercase tracking-wide text-slate-600">
              <th scope="col" className="py-2 text-start">
                Item
              </th>
              <th scope="col" className="py-2 text-end">
                Unit price
              </th>
              <th scope="col" className="py-2 text-end">
                Qty
              </th>
              <th scope="col" className="py-2 text-end">
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {order.items.map((i) => (
              <tr key={i.id}>
                <td className="py-2">
                  <p className="font-medium">{i.name}</p>
                  {i.variantName ? <p className="text-xs text-slate-600">{i.variantName}</p> : null}
                  {i.madeToOrder ? <p className="text-xs text-slate-700">Made to order{i.advance ? ` · advance ${formatPKR(i.advance)}` : ""}</p> : null}
                </td>
                <td className="py-2 text-end tabular-nums">{formatPKR(i.unitPrice)}</td>
                <td className="py-2 text-end tabular-nums">{i.quantity}</td>
                <td className="py-2 text-end font-medium tabular-nums">{formatPKR(i.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-slate-200">
            {row("Subtotal", formatPKR(order.subtotal))}
            {order.discount ? row(`Discount${order.couponCode ? ` (${order.couponCode})` : ""}`, `-${formatPKR(order.discount)}`) : null}
            {row("Shipping", order.shipping ? formatPKR(order.shipping) : "Free")}
            {row("Total", formatPKR(money.total), true)}
            {money.advanceDue ? row(money.advanceDue >= money.total ? "Payment required before dispatch" : "Advance required", formatPKR(money.advanceDue)) : null}
            {row(refunded ? "Received" : "Paid", formatPKR(money.paid + refunded))}
            {refunded ? row("Refunded", `-${formatPKR(refunded)}`) : null}
            {refunded ? row("Kept", formatPKR(money.paid)) : null}
            {row(cod ? "Balance (collect on delivery)" : "Balance due", money.closed ? "—" : formatPKR(money.balance), true)}
          </tfoot>
        </table>

        <div className="mt-8 space-y-2 border-t border-slate-200 pt-4 text-center text-xs text-slate-600">
          <p>
            Thank you for shopping with {ctx.tenant.name}.{" "}
            {contact.whatsapp ? `WhatsApp: ${formatPkPhone(contact.whatsapp)}` : contact.phone ? `Phone: ${formatPkPhone(contact.phone)}` : ""}
          </p>
          {policies.length ? (
            <p className="break-words">
              {policies.map((s, i) => (
                <span key={s}>
                  {i ? " · " : ""}
                  {policyShortTitle(s, "en")}: {ctx.host}
                  {policyPath(s)}
                </span>
              ))}
            </p>
          ) : null}
        </div>
      </div>
    </>
  );
}
