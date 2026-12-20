import { beforeEach, describe, expect, it, vi } from "vitest";
import { CATEGORY_VISIBILITY_SELECT, hiddenCategoryIds, productCategoryVisible, visibleProductWhere } from "@/modules/ecommerce/product-visibility";

/**
 * "Pause a category = stop selling it" (P3b round 3). One rule (src/modules/ecommerce/product-visibility.ts) shared by
 * the storefront queries, checkout re-pricing, the sitemap and the feeds: a product whose category is paused, or sits
 * under a paused parent, is hidden; uncategorised products stay. The storefront queries are run against an in-memory
 * Prisma stand-in that evaluates the `where` clauses they build, so the tests check behaviour, not query shapes.
 */

type Row = Record<string, unknown>;

const db = vi.hoisted(() => ({
  categories: [] as Array<{ id: string; parentId: string | null; sortOrder: number; isActive: boolean; slug: string; name: unknown }>,
  products: [] as Row[],
}));

/** Minimal evaluator for the Prisma `where` shapes the storefront queries use. */
function matches(row: Row, where: Row | undefined): boolean {
  if (!where) return true;
  return Object.entries(where).every(([key, cond]) => {
    if (key === "AND") return (cond as Row[]).every((w) => matches(row, w));
    if (key === "OR") return (cond as Row[]).some((w) => matches(row, w));
    if (key === "NOT") return !matches(row, cond as Row);
    const value = row[key];
    if (cond === null) return value === null || value === undefined;
    if (typeof cond !== "object" || Array.isArray(cond)) return value === cond;
    const c = cond as Row;
    if ("in" in c) return (c.in as unknown[]).includes(value);
    // SQL semantics: NULL never matches NOT IN / <>
    if ("notIn" in c) return value != null && !(c.notIn as unknown[]).includes(value);
    if ("not" in c) return value != null && value !== c.not;
    throw new Error(`unsupported filter on ${key}: ${JSON.stringify(c)}`);
  });
}

vi.mock("@/server/db", () => {
  const withCategory = (p: Row) => ({ ...p, category: db.categories.find((c) => c.id === p.categoryId) ?? null, variants: [] });
  const pick = (args: { where?: Row; take?: number; skip?: number }) =>
    db.products.filter((p) => matches(p, args.where)).slice(args.skip ?? 0, (args.skip ?? 0) + (args.take ?? 1e9)).map(withCategory);
  return {
    db: {
      product: {
        findMany: vi.fn(async (args: { where?: Row; take?: number; skip?: number }) => pick(args)),
        findFirst: vi.fn(async (args: { where?: Row }) => pick({ ...args, take: 1 })[0] ?? null),
        count: vi.fn(async (args: { where?: Row }) => db.products.filter((p) => matches(p, args.where)).length),
      },
      productCategory: {
        // one tenant in these tests: the tenant filter is implied
        findMany: vi.fn(async () => db.categories),
        findFirst: vi.fn(async (args: { where?: { slug?: string; isActive?: boolean } }) => {
          const c = db.categories.find((x) => x.slug === args.where?.slug && (args.where?.isActive === undefined || x.isActive === args.where.isActive));
          return c ? { ...c, imageUrl: null, description: null, seo: null, _count: { products: 0 } } : null;
        }),
      },
    },
  };
});

const queries = await import("@/modules/ecommerce/queries");

const T = "t_1";
function cat(id: string, over: { parentId?: string | null; isActive?: boolean } = {}) {
  return { id, slug: id, parentId: over.parentId ?? null, sortOrder: 0, isActive: over.isActive ?? true, name: { en: id } };
}
function product(slug: string, categoryId: string | null, over: Row = {}): Row {
  return {
    id: `p_${slug}`,
    tenantId: T,
    slug,
    categoryId,
    isActive: true,
    isFeatured: false,
    name: { en: slug },
    shortDesc: null,
    description: null,
    price: 1000,
    comparePrice: null,
    sku: null,
    stock: 5,
    trackStock: true,
    images: [],
    attributes: {},
    tags: [],
    requiresPrescription: false,
    genericName: null,
    manufacturer: null,
    dosageForm: null,
    strength: null,
    seo: null,
    createdAt: new Date("2026-12-01T00:00:00Z"),
    ...over,
  };
}

