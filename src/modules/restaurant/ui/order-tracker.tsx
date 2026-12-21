"use client";

/** Status stepper that polls getFoodOrderStatus every 15s while the order is active. */
import * as React from "react";
import { Check, XCircle } from "lucide-react";
import { ls, t } from "@/lib/i18n";
import { cn, formatDate } from "@/lib/utils";
import { getFoodOrderStatus } from "../actions";
import { rs } from "../strings";
import { sizeLabel } from "./item-customizer";
import { ACTIVE_FOOD_STATUSES, statusLabel, type FoodOrderStatusKey, type OrderType, type RestaurantCtx, type TimelineEntry } from "../types";

/** "09:27 PM" in Pakistan time for the site language (from formatDate, so server and browser render the same string). */
function pkTime(d: Date | string, lang: RestaurantCtx["lang"]): string {
  return formatDate(d, true, lang).split(/[،,] /).pop() ?? "";
}

/** Size name of an order line in the site language (sizeLabel lives in a client module, so server pages render it through this). */
export function OrderSizeLabel({ name, lang }: { name: string; lang: RestaurantCtx["lang"] }) {
  return <>{sizeLabel(name, lang)}</>;
}

const ETA_PREP = ls("prep", "تیاری");
const ETA_DELIVERY = ls("delivery", "ڈیلیوری");
const STEP = ls("Step", "مرحلہ");
/** Step discs follow the theme radius: square on radius-none themes, circles otherwise. */
const DISC = "rounded-[calc(var(--t-radius,9999px)*1000)]";

export function OrderTracker({
  ctx,
  number,
  token,
  type,
  initialStatus,
  initialTimeline,
  estimatedMins,
  createdAt,
  scheduledFor,
  etaParts,
  className,
}: {
  ctx: RestaurantCtx;
  number: number;
  /** HMAC access token for this order (the `t` query param) */
  token: string;
  type: OrderType;
  initialStatus: FoodOrderStatusKey;
  initialTimeline: TimelineEntry[];
  estimatedMins: number | null;
  createdAt: string;
  /**
   * Set for "schedule for later" orders. The page shows that time ("Scheduled for: …"); the prep + travel estimate from
   * the order time is then hidden (a 13:00 order placed at 06:30 read "~65 min · 07:35 am", before opening time).
   */
  scheduledFor?: string | null;
  /** Delivery orders: estimatedMins = kitchen prep + the zone's delivery time; shown so "~65 min" next to a "35 min" zone makes sense. */
  etaParts?: { prep: number; delivery: number } | null;
  className?: string;
}) {
  const lang = ctx.lang;
  const [status, setStatus] = React.useState(initialStatus);
  const [timeline, setTimeline] = React.useState(initialTimeline);
  const active = (ACTIVE_FOOD_STATUSES as string[]).includes(status);

  React.useEffect(() => {
    if (!active) return;
    let stopped = false;
    const tick = async () => {
      if (document.visibilityState === "hidden") return; // don't burn the rate limit in background tabs
      const res = await getFoodOrderStatus(number, token).catch(() => null);
      if (stopped || !res || !res.ok || !res.data) return;
      setStatus(res.data.status);
      setTimeline(res.data.timeline);
    };
    const id = window.setInterval(tick, 15_000);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [active, number, token]);

  const steps: FoodOrderStatusKey[] = type === "DELIVERY" ? ["NEW", "ACCEPTED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "COMPLETED"] : ["NEW", "ACCEPTED", "PREPARING", "READY", "COMPLETED"];
  const idx = steps.indexOf(status);
  const cancelled = status === "CANCELLED";
  const etaAt = estimatedMins && !scheduledFor ? new Date(new Date(createdAt).getTime() + estimatedMins * 60_000) : null;

  return (
    <div className={cn("t-card p-5", className)} dir={ctx.dir}>
      {cancelled ? (
        <div className="flex items-center gap-2 text-red-600">
          <XCircle className="size-5" />
          <span className="font-semibold">{t(rs.orderCancelled, lang)}</span>
        </div>
      ) : (
        <>
          <ol className="grid gap-1 sm:gap-3" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
            {steps.map((s, i) => {
              const done = i < idx || status === "COMPLETED";
              const current = i === idx && status !== "COMPLETED";
              return (
                <li key={s} className="flex flex-col items-center text-center">
                  <div className="relative flex w-full items-center justify-center">
                    {i > 0 ? <span className={cn("absolute end-1/2 h-0.5 w-full", i <= idx ? "bg-t-primary" : "bg-t-border")} /> : null}
                    <span
                      className={cn(
                        "relative z-10 flex size-8 items-center justify-center border-2 text-xs font-bold transition",
                        DISC,
                        done ? "border-t-primary bg-t-primary text-t-primary-fg" : current ? "border-t-primary bg-t-card text-t-primary ring-4 ring-t-primary/20" : "border-t-border bg-t-card text-t-muted-fg",
                      )}
                    >
                      {done ? <Check className="size-4" /> : i + 1}
                    </span>
                  </div>
                  {/* below sm five or six labels cannot sit side by side (390px): circles only, the current step is spelled out underneath */}
                  <span className={cn("sr-only mt-2 text-xs leading-tight sm:not-sr-only", current || done ? "font-semibold" : "text-t-muted-fg")}>{statusLabel(s, lang)}</span>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-center text-sm font-semibold sm:hidden" aria-hidden="true">
            {t(STEP, lang)} <bdi dir="ltr">{Math.max(0, idx) + 1}/{steps.length}</bdi> · {statusLabel(steps[Math.max(0, idx)], lang)}
          </p>
          {active ? (
            <p className="mt-4 text-center text-sm text-t-muted-fg">
              {t(rs.trackingIntro, lang)}
              {etaAt ? (
                <>
                  {" "}
                  {t(rs.estimated, lang)}: {lang === "ur" ? "تقریباً " : "~"}
                  <bdi dir="ltr">{estimatedMins}</bdi> {t(rs.mins, lang)}
                  {etaParts ? (
                    <>
                      {" "}
                      ({t(ETA_PREP, lang)} <bdi dir="ltr">{etaParts.prep}</bdi> + {t(ETA_DELIVERY, lang)} <bdi dir="ltr">{etaParts.delivery}</bdi>)
                    </>
                  ) : null}
                  {" · "}
                  <bdi>{pkTime(etaAt, lang)}</bdi>
                </>
              ) : null}
            </p>
          ) : null}
        </>
      )}

      {timeline.length ? (
        <ul className="mt-5 space-y-1.5 border-t border-t-border pt-4 text-xs text-t-muted-fg">
          {timeline.map((e, i) => (
            <li key={i} className="flex justify-between gap-3">
              <span>
                {statusLabel(e.status, lang)}
                {e.note ? <span className="italic"> — {e.note}</span> : null}
              </span>
              <span className="shrink-0 tabular-nums"><bdi>{pkTime(e.at, lang)}</bdi></span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
