import { describe, expect, it, vi } from "vitest";
import { CATEGORY_MAP } from "@/lib/categories";
import { parseSettings } from "@/lib/tenant-settings";
import { cleanText, hasUnsafeChars } from "@/lib/clean-text";
import { checkCoupon, type CouponRow } from "@/modules/ecommerce/coupon";
import { buildOrderEmail } from "@/modules/ecommerce/order-email";
import { checkoutZodErrors } from "@/modules/ecommerce/messages";
import { toPublicOrderDTO } from "@/modules/ecommerce/mappers";
import { checkoutInputSchema, paymentReferenceSchema } from "@/modules/ecommerce/schemas";
import type { OrderDTO } from "@/modules/ecommerce/types";
import { derivePaymentState, advanceSatisfied, type LedgerRow } from "@/server/payments/ledger";
import { checkoutPaymentConfig, manualInstructions, normalizeAccountNumber, normalizePkIban, normalizePkMobile, paymentSettingsWriteSchema, paymentFieldErrors, DEFAULT_PAYMENT_SETTINGS } from "@/server/payments/settings";
import { foreignKeys } from "@/server/settings/store";

vi.mock("@/server/db", () => ({ db: {}, json: (v: unknown) => v }));
vi.mock("@/server/storage/r2", () => ({ deleteObject: vi.fn() }));

const { textToHtml } = await import("@/server/notify");
const { publicUploadAllowed } = await import("@/server/storage/public-uploads");

/* ---------- payment settings validators (C7 admin) ---------- */

describe("payment settings validators", () => {
  it("IBAN: Pakistani format + mod-97 checksum, spaces / case ignored", () => {
    expect(normalizePkIban("pk36 scbl 0000 0011 2345 6702")).toBe("PK36SCBL0000001123456702");
    expect(normalizePkIban("PK37SCBL0000001123456702")).toBeNull(); // check digits wrong
    expect(normalizePkIban("GB82WEST12345698765432")).toBeNull(); // not Pakistani
    expect(normalizePkIban("PK36SCBL00000011234567")).toBeNull(); // too short
  });
  it("wallet numbers must be Pakistani mobiles; account numbers digits / dashes", () => {
    expect(normalizePkMobile("0300 1234567")).toBe("+923001234567");
    expect(normalizePkMobile("042 35761234")).toBeNull(); // landline
    expect(normalizeAccountNumber("0123-4567 8901")).toBe("0123-45678901");
    expect(normalizeAccountNumber("12ab34")).toBeNull();
  });
  it("write schema: enabled methods need their details; errors keyed by path", () => {
    const bad = paymentSettingsWriteSchema.safeParse({
      cod: { shippingInAdvance: false },
      bank: { enabled: true, accounts: [{ bank: "Meezan", accountTitle: "Acme", accountNumber: "", iban: "PK00XXXX" }] },
      jazzcash: { enabled: true, number: "123", title: "" },
      easypaisa: {},
      raast: {},
      nayapay: {},
      sadapay: {},
    });
    expect(bad.success).toBe(false);
    const errs = bad.success ? {} : paymentFieldErrors(bad.error);
    expect(Object.keys(errs)).toEqual(expect.arrayContaining(["bank.accounts.0.iban", "jazzcash.number", "jazzcash.title"]));
    const noAccounts = paymentSettingsWriteSchema.safeParse({ cod: {}, bank: { enabled: true, accounts: [] }, jazzcash: {}, easypaisa: {}, raast: {}, nayapay: {}, sadapay: {} });
    expect(noAccounts.success ? {} : paymentFieldErrors(noAccounts.error)).toHaveProperty(["bank.accounts"]);
    const ok = paymentSettingsWriteSchema.safeParse({
      cod: { maxOrderTotal: "50000" },
      bank: { enabled: true, accounts: [{ bank: "Meezan", accountTitle: "Acme", accountNumber: "", iban: "pk36scbl0000001123456702" }] },
      jazzcash: { enabled: true, number: "0300-1234567", title: "Acme" },
      easypaisa: {},
      raast: {},
      nayapay: {},
      sadapay: {},
    });
    expect(ok.success && ok.data).toMatchObject({ cod: { maxOrderTotal: 50_000 }, bank: { accounts: [{ iban: "PK36SCBL0000001123456702" }] }, jazzcash: { number: "+923001234567" } });
  });
  it("checkout config: only complete methods are offered; manual instructions carry the amount", () => {
    const settings = parseSettings({});
    settings.payments = {
      ...DEFAULT_PAYMENT_SETTINGS,
      bank: { enabled: true, accounts: [{ bank: "Meezan", accountTitle: "Acme", accountNumber: "0123456789", iban: "" }], instructions: "" },
      jazzcash: { enabled: true, number: "", title: "Acme" }, // no number → not offered
    };
    const cfg = checkoutPaymentConfig(settings);
    expect(cfg.prepayMethods).toEqual(["BANK_TRANSFER"]);
    const ins = manualInstructions(settings.payments, "BANK_TRANSFER", 3_000);
    expect(ins).toMatchObject({ kind: "instructions", method: "BANK_TRANSFER", amount: 3_000 });
    expect(JSON.stringify(ins)).toContain("0123456789");
    expect(manualInstructions(settings.payments, "JAZZCASH_WALLET", 3_000)).toBeNull();
  });
});

