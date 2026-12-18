"use client";

/**
 * Order payments panel: every Payment row (method, kind, amount, state, reference, proof screenshot through the
 * private signed download, who verified it) and the money actions: Verify / Reject an awaited payment, Record a
 * payment (cash on delivery, bank transfer, wallet …) and Refund. Amounts and the order's payment status are always
 * recomputed on the server from the rows (syncOrderPayment).
 */
import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, FileImage, Globe, Plus, RotateCcw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { recordPayment, refundPayment, rejectPayment, verifyPayment } from "@/modules/ecommerce/admin-actions";
import { RECORDABLE_METHODS } from "@/modules/ecommerce/admin-schemas";
import { orderMoney, refundedTotal } from "@/modules/ecommerce/admin-helpers";
import { PAYMENT_KIND_LABEL, PaymentStateBadge, methodName } from "./order-labels";
import { cn, formatDate, formatPKR } from "@/lib/utils";

export interface PaymentRowView {
  id: string;
  method: string;
  kind: string;
  amount: number;
  status: string;
  reference: string | null;
  proofMediaId: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
  createdAt: string;
  note: string | null;
  rejections: number;
  /** online gateway payments (method ONLINE:<provider>) */
  gateway?: {
    provider: string;
    name: string;
    /** our reference sent to the gateway (Payment.providerRef) */
    providerRef: string | null;
    /** the gateway's own transaction id, once reported */
    txnId: string | null;
    /** where the merchant refunds / looks the payment up */
    portalUrl: string | null;
    /** gateway events: time, channel and result only (never payload values) */
    events: { at: string; source: string; result: string }[];
  } | null;
}

type DialogKind = { type: "record" } | { type: "refund" } | { type: "reject"; payment: PaymentRowView } | null;

const methodOption = (m: string) => (m === "COD" ? "Cash (on delivery / in person)" : m.startsWith("ONLINE:") ? `${methodName(m)} (refunded in the gateway portal)` : methodName(m));
const SOURCE_LABEL: Record<string, string> = { return: "customer returned", callback: "gateway callback", inquiry: "status check" };

