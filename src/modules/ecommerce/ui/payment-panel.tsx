"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, ExternalLink, Landmark, Loader2 } from "lucide-react";
import { FileField } from "@/components/admin/uploader";
import { localizedValidityProps } from "@/lib/form-validity";
import { ls, t, type Lang } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
import { submitPaymentReference } from "@/server/payments/actions";
import { PAYMENT_PROOF_FOLDER } from "@/server/payments/constants";
import { isManualMethod, isOnlineMethod, type PaymentInstructions } from "@/server/payments/types";
import type { OrderDTO } from "../types";
import { fill } from "../messages";
import { Money } from "./price-tag";
import { pui } from "./payment-strings";
import { OnlinePaymentBox } from "./online-payment";

const OPEN_PAYMENT_PAGE = ls("Open payment page", "ادائیگی کا صفحہ کھولیں");
const OPENS_NEW_TAB = ls("(opens in a new tab)", "(نئے ٹیب میں کھلتا ہے)");

const ERR_TEXT = "text-[color-mix(in_srgb,#dc2626_65%,var(--t-fg))]";
const OK_TEXT = "text-[color-mix(in_srgb,#047857_70%,var(--t-fg))]";

const STATUS_TONE: Record<string, string> = {
  PAID: "bg-[color-mix(in_srgb,#10b981_15%,var(--t-bg))] text-[color-mix(in_srgb,#047857_55%,var(--t-fg))]",
  PARTIALLY_PAID: "bg-[color-mix(in_srgb,#10b981_15%,var(--t-bg))] text-[color-mix(in_srgb,#047857_55%,var(--t-fg))]",
  PENDING_VERIFICATION: "bg-[color-mix(in_srgb,#f59e0b_15%,var(--t-bg))] text-[color-mix(in_srgb,#b45309_55%,var(--t-fg))]",
  FAILED: "bg-[color-mix(in_srgb,#ef4444_12%,var(--t-bg))] text-[color-mix(in_srgb,#dc2626_55%,var(--t-fg))]",
};

/**
 * Customer-facing payment status. Pass the order's amountPaid where known: REFUNDED with money still kept by the store
 * (a closed order that was partly refunded, see server/payments/ledger.ts) reads "Partly refunded".
 */
export function paymentStatusLabel(status: string, lang: Lang, amountPaid?: number): string {
  if (status === "REFUNDED" && (amountPaid ?? 0) > 0) return t(pui.status_PARTLY_REFUNDED, lang);
  const key = `status_${status}` as keyof typeof pui;
  return key in pui ? t(pui[key], lang) : status.replace(/_/g, " ").toLowerCase();
}

export function PaymentStatusChip({ status, lang, amountPaid, className }: { status: string; lang: Lang; amountPaid?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-[calc(var(--t-radius,9999px)*1000)] bg-t-muted px-2.5 py-0.5 text-xs font-semibold", STATUS_TONE[status], className)}>
      {paymentStatusLabel(status, lang, amountPaid)}
    </span>
  );
}

/** Copy-to-clipboard button for one account detail (announces "Copied" politely). */
function CopyButton({ value, label, lang, compact }: { value: string; label: string; lang: Lang; /** numbers / IBANs: copy without the display spaces */ compact?: boolean }) {
  const [done, setDone] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(compact ? value.replace(/\s+/g, "") : value);
      setDone(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setDone(false), 2000);
    } catch {
      setDone(false);
    }
  }
  return (
    <button type="button" onClick={copy} className="t-btn t-btn-outline min-h-9 shrink-0 gap-1 px-3 py-1 text-xs" aria-label={fill(t(pui.copyLabel, lang), { label })}>
      {done ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
      <span aria-hidden="true">{done ? t(pui.copied, lang) : t(pui.copy, lang)}</span>
      <span className="sr-only" role="status" aria-live="polite">
        {done ? t(pui.copied, lang) : ""}
      </span>
    </button>
  );
}

/**
 * Order page payment box: status, amounts and the next step for the order's payment method. For a manual method
 * (bank / wallet transfer) it lists the account details with copy buttons and takes the transaction reference plus an
 * optional screenshot (private visitor upload) → payment "being verified".
 */
