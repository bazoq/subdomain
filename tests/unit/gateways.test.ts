/**
 * C2 online gateways: signatures, verification (valid / tampered / wrong amount / wrong order / replay / duplicate),
 * status mapping, sandbox vs live endpoints, idempotent ledger updates, mock-gateway production guard, payment link,
 * /api/pay CSP. No network, no database (in-memory fake below).
 */
import { createHash, createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TenantContext } from "@/server/tenant";

/* ---------- in-memory Prisma stand-in (only what the gateway flow uses) ---------- */
const fake = vi.hoisted(() => {
  type Row = Record<string, unknown>;
  const store = { payment: [] as Row[], order: [] as Row[], gw: [] as Row[] };
  let seq = 0;
  const match = (row: Row, where: Record<string, unknown> = {}): boolean =>
    Object.entries(where).every(([k, v]) => {
      if (k === "raw" && v && typeof v === "object" && "path" in (v as object)) {
        const { path, equals } = v as { path: string[]; equals: unknown };
        return (row.raw as Record<string, unknown> | undefined)?.[path[0]] === equals;
      }
      if (v && typeof v === "object" && !(v instanceof Date)) {
        const o = v as { in?: unknown[]; not?: unknown };
        if (o.in && !o.in.includes(row[k])) return false;
        if ("not" in o && row[k] === o.not) return false;
        return true;
      }
      return row[k] === v;
    });
  const model = (list: () => Row[]) => ({
    // copies, like Prisma (callers must not see later updates through the returned object)
    findFirst: async ({ where }: { where?: Record<string, unknown> }) => {
      const r = list().find((x) => match(x, where));
      return r ? { ...r } : null;
    },
    findMany: async ({ where }: { where?: Record<string, unknown> }) => list().filter((r) => match(r, where)).map((r) => ({ ...r })),
    count: async ({ where }: { where?: Record<string, unknown> }) => list().filter((r) => match(r, where)).length,
    updateMany: async ({ where, data }: { where?: Record<string, unknown>; data: Row }) => {
      let count = 0;
      for (const r of list()) {
        if (!match(r, where)) continue;
        Object.assign(r, data);
        count++;
      }
      return { count };
    },
    create: async ({ data }: { data: Row }) => {
      const r = { id: `p${++seq}`, createdAt: new Date(), raw: {}, ...data };
      list().push(r);
      return r;
    },
  });
  const db: Record<string, unknown> = {
    payment: model(() => store.payment),
    order: model(() => store.order),
    paymentGatewayConfig: {
      findUnique: async ({ where }: { where: { tenantId_provider: { tenantId: string; provider: string } } }) =>
        store.gw.find((g) => g.tenantId === where.tenantId_provider.tenantId && g.provider === where.tenantId_provider.provider) ?? null,
      findMany: async ({ where }: { where: Record<string, unknown> }) => store.gw.filter((g) => match(g, where)),
    },
    $queryRaw: async () => [],
  };
  db.$transaction = async (fn: (tx: unknown) => unknown) => fn(db);
  return { store, db, reset: () => ((store.payment.length = 0), (store.order.length = 0), (store.gw.length = 0)) };
});

vi.mock("@/server/db", () => ({ db: fake.db, json: (v: unknown) => v }));
vi.mock("@/server/notify", () => ({ notifyTenant: vi.fn(async () => true) }));

const { setLogSink } = await import("@/lib/log");
const { jazzcashHash, jazzcashUrls, createJazzcashAdapter } = await import("@/server/payments/providers/jazzcash");
const { createSafepayAdapter, safepayRupees, findTracker } = await import("@/server/payments/providers/safepay");
const { createMockAdapter, mockAnswer, mockAllowed } = await import("@/server/payments/providers/mock");
const { newProviderRef, REF_RE, startPath, startSignature, verifyStartSignature, pktStamp, safeEqual, GatewayError } = await import("@/server/payments/providers/shared");
const { applyGatewayResult, handleIncoming, orderResultPath } = await import("@/server/payments/providers/flow");
const { configComplete } = await import("@/server/payments/providers/config");
const { autoSubmitScriptHash, AUTO_SUBMIT_SCRIPT } = await import("@/server/payments/providers/http");
const { GATEWAY_ENDPOINTS, gatewayFieldError, gatewayEntry } = await import("@/server/payments/providers/catalog");
const { normalizePaymentLinkUrl, paymentSettingsWriteSchema, manualInstructions, paymentSettingsSchema, enabledManualMethods } = await import("@/server/payments/settings");
const { securityHeaders, PAY_AUTO_SUBMIT_HASH } = await import("../../next.config");

