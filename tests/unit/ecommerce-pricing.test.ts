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
  /** the tenant's product categories (P3b: a paused category stops its products being sold) */
  categories: [] as Array<{ id: string; parentId: string | null; sortOrder: number; isActive: boolean }>,
  coupon: null as unknown,
  orderData: null as Record<string, unknown> | null,
  /** CRM row already on file for the phone (null = first order) */
  customer: null as Record<string, unknown> | null,
  customerCreate: null as Record<string, unknown> | null,
  customerUpdate: null as Record<string, unknown> | null,
  payments: [] as Record<string, unknown>[],
  openOrders: 0,
  zones: [] as unknown[],
  /** order row read by updateOrderStatus */
  orderRow: null as Record<string, unknown> | null,
  couponCalls: [] as Record<string, unknown>[],
  /** applied to the parsed settings of the test tenant */
  patch: null as null | ((s: Record<string, unknown>) => void),
  /** C3: raw customer cookie value of the request, the Session row behind it, links created, account row lookups */
  cookie: null as string | null,
  sessionRow: null as Record<string, unknown> | null,
  sessionLookups: [] as unknown[],
  links: [] as Record<string, unknown>[],
  accountRow: null as Record<string, unknown> | null,
  purchases: [] as Record<string, unknown>[],
}));

// C3: the real customer-session module runs against these cookies / rows
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (name === "sf_customer" && state.cookie ? { value: state.cookie } : undefined), set: vi.fn(), delete: vi.fn() }),
  headers: async () => new Headers(),
}));
vi.mock("@/modules/marketing/server-events", () => ({
  queueServerPurchase: vi.fn(async (_tc: unknown, order: Record<string, unknown>) => {
    state.purchases.push(order);
  }),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), updateTag: vi.fn(), refresh: vi.fn() }));
