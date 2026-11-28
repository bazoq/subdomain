import { beforeEach, describe, expect, it, vi } from "vitest";
import { CATEGORY_MAP } from "@/lib/categories";
import { parseSettings } from "@/lib/tenant-settings";
import type { TenantContext } from "@/server/tenant";
import type { ProductDTO, VariantDTO } from "@/modules/ecommerce/types";

/**
 * One price rule for the whole storefront: the product page / cart (`effectivePrice`), the product JSON-LD and the
 * authoritative server re-pricing in `placeOrder` must agree. A variant without a positive price of its own falls
 * back to the product price (a 0 variant price must never make the item free at checkout).
 */

const state = vi.hoisted(() => ({
  products: [] as unknown[],
  coupon: null as unknown,
  orderData: null as Record<string, unknown> | null,
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), updateTag: vi.fn(), refresh: vi.fn() }));
vi.mock("@/server/db", () => {
  const tx = {
    order: {
      aggregate: vi.fn(async () => ({ _max: { number: 41 } })),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        state.orderData = data;
        return { id: "ord_1", number: data.number };
      }),
    },
    customer: { upsert: vi.fn(async () => ({ id: "cus_1" })) },
    prescription: { create: vi.fn() },
    productVariant: { updateMany: vi.fn(async () => ({ count: 1 })) },
    product: { updateMany: vi.fn(async () => ({ count: 1 })) },
    coupon: { updateMany: vi.fn(async () => ({ count: 1 })) },
  };
  return {
    db: {
      product: { findMany: vi.fn(async () => state.products) },
      shippingZone: { findMany: vi.fn(async () => []) },
      coupon: { findFirst: vi.fn(async () => state.coupon) },
      media: { findFirst: vi.fn() },
      $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
    },
    isUniqueViolation: () => false,
    json: (v: unknown) => v,
  };
});

function ctx(): TenantContext {
  const cat = CATEGORY_MAP.clothing;
  const settings = parseSettings({});
  settings.commerce = { ...settings.commerce, codEnabled: true, minOrder: 0, defaultShippingFee: 200, freeShippingAbove: undefined };
  return {
    tenant: { id: "t_1", slug: "acme", name: "Acme", category: cat.key, templateId: `${cat.key}-01`, status: "ACTIVE", isDemo: false } as unknown as TenantContext["tenant"],
    settings,
    category: cat,
    host: "acme.pk",
  };
}

vi.mock("@/server/site", () => ({ requireRequestTenant: vi.fn(async () => ctx()), currentLang: vi.fn(async () => "en") }));
vi.mock("@/server/rate-limit", () => ({ clientIp: vi.fn(async () => "1.2.3.4"), rateLimit: vi.fn(async () => ({ ok: true })) }));
vi.mock("@/server/notify", () => ({ notifyTenant: vi.fn(async () => undefined), replyWhatsAppLink: () => null }));
vi.mock("@/server/audit", () => ({ audit: vi.fn() }));
vi.mock("@/server/auth/guards", () => ({ requireTenantAdminAction: vi.fn() }));
vi.mock("@/modules/ecommerce/idempotency", () => ({ findOrderByIdempotencyKey: vi.fn(async () => null) }));
vi.mock("@/modules/shared/module-gate", () => ({ hasModule: () => true }));

const { effectivePrice, minPrice } = await import("@/modules/ecommerce/pricing");
const { productJsonLd } = await import("@/modules/ecommerce/seo");
const { placeOrder } = await import("@/modules/ecommerce/actions");

function variant(overrides: Partial<VariantDTO> = {}): VariantDTO {
  return { id: "v_1", name: "M", options: {}, price: null, sku: null, stock: 5, imageUrl: null, isActive: true, ...overrides } as unknown as VariantDTO;
}

