/**
 * Product category tree helpers. PURE (no DB): used by the admin categories page / actions (C4) and by the storefront
 * queries, so "a paused category hides its whole branch" means the same thing everywhere.
 *
 * Rules:
 *  - A category is VISIBLE on the storefront when it and every ancestor are active (isActive = true).
 *  - Nesting is limited to MAX_CATEGORY_DEPTH levels (top level = depth 0), so menus and breadcrumbs stay usable.
 *  - Cycles (A → B → A, only possible through bad data) are tolerated: each walk stops at the first repeated id.
 */

export const MAX_CATEGORY_DEPTH = 3;

export interface CategoryRowLike {
  id: string;
  parentId: string | null;
  sortOrder: number;
  isActive?: boolean;
}

/** id → row lookup */
function byId<T extends CategoryRowLike>(rows: readonly T[]): Map<string, T> {
  return new Map(rows.map((r) => [r.id, r]));
}

/** Ancestor ids of `id`, nearest first (cycle-safe; unknown parents end the walk). */
export function ancestorIds(rows: readonly CategoryRowLike[], id: string): string[] {
  const map = byId(rows);
  const out: string[] = [];
  const seen = new Set<string>([id]);
  let cur = map.get(id)?.parentId ?? null;
  while (cur && !seen.has(cur) && map.has(cur)) {
    out.push(cur);
    seen.add(cur);
    cur = map.get(cur)?.parentId ?? null;
  }
  return out;
}

/** Every category below `id` (children, grandchildren …). */
export function descendantIds(rows: readonly CategoryRowLike[], id: string): Set<string> {
  const kids = new Map<string, string[]>();
  for (const r of rows) if (r.parentId) kids.set(r.parentId, [...(kids.get(r.parentId) ?? []), r.id]);
  const out = new Set<string>();
  const stack = [...(kids.get(id) ?? [])];
  while (stack.length) {
    const c = stack.pop() as string;
    if (c === id || out.has(c)) continue;
    out.add(c);
    stack.push(...(kids.get(c) ?? []));
  }
  return out;
}

/** Depth of a category (0 = top level). */
export function categoryDepth(rows: readonly CategoryRowLike[], id: string): number {
  return ancestorIds(rows, id).length;
}

/** Height of the subtree under `id` (0 = no children). */
export function subtreeHeight(rows: readonly CategoryRowLike[], id: string): number {
  const kids = rows.filter((r) => r.parentId === id);
  if (!kids.length) return 0;
  const seen = new Set<string>([id]);
  const walk = (cid: string): number => {
    if (seen.has(cid)) return 0;
    seen.add(cid);
    const ch = rows.filter((r) => r.parentId === cid);
    return ch.length ? 1 + Math.max(...ch.map((c) => walk(c.id))) : 0;
  };
  return 1 + Math.max(...kids.map((k) => walk(k.id)));
}

/**
 * Why `parentId` cannot be the parent of category `id` (null = allowed). `id` is null for a new category.
 * Checks: self, own descendant (would make a loop), unknown parent, depth limit (including the moved subtree).
 */
export function parentProblem(rows: readonly CategoryRowLike[], id: string | null, parentId: string | null): string | null {
  if (!parentId) return null;
  if (id && parentId === id) return "A category cannot be its own parent.";
  if (!rows.some((r) => r.id === parentId)) return "Parent category not found.";
  if (id && descendantIds(rows, id).has(parentId)) return "Cannot move a category under one of its own sub-categories.";
  const depth = categoryDepth(rows, parentId) + 1 + (id ? subtreeHeight(rows, id) : 0);
  if (depth > MAX_CATEGORY_DEPTH - 1) return `Categories can be nested at most ${MAX_CATEGORY_DEPTH} levels deep.`;
  return null;
}

/** Ids of the categories shown on the storefront: active, with every ancestor active. */
export function visibleCategoryIds(rows: readonly CategoryRowLike[]): Set<string> {
  const map = byId(rows);
  const out = new Set<string>();
  for (const r of rows) {
    if (r.isActive === false) continue;
    if (ancestorIds(rows, r.id).every((a) => map.get(a)?.isActive !== false)) out.add(r.id);
  }
  return out;
}

export type TreeRow<T> = T & { depth: number; childCount: number; index: number; siblings: number };

/**
 * Rows in display order: each category followed by its children (sortOrder, then id), depth-first. Rows whose parent
 * is missing are shown at the top level. Every row carries its depth, child count and position among its siblings.
 */
export function flattenCategoryTree<T extends CategoryRowLike>(rows: readonly T[]): TreeRow<T>[] {
  const ids = new Set(rows.map((r) => r.id));
  const sorted = [...rows].sort((a, b) => a.sortOrder - b.sortOrder || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const childrenOf = (pid: string | null) => sorted.filter((r) => (pid === null ? !r.parentId || !ids.has(r.parentId) : r.parentId === pid));
  const out: TreeRow<T>[] = [];
  const seen = new Set<string>();
  const walk = (pid: string | null, depth: number) => {
    const kids = childrenOf(pid).filter((k) => !seen.has(k.id));
    kids.forEach((k, index) => {
      seen.add(k.id);
      out.push({ ...k, depth, childCount: sorted.filter((r) => r.parentId === k.id).length, index, siblings: kids.length });
      walk(k.id, depth + 1);
    });
  };
  walk(null, 0);
  // anything left belongs to a cycle: list it at the top level so the admin can repair it
  for (const r of sorted) if (!seen.has(r.id)) out.push({ ...r, depth: 0, childCount: 0, index: 0, siblings: 1 });
  return out;
}

/** "Swords › Katana" style label for selects (ancestor names first). */
export function categoryPath<T extends CategoryRowLike>(rows: readonly T[], id: string, name: (row: T) => string): string {
  const map = byId(rows);
  const self = map.get(id);
  if (!self) return "";
  return [...ancestorIds(rows, id).reverse().map((a) => name(map.get(a) as T)), name(self)].join(" › ");
}

/**
 * New sortOrder values after moving `id` one place up / down among its siblings: the siblings are renumbered 0..n-1 in
 * display order, then `id` swaps with its neighbour. Returns only the rows whose value changes (empty at the edges).
 */
export function reorderSiblings(rows: readonly CategoryRowLike[], id: string, direction: "up" | "down"): { id: string; sortOrder: number }[] {
  const self = rows.find((r) => r.id === id);
  if (!self) return [];
  const ids = new Set(rows.map((r) => r.id));
  const parentKey = self.parentId && ids.has(self.parentId) ? self.parentId : null;
  const siblings = rows
    .filter((r) => (parentKey === null ? !r.parentId || !ids.has(r.parentId) : r.parentId === parentKey))
    .sort((a, b) => a.sortOrder - b.sortOrder || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const i = siblings.findIndex((r) => r.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= siblings.length) return [];
  const order = siblings.map((r) => r.id);
  [order[i], order[j]] = [order[j], order[i]];
  const current = new Map(siblings.map((r) => [r.id, r.sortOrder]));
  return order.map((sid, k) => ({ id: sid, sortOrder: k })).filter((x) => current.get(x.id) !== x.sortOrder);
}
