import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { plansSection } from "@/templates/shared/packs";
import { PageHero } from "@/modules/shared/ui/page-hero";
import { PlansGrid } from "@/modules/gym/ui/plans-grid";
import { FaqBlock } from "@/modules/shared/ui/faq-block";
import { FeaturesBlock } from "@/modules/shared/ui/section-blocks";
import { PageCta, templateSlots } from "@/modules/shared/ui/template-slots";

export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  return tenantPageMetadata(tc, ctx.lang, { title: t(ui.plans, ctx.lang), description: ctx.lang === "ur" ? `${ctx.tenant.name} کے ممبرشپ پلانز اور فیس۔` : `Membership plans and pricing at ${ctx.tenant.name}.`, path: "/plans" });
}

export default async function PlansPage() {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  if (!ctx.category.modules.includes("gym")) notFound();
  const title = t(ui.plans, ctx.lang);
  // the subtitle of the home plans section (pack: "No hidden fees. Upgrade or pause any time."), so /plans and the home
  // heading say the same thing in both languages and a tenant's own wording reaches both. The /plans grids render no
  // subtitle of their own (heading without title, or `bare`), so it is not repeated.
  const subtitle = (ctx.sections.plans?.data as { subtitle?: LocalizedString } | undefined)?.subtitle ?? plansSection.defaults.subtitle;
  // the template's own plans grid when it has one (dark band, signature pill …), so /plans matches the home section
  const { Plans } = await templateSlots(ctx);
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(tc, [{ name: t(ui.home, ctx.lang), path: "/" }, { name: title, path: "/plans" }], tc.host, ctx.lang)} />
      <PageHero ctx={ctx} title={title} subtitle={t(subtitle, ctx.lang) || undefined} breadcrumbs={[{ label: title }]} variant="gradient" />
      {Plans ? <Plans ctx={ctx} /> : <PlansGrid ctx={ctx} heading={{ eyebrow: undefined, title: undefined }} className="pt-10" />}
      <FeaturesBlock ctx={ctx} variant="grid" className="bg-t-muted" />
      <FaqBlock ctx={ctx} take={6} />
      <PageCta ctx={ctx} />
    </>
  );
}