/* ---------- ledger ---------- */

describe("payment ledger", () => {
  const row = (r: Partial<LedgerRow>): LedgerRow => ({ method: "BANK_TRANSFER", kind: "ADVANCE", amount: 3_000, status: "PENDING", ...r });
  it("advance pending → UNPAID; reference sent → PENDING_VERIFICATION; verified → PARTIALLY_PAID; balance → PAID", () => {
    const cod = row({ method: "COD", kind: "BALANCE", amount: 7_200 });
    expect(derivePaymentState(10_200, [row({}), cod])).toEqual({ amountPaid: 0, paymentStatus: "UNPAID" });
    expect(derivePaymentState(10_200, [row({ status: "PENDING_VERIFICATION" }), cod])).toEqual({ amountPaid: 0, paymentStatus: "PENDING_VERIFICATION" });
    expect(derivePaymentState(10_200, [row({ status: "PAID" }), cod])).toEqual({ amountPaid: 3_000, paymentStatus: "PARTIALLY_PAID" });
    expect(derivePaymentState(10_200, [row({ status: "PAID" }), { ...cod, status: "PAID" }])).toEqual({ amountPaid: 10_200, paymentStatus: "PAID" });
    expect(advanceSatisfied({ advanceDue: 3_000, amountPaid: 3_000 })).toBe(true);
  });
  it("failed online payment → FAILED; refund → REFUNDED", () => {
    expect(derivePaymentState(5_000, [row({ method: "ONLINE:demo", kind: "FULL", amount: 5_000, status: "FAILED" })]).paymentStatus).toBe("FAILED");
    expect(derivePaymentState(5_000, [row({ kind: "FULL", amount: 5_000, status: "PAID" }), row({ kind: "REFUND", amount: 5_000, status: "PAID" })])).toEqual({ amountPaid: 0, paymentStatus: "REFUNDED" });
  });
});

/* ---------- 1-D control / bidi characters ---------- */

describe("cleanText (security 1-D)", () => {
  it("strips controls and bidi overrides, keeps Urdu joiners, collapses single-line breaks", () => {
    const evil = "Ali‮\u0007 Khan​";
    expect(hasUnsafeChars(evil)).toBe(true);
    expect(cleanText(evil)).toBe("Ali Khan");
    expect(cleanText("گھر‌ نمبر")).toBe("گھر‌ نمبر");
    expect(cleanText("line 1\nline 2")).toBe("line 1 line 2");
    expect(cleanText("line 1\r\nline 2", { multiline: true })).toBe("line 1\nline 2");
  });
  it("the checkout schema cleans the name / address it stores", () => {
    const r = checkoutInputSchema.safeParse({ items: [{ productId: "p", qty: 1 }], name: "‮Ali Khan", phone: "03001234567", address: "House 1,⁦ Street 2", city: "Lahore", consent: true });
    expect(r.success && r.data).toMatchObject({ name: "Ali Khan", address: "House 1, Street 2", notes: "", paymentMethod: "COD" });
  });
  it("payment reference: 4–40 safe characters", () => {
    expect(paymentReferenceSchema.safeParse({ number: 1, token: "t".repeat(20), reference: "TXN 12345" }).success).toBe(true);
    expect(paymentReferenceSchema.safeParse({ number: 1, token: "t".repeat(20), reference: "<script>" }).success).toBe(false);
    expect(paymentReferenceSchema.safeParse({ number: 1, token: "t".repeat(20), reference: "12" }).success).toBe(false);
  });
});