/** knives (active) › kitchen (active); swords (PAUSED) › katana (active) ; outdoor (active) › skinners (PAUSED) */
function seedCatalog() {
  db.categories = [cat("knives"), cat("kitchen", { parentId: "knives" }), cat("swords", { isActive: false }), cat("katana", { parentId: "swords" }), cat("outdoor"), cat("skinners", { parentId: "outdoor", isActive: false })];
  db.products = [
    product("chef-knife", "knives", { isFeatured: true }),
    product("kitchen-set", "kitchen"),
    product("scimitar", "swords", { isFeatured: true }),
    product("katana", "katana"),
    product("hatchet", "outdoor"),
    product("skinner", "skinners"),
    product("gift-card", null, { isFeatured: true }),
    product("old-stock", "knives", { isActive: false }),
  ];
}

beforeEach(() => {
  seedCatalog();
});

describe("product-visibility (pure)", () => {
  it("a paused category hides itself and its whole branch", () => {
    expect(hiddenCategoryIds(db.categories).sort()).toEqual(["katana", "skinners", "swords"]);
    expect(hiddenCategoryIds([])).toEqual([]);
  });

  it("uncategorised products are always visible; products of hidden categories are not", () => {
    const hidden = new Set(["swords", "katana"]);
    expect(productCategoryVisible(null, hidden)).toBe(true);
    expect(productCategoryVisible(undefined, hidden)).toBe(true);
    expect(productCategoryVisible("knives", hidden)).toBe(true);
    expect(productCategoryVisible("katana", hidden)).toBe(false);
  });

  it("visibleProductWhere adds nothing when nothing is hidden and keeps NULL categories otherwise", () => {
    expect(visibleProductWhere([])).toEqual({});
    const where = visibleProductWhere(["swords"]);
    expect(where).toEqual({ OR: [{ categoryId: null }, { categoryId: { notIn: ["swords"] } }] });
    expect(matches({ categoryId: null }, where)).toBe(true);
    expect(matches({ categoryId: "swords" }, where)).toBe(false);
    expect(matches({ categoryId: "knives" }, where)).toBe(true);
    expect(Object.keys(CATEGORY_VISIBILITY_SELECT).sort()).toEqual(["id", "isActive", "parentId", "sortOrder"]);
  });
});

