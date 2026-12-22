import type { Metadata } from "next";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { requireModulePage } from "@/modules/shared/module-gate";
import { Container } from "@/templates/ui";
import { PageHero } from "@/modules/shared/ui/page-hero";
import { ls, t, ui } from "@/lib/i18n";
import { getJobs } from "@/modules/recruiting/queries";
import { JobFilters, JobList, CategoriesStrip, recruitingStrings as rs } from "@/modules/recruiting/ui";

/** Reads `searchParams` (filters, pagination, pre-fill or an order token), so it renders per request; never ISR-cached. */
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const jobsIntro = ls("Open positions in Pakistan and abroad. Apply online with your CV.", "پاکستان اور بیرونِ ملک دستیاب آسامیاں۔ اپنے سی وی کے ساتھ آن لائن درخواست دیں۔");

function str(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 120) ?? "";
}

export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  requireModulePage(ctx, "recruiting");
  return tenantPageMetadata(tc, ctx.lang, {
    title: t(rs.jobs, ctx.lang),
    description:
      ctx.lang === "ur"
        ? `${ctx.tenant.name} کی جانب سے پاکستان اور بیرون ملک تازہ ترین نوکریاں۔ اپنے سی وی کے ساتھ آن لائن درخواست دیں۔`
        : `Current job openings in Pakistan and overseas from ${ctx.tenant.name}. Apply online with your CV.`,
    path: "/jobs",
  });
}

export default async function JobsPage({ searchParams }: { searchParams: SearchParams }) {
  const [sp, ctx, tc] = await Promise.all([searchParams, getSiteContext(), requireTenant()]);
  requireModulePage(ctx, "recruiting");
  const filters = { q: str(sp.q), location: str(sp.location), type: str(sp.type), country: str(sp.country), department: str(sp.department) };
  const page = Math.max(1, Number.parseInt(str(sp.page) || "1", 10) || 1);
  const result = await getJobs(ctx.tenant.id, { ...filters, page });

  const title = t(rs.latestJobs, ctx.lang);
  // the same PageHero band as /services and /contact (templates switch it with data-page-hero on their layout)
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(tc, [{ name: t(ui.home, ctx.lang), path: "/" }, { name: t(rs.jobs, ctx.lang), path: "/jobs" }], tc.host, ctx.lang)} />
      <PageHero ctx={ctx} title={title} subtitle={t(jobsIntro, ctx.lang)} breadcrumbs={[{ label: t(rs.jobs, ctx.lang) }]} variant="gradient" />
      <Container className="py-10 sm:py-14">
        <CategoriesStrip ctx={ctx} className="mb-6" showTitle={false} />
        <JobFilters ctx={{ lang: ctx.lang }} facets={result.facets} current={filters} className="mb-8" />
        <JobList result={result} ctx={ctx} params={filters} />
      </Container>
    </>
  );
}
