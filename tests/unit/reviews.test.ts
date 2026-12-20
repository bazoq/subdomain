/**
 * Product reviews (workstream R): validation, rating maths, verified-purchase rule, one review per customer (edit
 * flow), rate limits, moderation transitions + cache refresh, JSON-LD only from approved reviews, demo seed data.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = { id: string; tenantId: string; productId: string; customerId: string | null; status: string; rating: number; createdAt?: Date };

const mem = vi.hoisted(() => {
  class AuthError extends Error {
    constructor(message: string) {
      super(message);
      this.name = "AuthError";
    }
  }
  return {
    AuthError,
    role: "OWNER" as string,
    session: null as null | { customer: { id: string; name: string } },
    limitOk: true,
    reviews: [] as Row[],
    links: [] as string[],
    delivered: null as null | { id: string },
    orderWhere: null as unknown,
    productVisible: true,
    reviewsSetting: true,
    updates: [] as Record<string, unknown>[],
    creates: [] as Record<string, unknown>[],
    /** a row another request (same customer, same product) writes just before / after this one's create */
    racer: null as null | "before" | "after",
    calls: { soon: 0, now: 0, admin: 0, audit: [] as string[] },
  };
});

vi.mock("server-only", () => ({}));
vi.mock("@/server/site", () => ({
  currentLang: vi.fn(async () => "en"),
  requireRequestTenant: vi.fn(async () => ({
    tenant: { id: "t1", status: "ACTIVE" },
    category: { modules: ["ecommerce"] },
    settings: { commerce: { reviews: mem.reviewsSetting } },
    host: "shop.example.pk",
  })),
}));
vi.mock("@/server/rate-limit", () => ({
  clientIp: vi.fn(async () => "203.0.113.9"),
  rateLimit: vi.fn(async ({ bucket }: { bucket: string }) => ({ ok: bucket.startsWith("review:customer:") ? mem.limitOk : true, remaining: 1 })),
}));
vi.mock("@/server/customer-auth/session", () => ({ getCustomerSession: vi.fn(async () => mem.session) }));
vi.mock("@/modules/ecommerce/queries", () => ({ getHiddenCategoryIds: vi.fn(async () => []) }));
vi.mock("@/server/revalidate", () => ({
  revalidateTenantSoon: vi.fn(() => void mem.calls.soon++),
  revalidateTenant: vi.fn(() => void mem.calls.now++),
  refreshAdmin: vi.fn(() => void mem.calls.admin++),
}));
vi.mock("@/server/audit", () => ({ audit: vi.fn(async ({ action }: { action: string }) => void mem.calls.audit.push(action)) }));
vi.mock("@/server/auth/guards", async () => {
  const real = await vi.importActual<typeof import("@/server/auth/guards")>("@/server/auth/guards");
  return {
    AuthError: mem.AuthError,
    requireRole: real.requireRole,
    requireTenantAdminAction: vi.fn(async () => ({ tenant: { id: "t1" }, user: { id: "u1", name: "Admin", role: mem.role }, settings: {} })),
  };
});
vi.mock("@/server/db", async () => {
  const real = await vi.importActual<typeof import("@/server/db")>("@/server/db");
  const match = (r: Row, w: Record<string, unknown>) =>
    Object.entries(w).every(([k, v]) => {
      const cur = (r as Record<string, unknown>)[k];
      if (v && typeof v === "object" && "in" in v) return (v as { in: unknown[] }).in.includes(cur);
      if (v && typeof v === "object" && "not" in v) return cur !== (v as { not: unknown }).not;
      return cur === v;
    });
  let seq = 0;
  return {
    dbErrorMessage: real.dbErrorMessage,
    db: {
      product: { findFirst: vi.fn(async () => (mem.productVisible ? { id: "p1" } : null)) },
      customerToken: { findMany: vi.fn(async () => mem.links.map((tokenHash) => ({ tokenHash }))) },
      order: {
        findFirst: vi.fn(async ({ where }: { where: unknown }) => {
          mem.orderWhere = where;
          return mem.delivered;
        }),
      },
      productReview: {
        // a copy, like Prisma (a later update must not change what the caller read)
        findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
          const r = mem.reviews.find((x) => match(x, where));
          return r ? { ...r } : null;
        }),
        update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          mem.updates.push(data);
          const r = mem.reviews.find((x) => x.id === where.id)!;
          Object.assign(r, data);
          return r;
        }),
        create: vi.fn(async ({ data }: { data: Row }) => {
          mem.creates.push(data as unknown as Record<string, unknown>);
          const racer = () => mem.reviews.push({ ...data, id: `race${++seq}`, status: "PENDING", createdAt: new Date(Date.now() + seq) });
          if (mem.racer === "before") racer();
          const row = { ...data, id: `own${++seq}`, createdAt: new Date(Date.now() + seq) };
          mem.reviews.push(row);
          if (mem.racer === "after") racer();
          return { id: row.id };
        }),
        // rows are kept in insertion (= createdAt) order, which is the order the action asks for
        findMany: vi.fn(async ({ where }: { where: Record<string, unknown> }) => mem.reviews.filter((x) => match(x, where)).map((r) => ({ id: r.id }))),
        deleteMany: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
          const before = mem.reviews.length;
          mem.reviews = mem.reviews.filter((r) => !match(r, where));
          return { count: before - mem.reviews.length };
        }),
        delete: vi.fn(async ({ where }: { where: { id: string } }) => {
          mem.reviews = mem.reviews.filter((r) => r.id !== where.id);
          return {};
        }),
      },
    },
  };
});

