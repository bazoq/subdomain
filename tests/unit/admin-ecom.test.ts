import { beforeEach, describe, expect, it, vi } from "vitest";
import { advanceBlocks, advancePreview, customerOrderMessage, expectedReadyDate, orderMoney, paymentStatusText, pauseCategoryConfirm, recordedKind, refundedTotal, statusChangeCheck, statusEmail, copySlug } from "@/modules/ecommerce/admin-helpers";
import { categoryPath, descendantIds, flattenCategoryTree, parentProblem, reorderSiblings, visibleCategoryIds } from "@/modules/ecommerce/category-tree";
import { bulkProductsSchema, categoryFormSchema, recordPaymentSchema, refundPaymentSchema } from "@/modules/ecommerce/admin-schemas";
import { ORDER_TRANSITIONS, type OrderStatusValue } from "@/modules/ecommerce/types";

/**
 * Workstream C4 (tenant admin, ecommerce): the pure helpers behind the product form, category tree and order screens,
 * and the payment / status / category server actions run against a small in-memory database so the ledger maths
 * (Order.amountPaid / paymentStatus through C1's syncOrderPayment) is exercised for real.
 */

/* ───────────────────────── in-memory database ───────────────────────── */

type Row = Record<string, unknown> & { id: string };

const mem = vi.hoisted(() => {
  class AuthError extends Error {
    status: number;
    constructor(message: string, status = 403) {
      super(message);
      this.status = status;
    }
  }
  return {
    AuthError,
    orders: [] as Row[],
    payments: [] as Row[],
    categories: [] as Row[],
    products: [] as Row[],
    seq: 0,
    role: "OWNER" as string,
    emails: [] as { to: string; subject: string }[],
    statusCalls: [] as { id: string; status: string }[],
  };
});

function matches(row: Record<string, unknown>, where: Record<string, unknown> = {}): boolean {
  return Object.entries(where).every(([k, cond]) => {
    const v = row[k];
    if (cond && typeof cond === "object" && !Array.isArray(cond) && !(cond instanceof Date)) {
      const c = cond as Record<string, unknown>;
      if ("in" in c && !(c.in as unknown[]).includes(v)) return false;
      if ("not" in c && v === c.not) return false;
      if ("startsWith" in c && !(typeof v === "string" && v.startsWith(c.startsWith as string))) return false;
      if ("equals" in c && v !== c.equals) return false;
      return true;
    }
    return v === cond;
  });
}

function table(rows: () => Row[], prefix: string) {
  const sortRows = (list: Row[], orderBy?: unknown) => (orderBy ? [...list].sort((a, b) => Number(a.createdAt) - Number(b.createdAt)) : list);
  return {
    findMany: vi.fn(async (a: { where?: Record<string, unknown>; orderBy?: unknown } = {}) => sortRows(rows().filter((r) => matches(r, a.where)), a.orderBy).map((r) => ({ ...r }))),
    findFirst: vi.fn(async (a: { where?: Record<string, unknown>; orderBy?: unknown } = {}) => {
      const r = sortRows(rows().filter((x) => matches(x, a.where)), a.orderBy)[0];
      if (!r) return null;
      // payment.select.order: attach the order row
      return prefix === "pay" ? { ...r, order: { ...(mem.orders.find((o) => o.id === r.orderId) ?? {}) } } : { ...r };
    }),
    count: vi.fn(async (a: { where?: Record<string, unknown> } = {}) => rows().filter((r) => matches(r, a.where)).length),
    updateMany: vi.fn(async (a: { where?: Record<string, unknown>; data: Record<string, unknown> }) => {
      const hit = rows().filter((r) => matches(r, a.where));
      for (const r of hit) Object.assign(r, a.data);
      return { count: hit.length };
    }),
    deleteMany: vi.fn(async (a: { where?: Record<string, unknown> }) => {
      const list = rows();
      const hit = list.filter((r) => matches(r, a.where));
      for (const r of hit) list.splice(list.indexOf(r), 1);
      return { count: hit.length };
    }),
    create: vi.fn(async (a: { data: Record<string, unknown> }) => {
      const r = { id: `${prefix}_${++mem.seq}`, createdAt: ++mem.seq, ...a.data } as Row;
      rows().push(r);
      return { ...r };
    }),
  };
}

