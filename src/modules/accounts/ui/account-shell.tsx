import type * as React from "react";
import Link from "next/link";
import { Package, User, LayoutDashboard } from "lucide-react";
import { t, ui, type Lang } from "@/lib/i18n";
import { cn, formatDate } from "@/lib/utils";
import { ACCOUNT_PATHS } from "@/server/customer-auth/constants";
import type { AccountOrder } from "@/server/customer-auth/orders";
import { Money } from "@/modules/ecommerce/ui/price-tag";
import { PaymentStatusChip } from "@/modules/ecommerce/ui/payment-panel";
import { statusLabel } from "@/modules/ecommerce/ui/order-summary";
import { fmt } from "@/modules/ecommerce/ui/strings";
import { pui } from "@/modules/ecommerce/ui/payment-strings";
import { orderLabel } from "@/modules/ecommerce/pricing";
import { deliveryEstimate } from "@/modules/ecommerce/quote";
import { aui } from "../strings";
import { accountOrderAmounts } from "../amounts";
import { SessionKeepAlive, SignOutButton } from "./member-forms";

type Section = "overview" | "orders" | "profile";

/** Layout of the signed-in account pages: section nav (Overview · My orders · Profile · Sign out) + content. */
export function AccountShell({ lang, current, children }: { lang: Lang; current: Section; children: React.ReactNode }) {
  const items: { key: Section; href: string; label: string; Icon: typeof User }[] = [
    { key: "overview", href: ACCOUNT_PATHS.home, label: t(aui.overview, lang), Icon: LayoutDashboard },
    { key: "orders", href: ACCOUNT_PATHS.orders, label: t(aui.orders, lang), Icon: Package },
    { key: "profile", href: ACCOUNT_PATHS.profile, label: t(aui.profile, lang), Icon: User },
  ];
  return (
    <div className="t-container py-8 sm:py-10">
      <SessionKeepAlive />
      <div className="grid gap-6 lg:grid-cols-4 lg:gap-8">
        <nav aria-label={t(aui.accountNav, lang)} className="lg:col-span-1">
          <ul className="flex gap-1 overflow-x-auto rounded-[var(--t-radius)] border border-t-border bg-t-card p-1 lg:flex-col lg:overflow-visible">
            {items.map(({ key, href, label, Icon }) => (
              <li key={key} className="shrink-0 lg:shrink">
                <Link
                  href={href}
                  aria-current={current === key ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-2 whitespace-nowrap rounded-[var(--t-radius)] px-3 text-sm font-medium transition-colors",
                    current === key ? "bg-t-muted text-t-fg" : "text-t-muted-fg hover:bg-t-muted hover:text-t-fg",
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  {label}
                </Link>
              </li>
            ))}
            <li className="shrink-0 lg:mt-1 lg:border-t lg:border-t-border lg:pt-1">
              <SignOutButton lang={lang} className="w-full justify-start px-3 text-sm text-t-muted-fg hover:text-t-fg" />
            </li>
          </ul>
        </nav>
        <div className="min-w-0 space-y-6 lg:col-span-3">{children}</div>
      </div>
    </div>
  );
}

/** One order in the account lists: number, date, status + payment status, amounts and ETA; links to the detail page. */
export function AccountOrderCard({ order, lang, prefix }: { order: AccountOrder; lang: Lang; prefix: string }) {
  const label = orderLabel(prefix, order.number);
  const units = order.items.reduce((n, i) => n + i.quantity, 0);
  // closed orders (cancelled / returned) show no amount due and no pay prompt
  const { toPayNow, showAdvance, onDelivery } = accountOrderAmounts(order);
  const madeToOrder = order.items.some((i) => i.madeToOrder);
  const est = order.leadTimeDays ? deliveryEstimate(order.leadTimeDays, order.shippingEta) : null;
  const open = !["DELIVERED", "CANCELLED", "RETURNED"].includes(order.status);
  return (
    <article className="t-card p-4 sm:p-5" aria-labelledby={`ord-${order.number}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h3 id={`ord-${order.number}`} className="font-heading text-lg font-semibold">
            <bdi dir="ltr">{label}</bdi>
          </h3>
          <p className="text-xs text-t-muted-fg">
            {fmt(t(aui.placedOn, lang), { date: formatDate(order.createdAt, false, lang) })} · {units === 1 ? t(aui.itemsOne, lang) : fmt(t(aui.itemsCount, lang), { n: units })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-[calc(var(--t-radius,9999px)*1000)] border border-t-border px-2.5 py-0.5 text-xs font-semibold">{statusLabel(order.status, lang)}</span>
          <PaymentStatusChip status={order.paymentStatus} lang={lang} amountPaid={order.amountPaid} />
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-t-muted-fg">{t(aui.total, lang)}</dt>
          <dd className="font-semibold">
            <Money value={order.total} lang={lang} />
          </dd>
        </div>
        <div>
          <dt className="text-xs text-t-muted-fg">{t(aui.paid, lang)}</dt>
          <dd>
            <Money value={order.amountPaid} lang={lang} />
          </dd>
        </div>
        {showAdvance ? (
          <div>
            <dt className="text-xs text-t-muted-fg">{toPayNow > 0 ? t(aui.payNowDue, lang) : t(aui.advance, lang)}</dt>
            <dd>
              <Money value={toPayNow > 0 ? toPayNow : order.advanceDue} lang={lang} />
            </dd>
          </div>
        ) : null}
        {onDelivery !== null ? (
          <div>
            <dt className="text-xs text-t-muted-fg">{t(aui.balance, lang)}</dt>
            <dd>
              <Money value={onDelivery} lang={lang} />
            </dd>
          </div>
        ) : null}
      </dl>
      {open && est ? (
        <p className="mt-2 text-xs text-t-muted-fg">
          {madeToOrder ? `${t(aui.madeToOrder, lang)} · ` : ""}
          {est ? (est.min === est.max ? fmt(t(pui.estimatedDeliveryOne, lang), { a: est.min }) : fmt(t(pui.estimatedDelivery, lang), { a: est.min, b: est.max })) : null}
        </p>
      ) : null}
      <div className="mt-3">
        <Link href={`${ACCOUNT_PATHS.orders}/${order.number}`} className="t-btn t-btn-outline min-h-11 px-4 text-sm">
          {t(aui.details, lang)}
          <span className="sr-only">: {label}</span>
        </Link>
      </div>
    </article>
  );
}

export function EmptyOrders({ lang }: { lang: Lang }) {
  return (
    <div className="t-card px-5 py-8 text-center">
      <Package className="mx-auto mb-3 size-9 text-t-muted-fg" aria-hidden="true" />
      <p className="font-medium">{t(aui.noOrders, lang)}</p>
      <p className="mt-1 text-sm text-t-muted-fg">{t(aui.noOrdersHint, lang)}</p>
      <Link href="/shop" className="t-btn t-btn-primary mt-4">
        {t(ui.continueShopping, lang) || t(aui.startShopping, lang)}
      </Link>
    </div>
  );
}
