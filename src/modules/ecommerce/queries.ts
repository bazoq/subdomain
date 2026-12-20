import "server-only";
import { cache } from "react";
import { db } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";
import { slugify } from "@/lib/utils";
import { t, type Lang, type LocalizedString } from "@/lib/i18n";
import { toCategoryDTO, toOrderDTO, toProductDTO, toPublicOrderDTO, toShippingZoneDTO } from "./mappers";
import { descendantIds, visibleCategoryIds } from "./category-tree";
import { CATEGORY_VISIBILITY_SELECT, hiddenCategoryIds, productCategoryVisible, visibleProductWhere } from "./product-visibility";
import type { CategoryDTO, OrderDTO, ProductDTO, ShippingZoneDTO } from "./types";

export type ProductSort = "newest" | "price_asc" | "price_desc" | "featured";

export interface ProductQuery {
  categorySlug?: string;
  q?: string;
  sort?: ProductSort;
  page?: number;
  take?: number;
  featured?: boolean;
  tags?: string[];
}

export interface ProductPage {
  items: ProductDTO[];
  total: number;
  page: number;
  pageCount: number;
}

const productInclude = { category: true, variants: { where: { isActive: true }, orderBy: { id: "asc" } } } satisfies Prisma.ProductInclude;

/**
 * Visible categories (active, and every parent active: a paused category hides its whole branch), ordered for
 * display. productCount = active products of the category plus those of its visible sub-categories, matching what the
 * category page lists.
 */
export const getCategories = cache(async (tenantId: string): Promise<CategoryDTO[]> => {
  const rows = await db.productCategory.findMany({
    where: { tenantId },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    include: { _count: { select: { products: { where: { isActive: true } } } } },
  });
  const visible = visibleCategoryIds(rows);
  const own = new Map(rows.map((r) => [r.id, r._count.products]));
  return rows
    .filter((r) => visible.has(r.id))
    .map((r) => {
      const below = Array.from(descendantIds(rows, r.id)).filter((id) => visible.has(id));
      return toCategoryDTO({ ...r, _count: { products: (own.get(r.id) ?? 0) + below.reduce((n, id) => n + (own.get(id) ?? 0), 0) } });
    });
});

/** The tenant's category tree (ids, parents, status, slugs): one query per request, shared by the lookups below. */
const categoryRows = cache((tenantId: string) => db.productCategory.findMany({ where: { tenantId }, select: { ...CATEGORY_VISIBILITY_SELECT, slug: true } }));

/**
 * Ids of the categories hidden from the storefront (paused, or under a paused parent). Their products are not sold:
 * every product query below filters them out with visibleProductWhere (product-visibility.ts); checkout re-pricing
 * uses the same list. Request-cached.
 */
export const getHiddenCategoryIds = cache(async (tenantId: string): Promise<string[]> => hiddenCategoryIds(await categoryRows(tenantId)));

/** Ids of a visible category and its visible sub-categories (the category page lists the products of all of them). */
async function categoryBranchIds(tenantId: string, slug: string): Promise<string[]> {
  const rows = await categoryRows(tenantId);
  const self = rows.find((r) => r.slug === slug);
  const visible = visibleCategoryIds(rows);
  if (!self || !visible.has(self.id)) return [];
  return [self.id, ...Array.from(descendantIds(rows, self.id)).filter((id) => visible.has(id))];
}

function orderBy(sort: ProductSort | undefined): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price_asc":
      return [{ price: "asc" }, { id: "asc" }];
    case "price_desc":
      return [{ price: "desc" }, { id: "asc" }];
    case "newest":
      return [{ createdAt: "desc" }, { id: "asc" }];
    case "featured":
    default:
      return [{ isFeatured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }];
  }
}

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * The storefront filter shared by the listings: active products, optionally a category branch, tags or a search.
 * Category visibility (paused categories) is NOT part of it: each caller applies it (see product-visibility.ts).
 */
