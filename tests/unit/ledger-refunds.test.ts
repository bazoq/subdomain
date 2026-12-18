import { describe, expect, it, vi } from "vitest";
import type { DbOrTx } from "@/server/db";
import { derivePaymentState, isClosedOrderStatus, syncOrderPayment, type LedgerRow } from "@/server/payments/ledger";

/**
 * Refunds on closed orders (CANCELLED / RETURNED): a partly refunded closed order must not read PARTIALLY_PAID
 * ("advance received, pay the rest"); it is REFUNDED with amountPaid = what the store kept. Open orders keep the old rules.
 */

const row = (r: Partial<LedgerRow>): LedgerRow => ({ method: "BANK_TRANSFER", kind: "ADVANCE", amount: 3_000, status: "PAID", ...r });
const refund = (amount: number, method = "BANK_TRANSFER"): LedgerRow => ({ method, kind: "REFUND", amount, status: "REFUNDED" });

describe("ledger: refunds on closed orders", () => {
  it("full refund on a cancelled order → REFUNDED, nothing kept", () => {
    const rows = [row({ method: "ONLINE:safepay", kind: "FULL", amount: 5_000 }), refund(5_000, "ONLINE:safepay")];
    expect(derivePaymentState(5_000, rows, { status: "CANCELLED" })).toEqual({ amountPaid: 0, paymentStatus: "REFUNDED" });
    // same answer while the order is still open (unchanged rule)
    expect(derivePaymentState(5_000, rows)).toEqual({ amountPaid: 0, paymentStatus: "REFUNDED" });
  });

  it("partial refund on a cancelled order → REFUNDED (not PARTIALLY_PAID), amountPaid = the amount kept", () => {
    // made-to-order: 3,000 advance received, cash-on-delivery placeholder cancelled with the order, 2,500 sent back
    const rows = [row({}), row({ method: "COD", kind: "BALANCE", amount: 7_000, status: "CANCELLED" }), refund(2_500)];
    expect(derivePaymentState(10_000, rows, { status: "CANCELLED" })).toEqual({ amountPaid: 500, paymentStatus: "REFUNDED" });
    // two partial refunds that add up to everything → still REFUNDED with nothing kept
    expect(derivePaymentState(10_000, [...rows, refund(500)], { status: "CANCELLED" })).toEqual({ amountPaid: 0, paymentStatus: "REFUNDED" });
  });

  it("partial refund on an open order → PARTIALLY_PAID (unchanged behaviour)", () => {
    const rows = [row({}), row({ method: "COD", kind: "BALANCE", amount: 7_000, status: "PENDING" }), refund(1_000)];
    for (const status of [undefined, null, "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"]) {
      expect(derivePaymentState(10_000, rows, { status })).toEqual({ amountPaid: 2_000, paymentStatus: "PARTIALLY_PAID" });
    }
    expect(derivePaymentState(10_000, rows)).toEqual({ amountPaid: 2_000, paymentStatus: "PARTIALLY_PAID" });
    // unchanged rule for a delivered (not closed) order with a goodwill partial refund: it reads as part paid
    // (open item in docs/work-log/blades-01-production/gateways.md)
    expect(derivePaymentState(5_000, [row({ kind: "FULL", amount: 5_000 }), refund(1_000)], { status: "DELIVERED" })).toEqual({ amountPaid: 4_000, paymentStatus: "PARTIALLY_PAID" });
  });

  it("returned order: full refund → REFUNDED; refund minus the delivery charge → REFUNDED with the charge kept", () => {
    const paid = row({ method: "COD", kind: "FULL", amount: 2_050 });
    expect(derivePaymentState(2_050, [paid, refund(2_050)], { status: "RETURNED" })).toEqual({ amountPaid: 0, paymentStatus: "REFUNDED" });
    expect(derivePaymentState(2_050, [paid, refund(1_800)], { status: "RETURNED" })).toEqual({ amountPaid: 250, paymentStatus: "REFUNDED" });
    // returned but the refund is not sent yet: the money is still held (the admin is told to send it back)
    expect(derivePaymentState(2_050, [paid], { status: "RETURNED" })).toEqual({ amountPaid: 2_050, paymentStatus: "PAID" });
  });

  it("closed order without any refund keeps the money facts (refund still to be sent)", () => {
    const rows = [row({}), row({ method: "COD", kind: "BALANCE", amount: 7_000, status: "CANCELLED" })];
    expect(derivePaymentState(10_000, rows, { status: "CANCELLED" })).toEqual({ amountPaid: 3_000, paymentStatus: "PARTIALLY_PAID" });
    expect(derivePaymentState(10_000, [row({ status: "CANCELLED" })], { status: "CANCELLED" })).toEqual({ amountPaid: 0, paymentStatus: "UNPAID" });
  });

  it("closed order paid twice, duplicate refunded: the full total is still held → PAID", () => {
    const rows = [row({ method: "ONLINE:safepay", kind: "FULL", amount: 2_050 }), row({ method: "ONLINE:safepay", kind: "FULL", amount: 2_050 }), refund(2_050, "ONLINE:safepay")];
    expect(derivePaymentState(2_050, rows, { status: "CANCELLED" })).toEqual({ amountPaid: 2_050, paymentStatus: "PAID" });
  });

  it("isClosedOrderStatus", () => {
    expect(["CANCELLED", "RETURNED"].map(isClosedOrderStatus)).toEqual([true, true]);
    expect(["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "", null, undefined].map(isClosedOrderStatus).some(Boolean)).toBe(false);
  });
});

describe("syncOrderPayment passes the order status to the ledger", () => {
  function fakeTx(order: { total: number; status: string } | null, rows: LedgerRow[]) {
    const updateMany = vi.fn(async () => ({ count: 1 }));
    const findFirst = vi.fn(async () => order);
    const tx = { order: { findFirst, updateMany }, payment: { findMany: vi.fn(async () => rows) } };
    return { tx: tx as unknown as DbOrTx, findFirst, updateMany };
  }
  const rows = [row({}), refund(2_500)];

  it("cancelled order with a partial refund is stored as REFUNDED", async () => {
    const { tx, findFirst, updateMany } = fakeTx({ total: 10_000, status: "CANCELLED" }, rows);
    await expect(syncOrderPayment(tx, "t1", "o1")).resolves.toEqual({ amountPaid: 500, paymentStatus: "REFUNDED" });
    expect(findFirst).toHaveBeenCalledWith({ where: { id: "o1", tenantId: "t1" }, select: { total: true, status: true } });
    expect(updateMany).toHaveBeenCalledWith({ where: { id: "o1", tenantId: "t1" }, data: { amountPaid: 500, paymentStatus: "REFUNDED" } });
  });

  it("open order with the same rows stays PARTIALLY_PAID", async () => {
    const { tx, updateMany } = fakeTx({ total: 10_000, status: "PROCESSING" }, rows);
    await expect(syncOrderPayment(tx, "t1", "o1")).resolves.toEqual({ amountPaid: 500, paymentStatus: "PARTIALLY_PAID" });
    expect(updateMany).toHaveBeenCalledWith({ where: { id: "o1", tenantId: "t1" }, data: { amountPaid: 500, paymentStatus: "PARTIALLY_PAID" } });
  });

  it("missing order → null, nothing written", async () => {
    const { tx, updateMany } = fakeTx(null, rows);
    await expect(syncOrderPayment(tx, "t1", "o1")).resolves.toBeNull();
    expect(updateMany).not.toHaveBeenCalled();
  });
});
