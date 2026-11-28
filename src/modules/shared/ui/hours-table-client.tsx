"use client";

import { Clock } from "lucide-react";
import { dayName, isOpenNow, type DayHours, type KarachiTime } from "@/lib/hours";
import { t, ui, type Lang } from "@/lib/i18n";
import { useKarachiNow } from "@/lib/use-karachi-now";
import { cn } from "@/lib/utils";
import { formatTime12h, TimeRange } from "@/modules/shared/ui/time-range";

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return Number.isNaN(h) ? null : h * 60 + (m || 0);
}

/**
 * While closed: the next opening, "opens 10:00 AM" (later today), "opens tomorrow 10:00 AM" or
 * "opens Monday 10:00 AM". Computed in Asia/Karachi, like `isOpenNow`.
 */
function nextOpening(hours: readonly DayHours[], lang: Lang, now: KarachiTime) {
  for (let i = 0; i < 7; i++) {
    const day = (now.day + i) % 7;
    const h = hours.find((x) => x.day === day);
    const o = h && !h.closed ? toMinutes(h.open) : null;
    if (!h || o == null || (i === 0 && o <= now.minutes)) continue;
    const time = formatTime12h(h.open, lang);
    const when = i === 0 ? time : `${i === 1 ? (lang === "ur" ? "کل" : "tomorrow") : dayName(day, lang)} ${time}`;
    return lang === "ur" ? `${when} کھلے گا` : `opens ${when}`;
  }
  return null;
}

/**
 * Markup of `HoursTable` (see hours-table.tsx). A client component only so that "today" and "Open now / Closed"
 * follow the visitor's clock on cached pages: it renders with the server's time during hydration (identical
 * markup) and with the browser's time right after.
 */
export function HoursTableView({
  hours,
  lang,
  serverTime,
  showStatus,
  light,
  compact,
  title,
  headingLevel,
  note,
  className,
}: {
  hours: DayHours[];
  lang: Lang;
  serverTime: KarachiTime;
  showStatus: boolean;
  light?: boolean;
  compact?: boolean;
  title?: string;
  headingLevel: "h2" | "h3";
  note?: string;
  className?: string;
}) {
  const now = useKarachiNow(serverTime);
  const today = now.day;
  const open = isOpenNow(hours, now);
  const opens = open === false ? nextOpening(hours, lang, now) : null;
  const ur = lang === "ur";
  const Heading = headingLevel;
  return (
    <div className={cn(className)}>
      {(title || showStatus) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          {title ? (
            <Heading className={cn("font-heading flex items-center gap-2 text-lg font-bold", light && "text-t-dark-fg")}>
              <Clock className="size-5" aria-hidden="true" /> {title}
            </Heading>
          ) : (
            <span />
          )}
          {showStatus && open !== null ? (
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                // on dark panels -600 text on a /15 tint was ~2.5:1; use the -300 tints there
                open
                  ? light
                    ? "bg-emerald-400/20 text-emerald-300"
                    : "bg-emerald-500/15 text-emerald-600"
                  : light
                    ? "bg-red-400/20 text-red-300"
                    : "bg-red-500/15 text-red-600",
              )}
            >
              <span className={cn("size-1.5 rounded-full", open ? (light ? "bg-emerald-300" : "bg-emerald-500") : light ? "bg-red-300" : "bg-red-500")} />
              {open ? t(ui.openNow, lang) : t(ui.closedNow, lang)}
              {opens ? (
                <span className="font-normal">
                  {ur ? "، " : " · "}
                  <bdi>{opens}</bdi>
                </span>
              ) : null}
            </span>
          ) : null}
        </div>
      )}
      <table className={cn("w-full text-sm", compact ? "text-xs" : "")}>
        <tbody>
          {hours.map((h) => {
            const isToday = h.day === today;
            return (
              <tr
                key={h.day}
                className={cn(
                  "border-b last:border-0",
                  light ? "border-white/10" : "border-t-border",
                  isToday && (light ? "font-semibold text-t-dark-fg" : "font-semibold text-t-primary"),
                )}
              >
                <td className={cn("py-2", compact ? "py-1.5" : "")}>
                  <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>{dayName(h.day, lang)}</span>
                    {isToday ? (
                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center rounded-full px-2 py-0.5",
                          // solid chip: t-primary text on a t-primary/15 tint was only ~4.3:1
                          light ? "bg-white/15" : "bg-t-primary text-t-primary-fg",
                          // Urdu: a taller line box so the madda of "آج" is not clipped (it read "اج")
                          ur ? "text-[11px] leading-6 normal-case tracking-normal" : "text-[10px] leading-normal uppercase tracking-wide",
                        )}
                      >
                        {ur ? "آج" : "Today"}
                      </span>
                    ) : null}
                  </span>
                </td>
                <td className={cn("py-2 text-end", compact ? "py-1.5" : "", light ? "text-t-dark-fg/80" : "text-t-muted-fg")}>
                  {h.closed ? (ur ? "بند" : "Closed") : <TimeRange open={h.open} close={h.close} lang={lang} />}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {note ? <p className={cn("mt-3 text-xs", light ? "text-t-dark-fg/85" : "text-t-muted-fg")}>{note}</p> : null}
    </div>
  );
}
