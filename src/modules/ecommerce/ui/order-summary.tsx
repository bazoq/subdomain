import * as React from "react";
import { Check, Hammer, MapPin, Package } from "lucide-react";
import { Img } from "@/templates/ui/image";
import { t, ui } from "@/lib/i18n";
import { cn, formatDate, formatPkPhone } from "@/lib/utils";
import { timelineNote } from "../messages";
import { orderLabel } from "../pricing";
import { deliveryEstimate } from "../quote";
import { fill } from "../messages";
import { paymentMethodLabel } from "@/server/payments/types";
import { pui } from "./payment-strings";
import type { LangCtx, OrderDTO } from "../types";
import { Money } from "./price-tag";
import { STATUS_LABEL, cityLabel, sui, variantLabel } from "./strings";
import { RX_INK } from "./medical-ui";

/** Theme-foreground mixes so the status colours read on light and dark cards alike (red-700 / emerald-700 did not on dark). */
const ERR_TEXT = "text-[color-mix(in_srgb,#dc2626_65%,var(--t-fg))]";
const OK_TEXT = "text-[color-mix(in_srgb,#047857_70%,var(--t-fg))]";

const FLOW = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] as const;
/** Step discs and timeline dots follow the theme corners: circles on rounded themes, squares on radius-none ones. */
const DISC_RADIUS = "rounded-[calc(var(--t-radius,9999px)*1000)]";

/**
 * Title of /order/[n] (h1, last crumb and `<title>` alike): "Order confirmation" right after checkout (`?new=1`),
 * "Order status" for any other verified order, else the tracker's "Track your order". The `<title>` used to say
 * "Track order" on every one of them (clothing-02/03, shoes-04, sports-02).
 */
export function orderPageTitle(found: boolean, isNew: boolean, lang: LangCtx["lang"]): string {
  return t(found ? (isNew ? sui.orderConfirmation : sui.orderStatus) : sui.trackTitle, lang);
}

export function statusLabel(status: string, lang: LangCtx["lang"]): string {
  const key = STATUS_LABEL[status];
  return key ? t(sui[key], lang) : status.replace(/_/g, " ");
}

