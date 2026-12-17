import type { Metadata } from "next";
import { getSiteContext, requireTenant } from "@/server/site";
import { nameInSentence, tenantPageMetadata } from "@/server/site-seo";
import { requireModulePage } from "@/modules/shared/module-gate";
import { t, ui } from "@/lib/i18n";
import { getShippingZones } from "@/modules/ecommerce/queries";
import { CheckoutForm, EcommerceProviders, PageTitle, sui, toStoreCtx } from "@/modules/ecommerce/ui";
import { enabledPolicies } from "@/modules/legal/server";
import { getCheckoutPaymentConfig } from "@/server/payments/registry";
import { BeginCheckoutTracker } from "@/modules/marketing/ui/trackers";

/** Transactional page: never indexed (also listed in TENANT_DISALLOW). */
export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  const name = nameInSentence(ctx.tenant.name);
  const cod = ctx.settings.commerce.codEnabled;
  const description =
    ctx.lang === "ur"
      ? `${name} چیک آؤٹ: ڈیلیوری کا پتہ درج کریں اور ${cod ? "کیش آن ڈیلیوری کے ساتھ " : ""}آرڈر دیں۔`
      : `Checkout at ${name}: enter your delivery address and place your order${cod ? " with cash on delivery" : ""}.`;
  return tenantPageMetadata(tc, ctx.lang, { title: t(ui.checkout, ctx.lang), description, path: "/checkout", noIndex: true });
}

export default async function CheckoutRoute() {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  requireModulePage(ctx, "ecommerce");
  const [zones, payments] = await Promise.all([getShippingZones(ctx.tenant.id), getCheckoutPaymentConfig(tc)]);
  // the subtitle names cash on delivery only when it is the store's one way to pay
  const codOnly = payments.codEnabled && payments.prepayMethods.length === 0;
  return (
    <EcommerceProviders ctx={ctx}>
      {/* analytics: begin_checkout once the cart is read (src/modules/marketing) */}
      <BeginCheckoutTracker />
      <PageTitle lang={ctx.lang} title={t(sui.checkoutTitle, ctx.lang)} subtitle={codOnly ? t(ui.cashOnDelivery, ctx.lang) : undefined} crumbs={[{ label: t(ui.cart, ctx.lang), href: "/cart" }, { label: t(ui.checkout, ctx.lang) }]} />
      <div className="t-container py-8 sm:py-10">
        <CheckoutForm ctx={toStoreCtx(ctx)} zones={zones} showGiftMessage={ctx.category.key === "gifts"} payments={payments} policies={enabledPolicies(tc)} />
      </div>
    </EcommerceProviders>
  );
}