const { ratingSummary, histogramPercent, moderationChangesPublic, reviewsEnabled, scriptLang, EMPTY_SUMMARY } = await import("@/modules/reviews/rules");
const { reviewInputSchema } = await import("@/modules/reviews/schema");
const { submitReview } = await import("@/modules/reviews/actions");
const { moderateReview, deleteReview } = await import("@/modules/reviews/admin-actions");
const { verifiedOrderFor } = await import("@/modules/reviews/queries");
const { productJsonLd } = await import("@/modules/ecommerce/seo");

const IDLE = { ok: false as const, message: "" };
function form(over: Record<string, string> = {}) {
  const fd = new FormData();
  const base = { productId: "p1", rating: "4", name: "Ayesha Khan", title: "Sharp", body: "Very sharp out of the box and well packed.", website: "" };
  for (const [k, v] of Object.entries({ ...base, ...over })) fd.set(k, v);
  return fd;
}

beforeEach(() => {
  mem.role = "OWNER";
  mem.session = { customer: { id: "c1", name: "Ayesha Khan" } };
  mem.limitOk = true;
  mem.reviews = [];
  mem.links = [];
  mem.delivered = null;
  mem.orderWhere = null;
  mem.productVisible = true;
  mem.reviewsSetting = true;
  mem.updates = [];
  mem.creates = [];
  mem.racer = null;
  mem.calls = { soon: 0, now: 0, admin: 0, audit: [] };
});

describe("rating summary", () => {
  it("averages to one decimal with a 5→1 histogram and the verified count", () => {
    const s = ratingSummary([
      { rating: 5, count: 2, verified: true },
      { rating: 5, count: 1, verified: false },
      { rating: 4, count: 1, verified: true },
      { rating: 3, count: 1 },
    ]);
    expect(s).toEqual({ average: 4.4, count: 5, verified: 3, histogram: { 1: 0, 2: 0, 3: 1, 4: 1, 5: 3 } });
    expect(histogramPercent(s, 5)).toBe(60);
    expect(histogramPercent(s, 1)).toBe(0);
  });

  it("ignores ratings outside 1–5 and empty groups; no reviews = 0 (never a default rating)", () => {
    expect(ratingSummary([{ rating: 0, count: 3 }, { rating: 6, count: 1 }, { rating: 2, count: 0 }])).toEqual(EMPTY_SUMMARY);
    expect(ratingSummary([{ rating: 4, count: 2 }, { rating: 5, count: 1 }]).average).toBe(4.3);
  });
});

