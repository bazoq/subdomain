"use client";

/**
 * Order status change: only the transitions allowed from the current status, an optional note (customer-visible on
 * the tracking page), a confirmation for cancel / return and for processing before the advance arrived, "cash
 * collected" when marking delivered, an e-mail to the customer (when they gave one) and a WhatsApp shortcut.
 */
import * as React from "react";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Select, Textarea } from "@/components/ui/input";
import { useConfirm } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { changeOrderStatus } from "@/modules/ecommerce/admin-actions";
import { prettyStatus, statusChangeCheck } from "@/modules/ecommerce/admin-helpers";
import { ORDER_TRANSITIONS, type OrderStatusValue } from "@/modules/ecommerce/types";
import { formatPKR } from "@/lib/utils";

export function OrderStatusForm({
  orderId,
  current,
  label,
  total,
  amountPaid,
  advanceDue,
  madeToOrder,
  customerEmail,
  whatsappUrl,
}: {
  orderId: string;
  current: OrderStatusValue;
  label: string;
  total: number;
  amountPaid: number;
  advanceDue: number;
  madeToOrder: boolean;
  customerEmail: string | null;
  /** WhatsApp message for the current status (server-built) */
  whatsappUrl: string | null;
}) {
  const allowed = ORDER_TRANSITIONS[current] ?? [];
  const suggested = allowed.find((s) => s !== "CANCELLED" && s !== "RETURNED") ?? current;
  const [status, setStatus] = React.useState<OrderStatusValue>(suggested);
  const [note, setNote] = React.useState("");
  const [collect, setCollect] = React.useState(true);
  const [notify, setNotify] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [lastWa, setLastWa] = React.useState<string | null>(null);
  const toast = useToast();
  const router = useRouter();
  const { confirm, confirmDialog } = useConfirm();
  const terminal = allowed.length === 0;
  const check = statusChangeCheck({ status: current, label, total, amountPaid, advanceDue, madeToOrder }, status);

  async function submit() {
    if (check.confirm && !(await confirm(check.confirm))) return;
    setBusy(true);
    // the advance confirmation above is the override: the server refuses PROCESSING / SHIPPED without it
    const res = await changeOrderStatus(orderId, status, note, { collectCash: check.collectOnDelivery > 0 && collect, notify: !!customerEmail && notify, allowWithoutAdvance: check.advanceOverride });
    setBusy(false);
    if (res.ok) {
      toast.push("success", res.message ?? "Updated");
      setNote("");
      setLastWa(res.data?.whatsappUrl ?? null);
      router.refresh();
    } else toast.push("error", res.message);
  }

  const wa = lastWa ?? whatsappUrl;

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      {terminal ? <p className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-700">This order is {prettyStatus(current).toLowerCase()} and cannot be re-opened. You can still add a note to the timeline.</p> : null}
      <Field label="New status" help={terminal ? undefined : `From ${prettyStatus(current).toLowerCase()}: ${allowed.map((s) => prettyStatus(s).toLowerCase()).join(", ")}`}>
        <Select value={status} onChange={(e) => setStatus(e.target.value as OrderStatusValue)}>
          <option value={current}>{prettyStatus(current)} (current: add a note only)</option>
          {allowed.map((s) => (
            <option key={s} value={s}>
              {prettyStatus(s)}
            </option>
          ))}
        </Select>
      </Field>
      {check.collectOnDelivery > 0 ? (
        <div className="rounded-md bg-emerald-50 px-3 py-2">
          <Checkbox checked={collect} onChange={(e) => setCollect(e.target.checked)} label={`Cash of ${formatPKR(check.collectOnDelivery)} was collected on delivery (record it)`} />
        </div>
      ) : null}
      <Field label="Note (optional)" help="Shown to the customer on their order page, e.g. courier name and tracking number.">
        <Textarea className="min-h-[70px]" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
      </Field>
      {customerEmail ? <Checkbox checked={notify} onChange={(e) => setNotify(e.target.checked)} label={`E-mail the customer (${customerEmail})`} /> : <p className="text-xs text-slate-600">No customer e-mail: use WhatsApp to tell them.</p>}
      <Button type="submit" loading={busy} className="w-full" disabled={status === current && !note.trim()} variant={status === "CANCELLED" || status === "RETURNED" ? "danger" : "default"}>
        {status === current ? "Add note" : `Mark as ${prettyStatus(status).toLowerCase()}`}
      </Button>
      {wa ? (
        <a href={wa} target="_blank" rel="noreferrer" className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-green-700 px-3 text-sm font-medium text-white hover:bg-green-800">
          <MessageCircle className="size-4" aria-hidden="true" /> Send status on WhatsApp<span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : null}
      {confirmDialog}
    </form>
  );
}
