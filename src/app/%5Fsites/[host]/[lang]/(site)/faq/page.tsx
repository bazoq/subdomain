import type { Metadata } from "next";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { t, ui } from "@/lib/i18n";
import { getFaqs } from "@/modules/shared/queries";
import { faqPageJsonLd } from "@/modules/shared/jsonld";
import { PageHero } from "@/modules/shared/ui/page-hero";
import { FaqBlock } from "@/modules/shared/ui/faq-block";
import { PageCta } from "@/modules/shared/ui/template-slots";
import { Container } from "@/templates/ui";

export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  // ctx.tenant.name is the business name in the page language (Urdu name on Urdu pages when set)
  const description = ctx.lang === "ur" ? `${ctx.tenant.name} کے بارے میں اکثر پوچھے گئے سوالات اور ان کے جوابات۔` : `Frequently asked questions about ${ctx.tenant.name}, with answers.`;
  return tenantPageMetadata(tc, ctx.lang, { title: t(ui.faq, ctx.lang), description, path: "/faq" });
}

export default async function FaqPage() {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  const faqs = await getFaqs(ctx.tenant.id); // same cached call FaqBlock makes
  const title = ctx.lang === "ur" ? "اکثر پوچھے گئے سوالات" : "Frequently asked questions";
  const faqLd = faqPageJsonLd(faqs, ctx.lang);
  const crumbs = breadcrumbJsonLd(tc, [{ name: t(ui.home, ctx.lang), path: "/" }, { name: t(ui.faq, ctx.lang), path: "/faq" }]);
  return (
    <>
      <JsonLd data={faqLd ? [faqLd, crumbs] : crumbs} />
      <PageHero ctx={ctx} title={title} breadcrumbs={[{ label: t(ui.faq, ctx.lang) }]} variant="gradient" />
      <section className="py-14 sm:py-20">
        <Container className="max-w-3xl">
          <FaqBlock ctx={ctx} bare />
        </Container>
      </section>
      <PageCta ctx={ctx} />
    </>
  );
}