describe("where reviews apply", () => {
  it("shops only, never pharmacies, and the owner can turn them off", () => {
    expect(reviewsEnabled(["ecommerce"], { reviews: true })).toBe(true);
    expect(reviewsEnabled(["ecommerce"], undefined)).toBe(true);
    expect(reviewsEnabled(["ecommerce"], { reviews: false })).toBe(false);
    expect(reviewsEnabled(["ecommerce", "medical"], { reviews: true })).toBe(false);
    expect(reviewsEnabled(["restaurant"], { reviews: true })).toBe(false);
  });
});

describe("review text language", () => {
  it("marks each text by its script, so screen readers use the right voice on either language page", () => {
    expect(scriptLang("Very sharp out of the box")).toBe("en");
    expect(scriptLang("بہت تیز دھار، پیکنگ بھی اچھی تھی")).toBe("ur");
    expect(scriptLang("bohat acha blade hai")).toBe("en"); // Roman Urdu is Latin script
    expect(scriptLang("Damascus چاقو بہت اچھا ہے")).toBe("ur"); // mostly Urdu
    expect(scriptLang("5/5 !!")).toBeUndefined();
    expect(scriptLang(null)).toBeUndefined();
  });
});

describe("validation", () => {
  it("cleans text, coerces the rating and enforces the lengths", () => {
    const ok = reviewInputSchema.parse({ productId: "p1", rating: "5", name: " Ali‮  Raza ", title: "", body: "Line one\r\nline two is long enough." });
    expect(ok.name).toBe("Ali Raza");
    expect(ok.rating).toBe(5);
    expect(ok.body).toBe("Line one\nline two is long enough.");
    expect(reviewInputSchema.safeParse({ productId: "p1", rating: "", name: "Ali", body: "x".repeat(30) }).success).toBe(false);
    expect(reviewInputSchema.safeParse({ productId: "p1", rating: "6", name: "Ali", body: "x".repeat(30) }).success).toBe(false);
    expect(reviewInputSchema.safeParse({ productId: "p1", rating: "3", name: "Ali", body: "too short" }).success).toBe(false);
    expect(reviewInputSchema.safeParse({ productId: "p1", rating: "3", name: "Ali", body: "x".repeat(2001) }).success).toBe(false);
  });

  it("the action answers with localized field errors and writes nothing", async () => {
    const r = await submitReview(IDLE, form({ rating: "", body: "short" }));
    expect(r.ok).toBe(false);
    expect(!r.ok && r.fieldErrors).toMatchObject({ rating: expect.stringMatching(/1 to 5/), body: expect.stringMatching(/20/) });
    expect(mem.creates).toHaveLength(0);
  });
});

