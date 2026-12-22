import type { Metadata } from "next";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { requireModulePage } from "@/modules/shared/module-gate";
import { Container } from "@/templates/ui";
import { PageHero } from "@/modules/shared/ui/page-hero";
import { t, ui, type Lang } from "@/lib/i18n";
import { getDestinations, getPackages } from "@/modules/travel/queries";
import { isPackageKind, kindLabel } from "@/modules/travel/helpers";
import { PackageGrid, PackageSearch, PackageTabs, travelStrings as ts } from "@/modules/travel/ui";

/** Reads `searchParams` (filters, pagination, pre-fill or an order token), so it renders per request; never ISR-cached. */
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 120) ?? "";

/**
 * One line under the page title, also the meta description: fully in the page language. Neutral about the package
 * kinds (a honeymoon or corporate agency sells no Hajj packages); the kind tabs below list what is on offer.
 */
function intro(lang: Lang, name: string): string {
  return lang === "ur"
    ? `${name} کے تمام ٹریول پیکجز کی قیمتیں، تاریخیں اور شامل سہولیات ایک جگہ دیکھیں۔ آن لائن یا واٹس ایپ پر بک کریں۔`
    : // a name ending in "." ("Travel Co.") supplies the sentence period itself, never "Co.."
      `Compare prices, dates and inclusions of every travel package from ${name.replace(/\.+$/, "")}. Book online or on WhatsApp.`;
}

export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  requireModulePage(ctx, "travel");
  return tenantPageMetadata(tc, ctx.lang, {
    title: t(ts.packages, ctx.lang),
    description: intro(ctx.lang, ctx.tenant.name),
    path: "/packages",
  });
}

export default async function PackagesPage({ searchParams }: { searchParams: SearchParams }) {
  const [sp, ctx, tc] = await Promise.all([searchParams, getSiteContext(), requireTenant()]);
  requireModulePage(ctx, "travel");
  const filters = { kind: str(sp.kind).toUpperCase(), destination: str(sp.destination), q: str(sp.q) };
  const page = Math.max(1, Number.parseInt(str(sp.page) || "1", 10) || 1);
  const [result, destinations] = await Promise.all([getPackages(ctx.tenant.id, { ...filters, page }), getDestinations(ctx.tenant.id)]);
  const packages = t(ts.packages, ctx.lang);
  // The last crumb names the active package type ("Home › Packages › Umrah"), as the old eyebrow did.
  const crumbs = isPackageKind(filters.kind) ? [{ label: packages, href: "/packages" }, { label: kindLabel(filters.kind, ctx.lang, { plural: true }) }] : [{ label: packages }];
  const ldCrumbs = [
    { name: t(ui.home, ctx.lang), path: "/" },
    { name: packages, path: "/packages" },
    ...(isPackageKind(filters.kind) ? [{ name: kindLabel(filters.kind, ctx.lang, { plural: true }), path: `/packages?kind=${filters.kind}` }] : []),
  ];

  // the same PageHero band as /services, /gallery and /contact (templates switch it with data-page-hero on their layout)
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(tc, ldCrumbs, tc.host, ctx.lang)} />
      <PageHero ctx={ctx} title={t(ts.ourPackages, ctx.lang)} subtitle={intro(ctx.lang, ctx.tenant.name)} breadcrumbs={crumbs} variant="gradient" />
      <Container className="py-10 sm:py-14">
        <PackageSearch ctx={ctx} destinations={destinations} className="mb-6 max-w-none" />
        <PackageTabs ctx={{ lang: ctx.lang }} current={filters.kind} counts={result.kinds} params={{ destination: filters.destination, q: filters.q }} className="mb-8" />
        {/* The cards' titles are h3: an h2 between them and the page h1 keeps the outline whole (as on /properties) */}
        {result.items.length ? <h2 className="sr-only">{packages}</h2> : null}
        <PackageGrid result={result} ctx={ctx} params={filters} />
      </Container>
    </>
  );
}