describe("storefront queries hide products of paused categories", () => {
  const slugs = (items: { slug: string }[]) => items.map((p) => p.slug).sort();

  it("listing (/shop): paused category and children under a paused parent are gone, uncategorised stays", async () => {
    const page = await queries.getProducts(T, {});
    expect(slugs(page.items)).toEqual(["chef-knife", "gift-card", "hatchet", "kitchen-set"]);
    expect(page.total).toBe(4);
  });

  it("search keeps the rule (the search OR does not bypass it)", async () => {
    // the in-memory stand-in cannot evaluate JSON-path search filters, so check the clause instead
    vi.mocked((await import("@/server/db")).db.product.count).mockClear();
    await queries.getProducts(T, { q: "katana" }).catch(() => undefined);
    const where = vi.mocked((await import("@/server/db")).db.product.count).mock.calls[0]?.[0]?.where as Row;
    expect(where.OR).toBeDefined();
    expect(where.AND).toEqual([{ OR: [{ categoryId: null }, { categoryId: { notIn: expect.arrayContaining(["swords", "katana", "skinners"]) } }] }]);
  });

  it("category page of a paused category lists nothing; a visible parent lists only its visible branch", async () => {
    expect((await queries.getProducts(T, { categorySlug: "swords" })).items).toEqual([]);
    expect((await queries.getProducts(T, { categorySlug: "katana" })).items).toEqual([]);
    expect(slugs((await queries.getProducts(T, { categorySlug: "knives" })).items)).toEqual(["chef-knife", "kitchen-set"]);
    expect(slugs((await queries.getProducts(T, { categorySlug: "outdoor" })).items)).toEqual(["hatchet"]);
  });

  it("PDP: getProduct is null for a product of a paused category or of a child of a paused parent (→ 404)", async () => {
    expect(await queries.getProduct(T, "scimitar")).toBeNull();
    expect(await queries.getProduct(T, "katana")).toBeNull();
    expect(await queries.getProduct(T, "skinner")).toBeNull();
    expect((await queries.getProduct(T, "chef-knife"))?.slug).toBe("chef-knife");
    expect((await queries.getProduct(T, "gift-card"))?.slug).toBe("gift-card");
  });

  it("featured and related lists skip them too", async () => {
    expect(slugs(await queries.getFeaturedProducts(T, 8))).toEqual(["chef-knife", "gift-card"]);
    const chef = await queries.getProduct(T, "chef-knife");
    const related = await queries.getRelatedProducts(T, chef!, 10);
    expect(slugs(related)).toEqual(["gift-card", "hatchet", "kitchen-set"]);
  });

  it("resuming the category brings everything back", async () => {
    db.categories = db.categories.map((c) => ({ ...c, isActive: true }));
    expect((await queries.getProducts(T, {})).total).toBe(7);
    expect((await queries.getProduct(T, "katana"))?.slug).toBe("katana");
  });

  it("whole listing (/shop filter bar, sale): one product query, same rule as the paginated listing", async () => {
    const { db: mock } = await import("@/server/db");
    vi.mocked(mock.product.findMany).mockClear();
    vi.mocked(mock.product.count).mockClear();
    expect(slugs(await queries.getListingProducts(T, {}))).toEqual(["chef-knife", "gift-card", "hatchet", "kitchen-set"]);
    expect(vi.mocked(mock.product.findMany)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(mock.product.findMany).mock.calls[0]?.[0]?.take).toBe(queries.LISTING_MAX);
    expect(vi.mocked(mock.product.count)).not.toHaveBeenCalled();
    // category branches: a paused category lists nothing, a visible parent only its visible branch
    expect(await queries.getListingProducts(T, { categorySlug: "swords" })).toEqual([]);
    expect(await queries.getListingProducts(T, { categorySlug: "katana" })).toEqual([]);
    expect(slugs(await queries.getListingProducts(T, { categorySlug: "knives" }))).toEqual(["chef-knife", "kitchen-set"]);
    expect(slugs(await queries.getListingProducts(T, { categorySlug: "outdoor" }))).toEqual(["hatchet"]);
    // and resuming brings them back
    db.categories = db.categories.map((c) => ({ ...c, isActive: true }));
    expect(await queries.getListingProducts(T, {})).toHaveLength(7);
  });

  it("whole listing: a search still drops products of paused categories", async () => {
    // the stand-in cannot evaluate the JSON-path search, so let every row through the search and check the rule
    const { db: mock } = await import("@/server/db");
    vi.mocked(mock.product.findMany).mockImplementationOnce((async () =>
      db.products.filter((p) => p.isActive).map((p) => ({ ...p, category: db.categories.find((c) => c.id === p.categoryId) ?? null, variants: [] }))) as never);
    const found = await queries.getListingProducts(T, { q: "k" });
    expect(slugs(found)).toEqual(["chef-knife", "gift-card", "hatchet", "kitchen-set"]);
    expect((vi.mocked(mock.product.findMany).mock.lastCall?.[0]?.where as Row).OR).toBeDefined();
  });

  it("getHiddenCategoryIds lists the hidden branch", async () => {
    expect((await queries.getHiddenCategoryIds(T)).sort()).toEqual(["katana", "skinners", "swords"]);
  });
});
