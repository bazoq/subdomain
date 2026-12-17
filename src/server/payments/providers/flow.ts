import "server-only";
import { db, json } from "@/server/db";
import type { TenantContext } from "@/server/tenant";
import { notifyTenant } from "@/server/notify";
import { errorFields, log } from "@/lib/log";
import { formatPKR } from "@/lib/utils";
import { orderLabel } from "@/modules/ecommerce/pricing";
import { orderToken } from "@/modules/ecommerce/order-token";
import { syncOrderPayment } from "../ledger";
import { providerOf } from "../types";
import { gatewayEntry } from "./catalog";
import { gatewayAdapter } from "./config";
import { GatewayError, REF_RE, newProviderRef, startPath, startSignature, type GatewayResult } from "./shared";
import type { AttemptRow, BeginResult, IncomingRequest, Locator } from "./adapter";

/**
 * Gateway payment flow (C2): start an attempt, verify + apply returns / callbacks, retry.
 *
 * State rules for one attempt (Payment row):
 *   PENDING → PAID | FAILED | CANCELLED        (verified gateway outcome)
 *   FAILED / CANCELLED → PAID                  (a verified late success: the money WAS received; owner is told)
 *   PAID → never changes here                  (duplicates / replays are no-ops; refunds are C4's REFUND rows)
 * Every change runs in one transaction that first locks the row (SELECT … FOR UPDATE) and ends with syncOrderPayment.
 */

export type PayOutcome = "paid" | "failed" | "cancelled" | "pending";

const ATTEMPT_SELECT = { id: true, tenantId: true, orderId: true, providerRef: true, amount: true, status: true, raw: true } as const;

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

function toAttempt(p: { id: string; tenantId: string; orderId: string; providerRef: string | null; amount: number; status: string; raw: unknown }): AttemptRow {
  return { id: p.id, tenantId: p.tenantId, orderId: p.orderId, providerRef: p.providerRef ?? "", amount: p.amount, status: p.status, raw: obj(p.raw) };
}

/** Tenant-scoped lookup of the attempt an incoming request names (by our reference or a stored gateway id). */
export async function findAttempt(tenantId: string, provider: string, loc: Locator): Promise<AttemptRow | null> {
  if (loc.ref) {
    if (!REF_RE.test(loc.ref)) return null;
    const p = await db.payment.findFirst({ where: { tenantId, provider, providerRef: loc.ref }, select: ATTEMPT_SELECT });
    return p ? toAttempt(p) : null;
  }
  if (loc.rawKey) {
    const p = await db.payment.findFirst({ where: { tenantId, provider, raw: { path: [loc.rawKey.key], equals: loc.rawKey.value } }, select: ATTEMPT_SELECT, orderBy: { createdAt: "desc" } });
    return p ? toAttempt(p) : null;
  }
  return null;
}

/** Order page URL with the result banner (`pay=`), relative to the tenant host. */
export function orderResultPath(tenantId: string, number: number, pay: PayOutcome | "error"): string {
  return `/order/${number}?t=${orderToken("shop", tenantId, number)}&pay=${pay}`;
}

const outcomeOf = (status: string): PayOutcome => (status === "PAID" ? "paid" : status === "FAILED" ? "failed" : status === "CANCELLED" ? "cancelled" : "pending");

/**
 * Apply a VERIFIED gateway result to its attempt. Amount / currency / reference are checked again here (defence in
 * depth: every adapter checks them too). Returns the attempt's resulting state.
 */