export function PaymentPanel({
  order,
  token,
  lang,
  methodLabel,
  instructions,
  className,
}: {
  order: OrderDTO;
  /** order link token (authorises the reference submission); without it the box only shows the status and amounts */
  token?: string;
  lang: Lang;
  /** label of order.paymentMethod in `lang` (computed on the server, knows the online gateway names) */
  methodLabel: string;
  /** account details for the open manual payment; null when none is open or the method was switched off */
  instructions: PaymentInstructions | null;
  className?: string;
}) {
  const router = useRouter();
  const open = [...order.payments].reverse().find((p) => p.method !== "COD" && p.kind !== "REFUND" && (p.status === "PENDING" || p.status === "PENDING_VERIFICATION" || p.status === "FAILED"));
  const manualOpen = open && isManualMethod(open.method) && open.status !== "FAILED" ? open : null;
  const stillToPayNow = Math.max(0, order.advanceDue - order.amountPaid);
  // a cancelled / returned order asks for nothing more: no amounts due, no pay prompts (the store settles what it holds)
  const closed = order.status === "CANCELLED" || order.status === "RETURNED";
  const done = order.paymentStatus === "PAID" && !closed;
  const settled = done || closed;
  const refunded = order.payments.filter((p) => p.kind === "REFUND").reduce((n, p) => n + p.amount, 0);

  const [reference, setReference] = React.useState("");
  const [proof, setProof] = React.useState<{ id: string; fileName: string }>({ id: "", fileName: "" });
  const [busy, setBusy] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [message, setMessage] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [editing, setEditing] = React.useState(false);
  const refInput = React.useRef<HTMLInputElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setErrors({});
    setMessage(null);
    if (reference.trim().length < 4) {
      setErrors({ reference: t(pui.referenceHelp, lang) });
      refInput.current?.focus();
      return;
    }
    const honeypot = (e.currentTarget.elements.namedItem("website") as HTMLInputElement | null)?.value ?? "";
    setBusy(true);
    const res = await submitPaymentReference({ number: order.number, token: token ?? "", reference, proofMediaId: proof.id, website: honeypot }).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      setMessage({ ok: true, text: res.message ?? "" });
      setEditing(false);
      setReference("");
      router.refresh();
      return;
    }
    setErrors(res && !res.ok ? (res.fieldErrors ?? {}) : {});
    setMessage({ ok: false, text: res && !res.ok ? res.message : "Error" });
    if (res && !res.ok && res.fieldErrors?.reference) refInput.current?.focus();
  }

  const showForm = !closed && !!token && !!manualOpen && !!instructions && (manualOpen.status === "PENDING" || editing);
  const label = "mb-1 block text-sm font-medium";

  return (
    <section className={cn("t-card p-5 sm:p-6", className)} aria-labelledby="pay-h">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="pay-h" className="font-heading inline-flex items-center gap-2 text-base font-semibold">
          <Landmark className="size-4" aria-hidden="true" /> {t(pui.payment, lang)}
        </h3>
        <PaymentStatusChip status={order.paymentStatus} amountPaid={order.amountPaid} lang={lang} />
      </div>

      <dl className="mt-3 space-y-1.5 text-sm rtl:leading-loose">
        <div className="flex justify-between gap-3">
          <dt className="text-t-muted-fg">{t(pui.method, lang)}</dt>
          <dd className="text-end font-medium">{methodLabel}</dd>
        </div>
        {order.amountPaid > 0 ? (
          <div className={cn("flex justify-between gap-3", OK_TEXT)}>
            <dt>{t(refunded > 0 ? pui.paidAfterRefund : pui.paid, lang)}</dt>
            <dd>
              <Money value={order.amountPaid} lang={lang} />
            </dd>
          </div>
        ) : null}
        {refunded > 0 ? (
          <div className="flex justify-between gap-3">
            <dt className="text-t-muted-fg">{t(pui.refunded, lang)}</dt>
            <dd>
              <Money value={refunded} lang={lang} />
            </dd>
          </div>
        ) : null}
        {stillToPayNow > 0 && !settled ? (
          <div className="flex justify-between gap-3 font-semibold">
            <dt>{t(pui.advanceDue, lang)}</dt>
            <dd>
              <Money value={stillToPayNow} lang={lang} />
            </dd>
          </div>
        ) : null}
        {order.balanceDue > 0 && !settled ? (
          <div className="flex justify-between gap-3">
            <dt className="text-t-muted-fg">{t(pui.balanceDue, lang)}</dt>
            <dd>
              <Money value={order.balanceDue} lang={lang} />
            </dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-4 space-y-3 text-sm">
        {done ? <p className={OK_TEXT}>{t(pui.nextPaid, lang)}</p> : null}

        {!settled && order.advanceDue === 0 && order.balanceDue > 0 ? <p>{fill(t(pui.nextCod, lang), { amount: formatPKR(order.balanceDue, { lang }) })}</p> : null}

        {/* C2: online gateway result banner + "Pay now" / "Try again" */}
        {isOnlineMethod(order.paymentMethod) ? (
          <React.Suspense fallback={!settled && open ? <p className="text-t-muted-fg">{t(pui.nextOnlinePending, lang)}</p> : null}>
            <OnlinePaymentBox order={order} token={token} lang={lang} />
          </React.Suspense>
        ) : null}

        {!settled && token && manualOpen && !instructions ? <p className={ERR_TEXT}>{t(pui.methodUnavailable, lang)}</p> : null}

        {!settled && manualOpen && manualOpen.status === "PENDING_VERIFICATION" && !(editing && showForm) ? (
          <div className="rounded-[var(--t-radius)] border border-amber-500/40 bg-amber-500/10 px-3 py-2">
            <p>{fill(t(pui.referenceReceived, lang), { ref: manualOpen.reference ?? "" })}</p>
            {token && instructions ? (
              <button type="button" onClick={() => setEditing(true)} className="mt-1 min-h-6 text-xs underline underline-offset-2">
                {t(pui.correctReference, lang)}
              </button>
            ) : null}
          </div>
        ) : null}

        {showForm && instructions ? (
          <>
            <p className="font-medium">{fill(t(instructions.accounts.length > 1 ? pui.sendAmount : pui.sendAmountOne, lang), { amount: formatPKR(manualOpen!.amount, { lang }) })}</p>
            <ul className="space-y-3">
              {instructions.accounts.map((a, i) => (
                <li key={i} className="rounded-[var(--t-radius)] border border-t-border p-3">
                  <p className="font-semibold">{t(a.heading, lang)}</p>
                  <dl className="mt-1 space-y-1.5">
                    {a.lines.map((l) => (
                      <div key={l.label.en} className="flex flex-wrap items-center justify-between gap-2">
                        <dt className="text-xs text-t-muted-fg">{t(l.label, lang)}</dt>
                        <dd className="flex min-w-0 items-center gap-2">
                          <bdi dir={l.ltr ? "ltr" : "auto"} className="font-medium [overflow-wrap:anywhere]">
                            {l.value}
                          </bdi>
                          {l.copy ? <CopyButton value={l.value} label={t(l.label, lang)} lang={lang} compact={l.ltr} /> : null}
                          {l.href ? (
                            // C2 payment link: opens the gateway's page in a new tab; the order page stays open for the reference
                            <a href={l.href} target="_blank" rel="noopener noreferrer" className="t-btn t-btn-primary min-h-9 shrink-0 gap-1 px-3 py-1 text-xs">
                              <ExternalLink className="size-3.5" aria-hidden="true" />
                              {t(OPEN_PAYMENT_PAGE, lang)}
                              <span className="sr-only">{t(OPENS_NEW_TAB, lang)}</span>
                            </a>
                          ) : null}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
            {instructions.note ? (
              <p dir="auto" className="whitespace-pre-line text-t-muted-fg">
                {t(instructions.note, lang)}
              </p>
            ) : null}
            <p className="text-t-muted-fg">{t(pui.afterSending, lang)}</p>

            <form onSubmit={onSubmit} noValidate className="space-y-3" {...localizedValidityProps(lang)}>
              <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
              <div>
                <label htmlFor="pay-ref" className={label}>
                  {t(pui.reference, lang)} *
                </label>
                <input
                  ref={refInput}
                  id="pay-ref"
                  dir="ltr"
                  required
                  minLength={4}
                  maxLength={40}
                  autoComplete="off"
                  value={reference}
                  onChange={(e) => {
                    setReference(e.target.value);
                    if (errors.reference) setErrors((x) => ({ ...x, reference: "" }));
                  }}
                  className="t-input"
                  aria-invalid={errors.reference ? true : undefined}
                  aria-describedby={errors.reference ? "pay-ref-err" : "pay-ref-help"}
                />
                {errors.reference ? (
                  <p id="pay-ref-err" className={cn("mt-1 text-xs", ERR_TEXT)}>
                    {errors.reference}
                  </p>
                ) : (
                  <p id="pay-ref-help" className="mt-1 text-xs text-t-muted-fg">
                    {t(pui.referenceHelp, lang)}
                  </p>
                )}
              </div>
              <div>
                <span className={label}>{t(pui.screenshot, lang)}</span>
                <FileField
                  value={proof.id}
                  onChange={(id, fileName) => setProof({ id, fileName })}
                  folder={PAYMENT_PROOF_FOLDER}
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  label={t(pui.uploadScreenshot, lang)}
                  lang={lang}
                  invalid={Boolean(errors.proofMediaId)}
                  describedBy={errors.proofMediaId ? "pay-proof-err" : undefined}
                />
                {errors.proofMediaId ? (
                  <p id="pay-proof-err" className={cn("mt-1 text-xs", ERR_TEXT)}>
                    {errors.proofMediaId}
                  </p>
                ) : null}
              </div>
              <button type="submit" disabled={busy} className="t-btn t-btn-primary w-full disabled:opacity-60 sm:w-auto">
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
                {busy ? t(pui.sending, lang) : t(pui.submitReference, lang)}
              </button>
            </form>
          </>
        ) : null}

        {!settled && order.advanceDue > 0 && order.balanceDue > 0 ? <p className="text-t-muted-fg">{fill(t(pui.nextBalance, lang), { amount: formatPKR(order.balanceDue, { lang }) })}</p> : null}

        {message ? (
          <p role={message.ok ? "status" : "alert"} className={cn("rounded-[var(--t-radius)] px-3 py-2 font-medium", message.ok ? cn("bg-emerald-500/10", OK_TEXT) : cn("bg-red-500/10", ERR_TEXT))}>
            {message.text}
          </p>
        ) : null}
      </div>
    </section>
  );
}