const TENANT = "tenant_a";
const tc = {
  tenant: { id: TENANT, status: "ACTIVE", name: "Damascus Forge" },
  settings: { commerce: { orderPrefix: "ORD-" }, notifications: { emailTo: "" }, contact: { email: "" } },
  category: { modules: ["ecommerce"] },
  host: "shop.test",
} as unknown as TenantContext;

const cfg = (secrets: Record<string, string>, publicConfig: Record<string, unknown>, sandbox = true) => ({ tenantId: TENANT, host: "shop.test", sandbox, publicConfig, secrets });
const req = (kind: "return" | "callback", parts: { form?: Record<string, string>; json?: Record<string, unknown>; query?: Record<string, string>; headers?: Record<string, string>; raw?: string }) => {
  const form = parts.form ? new URLSearchParams(parts.form) : null;
  const rawBody = parts.raw ?? (parts.json ? JSON.stringify(parts.json) : form ? form.toString() : "");
  return { kind, method: "POST", query: new URLSearchParams(parts.query ?? {}), form, json: parts.json ?? null, rawBody, headers: new Headers(parts.headers ?? {}) };
};
const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

let logs: string[] = [];
beforeEach(() => {
  fake.reset();
  logs = [];
  setLogSink((_level, line) => logs.push(line));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/* ───────────────────────── shared helpers ───────────────────────── */

describe("shared helpers", () => {
  it("references: order number + 10 random chars, ≤ 20 alphanumerics, unique", () => {
    const refs = new Set(Array.from({ length: 2000 }, () => newProviderRef(123456789)));
    expect(refs.size).toBe(2000);
    for (const r of refs) {
      expect(r).toMatch(REF_RE);
      expect(r.length).toBeLessThanOrEqual(20);
      expect(r.startsWith("123456789X")).toBe(true);
    }
  });
  it("start links are signed per tenant + provider + reference", () => {
    const ref = newProviderRef(7);
    const s = startSignature(TENANT, "safepay", ref);
    expect(verifyStartSignature(TENANT, "safepay", ref, s)).toBe(true);
    expect(verifyStartSignature("tenant_b", "safepay", ref, s)).toBe(false);
    expect(verifyStartSignature(TENANT, "jazzcash", ref, s)).toBe(false);
    expect(verifyStartSignature(TENANT, "safepay", newProviderRef(7), s)).toBe(false);
    expect(startPath(TENANT, "safepay", ref)).toBe(`/api/pay/safepay/start?ref=${ref}&s=${s}`);
  });
  it("safeEqual and Pakistan-time stamps", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
    expect(pktStamp(new Date("2026-12-17T20:30:05Z"))).toBe("20261218013005"); // UTC+5 crosses midnight
  });
  it("order result path carries the order token and the result", () => {
    expect(orderResultPath(TENANT, 1021, "paid")).toMatch(/^\/order\/1021\?t=[A-Za-z0-9_-]{24}&pay=paid$/);
  });
});

/* ───────────────────────── JazzCash ───────────────────────── */

describe("JazzCash", () => {
  const SALT = "s4ltT3st";
  const jc = (sandbox = true) => createJazzcashAdapter(cfg({ password: "pw123456", integritySalt: SALT }, { merchantId: "MC12345", txnType: "" }, sandbox))!;
  const attempt = { id: "p1", tenantId: TENANT, orderId: "o1", providerRef: "1021XABCDEFGHJK", amount: 3000, status: "PENDING", raw: {} };

  it("secure hash = HMAC-SHA256(salt, salt&values sorted by name, empty skipped), upper-case hex (derived vector)", () => {
    const fields = { pp_TxnRefNo: "T1", pp_Amount: "300000", pp_BankID: "", ppmpf_1: "x", pp_Version: "1.1", pp_SecureHash: "IGNORED" };
    // independent derivation of the documented algorithm (JazzCash publishes no test vector we could fetch)
    const message = `${SALT}&300000&T1&1.1&x`; // pp_Amount < pp_TxnRefNo < pp_Version < ppmpf_1 (ASCII order)
    const expected = createHmac("sha256", SALT).update(message).digest("hex").toUpperCase();
    expect(jazzcashHash(SALT, fields)).toBe(expected);
    expect(jazzcashHash(SALT, fields)).toMatch(/^[0-9A-F]{64}$/);
  });

  it("sandbox and live endpoints", () => {
    expect(jazzcashUrls(true).form).toBe("https://sandbox.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/");
    expect(jazzcashUrls(false).form).toBe("https://payments.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/");
    expect(jazzcashUrls(false).inquiry).toBe("https://payments.jazzcash.com.pk/ApplicationAPI/API/PaymentInquiry/Inquire");
  });

  it("begin: form post with the exact amount in paisa, order reference, own return URL and a valid hash", async () => {
    const r = await jc(false).begin({ ref: attempt.providerRef, amount: 3000, orderNumber: 1021, orderLabel: "ORD-1021", customerName: "A", customerPhone: "+923001234567", customerEmail: null, lang: "en", returnUrl: "https://shop.test/api/pay/jazzcash/return", cancelUrl: "x", callbackUrl: "https://shop.test/api/pay/jazzcash/callback" });
    expect(r.kind).toBe("form");
    if (r.kind !== "form") return;
    expect(r.action).toBe(jazzcashUrls(false).form);
    expect(r.fields.pp_Amount).toBe("300000");
    expect(r.fields.pp_TxnRefNo).toBe(attempt.providerRef);
    expect(r.fields.pp_BillReference).toBe("ORD1021");
    expect(r.fields.pp_ReturnURL).toBe("https://shop.test/api/pay/jazzcash/return");
    expect(r.fields.pp_TxnCurrency).toBe("PKR");
    expect(r.fields.pp_SecureHash).toBe(jazzcashHash(SALT, r.fields));
  });

  const signed = (f: Record<string, string>) => ({ ...f, pp_SecureHash: jazzcashHash(SALT, f) });
  const ok = { pp_TxnRefNo: attempt.providerRef, pp_Amount: "300000", pp_MerchantID: "MC12345", pp_TxnCurrency: "PKR", pp_ResponseCode: "000", pp_ResponseMessage: "Thank you", pp_RetreivalReferenceNo: "R1" };

  it("valid return + inquiry 121 → PAID (server-side confirmation)", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ pp_ResponseCode: "000", pp_PaymentResponseCode: "121", pp_Status: "Completed", pp_TxnRefNo: attempt.providerRef }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await jc().verify(req("return", { form: signed(ok) }), attempt);
    expect(r.status).toBe("PAID");
    expect(fetchMock).toHaveBeenCalledWith("https://sandbox.jazzcash.com.pk/ApplicationAPI/API/PaymentInquiry/Inquire", expect.anything());
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.pp_SecureHash).toBe(jazzcashHash(SALT, { pp_TxnRefNo: attempt.providerRef, pp_MerchantID: "MC12345", pp_Password: "pw123456" }));
  });

  it("browser says 000 but the inquiry says pending / is unreachable → PENDING (never trusted)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ pp_ResponseCode: "000", pp_PaymentResponseCode: "157" })));
    expect((await jc().verify(req("return", { form: signed(ok) }), attempt)).status).toBe("PENDING");
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("down"))));
    expect((await jc().verify(req("return", { form: signed(ok) }), attempt)).status).toBe("PENDING");
  });

  it("status mapping: 124 pending, other codes FAILED, inquiry non-121 final code FAILED", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ pp_ResponseCode: "000", pp_PaymentResponseCode: "124" })));
    expect((await jc().verify(req("return", { form: signed({ ...ok, pp_ResponseCode: "124" }) }), attempt)).status).toBe("PENDING");
    expect((await jc().verify(req("return", { form: signed({ ...ok, pp_ResponseCode: "199" }) }), attempt)).status).toBe("FAILED");
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ pp_ResponseCode: "000", pp_PaymentResponseCode: "199" })));
    expect((await jc().verify(req("callback", { json: signed(ok) }), attempt)).status).toBe("FAILED");
  });

  it("rejects tampered hash, wrong amount, wrong reference, wrong merchant, wrong currency", async () => {
    const codeOf = async (f: Record<string, string>) => {
      try {
        await jc().verify(req("return", { form: f }), attempt);
        return "accepted";
      } catch (e) {
        return e instanceof GatewayError ? e.code : "other";
      }
    };
    expect(await codeOf({ ...signed(ok), pp_ResponseCode: "000", pp_Amount: "1" })).toBe("signature"); // edited after signing
    expect(await codeOf({ ...signed(ok), pp_SecureHash: "00" })).toBe("signature");
    expect(await codeOf(signed({ ...ok, pp_Amount: "100" }))).toBe("amount");
    expect(await codeOf(signed({ ...ok, pp_TxnRefNo: "1021XZZZZZZZZZZ" }))).toBe("reference");
    expect(await codeOf(signed({ ...ok, pp_MerchantID: "MC99999" }))).toBe("merchant");
    expect(await codeOf(signed({ ...ok, pp_TxnCurrency: "USD" }))).toBe("currency");
  });

  it("IPN acknowledgement is signed", () => {
    return jc()
      .callbackAck!(true)
      .json()
      .then((b: Record<string, string>) => {
        expect(b.pp_ResponseCode).toBe("000");
        expect(b.pp_SecureHash).toBe(jazzcashHash(SALT, { pp_ResponseCode: "000", pp_ResponseMessage: "IPN received" }));
      });
  });

  it("incomplete credentials → no adapter", () => {
    expect(createJazzcashAdapter(cfg({ password: "pw" }, { merchantId: "MC1" }))).toBeNull();
  });
});

