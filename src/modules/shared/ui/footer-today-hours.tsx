"use client";

import { Clock } from "lucide-react";
import { isOpenNow, type DayHours, type KarachiTime } from "@/lib/hours";
import { t, ui, type Lang } from "@/lib/i18n";
import { useKarachiNow } from "@/lib/use-karachi-now";
import { cn } from "@/lib/utils";
import { TimeRange } from "@/modules/shared/ui/time-range";

/**
 * Markup of the footer's "Today 10:00 AM – 10:00 PM · Open now" row (see site-footer.tsx). A client component so
 * "today" and open/closed follow the visitor's clock on ISR-cached pages (server time during hydration only).
 */
export function FooterTodayHoursView({ hours, lang, light, serverTime }: { hours: DayHours[]; lang: Lang; light: boolean; serverTime: KarachiTime }) {
  const now = useKarachiNow(serverTime);
  const ur = lang === "ur";
  const today = hours.find((h) => h.day === now.day);
  const open = isOpenNow(hours, now);
  return (
    <div className="mt-3 flex items-start gap-4 text-sm">
      <Clock className={cn("size-5 shrink-0", light ? "text-t-dark-fg/80" : "text-t-primary")} aria-hidden="true" />
      <p className="min-w-0">
        <span className={cn("block font-medium", light ? "text-t-dark-fg" : "text-t-fg")}>
          {ur ? "آج" : "Today"} {today && !today.closed ? <TimeRange open={today.open} close={today.close} lang={lang} /> : ur ? "بند" : "closed"}
        </span>
        {/* on a closed day the first line already says "closed" — a second "● Closed" would only repeat it */}
        {open !== null && !today?.closed ? (
          <span className={cn("mt-1 flex items-center gap-1.5 text-xs", light ? "text-t-dark-fg/80" : "text-t-muted-fg")}>
            <span className={cn("size-2 shrink-0 rounded-full", open ? "bg-emerald-500" : "bg-red-500")} aria-hidden="true" />
            {open ? t(ui.openNow, lang) : t(ui.closedNow, lang)}
          </span>
        ) : null}
      </p>
    </div>
  );
}
