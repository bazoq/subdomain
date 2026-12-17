import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { requireModulePage } from "@/modules/shared/module-gate";
import { ls, t, ui } from "@/lib/i18n";
import { getCategories, getProducts, type ProductPage, type ProductSort } from "@/modules/ecommerce/queries";
import { salePercent } from "@/modules/ecommerce/pricing";
import type { ProductDTO } from "@/modules/ecommerce/types";
import { SALE_TAG, listingCanonical, pageLabel, pageOutOfRange, parseShopSearch, shopHref, type ShopSearch } from "@/modules/ecommerce/shop-params";
import { tagLabel } from "@/modules/ecommerce/ui/strings";
import { productTrackItem } from "@/modules/marketing/items";
import { ViewItemListTracker } from "@/modules/marketing/ui/trackers";
import { EcommerceProviders, CategoryChips, PageTitle, ProductGrid, ShopFilters, ShopPagination, sui } from "@/modules/ecommerce/ui";

/** Reads `searchParams` (filters, pagination, pre-fill or an order token), so it renders per request; never ISR-cached. */
export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;
const saleTitle = ls("Sale", "سیل");

/**
 * Search results (`?q=`) are noindex, follow (thin, endless variants); sort and tag filters canonicalise to /shop;
 * later pages of the plain listing keep `?page=N` in the canonical and say "Page N" in the title and description.
 */
export async function generateMetadata({ searchParams }: { searchParams: Promise<ShopSearch> }): Promise<Metadata> {
  const [ctx, tc, sp] = await Promise.all([getSiteContext(), requireTenant(), searchParams]);
  const { q, page, tags } = parseShopSearch(sp);
  const lang = ctx.lang;
  const paged = page > 1 ? ` · ${pageLabel(page, lang)}` : "";
  return tenantPageMetadata(tc, lang, {
    title: `${t(ui.shop, lang)}${paged}`,
    description: `${t(sui.shopSubtitle, lang)}${paged ? ` ${pageLabel(page, lang)}.` : ""}`,
    path: listingCanonical("/shop", { q, tags, page }),
    noIndex: q ? "follow" : undefined,
  });
}

/**
 * `?tags=sale` (the packs' "Sale" collection) lists discounted products (compare price above price)
 * plus anything tagged with one of `tags`. "Discounted" compares two columns, so it is filtered here
 * over the full (search/sort-filtered) listing, then paginated. Store catalogues are small.
 */
async function getSaleProducts(tenantId: string, opts: { q?: string; sort: ProductSort; page: number; tags: string[] }): Promise<ProductPage> {
  const all: ProductDTO[] = [];
  for (let p = 1; p <= 20; p++) {
    const chunk = await getProducts(tenantId, { q: opts.q, sort: opts.sort, page: p, take: 60 });
    all.push(...chunk.items);
    if (p >= chunk.pageCount) break;
  }
  const items = all.filter((x) => !!salePercent(x.price, x.comparePrice) || x.tags.some((tag) => opts.tags.includes(tag)));
  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const page = Math.min(opts.page, pageCount);
  return { items: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: items.length, page, pageCount };
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<ShopSearch> }) {
  const [ctx, tc, sp] = await Promise.all([getSiteContext(), requireTenant(), searchParams]);
  requireModulePage(ctx, "ecommerce");
  const { q, sort, page, tags, category } = parseShopSearch(sp);
  const categories = await getCategories(ctx.tenant.id);
  // `/shop?category=<slug>` → the category page (keeps search / sort / tags)
  if (category && categories.some((c) => c.slug === category)) redirect(shopHref(`/shop/c/${category}`, { q, sort, tags }));
  const isSale = tags.includes(SALE_TAG);
  const result = isSale ? await getSaleProducts(ctx.tenant.id, { q, sort, page, tags }) : await getProducts(ctx.tenant.id, { q, sort, page, tags, take: PAGE_SIZE });
  // a page past the last one is a 404 (noindex), not an empty listing served as 200
  if (pageOutOfRange(page, result.pageCount)) notFound();
  // a collection link (`?tags=eid`, `?tags=sale`) gets its own heading; several tags join as "Eid collection · Corporate gifts"
  const title = isSale ? t(saleTitle, ctx.lang) : tags.length ? tags.map((tag) => tagLabel(tag, ctx.lang)).join(" · ") : t(sui.shopTitle, ctx.lang);
  const isCollection = isSale || tags.length > 0;

  return (
    <EcommerceProviders ctx={ctx}>
      <JsonLd data={breadcrumbJsonLd(tc, [{ name: t(ui.home, ctx.lang), path: "/" }, { name: t(ui.shop, ctx.lang), path: "/shop" }])} />
      <PageTitle lang={ctx.lang}
        title={title}
        subtitle={t(sui.shopSubtitle, ctx.lang)}
        crumbs={isCollection ? [{ label: t(ui.home, ctx.lang), href: "/" }, { label: t(ui.shop, ctx.lang), href: "/shop" }, { label: title }] : [{ label: t(ui.home, ctx.lang), href: "/" }, { label: t(ui.shop, ctx.lang) }]}
      />
      <div className="t-container space-y-6 py-8 sm:py-10">
        <CategoryChips categories={categories} ctx={ctx} pageLevel />
        <ShopFilters ctx={ctx} categories={categories} current={{ q, sort, category: null, tags }} total={result.total} />
        <ProductGrid products={result.items} ctx={ctx} showQuickAdd srHeading />
        <ViewItemListTracker listId={q ? "search" : isSale ? "sale" : tags.length ? `tags:${tags.join(",")}` : "shop"} listName={q ? "Search results" : isSale ? "Sale" : tags.length ? tags.join(", ") : "Shop"} items={result.items.map((p) => productTrackItem(p))} />
        <ShopPagination page={result.page} pageCount={result.pageCount} hrefFor={(p) => shopHref("/shop", { q, sort, tags, page: p })} ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}