/** Progress stepper for the standard fulfilment flow; cancelled / returned render as a notice. */
export function OrderStatusSteps({ status, ctx, className }: { status: string; ctx: LangCtx; className?: string }) {
  const lang = ctx.lang;
  if (status === "CANCELLED" || status === "RETURNED") {
    return (
      <div className={cn("rounded-[var(--t-radius)] border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm font-medium", ERR_TEXT, className)}>
        {t(sui.orderStatus, lang)}: {statusLabel(status, lang)}
      </div>
    );
  }
  const idx = Math.max(0, FLOW.indexOf(status as (typeof FLOW)[number]));
  // data-fab-avoid: on phones the WhatsApp float fades out while it would cover the last label ("Delivere…")
  return (
    <ol data-fab-avoid className={cn("grid grid-cols-5 gap-0.5 sm:gap-1", className)} aria-label={t(sui.orderStatus, lang)}>
      {FLOW.map((s, i) => {
        const done = i <= idx;
        return (
          <li key={s} className="flex min-w-0 flex-col items-center text-center" aria-current={i === idx ? "step" : undefined}>
            <div className="flex w-full items-center">
              <span className={cn("h-0.5 flex-1", i === 0 ? "bg-transparent" : done ? "bg-t-primary" : "bg-t-border")} />
              <span className={cn("flex size-7 shrink-0 items-center justify-center border-2 text-xs font-bold", DISC_RADIUS, done ? "border-t-primary bg-t-primary text-t-primary-fg" : "border-t-border bg-t-card text-t-muted-fg")}>
                {done && i < idx ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className={cn("h-0.5 flex-1", i === FLOW.length - 1 ? "bg-transparent" : i < idx ? "bg-t-primary" : "bg-t-border")} />
            </div>
            {/* labels wrap between words, never inside one ("Delivere/d"): a word wider than its column (320px, wide
                fonts) is hyphenated where the language allows, else it stays whole and overhangs both sides evenly. Urdu: 13px
                at every width (the `text-xs` step is 13px there), Nastaliq is unreadable at 10-11px */}
            <span className={cn("mt-1.5 text-[10px] leading-tight hyphens-auto min-[400px]:text-[11px] sm:text-xs rtl:text-xs rtl:leading-normal", done ? "font-semibold" : "text-t-muted-fg")}>{statusLabel(s, lang)}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Customer-facing order details: status, items, totals, address and timeline. */
export function OrderSummary({
  order,
  ctx,
  prefix = "ORD",
  showNumber = true,
  payment,
  methodLabel,
  className,
}: {
  order: OrderDTO;
  ctx: LangCtx;
  prefix?: string;
  /** false when the page already shows the number prominently (the checkout success banner) */
  showNumber?: boolean;
  /** payment box (PaymentPanel) shown at the top of the side column; omitted on the phone tracker */
  payment?: React.ReactNode;
  /** label of the payment method in the page language (server-computed; falls back to the built-in labels) */
  methodLabel?: string;
  className?: string;
}) {
  const lang = ctx.lang;
  const est = deliveryEstimate(order.leadTimeDays, order.shippingEta);
  return (
    <div className={cn("space-y-6", className)}>
      <div className="t-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          {showNumber ? (
            <div>
              <p className="text-sm text-t-muted-fg">{t(ui.orderNumber, lang)}</p>
              <p className="font-heading whitespace-nowrap text-2xl font-bold">
                <bdi dir="ltr">{orderLabel(prefix, order.number)}</bdi>
              </p>
            </div>
          ) : null}
          <div className={cn("text-sm", showNumber && "text-end")}>
            <p className="text-t-muted-fg">{t(sui.placedOn, lang)}</p>
            <p className="font-medium"><DateTime value={order.createdAt} lang={lang} /></p>
          </div>
        </div>
        <OrderStatusSteps status={order.status} ctx={ctx} className="mt-6" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="t-card p-5 lg:col-span-2">
          <h3 className="font-heading mb-3 inline-flex items-center gap-2 text-base font-semibold">
            <Package className="size-4" /> {t(sui.items, lang)}
          </h3>
          <ul className="divide-y divide-t-border">
            {order.items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-3">
                <Img src={i.imageUrl ?? undefined} alt="" sizes="56px" crop={1} width={56} height={56} className="size-14 shrink-0 rounded-[var(--t-radius)] object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-medium">{i.name}</p>
                  <p className="text-xs text-t-muted-fg">
                    {i.variantName ? `${variantLabel(i.variantName, lang)} · ` : ""}
                    {i.quantity} × <Money value={i.unitPrice} lang={lang} />
                  </p>
                  {i.madeToOrder ? (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium">
                      <Hammer className="size-3" aria-hidden="true" /> {t(pui.madeToOrder, lang)}
                    </p>
                  ) : null}
                </div>
                <p className="text-sm font-semibold">
                  <Money value={i.total} lang={lang} />
                </p>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-t-border pt-3 text-sm rtl:leading-loose">
            <div className="flex justify-between">
              <dt className="text-t-muted-fg">{t(ui.subtotal, lang)}</dt>
              <dd>
                <Money value={order.subtotal} lang={lang} />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-t-muted-fg">{t(ui.shipping, lang)}</dt>
              <dd>{order.shipping ? <Money value={order.shipping} lang={lang} /> : t(sui.free, lang)}</dd>
            </div>
            {order.discount ? (
              <div className={cn("flex justify-between", OK_TEXT)}>
                <dt>
                  {t(ui.discount, lang)}
                  {order.couponCode ? (
                    <>
                      {" ("}
                      <bdi dir="ltr">{order.couponCode}</bdi>
                      {")"}
                    </>
                  ) : null}
                </dt>
                <dd>
                  <Money value={-order.discount} lang={lang} />
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between pt-1 text-base font-bold">
              <dt>{t(ui.total, lang)}</dt>
              <dd>
                <Money value={order.total} lang={lang} />
              </dd>
            </div>
          </dl>
          {/* after the list: a <p> inside <dl> is invalid markup (axe definition-list, serious) */}
          <p className="mt-1 pt-1 text-xs text-t-muted-fg">
            {t(pui.payment, lang)}: {methodLabel ?? paymentMethodLabel(order.paymentMethod, lang)}
          </p>
          {order.leadTimeDays ? <p className="mt-1 text-xs text-t-muted-fg">{fill(t(pui.preparedIn, lang), { n: order.leadTimeDays })}</p> : null}
          {est && order.leadTimeDays ? (
            <p className="mt-1 text-xs text-t-muted-fg">{est.min === est.max ? fill(t(pui.estimatedDeliveryOne, lang), { a: est.min }) : fill(t(pui.estimatedDelivery, lang), { a: est.min, b: est.max })}</p>
          ) : null}
        </div>
        <div className="space-y-6">
          {payment}
          <div className="t-card p-5">
            <h3 className="font-heading mb-2 inline-flex items-center gap-2 text-base font-semibold">
              <MapPin className="size-4" /> {t(sui.deliverTo, lang)}
            </h3>
            <p className="text-sm font-medium">{order.customerName}</p>
            <p className="text-sm text-t-muted-fg">
              <bdi dir="ltr">{formatPkPhone(order.customerPhone)}</bdi>
            </p>
            <p className="mt-2 whitespace-pre-line text-sm">
              {order.address}
              {"\n"}
              {cityLabel(order.city, lang)}
            </p>
            {/* dir="auto": an English message on an Urdu page (or the reverse) keeps its own direction and quote marks */}
            {order.giftMessage ? (
              <p dir="auto" className="mt-3 rounded-[var(--t-radius)] bg-t-muted p-2 text-start text-xs italic">
                “{order.giftMessage}”
              </p>
            ) : null}
            {order.hasPrescription ? <p className={cn("mt-2 text-xs", RX_INK)}>{t(ui.prescriptionRequired, lang)} ✓</p> : null}
          </div>
          {order.timeline.length ? (
            <div className="t-card p-5">
              <h3 className="font-heading mb-3 text-base font-semibold">{t(sui.orderStatus, lang)}</h3>
              <ol className="space-y-3 text-sm">
                {[...order.timeline].reverse().map((e, i) => (
                  <li key={i} className="flex gap-3">
                    <span className={cn("mt-1.5 size-2 shrink-0 bg-t-primary", DISC_RADIUS)} />
                    <div>
                      <p className="font-medium">{statusLabel(e.status, lang)}</p>
                      {e.note ? <p className="text-xs text-t-muted-fg">{timelineNote(e.note, lang)}</p> : null}
                      {e.at ? <p className="text-xs text-t-muted-fg"><DateTime value={e.at} lang={lang} /></p> : null}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/**
 * The clock part is its own isolated run that never wraps: "01 Oct 2026, 03:38 am" (LTR) and
 * "01 اکتوبر 2026، دوپہر 1:46" (RTL; formatDate already isolates the Urdu time, the bdi keeps it on one line).
 */
function DateTime({ value, lang }: { value: string | Date; lang: LangCtx["lang"] }) {
  const text = formatDate(value, true, lang);
  const cut = text.lastIndexOf(lang === "ur" ? "، " : ", ");
  if (cut < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, cut + 2)}
      <bdi dir={lang === "ur" ? "rtl" : "ltr"} className="whitespace-nowrap">
        {text.slice(cut + 2)}
      </bdi>
    </>
  );
}