/* ───────────────────────── Safepay ───────────────────────── */

describe("Safepay", () => {
  const sp = (sandbox = true) => createSafepayAdapter(cfg({ secretKey: "sec_key_123456", webhookSecret: "whsec_abcdef123" }, { apiKey: "pub_key_123456" }, sandbox))!;
  const tracker = "track_4f7d7e2d-1111-2222-3333-444455556666";
  const attempt = { id: "p1", tenantId: TENANT, orderId: "o1", providerRef: "1021XABCDEFGHJK", amount: 5000, status: "PENDING", raw: { tracker } };
  const ended = (amount = 500000) => jsonResponse({ data: { token: tracker, state: "TRACKER_ENDED", purchase_totals: { quote_amount: { currency: "PKR", amount } } } });

  it("sandbox vs live: init endpoint and hosted checkout URL", async () => {
    for (const [sandbox, api, checkout] of [
      [true, "https://sandbox.api.getsafepay.com", "https://sandbox.api.getsafepay.com/checkout"],
      [false, "https://api.getsafepay.com", "https://getsafepay.com/checkout"],
    ] as const) {
      const fetchMock = vi.fn(async () => jsonResponse({ data: { token: tracker } }));
      vi.stubGlobal("fetch", fetchMock);
      const r = await sp(sandbox).begin({ ref: attempt.providerRef, amount: 5000, orderNumber: 1021, orderLabel: "ORD-1021", customerName: "A", customerPhone: "x", customerEmail: null, lang: "en", returnUrl: "https://shop.test/api/pay/safepay/return", cancelUrl: "https://shop.test/c", callbackUrl: "https://shop.test/api/pay/safepay/callback" });
      const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
      expect(url).toBe(`${api}/order/v1/init`);
      expect(JSON.parse(init.body as string)).toEqual({ client: "pub_key_123456", amount: 5000, currency: "PKR", environment: sandbox ? "sandbox" : "production" });
      expect(r.kind).toBe("redirect");
      if (r.kind !== "redirect") continue;
      const u = new URL(r.url);
      expect(`${u.origin}${u.pathname}`).toBe(`${checkout}/pay`);
      expect(u.searchParams.get("beacon")).toBe(tracker);
      expect(u.searchParams.get("order_id")).toBe(attempt.providerRef);
      expect(u.searchParams.get("env")).toBe(sandbox ? "sandbox" : "production");
      expect(u.searchParams.get("redirect_url")).toBe(`https://shop.test/api/pay/safepay/return?ref=${attempt.providerRef}`);
      expect(r.raw).toEqual({ tracker });
    }
    expect(GATEWAY_ENDPOINTS.safepay.live.checkout).toBe("https://getsafepay.com/checkout");
  });

  it("a refreshed start link reuses the stored tracker (no second session)", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ data: { token: "track_other-0000-0000" } }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await sp().begin({ ref: attempt.providerRef, amount: 5000, orderNumber: 1, orderLabel: "x", customerName: "", customerPhone: "", customerEmail: null, lang: "en", returnUrl: "https://shop.test/r", cancelUrl: "c", callbackUrl: "cb", previousRaw: { tracker } });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(r.raw).toEqual({ tracker });
  });

  it("return: sig = HMAC-SHA256(tracker); reporter TRACKER_ENDED → PAID with the exact amount", async () => {
    const fetchMock = vi.fn(async () => ended());
    vi.stubGlobal("fetch", fetchMock);
    const sig = createHmac("sha256", "sec_key_123456").update(tracker).digest("hex");
    const r = await sp().verify(req("return", { form: { tracker, sig, reference: "123", order_id: attempt.providerRef }, query: { ref: attempt.providerRef } }), attempt);
    expect(r).toMatchObject({ status: "PAID", amount: 5000, currency: "PKR", source: "return" });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`https://sandbox.api.getsafepay.com/reporter/api/v1/payments/${tracker}`);
    expect((init.headers as Record<string, string>)["X-SFPY-MERCHANT-SECRET"]).toBe("sec_key_123456");
  });

  it("return: tampered sig / foreign tracker / foreign order id rejected; not ended → PENDING", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ended()));
    const sig = createHmac("sha256", "sec_key_123456").update(tracker).digest("hex");
    await expect(sp().verify(req("return", { form: { tracker, sig: sig.replace(/^./, "0") === sig ? sig.replace(/^./, "1") : sig.replace(/^./, "0") } }), attempt)).rejects.toMatchObject({ code: "signature" });
    await expect(sp().verify(req("return", { form: { tracker: "track_aaaaaaaa-bbbb", sig } }), attempt)).rejects.toMatchObject({ code: "reference" });
    await expect(sp().verify(req("return", { form: { tracker, sig, order_id: "999XAAAAAAAAAA" } }), attempt)).rejects.toMatchObject({ code: "reference" });
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ data: { token: tracker, state: "TRACKER_STARTED" } })));
    expect((await sp().verify(req("return", { form: { tracker, sig } }), attempt)).status).toBe("PENDING");
  });

  it("webhook: X-SFPY-SIGNATURE = HMAC-SHA512(JSON(data)); tampered body rejected", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ended()));
    const body = { type: "payment.succeeded", data: { tracker, success: true } };
    const good = createHmac("sha512", "whsec_abcdef123").update(JSON.stringify(body.data)).digest("hex");
    const r = await sp().verify(req("callback", { json: body, headers: { "x-sfpy-signature": good } }), attempt);
    expect(r.status).toBe("PAID");
    const tampered = { ...body, data: { tracker, success: true, amount: 1 } };
    await expect(sp().verify(req("callback", { json: tampered, headers: { "x-sfpy-signature": good } }), attempt)).rejects.toMatchObject({ code: "signature" });
    expect(findTracker(body.data)).toBe(tracker);
  });

  it("amount units: paisa or rupees map to the expected amount, anything else stays different", () => {
    expect(safepayRupees(500000, 5000)).toBe(5000);
    expect(safepayRupees("5000", 5000)).toBe(5000);
    expect(safepayRupees(400000, 5000)).toBe(400000);
    expect(safepayRupees("x", 5000)).toBeUndefined();
  });

  it("wrong amount at the reporter is caught by the ledger step", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ended(100)));
    const r = await sp().inquire!(attempt);
    expect(r.amount).toBe(100);
    fake.store.payment.push({ ...attempt, provider: "safepay", method: "ONLINE:safepay", kind: "FULL" });
    await expect(applyGatewayResult(tc, "safepay", attempt, r)).rejects.toMatchObject({ code: "amount" });
    expect(fake.store.payment[0].status).toBe("PENDING");
  });
});

