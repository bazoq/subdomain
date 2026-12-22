import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { requireModulePage } from "@/modules/shared/module-gate";
import { Img } from "@/templates/ui";
import { t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getCategories, getCategoryBySlug, getProducts, type ProductPage } from "@/modules/ecommerce/queries";
import { listingCanonical, pageLabel, pageOutOfRange, parseShopSearch, shopHref, type ShopSearch } from "@/modules/ecommerce/shop-params";
import { categoryMetaDescription, categorySeoText, localizedField } from "@/modules/ecommerce/seo";
import { categoryChildren, categoryTrail } from "@/modules/ecommerce/ui/category-menu";
import { hasListingFilters, parseListingFilters, withListingFilters, type ListingFilterSearch } from "@/modules/ecommerce/ui/listing-filters";
import { ListingFilterBar } from "@/modules/ecommerce/ui/listing-filter-bar";
import { fmt } from "@/modules/ecommerce/ui/strings";
import { EcommerceProviders, CategoryChips, PageTitle, ProductGrid, ShopFilters, ShopPagination, sui } from "@/modules/ecommerce/ui";
import { productTrackItem } from "@/modules/marketing/items";
import { ViewItemListTracker } from "@/modules/marketing/ui/trackers";
import { filterListing, loadListing, wantsFilterBar } from "../../listing";

/** Reads `searchParams` (filters, pagination, pre-fill or an order token), so it renders per request; never ISR-cached. */
export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

type Params = { category: string };
type Search = ShopSearch & ListingFilterSearch;

/**
 * The category's own title / description (admin SEO fields or intro text) when set, else "<category> · Shop" and a
 * description naming the category and the store. Search is noindex, follow; sort and the listing filters never reach
 * the canonical; later pages keep `?page=N` and say "Page N".
 */
export async function generateMetadata({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Search> }): Promise<Metadata> {
  const [ctx, tc, { category }, sp] = await Promise.all([getSiteContext(), requireTenant(), params, searchParams]);
  // null for a paused category or one under a paused parent (the page 404s)
  const cat = await getCategoryBySlug(ctx.tenant.id, category);
  if (!cat) return {};
  const lang = ctx.lang;
  const { q, page } = parseShopSearch(sp);
  const own = categorySeoText(cat, lang);
  const paged = page > 1 ? ` · ${pageLabel(page, lang)}` : "";
  const description = categoryMetaDescription(tc, cat, lang);
  const base = `/shop/c/${cat.slug}`;
  return tenantPageMetadata(tc, lang, {
    title: `${own.title || `${t(cat.name, lang)} · ${t(ui.shop, lang)}`}${paged}`,
    description: paged ? `${pageLabel(page, lang)}: ${description}` : description,
    path: hasListingFilters(parseListingFilters(sp)) ? base : listingCanonical(base, { q, page }),
    image: cat.imageUrl,
    noIndex: q ? "follow" : undefined,
  });
}

