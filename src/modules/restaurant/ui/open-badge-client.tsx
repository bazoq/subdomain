"use client";

import { Clock, PauseCircle } from "lucide-react";
import { isOpenNow, type DayHours, type KarachiTime } from "@/lib/hours";
import { ls, t, ui, type Lang } from "@/lib/i18n";
import { useKarachiNow } from "@/lib/use-karachi-now";
import { cn } from "@/lib/utils";
import { TimeRange } from "@/modules/shared/ui/time-range";
import { rs } from "../strings";

const closedShort = ls("Schedule for later", "بعد کے لیے آرڈر کریں");

/**
 * Markup of `OpenBadge` (see open-badge.tsx). A client component only so that "Open now / Closed" and today's
 * hours follow the visitor's clock on cached pages: rendered with the server's time during hydration (identical
 * markup), with the browser's time right after.
 */
export function OpenBadgeView({
  hours,
  paused,
  lang,
  serverTime,
  className,
  showHours,
  compact,
  light,
}: {
  hours: DayHours[];
  paused: boolean;
  lang: Lang;
  serverTime: KarachiTime;
  className?: string;
  showHours: boolean;
  compact?: boolean;
  light?: boolean;
}) {
  const now = useKarachiNow(serverTime);
  const open = isOpenNow(hours, now);
  const today = hours.find((h) => h.day === now.day);
  if (open === null && !paused) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {open !== null ? (
        <span className={cn("inline-flex items-center gap-1.5 rounded-[calc(var(--t-radius,9999px)*1000)] px-3 py-1 text-xs font-semibold", open ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700")}>
          <span className={cn("size-2 shrink-0 rounded-full", open ? "bg-emerald-500" : "bg-red-500")} />
          {open ? t(ui.openNow, lang) : t(ui.closedNow, lang)}
          {showHours && today && !today.closed ? (
            // opacity-90, not 80: today's hours at 80% were 4.3:1 on the pill (12px text needs 4.5:1)
            <span className="inline-flex items-center gap-1 font-normal opacity-90">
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