/* ───────────────────────── mock gateway + ledger flow ───────────────────────── */

function seedOrder(opts: { total: number; rows: { kind: string; amount: number; method: string; status?: string; ref?: string }[] }) {
  fake.store.order.push({ id: "o1", tenantId: TENANT, number: 1021, total: opts.total, status: "PENDING", paymentMethod: "ONLINE:mock", amountPaid: 0, paymentStatus: "UNPAID", advanceDue: 0 });
  for (const [i, r] of opts.rows.entries())
    fake.store.payment.push({ id: `p${i + 1}`, tenantId: TENANT, orderId: "o1", method: r.method, provider: r.method.startsWith("ONLINE:") ? "mock" : null, kind: r.kind, amount: r.amount, status: r.status ?? "PENDING", providerRef: r.ref ?? null, raw: {}, createdAt: new Date(2026, 11, 17, 10, i) });
  fake.store.gw.push({ tenantId: TENANT, provider: "mock", enabled: true, sandbox: true, publicConfig: {}, secretCipher: null });
}
const order = () => fake.store.order[0] as { amountPaid: number; paymentStatus: string };
const paidRows = () => fake.store.payment.filter((p) => p.status === "PAID").length;

describe("mock gateway + idempotent ledger", () => {
  const REF = "1021XABCDEFGHJK";

  it("(a) full prepayment: signed PAID return → order PAID", async () => {
    seedOrder({ total: 2050, rows: [{ kind: "FULL", amount: 2050, method: "ONLINE:mock", ref: REF }] });
    const r = await handleIncoming(tc, "mock", req("return", { form: { ...mockAnswer(TENANT, REF, 2050, "PAID") } }));
    expect(r).toMatchObject({ ok: true, outcome: "paid", duplicate: false, orderNumber: 1021 });
    expect(order()).toMatchObject({ amountPaid: 2050, paymentStatus: "PAID" });
  });

  it("(b) made-to-order advance 3,000 of 10,000 → PARTIALLY_PAID, balance stays COD", async () => {
    seedOrder({ total: 10000, rows: [{ kind: "ADVANCE", amount: 3000, method: "ONLINE:mock", ref: REF }, { kind: "BALANCE", amount: 7000, method: "COD" }] });
    await handleIncoming(tc, "mock", req("return", { form: { ...mockAnswer(TENANT, REF, 3000, "PAID") } }));
    expect(order()).toMatchObject({ amountPaid: 3000, paymentStatus: "PARTIALLY_PAID" });
    expect(fake.store.payment.find((p) => p.method === "COD")?.status).toBe("PENDING");
  });

  it("(c) failure → FAILED; a late verified success of that attempt still records the money", async () => {
    seedOrder({ total: 2050, rows: [{ kind: "FULL", amount: 2050, method: "ONLINE:mock", ref: REF }] });
    expect((await handleIncoming(tc, "mock", req("return", { form: { ...mockAnswer(TENANT, REF, 2050, "FAILED") } }))).ok).toBe(true);
    expect(order().paymentStatus).toBe("FAILED");
    const r = await handleIncoming(tc, "mock", req("callback", { json: { ...mockAnswer(TENANT, REF, 2050, "PAID") } }));
    expect(r).toMatchObject({ ok: true, outcome: "paid" });
    expect(order().paymentStatus).toBe("PAID");
  });

  it("(d) duplicate + replayed callbacks: one PAID row, amounts unchanged, FAILED after PAID ignored", async () => {
    seedOrder({ total: 2050, rows: [{ kind: "FULL", amount: 2050, method: "ONLINE:mock", ref: REF }] });
    const answer = mockAnswer(TENANT, REF, 2050, "PAID");
    await handleIncoming(tc, "mock", req("callback", { json: { ...answer } }));
    const again = await handleIncoming(tc, "mock", req("callback", { json: { ...answer } }));
    const viaReturn = await handleIncoming(tc, "mock", req("return", { form: { ...answer } }));
    expect(again).toMatchObject({ ok: true, outcome: "paid", duplicate: true });
    expect(viaReturn).toMatchObject({ ok: true, duplicate: true });
    await handleIncoming(tc, "mock", req("callback", { json: { ...mockAnswer(TENANT, REF, 2050, "FAILED") } }));
    expect(paidRows()).toBe(1);
    expect(order()).toMatchObject({ amountPaid: 2050, paymentStatus: "PAID" });
  });

  it("(e) tampered / wrong amount / wrong order / other tenant / expired → rejected and logged, nothing changes", async () => {
    seedOrder({ total: 2050, rows: [{ kind: "FULL", amount: 2050, method: "ONLINE:mock", ref: REF }] });
    const good = mockAnswer(TENANT, REF, 2050, "PAID");
    const cases = [
      { ...good, amount: "1" }, // edited after signing
      { ...mockAnswer(TENANT, REF, 1, "PAID") }, // signed, wrong amount
      { ...mockAnswer(TENANT, "1021XZZZZZZZZZZ", 2050, "PAID") }, // unknown attempt
      { ...mockAnswer("tenant_b", REF, 2050, "PAID") }, // signed for another tenant
      { ...mockAnswer(TENANT, REF, 2050, "PAID", Date.now() - 2 * 86_400_000) }, // replay of an old answer
      { ...good, sig: "0".repeat(64) },
    ];
    const reasons: string[] = [];
    for (const c of cases) {
      const r = await handleIncoming(tc, "mock", req("callback", { json: c }));
      expect(r.ok).toBe(false);
      if (!r.ok) reasons.push(r.reason);
    }
    expect(reasons).toEqual(["signature", "amount", "reference", "signature", "replay", "signature"]);
    expect(paidRows()).toBe(0);
    expect(order().paymentStatus).toBe("UNPAID");
    expect(logs.filter((l) => l.includes("payment.callback_rejected")).length).toBe(6);
    expect(logs.join("\n")).not.toContain(good.sig); // signatures are never logged
  });

  it("a second paid attempt for the same order is recorded (money received) and flagged", async () => {
    seedOrder({ total: 2050, rows: [{ kind: "FULL", amount: 2050, method: "ONLINE:mock", ref: REF, status: "PAID" }, { kind: "FULL", amount: 2050, method: "ONLINE:mock", ref: "1021XBBBBBBBBBB", status: "CANCELLED" }] });
    const r = await handleIncoming(tc, "mock", req("callback", { json: { ...mockAnswer(TENANT, "1021XBBBBBBBBBB", 2050, "PAID") } }));
    expect(r).toMatchObject({ ok: true, outcome: "paid" });
    const { notifyTenant } = await import("@/server/notify");
    expect(vi.mocked(notifyTenant).mock.calls.at(-1)?.[1].subject).toMatch(/Second online payment/);
  });

  it("only exists outside production", async () => {
    expect(mockAllowed()).toBe(true);
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SESSION_SECRET", "Zq8v3LrT6pW1yN4kHs7dF2bX9cM5gJ0aQe8uR3tY6iO1pL4zK7xV2nB5mC8wE0r");
    expect(mockAllowed()).toBe(false);
    expect(() => createMockAdapter(cfg({}, {}))).toThrow(/not available in production/);
    vi.resetModules();
    const prod = await import("@/server/payments/providers");
    expect(Object.keys(prod.gatewayFactories)).toEqual(["safepay", "jazzcash"]);
    expect("mock" in prod.onlineProviders).toBe(false);
    const prodConfig = await import("@/server/payments/providers/config");
    expect(prodConfig.configComplete("mock", { fields: {}, secretsSet: [], hints: {} }, true)).toBe(false);
  });
});

