import Link from "next/link";
import type { Metadata } from "next";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getSiteContext } from "@/server/site";
import { ACCOUNT_PATHS } from "@/server/customer-auth/constants";
import { accountMetadata, requireCustomerPage } from "@/server/customer-auth/guards";
import { listAccountOrders } from "@/server/customer-auth/orders";
import { PageTitle, fmt } from "@/modules/ecommerce/ui";
import { firstParam } from "@/modules/ecommerce/order-token";
import { aui } from "@/modules/accounts/strings";
import { AccountOrderCard, AccountShell, EmptyOrders } from "@/modules/accounts/ui/account-shell";
import { ClaimOrderForm } from "@/modules/accounts/ui/member-forms";
import { AccountCrumbsLd, accountCrumbs, type AccountCrumb } from "../account-crumbs";

/** Signed-in page: rendered per request, never cached or indexed. */
export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await getSiteContext();
  return accountMetadata(t(aui.ordersTitle, ctx.lang), ACCOUNT_PATHS.orders);
}

export default async function AccountOrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const page = Math.max(1, Math.min(1000, parseInt(firstParam(sp.page), 10) || 1));
  const { ctx, tc, session } = await requireCustomerPage(page > 1 ? `${ACCOUNT_PATHS.orders}?page=${page}` : ACCOUNT_PATHS.orders);
  const lang = ctx.lang;
  const { orders, total } = await listAccountOrders(tc.tenant.id, session.customer.id, lang, { take: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const prefix = ctx.settings.commerce.orderPrefix;
  const pageHref = (p: number) => (p > 1 ? `${ACCOUNT_PATHS.orders}?page=${p}` : ACCOUNT_PATHS.orders);
  const crumbs: AccountCrumb[] = [
    { label: t(aui.account, lang), path: ACCOUNT_PATHS.home },
    { label: t(aui.ordersTitle, lang), path: ACCOUNT_PATHS.orders },
  ];
  return (
    <>
      <AccountCrumbsLd tc={tc} lang={lang} items={crumbs} />
      <PageTitle lang={lang} title={t(aui.ordersTitle, lang)} crumbs={accountCrumbs(crumbs)} />
      <AccountShell lang={lang} current="orders">
        {/* the order cards are h3: a hidden h2 keeps the outline h1 → h2 → h3 (as on the overview) */}
        <section aria-labelledby="acc-orders" className="space-y-3">
          <h2 id="acc-orders" className="sr-only">
            {t(aui.ordersTitle, lang)}
          </h2>
          {orders.length ? orders.map((o) => <AccountOrderCard key={o.id} order={o} lang={lang} prefix={prefix} />) : page === 1 ? <EmptyOrders lang={lang} /> : null}
          {pages > 1 ? (
            <nav aria-label={fmt(t(aui.pageOf, lang), { page, pages })} className="flex items-center justify-between gap-2 pt-2 text-sm">
              <Link href={pageHref(page - 1)} aria-disabled={page <= 1 || undefined} tabIndex={page <= 1 ? -1 : undefined} className={cn("t-btn t-btn-outline min-h-11 px-4", page <= 1 && "pointer-events-none opacity-50")}>
                {t(aui.previous, lang)}
              </Link>
              <span>{fmt(t(aui.pageOf, lang), { page, pages })}</span>
              <Link href={pageHref(page + 1)} aria-disabled={page >= pages || undefined} tabIndex={page >= pages ? -1 : undefined} className={cn("t-btn t-btn-outline min-h-11 px-4", page >= pages && "pointer-events-none opacity-50")}>
                {t(aui.next, lang)}
              </Link>
            </nav>
          ) : null}
        </section>

        <section id="add-order" aria-labelledby="acc-claim" className="t-card scroll-mt-24 p-5 sm:p-6">
          <h2 id="acc-claim" className="font-heading text-lg font-semibold">
            {t(aui.claimTitle, lang)}
          </h2>
          <p className="mt-1 mb-4 text-sm text-t-muted-fg">{t(aui.claimSub, lang)}</p>
          <ClaimOrderForm lang={lang} />
        </section>
      </AccountShell>
    </>
  );
}