async function listingWhere(tenantId: string, opts: ProductQuery): Promise<Prisma.ProductWhereInput> {
  const q = opts.q?.trim().slice(0, 80);
  const where: Prisma.ProductWhereInput = {
    tenantId,
    isActive: true,
    ...(opts.featured ? { isFeatured: true } : {}),
    ...(opts.categorySlug ? { categoryId: { in: await categoryBranchIds(tenantId, opts.categorySlug) } } : {}),
    ...(opts.tags?.length ? { tags: { hasSome: opts.tags } } : {}),
  };
  if (q) {
    // JSON string filters are case-sensitive in Postgres, so we search a few casings plus the slug (always lowercase).
    const slugQ = slugify(q);
    where.OR = [
      ...(slugQ ? [{ slug: { contains: slugQ } }] : []),
      { name: { path: ["en"], string_contains: q } },
      { name: { path: ["en"], string_contains: q.toLowerCase() } },
      { name: { path: ["en"], string_contains: capitalise(q.toLowerCase()) } },
      { name: { path: ["ur"], string_contains: q } },
      { sku: { contains: q, mode: "insensitive" } },
      { genericName: { contains: q, mode: "insensitive" } },
      { manufacturer: { contains: q, mode: "insensitive" } },
      { tags: { has: q.toLowerCase() } },
      // "laptop" also finds the products of the "Laptops" category (name in EN / UR, or its slug)
      {
        category: {
          is: {
            tenantId,
            OR: [
              ...(slugQ ? [{ slug: { contains: slugQ } }] : []),
              { name: { path: ["en"], string_contains: q } },
              { name: { path: ["en"], string_contains: q.toLowerCase() } },
              { name: { path: ["en"], string_contains: capitalise(q.toLowerCase()) } },
              { name: { path: ["ur"], string_contains: q } },
            ],
          },
        },
      },
    ];
  }
  return where;
}

/** Paginated storefront listing. */
export const getProducts = cache(async (tenantId: string, opts: ProductQuery = {}): Promise<ProductPage> => {
  const take = Math.min(60, Math.max(1, opts.take ?? 24));
  const page = Math.max(1, opts.page ?? 1);
  const [hidden, base] = await Promise.all([getHiddenCategoryIds(tenantId), listingWhere(tenantId, opts)]);
  // products of a paused category are not sold (AND: `where.OR` is the search)
  const where: Prisma.ProductWhereInput = { ...base, AND: [visibleProductWhere(hidden)] };
  const [total, rows] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({ where, orderBy: orderBy(opts.sort), take, skip: (page - 1) * take, include: productInclude }),
  ]);
  return { items: rows.map(toProductDTO), total, page, pageCount: Math.max(1, Math.ceil(total / take)) };
});

/** Most rows a whole-listing read returns (store catalogues are far smaller). */
export const LISTING_MAX = 1200;

/**
 * The whole storefront listing (search, category branch and tags applied; at most LISTING_MAX rows) in ONE query, for
 * the pages that filter and paginate in memory (/shop and /shop/c/* with the blade filter bar or `?tags=sale`). The
 * paused-category check runs alongside the query and is applied to the rows, so the listing is one product read
 * whatever the catalogue size (paging through getProducts cost a count and a page query per 60 products, in turn).
 */
export const getListingProducts = cache(async (tenantId: string, opts: Pick<ProductQuery, "q" | "sort" | "categorySlug" | "tags"> = {}): Promise<ProductDTO[]> => {
  const [hiddenIds, rows] = await Promise.all([
    getHiddenCategoryIds(tenantId),
    listingWhere(tenantId, opts).then((where) => db.product.findMany({ where, orderBy: orderBy(opts.sort), take: LISTING_MAX, include: productInclude })),
  ]);
  const hidden = new Set(hiddenIds);
  return rows.filter((r) => productCategoryVisible(r.categoryId, hidden)).map(toProductDTO);
});

