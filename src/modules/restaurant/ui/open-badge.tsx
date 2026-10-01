import { Clock, PauseCircle } from "lucide-react";
import type { SiteContext } from "@/templates/types";
import { isOpenNow } from "@/templates/ui";
import { ls, t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { TimeRange } from "@/modules/shared/ui/hours-table";
import { rs } from "../strings";

const closedShort = ls("Schedule for later", "بعد کے لیے آرڈر کریں");

/**
 * Server-safe "Open now / Closed" pill with an "orders paused" notice. Renders nothing when hours are not configured and orders are accepted.
 * `compact` shortens the closed notice; `light` makes the notice readable on dark bands.
 * The closed notice keeps the `text-t-muted-fg` class (when not `light`) so template selectors like `[&>span.text-t-muted-fg]:hidden` still match.
 */
export function OpenBadge({
  ctx,
  className,
  showHours = true,
  compact,
  light,
}: {
  ctx: SiteContext;
  className?: string;
  showHours?: boolean;
  compact?: boolean;
  light?: boolean;
}) {
  const lang = ctx.lang;
  const open = isOpenNow(ctx.settings.hours);
  const paused = !ctx.settings.restaurant.acceptingOrders;
  const today = ctx.settings.hours.find((h) => h.day === new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" })).getDay());
  if (open === null && !paused) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {open !== null ? (
        <span className={cn("inline-flex items-center gap-1.5 rounded-[calc(var(--t-radius,9999px)*1000)] px-3 py-1 text-xs font-semibold", open ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700")}>
          <span className={cn("size-2 shrink-0 rounded-full", open ? "bg-emerald-500" : "bg-red-500")} />
          {open ? t(ui.openNow, lang) : t(ui.closedNow, lang)}
          {showHours && today && !today.closed ? (
            <span className="inline-flex items-center gap-1 font-normal opacity-80">
              <span aria-hidden="true">·</span>
              <TimeRange open={today.open} close={today.close} lang={lang} />
            </span>
          ) : null}
        </span>
      ) : null}
      {paused ? (
        <span className="inline-flex items-center gap-1.5 rounded-[calc(var(--t-radius,9999px)*1000)] bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          <PauseCircle className="size-3.5" />
          {t(rs.ordersPaused, lang)}
        </span>
      ) : null}
      {!paused && open === false ? (
        <span data-slot="closed-notice" className={cn("inline-flex items-center gap-1 text-xs", light ? "text-t-dark-fg/80" : "text-t-muted-fg")}>
          <Clock className="size-3.5 shrink-0" />
          {t(compact ? closedShort : rs.closedNotice, lang)}
        </span>
      ) : null}
    </div>
  );
}
