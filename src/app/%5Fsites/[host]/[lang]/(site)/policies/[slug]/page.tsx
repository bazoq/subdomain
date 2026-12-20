import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { t, ui, type Lang } from "@/lib/i18n";
import { PageHero } from "@/modules/shared/ui/page-hero";
import { getShippingZones } from "@/modules/ecommerce/queries";
import { isPolicySlug, policyPath, policyShortTitle, type PolicySlug } from "@/modules/legal/meta";
import { enabledPolicies, resolveTenantPolicy } from "@/modules/legal/server";
import { PolicyDocument } from "@/modules/legal/ui/policy-document";

type Props = { params: Promise<{ slug: string }> };

/** ISR: rendered on its first visit per host + language, then cached until the tenant saves anything (nothing at build time). */
export function generateStaticParams() {
  return [];
}

const UPDATED: Record<Lang, string> = { en: "Last updated {date}", ur: "آخری ترمیم: {date}" };

/**
 * The store's policy for `slug`, with its live store details; null (→ 404) for an unknown slug, a policy the store
 * has switched off, or a tenant without the ecommerce module.
 */
async function load(slug: string) {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  if (!isPolicySlug(slug)) return null;
  const enabled = enabledPolicies(tc);
  if (!enabled.includes(slug)) return null;
  const zones = slug === "shipping" ? await getShippingZones(tc.tenant.id) : [];
  const policy = resolveTenantPolicy(tc, slug, ctx.lang, { hasZones: zones.length > 0 });
  return policy ? { ctx, tc, slug: slug as PolicySlug, enabled, zones, policy } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) return {};
  const { tc, ctx, policy } = data;
  return tenantPageMetadata(tc, ctx.lang, {
    title: policyShortTitle(data.slug, ctx.lang),
    description: policy.summary || undefined,
    path: policyPath(data.slug),
  });
}

export default async function PolicyPage({ params }: Props) {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) notFound();
  const { ctx, tc, policy, enabled, zones } = data;
  const updated = policy.effectiveDate ? UPDATED[ctx.lang].replace("{date}", policy.effectiveDate) : undefined;
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(tc, [{ name: t(ui.home, ctx.lang), path: "/" }, { name: policy.title, path: policyPath(data.slug) }], tc.host, ctx.lang)} />
      <PageHero
        ctx={ctx}
        title={policy.title}
        subtitle={updated}
        breadcrumbs={[{ label: policy.title }]}
        variant="simple"
        className="print:border-0 print:bg-transparent print:[&_nav]:hidden print:[&>div]:py-4"
      />
      <PolicyDocument policy={policy} enabled={enabled} zones={zones} />
    </>
  );
}
