"use client";

/**
 * Categories tree: nested rows (indent per level) with product counts, visibility state, arrow re-ordering,
 * pause / resume, edit, "add sub-category" and delete (dialog: where the products go).
 */
import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, CornerDownRight, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, useConfirm } from "@/components/ui/dialog";
import { Field, Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { deleteCategoryMoveProducts, moveCategory, setCategoryActive } from "@/modules/ecommerce/admin-actions";
import { MAX_CATEGORY_DEPTH, descendantIds } from "@/modules/ecommerce/category-tree";
import { pauseCategoryConfirm } from "@/modules/ecommerce/admin-helpers";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";
import { CategoryFormButton, type CategoryFormValue, type CategoryPick } from "./category-form";

export interface CategoryTreeRow {
  id: string;
  parentId: string | null;
  depth: number;
  index: number;
  siblings: number;
  childCount: number;
  slug: string;
  nameEn: string;
  nameUr: string | null;
  imageUrl: string | null;
  isActive: boolean;
  /** active but under a paused parent */
  hiddenByParent: boolean;
  /** products directly in this category */
  products: number;
  /** products here + in sub-categories */
  productsTotal: number;
  path: string;
  initial: CategoryFormValue;
}

export function CategoryTree({ rows, tree, urduEnabled, lang = "en" }: { rows: CategoryTreeRow[]; tree: CategoryPick[]; urduEnabled: boolean; lang?: "en" | "ur" }) {
  const router = useRouter();
  const { confirm, confirmDialog } = useConfirm();

  /** pausing hides the category, its sub-categories and all their products from the store: ask first */
  async function togglePause(c: CategoryTreeRow) {
    if (c.isActive) {
      const name = lang === "ur" && c.nameUr ? c.nameUr : c.nameEn;
      if (!(await confirm({ ...pauseCategoryConfirm(name, c.productsTotal, descendantIds(rows.map((r) => ({ id: r.id, parentId: r.parentId, sortOrder: 0 })), c.id).size, lang), danger: false }))) return;
    }
    await act(`act:${c.id}`, () => setCategoryActive(c.id, !c.isActive));
  }
  const toast = useToast();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [deleting, setDeleting] = React.useState<CategoryTreeRow | null>(null);
  const [moveTo, setMoveTo] = React.useState("");
  const [deleteErr, setDeleteErr] = React.useState<string | undefined>();

  async function act(key: string, fn: () => Promise<ActionResult<unknown>>) {
    setBusy(key);
    const res = await fn();
    setBusy(null);
    if (res.ok) {
      if (res.message) toast.push("success", res.message);
      router.refresh();
    } else toast.push("error", res.message);
    return res;
  }

  async function confirmDelete() {
    if (!deleting) return;
    const res = await act(`del:${deleting.id}`, () => deleteCategoryMoveProducts(deleting.id, moveTo || null));
    if (res.ok) setDeleting(null);
    else setDeleteErr(res.fieldErrors?.moveTo);
  }

  return (
    <>
      <ol className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm" aria-label="Categories">
        {rows.map((c) => {
          const status = !c.isActive ? "Paused" : c.hiddenByParent ? "Hidden (parent paused)" : "Visible";
          return (
            <li key={c.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-3 sm:flex-nowrap sm:px-4", !c.isActive || c.hiddenByParent ? "bg-slate-50/80" : "")} style={{ paddingInlineStart: `${0.75 + c.depth * 1.5}rem` }}>
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {c.depth > 0 ? <CornerDownRight className="size-4 shrink-0 text-slate-400 rtl:-scale-x-100" aria-hidden="true" /> : null}
                <span className="size-10 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-50">
                  {c.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.imageUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
                  ) : null}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-medium text-slate-900">
                    {c.nameEn}
                    {c.depth > 0 ? <span className="sr-only">, sub-category of {c.path.split(" › ").slice(0, -1).join(" › ")}</span> : null}
                  </span>
                  {c.nameUr ? (
                    <span className="block truncate font-urdu text-xs leading-6 text-slate-600" lang="ur" dir="rtl">
                      {c.nameUr}
                    </span>
                  ) : null}
                  <span className="block truncate text-xs text-slate-500" dir="ltr">
                    /shop/c/{c.slug}
                  </span>
                </span>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <span className="text-xs text-slate-600" title="Products in this category (and in its sub-categories)">
                  {c.products} product{c.products === 1 ? "" : "s"}
                  {c.productsTotal !== c.products ? ` · ${c.productsTotal} with sub-categories` : ""}
                </span>
                <Badge tone={status === "Visible" ? "success" : "default"}>{status}</Badge>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  className="flex size-9 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                  disabled={c.index === 0 || busy !== null}
                  onClick={() => void act(`up:${c.id}`, () => moveCategory(c.id, "up"))}
                  aria-label={`Move ${c.nameEn} up`}
                >
                  <ArrowUp className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="flex size-9 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                  disabled={c.index >= c.siblings - 1 || busy !== null}
                  onClick={() => void act(`down:${c.id}`, () => moveCategory(c.id, "down"))}
                  aria-label={`Move ${c.nameEn} down`}
                >
                  <ArrowDown className="size-4" aria-hidden="true" />
                </button>
                <Button type="button" size="sm" variant="outline" loading={busy === `act:${c.id}`} onClick={() => void togglePause(c)} aria-label={`${c.isActive ? "Pause" : "Resume"} ${c.nameEn}`}>
                  {c.isActive ? "Pause" : "Resume"}
                </Button>
                <CategoryFormButton id={c.id} initial={c.initial} tree={tree} urduEnabled={urduEnabled} variant="outline" icon="edit" ariaLabel={`Edit ${c.nameEn}`} />
                {c.depth < MAX_CATEGORY_DEPTH - 1 ? (
                  <CategoryFormButton tree={tree} urduEnabled={urduEnabled} variant="ghost" size="sm" parentId={c.id} label="Add sub" ariaLabel={`Add sub-category under ${c.nameEn}`} icon="plus" />
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="text-red-600"
                  onClick={() => {
                    setMoveTo("");
                    setDeleteErr(undefined);
                    setDeleting(c);
                  }}
                  aria-label={`Delete ${c.nameEn}`}
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          );
        })}
      </ol>

      <Dialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={deleting ? `Delete "${deleting.nameEn}"?` : ""}
        className="max-w-md"
        footer={
          <>
            <Button type="button" variant="ghost" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button type="button" variant="danger" onClick={() => void confirmDelete()} loading={busy === `del:${deleting?.id}`}>
              Delete category
            </Button>
          </>
        }
      >
        {deleting ? (
          <div className="space-y-4 text-sm text-slate-700">
            <p>
              {deleting.products ? (
                <>
                  <strong>{deleting.products}</strong> product{deleting.products === 1 ? " is" : "s are"} in this category.
                </>
              ) : (
                "No products are in this category."
              )}
              {deleting.childCount ? ` Its ${deleting.childCount} sub-categor${deleting.childCount === 1 ? "y moves" : "ies move"} up one level (with their products).` : ""} This cannot be undone.
            </p>
            {deleting.products ? (
              <Field label="Move its products to" error={deleteErr}>
                <Select value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
                  <option value="">Uncategorised</option>
                  {tree
                    .filter((t) => t.id !== deleting.id)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                </Select>
              </Field>
            ) : null}
          </div>
        ) : null}
      </Dialog>
      {confirmDialog}
    </>
  );
}

/** "Add category" (top level) button for the page header / empty state. */
export function AddCategoryButton({ tree, urduEnabled }: { tree: CategoryPick[]; urduEnabled: boolean }) {
  return <CategoryFormButton tree={tree} urduEnabled={urduEnabled} />;
}
