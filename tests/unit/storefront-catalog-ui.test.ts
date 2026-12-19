/**
 * Storefront display helpers of the blades-01 production pass (workstream F): stock badge state, the PDP
 * "Payment & delivery" preview (C1's quote engine underneath), the category mega menu / breadcrumbs, and the shop
 * listing filters. All pure.
 */
import { describe, expect, it } from "vitest";
import { stockLabel, stockState } from "@/modules/ecommerce/ui/stock-state";
import { methodList, paymentPreview, zonesEta, type PaymentPreviewConfig } from "@/modules/ecommerce/ui/payment-preview";
import { buildCategoryMenu, categoryChildren, categoryTrail, visibleCategories, type MenuCategory } from "@/modules/ecommerce/ui/category-menu";
import { applyListingFilters, hasListingFilters, parseListingFilters, steelFamilies, withListingFilters } from "@/modules/ecommerce/ui/listing-filters";
import { DEFAULT_PAYMENT_RULES, type ProductPaymentRules } from "@/modules/ecommerce/quote";

describe("stockState / stockLabel", () => {
  const p = (o: Partial<Parameters<typeof stockState>[0]> = {}) => ({ trackStock: true, stock: 20, variants: [], ...o });

  it("made to order is never 'in stock': it says how long it takes", () => {
    const s = stockState(p({ madeToOrder: true, leadTimeDays: 14, stock: 0 }));
    expect(s).toEqual({ kind: "mto", days: 14 });
    expect(stockLabel(s, "en")).toBe("Made to order · ships in ~14 days");
    expect(stockLabel(s, "ur")).toContain("14");
    expect(stockLabel(stockState(p({ madeToOrder: true, leadTimeDays: null })), "en")).toBe("Made to order");
  });

  it("sold out, low stock and in stock", () => {
    expect(stockLabel(stockState(p({ stock: 0 })), "en")).toBe("Sold out");
    expect(stockState(p({ stock: 2 }))).toEqual({ kind: "low", left: 2 });
    expect(stockLabel(stockState(p({ stock: 2 })), "en")).toBe("Only 2 left");
    expect(stockLabel(stockState(p({ stock: 6 })), "en")).toBe("In stock");
    // untracked stock is always available
    expect(stockState(p({ trackStock: false, stock: 0 })).kind).toBe("in");
  });
});

describe("paymentPreview (PDP 'Payment & delivery')", () => {
  const cfg = (o: Partial<PaymentPreviewConfig> = {}): PaymentPreviewConfig => ({
    codEnabled: true,
    codMaxTotal: null,
    prepayMethods: ["BANK_TRANSFER"],
    methodLabels: [{ en: "Bank transfer", ur: "بینک ٹرانسفر" }],
    etaDays: "2-4",
    ...o,
  });
  const rules = (o: Partial<ProductPaymentRules>): ProductPaymentRules => ({ ...DEFAULT_PAYMENT_RULES, ...o });

  it("everyday item: all on delivery", () => {
    const r = paymentPreview(rules({}), 7900, 1, cfg());
    expect(r).toMatchObject({ kind: "cod", total: 7900, now: 0, later: 7900, codReason: null, leadDays: null });
  });

  it("made to order, 40% advance: part now, the balance on delivery", () => {
    const r = paymentPreview(rules({ madeToOrder: true, leadTimeDays: 21, advanceType: "PERCENT", advanceValue: 40 }), 10000, 1, cfg());
    expect(r).toMatchObject({ kind: "split", total: 10000, now: 4000, later: 6000, codReason: "advance", leadDays: 21 });
  });

  it("fixed advance per piece scales with the quantity", () => {
    const r = paymentPreview(rules({ madeToOrder: true, leadTimeDays: 10, advanceType: "FIXED", advanceValue: 1500 }), 5000, 2, cfg());
    expect(r).toMatchObject({ kind: "split", total: 10000, now: 3000, later: 7000 });
  });

  it("full advance (services): everything before the work starts", () => {
    const r = paymentPreview(rules({ madeToOrder: true, leadTimeDays: 7, advanceType: "FULL", advanceValue: 0 }), 2500, 1, cfg());
    expect(r).toMatchObject({ kind: "full", now: 2500, later: 0 });
  });

  it("COD off on the product: paid in full in advance", () => {
    const r = paymentPreview(rules({ codAllowed: false }), 45000, 1, cfg());
    expect(r).toMatchObject({ kind: "full", now: 45000, later: 0 });
    expect(r.codReason).not.toBeNull();
  });

  it("no way to pay (COD blocked and no prepaid method) is reported, not hidden", () => {
    expect(paymentPreview(rules({ codAllowed: false }), 45000, 1, cfg({ prepayMethods: [], methodLabels: [] })).kind).toBe("none");
  });

  it("ETA over zones and the method list", () => {
    expect(zonesEta([{ etaDays: "1-2" }, { etaDays: "2-4" }, { etaDays: null }])).toBe("1-4");
    expect(zonesEta([{ etaDays: "3" }])).toBe("3");
    expect(zonesEta([{ etaDays: "soon" }])).toBeNull();
    expect(methodList([{ en: "Bank transfer" }, { en: "JazzCash" }, { en: "Payment link" }], "en")).toBe("Bank transfer, JazzCash or Payment link");
    expect(methodList([{ en: "Bank transfer" }], "en")).toBe("Bank transfer");
  });
});

