import Link from "next/link";
import { FolderTree, Package, Plus, Search } from "lucide-react";
import { requireTenantAdmin } from "@/server/auth/guards";
import { db } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";
import { PageHeader, EmptyState } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { ProductsTable, type ProductListRow } from "@/components/admin/ecommerce/products-table";
import { categoryOptions } from "@/components/admin/ecommerce/category-options";
import { asLocalized, toPaymentRules } from "@/modules/ecommerce/mappers";
import { slugify } from "@/lib/utils";

type Search = { q?: string; category?: string; status?: string; type?: string; page?: string };
const TAKE = 25;
const TYPES = { mto: "Made to order", ready: "Ready stock", nocod: "Cash on delivery off", advance: "Needs an advance", low: "Low stock", out: "Out of stock" } as const;
type TypeKey = keyof typeof TYPES;

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [ctx, sp] = await Promise.all([requireTenantAdmin(), searchParams]);
  const tid = ctx.tenant.id;
  const threshold = ctx.settings.commerce.lowStockThreshold;
  const q = sp.q?.trim().slice(0, 80) ?? "";
  const status = ["active", "inactive", "featured"].includes(sp.status ?? "") ? (sp.status as string) : "";
  const type = (Object.keys(TYPES) as TypeKey[]).includes(sp.type as TypeKey) ? (sp.type as TypeKey) : "";
  const category = sp.category?.slice(0, 60) ?? "";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  const and: Prisma.ProductWhereInput[] = [];
  if (q) {
    const slugQ = slugify(q);
    and.push({
      OR: [
        { name: { path: ["en"], string_contains: q } },
        { name: { path: ["ur"], string_contains: q } },
        ...(slugQ ? [{ slug: { contains: slugQ } }] : []),
        { sku: { contains: q, mode: "insensitive" } },
        { genericName: { contains: q, mode: "insensitive" } },
        { tags: { has: q.toLowerCase() } },
      ],
    });
  }
  if (category === "none") and.push({ categoryId: null });
  else if (category) and.push({ categoryId: category });
  if (status === "active") and.push({ isActive: true });
  else if (status === "inactive") and.push({ isActive: false });
  else if (status === "featured") and.push({ isFeatured: true });
  const tracked: Prisma.ProductWhereInput = { trackStock: true, madeToOrder: false };
  if (type === "mto") and.push({ madeToOrder: true });
  else if (type === "ready") and.push({ madeToOrder: false });
  else if (type === "nocod") and.push({ codAllowed: false });
  else if (type === "advance") and.push({ advanceType: { not: "NONE" } });
  else if (type === "low") and.push({ ...tracked, OR: [{ variants: { none: {} }, stock: { lte: threshold } }, { variants: { some: { isActive: true, stock: { lte: threshold } } } }] });
  else if (type === "out") and.push({ ...tracked, OR: [{ variants: { none: {} }, stock: { lte: 0 } }, { variants: { some: {}, none: { isActive: true, stock: { gt: 0 } } } }] });
  const where: Prisma.ProductWhereInput = { tenantId: tid, ...(and.length ? { AND: and } : {}) };

  const [total, rows, cats, totalAll] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: TAKE,
      skip: (page - 1) * TAKE,
      include: { category: { select: { name: true } }, variants: { select: { stock: true, isActive: true } } },
    }),
    db.productCategory.findMany({ where: { tenantId: tid }, select: { id: true, parentId: true, sortOrder: true, isActive: true, name: true } }),
    db.product.count({ where: { tenantId: tid } }),
  ]);
  const options = categoryOptions(cats);
  const pageCount = Math.max(1, Math.ceil(total / TAKE));
  const filtered = Boolean(q || status || type || category);
  const hrefFor = (p: number) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (category) u.set("category", category);
    if (status) u.set("status", status);
    if (type) u.set("type", type);
    if (p > 1) u.set("page", String(p));
    const s = u.toString();
    return s ? `/admin/products?${s}` : "/admin/products";
  };

  const list: ProductListRow[] = rows.map((p) => {
    const rules = toPaymentRules(p);
    const active = p.variants.filter((v) => v.isActive);
    const stock = p.variants.length ? active.reduce((n, v) => n + v.stock, 0) : p.stock;
    const low = p.trackStock && !rules.madeToOrder && (p.variants.length ? active.some((v) => v.stock <= threshold) : stock <= threshold);
    const advance =
      rules.advanceType === "PERCENT" ? `${rules.advanceValue}% advance` : rules.advanceType === "FIXED" ? `Rs ${rules.advanceValue.toLocaleString("en-PK")}/unit advance` : rules.advanceType === "FULL" ? "Full advance" : null;
    return {
      id: p.id,
      name: asLocalized(p.name).en,
      slug: p.slug,
      sku: p.sku,
      image: p.images[0] ?? null,
      category: p.category ? asLocalized(p.category.name).en : null,
      price: p.price,
      comparePrice: p.comparePrice,
      stock,
      variantCount: p.variants.length,
      trackStock: p.trackStock,
      low,
      isActive: p.isActive,
      isFeatured: p.isFeatured,
      madeToOrder: rules.madeToOrder,
      leadTimeDays: rules.leadTimeDays,
      codAllowed: rules.codAllowed,
      advance,
      rx: p.requiresPrescription,
    };
  });

  return (
    <>
      <PageHeader
        title="Products"
        description={`${filtered ? `${total} of ${totalAll}` : total} product${total === 1 ? "" : "s"} · low-stock alert at ${threshold} units`}
        actions={
          <>
            <Link href="/admin/products/categories" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <FolderTree className="size-4" aria-hidden="true" /> Categories
            </Link>
            <Link href="/admin/products/new">
              <Button>
                <Plus /> Add product
              </Button>
            </Link>
          </>
        }
      />

      <form method="get" className="mb-4 grid gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_200px_150px_190px_auto]" role="search" aria-label="Filter products">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <Input name="q" defaultValue={q} placeholder="Search name, slug, SKU, tag…" className="ps-9" aria-label="Search products" />
        </div>
        <Select name="category" defaultValue={category} aria-label="Category">
          <option value="">All categories</option>
          <option value="none">Uncategorised</option>
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Select>
        <Select name="status" defaultValue={status} aria-label="Visibility">
          <option value="">Any visibility</option>
          <option value="active">Active</option>
          <option value="inactive">Hidden</option>
          <option value="featured">Featured</option>
        </Select>
        <Select name="type" defaultValue={type} aria-label="Stock and payment">
          <option value="">Any stock / payment</option>
          {(Object.keys(TYPES) as TypeKey[]).map((k) => (
            <option key={k} value={k}>
              {TYPES[k]}
            </option>
          ))}
        </Select>
        <div className="flex gap-2">
          <Button type="submit" variant="secondary" className="flex-1">
            Filter
          </Button>
          {filtered ? (
            <Link href="/admin/products" className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm text-slate-600 hover:bg-slate-100">
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      {list.length === 0 ? (
        <EmptyState
          icon={<Package />}
          title={filtered ? "No products match these filters" : "No products yet"}
          description={filtered ? "Try another category or clear the filters." : "Add your first product with photos, price and stock to start selling online."}
          action={
            <Link href="/admin/products/new">
              <Button>
                <Plus /> Add product
              </Button>
            </Link>
          }
        />
      ) : (
        <ProductsTable rows={list} categories={options} />
      )}
      <Pagination page={page} pageCount={pageCount} hrefFor={hrefFor} />
    </>
  );
}
