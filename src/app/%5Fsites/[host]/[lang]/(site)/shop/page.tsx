import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { requireModulePage } from "@/modules/shared/module-gate";
import { ls, t, ui } from "@/lib/i18n";
import { getCategories, getProducts, type ProductPage } from "@/modules/ecommerce/queries";
import { salePercent } from "@/modules/ecommerce/pricing";
import { SALE_TAG, listingCanonical, pageLabel, pageOutOfRange, parseShopSearch, shopHref, type ShopSearch } from "@/modules/ecommerce/shop-params";
import { tagLabel } from "@/modules/ecommerce/ui/strings";
import { hasListingFilters, parseListingFilters, withListingFilters, type ListingFilterSearch } from "@/modules/ecommerce/ui/listing-filters";
import { ListingFilterBar } from "@/modules/ecommerce/ui/listing-filter-bar";
import { filterListing, loadListing, shopSubtitle, wantsFilterBar } from "./listing";
import { productTrackItem } from "@/modules/marketing/items";
import { ViewItemListTracker } from "@/modules/marketing/ui/trackers";
import { EcommerceProviders, CategoryChips, PageTitle, ProductGrid, ShopFilters, ShopPagination, sui } from "@/modules/ecommerce/ui";
import { categoryChildren } from "@/modules/ecommerce/ui/category-menu";

/** Reads `searchParams` (filters, pagination, pre-fill or an order token), so it renders per request; never ISR-cached. */
export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;
const saleTitle = ls("Sale", "سیل");

/**
 * Search results (`?q=`) are noindex, follow (thin, endless variants); sort and tag filters canonicalise to /shop;
 * later pages of the plain listing keep `?page=N` in the canonical and say "Page N" in the title and description.
 */
export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  const [ctx, tc, sp] = await Promise.all([getSiteContext(), requireTenant(), searchParams]);
  const { q, page, tags } = parseShopSearch(sp);
  const lang = ctx.lang;
  const paged = page > 1 ? ` · ${pageLabel(page, lang)}` : "";
  // made-to-order / stock / steel / price filters canonicalise to the plain listing, like tag filters
  const filtered = hasListingFilters(parseListingFilters(sp));
  return tenantPageMetadata(tc, lang, {
    title: `${t(ui.shop, lang)}${paged}`,
    description: `${shopSubtitle(tc, lang)}${paged ? ` ${pageLabel(page, lang)}.` : ""}`,
    path: filtered ? "/shop" : listingCanonical("/shop", { q, tags, page }),
    noIndex: q ? "follow" : undefined,
  });
}

type Search = ShopSearch & ListingFilterSearch;

export default async function ShopPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [ctx, tc, sp] = await Promise.all([getSiteContext(), requireTenant(), searchParams]);
  requireModulePage(ctx, "ecommerce");
  const { q, sort, page, tags, category } = parseShopSearch(sp);
  const isSale = tags.includes(SALE_TAG);
  const filters = parseListingFilters(sp);
  const filtered = hasListingFilters(filters);
  const withBar = wantsFilterBar(ctx.category.key, filtered);
  // `?tags=sale` lists discounted products (compare price above price, two columns) plus anything tagged with one of
  // `tags`; it and the made-to-order / stock / steel / price filters run over the whole listing (see loadListing).
  // Categories and products are read side by side (one round trip each, not one after the other).
  const [categories, listing] = await Promise.all([
    getCategories(ctx.tenant.id),
    isSale || withBar ? loadListing(ctx.tenant.id, isSale ? { q, sort } : { q, sort, tags }) : getProducts(ctx.tenant.id, { q, sort, page, tags, take: PAGE_SIZE }),
  ]);
  // `/shop?category=<slug>` → the category page (keeps search / sort / tags)
  if (category && categories.some((c) => c.slug === category)) redirect(withListingFilters(shopHref(`/shop/c/${category}`, { q, sort, tags }), filters));
  let result: ProductPage;
  let options: { mto: boolean; steels: { key: string; label: string; count: number }[] } | null = null;
  if (Array.isArray(listing)) {
    const all = isSale ? listing.filter((x) => !!salePercent(x.price, x.comparePrice) || x.tags.some((tag) => tags.includes(tag))) : listing;
    const out = filterListing(all, filters, page, PAGE_SIZE, ctx.lang);
    result = out.result;
    options = withBar ? out.options : null;
  } else {
    result = listing;
  }
  // a page past the last one is a 404 (noindex), not an empty listing served as 200
  if (pageOutOfRange(page, result.pageCount)) notFound();
  // a collection link (`?tags=eid`, `?tags=sale`) gets its own heading; several tags join as "Eid collection · Corporate gifts"
  const title = isSale ? t(saleTitle, ctx.lang) : tags.length ? tags.map((tag) => tagLabel(tag, ctx.lang)).join(" · ") : t(sui.shopTitle, ctx.lang);
  const isCollection = isSale || tags.length > 0;

  return (
    <EcommerceProviders ctx={ctx}>
      <JsonLd data={breadcrumbJsonLd(tc, [{ name: t(ui.home, ctx.lang), path: "/" }, { name: t(ui.shop, ctx.lang), path: "/shop" }], tc.host, ctx.lang)} />
      <PageTitle lang={ctx.lang}
        title={title}
        subtitle={shopSubtitle(tc, ctx.lang)}
        crumbs={isCollection ? [{ label: t(ui.home, ctx.lang), href: "/" }, { label: t(ui.shop, ctx.lang), href: "/shop" }, { label: title }] : [{ label: t(ui.home, ctx.lang), href: "/" }, { label: t(ui.shop, ctx.lang) }]}
      />
      <div className="t-container space-y-6 py-8 sm:py-10">
        {/* a store with a category tree shows its departments here (their sub-categories are on the department pages);
            a flat list is shown whole, as before */}
        <CategoryChips categories={categoryChildren(categories, null)} ctx={ctx} pageLevel />
        <ShopFilters ctx={{ lang: ctx.lang }} categories={categories} current={{ q, sort, category: null, tags, filters }} total={result.total} />
        {options ? <ListingFilterBar ctx={{ lang: ctx.lang }} basePath="/shop" current={{ q, sort, tags, filters }} options={options} /> : null}
        <ProductGrid products={result.items} ctx={ctx} showQuickAdd srHeading emptyText={filtered ? t(sui.noMatches, ctx.lang) : undefined} />
        <ViewItemListTracker listId={q ? "search" : isSale ? "sale" : tags.length ? `tags:${tags.join(",")}` : "shop"} listName={q ? "Search results" : isSale ? "Sale" : tags.length ? tags.join(", ") : "Shop"} items={result.items.map((p) => productTrackItem(p))} />
        <ShopPagination page={result.page} pageCount={result.pageCount} hrefFor={(p) => withListingFilters(shopHref("/shop", { q, sort, tags, page: p }), filters)} ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}
