/**
 * Order payment ledger: Order.amountPaid + Order.paymentStatus are ALWAYS derived from the order's Payment rows with
 * `derivePaymentState` (pure, unit-tested) — never set by hand. Callers that change a Payment row (C2 gateway callbacks,
 * C4 "verify / record payment / refund", the customer's reference submission) call `syncOrderPayment` in the same
 * transaction.
 *
 * Rules:
 *  - received   = Σ amount of ADVANCE / FULL / BALANCE rows with status PAID
 *  - refunded   = Σ amount of REFUND rows with status PAID or REFUNDED (money sent back)
 *  - amountPaid = max(0, received − refunded)
 *  - status (first match):
 *      total = 0 and nothing refunded               → PAID (nothing to pay)
 *      refunded > 0 and amountPaid = 0              → REFUNDED
 *      amountPaid ≥ total                           → PAID
 *      amountPaid > 0                               → PARTIALLY_PAID
 *      a row is PENDING_VERIFICATION                → PENDING_VERIFICATION (customer sent a reference / proof)
 *      a prepay row FAILED and no prepay row open   → FAILED (gateway declined: retry link)
 *      otherwise                                    → UNPAID
 */
import type { DbOrTx } from "@/server/db";
import type { OrderPaymentStatusValue, PaymentKindValue, PaymentStateValue } from "./types";

export interface LedgerRow {
  method: string;
  kind: PaymentKindValue;
  amount: number;
  status: PaymentStateValue;
}

export function derivePaymentState(total: number, rows: readonly LedgerRow[]): { amountPaid: number; paymentStatus: OrderPaymentStatusValue } {
  const amt = (r: LedgerRow) => (Number.isFinite(r.amount) ? Math.max(0, Math.floor(r.amount)) : 0);
  const received = rows.filter((r) => r.kind !== "REFUND" && r.status === "PAID").reduce((n, r) => n + amt(r), 0);
  const refunded = rows.filter((r) => r.kind === "REFUND" && (r.status === "PAID" || r.status === "REFUNDED")).reduce((n, r) => n + amt(r), 0);
  const amountPaid = Math.max(0, received - refunded);
  const prepay = rows.filter((r) => r.kind !== "REFUND" && r.method !== "COD");
  let paymentStatus: OrderPaymentStatusValue;
  if (total <= 0 && refunded === 0) paymentStatus = "PAID";
  else if (refunded > 0 && amountPaid === 0) paymentStatus = "REFUNDED";
  else if (amountPaid >= total) paymentStatus = "PAID";
  else if (amountPaid > 0) paymentStatus = "PARTIALLY_PAID";
  else if (rows.some((r) => r.status === "PENDING_VERIFICATION")) paymentStatus = "PENDING_VERIFICATION";
  else if (prepay.some((r) => r.status === "FAILED") && !prepay.some((r) => r.status === "PENDING" || r.status === "PENDING_VERIFICATION" || r.status === "PAID")) paymentStatus = "FAILED";
  else paymentStatus = "UNPAID";
  return { amountPaid, paymentStatus };
}

/** The up-front part is covered: the order may move to processing / dispatch. */
export function advanceSatisfied(order: { advanceDue: number; amountPaid: number }): boolean {
  return order.amountPaid >= order.advanceDue;
}

/** Recompute and store Order.amountPaid / paymentStatus from its Payment rows. Call inside the transaction that changed them. */
export async function syncOrderPayment(tx: DbOrTx, tenantId: string, orderId: string): Promise<{ amountPaid: number; paymentStatus: OrderPaymentStatusValue } | null> {
  const order = await tx.order.findFirst({ where: { id: orderId, tenantId }, select: { total: true } });
  if (!order) return null;
  const rows: LedgerRow[] = await tx.payment.findMany({ where: { orderId, tenantId }, select: { method: true, kind: true, amount: true, status: true } });
  const state = derivePaymentState(order.total, rows);
  await tx.order.updateMany({ where: { id: orderId, tenantId }, data: state });
  return state;
}