vi.mock("@/server/db", () => {
  const tx = {
    order: {
      findFirst: vi.fn(async () => state.orderRow),
      updateMany: vi.fn(async () => ({ count: 1 })),
      aggregate: vi.fn(async () => ({ _max: { number: 41 } })),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        state.orderData = data;
        return { id: "ord_1", number: data.number };
      }),
    },
    customerToken: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        state.links.push(data);
        return { id: "tok_1" };
      }),
    },
    customer: {
      findFirst: vi.fn(async () => state.accountRow),
      findUnique: vi.fn(async () => state.customer),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        state.customerCreate = data;
        return { id: "cus_new", email: data.email ?? null, address: data.address, city: data.city };
      }),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        state.customerUpdate = data;
        return {};
      }),
    },
    payment: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        state.payments.push(data);
        return { id: `pay_${state.payments.length}` };
      }),
    },
    prescription: { create: vi.fn() },
    productVariant: { updateMany: vi.fn(async () => ({ count: 1 })) },
    product: { updateMany: vi.fn(async () => ({ count: 1 })), findFirst: vi.fn(async () => ({ trackStock: true })) },
    coupon: {
      updateMany: vi.fn(async (args: Record<string, unknown>) => {
        state.couponCalls.push(args);
        return { count: 1 };
      }),
    },
  };
  return {
    db: {
      product: { findMany: vi.fn(async () => state.products) },
      productCategory: { findMany: vi.fn(async () => state.categories) },
      shippingZone: { findMany: vi.fn(async () => state.zones) },
      order: { count: vi.fn(async () => state.openOrders) },
      payment: { updateMany: vi.fn() },
      coupon: { findFirst: vi.fn(async () => state.coupon) },
      media: { findFirst: vi.fn() },
      session: {
        findUnique: vi.fn(async (args: unknown) => {
          state.sessionLookups.push(args);
          return state.sessionRow;
        }),
      },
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
  state.patch?.(settings as unknown as Record<string, unknown>);
  return {
    tenant: { id: "t_1", slug: "acme", name: "Acme", category: cat.key, templateId: `${cat.key}-01`, status: "ACTIVE", isDemo: false } as unknown as TenantContext["tenant"],
    settings,
    category: cat,
    host: "acme.pk",
  };
}

vi.mock("@/server/site", () => ({ requireRequestTenant: vi.fn(async () => ctx()), currentLang: vi.fn(async () => "en") }));
vi.mock("@/server/rate-limit", () => ({ clientIp: vi.fn(async () => "1.2.3.4"), rateLimit: vi.fn(async () => ({ ok: true })) }));
vi.mock("@/server/notify", () => ({ notifyTenant: vi.fn(async () => undefined), sendEmail: vi.fn(async () => undefined), replyWhatsAppLink: () => null, trustedHosts: () => [] }));
vi.mock("@/server/audit", () => ({ audit: vi.fn() }));
vi.mock("@/server/auth/guards", () => ({ requireTenantAdminAction: vi.fn() }));
vi.mock("@/modules/ecommerce/idempotency", () => ({ findOrderByIdempotencyKey: vi.fn(async () => null) }));
vi.mock("@/modules/shared/module-gate", () => ({ hasModule: () => true }));

const { effectivePrice, minPrice } = await import("@/modules/ecommerce/pricing");
const { productJsonLd } = await import("@/modules/ecommerce/seo");
const { getCartRules, placeOrder, updateOrderStatus } = await import("@/modules/ecommerce/actions");
const guards = await import("@/server/auth/guards");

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
    codAllowed: true,
    madeToOrder: false,
    leadTimeDays: null,
    advanceType: "NONE",
    advanceValue: 0,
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

  it("url, @id and offer url are the page in its language (Urdu under /ur on an English-default store)", () => {
    state.patch = (s) => {
      (s as { languages: unknown }).languages = { urduEnabled: true, defaultLang: "en" };
    };
    try {
      const ur = productJsonLd(ctx(), product(), "ur") as { url: string; "@id": string; offers: Record<string, unknown> };
      expect(ur.url).toBe("https://acme.pk/ur/shop/kurta");
      expect(ur["@id"]).toBe("https://acme.pk/ur/shop/kurta#product");
      expect(ur.offers.url).toBe("https://acme.pk/ur/shop/kurta");
      expect((productJsonLd(ctx(), product(), "en") as { url: string }).url).toBe("https://acme.pk/shop/kurta");
    } finally {
      state.patch = null;
    }
    // an English-only store never prefixes, even when asked for Urdu
    expect((productJsonLd(ctx(), product(), "ur") as { url: string }).url).toBe("https://acme.pk/shop/kurta");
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
    consent: true,
  };

  beforeEach(() => {
    state.orderData = null;
    state.coupon = null;
    state.customer = null;
    state.customerCreate = null;
    state.customerUpdate = null;
    state.payments = [];
    state.openOrders = 0;
    state.zones = [];
    state.patch = null;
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
    expect(res).toMatchObject({ ok: true });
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

/**
 * C1 payment rules, consent and abuse guards in placeOrder (security review 1-A, 1-C, 1-F, 1-G, 1-H). The amounts
 * are the hand calculations from docs/work-log/blades-01-production/commerce-core.md.
 */
describe("placeOrder payments + guards", () => {
  const base = { name: "Ali Khan", phone: "0300-1234567", address: "House 1, Street 2, Gulberg", city: "Lahore", consent: true };
  const ready = { id: "p_ready", name: { en: "Ready knife" }, price: 2500, stock: 10, trackStock: true, images: [], requiresPrescription: false, variants: [], codAllowed: true, madeToOrder: false, leadTimeDays: null, advanceType: "NONE", advanceValue: 0 };
  const mto = { ...ready, id: "p_mto", name: { en: "Custom knife" }, price: 10_000, stock: 0, madeToOrder: true, leadTimeDays: 7, advanceType: "PERCENT", advanceValue: 30 };
  const full = { ...ready, id: "p_full", name: { en: "Full knife" }, price: 5_000, advanceType: "FULL" };
  const noCod = { ...ready, id: "p_nocod", name: { en: "No COD knife" }, price: 3_000, codAllowed: false };
  const enableManual = (s: Record<string, unknown>) => {
    const p = s.payments as Record<string, unknown>;
    p.bank = { enabled: true, accounts: [{ bank: "Meezan Bank", accountTitle: "Acme Blades", accountNumber: "01234567890", iban: "" }], instructions: "" };
    p.jazzcash = { enabled: true, number: "03001234567", title: "Acme Blades" };
  };

  beforeEach(() => {
    state.orderData = null;
    state.coupon = null;
    state.customer = null;
    state.customerCreate = null;
    state.customerUpdate = null;
    state.payments = [];
    state.openOrders = 0;
    state.zones = [];
    state.patch = enableManual;
    state.products = [ready, mto, full, noCod];
    state.categories = [];
    state.cookie = null;
    state.sessionRow = null;
    state.sessionLookups = [];
    state.links = [];
    state.accountRow = null;
    state.purchases = [];
  });

  const order = (items: { productId: string; qty: number }[], extra: Record<string, unknown> = {}) => placeOrder({ ...base, items: items.map((i) => ({ ...i, variantId: null })), ...extra });
  const rows = () => state.payments.map((p) => [p.method, p.kind, p.amount, p.status]);

  it("(a) ready item, COD: one COD FULL row for the whole total, nothing up front", async () => {
    const res = await order([{ productId: "p_ready", qty: 2 }], { paymentMethod: "COD", expectedTotal: 5_200, expectedPayNow: 0 });
    expect(res.ok).toBe(true);
    // 2 × 2,500 + Lahore default 200 = 5,200
    expect(state.orderData).toMatchObject({ total: 5_200, paymentMethod: "COD", paymentStatus: "UNPAID", amountPaid: 0, advanceDue: 0, consentVersion: expect.any(String) });
    expect(state.orderData!.consentAt).toBeInstanceOf(Date);
    expect(rows()).toEqual([["COD", "FULL", 5_200, "PENDING"]]);
  });

  it("(b) made-to-order 30% via bank transfer: advance now + COD balance, stock never touched, lead time stored", async () => {
    const res = await order([{ productId: "p_mto", qty: 1 }], { paymentMethod: "BANK_TRANSFER", expectedTotal: 10_200, expectedPayNow: 3_000 });
    expect(res.ok).toBe(true);
    // 10,000 + 200 = 10,200; advance ceil(30% × 10,000) = 3,000; balance 7,200
    expect(state.orderData).toMatchObject({ total: 10_200, advanceDue: 3_000, leadTimeDays: 7, paymentStatus: "UNPAID" });
    const items = (state.orderData!.items as { create: Record<string, unknown>[] }).create;
    expect(items[0]).toMatchObject({ madeToOrder: true, advance: 3_000 });
    expect(rows()).toEqual([
      ["BANK_TRANSFER", "ADVANCE", 3_000, "PENDING"],
      ["COD", "BALANCE", 7_200, "PENDING"],
    ]);
  });

  it("(b') an advance item cannot be ordered with plain COD", async () => {
    const res = await order([{ productId: "p_mto", qty: 1 }], { paymentMethod: "COD" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.fieldErrors?.paymentMethod).toBeTruthy();
    expect(state.orderData).toBeNull();
  });

  it("(c) FULL item via JazzCash: the item is prepaid, shipping stays cash on delivery", async () => {
    const res = await order([{ productId: "p_full", qty: 1 }], { paymentMethod: "JAZZCASH_WALLET", expectedTotal: 5_200, expectedPayNow: 5_000 });
    expect(res.ok).toBe(true);
    expect(rows()).toEqual([
      ["JAZZCASH_WALLET", "ADVANCE", 5_000, "PENDING"],
      ["COD", "BALANCE", 200, "PENDING"],
    ]);
  });

  it("(d) mixed cart with a COD-disabled item: everything is paid up front", async () => {
    const res = await order(
      [
        { productId: "p_ready", qty: 1 },
        { productId: "p_mto", qty: 1 },
        { productId: "p_nocod", qty: 1 },
      ],
      { paymentMethod: "BANK_TRANSFER", expectedTotal: 15_700, expectedPayNow: 15_700 },
    );
    expect(res.ok).toBe(true);
    // 2,500 + 10,000 + 3,000 + 200 = 15,700; COD blocked by p_nocod → full prepayment
    expect(rows()).toEqual([["BANK_TRANSFER", "FULL", 15_700, "PENDING"]]);
    expect(state.orderData).toMatchObject({ advanceDue: 15_700, leadTimeDays: 7 });
  });

  it("a switched-off method is refused", async () => {
    state.patch = null;
    const res = await order([{ productId: "p_ready", qty: 1 }], { paymentMethod: "BANK_TRANSFER" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.fieldErrors?.paymentMethod).toBeTruthy();
  });

  it("1-F: a stale shown total places nothing and returns the server's amounts", async () => {
    const res = await order([{ productId: "p_ready", qty: 1 }], { paymentMethod: "COD", expectedTotal: 2_000 });
    expect(res.ok).toBe(true);
    expect(res.ok && res.data && "priceChanged" in res.data ? res.data : null).toMatchObject({ priceChanged: true, total: 2_700, payNow: 0, onDelivery: 2_700, lines: [{ productId: "p_ready", unitPrice: 2_500 }] });
    expect(state.orderData).toBeNull();
  });

  it("consent is required (C11)", async () => {
    const res = await order([{ productId: "p_ready", qty: 1 }], { consent: false });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.fieldErrors?.consent).toBeTruthy();
    expect(state.orderData).toBeNull();
  });

  it("1-C: a filled honeypot pretends success and stores nothing", async () => {
    const res = await order([{ productId: "p_ready", qty: 1 }], { website: "http://spam.example" });
    expect(res.ok).toBe(true);
    expect(res.ok && res.data && "number" in res.data ? res.data.number : -1).toBe(0);
    expect(state.orderData).toBeNull();
  });

  it("C9: a tampered request cannot change what is charged (money fields, payment state, coupon, product, qty, city)", async () => {
    // forged money / payment fields on the line and the order are not in the schema: the catalogue price is charged
    const forged = await placeOrder({
      ...base,
      paymentMethod: "COD",
      items: [{ productId: "p_ready", variantId: null, qty: 1, unitPrice: 1, price: 1, total: 1 }],
      subtotal: 1,
      shipping: 0,
      discount: 99_999,
      total: 1,
      paymentStatus: "PAID",
      amountPaid: 99_999,
      advanceDue: 0,
      status: "DELIVERED",
    } as never);
    expect(forged.ok).toBe(true);
    expect(state.orderData).toMatchObject({ subtotal: 2_500, shipping: 200, discount: 0, total: 2_700, paymentStatus: "UNPAID", amountPaid: 0 });
    expect(state.orderData).not.toHaveProperty("status", "DELIVERED");

    // a coupon code the store does not have is refused on its field; nothing is placed
    state.orderData = null;
    const fake = await order([{ productId: "p_ready", qty: 1 }], { paymentMethod: "COD", couponCode: "FREE100" });
    expect(fake).toMatchObject({ ok: false, fieldErrors: { couponCode: expect.any(String) } });
    expect(state.orderData).toBeNull();

    // unknown product, zero / negative / fractional / huge quantities: nothing is placed
    for (const items of [[{ productId: "p_nope", qty: 1 }], [{ productId: "p_ready", qty: 0 }], [{ productId: "p_ready", qty: -2 }], [{ productId: "p_ready", qty: 1.5 }], [{ productId: "p_ready", qty: 1e9 }]]) {
      state.orderData = null;
      const res = await order(items, { paymentMethod: "COD" });
      expect(res.ok).toBe(false);
      expect(state.orderData).toBeNull();
    }

    // a city the store does not list ships at the catch-all fee, never free
    state.zones = [
      { id: "z1", name: "Lahore", cities: ["Lahore"], fee: 150, freeAbove: null, etaDays: "1-2", isActive: true, sortOrder: 0 },
      { id: "z2", name: "Rest of Pakistan", cities: [], fee: 400, freeAbove: null, etaDays: "3-5", isActive: true, sortOrder: 1 },
    ];
    state.orderData = null;
    const away = await order([{ productId: "p_ready", qty: 1 }], { paymentMethod: "COD", city: "Nowhere\u202E" });
    expect(away.ok).toBe(true);
    expect(state.orderData).toMatchObject({ shipping: 400, total: 2_900 });
  });

  it("1-A: quantity / line caps and the open-orders-per-phone limit", async () => {
    const tooMany = await order([{ productId: "p_ready", qty: 11 }]);
    expect(tooMany.ok).toBe(false);
    const merged = await order([
      { productId: "p_ready", qty: 6 },
      { productId: "p_ready", qty: 6 },
    ]);
    expect(merged.ok).toBe(false);
    state.openOrders = 3;
    const open = await order([{ productId: "p_ready", qty: 1 }]);
    expect(open.ok).toBe(false);
    expect(state.orderData).toBeNull();
  });

  it("1-H: 51 lines get their own message, not 'cart is empty'", async () => {
    const items = Array.from({ length: 51 }, (_, i) => ({ productId: `p_${i}`, qty: 1 }));
    const res = await order(items);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.message.toLowerCase()).not.toContain("empty");
      expect(res.message).toMatch(/20/);
    }
  });

  it("P3b: a product whose category is paused (or under a paused parent) is refused like a paused product; uncategorised still sells", async () => {
    state.categories = [
      { id: "swords", parentId: null, sortOrder: 0, isActive: false },
      { id: "katana", parentId: "swords", sortOrder: 0, isActive: true },
      { id: "knives", parentId: null, sortOrder: 1, isActive: true },
    ];
    state.products = [{ ...ready, categoryId: "katana" }, { ...full, categoryId: "knives" }, { ...noCod, categoryId: null }];
    const refused = await order([{ productId: "p_ready", qty: 1 }], { paymentMethod: "COD" });
    expect(refused).toMatchObject({ ok: false, message: "One of the items in your cart is no longer available. Please review your cart." });
    expect(state.orderData).toBeNull();
    // mixed cart: one hidden line refuses the whole order (the visitor reviews the cart)
    expect((await order([{ productId: "p_full", qty: 1 }, { productId: "p_ready", qty: 1 }])).ok).toBe(false);
    // the cart's price / rules refresh leaves the hidden product out, like a paused one
    const rules = await getCartRules(["p_ready", "p_full", "p_nocod"]);
    expect(rules.ok && rules.data ? Object.keys(rules.data).sort() : null).toEqual(["p_full", "p_nocod"]);
    // visible category and no category: sold as before
    expect((await order([{ productId: "p_full", qty: 1 }], { paymentMethod: "BANK_TRANSFER" })).ok).toBe(true);
    // resuming the parent makes the katana sellable again
    state.categories[0].isActive = true;
    expect((await order([{ productId: "p_ready", qty: 1 }], { paymentMethod: "COD" })).ok).toBe(true);
  });

  it("1-H: a line without a variantId key and an order without notes are valid (zod 4 missing keys)", async () => {
    const res = await placeOrder({ ...base, items: [{ productId: "p_ready", qty: 1 }] });
    expect(res).toMatchObject({ ok: true });
  });

  it("1-G: a repeat order never overwrites the CRM record, it only fills empty fields", async () => {
    state.customer = { id: "cus_1", email: null, address: "Old address", city: "Lahore" };
    const res = await order([{ productId: "p_ready", qty: 1 }], { name: "Someone Else", email: "new@example.com", address: "Elsewhere 5" });
    expect(res.ok).toBe(true);
    expect(state.customerCreate).toBeNull();
    expect(state.customerUpdate).toEqual({ email: "new@example.com" });
    expect(state.orderData).toMatchObject({ customerId: "cus_1", customerName: "Someone Else", address: "Elsewhere 5" });
  });

  /* ───────── C3: customer accounts ───────── */
  const TOKEN = "A".repeat(43);
  const future = () => new Date(Date.now() + 86_400_000);
  const accountSession = (over: Record<string, unknown> = {}, customer: Record<string, unknown> = {}) => ({
    id: "ses_1",
    kind: "CUSTOMER",
    tenantId: "t_1",
    expiresAt: future(),
    customer: { id: "cus_acc", tenantId: "t_1", name: "Account Holder", phone: "+923009998888", email: "acc@example.com", address: null, city: null, isActive: true, passwordHash: "$2b$12$x", ...customer },
    ...over,
  });

  it("C3: a guest order is not linked to any account and reads no session row", async () => {
    state.customer = { id: "cus_guest", email: null, address: "A", city: "Lahore" };
    const res = await order([{ productId: "p_ready", qty: 1 }]);
    expect(res.ok).toBe(true);
    expect(state.sessionLookups).toHaveLength(0);
    expect(state.links).toEqual([]);
    expect(state.orderData).toMatchObject({ customerId: "cus_guest" });
    expect(state.purchases[0]).toMatchObject({ customerId: null, items: [{ productId: "p_ready", variantId: null, name: "Ready knife", quantity: 1 }] });
  });

  it("C3: a valid session of this tenant links the order to the account (even with another delivery phone)", async () => {
    state.cookie = TOKEN;
    state.sessionRow = accountSession();
    state.accountRow = { id: "cus_acc", email: "acc@example.com", address: null, city: null };
    state.customer = { id: "cus_other_phone", email: null, address: "X", city: "Y" };
    const res = await order([{ productId: "p_ready", qty: 1 }]);
    expect(res.ok).toBe(true);
    // the cookie is looked up by its keyed hash, never in clear
    const where = (state.sessionLookups[0] as { where: { tokenHash: string } }).where;
    expect(where.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(where.tokenHash).not.toBe(TOKEN);
    expect(state.orderData).toMatchObject({ customerId: "cus_acc", customerPhone: "+923001234567" });
    expect(state.links).toEqual([expect.objectContaining({ tenantId: "t_1", customerId: "cus_acc", purpose: "order_placed", tokenHash: "order:ord_1" })]);
    // only the account's empty fields are filled from the order
    expect(state.customerUpdate).toEqual({ address: "House 1, Street 2, Gulberg", city: "Lahore" });
    expect(state.purchases[0]).toMatchObject({ customerId: "cus_acc" });
  });

  it.each([
    ["another tenant", accountSession({ tenantId: "t_2" }, { tenantId: "t_2" })],
    ["an expired session", accountSession({ expiresAt: new Date(Date.now() - 1000) })],
    ["an admin (TENANT) session", { ...accountSession({ kind: "TENANT" }) }],
    ["a deactivated customer", accountSession({}, { isActive: false })],
    ["a guest row without a password", accountSession({}, { passwordHash: null })],
  ])("C3: %s never links the order (guest checkout instead)", async (_label, row) => {
    state.cookie = TOKEN;
    state.sessionRow = row as Record<string, unknown>;
    state.accountRow = { id: "cus_acc", email: null, address: null, city: null };
    state.customer = { id: "cus_guest", email: null, address: "A", city: "Lahore" };
    const res = await order([{ productId: "p_ready", qty: 1 }]);
    expect(res.ok).toBe(true);
    expect(state.sessionLookups).toHaveLength(1);
    expect(state.links).toEqual([]);
    expect(state.orderData).toMatchObject({ customerId: "cus_guest" });
  });

  it("C3: a malformed cookie is ignored without a database lookup", async () => {
    state.cookie = "short";
    state.sessionRow = accountSession();
    const res = await order([{ productId: "p_ready", qty: 1 }]);
    expect(res.ok).toBe(true);
    expect(state.sessionLookups).toHaveLength(0);
    expect(state.links).toEqual([]);
  });
});

describe("updateOrderStatus coupon release (security 1-G)", () => {
  beforeEach(() => {
    state.couponCalls = [];
    state.orderRow = { id: "ord_9", status: "PENDING", couponCode: "SAVE10", timeline: [], items: [{ productId: "p_ready", variantId: null, quantity: 1, madeToOrder: false }] };
    vi.mocked(guards.requireTenantAdminAction).mockResolvedValue({ ...ctx(), user: { id: "u_1", name: "Owner", role: "OWNER" } } as never);
  });
  it("gives the coupon use back once, on the first cancel, never below 0", async () => {
    const res = await updateOrderStatus("ord_9", "CANCELLED");
    expect(res).toMatchObject({ ok: true });
    expect(state.couponCalls).toHaveLength(1);
    expect(state.couponCalls[0]).toMatchObject({ where: { usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
  });
  it("does not touch the coupon on a non-releasing transition", async () => {
    await updateOrderStatus("ord_9", "CONFIRMED");
    expect(state.couponCalls).toHaveLength(0);
  });
});
