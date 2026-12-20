import Link from "next/link";
import { Hammer, Search, ShoppingBag } from "lucide-react";
import { requireTenantAdmin } from "@/server/auth/guards";
import { db } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";
import { PageHeader, EmptyState } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { PaymentStatusBadge, PAYMENT_STATUS_LABEL, methodName } from "@/components/admin/ecommerce/order-labels";
import { ORDER_STATUSES } from "@/modules/ecommerce/types";
import { orderLabel } from "@/modules/ecommerce/pricing";
import { orderMoney } from "@/modules/ecommerce/admin-helpers";
import { MANUAL_METHODS, ORDER_PAYMENT_STATUSES } from "@/server/payments/types";
import { cn, formatDate, formatPKR, normalizePkPhone } from "@/lib/utils";

type Search = { q?: string; status?: string; pay?: string; method?: string; from?: string; to?: string; mto?: string; page?: string };
const TAKE = 25;
const METHODS = ["COD", ...MANUAL_METHODS, "ONLINE"] as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** "YYYY-MM-DD" (Pakistan time) → start / end of that day as an instant. */
function pkDay(d: string, end: boolean): Date | null {
  if (!DAY.test(d)) return null;
  const dt = new Date(`${d}T${end ? "23:59:59.999" : "00:00:00"}+05:00`);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [ctx, sp] = await Promise.all([requireTenantAdmin(), searchParams]);
  const tid = ctx.tenant.id;
  const prefix = ctx.settings.commerce.orderPrefix;
  const q = sp.q?.trim().slice(0, 80) ?? "";
  const status = ORDER_STATUSES.includes(sp.status as (typeof ORDER_STATUSES)[number]) ? (sp.status as (typeof ORDER_STATUSES)[number]) : "";
  const pay = ORDER_PAYMENT_STATUSES.includes(sp.pay as (typeof ORDER_PAYMENT_STATUSES)[number]) ? (sp.pay as (typeof ORDER_PAYMENT_STATUSES)[number]) : "";
  const method = (METHODS as readonly string[]).includes(sp.method ?? "") ? (sp.method as string) : "";
  const from = sp.from && DAY.test(sp.from) ? sp.from : "";
  const to = sp.to && DAY.test(sp.to) ? sp.to : "";
  const mto = sp.mto === "1" || sp.mto === "0" ? sp.mto : "";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  const base: Prisma.OrderWhereInput = { tenantId: tid };
  const and: Prisma.OrderWhereInput[] = [];
  if (pay) and.push({ paymentStatus: pay });
  if (mto === "1") and.push({ items: { some: { madeToOrder: true } } });
  else if (mto === "0") and.push({ items: { none: { madeToOrder: true } } });
  if (method === "ONLINE") and.push({ paymentMethod: { startsWith: "ONLINE:" } });
  else if (method) and.push({ paymentMethod: method });
  const gte = from ? pkDay(from, false) : null;
  const lte = to ? pkDay(to, true) : null;
  if (gte || lte) and.push({ createdAt: { ...(gte ? { gte } : {}), ...(lte ? { lte } : {}) } });
  if (q) {
    const digits = q.replace(/\D/g, "");
    const asNumber = /^[A-Za-z]*-?\d+$/.test(q) && digits && digits.length <= 9 ? parseInt(digits, 10) : null;
    const phone = normalizePkPhone(q);
    and.push({
      OR: [
        ...(asNumber != null ? [{ number: asNumber }] : []),
        { customerName: { contains: q, mode: "insensitive" as const } },
        ...(phone || digits.length >= 4 ? [{ customerPhone: { contains: phone ? phone.slice(-9) : digits } }] : []),
        { city: { contains: q, mode: "insensitive" as const } },
      ],
    });
  }
  // the status tabs count within the other filters, so "Pending 3" means 3 of the orders matching them
  const filtered: Prisma.OrderWhereInput = { ...base, ...(and.length ? { AND: and } : {}) };
  const where: Prisma.OrderWhereInput = status ? { ...filtered, status } : filtered;

  const [total, rows, counts] = await Promise.all([
    db.order.count({ where }),
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: TAKE,
      skip: (page - 1) * TAKE,
      select: {
        id: true,
        number: true,
        customerName: true,
        customerPhone: true,
        city: true,
        total: true,
        amountPaid: true,
        advanceDue: true,
        paymentStatus: true,
        paymentMethod: true,
        status: true,
        createdAt: true,
        prescriptionId: true,
        leadTimeDays: true,
        items: { where: { madeToOrder: true }, select: { id: true }, take: 1 },
        _count: { select: { items: true } },
      },
    }),
    db.order.groupBy({ by: ["status"], where: filtered, _count: { _all: true } }),
  ]);
  const countBy = Object.fromEntries(counts.map((c) => [c.status, c._count._all])) as Partial<Record<string, number>>;
  const allCount = counts.reduce((n, c) => n + c._count._all, 0);
  const pageCount = Math.max(1, Math.ceil(total / TAKE));
  const hasFilters = Boolean(q || pay || method || mto || from || to);
  const hrefFor = (p: number, s: string = status) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (s) u.set("status", s);
    if (pay) u.set("pay", pay);
    if (method) u.set("method", method);
    if (mto) u.set("mto", mto);
    if (from) u.set("from", from);
    if (to) u.set("to", to);
    if (p > 1) u.set("page", String(p));
    const str = u.toString();
    return str ? `/admin/orders?${str}` : "/admin/orders";
  };

  const tabs: { key: string; label: string; count: number }[] = [{ key: "", label: "All", count: allCount }, ...ORDER_STATUSES.map((s) => ({ key: s, label: s.charAt(0) + s.slice(1).toLowerCase(), count: countBy[s] ?? 0 }))];

  return (
    <>
      <PageHeader title="Orders" description="Orders from your website: status, payments and delivery." />
      <nav aria-label="Order status" className="no-scrollbar mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
        {tabs.map((tb) => (
          <Link
            key={tb.key}
            href={hrefFor(1, tb.key)}
            aria-current={status === tb.key ? "page" : undefined}
            className={cn("-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium", status === tb.key ? "border-brand-600 text-brand-700" : "border-transparent text-slate-600 hover:text-slate-900")}
          >
            {tb.label} <span className="ms-1 rounded-full bg-slate-100 px-1.5 text-xs text-slate-700">{tb.count}</span>
          </Link>
        ))}
      </nav>
      <form method="get" role="search" aria-label="Filter orders" className="mb-4 grid gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_140px_150px_140px_140px_140px_auto]">
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <Input name="q" defaultValue={q} placeholder={`Order (${prefix}-12), phone or name`} className="ps-9" aria-label="Search orders by number, phone, name or city" />
        </div>
        <Select name="pay" defaultValue={pay} aria-label="Payment status">
          <option value="">Any payment</option>
          {ORDER_PAYMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {PAYMENT_STATUS_LABEL[s] ?? s}
            </option>
          ))}
        </Select>
        <Select name="method" defaultValue={method} aria-label="Payment method">
          <option value="">Any method</option>
          {METHODS.map((m) => (
            <option key={m} value={m}>
              {m === "ONLINE" ? "Online (gateway)" : methodName(m)}
            </option>
          ))}
        </Select>
        <Select name="mto" defaultValue={mto} aria-label="Item type">
          <option value="">Any items</option>
          <option value="1">Made to order</option>
          <option value="0">Ready stock only</option>
        </Select>
        <Input type="date" name="from" defaultValue={from} aria-label="From date" max={to || undefined} />
        <Input type="date" name="to" defaultValue={to} aria-label="To date" min={from || undefined} />
        <div className="flex gap-2">
          <Button type="submit" variant="secondary" className="flex-1">
            Filter
          </Button>
          {hasFilters ? (
            <Link href={status ? `/admin/orders?status=${status}` : "/admin/orders"} className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm text-slate-600 hover:bg-slate-100">
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      {rows.length === 0 ? (
        <EmptyState icon={<ShoppingBag />} title={hasFilters || status ? "No orders match" : "No orders yet"} description={hasFilters || status ? "Try other filters or clear them." : "Orders placed on your website will appear here. You also get an e-mail when notifications are set up."} />
      ) : (
        <Table responsive>
          <THead>
            <tr>
              <TH>Order</TH>
              <TH>Customer</TH>
              <TH className="text-end">Total</TH>
              <TH className="text-end">Paid</TH>
              <TH className="text-end">Advance due</TH>
              <TH className="text-end">Balance</TH>
              <TH>Payment</TH>
              <TH>Status</TH>
              <TH>Date</TH>
            </tr>
          </THead>
          <TBody>
            {rows.map((o) => {
              const m = orderMoney(o);
              return (
                <TR key={o.id}>
                  <TD className="max-sm:!justify-start">
                    <Link href={`/admin/orders/${o.id}`} className="font-semibold text-brand-700 hover:underline">
                      {orderLabel(prefix, o.number)}
                    </Link>
                    <span className="ms-2 text-xs text-slate-500">
                      {o._count.items} item{o._count.items === 1 ? "" : "s"}
                    </span>
                    {o.items.length ? (
                      <span className="ms-2 inline-flex items-center gap-0.5 rounded bg-violet-50 px-1.5 text-[11px] font-semibold text-violet-700">
                        <Hammer className="size-3" aria-hidden="true" /> MTO
                        <span className="sr-only"> (made to order)</span>
                      </span>
                    ) : null}
                    {o.prescriptionId ? <span className="ms-2 rounded bg-sky-50 px-1.5 text-[11px] font-semibold text-sky-700">Rx</span> : null}
                  </TD>
                  <TD label="Customer">
                    <p className="font-medium text-slate-900">{o.customerName}</p>
                    <p className="text-xs text-slate-500" dir="ltr">
                      {o.customerPhone} · {o.city}
                    </p>
                  </TD>
                  <TD label="Total" className="whitespace-nowrap font-semibold sm:text-end">
                    {formatPKR(m.total)}
                  </TD>
                  <TD label="Paid" className="whitespace-nowrap sm:text-end">
                    {m.paid ? <span className="text-emerald-700">{formatPKR(m.paid)}</span> : <span className="text-slate-500">—</span>}
                  </TD>
                  <TD label="Advance due" className="whitespace-nowrap sm:text-end">
                    {m.advanceDue && !m.closed ? (
                      m.advanceOutstanding ? (
                        <span className="font-medium text-amber-800">{formatPKR(m.advanceOutstanding)}</span>
                      ) : (
                        <span className="text-emerald-700">Received</span>
                      )
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                  </TD>
                  <TD label="Balance" className="whitespace-nowrap sm:text-end">
                    {m.closed ? (
                      <span className="text-slate-600" title="Cancelled or returned: nothing is due">
                        —
                      </span>
                    ) : m.balance ? (
                      <span className="font-medium">{formatPKR(m.balance)}</span>
                    ) : (
                      <span className="text-emerald-700">Nil</span>
                    )}
                  </TD>
                  <TD label="Payment">
                    <PaymentStatusBadge status={o.paymentStatus} amountPaid={o.amountPaid} />
                    <p className="mt-0.5 text-xs text-slate-500">{methodName(o.paymentMethod)}</p>
                  </TD>
                  <TD label="Status">
                    <StatusBadge status={o.status} />
                  </TD>
                  <TD label="Date" className="whitespace-nowrap text-slate-600">
                    {formatDate(o.createdAt, true)}
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      )}
      <Pagination page={page} pageCount={pageCount} hrefFor={(p) => hrefFor(p)} />
    </>
  );
}
