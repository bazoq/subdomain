import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { Container } from "@/templates/ui";
import { t, ui } from "@/lib/i18n";
import { PageHero } from "@/modules/shared/ui/page-hero";
import { ConsultationForm } from "@/modules/law/ui/consultation-form";
import { ContactInfo } from "@/modules/shared/ui/contact-info";
import { HoursTable } from "@/modules/shared/ui/hours-table";
import { WhyChooseUs } from "@/modules/law/ui/why-choose-us";
import { sectionData } from "@/modules/shared/ui/section-blocks";
import type { CtaData, FeaturesData, HeroData } from "@/modules/shared/ui/section-types";
import { ctaSection, featuresSection, heroSection } from "@/templates/shared/sections";
import type { SiteContext } from "@/templates/types";

/** Reads `searchParams` (filters, pagination, pre-fill or an order token), so it renders per request; never ISR-cached. */
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ area?: string }> };

/**
 * Page title in the site's own wording for its /consultation link (CTA band, then hero), e.g. law-04's "Book advisory
 * call"; the generic "Book a consultation" otherwise.
 */
function consultationTitle(ctx: SiteContext): string {
  const hero = sectionData<HeroData>(ctx, heroSection);
  const hit = [sectionData<CtaData>(ctx, ctaSection)?.cta, hero?.primaryCta, hero?.secondaryCta].find((l) => l?.href?.split(/[?#]/)[0] === "/consultation" && t(l.label, ctx.lang).trim());
  return hit ? t(hit.label, ctx.lang) : t(ui.bookConsultation, ctx.lang);
}

export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  const title = consultationTitle(ctx);
  const name = ctx.tenant.name;
  // the site's own call-to-action wording ("Book advisory call" on a corporate practice) and the page promise, not
  // a fixed "legal consultation" line. "One working day", as the law FAQ and contact copy promise (not 24 hours).
  const description =
    ctx.lang === "ur"
      ? `${name}: ${title}۔ اپنے معاملے کی تفصیل بتائیں، ہم ایک ورکنگ دن کے اندر آپ سے رابطہ کریں گے۔`
      : `${title} with ${name}: tell us about your matter and we will call you back within one working day.`;
  return tenantPageMetadata(tc, ctx.lang, { title, description, path: "/consultation" });
}

export default async function ConsultationPage({ searchParams }: Props) {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  if (!ctx.category.modules.includes("law")) notFound();
  const { area } = await searchParams;
  const ur = ctx.lang === "ur";
  const title = consultationTitle(ctx);
  // Columns follow the feature count so the last row has no orphan card (4 features in 3 columns left one).
  const featureCount = sectionData<FeaturesData>(ctx, featuresSection)?.items.length ?? 0;
  const whyColumns = featureCount % 4 === 0 ? 4 : featureCount % 3 === 0 ? 3 : featureCount === 2 ? 2 : 3;
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(tc, [{ name: t(ui.home, ctx.lang), path: "/" }, { name: title, path: "/consultation" }], tc.host, ctx.lang)} />
      <PageHero ctx={ctx} title={title} subtitle={ur ? "اپنے معاملے کی تفصیل بتائیں – ہم ایک ورکنگ دن کے اندر آپ سے رابطہ کریں گے۔" : "Tell us about your matter – we will call you back within one working day."} breadcrumbs={[{ label: title }]} variant="gradient" />
      <section className="py-14 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-5">
          <div className="t-card p-6 sm:p-8 lg:col-span-3">
            <ConsultationForm ctx={ctx} defaultPracticeArea={area} />
            <p className="mt-5 flex items-start gap-2 text-xs text-t-muted-fg">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-t-primary" />
              {ur ? "آپ کی معلومات مکمل طور پر خفیہ رکھی جائیں گی۔ فارم بھیجنے سے وکیل-موکل تعلق قائم نہیں ہوتا۔" : "Everything you share is strictly confidential. Submitting this form does not create an advocate–client relationship."}
            </p>
          </div>
          <div className="space-y-6 lg:col-span-2">
            <div className="t-card p-6">
              {/* h2: the first heading after the hero h1 (an h3 here skipped a level) */}
              <h2 className="font-heading mb-4 text-lg font-bold">{ur ? "دفتر" : "Our office"}</h2>
              <ContactInfo ctx={ctx} />
              {ctx.settings.hours.length ? <HoursTable ctx={ctx} compact className="mt-6" title={ur ? "اوقات کار" : "Office hours"} /> : null}
            </div>
          </div>
        </Container>
      </section>
      <WhyChooseUs ctx={ctx} variant="grid" columns={whyColumns} className="bg-t-muted" />
    </>
  );
}