/* ---------- 1-H friendly zod messages ---------- */

describe("checkoutZodErrors (security 1-H)", () => {
  const caps = { lines: 20, units: 30, qty: 10 };
  it("51 lines → 'too many items', not 'cart is empty'", () => {
    const r = checkoutInputSchema.safeParse({ items: Array.from({ length: 51 }, (_, i) => ({ productId: `p${i}`, qty: 1 })), name: "Ali Khan", phone: "03001234567", address: "House 1 Street 2", city: "Lahore" });
    expect(r.success).toBe(false);
    const z = checkoutZodErrors(r.success ? [] : r.error.issues, "en", caps);
    expect(z.message).toMatch(/20/);
    expect(z.message.toLowerCase()).not.toContain("empty");
  });
  it("hidden-field problems (idempotency key) → one generic message, no regex text", () => {
    const r = checkoutInputSchema.safeParse({ items: [{ productId: "p", qty: 1 }], name: "Ali Khan", phone: "03001234567", address: "House 1 Street 2", city: "Lahore", idempotencyKey: "bad key!" });
    const z = checkoutZodErrors(r.success ? [] : r.error.issues, "ur", caps);
    expect(z.fieldErrors).toEqual({});
    expect(z.message).not.toMatch(/pattern|\^|\$/);
  });
});

/* ---------- coupons ---------- */

describe("checkCoupon", () => {
  const c = (o: Partial<CouponRow> = {}): CouponRow => ({ id: "c", code: "SAVE10", type: "PERCENT", value: 10, minOrder: 0, maxUses: null, usedCount: 0, expiresAt: null, isActive: true, ...o });
  it("valid / min order / expired / used up / inactive / missing", () => {
    expect(checkCoupon(c(), 2_000, "en")).toMatchObject({ ok: true, discount: 200 });
    expect(checkCoupon(c({ minOrder: 3_000 }), 2_000, "en").ok).toBe(false);
    expect(checkCoupon(c({ expiresAt: new Date("2026-01-01") }), 2_000, "en", new Date("2026-12-16")).ok).toBe(false);
    expect(checkCoupon(c({ maxUses: 5, usedCount: 5 }), 2_000, "en").ok).toBe(false);
    expect(checkCoupon(c({ isActive: false }), 2_000, "en").ok).toBe(false);
    expect(checkCoupon(null, 2_000, "ur").ok).toBe(false);
  });
});

/* ---------- 1-B masking ---------- */

describe("toPublicOrderDTO (security 1-B)", () => {
  it("masks name, phone, e-mail and street address; drops notes", () => {
    const o = { customerName: "Muhammad Ali Khan", customerPhone: "+923001234567", customerEmail: "ali.khan@example.com", address: "House 12, Street 4, Gulberg III", notes: "gate code 1234", city: "Lahore" } as unknown as OrderDTO;
    const p = toPublicOrderDTO(o);
    expect(p.customerName).not.toContain("Ali Khan");
    expect(p.customerPhone).toContain("4567");
    expect(p.customerPhone).not.toContain("300123");
    expect(p.customerEmail).not.toContain("ali.khan");
    expect(p.address).not.toContain("Gulberg III");
    expect(p.notes).toBeNull();
    expect(p.city).toBe("Lahore");
  });
});

/* ---------- 2-B owner e-mail links ---------- */

describe("textToHtml (security 2-B)", () => {
  it("links only trusted hosts, defangs visitor URLs, escapes HTML", () => {
    const html = textToHtml("Track: https://acme.example.test/order/5?t=x\nVisitor: https://evil.example.com/login <b>", ["acme.example.test", ".example.test"]);
    expect(html).toContain('<a href="https://acme.example.test/order/5?t=x">');
    expect(html).not.toContain('href="https://evil.example.com');
    expect(html).toContain("https[:]//evil.example.com");
    expect(html).toContain("&lt;b&gt;");
  });
});