export default async function ShopCategoryPage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Search> }) {
  const [ctx, tc, { category }, sp] = await Promise.all([getSiteContext(), requireTenant(), params, searchParams]);
  requireModulePage(ctx, "ecommerce");
  const lang = ctx.lang;
  const { q, sort, page } = parseShopSearch(sp);
  const filters = parseListingFilters(sp);
  const filtered = hasListingFilters(filters);
  const withBar = wantsFilterBar(ctx.category.key, filtered);
  // the category, the category tree and the products are read side by side (the listing of a missing or paused
  // category is empty, and the page 404s on `cat` below)
  const [cat, categories, listing] = await Promise.all([
    getCategoryBySlug(ctx.tenant.id, category),
    getCategories(ctx.tenant.id),
    withBar ? loadListing(ctx.tenant.id, { q, sort, categorySlug: category }) : getProducts(ctx.tenant.id, { categorySlug: category, q, sort, page, take: PAGE_SIZE }),
  ]);
  if (!cat) notFound();
  const base = `/shop/c/${cat.slug}`;
  let result: ProductPage;
  let options: { mto: boolean; steels: { key: string; label: string; count: number }[] } | null = null;
  if (Array.isArray(listing)) {
    const out = filterListing(listing, filters, page, PAGE_SIZE, lang);
    result = out.result;
    options = out.options;
  } else {
    result = listing;
  }
  // a page past the last one is a 404 (noindex), not an empty listing served as 200
  if (pageOutOfRange(page, result.pageCount)) notFound();

  // the tree: breadcrumbs Home › Shop › Swords › Katana; the top chips mark the branch's root; the sub-category row
  // lists this category's children, or its siblings when it is a leaf under a parent
  const trail = categoryTrail(categories, cat.id);
  const chain = trail.length ? trail : [cat];
  const root = chain[0];
  const parent = chain.length > 1 ? chain[chain.length - 2] : null;
  const children = categoryChildren(categories, cat.id).filter((c) => c.productCount > 0);
  const subRow = children.length ? { all: cat, items: children } : parent ? { all: parent, items: categoryChildren(categories, parent.id).filter((c) => c.productCount > 0) } : null;
  const crumbItems = [{ name: t(ui.home, lang), path: "/" }, { name: t(ui.shop, lang), path: "/shop" }, ...chain.map((c) => ({ name: t(c.name, lang), path: `/shop/c/${c.slug}` }))];
  const crumbs = crumbItems.map((c, i) => (i === crumbItems.length - 1 ? { label: c.name } : { label: c.name, href: c.path }));
  const name = t(cat.name, lang);
  // getCategoryBySlug also returns the intro text (typed as a plain CategoryDTO)
  const intro = localizedField((cat as { description?: unknown }).description, lang);
  const topLevel = categoryChildren(categories, null);
  // getCategories counts the products of the whole branch (a parent such as "Swords" has none of its own)
  const count = categories.find((c) => c.id === cat.id)?.productCount ?? cat.productCount;

  return (
    <EcommerceProviders ctx={ctx}>
      <JsonLd data={breadcrumbJsonLd(tc, crumbItems, tc.host, lang)} />
      {intro ? (
        // a category with an intro text gets the full header: photo, name, intro and product count
        <header className="relative isolate overflow-hidden border-b border-t-border bg-t-dark text-t-dark-fg">
          {cat.imageUrl ? (
            <Img src={cat.imageUrl} alt="" sizes="100vw" priority width={1600} height={600} className="absolute inset-0 -z-10 size-full object-cover opacity-45" />
          ) : null}
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-t-dark via-t-dark/70 to-t-dark/20" />
          <div className="t-container py-12 sm:py-16 lg:py-20">
            <nav aria-label={lang === "ur" ? "صفحے کا راستہ" : "Breadcrumb"} className="mb-4 flex flex-wrap items-center gap-1 text-xs text-t-dark-fg/75">
              {crumbs.map((c, i) => (
                <span key={i} className="inline-flex items-center gap-1">
                  {i > 0 ? <ChevronRight className="size-3 rtl:rotate-180" aria-hidden="true" /> : null}
                  {c.href ? (
                    <Link href={c.href} className="hover:text-t-dark-fg">
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="text-t-dark-fg">
                      {c.label}
                    </span>
                  )}
                </span>
              ))}
            </nav>
            <h1 className="font-heading text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-5xl">{name}</h1>
            <p className="mt-4 max-w-2xl text-base text-t-dark-fg/85 sm:text-lg">{intro}</p>
            <p className="mt-4 text-sm text-t-dark-fg/70">
              {count} {t(count === 1 ? sui.productOne : sui.results, lang)}
            </p>
          </div>
        </header>
      ) : (
        <PageTitle lang={lang} title={name} crumbs={crumbs} />
      )}
      <div className="t-container space-y-6 py-8 sm:py-10">
        <CategoryChips categories={topLevel} active={root.slug} ctx={ctx} pageLevel />
        {subRow && subRow.items.length ? (
          <nav aria-label={t(sui.subcategories, lang)} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            <SubChip href={`/shop/c/${subRow.all.slug}`} active={subRow.all.slug === cat.slug}>
              {fmt(t(sui.allIn, lang), { name: t(subRow.all.name, lang) })}
            </SubChip>
            {subRow.items.map((c) => (
              <SubChip key={c.id} href={`/shop/c/${c.slug}`} active={c.slug === cat.slug}>
                {/* the count keeps the chip's own colour (a 70% opacity fell below AA, e.g. white on the active chip's primary) */}
                {t(c.name, lang)} <span className="text-xs font-normal tabular-nums">{c.productCount}</span>
              </SubChip>
            ))}
          </nav>
        ) : null}
        <ShopFilters ctx={{ lang: ctx.lang }} categories={categories} current={{ q, sort, category: cat.slug, filters }} total={result.total} />
        {options ? <ListingFilterBar ctx={{ lang: ctx.lang }} basePath={base} current={{ q, sort, filters }} options={options} /> : null}
        <ProductGrid products={result.items} ctx={ctx} showQuickAdd srHeading emptyText={filtered || q ? t(sui.noMatches, lang) : undefined} />
        <ViewItemListTracker listId={`category:${cat.slug}`} listName={t(cat.name, "en") || cat.slug} items={result.items.map((p) => productTrackItem(p))} />
        <ShopPagination page={result.page} pageCount={result.pageCount} hrefFor={(p) => withListingFilters(shopHref(base, { q, sort, page: p }), filters)} ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

function SubChip({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1 text-sm transition",
        active ? "border-t-primary text-t-primary" : "border-t-border text-t-muted-fg hover:border-t-primary hover:text-t-fg",
      )}
    >
      {children}
    </Link>
  );
}
