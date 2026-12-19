import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle, Phone } from "lucide-react";
import { requireTenantAdmin } from "@/server/auth/guards";
import { db } from "@/server/db";
import { PageHeader, Card, CardHeader, CardTitle, CardContent, StatCard } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { orderLabel } from "@/modules/ecommerce/pricing";
import { PaymentStatusBadge } from "@/components/admin/ecommerce/order-labels";
import { CustomerAccount, type CustomerAccountView } from "@/components/admin/ecommerce/customer-account";
import { ADMIN_LANG } from "@/components/admin/admin-lang";
import { formatDate, formatPKR, formatPkPhone, whatsappLink } from "@/lib/utils";

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [ctx, { id }] = await Promise.all([requireTenantAdmin(), params]);
  // the admin is English whatever the storefront language cookie says (components/admin/admin-lang.ts)
  const lang = ADMIN_LANG;
  const customer = await db.customer.findFirst({
    where: { id, tenantId: ctx.tenant.id },
    include: {
      orders: { orderBy: { createdAt: "desc" }, take: 50, include: { _count: { select: { items: true } } } },
      foodOrders: { orderBy: { createdAt: "desc" }, take: 50, include: { _count: { select: { items: true } } } },
    },
  });
  if (!customer) notFound();
  const prefix = ctx.settings.commerce.orderPrefix;
  // totals over every order (the list below shows the latest 50)
  const [shopAgg, foodAgg, shopCount, foodCount] = await Promise.all([
    db.order.aggregate({ where: { tenantId: ctx.tenant.id, customerId: id, status: { notIn: ["CANCELLED", "RETURNED"] } }, _sum: { total: true, amountPaid: true }, _count: true }),
    db.foodOrder.aggregate({ where: { tenantId: ctx.tenant.id, customerId: id, status: { not: "CANCELLED" } }, _sum: { total: true }, _count: true }),
    db.order.count({ where: { tenantId: ctx.tenant.id, customerId: id } }),
    db.foodOrder.count({ where: { tenantId: ctx.tenant.id, customerId: id } }),
  ]);
  const shopSpent = shopAgg._sum.total ?? 0;
  const foodSpent = foodAgg._sum.total ?? 0;
  const liveOrders = shopAgg._count + foodAgg._count;
  const balanceDue = Math.max(0, shopSpent - (shopAgg._sum.amountPaid ?? 0));
  const all = [
    ...customer.orders.map((o) => ({ id: o.id, kind: "shop" as const, label: orderLabel(prefix, o.number), items: o._count.items, total: o.total, paid: o.amountPaid as number | null, paymentStatus: o.paymentStatus as string | null, status: o.status, createdAt: o.createdAt, href: `/admin/orders/${o.id}` })),
    ...customer.foodOrders.map((o) => ({ id: o.id, kind: "food" as const, label: `#${o.number} · ${o.type.replace("_", " ")}`, items: o._count.items, total: o.total, paid: null, paymentStatus: null, status: o.status, createdAt: o.createdAt, href: `/admin/food-orders/${o.id}` })),
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  // website account (C3 customer accounts): booleans and dates only, the password hash never leaves the server
  const now = new Date();
  const account: CustomerAccountView = {
    hasAccount: Boolean(customer.passwordHash),
    isActive: customer.isActive,
    lastLogin: customer.lastLoginAt ? formatDate(customer.lastLoginAt, true, lang) : null,
    lockedUntil: customer.lockedUntil && customer.lockedUntil > now ? formatDate(customer.lockedUntil, true, lang) : null,
    emailVerified: Boolean(customer.emailVerifiedAt),
    failedLogins: customer.failedLogins,
  };
  const showAccount = ctx.category.modules.includes("ecommerce");

  return (
    <>
      <PageHeader title={customer.name} description={`Customer since ${formatDate(customer.createdAt)}`} backHref="/admin/customers" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Orders" value={shopCount + foodCount} hint={shopCount + foodCount > liveOrders ? `${shopCount + foodCount - liveOrders} cancelled or returned` : undefined} />
        <StatCard label="Total spent" value={formatPKR(shopSpent + foodSpent)} tone="success" hint="Cancelled and returned orders excluded" />
        <StatCard label="Balance due" value={formatPKR(balanceDue)} tone={balanceDue ? "warning" : "default"} hint={balanceDue ? "Still to be paid on open orders" : "Nothing owed"} />
        <StatCard label="Average order" value={liveOrders ? formatPKR(Math.round((shopSpent + foodSpent) / liveOrders)) : "—"} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Contact</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p dir="ltr" className="text-start font-medium">
                {formatPkPhone(customer.phone)}
              </p>
              {customer.email ? <p className="break-all">{customer.email}</p> : null}
              {customer.address || customer.city ? (
                <p className="whitespace-pre-line text-slate-600">
                  {customer.address}
                  {customer.address && customer.city ? "\n" : ""}
                  {customer.city}
                </p>
              ) : null}
              {customer.notes ? <p className="rounded-md bg-slate-50 p-2 text-xs">{customer.notes}</p> : null}
              <div className="flex gap-2 pt-2">
                <a href={`tel:${customer.phone}`} className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-medium hover:bg-slate-50">
                  <Phone className="size-3.5" aria-hidden="true" /> Call
                </a>
                <a href={whatsappLink(customer.phone)} target="_blank" rel="noreferrer" className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-lg bg-green-700 px-3 text-xs font-medium text-white hover:bg-green-800">
                  <MessageCircle className="size-3.5" aria-hidden="true" /> WhatsApp<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            </CardContent>
          </Card>
          {showAccount ? <CustomerAccount customerId={customer.id} customerName={customer.name} lang={lang} account={account} canSet={ctx.user.role === "OWNER" || ctx.user.role === "ADMIN"} /> : null}
        </div>
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>Order history</CardTitle>
            {shopCount ? (
              <Link href={`/admin/orders?q=${encodeURIComponent(customer.phone)}`} className="text-sm text-brand-700 hover:underline">
                Open in Orders
              </Link>
            ) : null}
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {all.length === 0 ? <p className="p-5 text-sm text-slate-600">No orders yet.</p> : null}
            {all.map((o) => (
              <Link key={`${o.kind}-${o.id}`} href={o.href} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">
                    {o.label} <span className="text-xs font-normal text-slate-600">· {o.items} item{o.items === 1 ? "" : "s"}</span>
                  </p>
                  <p className="text-xs text-slate-600">{formatDate(o.createdAt, true)}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
                  <span className="text-end text-sm font-semibold tabular-nums">
                    {formatPKR(o.total)}
                    {o.paid != null && o.paid > 0 && o.paid < o.total ? <span className="block text-xs font-normal text-slate-600">paid {formatPKR(o.paid)}</span> : null}
                  </span>
                  <span className="flex gap-1">
                    {o.paymentStatus ? <PaymentStatusBadge status={o.paymentStatus} amountPaid={o.paid ?? 0} /> : null}
                    <StatusBadge status={o.status} />
                  </span>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
