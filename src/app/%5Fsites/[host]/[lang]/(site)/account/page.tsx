import Link from "next/link";
import type { Metadata } from "next";
import { t } from "@/lib/i18n";
import { formatPkPhone } from "@/lib/utils";
import { getSiteContext } from "@/server/site";
import { ACCOUNT_PATHS } from "@/server/customer-auth/constants";
import { accountMetadata, requireCustomerPage } from "@/server/customer-auth/guards";
import { accountOrderStats, listAccountOrders } from "@/server/customer-auth/orders";
import { PageTitle, fmt } from "@/modules/ecommerce/ui";
import { aui } from "@/modules/accounts/strings";
import { AccountOrderCard, AccountShell, EmptyOrders } from "@/modules/accounts/ui/account-shell";
import { AccountCrumbsLd, accountCrumbs, type AccountCrumb } from "./account-crumbs";

/** Signed-in page: rendered per request, never cached or indexed. */
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await getSiteContext();
  return accountMetadata(t(aui.overviewTitle, ctx.lang), ACCOUNT_PATHS.home);
}

export default async function AccountOverviewPage() {
  const { ctx, tc, session } = await requireCustomerPage(ACCOUNT_PATHS.home);
  const lang = ctx.lang;
  const tid = tc.tenant.id;
  const [stats, recent] = await Promise.all([accountOrderStats(tid, session.customer.id), listAccountOrders(tid, session.customer.id, lang, { take: 3 })]);
  const prefix = ctx.settings.commerce.orderPrefix;
  const crumbs: AccountCrumb[] = [{ label: t(aui.account, lang), path: ACCOUNT_PATHS.home }];
  return (
    <>
      <AccountCrumbsLd tc={tc} lang={lang} items={crumbs} />
      <PageTitle lang={lang} title={t(aui.overviewTitle, lang)} subtitle={fmt(t(aui.hello, lang), { name: session.customer.name })} crumbs={accountCrumbs(crumbs)} />
      <AccountShell lang={lang} current="overview">
        <section aria-labelledby="acc-summary" className="t-card p-5 sm:p-6">
          <h2 id="acc-summary" className="sr-only">
            {t(aui.overview, lang)}
          </h2>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-t-muted-fg">{t(aui.ordersCount, lang)}</dt>
              <dd className="font-heading text-2xl font-bold">{stats.total}</dd>
            </div>
            <div>
              <dt className="text-xs text-t-muted-fg">{t(aui.openOrders, lang)}</dt>
              <dd className="font-heading text-2xl font-bold">{stats.open}</dd>
            </div>
            <div className="col-span-2 min-w-0 sm:col-span-1">
              <dt className="text-xs text-t-muted-fg">{t(aui.phoneReadOnly, lang)}</dt>
              <dd className="font-medium">
                <bdi dir="ltr">{formatPkPhone(session.customer.phone)}</bdi>
              </dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="acc-recent" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="acc-recent" className="font-heading text-xl font-semibold">
              {t(aui.recentOrders, lang)}
            </h2>
            {recent.total > 0 ? (
              <Link href={ACCOUNT_PATHS.orders} className="inline-flex min-h-6 items-center text-sm font-semibold underline underline-offset-4">
                {t(aui.viewAll, lang)}
              </Link>
            ) : null}
          </div>
          {recent.orders.length ? recent.orders.map((o) => <AccountOrderCard key={o.id} order={o} lang={lang} prefix={prefix} />) : <EmptyOrders lang={lang} />}
          <p className="text-sm">
            <Link href={`${ACCOUNT_PATHS.orders}#add-order`} className="inline-flex min-h-6 items-center underline underline-offset-4">
              {t(aui.claimTitle, lang)}
            </Link>
          </p>
        </section>
      </AccountShell>
    </>
  );
}
