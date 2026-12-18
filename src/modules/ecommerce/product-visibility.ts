/**
 * Which products the storefront sells, as decided by their category. PURE (no DB): the one rule shared by the
 * storefront queries, checkout re-pricing, the sitemap and the marketing feeds.
 *
 * Pausing a category means "stop selling it": a product whose category is hidden (paused, or under a paused
 * ancestor — see visibleCategoryIds) is left out of listings, search, featured / related lists, the sitemap and the
 * feeds, its page 404s and checkout refuses it. Products without a category stay visible. The product's own
 * isActive flag still applies on top of this.
 */
import type { Prisma } from "@/generated/prisma/client";
import { visibleCategoryIds, type CategoryRowLike } from "./category-tree";

/** Columns visibleCategoryIds needs (select these when loading the tenant's categories). */
export const CATEGORY_VISIBILITY_SELECT = { id: true, parentId: true, sortOrder: true, isActive: true } as const;

/** Ids of the tenant's categories that are hidden from the storefront (paused or under a paused ancestor). */
export function hiddenCategoryIds(rows: readonly CategoryRowLike[]): string[] {
  const visible = visibleCategoryIds(rows);
  return rows.filter((r) => !visible.has(r.id)).map((r) => r.id);
}

/** True when a product with this category is on sale: no category, or a category that is not hidden. */
export function productCategoryVisible(categoryId: string | null | undefined, hidden: ReadonlySet<string>): boolean {
  return !categoryId || !hidden.has(categoryId);
}

/**
 * Prisma filter for the same rule, to put inside `AND: [...]`. `categoryId NOT IN (…)` alone would also drop
 * products without a category (NULL never matches NOT IN), hence the explicit `categoryId: null` branch.
 * Empty when nothing is hidden, so the common case adds nothing to the query.
 */
export function visibleProductWhere(hidden: readonly string[]): Prisma.ProductWhereInput {
  return hidden.length ? { OR: [{ categoryId: null }, { categoryId: { notIn: [...hidden] } }] } : {};
}
