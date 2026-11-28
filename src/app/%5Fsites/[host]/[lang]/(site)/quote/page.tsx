import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteContext, requireTenant } from "@/server/site";
import { tenantPageMetadata } from "@/server/site-seo";
import { Container } from "@/templates/ui";
import { t, ls } from "@/lib/i18n";
import { PageHero } from "@/modules/shared/ui/page-hero";
import { QuoteForm } from "@/modules/printing/ui/quote-form";
import { PriceEstimator } from "@/modules/printing/ui/price-estimator";
import { HowItWorks } from "@/modules/printing/ui/how-it-works";
import { ContactInfo } from "@/modules/shared/ui/contact-info";

/** Reads `searchParams` (filters, pagination, pre-fill or an order token), so it renders per request; never ISR-cached. */
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ service?: string; qty?: string }> };

/** Matches the printing nav/CTA label "کوٹ حاصل کریں" (the shared `ui.getQuote` Urdu is "قیمت معلوم کریں"). */
const QUOTE_TITLE = ls("Get a quote", "کوٹ حاصل کریں");

export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  return tenantPageMetadata(tc, ctx.lang, { title: t(QUOTE_TITLE, ctx.lang), description: ctx.lang === "ur" ? `${ctx.tenant.name} سے پرنٹنگ کی قیمت معلوم کریں۔ اپنا ڈیزائن اپ لوڈ کریں اور واٹس ایپ پر قیمت حاصل کریں۔` : `Request a printing quote from ${ctx.tenant.name}. Upload your design and get a price on WhatsApp.`, path: "/quote" });
}

export default async function QuotePage({ searchParams }: Props) {
  const ctx = await getSiteContext();
  if (!ctx.category.modules.includes("printing")) notFound();
  // ?service= accepts a service id (service detail CTA, estimator) or slug; ?qty= comes from the price estimator.
  const { service, qty } = await searchParams;
  const qtyNum = Number(qty);
  const defaultQty = Number.isInteger(qtyNum) && qtyNum > 0 && qtyNum <= 10_000_000 ? qtyNum : undefined;
  const ur = ctx.lang === "ur";
  const title = t(QUOTE_TITLE, ctx.lang);
  return (
    <>
      <PageHero ctx={ctx} title={title} subtitle={ur ? "اپنی ضرورت بتائیں اور ڈیزائن اپ لوڈ کریں – قیمت چند گھنٹوں میں۔" : "Tell us what you need and upload your artwork – we reply with a price within hours."} breadcrumbs={[{ label: title }]} variant="gradient" />
      <section className="py-14 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-5">
          <div className="t-card p-6 sm:p-8 lg:col-span-3">
            <QuoteForm ctx={ctx} defaultServiceId={service} defaultQty={defaultQty} />
          </div>
          <div className="space-y-6 lg:col-span-2">
            <PriceEstimator ctx={ctx} />
            <div className="t-card p-6">
              <h3 className="font-heading mb-4 text-lg font-bold">{ur ? "یا براہ راست رابطہ کریں" : "Or talk to us directly"}</h3>
              <ContactInfo ctx={ctx} />
            </div>
          </div>
        </Container>
      </section>
      <HowItWorks ctx={ctx} className="bg-t-muted" />
    </>
  );
}