vi.mock("@/server/db", () => {
  const db = {
    order: table(() => mem.orders, "ord"),
    payment: table(() => mem.payments, "pay"),
    productCategory: table(() => mem.categories, "cat"),
    product: table(() => mem.products, "prd"),
    $transaction: vi.fn(async (arg: unknown) => (typeof arg === "function" ? (arg as (tx: unknown) => unknown)(db) : Promise.all(arg as Promise<unknown>[]))),
  };
  return { db, isUniqueViolation: () => false, json: (v: unknown) => v };
});
vi.mock("@/server/auth/guards", () => ({
  AuthError: mem.AuthError,
  requireTenantAdminAction: vi.fn(async () => ({
    tenant: { id: "t1", name: "Blade House" },
    user: { id: "u1", name: "Owner", role: mem.role },
    host: "demo-blades-01.localhost:3000",
    settings: { commerce: { orderPrefix: "BH" } },
  })),
  requireRole: (user: { role: string }, roles: string[]) => {
    if (!roles.includes(user.role)) throw new mem.AuthError("You do not have permission for this action.");
  },
}));
vi.mock("@/server/revalidate", () => ({ revalidateTenant: vi.fn() }));
vi.mock("@/server/audit", () => ({ audit: vi.fn(async () => undefined) }));
vi.mock("@/server/notify", () => ({
  sendEmail: vi.fn(async (to: string, subject: string) => {
    mem.emails.push({ to, subject });
    return true;
  }),
  replyWhatsAppLink: (phone: string | null | undefined, text: string) => (phone ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}` : null),
}));
vi.mock("@/modules/ecommerce/order-token", () => ({ orderToken: () => "tok" }));
// C1's state machine (stock restore, coupon release, transitions) has its own tests; here it only moves the status.
vi.mock("@/modules/ecommerce/actions", () => ({
  updateOrderStatus: vi.fn(async (id: string, status: string) => {
    mem.statusCalls.push({ id, status });
    const o = mem.orders.find((r) => r.id === id);
    if (!o) return { ok: false, message: "Order not found." };
    o.status = status;
    return { ok: true, message: `Order marked ${status.toLowerCase()}.`, data: { status } };
  }),
}));

const actions = await import("@/modules/ecommerce/admin-actions");

/** Hand calculation used across the tests: one katana Rs 9,000, made to order, 30% advance by bank transfer. */
function seedAdvanceOrder(over: Partial<Row> = {}) {
  mem.orders.push({ id: "o1", tenantId: "t1", number: 7, total: 9000, advanceDue: 2700, amountPaid: 0, paymentStatus: "UNPAID", status: "PENDING", timeline: [], customerName: "Ali", customerPhone: "923001234567", customerEmail: "ali@example.com", lang: "en", ...over });
  mem.payments.push(
    { id: "p_adv", tenantId: "t1", orderId: "o1", method: "BANK_TRANSFER", kind: "ADVANCE", amount: 2700, status: "PENDING_VERIFICATION", reference: "TX123", proofMediaId: "m1", raw: {}, createdAt: 1 },
    { id: "p_cod", tenantId: "t1", orderId: "o1", method: "COD", kind: "BALANCE", amount: 6300, status: "PENDING", reference: null, proofMediaId: null, raw: {}, createdAt: 2 },
  );
}
const order = (id = "o1") => mem.orders.find((o) => o.id === id) as Row;
const pay = (id: string) => mem.payments.find((p) => p.id === id) as Row;

beforeEach(() => {
  mem.orders.length = 0;
  mem.payments.length = 0;
  mem.categories.length = 0;
  mem.products.length = 0;
  mem.emails.length = 0;
  mem.statusCalls.length = 0;
  mem.seq = 100;
  mem.role = "OWNER";
});

/* ───────────────────────── product form ───────────────────────── */

describe("advancePreview (product form helper text)", () => {
  const rules = { codAllowed: true, advanceType: "PERCENT" as const, advanceValue: 30 };
  it("30% of Rs 9,000: Rs 2,700 now, Rs 6,300 on delivery", () => {
    const p = advancePreview(rules, 9000);
    expect([p.now, p.onDelivery]).toEqual([2700, 6300]);
    expect(p.text).toBe("Customer pays Rs 2,700 now, Rs 6,300 on delivery.");
  });
  it("percent rounds up like the checkout (33% of 999 = 330)", () => {
    expect(advancePreview({ ...rules, advanceValue: 33 }, 999).now).toBe(330);
  });
  it("fixed per unit is capped at the price; full = whole price", () => {
    expect(advancePreview({ codAllowed: true, advanceType: "FIXED", advanceValue: 1500 }, 9000)).toMatchObject({ now: 1500, onDelivery: 7500 });
    expect(advancePreview({ codAllowed: true, advanceType: "FIXED", advanceValue: 20000 }, 9000)).toMatchObject({ now: 9000, onDelivery: 0 });
    expect(advancePreview({ codAllowed: true, advanceType: "FULL", advanceValue: 0 }, 9000).text).toBe("Customer pays the full Rs 9,000 now, nothing on delivery.");
  });
  it("no advance → everything on delivery; COD off (product or store) → everything up front", () => {
    expect(advancePreview({ codAllowed: true, advanceType: "NONE", advanceValue: 0 }, 9000)).toMatchObject({ now: 0, onDelivery: 9000 });
    expect(advancePreview({ ...rules, codAllowed: false }, 9000)).toMatchObject({ now: 9000, onDelivery: 0 });
    expect(advancePreview(rules, 9000, false)).toMatchObject({ now: 9000, onDelivery: 0 });
    expect(advancePreview(rules, 0).now).toBe(0);
  });
});

describe("copySlug", () => {
  it("finds the first free -copy slug", () => {
    expect(copySlug("katana", new Set())).toBe("katana-copy");
    expect(copySlug("katana", new Set(["katana-copy", "katana-copy-2"]))).toBe("katana-copy-3");
  });
});

/* ───────────────────────── categories ───────────────────────── */

describe("category tree", () => {
  const rows = [
    { id: "swords", parentId: null, sortOrder: 0, isActive: true },
    { id: "katana", parentId: "swords", sortOrder: 0, isActive: true },
    { id: "talwar", parentId: "swords", sortOrder: 1, isActive: false },
    { id: "mughal", parentId: "talwar", sortOrder: 0, isActive: true },
    { id: "knives", parentId: null, sortOrder: 1, isActive: true },
  ];
  it("a paused category hides itself and every sub-category", () => {
    expect([...visibleCategoryIds(rows)].sort()).toEqual(["katana", "knives", "swords"]);
    expect([...descendantIds(rows, "swords")].sort()).toEqual(["katana", "mughal", "talwar"]);
  });
  it("flattens in tree order with depth", () => {
    expect(flattenCategoryTree(rows).map((r) => `${r.depth}:${r.id}`)).toEqual(["0:swords", "1:katana", "1:talwar", "2:mughal", "0:knives"]);
    expect(categoryPath(rows, "mughal", (r) => r.id)).toBe("swords › talwar › mughal");
  });
  it("rejects cycles and nesting deeper than 3 levels", () => {
    expect(parentProblem(rows, "swords", "swords")).toMatch(/own parent/);
    expect(parentProblem(rows, "swords", "mughal")).toMatch(/own sub-categories/);
    expect(parentProblem(rows, null, "mughal")).toMatch(/3 levels/);
    expect(parentProblem(rows, "knives", "katana")).toBeNull();
    expect(parentProblem(rows, "talwar", "knives")).toBeNull();
    expect(parentProblem(rows, "talwar", "katana")).toMatch(/3 levels/);
    expect(parentProblem(rows, null, "nope")).toMatch(/not found/);
  });
  it("arrow reordering swaps with the neighbour only", () => {
    expect(reorderSiblings(rows, "talwar", "up")).toEqual(expect.arrayContaining([{ id: "talwar", sortOrder: 0 }, { id: "katana", sortOrder: 1 }]));
    expect(reorderSiblings(rows, "katana", "up")).toEqual([]);
    expect(reorderSiblings(rows, "knives", "down")).toEqual([]);
  });
  it("form schema keeps intro text and SEO within limits", () => {
    const ok = categoryFormSchema.safeParse({ name: { en: "Katana", ur: "کٹانا" }, slug: "katana", parentId: null, sortOrder: 0, isActive: true, description: { en: "Japanese swords", ur: "" }, seoTitle: { en: "Katana swords", ur: "" }, seoDescription: { en: "", ur: "" } });
    expect(ok.success).toBe(true);
    const long = categoryFormSchema.safeParse({ name: { en: "Katana" }, slug: "katana", seoTitle: { en: "x".repeat(121) } });
    expect(long.success).toBe(false);
  });
});

describe("deleteCategoryMoveProducts", () => {
  beforeEach(() => {
    mem.categories.push(
      { id: "swords", tenantId: "t1", parentId: null, name: { en: "Swords" }, sortOrder: 0, isActive: true },
      { id: "talwar", tenantId: "t1", parentId: "swords", name: { en: "Talwar" }, sortOrder: 0, isActive: true },
      { id: "mughal", tenantId: "t1", parentId: "talwar", name: { en: "Mughal" }, sortOrder: 0, isActive: true },
      { id: "knives", tenantId: "t1", parentId: null, name: { en: "Knives" }, sortOrder: 1, isActive: true },
    );
    mem.products.push({ id: "p1", tenantId: "t1", categoryId: "talwar" }, { id: "p2", tenantId: "t1", categoryId: "talwar" }, { id: "p3", tenantId: "t1", categoryId: "mughal" });
  });
  it("moves its products to the chosen category and lifts sub-categories one level", async () => {
    const r = await actions.deleteCategoryMoveProducts("talwar", "knives");
    expect(r.ok).toBe(true);
    expect(r.ok && r.data).toEqual({ products: 2, subCategories: 1 });
    expect(mem.products.map((p) => p.categoryId)).toEqual(["knives", "knives", "mughal"]);
    expect(mem.categories.find((c) => c.id === "mughal")?.parentId).toBe("swords");
    expect(mem.categories.some((c) => c.id === "talwar")).toBe(false);
  });
  it("leaves products uncategorised when no target is chosen", async () => {
    const r = await actions.deleteCategoryMoveProducts("talwar", null);
    expect(r.ok).toBe(true);
    expect(mem.products.filter((p) => p.categoryId === null)).toHaveLength(2);
  });
  it("refuses to move products into the category being deleted or an unknown one", async () => {
    expect((await actions.deleteCategoryMoveProducts("talwar", "talwar")).ok).toBe(false);
    expect((await actions.deleteCategoryMoveProducts("talwar", "ghost")).ok).toBe(false);
    expect(mem.products.map((p) => p.categoryId)).toEqual(["talwar", "talwar", "mughal"]);
  });
});

/* ───────────────────────── orders: rules ───────────────────────── */

describe("order money + status rules", () => {
  it("orderMoney: advance outstanding and balance", () => {
    expect(orderMoney({ total: 9000, amountPaid: 0, advanceDue: 2700 })).toEqual({ total: 9000, paid: 0, advanceDue: 2700, advanceOutstanding: 2700, balance: 9000, closed: false });
    expect(orderMoney({ total: 9000, amountPaid: 2700, advanceDue: 2700 })).toMatchObject({ advanceOutstanding: 0, balance: 6300 });
    expect(orderMoney({ total: 9000, amountPaid: 9500, advanceDue: 2700 })).toMatchObject({ advanceOutstanding: 0, balance: 0 });
  });
  it("orderMoney: a cancelled / returned order owes nothing (amountPaid = what the store kept)", () => {
    expect(orderMoney({ total: 9000, amountPaid: 2000, advanceDue: 2700, status: "CANCELLED" })).toEqual({ total: 9000, paid: 2000, advanceDue: 2700, advanceOutstanding: 0, balance: 0, closed: true });
    expect(orderMoney({ total: 9000, amountPaid: 0, advanceDue: 2700, status: "RETURNED" })).toMatchObject({ advanceOutstanding: 0, balance: 0, closed: true });
    expect(orderMoney({ total: 9000, amountPaid: 2700, advanceDue: 2700, status: "DELIVERED" })).toMatchObject({ balance: 6300, closed: false });
  });
  it("payment status label: REFUNDED with money kept reads 'Part refunded' (EN + UR)", () => {
    expect(paymentStatusText("REFUNDED", 0)).toBe("Refunded");
    expect(paymentStatusText("REFUNDED", 2000)).toBe("Part refunded");
    expect(paymentStatusText("REFUNDED", 2000, "ur")).toBe("جزوی رقم واپس");
    expect(paymentStatusText("REFUNDED", 0, "ur")).toBe("رقم واپس");
    expect(paymentStatusText("PARTIALLY_PAID", 2000)).toBe("Part paid");
    expect(paymentStatusText("PAID")).toBe("Paid");
    expect(paymentStatusText("SOMETHING_NEW")).toBe("Something new");
  });
  it("refundedTotal counts refunds that went out only", () => {
    const rows = [
      { kind: "ADVANCE", status: "PAID", amount: 2700 },
      { kind: "REFUND", status: "REFUNDED", amount: 700 },
      { kind: "REFUND", status: "PAID", amount: 300 },
      { kind: "REFUND", status: "CANCELLED", amount: 999 },
    ];
    expect(refundedTotal(rows)).toBe(1000);
    expect(refundedTotal([])).toBe(0);
  });
  it("recordedKind: first full payment is FULL, first partial ADVANCE, later BALANCE", () => {
    expect(recordedKind(9000, 0, 9000)).toBe("FULL");
    expect(recordedKind(9000, 0, 2700)).toBe("ADVANCE");
    expect(recordedKind(9000, 2700, 6300)).toBe("BALANCE");
  });
  it("only the state machine's transitions are allowed", () => {
    const base = { label: "BH-7", total: 9000, amountPaid: 2700, advanceDue: 2700 };
    const all = Object.keys(ORDER_TRANSITIONS) as OrderStatusValue[];
    for (const from of all)
      for (const to of all) {
        const expected = from === to || ORDER_TRANSITIONS[from].includes(to);
        expect(statusChangeCheck({ ...base, status: from }, to).allowed, `${from}→${to}`).toBe(expected);
      }
  });
  it("cancel / return need a danger confirmation that mentions a refund when money was received", () => {
    const c = statusChangeCheck({ status: "CONFIRMED", label: "BH-7", total: 9000, amountPaid: 2700, advanceDue: 2700 }, "CANCELLED");
    expect(c.confirm?.danger).toBe(true);
    expect(c.confirm?.message).toContain("Rs 2,700");
    expect(statusChangeCheck({ status: "DELIVERED", label: "BH-7", total: 9000, amountPaid: 9000, advanceDue: 0 }, "RETURNED").confirm?.danger).toBe(true);
  });
  it("production / dispatch with the advance outstanding asks first; delivered offers the cash balance", () => {
    const o = { label: "BH-7", total: 9000, amountPaid: 0, advanceDue: 2700, madeToOrder: true };
    expect(statusChangeCheck({ ...o, status: "CONFIRMED" }, "PROCESSING")).toMatchObject({ advanceOverride: true, confirm: { danger: false } });
    expect(statusChangeCheck({ ...o, status: "CONFIRMED", amountPaid: 2700 }, "PROCESSING")).toMatchObject({ advanceOverride: false, confirm: null });
    expect(statusChangeCheck({ ...o, status: "CONFIRMED" }, "CANCELLED").advanceOverride).toBe(false);
    expect(advanceBlocks({ ...o, status: "PENDING" }, "PROCESSING")).toBe(2700);
    expect(advanceBlocks({ ...o, status: "PROCESSING" }, "PROCESSING")).toBe(0);
    expect(advanceBlocks({ ...o, status: "PENDING" }, "CONFIRMED")).toBe(0);
    expect(advanceBlocks({ ...o, status: "CONFIRMED", advanceDue: 9000, amountPaid: 9000 }, "SHIPPED")).toBe(0);
    expect(statusChangeCheck({ ...o, status: "SHIPPED", amountPaid: 2700 }, "DELIVERED").collectOnDelivery).toBe(6300);
  });
  it("expected ready date counts the lead time from the first confirmation", () => {
    const created = "2026-12-01T10:00:00.000Z";
    expect(expectedReadyDate([], created, 14)?.toISOString()).toBe("2026-12-15T10:00:00.000Z");
    expect(expectedReadyDate([{ status: "CONFIRMED", at: "2026-12-03T10:00:00.000Z" }], created, 14)?.toISOString()).toBe("2026-12-17T10:00:00.000Z");
    expect(expectedReadyDate([], created, 0)).toBeNull();
  });
  it("customer message carries status, amounts and the advance request (EN + UR)", () => {
    const m = { storeName: "Blade House", customerName: "Ali", label: "BH-7", status: "PENDING" as const, trackUrl: "https://x/order/7?t=tok", total: 9000, amountPaid: 0, advanceDue: 2700 };
    const en = customerOrderMessage({ ...m, lang: "en" });
    expect(en).toContain("BH-7");
    expect(en).toContain("Balance due Rs 9,000");
    expect(en).toContain("advance of Rs 2,700");
    const ur = customerOrderMessage({ ...m, lang: "ur" });
    expect(ur).toContain("2,700 روپے");
    expect(ur).toContain("https://x/order/7?t=tok");
    const shipped = customerOrderMessage({ ...m, lang: "en", status: "SHIPPED", amountPaid: 2700 });
    expect(shipped).toContain("Rs 6,300 in cash");
    expect(customerOrderMessage({ ...m, lang: "en", status: "DELIVERED", amountPaid: 9000 })).not.toContain("cash ready");
    expect(statusEmail({ ...m, lang: "en", status: "SHIPPED" }).subject).toMatch(/^Blade House: order BH-7 is /);
  });
  it("payment input schemas", () => {
    expect(recordPaymentSchema.safeParse({ method: "COD", amount: "6300" }).success).toBe(true);
    expect(recordPaymentSchema.safeParse({ method: "BITCOIN", amount: 100 }).success).toBe(false);
    expect(recordPaymentSchema.safeParse({ method: "COD", amount: 0 }).success).toBe(false);
    expect(refundPaymentSchema.safeParse({ method: "BANK_TRANSFER", amount: 2700, reference: "R1" }).success).toBe(true);
    expect(bulkProductsSchema.safeParse({ ids: [], op: "delete" }).success).toBe(false);
    expect(bulkProductsSchema.safeParse({ ids: ["a"], op: "move", categoryId: "" }).success).toBe(true);
  });
});

/* ───────────────────────── payments (real ledger maths) ───────────────────────── */

describe("payment actions", () => {
  it("verify the bank advance → Rs 2,700 paid, partially paid, COD placeholder stays Rs 6,300; order confirmed", async () => {
    seedAdvanceOrder();
    const r = await actions.verifyPayment("p_adv", { confirmOrder: true });
    expect(r.ok).toBe(true);
    expect(r.ok && r.data).toEqual({ amountPaid: 2700, paymentStatus: "PARTIALLY_PAID" });
    expect(pay("p_adv")).toMatchObject({ status: "PAID", verifiedById: "u1" });
    expect(pay("p_cod")).toMatchObject({ status: "PENDING", amount: 6300 });
    expect(order()).toMatchObject({ amountPaid: 2700, paymentStatus: "PARTIALLY_PAID", status: "CONFIRMED" });
    expect(mem.statusCalls).toEqual([{ id: "o1", status: "CONFIRMED" }]);
    // verifying twice is refused (no double counting)
    expect((await actions.verifyPayment("p_adv")).ok).toBe(false);
    expect(order().amountPaid).toBe(2700);
  });

  it("record the cash balance → matches the COD placeholder, order fully paid", async () => {
    seedAdvanceOrder();
    await actions.verifyPayment("p_adv");
    const r = await actions.recordPayment("o1", { method: "COD", amount: 6300 });
    expect(r.ok && r.data).toEqual({ amountPaid: 9000, paymentStatus: "PAID" });
    expect(pay("p_cod").status).toBe("PAID");
    expect(mem.payments).toHaveLength(2);
    // nothing more can be recorded
    expect((await actions.recordPayment("o1", { method: "COD", amount: 1 })).ok).toBe(false);
  });

  it("recording more than the balance is refused; a partial cash payment shrinks the COD placeholder", async () => {
    seedAdvanceOrder();
    await actions.verifyPayment("p_adv");
    const tooMuch = await actions.recordPayment("o1", { method: "COD", amount: 6301 });
    expect(tooMuch.ok).toBe(false);
    expect(!tooMuch.ok && tooMuch.fieldErrors?.amount).toContain("Rs 6,300");
    const part = await actions.recordPayment("o1", { method: "BANK_TRANSFER", amount: 1300, reference: "TX9" });
    expect(part.ok && part.data).toEqual({ amountPaid: 4000, paymentStatus: "PARTIALLY_PAID" });
    expect(pay("p_cod")).toMatchObject({ status: "PENDING", amount: 5000 });
    expect(mem.payments.find((p) => p.reference === "TX9")).toMatchObject({ kind: "BALANCE", status: "PAID", amount: 1300 });
  });

  it("recording the advance by hand cancels the waiting up-front placeholder", async () => {
    seedAdvanceOrder();
    pay("p_adv").status = "PENDING";
    const r = await actions.recordPayment("o1", { method: "JAZZCASH_WALLET", amount: 2700 });
    expect(r.ok && r.data).toEqual({ amountPaid: 2700, paymentStatus: "PARTIALLY_PAID" });
    expect(pay("p_adv").status).toBe("CANCELLED");
    expect(mem.payments.find((p) => p.method === "JAZZCASH_WALLET")).toMatchObject({ kind: "ADVANCE", status: "PAID" });
  });

  it("reject sends the payment back to awaiting with the history kept", async () => {
    seedAdvanceOrder();
    const r = await actions.rejectPayment("p_adv", { reason: "No such transfer" });
    expect(r.ok).toBe(true);
    expect(pay("p_adv")).toMatchObject({ status: "PENDING", reference: null, proofMediaId: null });
    expect((pay("p_adv").raw as { rejections: unknown[] }).rejections).toHaveLength(1);
    expect(order()).toMatchObject({ amountPaid: 0, paymentStatus: "UNPAID" });
    // a COD placeholder or an already-paid row cannot be rejected
    expect((await actions.rejectPayment("p_cod", {})).ok).toBe(false);
  });

  it("refunds: at most what was received, owner/admin only, full refund → REFUNDED", async () => {
    seedAdvanceOrder();
    await actions.verifyPayment("p_adv");
    expect((await actions.refundPayment("o1", { method: "BANK_TRANSFER", amount: 2701 })).ok).toBe(false);
    mem.role = "STAFF";
    expect((await actions.refundPayment("o1", { method: "BANK_TRANSFER", amount: 100 })).ok).toBe(false);
    mem.role = "OWNER";
    const part = await actions.refundPayment("o1", { method: "BANK_TRANSFER", amount: 700 });
    expect(part.ok && part.data).toEqual({ amountPaid: 2000, paymentStatus: "PARTIALLY_PAID" });
    const rest = await actions.refundPayment("o1", { method: "BANK_TRANSFER", amount: 2000 });
    expect(rest.ok && rest.data).toEqual({ amountPaid: 0, paymentStatus: "REFUNDED" });
    expect((await actions.refundPayment("o1", { method: "BANK_TRANSFER", amount: 1 })).ok).toBe(false);
  });
});

describe("online gateway payments (C2 rows)", () => {
  it("cannot be marked as received by hand; a portal refund is recorded against the gateway that took the money", async () => {
    mem.orders.push({ id: "o2", tenantId: "t1", number: 8, total: 4250, advanceDue: 4250, amountPaid: 0, paymentStatus: "UNPAID", status: "PENDING", timeline: [], customerName: "Sara", customerPhone: "923331112223", customerEmail: null, lang: "ur" });
    mem.payments.push({ id: "p_on", tenantId: "t1", orderId: "o2", method: "ONLINE:safepay", provider: "safepay", providerRef: "sp_1", kind: "FULL", amount: 4250, status: "PENDING", reference: null, raw: {}, createdAt: 1 });
    expect((await actions.verifyPayment("p_on")).ok).toBe(false);
    expect(pay("p_on").status).toBe("PENDING");
    // the gateway reports it paid (C2 flow), then the owner refunds in the portal and records it
    pay("p_on").status = "PAID";
    order("o2").amountPaid = 4250;
    expect((await actions.refundPayment("o2", { method: "ONLINE:payfast", amount: 4250 })).ok).toBe(false);
    const r = await actions.refundPayment("o2", { method: "ONLINE:safepay", amount: 4250, reference: "rf_9" });
    expect(r.ok && r.data).toEqual({ amountPaid: 0, paymentStatus: "REFUNDED" });
    expect(mem.payments.find((p) => p.kind === "REFUND")).toMatchObject({ method: "ONLINE:safepay", status: "REFUNDED", amount: 4250 });
  });
});

describe("changeOrderStatus follow-ups", () => {
  it("delivered + cash collected → the COD balance is recorded once, order paid, customer e-mailed", async () => {
    seedAdvanceOrder({ status: "SHIPPED" });
    await actions.verifyPayment("p_adv");
    const r = await actions.changeOrderStatus("o1", "DELIVERED", "", { collectCash: true });
    expect(r.ok).toBe(true);
    expect(pay("p_cod")).toMatchObject({ status: "PAID", amount: 6300 });
    expect(mem.payments).toHaveLength(2);
    expect(order()).toMatchObject({ status: "DELIVERED", amountPaid: 9000, paymentStatus: "PAID" });
    expect(r.ok && r.data?.emailed).toBe(true);
    expect(r.ok && r.data?.whatsappUrl).toContain("wa.me/923001234567");
    expect(mem.emails[0]?.to).toBe("ali@example.com");
  });

  it("delivered with a resized balance creates one cash row for exactly the balance", async () => {
    seedAdvanceOrder({ status: "SHIPPED" });
    await actions.verifyPayment("p_adv");
    pay("p_cod").amount = 6000; // e.g. placeholder out of date
    const r = await actions.changeOrderStatus("o1", "DELIVERED", "", { collectCash: true, notify: false });
    expect(r.ok && r.data?.emailed).toBe(false);
    expect(pay("p_cod").status).toBe("CANCELLED");
    const cash = mem.payments.filter((p) => p.method === "COD" && p.status === "PAID");
    expect(cash).toHaveLength(1);
    expect(cash[0]).toMatchObject({ amount: 6300, kind: "BALANCE" });
    expect(order().amountPaid).toBe(9000);
  });

  it("cancel → awaited payments cancelled, received money stays for the refund", async () => {
    seedAdvanceOrder({ status: "CONFIRMED" });
    await actions.verifyPayment("p_adv");
    const r = await actions.changeOrderStatus("o1", "CANCELLED", "Customer changed mind");
    expect(r.ok).toBe(true);
    expect(pay("p_cod").status).toBe("CANCELLED");
    expect(pay("p_adv").status).toBe("PAID");
    expect(order()).toMatchObject({ status: "CANCELLED", amountPaid: 2700 });
  });

  it("advance guard: PROCESSING / SHIPPED refused while the advance is missing (English admin message)", async () => {
    seedAdvanceOrder({ status: "CONFIRMED" });
    const r = await actions.changeOrderStatus("o1", "PROCESSING");
    expect(r.ok).toBe(false);
    expect(!r.ok && r.message).toContain("Rs 2,700");
    // the admin UI is English only (src/components/admin/admin-lang.ts): no Urdu line in admin toasts
    expect(!r.ok && r.message).not.toMatch(/[؀-ۿ]/);
    expect((await actions.changeOrderStatus("o1", "SHIPPED", "", { allowWithoutAdvance: false })).ok).toBe(false);
    expect(mem.statusCalls).toHaveLength(0);
    expect(order().status).toBe("CONFIRMED");
  });

  it("advance guard: the confirmed override moves the order and is audited", async () => {
    const { audit } = await import("@/server/audit");
    vi.mocked(audit).mockClear();
    seedAdvanceOrder({ status: "CONFIRMED" });
    const r = await actions.changeOrderStatus("o1", "PROCESSING", "", { allowWithoutAdvance: true, notify: false });
    expect(r.ok).toBe(true);
    expect(order().status).toBe("PROCESSING");
    expect(vi.mocked(audit).mock.calls.map((c) => c[0])).toContainEqual(expect.objectContaining({ action: "order.advance_override", meta: { status: "PROCESSING", advanceOutstanding: 2700 } }));
  });

  it("advance guard: nothing blocks when the advance is received or none is due", async () => {
    seedAdvanceOrder({ status: "CONFIRMED" });
    await actions.verifyPayment("p_adv");
    expect((await actions.changeOrderStatus("o1", "PROCESSING", "", { notify: false })).ok).toBe(true);
    mem.orders.push({ id: "o3", tenantId: "t1", number: 9, total: 2250, advanceDue: 0, amountPaid: 0, paymentStatus: "UNPAID", status: "CONFIRMED", timeline: [], customerName: "Bilal", customerPhone: "923001112223", customerEmail: null, lang: "en" });
    expect((await actions.changeOrderStatus("o3", "SHIPPED")).ok).toBe(true);
    expect(order("o3").status).toBe("SHIPPED");
  });

  it("partial refund then cancel → REFUNDED with the kept amount (C2 ledger) → 'Part refunded', nothing due", async () => {
    seedAdvanceOrder({ status: "CONFIRMED" });
    await actions.verifyPayment("p_adv");
    await actions.refundPayment("o1", { method: "BANK_TRANSFER", amount: 700 });
    expect(order()).toMatchObject({ amountPaid: 2000, paymentStatus: "PARTIALLY_PAID" });
    await actions.changeOrderStatus("o1", "CANCELLED", "", { notify: false });
    const o = order() as unknown as { status: string; total: number; amountPaid: number; advanceDue: number; paymentStatus: string };
    expect(o).toMatchObject({ status: "CANCELLED", amountPaid: 2000, paymentStatus: "REFUNDED" });
    expect(paymentStatusText(o.paymentStatus, o.amountPaid)).toBe("Part refunded");
    expect(orderMoney(o)).toMatchObject({ balance: 0, advanceOutstanding: 0, closed: true });
    expect(refundedTotal(mem.payments as unknown as { kind: string; status: string; amount: number }[])).toBe(700);
  });

  it("an invalid status never reaches the state machine", async () => {
    seedAdvanceOrder();
    expect((await actions.changeOrderStatus("o1", "LOST")).ok).toBe(false);
    expect(mem.statusCalls).toHaveLength(0);
  });
});

describe("pauseCategoryConfirm (owner rule 12-18: paused category hides its products)", () => {
  it("EN: names the category, product count and sub-categories before the admin confirms", () => {
    const c = pauseCategoryConfirm("Swords", 5, 2);
    expect(c.title).toBe('Pause "Swords"?');
    expect(c.message).toContain("this category, its 2 sub-categories and its 5 products (including those in sub-categories) are hidden from the store");
    expect(c.message).toContain("checkout");
    expect(c.message).toContain("Uncategorised products stay visible.");
    expect(c.confirmLabel).toBe("Pause category");
  });
  it("EN: singular forms and the no-products case", () => {
    expect(pauseCategoryConfirm("Katana", 1, 0).message).toContain("this category and its 1 product (including those in sub-categories) are hidden");
    const empty = pauseCategoryConfirm("Empty", 0, 1).message;
    expect(empty).toContain("this category and its 1 sub-category are hidden from the store");
    expect(empty).toContain("It has no products yet.");
    expect(pauseCategoryConfirm("Solo", 0, 0).message).toContain("this category is hidden from the store");
  });
  it("UR: same facts in Urdu", () => {
    const c = pauseCategoryConfirm("تلواریں", 5, 2, "ur");
    expect(c.title).toBe('"تلواریں" کو روکیں؟');
    expect(c.message).toContain("2 ذیلی کیٹیگریز");
    expect(c.message).toContain("5 پروڈکٹس");
    expect(c.message).toContain("بغیر کیٹیگری والی پروڈکٹس نظر آتی رہیں گی");
    expect(c.confirmLabel).toBe("کیٹیگری روکیں");
    expect(pauseCategoryConfirm("خالی", 0, 0, "ur").message).toContain("اس میں ابھی کوئی پروڈکٹ نہیں");
    const one = pauseCategoryConfirm("ایک", 1, 1, "ur").message;
    expect(one).toContain("1 ذیلی کیٹیگری اور اس کی 1 پروڈکٹ (");
    expect(one).not.toContain("1 پروڈکٹس");
  });
});

describe("setCategoryActive (pause says how many products leave the store)", () => {
  beforeEach(() => {
    mem.categories.push(
      { id: "swords", tenantId: "t1", parentId: null, name: { en: "Swords" }, sortOrder: 0, isActive: true },
      { id: "talwar", tenantId: "t1", parentId: "swords", name: { en: "Talwar" }, sortOrder: 0, isActive: true },
      { id: "mughal", tenantId: "t1", parentId: "talwar", name: { en: "Mughal" }, sortOrder: 0, isActive: true },
    );
    mem.products.push({ id: "p1", tenantId: "t1", categoryId: "talwar" }, { id: "p2", tenantId: "t1", categoryId: "mughal" }, { id: "p3", tenantId: "t1", categoryId: null });
  });
  it("pausing counts the branch's products (uncategorised ones are not counted)", async () => {
    const r = await actions.setCategoryActive("talwar", false);
    expect(r.ok).toBe(true);
    expect(r.ok && r.message).toBe("Category paused: it and its 1 sub-category are hidden from the store. Its 2 products (including sub-categories) are hidden too (shop, search, product pages, sitemap, feeds, checkout).");
    expect(r.ok && r.data).toEqual({ hiddenBelow: 1 });
    expect(mem.categories.find((c) => c.id === "talwar")?.isActive).toBe(false);
  });
  it("resuming does not repeat the product count", async () => {
    await actions.setCategoryActive("talwar", false);
    const r = await actions.setCategoryActive("talwar", true);
    expect(r.ok && r.message).toBe("Category is visible in the shop again (sub-categories that are themselves paused stay hidden).");
    expect(mem.categories.find((c) => c.id === "talwar")?.isActive).toBe(true);
  });
});