/** Single active product by slug with variants + category; null when missing, paused or in a paused category (→ 404). */
export const getProduct = cache(async (tenantId: string, slug: string): Promise<ProductDTO | null> => {
  const hidden = await getHiddenCategoryIds(tenantId);
  const row = await db.product.findFirst({ where: { tenantId, slug, isActive: true, AND: [visibleProductWhere(hidden)] }, include: productInclude });
  return row ? toProductDTO(row) : null;
});

/** Other active products from the same category (falls back to featured / newest). */
export const getRelatedProducts = cache(async (tenantId: string, product: Pick<ProductDTO, "id" | "category">, take = 4): Promise<ProductDTO[]> => {
  const hidden = await getHiddenCategoryIds(tenantId);
  const base: Prisma.ProductWhereInput = { tenantId, isActive: true, id: { not: product.id }, AND: [visibleProductWhere(hidden)] };
  let rows = product.category
    ? await db.product.findMany({ where: { ...base, categoryId: product.category.id }, orderBy: orderBy("featured"), take, include: productInclude })
    : [];
  if (rows.length < take) {
    const more = await db.product.findMany({
      where: { ...base, id: { notIn: [product.id, ...rows.map((r) => r.id)] } },
      orderBy: orderBy("featured"),
      take: take - rows.length,
      include: productInclude,
    });
    rows = [...rows, ...more];
  }
  return rows.map(toProductDTO);
});

export const getFeaturedProducts = cache(async (tenantId: string, take = 8): Promise<ProductDTO[]> => {
  const hidden = await getHiddenCategoryIds(tenantId);
  const rows = await db.product.findMany({ where: { tenantId, isActive: true, isFeatured: true, AND: [visibleProductWhere(hidden)] }, orderBy: orderBy("featured"), take, include: productInclude });
  return rows.map(toProductDTO);
});

export const getShippingZones = cache(async (tenantId: string): Promise<ShippingZoneDTO[]> => {
  const rows = await db.shippingZone.findMany({ where: { tenantId, isActive: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
  return rows.map(toShippingZoneDTO);
});

/**
 * Order by number for the public order page (caller must verify the order token first). Customer details are masked
 * (toPublicOrderDTO, security 1-B); payments are included for the payment status / instructions panel.
 */
export const getOrderByNumber = cache(async (tenantId: string, number: number, lang?: Lang): Promise<OrderDTO | null> => {
  if (!Number.isFinite(number) || number <= 0) return null;
  const row = await db.order.findFirst({
    where: { tenantId, number },
    include: { items: { include: { product: { select: { slug: true, name: true } } } }, payments: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] } },
  });
  if (!row) return null;
  const dto = toPublicOrderDTO(toOrderDTO(row));
  if (!lang) return dto;
  // item names are snapshotted in the checkout language; show the product's current name in the visitor's language
  const names = new Map(row.items.map((i) => [i.id, i.product ? t(i.product.name as LocalizedString, lang) : ""]));
  return { ...dto, items: dto.items.map((i) => ({ ...i, name: names.get(i.id) || i.name })) };
});

/**
 * A visible category by slug (null when missing, paused, or under a paused parent → the category page 404s). The DTO
 * also carries the category's own intro text and SEO fields (read by categorySeoText in seo.ts).
 */
export const getCategoryBySlug = cache(async (tenantId: string, slug: string): Promise<CategoryDTO | null> => {
  const row = await db.productCategory.findFirst({ where: { tenantId, slug, isActive: true }, include: { _count: { select: { products: { where: { isActive: true } } } } } });
  if (!row) return null;
  if (row.parentId) {
    if (!visibleCategoryIds(await categoryRows(tenantId)).has(row.id)) return null;
  }
  const dto = Object.assign(toCategoryDTO(row), { description: row.description, seo: row.seo });
  return dto;
});
