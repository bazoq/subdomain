"use client";

import * as React from "react";
import { Banknote, CalendarClock, CreditCard, Truck } from "lucide-react";
import { t, type Lang } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
import type { ProductPaymentRules } from "../quote";
import { addDays, methodList, paymentPreview, shortDate, type PaymentPreviewConfig } from "./payment-preview";
import { fmt, sui } from "./strings";

const noop = () => () => {};
/** Today's date key on the client, null during SSR / ISR (the page may be cached for days; the date must be the visitor's). */
function useToday(): string | null {
  return React.useSyncExternalStore(
    noop,
    () => new Date().toDateString(),
    () => null,
  );
}

const money = (n: number, lang: Lang) => formatPKR(n, { lang });

/**
 * "Payment & delivery" box of the product page: pay now / on delivery for the selected variant and quantity (quote
 * engine), cash on delivery yes / no and why, the made-to-order lead time with the expected dispatch date, and the
 * delivery estimate over the store's zones.
 */
export function PaymentDelivery({ rules, unitPrice, qty, config, lang, className }: { rules: ProductPaymentRules; unitPrice: number; qty: number; config: PaymentPreviewConfig; lang: Lang; className?: string }) {
  const today = useToday();
  const p = paymentPreview(rules, unitPrice, qty, config);
  const methods = methodList(config.methodLabels, lang);
  const codLine =
    p.kind === "cod"
      ? t(sui.codYes, lang)
      : p.codReason === "product"
        ? t(sui.codNoProduct, lang)
        : p.codReason === "advance"
          ? t(sui.codNoAdvance, lang)
          : p.codReason === "max_total" && config.codMaxTotal
            ? fmt(t(sui.codNoMax, lang), { amount: money(config.codMaxTotal, lang) })
            : t(sui.codNoStore, lang);
  const pay =
    p.kind === "split"
      ? fmt(t(sui.payAdvanceSplit, lang), { now: money(p.now, lang), later: money(p.later, lang) })
      : p.kind === "full"
        ? fmt(t(sui.payFullAdvance, lang), { now: money(p.now, lang) })
        : p.kind === "cod"
          ? fmt(t(sui.payOnDeliveryAll, lang), { amount: money(p.total, lang) })
          : null;
  const dispatch = p.leadDays
    ? [fmt(t(sui.leadTime, lang), { n: p.leadDays }), today ? fmt(t(sui.dispatchBy, lang), { date: shortDate(addDays(new Date(today), p.leadDays), lang) }) : ""].filter(Boolean).join(" · ")
    : t(sui.readyDispatch, lang);
  const delivery = p.delivery ? fmt(t(p.leadDays ? sui.deliveryRangeLead : sui.deliveryRange, lang), { a: p.delivery.min, b: p.delivery.max }) : null;

  return (
    <section aria-labelledby="pd-title" className={cn("t-card space-y-3 p-4 text-sm sm:p-5", className)}>
      <h2 id="pd-title" className="font-heading text-base font-semibold">
        {t(sui.paymentDelivery, lang)}
      </h2>
      <ul className="space-y-2.5">
        {pay ? (
          <li className="flex gap-2.5">
            <CreditCard className="mt-0.5 size-4 shrink-0 text-t-primary" aria-hidden="true" />
            <span>
              <span className="font-semibold">{pay}</span>
              {p.kind !== "cod" && methods ? <span className="block text-t-muted-fg">{methods}</span> : null}
            </span>
          </li>
        ) : null}
        <li className="flex gap-2.5">
          <Banknote className="mt-0.5 size-4 shrink-0 text-t-primary" aria-hidden="true" />
          <span className={p.kind === "cod" ? "" : "text-t-muted-fg"}>{codLine}</span>
        </li>
        <li className="flex gap-2.5">
          <CalendarClock className="mt-0.5 size-4 shrink-0 text-t-primary" aria-hidden="true" />
          {/* the date appears after hydration (the visitor's today), the sentence before it is server-rendered */}
          <span>{dispatch}</span>
        </li>
        {delivery ? (
          <li className="flex gap-2.5">
            <Truck className="mt-0.5 size-4 shrink-0 text-t-primary" aria-hidden="true" />
            <span>{delivery}</span>
          </li>
        ) : null}
      </ul>
    </section>
  );
}
