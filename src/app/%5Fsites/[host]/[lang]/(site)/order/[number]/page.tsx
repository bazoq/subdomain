import type { Metadata } from "next";
import { getSiteContext, requireTenant } from "@/server/site";
import { tenantPageMetadata } from "@/server/site-seo";
import { requireModulePage } from "@/modules/shared/module-gate";
import { t, ui, type Lang } from "@/lib/i18n";
import { getOrderByNumber } from "@/modules/ecommerce/queries";
import { firstParam, verifyOrderToken } from "@/modules/ecommerce/order-token";
import { EcommerceProviders, OrderSuccess, OrderSummary, OrderTracker, PageTitle, PaymentPanel, orderLabel, sui, toStoreCtx } from "@/modules/ecommerce/ui";
import type { OrderDTO } from "@/modules/ecommerce/types";
import { orderPageTitle } from "@/modules/ecommerce/ui/order-summary";
import type { TenantSettings } from "@/lib/tenant-settings";
import { enabledOnlineMethods } from "@/server/payments/registry";
import { manualInstructions } from "@/server/payments/settings";
import { isManualMethod, isOnlineMethod, paymentMethodLabel } from "@/server/payments/types";

/** Reads `searchParams` (filters, pagination, pre-fill or an order token), so it renders per request; never ISR-cached. */
export const dynamic = "force-dynamic";

type Params = { number: string };
type Search = Record<string, string | string[] | undefined>;

const orderNo = (raw: string) => parseInt(String(raw).replace(/\D/g, ""), 10);

/**
 * Private page (token-gated): never indexed (also listed in TENANT_DISALLOW). The canonical never carries the token.
 * The title follows the h1 (orderPageTitle); the order lookup is the page's own (React cache: one query per request).
 */
export async function generateMetadata({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Search> }): Promise<Metadata> {
  const [ctx, tc, { number }, sp] = await Promise.all([getSiteContext(), requireTenant(), params, searchParams]);
  const n = orderNo(number);
  const order = verifyOrderToken("shop", ctx.tenant.id, n, firstParam(sp.t)) ? await getOrderByNumber(ctx.tenant.id, n, ctx.lang) : null;
  const title = orderPageTitle(!!order, firstParam(sp.new) === "1", ctx.lang);
  return tenantPageMetadata(tc, ctx.lang, { title, path: Number.isFinite(n) && n > 0 ? `/order/${n}` : "/shop", noIndex: true });
}

/**
 * Payment box for a verified order: status, amounts, next step and, while a bank / wallet transfer is open, the
 * store's current account details for exactly the amount that is due (the reference form posts with the page token).
 */
async function paymentBox(order: OrderDTO, token: string, lang: Lang, settings: TenantSettings, tenantId: string) {
  const open = [...order.payments].reverse().find((p) => isManualMethod(p.method) && (p.status === "PENDING" || p.status === "PENDING_VERIFICATION"));
  const instructions = open && isManualMethod(open.method) ? manualInstructions(settings.payments, open.method, open.amount) : null;
  const online = isOnlineMethod(order.paymentMethod) ? await enabledOnlineMethods(tenantId) : [];
  const methodLabel = paymentMethodLabel(order.paymentMethod, lang, online);
  return { methodLabel, node: <PaymentPanel order={order} token={token} lang={lang} methodLabel={methodLabel} instructions={instructions} /> };
}

/**
 * /order/[number]?t=<HMAC token>
 * The token is issued by `placeOrder` (checkout redirect) and by `getOrderStatus` (after the visitor proves the full phone
 * number). Order numbers are sequential, so without a valid token the page only shows the tracker form — never order data.
 */
export default async function OrderRoute({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Search> }) {
  const [ctx, { number }, sp] = await Promise.all([getSiteContext(), params, searchParams]);
  requireModulePage(ctx, "ecommerce");
  const n = orderNo(number);
  const token = firstParam(sp.t);
  const verified = verifyOrderToken("shop", ctx.tenant.id, n, token);
  const order = verified ? await getOrderByNumber(ctx.tenant.id, n, ctx.lang) : null;
  const pay = order && token ? await paymentBox(order, token, ctx.lang, ctx.settings, ctx.tenant.id) : null;
  const store = toStoreCtx(ctx);
  const label = Number.isFinite(n) && n > 0 ? orderLabel(ctx.settings.commerce.orderPrefix, n) : "";
  const isNew = firstParam(sp.new) === "1";
  const title = orderPageTitle(!!order, isNew, ctx.lang);

  return (
    <EcommerceProviders ctx={ctx}>
      <PageTitle lang={ctx.lang}
        // the order number itself is shown (once, unbreakable) in the success banner / summary card, not repeated in the h1
        title={title}
        subtitle={order ? undefined : t(sui.verifyPhone, ctx.lang)}
        // the last crumb is the page's own title ("Order confirmation", not "Track order" above it)
        crumbs={[{ label: t(ui.home, ctx.lang), href: "/" }, { label: title }]}
      />
      <div className="t-container py-8 sm:py-10">
        {order ? (
          isNew ? (
            <OrderSuccess order={order} ctx={store} payment={pay?.node} methodLabel={pay?.methodLabel} />
          ) : (
            <OrderSummary order={order} ctx={ctx} prefix={ctx.settings.commerce.orderPrefix} payment={pay?.node} methodLabel={pay?.methodLabel} />
          )
        ) : (
          <OrderTracker ctx={store} initialNumber={label} />
        )}
      </div>
    </EcommerceProviders>
  );
}
