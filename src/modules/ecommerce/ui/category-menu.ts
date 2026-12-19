/**
 * Category tree helpers for the storefront: the header mega menu, the category page's sub-category chips and the
 * breadcrumbs that follow the tree (Home › Shop › Swords › Katana). Pure and client-safe.
 *
 * Input is the storefront category list (getCategories: already without paused categories and their children);
 * `isActive: false` rows and orphans are dropped here too, so a raw list can never leak a paused branch.
 */
import { t, type Lang } from "@/lib/i18n";
import type { MegaMenuColumn } from "@/modules/shared/ui/header-nav";
import type { CategoryDTO } from "../types";
import { fmt, sui } from "./strings";

export type MenuCategory = Pick<CategoryDTO, "id" | "slug" | "name" | "imageUrl" | "parentId" | "productCount"> & { isActive?: boolean };

/** Categories reachable from the root through active parents only (input order kept). */
export function visibleCategories<C extends MenuCategory>(cats: C[]): C[] {
  const byId = new Map(cats.map((c) => [c.id, c]));
  const memo = new Map<string, boolean>();
  const visible = (c: C, seen: Set<string>): boolean => {
    const known = memo.get(c.id);
    if (known !== undefined) return known;
    let ok = c.isActive !== false;
    if (ok && c.parentId) {
      const parent = byId.get(c.parentId);
      // a missing parent (paused, so filtered out upstream) or a cycle hides the branch
      ok = !!parent && !seen.has(parent.id) && visible(parent, new Set(seen).add(c.id));
    }
    memo.set(c.id, ok);
    return ok;
  };
  return cats.filter((c) => visible(c, new Set()));
}

/** Direct children of `parentId` (null = top level), visible only, in input order. */
export function categoryChildren<C extends MenuCategory>(cats: C[], parentId: string | null): C[] {
  return visibleCategories(cats).filter((c) => (c.parentId ?? null) === parentId);
}

/** The chain root → `id` (inclusive); [] when the category is unknown or hidden. */
export function categoryTrail<C extends MenuCategory>(cats: C[], id: string | null | undefined): C[] {
  if (!id) return [];
  const vis = visibleCategories(cats);
  const byId = new Map(vis.map((c) => [c.id, c]));
  const out: C[] = [];
  const seen = new Set<string>();
  for (let c = byId.get(id); c && !seen.has(c.id); c = c.parentId ? byId.get(c.parentId) : undefined) {
    seen.add(c.id);
    out.unshift(c);
  }
  return out;
}

export interface CategoryMenuOptions {
  /** top-level slugs to show, in this order (default: every top-level category) */
  roots?: string[];
  /** leave out categories without products (default true) */
  hideEmpty?: boolean;
  /** most sub-category links per column (default 8) */
  maxLinks?: number;
}

/**
 * Mega-menu columns: one per top-level category (Swords / Knives / Accessories), each listing its sub-categories.
 * Hidden (paused) categories and their children never appear; empty ones are skipped unless `hideEmpty` is false.
 */
export function buildCategoryMenu(cats: MenuCategory[], lang: Lang, opts: CategoryMenuOptions = {}): MegaMenuColumn[] {
  const hideEmpty = opts.hideEmpty ?? true;
  const maxLinks = Math.max(1, opts.maxLinks ?? 8);
  const vis = visibleCategories(cats).filter((c) => !hideEmpty || c.productCount > 0);
  let roots = vis.filter((c) => !c.parentId);
  if (opts.roots?.length) {
    const want = opts.roots;
    roots = want.map((slug) => roots.find((c) => c.slug === slug)).filter((c): c is MenuCategory => !!c);
  }
  return roots.map((root) => {
    const label = t(root.name, lang);
    return {
      label,
      href: `/shop/c/${root.slug}`,
      allLabel: fmt(t(sui.allIn, lang), { name: label }),
      image: root.imageUrl,
      links: vis
        .filter((c) => c.parentId === root.id)
        .slice(0, maxLinks)
        .map((c) => ({ label: t(c.name, lang), href: `/shop/c/${c.slug}` })),
    };
  });
}
