"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CreditCard, Loader2 } from "lucide-react";
import { ls, t, type Lang } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
import { retryOnlinePayment } from "@/server/payments/providers/actions";
import { isOnlineMethod } from "@/server/payments/types";
import type { OrderDTO } from "../types";

/**
 * Online gateway payment UI (C2): the result banner after the gateway sends the customer back (?pay=…) and the
 * "Pay now" / "Try again" button. `RetryPaymentButton` is exported for the customer account order pages (C3).
 */

const S = {
  paid: ls("Payment received. Thank you!", "ادائیگی موصول ہو گئی۔ شکریہ!"),
  failed: ls("The payment did not go through and no money was taken. You can try again.", "ادائیگی مکمل نہیں ہوئی اور کوئی رقم نہیں کٹی۔ آپ دوبارہ کوشش کر سکتے ہیں۔"),
  cancelled: ls("You cancelled the payment. You can pay whenever you are ready.", "آپ نے ادائیگی منسوخ کر دی۔ جب چاہیں ادائیگی کر سکتے ہیں۔"),
  pending: ls("We are waiting for the payment provider to confirm your payment. This can take a few minutes — please refresh this page later.", "ہم ادائیگی فراہم کنندہ کی تصدیق کا انتظار کر رہے ہیں۔ اس میں چند منٹ لگ سکتے ہیں — براہ کرم کچھ دیر بعد صفحہ ریفریش کریں۔"),
  error: ls("We could not confirm the payment yet. If money was taken, it will be matched to your order. You can also try again or contact us.", "ہم ابھی ادائیگی کی تصدیق نہیں کر سکے۔ اگر رقم کٹ گئی ہے تو وہ آپ کے آرڈر سے مل جائے گی۔ آپ دوبارہ کوشش یا ہم سے رابطہ کر سکتے ہیں۔"),
  due: ls("Pay {amount} online to confirm your order.", "اپنا آرڈر کنفرم کرنے کے لیے {amount} آن لائن ادا کریں۔"),
  payNow: ls("Pay now", "ابھی ادائیگی کریں"),
  tryAgain: ls("Try again", "دوبارہ کوشش کریں"),
  opening: ls("Opening payment page…", "ادائیگی کا صفحہ کھل رہا ہے…"),
  offline: ls("Could not reach the store. Check your connection and try again.", "اسٹور سے رابطہ نہیں ہو سکا۔ کنکشن چیک کر کے دوبارہ کوشش کریں۔"),
};

const OK_BOX = "bg-[color-mix(in_srgb,#10b981_12%,var(--t-bg))] text-[color-mix(in_srgb,#047857_70%,var(--t-fg))]";
const WARN_BOX = "border border-amber-500/40 bg-amber-500/10";
const ERR_BOX = "bg-red-500/10 text-[color-mix(in_srgb,#dc2626_65%,var(--t-fg))]";

export type PayResult = "paid" | "failed" | "cancelled" | "pending" | "error";
const RESULTS: readonly PayResult[] = ["paid", "failed", "cancelled", "pending", "error"];

/** "Pay now" / "Try again": starts a new gateway attempt for the order (order link token required) and follows it. */
export function RetryPaymentButton({
  number,
  token,
  lang,
  retry,
  className,
}: {
  number: number;
  /** order link token (the `t` of /order/<n>?t=…) */
  token: string;
  lang: Lang;
  /** label "Try again" instead of "Pay now" */
  retry?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<string | null>(null);
  async function go() {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    const res = await retryOnlinePayment({ number, token }).catch(() => null);
    if (res?.ok && res.data?.redirectUrl) {
      window.location.assign(res.data.redirectUrl);
      return; // keep the spinner while the browser leaves
    }
    setBusy(false);
    if (res?.ok) {
      setMsg(res.message ?? null);
      router.refresh();
      return;
    }
    setMsg(res && !res.ok ? res.message : t(S.offline, lang));
  }
  return (
    <div className={className}>
      <button type="button" onClick={go} disabled={busy} aria-busy={busy || undefined} className="t-btn t-btn-primary w-full gap-2 disabled:opacity-60 sm:w-auto">
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <CreditCard className="size-4" aria-hidden="true" />}
        {busy ? t(S.opening, lang) : t(retry ? S.tryAgain : S.payNow, lang)}
      </button>
      {msg ? (
        <p role="alert" className={cn("mt-2 rounded-[var(--t-radius)] px-3 py-2 text-sm font-medium", ERR_BOX)}>
          {msg}
        </p>
      ) : null}
    </div>
  );
}

/** Order page block for an order paid through an online gateway (inside PaymentPanel). */
export function OnlinePaymentBox({ order, token, lang }: { order: OrderDTO; token?: string; lang: Lang }) {
  const sp = useSearchParams();
  const raw = sp?.get("pay") ?? "";
  const result = (RESULTS as readonly string[]).includes(raw) ? (raw as PayResult) : null;
  if (!isOnlineMethod(order.paymentMethod)) return null;
  // nothing more is asked once the order is paid or closed (cancelled / returned; the server refuses a new attempt too)
  const done = order.paymentStatus === "PAID" || order.status === "CANCELLED" || order.status === "RETURNED";
  const due = Math.max(0, order.advanceDue - order.amountPaid);
  const attempts = order.payments.filter((p) => p.method === order.paymentMethod && p.kind !== "REFUND" && p.kind !== "BALANCE");
  const last = attempts[attempts.length - 1];
  const failedBefore = !!last && (last.status === "FAILED" || last.status === "CANCELLED");
  // the banner follows the stored state: a stale ?pay=failed after a later success must not show an error
  const shown: PayResult | null = due === 0 && order.amountPaid > 0 ? (result ? "paid" : null) : result === "paid" ? "pending" : result;

  return (
    <div className="space-y-3">
      {shown ? (
        <p role={shown === "paid" ? "status" : "alert"} className={cn("rounded-[var(--t-radius)] px-3 py-2 font-medium", shown === "paid" ? OK_BOX : shown === "pending" ? WARN_BOX : ERR_BOX)}>
          {t(S[shown], lang)}
        </p>
      ) : null}
      {!done && due > 0 ? (
        <>
          <p className="font-medium">{t(S.due, lang).replace("{amount}", formatPKR(due, { lang }))}</p>
          {token ? <RetryPaymentButton number={order.number} token={token} lang={lang} retry={failedBefore || shown === "failed" || shown === "cancelled" || shown === "error"} /> : null}
        </>
      ) : null}
    </div>
  );
}
