import { Clock } from "lucide-react";
import type { SiteContext } from "@/templates/types";
import { dayName, isOpenNow } from "@/templates/ui";
import { t, ui } from "@/lib/i18n";
import { cn, karachiNow, urduDayPart } from "@/lib/utils";

function splitTime(hhmm: string, lang: "en" | "ur") {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h)) return null;
  const part = lang === "ur" ? urduDayPart(h % 24) : h % 24 >= 12 ? "PM" : "AM";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return { clock: `${hh}:${String(m || 0).padStart(2, "0")}`, part };
}

/**
 * "22:00" -> "10:00 PM" / "رات 10:00" ("18:00" -> "شام 6:00"). Urdu puts the day-part word first, as it is
 * read aloud ("صبح 10:00"); render it inside an RTL context (or a `<bdi>`). Unparseable values are returned unchanged.
 */
export function formatTime12h(hhmm: string, lang: "en" | "ur") {
  const t12 = splitTime(hhmm, lang);
  if (!t12) return hhmm;
  return lang === "ur" ? `${t12.part} ${t12.clock}` : `${t12.clock} ${t12.part}`;
}

/** One time as its own isolate; in Urdu "صبح 10:00" with the digits pinned LTR. */
function TimeBdi({ hhmm, lang }: { hhmm: string; lang: "en" | "ur" }) {
  const t12 = splitTime(hhmm, lang);
  if (!t12) return <bdi>{hhmm}</bdi>;
  if (lang !== "ur") return <bdi dir="ltr">{`${t12.clock}\u00a0${t12.part}`}</bdi>;
  return (
    <bdi dir="rtl">
      {t12.part}
      {"\u00a0"}
      <span dir="ltr">{t12.clock}</span>
    </bdi>
  );
}

/**
 * "10:00 AM – 10:00 PM" as one bidi-isolated unit that never wraps inside a narrow table cell. In Urdu the
 * range is an RTL run of two isolated times, "صبح 10:00 – رات 10:00" (read right-to-left, opening time first),
 * each time its own `<bdi>` so the digits never swap sides with the day-part word. Both times inherit one colour.
 */
export function TimeRange({ open, close, lang, className }: { open: string; close: string; lang: "en" | "ur"; className?: string }) {
  return (
    <bdi dir={lang === "ur" ? "rtl" : "ltr"} className={cn("inline-block whitespace-nowrap", className)}>
      <TimeBdi hhmm={open} lang={lang} />
      {"\u00a0–\u00a0"}
      <TimeBdi hhmm={close} lang={lang} />
    </bdi>
  );
}

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return Number.isNaN(h) ? null : h * 60 + (m || 0);
}

/**
 * While closed: the next opening, "opens 10:00 AM" (later today), "opens tomorrow 10:00 AM" or
 * "opens Monday 10:00 AM". Computed in Asia/Karachi, like `isOpenNow`.
 */
function nextOpening(hours: { day: number; open: string; closed: boolean }[], lang: "en" | "ur") {
  const now = karachiNow();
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
 * Opening hours from Settings > Opening hours; highlights today and shows open/closed.
 * `showStatus` (default true) renders an "Open now / Closed" pill in the header row. Pass
 * `showStatus={false}` when the same block already shows a restaurant `OpenBadge`, or the status appears twice.
 */
export function HoursTable({
  ctx,
  className,
  showStatus = true,
  light,
  compact,
  title,
  headingLevel = "h3",
}: {
  ctx: SiteContext;
  className?: string;
  showStatus?: boolean;
  light?: boolean;
  compact?: boolean;
  title?: string;
  /** Tag for `title` (default h3). Pass "h2" when the hours block is a page section of its own. */
  headingLevel?: "h2" | "h3";
}) {
  const hours = [...ctx.settings.hours].sort((a, b) => a.day - b.day);
  if (!hours.length) return null;
  const today = karachiNow().day;
  const open = isOpenNow(hours);
  const opens = open === false ? nextOpening(hours, ctx.lang) : null;
  const ur = ctx.lang === "ur";
  const Heading = headingLevel;
  const note = ctx.sections.hours?.enabled ? (ctx.sections.hours.data as { note?: { en: string; ur?: string } }).note : undefined;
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
              {open ? t(ui.openNow, ctx.lang) : t(ui.closedNow, ctx.lang)}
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
                    <span>{dayName(h.day, ctx.lang)}</span>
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
                  {h.closed ? (ur ? "بند" : "Closed") : <TimeRange open={h.open} close={h.close} lang={ctx.lang} />}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {note && t(note, ctx.lang) ? <p className={cn("mt-3 text-xs", light ? "text-t-dark-fg/85" : "text-t-muted-fg")}>{t(note, ctx.lang)}</p> : null}
    </div>
  );
}
