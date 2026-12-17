import type { ProductSort } from "./queries";
import type { Lang } from "@/lib/i18n";

/**
 * Helpers shared by the /shop and /shop/c/[category] pages for reading and building
 * `?q=&sort=&page=&tags=&category=`. `tags` is a comma list (links like the "Sale" collection
 * use `/shop?tags=sale`); `category` is a slug, honoured on /shop only.
 */
export type ShopSearch = { q?: string | string[]; sort?: string | string[]; page?: string | string[]; tags?: string | string[]; category?: string | string[] };

const SORTS: ProductSort[] = ["featured", "newest", "price_asc", "price_desc"];

/** The tag that also matches every discounted product (compare price above price), tagged or not. */
export const SALE_TAG = "sale";

/**
 * Highest page number a listing URL may ask for. Far beyond any real catalogue (24 per page), and small enough that
 * the OFFSET it implies stays a plain integer (`?page=1e15` used to overflow into an HTTP 500). Pages past the last
 * real one are answered with a 404 by the pages (see `pageOutOfRange`).
 */
export const MAX_PAGE = 10_000;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

/**
 * `?page=`: a positive whole number up to MAX_PAGE (larger values are clamped to it, so they 404 as out of range);
 * anything else (missing, "0", "-3", "2.5", "abc", "1e9") is page 1.
 */
export function parsePage(raw: string | string[] | undefined): number {
  const v = first(raw)?.trim() ?? "";
  if (!/^\d{1,12}$/.test(v)) return 1;
  const n = Number(v);
  return n < 1 ? 1 : Math.min(n, MAX_PAGE);
}

/** A requested page past the last page of a listing (a listing always has at least page 1, even when empty). */
export function pageOutOfRange(page: number, pageCount: number): boolean {
  return page > Math.max(1, pageCount);
}

export function parseShopSearch(sp: ShopSearch): { q?: string; sort: ProductSort; page: number; tags: string[]; category?: string } {
  const rawSort = first(sp.sort);
  const sort = SORTS.includes(rawSort as ProductSort) ? (rawSort as ProductSort) : "featured";
  const page = parsePage(sp.page);
  const rawTags = Array.isArray(sp.tags) ? sp.tags.join(",") : (sp.tags ?? "");
  const tags = Array.from(new Set(rawTags.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean))).slice(0, 10);
  const category = first(sp.category)?.trim().toLowerCase() || undefined;
  return { q: first(sp.q)?.trim() || undefined, sort, page, tags, category };
}

/** "Page 2" / "صفحہ 2" for listing titles and descriptions past the first page. */
export function pageLabel(page: number, lang: Lang): string {
  return lang === "ur" ? `صفحہ ${page}` : `Page ${page}`;
}

/**
 * Canonical path of a listing: search, sort and tag filters never appear in it (they point at the plain listing);
 * the page number does, so each page of the plain listing is its own indexable URL.
 */
export function listingCanonical(base: string, opts: { q?: string; tags?: string[]; page: number }): string {
  return opts.q || opts.tags?.length ? base : shopHref(base, { page: opts.page });
}

export function shopHref(base: string, opts: { q?: string; sort?: ProductSort; page?: number; tags?: string[] }): string {
  const p = new URLSearchParams();
  if (opts.q) p.set("q", opts.q);
  if (opts.sort && opts.sort !== "featured") p.set("sort", opts.sort);
  if (opts.tags?.length) p.set("tags", opts.tags.join(","));
  if (opts.page && opts.page > 1) p.set("page", String(opts.page));
  const qs = p.toString();
  return qs ? `${base}?${qs}` : base;
}