describe("submit", () => {
  it("a guest (no session) is told to sign in", async () => {
    mem.session = null;
    const r = await submitReview(IDLE, form());
    expect(r.ok).toBe(false);
    expect(r.signIn).toBe(true);
    expect(mem.creates).toHaveLength(0);
  });

  it("the honeypot pretends success without writing", async () => {
    const r = await submitReview(IDLE, form({ website: "http://spam.example" }));
    expect(r.ok).toBe(true);
    expect(mem.creates).toHaveLength(0);
  });

  it("reviews turned off, or a product the shop does not show, are refused", async () => {
    mem.reviewsSetting = false;
    expect((await submitReview(IDLE, form())).ok).toBe(false);
    mem.reviewsSetting = true;
    mem.productVisible = false;
    expect((await submitReview(IDLE, form())).ok).toBe(false);
    expect(mem.creates).toHaveLength(0);
  });

  it("the per-customer budget stops a flood", async () => {
    mem.limitOk = false;
    const r = await submitReview(IDLE, form());
    expect(!r.ok && r.message).toMatch(/several reviews/);
    expect(mem.creates).toHaveLength(0);
  });

  it("a new review is PENDING, unverified without a delivered linked order", async () => {
    const r = await submitReview(IDLE, form());
    expect(r.ok).toBe(true);
    expect(mem.creates[0]).toMatchObject({ tenantId: "t1", productId: "p1", customerId: "c1", status: "PENDING", verified: false, orderId: null, rating: 4 });
    expect(mem.calls.soon).toBe(0);
  });

  it("verified only through a DELIVERED order linked to the account that contains the product", async () => {
    mem.links = ["order:o9", "not-a-link"];
    mem.delivered = { id: "o9" };
    await submitReview(IDLE, form());
    expect(mem.creates[0]).toMatchObject({ verified: true, orderId: "o9" });
    expect(mem.orderWhere).toMatchObject({ tenantId: "t1", id: { in: ["o9"] }, status: "DELIVERED", items: { some: { productId: "p1" } } });
  });

  it("no linked orders: no order lookup at all", async () => {
    expect(await verifiedOrderFor("t1", "c1", "p1")).toBeNull();
    expect(mem.orderWhere).toBeNull();
  });

  it("a second submit edits the same review, back to PENDING (published → the page refreshes)", async () => {
    mem.reviews = [{ id: "r1", tenantId: "t1", productId: "p1", customerId: "c1", status: "APPROVED", rating: 5 }];
    const r = await submitReview(IDLE, form({ rating: "3" }));
    expect(r.ok).toBe(true);
    expect(mem.creates).toHaveLength(0);
    expect(mem.reviews).toHaveLength(1);
    expect(mem.reviews[0]).toMatchObject({ status: "PENDING", rating: 3 });
    expect(mem.updates[0].createdAt).toBeInstanceOf(Date);
    expect(mem.calls.soon).toBe(1);
  });

  it("two submits racing each other leave exactly one review: the older one, whichever request runs the cleanup", async () => {
    for (const racer of ["before", "after"] as const) {
      mem.reviews = [];
      mem.racer = racer;
      const r = await submitReview(IDLE, form());
      expect(r.ok).toBe(true);
      expect(mem.reviews).toHaveLength(1);
      expect(mem.reviews[0].id).toMatch(racer === "before" ? /^race/ : /^own/);
    }
  });

  it("editing a pending review does not touch the public pages", async () => {
    mem.reviews = [{ id: "r1", tenantId: "t1", productId: "p1", customerId: "c1", status: "PENDING", rating: 5 }];
    await submitReview(IDLE, form());
    expect(mem.calls.soon).toBe(0);
  });
});

describe("moderation", () => {
  it("transitions that change the public page", () => {
    expect(moderationChangesPublic("PENDING", "APPROVED")).toBe(true);
    expect(moderationChangesPublic("APPROVED", "REJECTED")).toBe(true);
    expect(moderationChangesPublic("APPROVED", "DELETED")).toBe(true);
    expect(moderationChangesPublic("PENDING", "REJECTED")).toBe(false);
    expect(moderationChangesPublic("REJECTED", "DELETED")).toBe(false);
    expect(moderationChangesPublic("APPROVED", "APPROVED")).toBe(false);
  });

  it("approve refreshes the store pages and writes the audit log (any admin role)", async () => {
    mem.role = "STAFF";
    mem.reviews = [{ id: "r1", tenantId: "t1", productId: "p1", customerId: "c1", status: "PENDING", rating: 4 }];
    const r = await moderateReview("r1", "APPROVED");
    expect(r.ok).toBe(true);
    expect(mem.reviews[0].status).toBe("APPROVED");
    expect(mem.calls).toMatchObject({ now: 1, admin: 0, audit: ["review.approve"] });
  });

  it("rejecting a pending review only re-renders the admin", async () => {
    mem.reviews = [{ id: "r1", tenantId: "t1", productId: "p1", customerId: "c1", status: "PENDING", rating: 4 }];
    await moderateReview("r1", "REJECTED");
    expect(mem.calls).toMatchObject({ now: 0, admin: 1, audit: ["review.reject"] });
  });

  it("other tenants' reviews and unknown statuses are refused", async () => {
    mem.reviews = [{ id: "r1", tenantId: "t2", productId: "p1", customerId: "c1", status: "PENDING", rating: 4 }];
    expect((await moderateReview("r1", "APPROVED")).ok).toBe(false);
    expect((await moderateReview("r1", "SPAM")).ok).toBe(false);
    expect(mem.reviews[0].status).toBe("PENDING");
  });

  it("delete: owner / admin only; a published review's removal refreshes the pages", async () => {
    mem.reviews = [{ id: "r1", tenantId: "t1", productId: "p1", customerId: "c1", status: "APPROVED", rating: 2 }];
    mem.role = "STAFF";
    const denied = await deleteReview("r1");
    expect(!denied.ok && denied.message).toMatch(/permission/i);
    expect(mem.reviews).toHaveLength(1);
    mem.role = "ADMIN";
    expect((await deleteReview("r1")).ok).toBe(true);
    expect(mem.reviews).toHaveLength(0);
    expect(mem.calls).toMatchObject({ now: 1, audit: ["review.delete"] });
  });
});

