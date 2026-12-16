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
  darkTheme,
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
  /** The page background is dark (dark-theme template): the status pill uses its dark-surface tones, as on `light` panels. */
  darkTheme?: boolean;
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
  const onDark = light || darkTheme;
  // Urdu: Nastaliq ink rises far above the Latin line box (صبح, منگل) and touched the divider above while leaving
  // room below, so Urdu rows get more padding on top (the ink then sits centred between the dividers).
  const cellPad = ur ? (compact ? "pt-2.5 pb-1.5" : "pt-3 pb-2") : compact ? "py-1.5" : "py-2";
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
                // the OpenBadge radius rule: a pill, square on radius-none themes
                "inline-flex shrink-0 items-center gap-1.5 rounded-[calc(var(--t-radius,9999px)*1000)] px-2.5 py-1 text-xs font-semibold",
                // 12px text needs 4.5:1. Light surfaces: -800 on the /15 tint (5.4:1 or more on every theme's bg, muted
                // and card; -600 was 3.1–4.0:1). Dark panels and dark themes: the -300 tones (5.7:1 or more).
                open
                  ? onDark
                    ? "bg-emerald-400/20 text-emerald-300"
                    : "bg-emerald-500/15 text-emerald-800"
                  : onDark
                    ? "bg-red-400/20 text-red-300"
                    : "bg-red-500/15 text-red-800",
              )}
            >
              <span
                className={cn("size-1.5 shrink-0 rounded-full", open ? (onDark ? "bg-emerald-300" : "bg-emerald-500") : onDark ? "bg-red-300" : "bg-red-500")}
                aria-hidden="true"
              />
              {/* Status and next opening in one text run: as separate flex items the pill's gap showed as a space
                  before the Urdu comma ("بند ہے ، صبح 10:00 کھلے گا"). */}
              <span>
                {open ? t(ui.openNow, lang) : t(ui.closedNow, lang)}
                {opens ? (
                  <span className="font-normal">
                    {ur ? "، " : " · "}
                    <bdi>{opens}</bdi>
                  </span>
                ) : null}
              </span>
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
                  isToday && (light ? "font-semibold text-t-dark-fg" : "font-semibold"),
                )}
              >
                <td className={cellPad}>
                  <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span
                      className={cn(
                        // Today's day name in the AA primary ink (raw text-t-primary was 2.8:1 for light primaries such as
                        // orange). It keeps the `text-t-primary` class that templates restyle (`[&_.text-t-primary]:…`)
                        // and points that class at the ink (`--t-ink` = the raw primary on dark bands, see globals.css).
                        isToday && !light && "text-t-primary [--t-primary:var(--t-ink,var(--t-primary-ink))]",
                      )}
                    >
                      {dayName(h.day, lang)}
                    </span>
                    {isToday ? (
                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center rounded-[calc(var(--t-radius,9999px)*1000)] px-2 py-0.5",
                          // solid chip: t-primary text on a t-primary/15 tint was only ~4.3:1
                          light ? "bg-white/15" : "bg-t-primary text-t-primary-fg",
                          // Urdu: 13px (Nastaliq floor) and a taller line box so the madda of "آج" is not clipped (it read "اج")
                          ur ? "text-[13px] leading-6 normal-case tracking-normal" : "text-[10px] leading-normal uppercase tracking-wide",
                        )}
                      >
                        {ur ? "آج" : "Today"}
                      </span>
                    ) : null}
                  </span>
                </td>
                <td className={cn(cellPad, "text-end", light ? "text-t-dark-fg/80" : "text-t-muted-fg")}>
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