function product(overrides: Partial<ProductDTO> = {}): ProductDTO {
  return {
    id: "p_1",
    slug: "kurta",
    name: { en: "Kurta" },
    shortDesc: { en: "" },
    description: { en: "" },
    price: 2500,
    comparePrice: 3000,
    sku: null,
    stock: 10,
    trackStock: false,
    images: [],
    attributes: [],
    specs: [],
    tags: [],
    isFeatured: false,
    requiresPrescription: false,
    genericName: null,
    manufacturer: null,
    dosageForm: null,
    strength: null,
    category: null,
    variants: [],
    seo: {},
    createdAt: "2026-09-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("effectivePrice", () => {
  it("uses the variant's own positive price, else the product (sale) price", () => {
    const p = product();
    expect(effectivePrice(p)).toBe(2500);
    expect(effectivePrice(p, variant({ price: 2800 }))).toBe(2800);
    expect(effectivePrice(p, variant({ price: null }))).toBe(2500);
    expect(effectivePrice(p, variant({ price: 0 }))).toBe(2500);
    expect(effectivePrice(p, variant({ price: -1 }))).toBe(2500);
  });
});

describe("productJsonLd offers", () => {
  it("prices variants with effectivePrice (a 0 variant price is not a Rs 0 offer)", () => {
    const p = product({ variants: [variant({ id: "a", price: 0 }), variant({ id: "b", price: 2900 })] });
    const ld = productJsonLd(ctx(), p, "en") as { offers: Record<string, unknown> };
    expect(ld.offers["@type"]).toBe("AggregateOffer");
    expect(ld.offers.lowPrice).toBe(2500);
    expect(ld.offers.highPrice).toBe(2900);
    expect(ld.offers.lowPrice).toBe(minPrice(p));
  });

  it("collapses to a single Offer when every variant resolves to the same price", () => {
    const p = product({ variants: [variant({ id: "a", price: null }), variant({ id: "b", price: 0 })] });
    const ld = productJsonLd(ctx(), p, "en") as { offers: Record<string, unknown> };
    expect(ld.offers).toMatchObject({ "@type": "Offer", price: 2500, priceCurrency: "PKR" });
  });
});

describe("placeOrder pricing", () => {
  const checkout = {
    items: [
      { productId: "p_1", variantId: "v_zero", qty: 2 },
      { productId: "p_1", variantId: "v_own", qty: 1 },
    ],
    name: "Ali Khan",
    phone: "0300-1234567",
    address: "House 1, Street 2, Gulberg",
    city: "Lahore",
  };

  beforeEach(() => {
    state.orderData = null;
    state.coupon = null;
    state.products = [
      {
        id: "p_1",
        name: { en: "Kurta" },
        price: 2500,
        comparePrice: 3000,
        stock: 10,
        trackStock: false,
        images: [],
        requiresPrescription: false,
        variants: [
          { id: "v_zero", name: "M", price: 0, stock: 5, imageUrl: null, isActive: true },
          { id: "v_own", name: "XL", price: 2800, stock: 5, imageUrl: null, isActive: true },
        ],
      },
    ];
  });

  it("charges the effective price per line and totals from it", async () => {
    const res = await placeOrder(checkout);
    expect(res.ok).toBe(true);
    const data = state.orderData!;
    const items = (data.items as { create: { unitPrice: number; quantity: number; total: number }[] }).create;
    expect(items.map((i) => i.unitPrice)).toEqual([2500, 2800]);
    expect(items.map((i) => i.total)).toEqual([5000, 2800]);
    expect(data.subtotal).toBe(7800);
    expect(data.shipping).toBe(200);
    expect(data.discount).toBe(0);
    expect(data.total).toBe(8000);
  });

  it("applies a percent coupon to the effective-price subtotal", async () => {
    state.coupon = { id: "c_1", code: "SAVE10", type: "PERCENT", value: 10, minOrder: 0, maxUses: null, usedCount: 0, expiresAt: null, isActive: true };
    const res = await placeOrder({ ...checkout, couponCode: "save10" });
    expect(res.ok).toBe(true);
    const data = state.orderData!;
    expect(data.subtotal).toBe(7800);
    expect(data.discount).toBe(780);
    expect(data.total).toBe(7800 - 780 + 200);
    expect(data.couponCode).toBe("SAVE10");
  });
});
