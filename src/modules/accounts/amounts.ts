import { isClosedOrderStatus } from "@/server/payments/ledger";

/**
 * Amounts on an account order card (pure; ledger rules in src/server/payments/ledger.ts). `paid` is Order.amountPaid,
 * the money the store still holds after refunds. A closed order (CANCELLED / RETURNED) asks for nothing: no "to pay
 * now", no advance row and no balance on delivery — only the total and what was paid.
 */
export type AccountOrderAmounts = {
  closed: boolean;
  /** advance still to pay now (advanceDue − amountPaid), 0 when closed */
  toPayNow: number;
  /** show the advance row ("To pay now" while due, else "Advance") */
  showAdvance: boolean;
  /** left to pay on delivery: total − max(amountPaid, advanceDue); null when closed (row hidden) */
  onDelivery: number | null;
};

export function accountOrderAmounts(o: { status: string; total: number; amountPaid: number; advanceDue: number }): AccountOrderAmounts {
  if (isClosedOrderStatus(o.status)) return { closed: true, toPayNow: 0, showAdvance: false, onDelivery: null };
  return {
    closed: false,
    toPayNow: Math.max(0, o.advanceDue - o.amountPaid),
    showAdvance: o.advanceDue > 0,
    onDelivery: Math.max(0, o.total - Math.max(o.amountPaid, o.advanceDue)),
  };
}
