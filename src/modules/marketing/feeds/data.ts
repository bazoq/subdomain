import "server-only";
import { unstable_cache } from "next/cache";
import { db } from "@/server/db";
import { t } from "@/lib/i18n";
import type { LocalizedString } from "@/lib/i18n";
import { tenantTag } from "@/server/revalidate";
import { CACHE_EPOCH, tenantDataTtl } from "@/server/cache-policy";
import type { TenantContext } from "@/server/tenant";
import { tenantOrigin } from "@/server/site-seo";
import { CATEGORY_VISIBILITY_SELECT, hiddenCategoryIds, productCategoryVisible } from "@/modules/ecommerce/product-visibility";
import { buildFeedItems, googleFeedXml, metaFeedCsv, type AdGroup, type FeedProduct } from "./build";
import type { FeedKind } from "../ids";

/** Upper bound of products per feed (Merchant Center limits are far higher; this protects the function). */
const MAX_PRODUCTS = 5000;

const str = (v: unknown) => (typeof v === "string" ? v : "");

/**
 * Active products the storefront sells (not in a paused category or under a paused parent — the shared rule in
 * product-visibility.ts; uncategorised products included), with their active variants, in the shape the pure
 * builders take. JSON-safe (no Dates) because it goes through the data cache.
 */
async function queryFeedProducts(tenantId: string): Promise<FeedProduct[]> {
  const [categories, products] = await Promise.all([
    db.productCategory.findMany({ where: { tenantId }, select: { ...CATEGORY_VISIBILITY_SELECT, slug: true, name: true } }),
    db.product.findMany({
      where: { tenantId, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      take: MAX_PRODUCTS,
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        shortDesc: true,
        price: true,
        comparePrice: true,
        sku: true,
        stock: true,
        trackStock: true,
        madeToOrder: true,
        leadTimeDays: true,
        images: true,
        attributes: true,
        categoryId: true,
        variants: {
          where: { isActive: true },
          select: { id: true, name: true, options: true, price: true, sku: true, stock: true, imageUrl: true },
          orderBy: { id: "asc" },
        },
      },
    }),
  ]);

  const byId = new Map(categories.map((c) => [c.id, c]));
  const hidden = new Set(hiddenCategoryIds(categories));
  /** root → leaf chain, or null when any link is inactive / missing (or a cycle) */
  const chain = (id: string | null): typeof categories | null => {
    const out: typeof categories = [];
    for (let cur = id, guard = 0; cur; guard++) {
      const c = byId.get(cur);
      if (!c || !c.isActive || guard > 10) return null;
      out.unshift(c);
      cur = c.parentId;
    }
    return out;
  };

  const out: FeedProduct[] = [];
  for (const p of products) {
    if (!productCategoryVisible(p.categoryId, hidden)) continue;
    // the category path for product_type (a visible category's chain is all active; [] for odd data such as a cycle)
    const cats = chain(p.categoryId) ?? [];
    const attrs = (p.attributes && typeof p.attributes === "object" ? p.attributes : {}) as Record<string, unknown>;
    const description = t(p.description as LocalizedString, "en") || t(p.shortDesc as LocalizedString, "en");
    out.push({
      id: p.id,
      slug: p.slug,
      name: t(p.name as LocalizedString, "en") || p.slug,
      description,
      price: p.price,
      comparePrice: p.comparePrice,
      sku: p.sku,
      stock: p.stock,
      trackStock: p.trackStock,
      madeToOrder: p.madeToOrder,
      leadTimeDays: p.leadTimeDays,
      images: p.images,
      brand: str(attrs.brand).trim() || null,
      categoryPath: cats.map((c) => t(c.name as LocalizedString, "en") || c.slug),
      categorySlugs: cats.map((c) => c.slug),
      variants: p.variants.map((v) => ({
        id: v.id,
        name: v.name,
        options: Object.fromEntries(
          Object.entries(v.options && typeof v.options === "object" ? (v.options as Record<string, unknown>) : {}).map(([k, x]) => [k, str(x)]),
        ),
        price: v.price,
        sku: v.sku,
        stock: v.stock,
        imageUrl: v.imageUrl,
      })),
    });
  }
  return out;
}

/** Feed products of a tenant from the tagged data cache (every catalogue write expires the tenant tag). */
export async function getFeedProducts(tenantId: string, isDemo: boolean): Promise<FeedProduct[]> {
  const cached = unstable_cache(queryFeedProducts, ["marketing-feed-products", CACHE_EPOCH], {
    tags: [tenantTag(tenantId)],
    revalidate: tenantDataTtl(isDemo),
  });
  return cached(tenantId);
}

/** Feeds exist only for live ecommerce tenants. */
export function feedsAvailable(tc: TenantContext): boolean {
  const status = tc.tenant.status;
  return tc.category.modules.includes("ecommerce") && status !== "DRAFT" && status !== "SUSPENDED";
}

/** The complete feed document for a tenant, on the host the request arrived on. */
export async function renderFeed(tc: TenantContext, kind: FeedKind, opts: { groups?: AdGroup[] } = {}): Promise<string> {
  const products = await getFeedProducts(tc.tenant.id, tc.tenant.isDemo);
  const origin = tenantOrigin(tc);
  const items = buildFeedItems(products, { origin, storeName: tc.tenant.name, now: new Date() }, opts);
  if (kind === "meta") return metaFeedCsv(items);
  return googleFeedXml(items, { title: tc.tenant.name, link: `${origin}/shop`, description: `${tc.tenant.name} products` });
}