/* ---------- 8-A visitor upload purposes ---------- */

describe("publicUploadAllowed (security 8-A)", () => {
  const tc = (key: keyof typeof CATEGORY_MAP, bank = false) => {
    const settings = parseSettings({});
    if (bank) settings.payments = { ...DEFAULT_PAYMENT_SETTINGS, bank: { enabled: true, accounts: [{ bank: "Meezan", accountTitle: "Acme", accountNumber: "0123456789", iban: "" }], instructions: "" } };
    return { category: CATEGORY_MAP[key], settings };
  };
  it("payment proofs only for a shop with a manual method; prescriptions only for medical; unknown folders never", () => {
    expect(publicUploadAllowed(tc("clothing", true), "payment-proofs")).toBe(true);
    expect(publicUploadAllowed(tc("clothing", false), "payment-proofs")).toBe(false);
    expect(publicUploadAllowed(tc("clothing", true), "prescriptions")).toBe(false);
    expect(publicUploadAllowed(tc("clothing", true), "anything")).toBe(false);
    expect(publicUploadAllowed(tc("clothing", true), "__proto__")).toBe(false);
  });
});

/* ---------- settings merge keeps other workstreams' keys ---------- */

describe("foreignKeys (settings store)", () => {
  it("keeps top-level keys the settings schema does not know (legal, marketing drafts)", () => {
    expect(foreignKeys({ commerce: {}, legal: { a: 1 }, zzz: 2 })).toEqual({ legal: { a: 1 }, zzz: 2 });
    expect(foreignKeys(null)).toEqual({});
  });
});

/* ---------- customer e-mail ---------- */

describe("buildOrderEmail", () => {
  const base = {
    storeName: "Acme Blades",
    label: "ORD-1042",
    customerName: "Ali",
    lines: [{ qty: 1, name: "Custom knife", variantName: null, total: 10_000, madeToOrder: true }],
    subtotal: 10_000,
    shipping: 200,
    discount: 0,
    total: 10_200,
    method: "BANK_TRANSFER",
    payNow: 3_000,
    onDelivery: 7_200,
    leadTimeDays: 7,
    etaDays: "2-3",
    trackUrl: "https://acme.example.test/order/1042?t=x",
    storePhone: "+923001234567",
  };
  it("EN: number, amounts, advance + balance, made-to-order ETA, tracking link", () => {
    const { subject, text } = buildOrderEmail({ ...base, lang: "en" });
    expect(subject).toContain("ORD-1042");
    expect(text).toContain("ORD-1042");
    expect(text).toMatch(/3,000/);
    expect(text).toMatch(/7,200/);
    expect(text).toContain(base.trackUrl);
    expect(text).toMatch(/9.?10|9–10|9-10/);
  });
  it("UR: Urdu copy", () => {
    const { text } = buildOrderEmail({ ...base, lang: "ur" });
    expect(text).toMatch(/[؀-ۿ]/);
    expect(text).toContain(base.trackUrl);
  });
});

/* ---------- Urdu zone / province names (handoff from D) ---------- */

describe("cityLabel zone names", () => {
  it("translates the catch-all zone and provinces on Urdu pages, keeps English as stored", async () => {
    const { cityLabel } = await import("@/modules/ecommerce/ui/strings");
    expect(cityLabel("Rest of Pakistan", "ur")).toBe("باقی پاکستان");
    expect(cityLabel("  KHYBER   Pakhtunkhwa ", "ur")).toBe("خیبر پختونخوا");
    expect(cityLabel("Gilgit-Baltistan", "ur")).toBe("گلگت بلتستان");
    expect(cityLabel("AJK", "ur")).toBe("آزاد کشمیر");
    expect(cityLabel("Rest of Pakistan", "en")).toBe("Rest of Pakistan");
    expect(cityLabel("Unknown Town", "ur")).toBe("Unknown Town");
  });
});