describe("category menu / trail", () => {
  const cat = (id: string, parentId: string | null, productCount = 3, isActive = true): MenuCategory => ({
    id,
    slug: id,
    name: { en: id.toUpperCase() },
    imageUrl: null,
    parentId,
    productCount,
    isActive,
  });
  const tree = [
    cat("swords", null, 9),
    cat("katana", "swords"),
    cat("talwar", "swords"),
    cat("knives", null, 6),
    cat("kitchen", "knives"),
    cat("hunting", "knives", 3, false), // paused
    cat("bowie", "hunting"), // child of a paused parent
    cat("accessories", null, 0), // empty
  ];

  it("paused categories and their whole branch never show", () => {
    expect(visibleCategories(tree).map((c) => c.id)).toEqual(["swords", "katana", "talwar", "knives", "kitchen", "accessories"]);
    expect(categoryChildren(tree, "knives").map((c) => c.id)).toEqual(["kitchen"]);
    expect(categoryTrail(tree, "bowie")).toEqual([]);
  });

  it("breadcrumb trail follows the tree", () => {
    expect(categoryTrail(tree, "katana").map((c) => c.id)).toEqual(["swords", "katana"]);
  });

  it("mega menu: one column per top category, empty ones left out, roots order respected", () => {
    const cols = buildCategoryMenu(tree, "en", { roots: ["knives", "swords", "accessories"] });
    expect(cols.map((c) => c.label)).toEqual(["KNIVES", "SWORDS"]);
    expect(cols[1].links).toEqual([
      { label: "KATANA", href: "/shop/c/katana" },
      { label: "TALWAR", href: "/shop/c/talwar" },
    ]);
    expect(cols[0].links.map((l) => l.href)).toEqual(["/shop/c/kitchen"]);
    expect(cols[1].href).toBe("/shop/c/swords");
  });

  it("a cycle never loops", () => {
    const loop = [cat("a", "b"), cat("b", "a")];
    expect(visibleCategories(loop)).toEqual([]);
  });
});

describe("listing filters", () => {
  type P = Parameters<typeof applyListingFilters>[0][number];
  const prod = (id: string, o: Partial<P>): P & { id: string } => ({
    id,
    price: 10000,
    variants: [],
    trackStock: true,
    stock: 5,
    madeToOrder: false,
    specs: [],
    attributes: [],
    ...o,
  });
  const items = [
    prod("katana", { price: 38000, attributes: [{ key: "Steel", value: "1095 high-carbon steel" }] }),
    prod("custom", { price: 52000, madeToOrder: true, stock: 0, attributes: [{ key: "Steel", value: "Folded Damascus or 1095" }] }),
    prod("chef", { price: 12500, attributes: [{ key: "Steel", value: "Damascus steel, 256 layers" }] }),
    prod("sold", { price: 4000, stock: 0 }),
  ];

  it("parses safely: junk ignored, min/max swapped, zero min dropped", () => {
    expect(parseListingFilters({ mto: "1", stock: "yes", steel: "Damascus<script>", min: "40000", max: "5000" })).toEqual({
      mto: true,
      inStock: true,
      steel: "damascusscript",
      min: 5000,
      max: 40000,
    });
    expect(parseListingFilters({ min: "-5", max: "abc" })).toEqual({ mto: false, inStock: false });
    expect(hasListingFilters(parseListingFilters({}))).toBe(false);
    expect(parseListingFilters({ min: "0" }).min).toBeUndefined();
  });

  it("filters by made to order, ready to ship, steel family and price", () => {
    const ids = (f: Parameters<typeof parseListingFilters>[0]) => applyListingFilters(items, parseListingFilters(f)).map((p) => p.id);
    expect(ids({ mto: "1" })).toEqual(["custom"]);
    // "in stock" = ready to ship now: made-to-order and sold-out items are out
    expect(ids({ stock: "1" })).toEqual(["katana", "chef"]);
    expect(ids({ steel: "damascus" })).toEqual(["custom", "chef"]);
    expect(ids({ steel: "1095" })).toEqual(["katana", "custom"]);
    expect(ids({ min: "10000", max: "40000" })).toEqual(["katana", "chef"]);
  });

  it("steel families prefer the specific grade over 'carbon'", () => {
    expect(steelFamilies("1095 high-carbon steel")).toEqual(["1095"]);
    expect(steelFamilies("")).toEqual([]);
  });

  it("pagination links keep the filters", () => {
    const href = withListingFilters("/shop?page=2", parseListingFilters({ mto: "1", max: "9000" }));
    expect(href).toContain("page=2");
    expect(href).toContain("mto=1");
    expect(href).toContain("max=9000");
  });
});
