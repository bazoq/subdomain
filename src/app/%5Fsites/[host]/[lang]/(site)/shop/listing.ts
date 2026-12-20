import "server-only";
import { t, type Lang } from "@/lib/i18n";
import type { TenantContext } from "@/server/tenant";
import { enabledManualMethods } from "@/server/payments/settings";
import { getListingProducts, type ProductPage, type ProductSort } from "@/modules/ecommerce/queries";
import type { ProductDTO } from "@/modules/ecommerce/types";
import { applyListingFilters, steelOptions, type ListingFilters } from "@/modules/ecommerce/ui/listing-filters";
import { sui } from "@/modules/ecommerce/ui/strings";

/**
 * Shared by /shop and /shop/c/[slug]. Filters that compare columns or read the specs (sale, made to order, stock,
 * steel, price) run here over the whole search/sort-filtered listing, then it is paginated. Store catalogues are
 * small; the listing is read in one query (getListingProducts, at most LISTING_MAX rows).
 */
export function loadListing(tenantId: string, opts: { q?: string; sort: ProductSort; categorySlug?: string; tags?: string[] }): Promise<ProductDTO[]> {
  return getListingProducts(tenantId, { q: opts.q, sort: opts.sort, categorySlug: opts.categorySlug, tags: opts.tags });
}

/** One page of `items` (a page past the last is clamped; the pages 404 it by the requested page). */
export function paginate(items: ProductDTO[], page: number, size: number): ProductPage {
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const p = Math.min(page, pageCount);
  return { items: items.slice((p - 1) * size, p * size), total: items.length, page: p, pageCount };
}

/** Blade stores get the made-to-order / stock / steel / price bar on every listing; others only once filtered by URL. */
export function wantsFilterBar(category: string, filtered: boolean): boolean {
  return category === "blades" || filtered;
}

/** The filter bar's options from the unfiltered listing, and the filtered page. */
export function filterListing(items: ProductDTO[], filters: ListingFilters, page: number, size: number, lang: Lang) {
  return {
    options: { mto: items.some((p) => p.madeToOrder), steels: steelOptions(items, lang) },
    result: paginate(applyListingFilters(items, filters), page, size),
  };
}

/** "…order with cash on delivery" only when COD is the store's only way to pay; otherwise "COD on eligible items". */
export function shopSubtitle(tc: Pick<TenantContext, "settings">, lang: Lang): string {
  const prepay = enabledManualMethods(tc.settings.payments).length > 0;
  return t(prepay ? sui.shopSubtitleMixed : sui.shopSubtitle, lang);
}
