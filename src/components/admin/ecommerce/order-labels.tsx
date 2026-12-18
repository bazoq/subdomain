/**
 * Admin labels / badges for order payment data (server + client safe, no hooks).
 */
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { paymentMethodLabel } from "@/server/payments/types";
import { paymentStatusText } from "@/modules/ecommerce/admin-helpers";

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  UNPAID: "Unpaid",
  PENDING_VERIFICATION: "To verify",
  PARTIALLY_PAID: "Part paid",
  PAID: "Paid",
  REFUNDED: "Refunded",
  FAILED: "Failed",
};

const PAYMENT_STATUS_TONE: Record<string, BadgeTone> = {
  UNPAID: "default",
  PENDING_VERIFICATION: "warning",
  PARTIALLY_PAID: "info",
  PAID: "success",
  REFUNDED: "purple",
  FAILED: "danger",
};

/** Payment row states (Payment.status). */
export const PAYMENT_STATE_LABEL: Record<string, string> = {
  PENDING: "Awaited",
  PENDING_VERIFICATION: "To verify",
  PAID: "Received",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

const PAYMENT_STATE_TONE: Record<string, BadgeTone> = {
  PENDING: "default",
  PENDING_VERIFICATION: "warning",
  PAID: "success",
  FAILED: "danger",
  CANCELLED: "default",
  REFUNDED: "purple",
};

export const PAYMENT_KIND_LABEL: Record<string, string> = { ADVANCE: "Advance", FULL: "Full payment", BALANCE: "Balance", REFUND: "Refund" };

/** Order.paymentStatus badge; pass amountPaid so a closed order with a partial refund reads "Part refunded". */
export function PaymentStatusBadge({ status, amountPaid = 0 }: { status: string; amountPaid?: number }) {
  return <Badge tone={PAYMENT_STATUS_TONE[status] ?? "default"}>{paymentStatusText(status, amountPaid)}</Badge>;
}

export function PaymentStateBadge({ status }: { status: string }) {
  return <Badge tone={PAYMENT_STATE_TONE[status] ?? "default"}>{PAYMENT_STATE_LABEL[status] ?? status}</Badge>;
}

/** "Cash on delivery", "Bank transfer", "Safepay" … (English admin labels). */
export function methodName(key: string): string {
  return paymentMethodLabel(key, "en");
}
