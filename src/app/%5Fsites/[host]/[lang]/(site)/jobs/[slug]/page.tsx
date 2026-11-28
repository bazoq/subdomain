import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { requireModulePage } from "@/modules/shared/module-gate";
import { jobPostingJsonLd } from "@/modules/shared/jsonld";
import { Container } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { truncate } from "@/lib/utils";
import { getJob } from "@/modules/recruiting/queries";
import { JobDetail, recruitingStrings as rs } from "@/modules/recruiting/ui";
import { jobPlaceLabel, placeLabel } from "@/modules/recruiting/ui/job-card";

type Params = Promise<{ slug: string }>;

/** ISR: rendered on its first visit per host + language, then cached (nothing at build time). */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const [ctx, tc, { slug }] = await Promise.all([getSiteContext(), requireTenant(), params]);
  requireModulePage(ctx, "recruiting");
  const job = await getJob(ctx.tenant.id, slug);
  if (!job) return {};
  const title = t(job.title as LocalizedString, ctx.lang);
  let desc = t(job.description as LocalizedString, ctx.lang).replace(/\s+/g, " ").trim();
  // an Urdu description often keeps the stored English place ("… کو Lahore میں …"): use the Urdu city/country name
  if (ctx.lang === "ur" && desc) {
    for (const name of [job.location, job.country]) {
      const ur = name ? placeLabel(name, "ur") : "";
      if (name && ur !== name) desc = desc.split(name).join(ur);
    }
  }
  return tenantPageMetadata(tc, ctx.lang, {
    title,
    description: desc
      ? truncate(desc, 160)
      : ctx.lang === "ur"
        ? `${title}${job.company ? `، ${job.company}` : ""} — ${jobPlaceLabel(job, "ur")}۔ آن لائن درخواست دیں۔`
        : `${title}${job.company ? ` at ${job.company}` : ""} — ${jobPlaceLabel(job, "en")}. Apply online.`,
    path: `/jobs/${job.slug}`,
  });
}

export default async function JobPage({ params }: { params: Params }) {
  const [ctx, tc, { slug }] = await Promise.all([getSiteContext(), requireTenant(), params]);
  requireModulePage(ctx, "recruiting");
  const job = await getJob(ctx.tenant.id, slug);
  if (!job) notFound();
  const title = t(job.title as LocalizedString, ctx.lang);
  return (
    <Container className="py-10 sm:py-14">
      <JsonLd
        data={[
          jobPostingJsonLd(tc, job, ctx.lang),
          breadcrumbJsonLd(tc, [
            { name: t(ui.home, ctx.lang), path: "/" },
            { name: t(rs.jobs, ctx.lang), path: "/jobs" },
            { name: title, path: `/jobs/${job.slug}` },
          ]),
        ]}
      />
      <JobDetail job={job} ctx={ctx} />
    </Container>
  );
}
