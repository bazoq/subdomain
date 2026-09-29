import type { ProductSort } from "./queries";

/**
 * Helpers shared by the /shop and /shop/c/[category] pages for reading and building
 * `?q=&sort=&page=&tags=&category=`. `tags` is a comma list (links like the "Sale" collection
 * use `/shop?tags=sale`); `category` is a slug, honoured on /shop only.
 */
export type ShopSearch = { q?: string; sort?: string; page?: string; tags?: string | string[]; category?: string };

const SORTS: ProductSort[] = ["featured", "newest", "price_asc", "price_desc"];

/** The tag that also matches every discounted product (compare price above price), tagged or not. */
export const SALE_TAG = "sale";

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export function parseShopSearch(sp: ShopSearch): { q?: string; sort: ProductSort; page: number; tags: string[]; category?: string } {
  const sort = SORTS.includes(sp.sort as ProductSort) ? (sp.sort as ProductSort) : "featured";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const rawTags = Array.isArray(sp.tags) ? sp.tags.join(",") : (sp.tags ?? "");
  const tags = Array.from(new Set(rawTags.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean))).slice(0, 10);
  const category = first(sp.category)?.trim().toLowerCase() || undefined;
  return { q: sp.q?.trim() || undefined, sort, page, tags, category };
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
