import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { requireModulePage } from "@/modules/shared/module-gate";
import { t, ui } from "@/lib/i18n";
import { getCategories, getCategoryBySlug, getProducts } from "@/modules/ecommerce/queries";
import { listingCanonical, pageLabel, pageOutOfRange, parseShopSearch, shopHref, type ShopSearch } from "@/modules/ecommerce/shop-params";
import { categoryMetaDescription, categorySeoText } from "@/modules/ecommerce/seo";
import { EcommerceProviders, CategoryChips, PageTitle, ProductGrid, ShopFilters, ShopPagination } from "@/modules/ecommerce/ui";
import { productTrackItem } from "@/modules/marketing/items";
import { ViewItemListTracker } from "@/modules/marketing/ui/trackers";

/** Reads `searchParams` (filters, pagination, pre-fill or an order token), so it renders per request; never ISR-cached. */
export const dynamic = "force-dynamic";

type Params = { category: string };
type Search = ShopSearch;

/**
 * The category's own title / description (admin SEO fields or intro text) when set, else "<category> · Shop" and a
 * description naming the category and the store. Search is noindex, follow; sort never reaches the canonical; later
 * pages keep `?page=N` and say "Page N".
 */
export async function generateMetadata({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Search> }): Promise<Metadata> {
  const [ctx, tc, { category }, sp] = await Promise.all([getSiteContext(), requireTenant(), params, searchParams]);
  const cat = await getCategoryBySlug(ctx.tenant.id, category);
  if (!cat) return {};
  const lang = ctx.lang;
  const { q, page } = parseShopSearch(sp);
  const own = categorySeoText(cat, lang);
  const paged = page > 1 ? ` · ${pageLabel(page, lang)}` : "";
  const description = categoryMetaDescription(tc, cat, lang);
  return tenantPageMetadata(tc, lang, {
    title: `${own.title || `${t(cat.name, lang)} · ${t(ui.shop, lang)}`}${paged}`,
    description: paged ? `${pageLabel(page, lang)}: ${description}` : description,
    path: listingCanonical(`/shop/c/${cat.slug}`, { q, page }),
    image: cat.imageUrl,
    noIndex: q ? "follow" : undefined,
  });
}

export default async function ShopCategoryPage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Search> }) {
  const [ctx, tc, { category }, sp] = await Promise.all([getSiteContext(), requireTenant(), params, searchParams]);
  requireModulePage(ctx, "ecommerce");
  const cat = await getCategoryBySlug(ctx.tenant.id, category);
  if (!cat) notFound();
  const { q, sort, page } = parseShopSearch(sp);
  const [categories, result] = await Promise.all([getCategories(ctx.tenant.id), getProducts(ctx.tenant.id, { categorySlug: cat.slug, q, sort, page, take: 24 })]);
  const base = `/shop/c/${cat.slug}`;
  // a page past the last one is a 404 (noindex), not an empty listing served as 200
  if (pageOutOfRange(page, result.pageCount)) notFound();

  return (
    <EcommerceProviders ctx={ctx}>
      <JsonLd data={breadcrumbJsonLd(tc, [{ name: t(ui.home, ctx.lang), path: "/" }, { name: t(ui.shop, ctx.lang), path: "/shop" }, { name: t(cat.name, ctx.lang), path: base }])} />
      <PageTitle lang={ctx.lang}
        title={t(cat.name, ctx.lang)}
        crumbs={[{ label: t(ui.home, ctx.lang), href: "/" }, { label: t(ui.shop, ctx.lang), href: "/shop" }, { label: t(cat.name, ctx.lang) }]}
      />
      <div className="t-container space-y-6 py-8 sm:py-10">
        <CategoryChips categories={categories} active={cat.slug} ctx={ctx} pageLevel />
        <ShopFilters ctx={ctx} categories={categories} current={{ q, sort, category: cat.slug }} total={result.total} />
        <ProductGrid products={result.items} ctx={ctx} showQuickAdd srHeading />
        <ViewItemListTracker listId={`category:${cat.slug}`} listName={t(cat.name, "en") || cat.slug} items={result.items.map((p) => productTrackItem(p))} />
        <ShopPagination page={result.page} pageCount={result.pageCount} hrefFor={(p) => shopHref(base, { q, sort, page: p })} ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}
