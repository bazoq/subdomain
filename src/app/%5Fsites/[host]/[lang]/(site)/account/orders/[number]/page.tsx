import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { t } from "@/lib/i18n";
import { getSiteContext } from "@/server/site";
import { ACCOUNT_PATHS } from "@/server/customer-auth/constants";
import { accountMetadata, requireCustomerPage } from "@/server/customer-auth/guards";
import { getAccountOrder } from "@/server/customer-auth/orders";
import { parseOrderNumber } from "@/server/customer-auth/rules";
import { enabledOnlineMethods } from "@/server/payments/registry";
import { manualInstructions } from "@/server/payments/settings";
import { isManualMethod, isOnlineMethod, paymentMethodLabel } from "@/server/payments/types";
import { orderToken } from "@/modules/ecommerce/order-token";
import { EcommerceProviders, OrderSummary, PageTitle, PaymentPanel, orderLabel } from "@/modules/ecommerce/ui";
import { aui } from "@/modules/accounts/strings";
import { AccountShell } from "@/modules/accounts/ui/account-shell";
import { ReorderButton } from "@/modules/accounts/ui/member-forms";
import { db } from "@/server/db";
import { getHiddenCategoryIds } from "@/modules/ecommerce/queries";
import { visibleProductWhere } from "@/modules/ecommerce/product-visibility";
import { ReviewYourItems } from "@/modules/reviews/ui/review-your-items";
import { reviewsEnabled } from "@/modules/reviews/rules";
import { AccountCrumbsLd, accountCrumbs, type AccountCrumb } from "../../account-crumbs";

/** Signed-in page: rendered per request, never cached or indexed. */
export const dynamic = "force-dynamic";

type Params = { number: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const [ctx, { number }] = await Promise.all([getSiteContext(), params]);
  const n = parseOrderNumber(number);
  return accountMetadata(n ? orderLabel(ctx.settings.commerce.orderPrefix, n) : t(aui.ordersTitle, ctx.lang), n ? `${ACCOUNT_PATHS.orders}/${n}` : ACCOUNT_PATHS.orders);
}

/**
 * One order of the account: status steps, items, totals, timeline, made-to-order ETA and the payment panel (status,
 * paid / to pay now / on delivery; bank / wallet details + reference / screenshot form while a manual payment is open).
 * The panel's reference form is authorised with the order-link token, issued here because the order is the account's.
 */
export default async function AccountOrderPage({ params }: { params: Promise<Params> }) {
  const { number } = await params;
  const n = parseOrderNumber(number);
  const { ctx, tc, session } = await requireCustomerPage(n ? `${ACCOUNT_PATHS.orders}/${n}` : ACCOUNT_PATHS.orders);
  if (!n) notFound();
  const lang = ctx.lang;
  const order = await getAccountOrder(tc.tenant.id, session.customer.id, n, lang);
  if (!order) notFound();

  const open = [...order.payments].reverse().find((p) => isManualMethod(p.method) && (p.status === "PENDING" || p.status === "PENDING_VERIFICATION"));
  const instructions = open && isManualMethod(open.method) ? manualInstructions(ctx.settings.payments, open.method, open.amount) : null;
  const online = isOnlineMethod(order.paymentMethod) ? await enabledOnlineMethods(tc.tenant.id) : [];
  const methodLabel = paymentMethodLabel(order.paymentMethod, lang, online);
  const token = orderToken("shop", tc.tenant.id, order.number);
  const prefix = ctx.settings.commerce.orderPrefix;
  const label = orderLabel(prefix, order.number);
  // delivered: "Review this product" for each product the shop still shows (reviews on)
  const reviewable = order.status === "DELIVERED" && reviewsEnabled(ctx.category.modules, ctx.settings.commerce) ? await reviewableItems(tc.tenant.id, order.items) : [];

  const crumbs: AccountCrumb[] = [
    { label: t(aui.account, lang), path: ACCOUNT_PATHS.home },
    { label: t(aui.ordersTitle, lang), path: ACCOUNT_PATHS.orders },
    { label, path: `${ACCOUNT_PATHS.orders}/${order.number}` },
  ];

  return (
    <EcommerceProviders ctx={ctx}>
      <AccountCrumbsLd tc={tc} lang={lang} items={crumbs} />
      <PageTitle
        lang={lang}
        title={label}
        crumbs={accountCrumbs(crumbs)}
        actions={<ReorderButton number={order.number} lang={lang} />}
      />
      <AccountShell lang={lang} current="orders">
        <Link href={ACCOUNT_PATHS.orders} className="inline-flex min-h-6 items-center gap-1 text-sm underline-offset-4 hover:underline">
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
          {t(aui.backToOrders, lang)}
        </Link>
        {order.fullDetails ? null : <p className="rounded-[var(--t-radius)] border border-t-border bg-t-muted/50 px-4 py-3 text-sm text-t-muted-fg">{t(aui.maskedNote, lang)}</p>}
        <OrderSummary
          order={order}
          ctx={ctx}
          prefix={prefix}
          showNumber={false}
          methodLabel={methodLabel}
          payment={<PaymentPanel order={order} token={token} lang={lang} methodLabel={methodLabel} instructions={instructions} />}
        />
        <ReviewYourItems items={reviewable} lang={lang} />
      </AccountShell>
    </EcommerceProviders>
  );
}

async function reviewableItems(tenantId: string, items: { productId: string | null; name: string }[]): Promise<{ key: string; name: string; slug: string }[]> {
  const ids = [...new Set(items.map((i) => i.productId).filter((id): id is string => Boolean(id)))];
  if (!ids.length) return [];
  const hidden = await getHiddenCategoryIds(tenantId);
  const rows = await db.product.findMany({ where: { tenantId, id: { in: ids }, isActive: true, AND: [visibleProductWhere(hidden)] }, select: { id: true, slug: true } });
  const slugs = new Map(rows.map((r) => [r.id, r.slug]));
  return ids.flatMap((id) => {
    const slug = slugs.get(id);
    const name = items.find((i) => i.productId === id)?.name ?? "";
    return slug ? [{ key: id, name, slug }] : [];
  });
}