export async function applyGatewayResult(tc: TenantContext, provider: string, attempt: AttemptRow, result: GatewayResult): Promise<{ outcome: PayOutcome; duplicate: boolean; orderNumber: number }> {
  const tenantId = tc.tenant.id;
  if (result.ref !== attempt.providerRef) throw new GatewayError("reference", "result for another attempt");
  if (result.amount !== undefined && result.amount !== attempt.amount) throw new GatewayError("amount", `amount ${result.amount} ≠ ${attempt.amount}`);
  if (result.currency && result.currency.toUpperCase() !== "PKR") throw new GatewayError("currency", `currency ${result.currency}`);

  const done = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM "Payment" WHERE "id" = ${attempt.id} FOR UPDATE`;
    const p = await tx.payment.findFirst({ where: { id: attempt.id, tenantId, provider }, select: { status: true, raw: true, orderId: true, amount: true } });
    if (!p) throw new GatewayError("reference", "attempt vanished");
    const order = await tx.order.findFirst({ where: { id: p.orderId, tenantId }, select: { number: true } });
    if (!order) throw new GatewayError("reference", "order missing");
    if (p.status === "PAID") return { from: "PAID" as string, to: "PAID" as string, orderId: p.orderId, number: order.number, late: false, amount: p.amount };

    let to: string = p.status;
    if (result.status === "PAID" && (p.status === "PENDING" || p.status === "FAILED" || p.status === "CANCELLED")) to = "PAID";
    else if ((result.status === "FAILED" || result.status === "CANCELLED") && p.status === "PENDING") to = result.status;

    const raw = obj(p.raw);
    const events = Array.isArray(raw.events) ? (raw.events as unknown[]).slice(-9) : [];
    const event = { at: new Date().toISOString(), source: result.source, result: result.status, ...result.raw };
    await tx.payment.updateMany({
      where: { id: attempt.id, tenantId, status: p.status },
      data: {
        raw: json({ ...raw, events: [...events, event], ...(result.providerTxnId ? { providerTxnId: result.providerTxnId } : {}) }),
        ...(to !== p.status ? { status: to as "PAID" | "FAILED" | "CANCELLED" } : {}),
        ...(to === "PAID" ? { verifiedAt: new Date() } : {}),
      },
    });
    let late = false;
    if (to === "PAID") {
      // another up-front payment of this order is already PAID → the customer paid twice (owner refunds one)
      late = (await tx.payment.count({ where: { orderId: p.orderId, tenantId, status: "PAID", kind: { in: ["ADVANCE", "FULL"] }, method: { not: "COD" }, id: { not: attempt.id } } })) > 0;
    }
    await syncOrderPayment(tx, tenantId, p.orderId);
    return { from: p.status, to, orderId: p.orderId, number: order.number, late, amount: p.amount };
  });

  const duplicate = done.from === "PAID";
  log.info("payment.gateway_result", { tenantId, provider, ref: attempt.providerRef, source: result.source, reported: result.status, from: done.from, to: done.to, duplicate, orderNumber: done.number });
  if (done.to === "PAID" && done.from !== "PAID") {
    const label = orderLabel(tc.settings.commerce.orderPrefix, done.number);
    const name = gatewayEntry(provider)?.name ?? provider;
    notifyTenant(tc, {
      subject: done.late ? `Second online payment for ${label}: ${formatPKR(done.amount)} via ${name} (refund one)` : `Online payment received for ${label}: ${formatPKR(done.amount)} via ${name}`,
      text: [
        `${name} confirmed a payment of ${formatPKR(done.amount)} for order ${label} (reference ${attempt.providerRef}).`,
        done.late ? "This order already had a paid online payment: the customer paid twice. Refund one of them in your gateway portal and record the refund in admin." : "The order's payment status is updated automatically.",
        `Open admin: https://${tc.host}/admin/orders/${done.orderId}`,
      ].join("\n"),
    }).catch(() => undefined);
  }
  return { outcome: outcomeOf(done.to), duplicate, orderNumber: done.number };
}

/** Verify + apply a browser return or a gateway callback. Never throws: rejections are logged and reported. */
export async function handleIncoming(tc: TenantContext, provider: string, req: IncomingRequest): Promise<{ ok: true; outcome: PayOutcome; duplicate: boolean; orderNumber: number } | { ok: false; reason: string; orderNumber?: number }> {
  const tenantId = tc.tenant.id;
  let attempt: AttemptRow | null = null;
  try {
    const adapter = await gatewayAdapter(tenantId, tc.host, provider, false);
    if (!adapter) throw new GatewayError("config", "gateway not configured");
    const loc = adapter.locate(req);
    attempt = loc ? await findAttempt(tenantId, provider, loc) : null;
    if (!attempt) throw new GatewayError("reference", "unknown attempt");
    const result = await adapter.verify(req, attempt);
    const r = await applyGatewayResult(tc, provider, attempt, result);
    return { ok: true, ...r };
  } catch (e) {
    const reason = e instanceof GatewayError ? e.code : "error";
    const fields = { tenantId, provider, kind: req.kind, reason, ref: attempt?.providerRef ?? null };
    if (e instanceof GatewayError) log.warn("payment.callback_rejected", fields);
    else log.error("payment.callback_failed", { ...fields, ...errorFields(e) });
    let orderNumber: number | undefined;
    if (attempt) orderNumber = (await db.order.findFirst({ where: { id: attempt.orderId, tenantId }, select: { number: true } }).catch(() => null))?.number;
    return { ok: false, reason, orderNumber };
  }
}

