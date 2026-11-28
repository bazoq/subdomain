import type { Metadata } from "next";
import { getSiteContext, requireTenant } from "@/server/site";
import { nameInSentence, tenantPageMetadata } from "@/server/site-seo";
import { requireModulePage } from "@/modules/shared/module-gate";
import { karachiNow } from "@/lib/utils";
import { t, ui } from "@/lib/i18n";
import { getDeliveryZones } from "@/modules/restaurant/queries";
import { toRestaurantCtx } from "@/modules/restaurant/types";
import { OrderProvider } from "@/modules/restaurant/ui/order-provider";
import { CheckoutForm } from "@/modules/restaurant/ui/checkout-form";

/** Transactional page: never indexed (also listed in TENANT_DISALLOW). */
export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  const name = nameInSentence(ctx.tenant.name);
  const { delivery, pickup } = ctx.settings.restaurant;
  const how = ctx.lang === "ur" ? (delivery && pickup ? "ڈیلیوری یا پک اپ منتخب کریں" : delivery ? "ڈیلیوری کا پتہ درج کریں" : "پک اپ کا وقت منتخب کریں") : delivery && pickup ? "choose delivery or pickup" : delivery ? "enter your delivery address" : "choose a pickup time";
  const description = ctx.lang === "ur" ? `${name} چیک آؤٹ: ${how} اور اپنا آرڈر دیں۔` : `Checkout at ${name}: ${how} and place your order.`;
  return tenantPageMetadata(tc, ctx.lang, { title: t(ui.checkout, ctx.lang), description, path: "/menu/checkout", noIndex: true });
}

export default async function CheckoutPage() {
  const ctx = await getSiteContext();
  requireModulePage(ctx, "restaurant");
  const zones = await getDeliveryZones(ctx.tenant.id);
  const rc = toRestaurantCtx(ctx);
  return (
    <OrderProvider host={ctx.host}>
      <div className="t-container py-8 sm:py-12">
        <h1 className="font-heading mb-6 text-3xl font-bold tracking-tight">{t(ui.checkout, ctx.lang)}</h1>
        <CheckoutForm ctx={rc} zones={zones} hours={ctx.settings.hours} serverTime={karachiNow()} />
      </div>
    </OrderProvider>
  );
}