/* ───────────────────────── config, catalog, payment link, CSP ───────────────────────── */

describe("gateway config + catalog", () => {
  it("complete only with every required field and secret (and a usable secret box)", () => {
    const pub = { fields: { merchantId: "MC12345" }, secretsSet: ["password", "integritySalt"], hints: {} };
    expect(configComplete("jazzcash", pub, true)).toBe(true);
    expect(configComplete("jazzcash", pub, false)).toBe(false);
    expect(configComplete("jazzcash", { ...pub, secretsSet: ["password"] }, true)).toBe(false);
    expect(configComplete("jazzcash", { ...pub, fields: { merchantId: "MC 1" } }, true)).toBe(false);
    expect(configComplete("unknown", pub, true)).toBe(false);
  });
  it("field formats", () => {
    const mid = gatewayEntry("jazzcash")!.fields.find((f) => f.key === "merchantId")!;
    expect(gatewayFieldError(mid, "MC12345")).toBeNull();
    expect(gatewayFieldError(mid, "MC-12")).toMatch(/Letters and digits/);
    expect(gatewayFieldError(mid, "")).toMatch(/required/);
    const key = gatewayEntry("safepay")!.fields.find((f) => f.key === "secretKey")!;
    expect(gatewayFieldError(key, "has space inside")).not.toBeNull();
  });
});

