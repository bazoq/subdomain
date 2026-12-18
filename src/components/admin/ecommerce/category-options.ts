/**
 * Category <select> options for the admin forms and filters: tree order, "Swords › Katana" labels, paused categories
 * marked. Pure (server pages build the list and pass it to client forms).
 */
import { asLocalized } from "@/modules/ecommerce/mappers";
import { categoryPath, flattenCategoryTree, visibleCategoryIds } from "@/modules/ecommerce/category-tree";

export interface CategoryOptionRow {
  id: string;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  name: unknown;
}

export function categoryOptions(rows: CategoryOptionRow[]): { id: string; label: string }[] {
  const visible = visibleCategoryIds(rows);
  const name = (r: CategoryOptionRow) => asLocalized(r.name).en || "(untitled)";
  return flattenCategoryTree(rows).map((r) => ({ id: r.id, label: `${categoryPath(rows, r.id, name)}${visible.has(r.id) ? "" : " (paused)"}` }));
}