describe("JSON-LD", () => {
  const tc = { tenant: { id: "t1", name: "Blade House" }, settings: { business: {}, contact: {}, social: {}, languages: { urduEnabled: false, defaultLang: "en" } }, host: "shop.example.pk", category: { key: "blades" } } as never;
  const product = {
    id: "p1",
    slug: "katana",
    name: { en: "Katana" },
    shortDesc: { en: "" },
    description: { en: "" },
    seo: {},
    price: 25000,
    trackStock: false,
    stock: 0,
    variants: [],
    images: [],
    attributes: [],
    specs: [],
    category: null,
    sku: null,
  } as never;
  const review = { id: "r1", name: "Hamza", rating: 5, title: "Great", body: "Sharp and balanced.", verified: true, date: "2026-11-02T10:00:00.000Z" };

  it("no rating without approved reviews", () => {
    expect(productJsonLd(tc, product, "en")).not.toHaveProperty("aggregateRating");
    const ld = productJsonLd(tc, product, "en", undefined, { summary: EMPTY_SUMMARY, reviews: [] });
    expect(ld).not.toHaveProperty("aggregateRating");
    expect(ld).not.toHaveProperty("review");
  });

  it("aggregateRating + at most 5 reviews from the approved ones", () => {
    const summary = ratingSummary([{ rating: 5, count: 5 }, { rating: 4, count: 2 }]);
    const ld = productJsonLd(tc, product, "en", undefined, { summary, reviews: Array.from({ length: 6 }, (_, i) => ({ ...review, id: `r${i}` })) }) as Record<string, unknown>;
    expect(ld.aggregateRating).toEqual({ "@type": "AggregateRating", ratingValue: 4.7, reviewCount: 7, bestRating: 5, worstRating: 1 });
    const items = ld.review as Record<string, unknown>[];
    expect(items).toHaveLength(5);
    expect(items[0]).toMatchObject({ "@type": "Review", author: { "@type": "Person", name: "Hamza" }, datePublished: "2026-11-02", name: "Great", reviewRating: { ratingValue: 5 } });
  });
});

describe("blades-01 demo reviews", async () => {
  const { FORGE_CATALOGUE, FORGE_PRODUCT_REVIEWS } = await import("../../prisma/seed/blades-01");
  const names = new Set(FORGE_CATALOGUE.products.map((p) => p.name));

  it("look real: 6–8 catalogue products, 1–3 each, mixed 3–5 stars, some unverified, specific text", () => {
    const per = new Map<string, number>();
    for (const r of FORGE_PRODUCT_REVIEWS) {
      expect(names.has(r.product), r.product).toBe(true);
      per.set(r.product, (per.get(r.product) ?? 0) + 1);
      expect(r.rating).toBeGreaterThanOrEqual(3);
      expect(r.body.length).toBeGreaterThanOrEqual(20);
      expect(r.daysAgo).toBeGreaterThan(0);
    }
    expect(per.size).toBeGreaterThanOrEqual(6);
    expect(per.size).toBeLessThanOrEqual(8);
    expect(Math.max(...per.values())).toBeLessThanOrEqual(3);
    expect(new Set(FORGE_PRODUCT_REVIEWS.map((r) => r.rating)).size).toBeGreaterThanOrEqual(3);
    expect(FORGE_PRODUCT_REVIEWS.some((r) => !r.verified)).toBe(true);
    expect(FORGE_PRODUCT_REVIEWS.some((r) => /[؀-ۿ]/.test(r.body))).toBe(true);
  });
});