/** Open the gateway session for a PENDING attempt (the /start route). */
export async function beginAttempt(
  tc: TenantContext,
  provider: string,
  ref: string,
  origin: string,
): Promise<{ kind: "begin"; result: BeginResult; orderNumber: number } | { kind: "done"; outcome: PayOutcome; orderNumber: number } | { kind: "error"; orderNumber?: number }> {
  const tenantId = tc.tenant.id;
  const p = await db.payment.findFirst({
    where: { tenantId, provider, providerRef: ref },
    select: { ...ATTEMPT_SELECT, order: { select: { number: true, customerName: true, customerPhone: true, customerEmail: true, lang: true, status: true } } },
  });
  if (!p) return { kind: "error" };
  const number = p.order.number;
  if (p.status !== "PENDING") return { kind: "done", outcome: outcomeOf(p.status), orderNumber: number };
  if (p.order.status === "CANCELLED" || p.order.status === "RETURNED") return { kind: "error", orderNumber: number };
  try {
    const adapter = await gatewayAdapter(tenantId, tc.host, provider, true);
    if (!adapter) throw new GatewayError("disabled", "gateway disabled or incomplete");
    const base = `${origin}/api/pay/${provider}`;
    const result = await adapter.begin({
      ref,
      amount: p.amount,
      orderNumber: number,
      orderLabel: orderLabel(tc.settings.commerce.orderPrefix, number),
      customerName: p.order.customerName,
      customerPhone: p.order.customerPhone,
      customerEmail: p.order.customerEmail,
      lang: p.order.lang === "ur" ? "ur" : "en",
      returnUrl: `${base}/return`,
      cancelUrl: `${base}/return?ref=${encodeURIComponent(ref)}&cancel=1&s=${startSignature(tenantId, provider, ref)}`,
      callbackUrl: `${base}/callback`,
      previousRaw: obj(p.raw),
    });
    await db.payment.updateMany({ where: { id: p.id, tenantId, status: "PENDING" }, data: { raw: json({ ...obj(p.raw), ...(result.raw ?? {}), startedAt: new Date().toISOString() }) } });
    log.info("payment.gateway_started", { tenantId, provider, ref, orderNumber: number, kind: result.kind });
    return { kind: "begin", result, orderNumber: number };
  } catch (e) {
    log.warn("payment.gateway_start_failed", { tenantId, provider, ref, reason: e instanceof GatewayError ? e.code : "error", ...(e instanceof GatewayError ? {} : errorFields(e)) });
    return { kind: "error", orderNumber: number };
  }
}

/**
 * "Pay now / Try again" for an order whose online up-front payment is not paid: confirms the last attempt with the
 * gateway first (never charge twice), then supersedes it with a NEW attempt row (fresh reference) and returns its start link.
 */
export async function retryOnlinePaymentFor(tc: TenantContext, number: number): Promise<{ kind: "redirect"; url: string } | { kind: "paid" } | { kind: "unavailable" } | { kind: "missing" }> {
  const tenantId = tc.tenant.id;
  const order = await db.order.findFirst({
    where: { tenantId, number },
    select: { id: true, status: true, paymentMethod: true, advanceDue: true, amountPaid: true, payments: { orderBy: { createdAt: "asc" }, select: { ...ATTEMPT_SELECT, method: true, kind: true, provider: true } } },
  });
  if (!order) return { kind: "missing" };
  const provider = providerOf(order.paymentMethod);
  if (!provider || order.status === "CANCELLED" || order.status === "RETURNED") return { kind: "unavailable" };
  const attempts = order.payments.filter((p) => p.method === order.paymentMethod && (p.kind === "ADVANCE" || p.kind === "FULL"));
  if (attempts.some((p) => p.status === "PAID") || order.amountPaid >= order.advanceDue) return { kind: "paid" };
  const last = attempts[attempts.length - 1];
  if (!last) return { kind: "unavailable" };
  const adapter = await gatewayAdapter(tenantId, tc.host, provider, true);
  if (!adapter) return { kind: "unavailable" };

  // the customer may have paid the previous attempt after all (closed the tab before returning)
  if (last.status === "PENDING" && last.providerRef && adapter.inquire) {
    try {
      const r = await adapter.inquire(toAttempt(last));
      if (r.status === "PAID") {
        const applied = await applyGatewayResult(tc, provider, toAttempt(last), r);
        if (applied.outcome === "paid") return { kind: "paid" };
      }
    } catch (e) {
      log.warn("payment.retry_inquiry_failed", { tenantId, provider, ref: last.providerRef, reason: e instanceof GatewayError ? e.code : "error" });
    }
  }

  const ref = newProviderRef(number);
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM "Payment" WHERE "id" = ${last.id} FOR UPDATE`;
    const created = await tx.payment.create({
      data: { tenantId, orderId: order.id, method: last.method, provider, kind: last.kind, amount: last.amount, status: "PENDING", providerRef: ref, raw: json({ retryOf: last.id }) },
      select: { id: true },
    });
    await tx.payment.updateMany({
      where: { id: last.id, tenantId, status: "PENDING" },
      data: { status: "CANCELLED", raw: json({ ...obj(last.raw), supersededBy: created.id }) },
    });
    await syncOrderPayment(tx, tenantId, order.id);
  });
  log.info("payment.retry_started", { tenantId, provider, orderNumber: number, ref, previous: last.providerRef });
  return { kind: "redirect", url: startPath(tenantId, provider, ref) };
}
