import { FolderTree } from "lucide-react";
import { requireTenantAdmin } from "@/server/auth/guards";
import { db } from "@/server/db";
import { PageHeader, EmptyState } from "@/components/ui/card";
import { CategoryFormButton, type CategoryPick } from "@/components/admin/ecommerce/category-form";
import { CategoryTree, type CategoryTreeRow } from "@/components/admin/ecommerce/category-tree";
import { asLocalized } from "@/modules/ecommerce/mappers";
import { ADMIN_LANG } from "@/components/admin/admin-lang";
import { categoryPath, descendantIds, flattenCategoryTree, MAX_CATEGORY_DEPTH, visibleCategoryIds } from "@/modules/ecommerce/category-tree";

const loc = (raw: unknown): { en: string; ur?: string } => {
  const v = asLocalized(raw);
  return v.ur ? { en: v.en, ur: v.ur } : { en: v.en };
};

/** `{ title?, description? }` (string or `{ en, ur }` per field) → the form's localized values. */
function seoField(seo: unknown, key: "title" | "description"): { en: string; ur?: string } {
  const v = seo && typeof seo === "object" && !Array.isArray(seo) ? (seo as Record<string, unknown>)[key] : undefined;
  if (typeof v === "string") return { en: v };
  return v && typeof v === "object" ? loc(v) : { en: "" };
}

export default async function ProductCategoriesPage() {
  const ctx = await requireTenantAdmin();
  // the admin is English whatever the storefront language cookie says (components/admin/admin-lang.ts)
  const lang = ADMIN_LANG;
  const tid = ctx.tenant.id;
  const rows = await db.productCategory.findMany({
    where: { tenantId: tid },
    include: { _count: { select: { products: true } } },
  });
  const urdu = ctx.settings.languages.urduEnabled;
  const name = (r: (typeof rows)[number]) => asLocalized(r.name).en || "(untitled)";
  const visible = visibleCategoryIds(rows);
  const flat = flattenCategoryTree(rows);
  const tree: CategoryPick[] = flat.map((r) => ({ id: r.id, parentId: r.parentId, sortOrder: r.sortOrder, label: categoryPath(rows, r.id, name) }));
  const own = new Map(rows.map((r) => [r.id, r._count.products]));

  const list: CategoryTreeRow[] = flat.map((r) => {
    const n = asLocalized(r.name);
    const below = Array.from(descendantIds(rows, r.id));
    return {
      id: r.id,
      parentId: r.parentId,
      depth: r.depth,
      index: r.index,
      siblings: r.siblings,
      childCount: r.childCount,
      slug: r.slug,
      nameEn: n.en || "(untitled)",
      nameUr: n.ur ?? null,
      imageUrl: r.imageUrl,
      isActive: r.isActive,
      hiddenByParent: r.isActive && !visible.has(r.id),
      products: r._count.products,
      productsTotal: r._count.products + below.reduce((s, id) => s + (own.get(id) ?? 0), 0),
      path: categoryPath(rows, r.id, name),
      initial: {
        name: loc(r.name),
        slug: r.slug,
        parentId: r.parentId ?? "",
        imageUrl: r.imageUrl ?? "",
        sortOrder: r.sortOrder,
        isActive: r.isActive,
        description: loc(r.description),
        seoTitle: seoField(r.seo, "title"),
        seoDescription: seoField(r.seo, "description"),
      },
    };
  });
  const paused = rows.filter((r) => !visible.has(r.id)).length;

  return (
    <>
      <PageHeader
        title="Product categories"
        description={`${rows.length} categor${rows.length === 1 ? "y" : "ies"}${paused ? ` · ${paused} hidden from the shop` : ""} · nest up to ${MAX_CATEGORY_DEPTH} levels (e.g. Swords › Japanese › Katana)`}
        backHref="/admin/products"
        actions={<CategoryFormButton tree={tree} urduEnabled={urdu} />}
      />
      {list.length === 0 ? (
        <EmptyState
          icon={<FolderTree />}
          title="No categories yet"
          description="Create a category for every product family (Swords, Knives, Axes, Accessories …) and sub-categories for each type (Katana, Talwar …)."
          action={<CategoryFormButton tree={tree} urduEnabled={urdu} />}
        />
      ) : (
        <>
          <p className="mb-3 text-sm text-slate-600">Use the arrows to change the order in the shop menu. Pausing a category hides it and all its sub-categories from the shop; its products stay on sale under All products.</p>
          <CategoryTree rows={list} tree={tree} urduEnabled={urdu} lang={lang} />
        </>
      )}
    </>
  );
}
