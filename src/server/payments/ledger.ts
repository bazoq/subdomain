/**
 * Order payment ledger: Order.amountPaid + Order.paymentStatus are ALWAYS derived from the order's Payment rows with
 * `derivePaymentState` (pure, unit-tested) — never set by hand. Callers that change a Payment row (C2 gateway callbacks,
 * C4 "verify / record payment / refund", the customer's reference submission) or close an order (cancel / return) call
 * `syncOrderPayment` in the same transaction.
 *
 * Rules:
 *  - received   = Σ amount of ADVANCE / FULL / BALANCE rows with status PAID
 *  - refunded   = Σ amount of REFUND rows with status PAID or REFUNDED (money sent back)
 *  - amountPaid = max(0, received − refunded)   (the money the store still holds; Order.advanceDue never changes)
 *  - closed     = the order is CANCELLED or RETURNED (nothing more is asked of the customer)
 *  - status (first match):
 *      total = 0 and nothing refunded               → PAID (nothing to pay)
 *      refunded > 0 and amountPaid = 0              → REFUNDED
 *      closed, refunded > 0 and amountPaid < total  → REFUNDED (partly refunded: amountPaid = what the store kept, e.g.
 *                                                     a cancellation charge; there is no PARTIALLY_REFUNDED value)
 *      amountPaid ≥ total                           → PAID
 *      amountPaid > 0                               → PARTIALLY_PAID (on a closed order: received, refund not sent yet)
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

/** Order statuses after which no more money is due (same set as the ecommerce STOCK_RELEASING_STATUSES). */
export const CLOSED_ORDER_STATUSES = ["CANCELLED", "RETURNED"] as const;

export function isClosedOrderStatus(status: string | null | undefined): boolean {
  return !!status && (CLOSED_ORDER_STATUSES as readonly string[]).includes(status);
}

/**
 * Pure ledger rule (see the file comment). `order.status` is the Order's fulfilment status; leave it out for an order
 * that is still open (placeOrder: a new order is always PENDING).
 */
export function derivePaymentState(
  total: number,
  rows: readonly LedgerRow[],
  order: { status?: string | null } = {},
): { amountPaid: number; paymentStatus: OrderPaymentStatusValue } {
  const amt = (r: LedgerRow) => (Number.isFinite(r.amount) ? Math.max(0, Math.floor(r.amount)) : 0);
  const received = rows.filter((r) => r.kind !== "REFUND" && r.status === "PAID").reduce((n, r) => n + amt(r), 0);
  const refunded = rows.filter((r) => r.kind === "REFUND" && (r.status === "PAID" || r.status === "REFUNDED")).reduce((n, r) => n + amt(r), 0);
  const amountPaid = Math.max(0, received - refunded);
  const closed = isClosedOrderStatus(order.status);
  const prepay = rows.filter((r) => r.kind !== "REFUND" && r.method !== "COD");
  let paymentStatus: OrderPaymentStatusValue;
  if (total <= 0 && refunded === 0) paymentStatus = "PAID";
  else if (refunded > 0 && amountPaid === 0) paymentStatus = "REFUNDED";
  // a closed order never shows "advance received / balance due" once money went back: the store settled it
  else if (closed && refunded > 0 && amountPaid < total) paymentStatus = "REFUNDED";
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
  const order = await tx.order.findFirst({ where: { id: orderId, tenantId }, select: { total: true, status: true } });
  if (!order) return null;
  const rows: LedgerRow[] = await tx.payment.findMany({ where: { orderId, tenantId }, select: { method: true, kind: true, amount: true, status: true } });
  const state = derivePaymentState(order.total, rows, { status: order.status });
  await tx.order.updateMany({ where: { id: orderId, tenantId }, data: state });
  return state;
}
