import type { Metadata } from "next";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { requireModulePage } from "@/modules/shared/module-gate";
import { Container } from "@/templates/ui";
import { ls, t, ui, type Lang } from "@/lib/i18n";
import { getProperties } from "@/modules/realestate/queries";
import { PropertyGrid, PropertySearch, realestateStrings as rs } from "@/modules/realestate/ui";

/** Reads `searchParams` (filters, pagination, pre-fill or an order token), so it renders per request; never ISR-cached. */
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 120) ?? "";
const num = (v: string) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

/** Page heading: follows the Buy/Rent filter so it never says "All listings" while one is active. */
const headings = {
  SALE: ls("Properties for sale", "برائے فروخت پراپرٹیز"),
  RENT: ls("Properties for rent", "کرائے کی پراپرٹیز"),
} as const;

type Purpose = "SALE" | "RENT" | "";
const purposeOf = (v: string): Purpose => (v === "SALE" || v === "RENT" ? v : "");

/** Follows the Buy/Rent filter like the h1 (plots are sold, not rented). */
function metaDescription(name: string, lang: Lang, purpose: Purpose): string {
  if (lang === "ur") {
    const what = purpose === "RENT" ? "کرائے کے لیے گھر، فلیٹ اور کمرشل پراپرٹی" : purpose === "SALE" ? "فروخت کے لیے گھر، فلیٹ، پلاٹ اور کمرشل پراپرٹی" : "فروخت اور کرائے کے لیے گھر، فلیٹ، پلاٹ اور کمرشل پراپرٹی";
    return `${name} کی تصدیق شدہ لسٹنگز دیکھیں: ${what}۔`;
  }
  const what = purpose === "RENT" ? "Houses, flats and commercial property for rent" : purpose === "SALE" ? "Houses, flats, plots and commercial property for sale" : "Houses, flats, plots and commercial property for sale and rent";
  return `${what} — browse verified listings from ${name}.`;
}

/** Listing cards are h3: a visually hidden h2 keeps the outline h1 → h2 → h3. */
const listingsHeading = ls("Listings", "لسٹنگز");

/**
 * The title, description and canonical follow `?purpose=` like the h1 ("Properties for rent" is its own landing
 * page). The page already renders per request (searchParams), so reading them here costs no caching.
 */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const [ctx, tc, sp] = await Promise.all([getSiteContext(), requireTenant(), searchParams]);
  requireModulePage(ctx, "realestate");
  const purpose = purposeOf(str(sp.purpose).toUpperCase());
  return tenantPageMetadata(tc, ctx.lang, {
    title: t(purpose ? headings[purpose] : rs.properties, ctx.lang),
    description: metaDescription(ctx.tenant.name, ctx.lang, purpose),
    path: purpose ? `/properties?purpose=${purpose}` : "/properties",
  });
}

export default async function PropertiesPage({ searchParams }: { searchParams: SearchParams }) {
  const [sp, ctx, tc] = await Promise.all([searchParams, getSiteContext(), requireTenant()]);
  requireModulePage(ctx, "realestate");
  const current = {
    purpose: str(sp.purpose).toUpperCase(),
    type: str(sp.type).toUpperCase(),
    city: str(sp.city),
    minPrice: str(sp.minPrice),
    maxPrice: str(sp.maxPrice),
    bedrooms: str(sp.bedrooms),
    q: str(sp.q),
    sort: str(sp.sort),
  };
  const purpose = purposeOf(current.purpose);
  const heading = purpose ? headings[purpose] : rs.allListings;
  const page = Math.max(1, Number.parseInt(str(sp.page) || "1", 10) || 1);
  const result = await getProperties(ctx.tenant.id, {
    ...current,
    minPrice: num(current.minPrice),
    maxPrice: num(current.maxPrice),
    bedrooms: num(current.bedrooms),
    page,
  });

  // Home › Properties (› Properties for sale / rent, the purpose landing page), as on the property pages
  const crumbs = [
    { name: t(ui.home, ctx.lang), path: "/" },
    { name: t(rs.properties, ctx.lang), path: "/properties" },
    ...(purpose ? [{ name: t(headings[purpose], ctx.lang), path: `/properties?purpose=${purpose}` }] : []),
  ];

  return (
    <Container className="py-10 sm:py-14">
      <JsonLd data={breadcrumbJsonLd(tc, crumbs, tc.host, ctx.lang)} />
      <header className="mb-6 max-w-2xl">
        {/* rtl:mb-2 — the Latin tenant name otherwise touches the tall Nastaliq ascenders of the h1 */}
        <span className="t-eyebrow rtl:mb-2">{ctx.tenant.name}</span>
        <h1 className="font-heading mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{t(heading, ctx.lang)}</h1>
      </header>
      <PropertySearch ctx={{ lang: ctx.lang }} cities={result.facets.cities} current={current} defaultPurpose="" className="mb-8" />
      <h2 className="sr-only">{t(listingsHeading, ctx.lang)}</h2>
      <PropertyGrid result={result} ctx={ctx} params={current} />
    </Container>
  );
}
