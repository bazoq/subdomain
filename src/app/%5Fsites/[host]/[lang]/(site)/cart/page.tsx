import type { Metadata } from "next";
import { getSiteContext, requireTenant } from "@/server/site";
import { nameInSentence, tenantPageMetadata } from "@/server/site-seo";
import { requireModulePage } from "@/modules/shared/module-gate";
import { t, ui } from "@/lib/i18n";
import { CartPage, EcommerceProviders, PageTitle, sui, toStoreCtx } from "@/modules/ecommerce/ui";

/** Transactional page: never indexed (also listed in TENANT_DISALLOW). */
export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  const name = nameInSentence(ctx.tenant.name);
  const cod = ctx.settings.commerce.codEnabled;
  const description =
    ctx.lang === "ur"
      ? `${name} پر آپ کی شاپنگ کارٹ۔ اشیاء اور تعداد دیکھیں، پھر ${cod ? "کیش آن ڈیلیوری کے ساتھ " : ""}آرڈر مکمل کریں۔`
      : `Your shopping cart at ${name}. Review items and quantities, then check out${cod ? " with cash on delivery" : ""}.`;
  return tenantPageMetadata(tc, ctx.lang, { title: t(ui.cart, ctx.lang), description, path: "/cart", noIndex: true });
}

export default async function CartRoute() {
  const ctx = await getSiteContext();
  requireModulePage(ctx, "ecommerce");
  return (
    <EcommerceProviders ctx={ctx}>
      <PageTitle lang={ctx.lang} title={t(sui.cartTitle, ctx.lang)} crumbs={[{ label: t(ui.home, ctx.lang), href: "/" }, { label: t(ui.shop, ctx.lang), href: "/shop" }, { label: t(ui.cart, ctx.lang) }]} />
      <div className="t-container py-8 sm:py-10">
        <CartPage ctx={toStoreCtx(ctx)} />
      </div>
    </EcommerceProviders>
  );
}
