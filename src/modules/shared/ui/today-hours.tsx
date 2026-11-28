"use client";

import { Clock } from "lucide-react";
import type { DayHours, KarachiTime } from "@/lib/hours";
import { t, ui, type Lang } from "@/lib/i18n";
import { useKarachiNow } from "@/lib/use-karachi-now";
import { cn } from "@/lib/utils";
import { TimeRange } from "@/modules/shared/ui/time-range";

/**
 * Today's opening hours ("10:00 AM – 11:00 PM", or "Closed now" on a closed day) for header/utility bars. A client
 * component so "today" follows the visitor's clock on ISR-cached pages (server time during hydration only).
 * Renders nothing when today has no entry.
 */
export function TodayHours({ hours, lang, serverTime, className }: { hours: DayHours[]; lang: Lang; serverTime: KarachiTime; className?: string }) {
  const { day } = useKarachiNow(serverTime);
  const today = hours.find((x) => x.day === day);
  if (!today) return null;
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <Clock className="size-3.5" aria-hidden="true" />
      {today.closed ? (
        t(ui.closedNow, lang)
      ) : (
        // shared range: same 12h format and RTL "open – close" order as the hours table
        <TimeRange open={today.open} close={today.close} lang={lang} />
      )}
    </span>
  );
}