describe("payment link (manual method for every other gateway)", () => {
  it("accepts only public https URLs", () => {
    expect(normalizePaymentLinkUrl("https://pay.bankalfalah.com/link/abc")).toBe("https://pay.bankalfalah.com/link/abc");
    for (const bad of ["http://pay.example.com", "javascript:alert(1)", "https://localhost/x", "https://user:pw@pay.example.com", "https://10.0.0.1/x", "pay.example.com"]) expect(normalizePaymentLinkUrl(bad)).toBeNull();
  });
  it("write schema: provider + URL required when enabled; instructions carry the link", () => {
    const base = { cod: { note: "", shippingInAdvance: false }, bank: { enabled: false, accounts: [], instructions: "" }, jazzcash: {}, easypaisa: {}, raast: {}, nayapay: {}, sadapay: {} };
    const bad = paymentSettingsWriteSchema.safeParse({ ...base, paymentLink: { enabled: true, provider: "", url: "http://x" } });
    expect(bad.success).toBe(false);
    const paths = bad.success ? [] : bad.error.issues.map((i) => i.path.join("."));
    expect(paths).toEqual(expect.arrayContaining(["paymentLink.url", "paymentLink.provider"]));
    const ok = paymentSettingsWriteSchema.parse({ ...base, paymentLink: { enabled: true, provider: "Bank Alfalah", url: " https://pay.example.pk/abc " } });
    const settings = paymentSettingsSchema.parse(ok);
    expect(enabledManualMethods(settings)).toContain("PAYMENT_LINK");
    const ins = manualInstructions(settings, "PAYMENT_LINK", 3000)!;
    expect(ins.accounts[0].heading.en).toBe("Bank Alfalah");
    expect(ins.accounts[0].lines[0]).toMatchObject({ href: "https://pay.example.pk/abc", value: "pay.example.pk" });
    expect(ins.needsReference).toBe(true);
  });
});

describe("/api/pay CSP", () => {
  it("allows exactly the auto-submit script by hash, https form targets, no framing", () => {
    expect(autoSubmitScriptHash()).toBe(PAY_AUTO_SUBMIT_HASH);
    expect(`sha256-${createHash("sha256").update(AUTO_SUBMIT_SCRIPT).digest("base64")}`).toBe(PAY_AUTO_SUBMIT_HASH);
    const rules = securityHeaders({ rootDomain: "example.test", isDev: false });
    const last = rules[rules.length - 1];
    expect(last.source).toBe("/api/pay/:path*");
    const csp = last.headers.find((h) => h.key === "Content-Security-Policy")!.value;
    expect(csp).toContain(`script-src '${PAY_AUTO_SUBMIT_HASH}'`);
    expect(csp).toContain("form-action 'self' https:");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("default-src 'none'");
  });
});
