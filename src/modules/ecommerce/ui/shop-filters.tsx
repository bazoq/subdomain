"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { ls, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { CategoryDTO, LangCtx } from "../types";
import { sui } from "./strings";
import { hasListingFilters, listingFilterParams, type ListingFilters } from "./listing-filters";

export type ShopSort = "featured" | "newest" | "price_asc" | "price_desc";

/** Singular of `sui.results` ("1 product", not "1 products"). */
const oneResult = ls("product", "پروڈکٹ");
/**
 * Name of the search landmark: a template's header search is a second `role="search"`, and two unnamed ones fail axe
 * landmark-unique (clothing-04 /shop).
 */
const searchName = ls("Search products", "مصنوعات تلاش کریں");

/**
 * Search / sort / category controls. Updates the URL (`?q=&sort=` on /shop or /shop/c/[slug]),
 * so the server page re-renders with the new query.
 */
export function ShopFilters({
  ctx,
  categories,
  current,
  basePath = "/shop",
  total,
  className,
}: {
  ctx: LangCtx;
  categories: CategoryDTO[];
  /** `tags` (e.g. the "Sale" collection's `?tags=sale`) is kept while searching / sorting */
  current: { q?: string; sort?: string; category?: string | null; tags?: string[]; filters?: ListingFilters };
  basePath?: string;
  /** result count to display */
  total?: number;
  className?: string;
}) {
  const router = useRouter();
  const lang = ctx.lang;
  const urlQ = current.q ?? "";
  const [q, setQ] = React.useState(urlQ);
  // the page keeps this component mounted across ?q= changes ("Clear filters", back/forward, a header search): the box
  // follows the URL's query (adjusted while rendering, not in an effect)
  const [shownQ, setShownQ] = React.useState(urlQ);
  if (shownQ !== urlQ) {
    setShownQ(urlQ);
    setQ(urlQ);
  }
  const sort = (current.sort as ShopSort) || "featured";

  function navigate(next: { q?: string; sort?: string; category?: string | null }) {
    const cat = next.category === undefined ? current.category : next.category;
    const params = new URLSearchParams();
    const qq = (next.q === undefined ? current.q : next.q)?.trim();
    const ss = next.sort === undefined ? sort : next.sort;
    if (qq) params.set("q", qq);
    if (ss && ss !== "featured") params.set("sort", ss);
    if (current.tags?.length) params.set("tags", current.tags.join(","));
    // the made-to-order / stock / steel / price filters (ListingFilterBar) stay on while searching and sorting
    for (const [k, v] of current.filters ? listingFilterParams(current.filters) : []) params.set(k, v);
    const path = cat ? `${basePath}/c/${cat}` : basePath;
    const qs = params.toString();
    router.push(qs ? `${path}?${qs}` : path);
  }

  const hasFilters = !!(current.q || (current.sort && current.sort !== "featured") || current.category || current.tags?.length || (current.filters && hasListingFilters(current.filters)));

  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-center", className)}>
      <form
        role="search"
        aria-label={t(searchName, lang)}
        className="relative flex-1"
        onSubmit={(e) => {
          e.preventDefault();
          navigate({ q });
        }}
      >
        <label htmlFor="shop-search" className="sr-only">
          {t(sui.searchPlaceholder, lang)}
        </label>
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-t-muted-fg" aria-hidden="true" />
        <input
          id="shop-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t(sui.searchPlaceholder, lang)}
          className="t-input ps-9 pe-3"
          enterKeyHint="search"
        />
      </form>
      {/* phones: two equal columns (category, sort; "Clear filters" on its own row); from sm a wrapping row */}
      <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
        {categories.length ? (
          <>
            <label htmlFor="shop-category" className="sr-only">
              {t(sui.category, lang)}
            </label>
            <select id="shop-category" value={current.category ?? ""} onChange={(e) => navigate({ category: e.target.value || null })} className="t-input w-full min-w-0 py-2 sm:w-auto sm:min-w-36">
              <option value="">{t(sui.allCategories, lang)}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {t(c.name, lang)}
                </option>
              ))}
            </select>
          </>
        ) : null}
        <label htmlFor="shop-sort" className="sr-only">
          {t(sui.sortBy, lang)}
        </label>
        <select id="shop-sort" value={sort} onChange={(e) => navigate({ sort: e.target.value })} className={cn("t-input w-full min-w-0 py-2 sm:w-auto sm:min-w-36", !categories.length && "col-span-2")}>
          <option value="featured">{t(sui.sortFeatured, lang)}</option>
          <option value="newest">{t(sui.sortNewest, lang)}</option>
          <option value="price_asc">{t(sui.sortPriceAsc, lang)}</option>
          <option value="price_desc">{t(sui.sortPriceDesc, lang)}</option>
        </select>
        {hasFilters ? (
          <button type="button" onClick={() => router.push(basePath)} className="col-span-2 inline-flex items-center gap-1 justify-self-start whitespace-nowrap text-sm text-t-muted-fg hover:text-t-fg">
            <X className="size-4" aria-hidden="true" /> {t(sui.clearFilters, lang)}
          </button>
        ) : null}
      </div>
      {typeof total === "number" ? (
        <p role="status" className="text-sm text-t-muted-fg sm:ms-auto">
          {total} {t(total === 1 ? oneResult : sui.results, lang)}
        </p>
      ) : null}
    </div>
  );
}
