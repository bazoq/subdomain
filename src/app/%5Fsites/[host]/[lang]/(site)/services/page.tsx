import type { Metadata } from "next";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { Container } from "@/templates/ui";
import { t, ui } from "@/lib/i18n";
import { getServices } from "@/modules/shared/queries";
import { PageHero } from "@/modules/shared/ui/page-hero";
import { ServiceCard, serviceGridClass, serviceGridImageSizes, serviceGridItemClass } from "@/modules/shared/ui/services-block";
import { PageCta } from "@/modules/shared/ui/template-slots";
import { FaqBlock } from "@/modules/shared/ui/faq-block";
import { sitePlace } from "@/modules/shared/ui/contact-info";

function pageTitle(ctx: Awaited<ReturnType<typeof getSiteContext>>) {
  const k = ctx.category.key;
  if (k === "law") return t(ui.practiceAreas, ctx.lang);
  // a niche printer names its trade (printing-04 "Flex & Signboard Printing", the template's `businessType`, which the
  // home title uses too): "Printing services" read oddly for a signage house
  if (k === "printing") return t(ctx.template?.businessType, ctx.lang).trim() || (ctx.lang === "ur" ? "پرنٹنگ خدمات" : "Printing services");
  if (k === "travel") return ctx.lang === "ur" ? "ویزا اور دیگر خدمات" : "Visa & other services";
  return t(ui.services, ctx.lang);
}

export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  const title = pageTitle(ctx);
  const name = ctx.tenant.name;
  const city = sitePlace(ctx).city;
  return tenantPageMetadata(tc, ctx.lang, {
    title,
    description:
      ctx.lang === "ur"
        ? `${name}${city ? ` (${city})` : ""}: ${title} کی مکمل تفصیل۔`
        : `${title} offered by ${name}${city ? ` in ${city}` : ""}.`,
    path: "/services",
  });
}

export default async function ServicesPage() {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  const rows = await getServices(ctx.tenant.id, { take: 100 });
  const title = pageTitle(ctx);
  const isPrinting = ctx.category.key === "printing";
  const variant = isPrinting ? "image" : ctx.category.key === "law" ? "icon" : rows.some((r) => r.imageUrl) ? "image" : "icon";
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(tc, [{ name: t(ui.home, ctx.lang), path: "/" }, { name: title, path: "/services" }], tc.host, ctx.lang)} />
      <PageHero ctx={ctx} title={title} breadcrumbs={[{ label: title }]} variant="gradient" />
      <section className="py-14 sm:py-20">
        <Container>
          {/* cards are h3: keep the outline h1 → h2 → h3 without adding a visible heading */}
          <h2 className="sr-only">{ctx.lang === "ur" ? `تمام ${title}` : `All ${title.toLowerCase()}`}</h2>
          {rows.length === 0 ? (
            <p className="t-card px-6 py-16 text-center text-t-muted-fg">{ctx.lang === "ur" ? "ابھی کوئی سروس شامل نہیں کی گئی۔" : "No services have been added yet."}</p>
          ) : (
            <div className={serviceGridClass(rows.length)}>
              {rows.map((s) => (
                <ServiceCard key={s.id} ctx={ctx} service={s} variant={variant} showFeatures showPrice={ctx.category.key !== "law"} className={serviceGridItemClass(rows.length)} imageSizes={serviceGridImageSizes(rows.length)} />
              ))}
            </div>
          )}
        </Container>
      </section>
      <FaqBlock ctx={ctx} take={6} />
      <PageCta ctx={ctx} />
    </>
  );
}