export function OrderPayments({
  orderId,
  orderStatus,
  total,
  amountPaid,
  advanceDue,
  payments,
  canRefund,
}: {
  orderId: string;
  orderStatus: string;
  total: number;
  amountPaid: number;
  advanceDue: number;
  payments: PaymentRowView[];
  /** OWNER / ADMIN */
  canRefund: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [dialog, setDialog] = React.useState<DialogKind>(null);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [form, setForm] = React.useState({ method: "COD", amount: "", reference: "", note: "", reason: "" });
  const [confirmOrder, setConfirmOrder] = React.useState(true);
  // closed (cancelled / returned) orders owe nothing; amountPaid is already net of refunds (C2 ledger)
  const money = orderMoney({ total, amountPaid, advanceDue, status: orderStatus });
  const { balance, advanceOutstanding } = money;
  const refunded = refundedTotal(payments);
  const closed = money.closed;

  // gateways that took money for this order: a refund made in their portal is recorded against them
  const onlinePaid = [...new Set(payments.filter((p) => p.method.startsWith("ONLINE:") && p.status === "PAID" && p.kind !== "REFUND").map((p) => p.method))];

  function open(next: DialogKind) {
    setErrors({});
    if (next?.type === "record") setForm({ method: closed ? "BANK_TRANSFER" : "COD", amount: String(advanceOutstanding || balance || ""), reference: "", note: "", reason: "" });
    if (next?.type === "refund") setForm({ method: onlinePaid[0] ?? "BANK_TRANSFER", amount: String(amountPaid || ""), reference: "", note: "", reason: "" });
    if (next?.type === "reject") setForm((f) => ({ ...f, reason: "" }));
    setDialog(next);
  }

  async function done(res: { ok: boolean; message?: string; fieldErrors?: Record<string, string> }) {
    if (res.ok) {
      toast.push("success", res.message ?? "Saved");
      setDialog(null);
      router.refresh();
    } else {
      setErrors(res.fieldErrors ?? {});
      toast.push("error", res.message ?? "Something went wrong.");
    }
  }

  async function verify(p: PaymentRowView) {
    setBusy(`v:${p.id}`);
    const res = await verifyPayment(p.id, { confirmOrder: orderStatus === "PENDING" && confirmOrder });
    setBusy(null);
    await done(res);
  }

  async function submitDialog() {
    if (!dialog) return;
    setBusy("dialog");
    const res =
      dialog.type === "record"
        ? await recordPayment(orderId, { method: form.method, amount: form.amount, reference: form.reference, note: form.note })
        : dialog.type === "refund"
          ? await refundPayment(orderId, { method: form.method, amount: form.amount, reference: form.reference, note: form.note })
          : await rejectPayment(dialog.payment.id, { reason: form.reason });
    setBusy(null);
    await done(res);
  }

  const awaiting = payments.filter((p) => p.kind !== "REFUND" && (p.status === "PENDING" || p.status === "PENDING_VERIFICATION"));
  const hasPendingVerification = awaiting.some((p) => p.status === "PENDING_VERIFICATION");

  return (
    <div className="space-y-4">
      <dl className={cn("grid grid-cols-2 gap-2 text-sm", refunded ? "sm:grid-cols-5" : "sm:grid-cols-4")}>
        <div className="rounded-lg bg-slate-50 p-2.5">
          <dt className="text-xs text-slate-600">Total</dt>
          <dd className="font-semibold tabular-nums">{formatPKR(total)}</dd>
        </div>
        <div className="rounded-lg bg-emerald-50 p-2.5">
          <dt className="text-xs text-emerald-800">{refunded ? "Kept (after refunds)" : "Received"}</dt>
          <dd className="font-semibold tabular-nums text-emerald-800">{formatPKR(amountPaid)}</dd>
        </div>
        {refunded ? (
          <div className="rounded-lg bg-violet-50 p-2.5">
            <dt className="text-xs text-violet-900">Refunded</dt>
            <dd className="font-semibold tabular-nums text-violet-900">{formatPKR(refunded)}</dd>
          </div>
        ) : null}
        <div className="rounded-lg bg-amber-50 p-2.5">
          <dt className="text-xs text-amber-900">Advance outstanding</dt>
          <dd className="font-semibold tabular-nums text-amber-900">{closed ? "—" : advanceDue ? formatPKR(advanceOutstanding) : "No advance"}</dd>
        </div>
        <div className="rounded-lg bg-slate-50 p-2.5">
          <dt className="text-xs text-slate-600">Balance due</dt>
          <dd className="font-semibold tabular-nums">{closed ? "—" : formatPKR(balance)}</dd>
        </div>
      </dl>

      {closed && refunded > 0 ? (
        <p className="rounded-md bg-violet-50 px-3 py-2 text-sm text-violet-900">
          {formatPKR(refunded)} refunded · {formatPKR(amountPaid)} kept.{amountPaid > 0 ? " Refund the rest too if nothing should be kept." : ""}
        </p>
      ) : closed && amountPaid > 0 ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          This order is {orderStatus.toLowerCase()} but {formatPKR(amountPaid)} was received. Send the money back, then record the refund.
        </p>
      ) : null}
      {hasPendingVerification && orderStatus === "PENDING" ? <Checkbox checked={confirmOrder} onChange={(e) => setConfirmOrder(e.target.checked)} label="Also confirm the order when I verify a payment" /> : null}

      {payments.length === 0 ? <p className="text-sm text-slate-600">No payments yet.</p> : null}
      <ul className="space-y-2">
        {payments.map((p) => {
          const online = p.method.startsWith("ONLINE:");
          const isOpen = !online && p.kind !== "REFUND" && (p.status === "PENDING" || p.status === "PENDING_VERIFICATION");
          return (
            <li key={p.id} className="rounded-lg border border-slate-200 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">
                    {p.kind === "REFUND" ? "−" : ""}
                    {formatPKR(p.amount)} <span className="font-normal text-slate-600">· {PAYMENT_KIND_LABEL[p.kind] ?? p.kind} · {methodName(p.method)}</span>
                  </p>
                  <p className="text-xs text-slate-600">
                    Created {formatDate(p.createdAt, true)}
                    {p.verifiedBy ? ` · ${p.kind === "REFUND" ? "recorded" : "received"} by ${p.verifiedBy}${p.verifiedAt ? `, ${formatDate(p.verifiedAt, true)}` : ""}` : ""}
                  </p>
                </div>
                <PaymentStateBadge status={p.status} />
              </div>
              {p.reference || p.proofMediaId || p.note || p.rejections ? (
                <div className="mt-2 space-y-1 text-sm">
                  {p.reference ? (
                    <p>
                      Reference: <span className="font-mono font-medium" dir="ltr">{p.reference}</span>
                    </p>
                  ) : null}
                  {p.proofMediaId ? (
                    <a href={`/api/media/${p.proofMediaId}?name=payment-proof`} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-slate-300 px-2.5 text-xs font-medium text-slate-800 hover:bg-slate-50">
                      <FileImage className="size-3.5" aria-hidden="true" /> View payment screenshot<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ) : null}
                  {p.note ? <p className="text-xs text-slate-600">Note: {p.note}</p> : null}
                  {p.rejections ? <p className="text-xs text-amber-800">Rejected {p.rejections} time{p.rejections === 1 ? "" : "s"} before.</p> : null}
                </div>
              ) : null}
              {p.gateway ? (
                <div className="mt-2 space-y-1 rounded-md bg-slate-50 p-2 text-xs text-slate-700">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Globe className="size-3.5" aria-hidden="true" />
                    <span>
                      Gateway <strong>{p.gateway.name}</strong>
                    </span>
                    {p.gateway.providerRef ? (
                      <span>
                        · reference <span className="font-mono" dir="ltr">{p.gateway.providerRef}</span>
                      </span>
                    ) : null}
                    {p.gateway.txnId ? (
                      <span>
                        · gateway transaction <span className="font-mono" dir="ltr">{p.gateway.txnId}</span>
                      </span>
                    ) : null}
                  </p>
                  {p.gateway.events.length ? (
                    <ol className="space-y-0.5 ps-5">
                      {p.gateway.events.map((e, i) => (
                        <li key={i} className="list-decimal">
                          {formatDate(e.at, true)} · {SOURCE_LABEL[e.source] ?? e.source} · <span className="font-medium">{e.result.toLowerCase()}</span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p>No answer from the gateway yet{p.status === "PENDING" ? " (the customer may not have finished paying)" : ""}.</p>
                  )}
                  {p.kind !== "REFUND" && p.status === "PAID" ? (
                    <p>
                      Refunds of online payments are made in the {p.gateway.name} merchant portal
                      {p.gateway.portalUrl ? (
                        <>
                          {" ("}
                          <a href={p.gateway.portalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 underline">
                            open portal <ExternalLink className="size-3" aria-hidden="true" />
                            <span className="sr-only"> (opens in a new tab)</span>
                          </a>
                          {")"}
                        </>
                      ) : null}
                      ; after refunding there, record it here with Refund so the order totals stay right.
                    </p>
                  ) : null}
                  {online && (p.status === "PENDING" || p.status === "PENDING_VERIFICATION") ? <p>Confirmed automatically when the gateway reports the payment.</p> : null}
                </div>
              ) : null}
              {isOpen ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="success" loading={busy === `v:${p.id}`} disabled={busy !== null} onClick={() => void verify(p)}>
                    <CheckCircle2 /> {p.status === "PENDING_VERIFICATION" ? "Verify: money received" : "Mark as received"}
                  </Button>
                  {p.status === "PENDING_VERIFICATION" && p.method !== "COD" ? (
                    <Button type="button" size="sm" variant="outline" className="text-red-700" disabled={busy !== null} onClick={() => open({ type: "reject", payment: p })}>
                      <XCircle /> Reject
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => open({ type: "record" })} disabled={balance <= 0}>
          <Plus /> Record payment
        </Button>
        {canRefund ? (
          <Button type="button" size="sm" variant="outline" onClick={() => open({ type: "refund" })} disabled={amountPaid <= 0}>
            <RotateCcw /> Refund
          </Button>
        ) : null}
      </div>

      <Dialog
        open={dialog !== null}
        onClose={() => setDialog(null)}
        title={dialog?.type === "record" ? "Record a payment" : dialog?.type === "refund" ? "Record a refund" : "Reject this payment"}
        description={
          dialog?.type === "record"
            ? `Money you received outside the website. Still due: ${formatPKR(balance)}.`
            : dialog?.type === "refund"
              ? `Money you sent back to the customer. Received so far: ${formatPKR(amountPaid)}.`
              : "Use this when the money did not arrive. The customer can send the correct transaction ID again from their order page."
        }
        className="max-w-md"
        footer={
          <>
            <Button type="button" variant="ghost" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button type="button" variant={dialog?.type === "record" ? "default" : "danger"} loading={busy === "dialog"} onClick={() => void submitDialog()}>
              {dialog?.type === "record" ? "Record payment" : dialog?.type === "refund" ? "Record refund" : "Reject payment"}
            </Button>
          </>
        }
      >
        {dialog?.type === "reject" ? (
          <Field label="Reason (shown to the customer)" error={errors.reason} help="e.g. No transfer with this ID reached our account. Please check and send it again.">
            <Textarea className="min-h-[80px]" maxLength={200} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </Field>
        ) : dialog ? (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void submitDialog();
            }}
          >
            <Field label={dialog.type === "record" ? "Received by" : "Sent back by"} error={errors.method} required>
              <Select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
                {(dialog.type === "refund" ? [...onlinePaid, ...RECORDABLE_METHODS] : RECORDABLE_METHODS).map((m) => (
                  <option key={m} value={m}>
                    {methodOption(m)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Amount (Rs)" error={errors.amount} required help={dialog.type === "record" ? (advanceOutstanding ? `Advance outstanding ${formatPKR(advanceOutstanding)} · balance ${formatPKR(balance)}` : `Balance ${formatPKR(balance)}`) : `At most ${formatPKR(amountPaid)}`}>
              <Input type="number" min={1} inputMode="numeric" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </Field>
            <Field label="Transaction ID / reference (optional)" error={errors.reference}>
              <Input dir="ltr" maxLength={60} value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
            </Field>
            <Field label="Internal note (optional)" error={errors.note}>
              <Input maxLength={300} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </Field>
          </form>
        ) : null}
      </Dialog>
    </div>
  );
}
