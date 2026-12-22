"use client";

import * as React from "react";
import Link from "next/link";
import { Signal, Users } from "lucide-react";
import { cn, urduDayPart } from "@/lib/utils";
import { responsiveSrcSet } from "@/lib/responsive-image";
import type { KarachiTime } from "@/lib/hours";
import { useKarachiNow } from "@/lib/use-karachi-now";
import { classLevelLabel } from "@/modules/gym/constants";

export type TimetableClass = {
  id: string;
  name: string;
  day: number;
  start: string;
  end: string;
  level: string | null;
  capacity: number | null;
  trainer: { name: string; slug: string; imageUrl: string | null } | null;
};

/**
 * The day's class list: two columns from md up only when the day has two or more classes. A lone class in the
 * first half of a 2-column row left the other half as an empty slot; it gets one column at a readable width.
 */
export function timetableGridClass(count: number): string {
  return count >= 2 ? "grid gap-3 md:grid-cols-2" : "grid max-w-xl gap-3";
}

/**
 * Responsive candidates for the 20px trainer avatar: square crops from 48px up (`sizes="20px"`), instead of the
 * 600px team photo, which Chrome then also reused for the 224px home team card (img-oversized, gym-03). Owner
 * uploads (no resizer) keep the plain src.
 */
export function trainerAvatarProps(src: string): { srcSet?: string; sizes?: string } {
  const srcSet = responsiveSrcSet(src, { ratio: 1, widths: [48, 64, 96] });
  return srcSet ? { srcSet, sizes: "20px" } : {};
}

/**
 * The "Today" / "N classes" line under a day tab. The 11px count was too small for Nastaliq and touched the day name:
 * 12px with a gap in Urdu. On the active (primary) tab it takes the solid primary-fg ink: at opacity-80 it fell to
 * 3.5:1 on the gym-01..03 primaries (axe color-contrast).
 */
export function dayCountClass(active: boolean, light?: boolean): string {
  return cn("text-[11px] font-normal rtl:mt-0.5 rtl:text-xs", active ? "text-t-primary-fg" : light ? "text-t-dark-fg/60" : "text-t-muted-fg");
}

const DAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAYS_UR = ["اتوار", "پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"];

/**
 * "18:00" → "6:00 PM", in Urdu "شام 6:00" (the day-part words HoursTable uses, so the timetable and opening hours
 * read the same). The Urdu result is an RTL isolate with the digits pinned LTR.
 */
function Time12h({ hhmm, lang }: { hhmm: string; lang: "en" | "ur" }) {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h)) return <>{hhmm}</>;
  const clock = `${h % 12 === 0 ? 12 : h % 12}:${String(m || 0).padStart(2, "0")}`;
  if (lang !== "ur") return <>{`${clock} ${h % 24 >= 12 ? "PM" : "AM"}`}</>;
  return (
    <bdi dir="rtl" className="whitespace-nowrap">
      {urduDayPart(h % 24)}
      {" "}
      <span dir="ltr">{clock}</span>
    </bdi>
  );
}

export function ClassTimetableClient({
  classes,
  lang,
  serverTime,
  light,
  className,
}: {
  classes: TimetableClass[];
  lang: "en" | "ur";
  /** Asia/Karachi time the server rendered with; "today" follows the visitor's clock after hydration (ISR page). */
  serverTime: KarachiTime;
  light?: boolean;
  className?: string;
}) {
  const today = useKarachiNow(serverTime).day;
  const days = lang === "ur" ? DAYS_UR : DAYS_EN;
  const order = [1, 2, 3, 4, 5, 6, 0];
  const [day, setDay] = React.useState(today);
  // A cached page rendered on another day: move the selected tab to the real today (once per day change).
  const [seenToday, setSeenToday] = React.useState(today);
  if (seenToday !== today) {
    setSeenToday(today);
    setDay(today);
  }
  const list = classes.filter((c) => c.day === day).sort((a, b) => a.start.localeCompare(b.start));
  const base = React.useId();
  const listRef = React.useRef<HTMLDivElement>(null);
  // Which physical edges have hidden tabs (the scrollbar is hidden, so a fade is the scroll affordance).
  const [fade, setFade] = React.useState({ left: false, right: false });

  const updateFade = React.useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    // RTL scrollLeft runs 0 → -max; LTR 0 → max. Work in physical left/right.
    const rtl = getComputedStyle(el).direction === "rtl";
    const fromLeft = rtl ? max + el.scrollLeft : el.scrollLeft;
    setFade(max <= 1 ? { left: false, right: false } : { left: fromLeft > 2, right: fromLeft < max - 2 });
  }, []);

  /** Scroll a tab clear of the 2rem edge fade, horizontally only (never scrolls the page vertically). */
  const reveal = React.useCallback((tab: HTMLElement | null) => {
    const el = listRef.current;
    if (!el || !tab) return;
    const a = el.getBoundingClientRect();
    const r = tab.getBoundingClientRect();
    if (r.left < a.left + 32) el.scrollLeft += r.left - a.left - 32;
    else if (r.right > a.right - 32) el.scrollLeft += r.right - a.right + 32;
  }, []);

  React.useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    reveal(el.querySelector<HTMLElement>('[aria-selected="true"]')); // today's tab
    updateFade();
    window.addEventListener("resize", updateFade);
    return () => window.removeEventListener("resize", updateFade);
  }, [updateFade, reveal]);

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const i = order.indexOf(day);
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    let next: number | null = null;
    if (e.key === "ArrowRight") next = rtl ? i - 1 : i + 1;
    else if (e.key === "ArrowLeft") next = rtl ? i + 1 : i - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = order.length - 1;
    if (next == null) return;
    e.preventDefault();
    const d = order[(next + order.length) % order.length];
    setDay(d);
    const tab = document.getElementById(`${base}-tab-${d}`);
    tab?.focus({ preventScroll: true });
    reveal(tab);
  }

  const edge = "transparent 0, #000 2rem";
  const mask =
    fade.left || fade.right
      ? `linear-gradient(to right, ${fade.left ? edge : "#000 0, #000 2rem"}, #000 calc(100% - 2rem), ${fade.right ? "transparent 100%" : "#000 100%"})`
      : undefined;
  return (
    <div className={className}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={lang === "ur" ? "ہفتے کا دن" : "Weekday"}
        onKeyDown={onKeyDown}
        onScroll={updateFade}
        style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
        className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {order.map((d) => {
          const count = classes.filter((c) => c.day === d).length;
          const active = d === day;
          return (
            <button
              key={d}
              type="button"
              role="tab"
              id={`${base}-tab-${d}`}
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              aria-controls={`${base}-panel`}
              onClick={() => setDay(d)}
              className={cn(
                // px-3.5 (was px-4): at 768 the week fits the container instead of clipping Sunday by a few px
                "flex shrink-0 flex-col items-center rounded-[var(--t-radius)] border px-3.5 py-2 text-sm font-semibold transition",
                active ? "border-t-primary bg-t-primary text-t-primary-fg" : light ? "border-white/15 text-t-dark-fg/80 hover:bg-white/10" : "border-t-border hover:bg-t-muted",
              )}
            >
              <span>{days[d]}</span>
              <span className={dayCountClass(active, light)}>
                {d === today ? (lang === "ur" ? "آج" : "Today") : count ? `${count} ${lang === "ur" ? (count === 1 ? "کلاس" : "کلاسز") : count === 1 ? "class" : "classes"}` : "—"}
              </span>
            </button>
          );
        })}
      </div>
      <div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-tab-${day}`} className="mt-4">
        {list.length === 0 ? (
          <p className={cn("t-card px-5 py-10 text-center text-sm", light ? "border-white/10 bg-white/5 text-t-dark-fg/70" : "text-t-muted-fg")}>{lang === "ur" ? "اس دن کوئی کلاس نہیں ہے۔" : "No classes scheduled for this day."}</p>
        ) : (
          <ul className={timetableGridClass(list.length)}>
            {list.map((c) => (
              <li key={c.id} className={cn("t-card flex items-center gap-4 p-4", light && "border-white/10 bg-white/5 text-t-dark-fg")}>
                <div className={cn("flex w-[4.5rem] shrink-0 flex-col items-center justify-center rounded-[var(--t-radius)] py-2 text-center rtl:w-20 rtl:gap-0.5", light ? "bg-white/10" : "bg-t-primary/10 text-t-primary")}>
                  <span className="text-sm font-bold leading-tight rtl:leading-normal">
                    <Time12h hhmm={c.start} lang={lang} />
                  </span>
                  {/* "to" in the body colour (primary-on-primary-tint was low contrast); Urdu "تا" needs 12px */}
                  <span className={cn("text-[11px] font-semibold uppercase rtl:text-xs", light ? "text-t-dark-fg/80" : "text-t-fg/75")}>{lang === "ur" ? "تا" : "to"}</span>
                  <span className="text-xs font-semibold leading-tight rtl:leading-normal">
                    <Time12h hhmm={c.end} lang={lang} />
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-heading truncate text-base font-bold">{c.name}</h3>
                  <p className={cn("mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs", light ? "text-t-dark-fg/65" : "text-t-muted-fg")}>
                    {c.trainer ? (
                      <Link href={`/team/${c.trainer.slug}`} className="inline-flex items-center gap-1.5 hover:text-t-primary hover:underline">
                        {c.trainer.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={c.trainer.imageUrl} {...trainerAvatarProps(c.trainer.imageUrl)} alt="" loading="lazy" decoding="async" className="size-5 rounded-full object-cover" />
                        ) : null}
                        {c.trainer.name}
                      </Link>
                    ) : null}
                    {c.level ? (
                      <span className="inline-flex items-center gap-1">
                        <Signal className="size-3.5" aria-hidden="true" /> {classLevelLabel(c.level, lang)}
                      </span>
                    ) : null}
                    {c.capacity ? (
                      <span className="inline-flex items-center gap-1">
                        <Users className="size-3.5" aria-hidden="true" /> {c.capacity} {lang === "ur" ? "جگہیں" : "spots"}
                      </span>
                    ) : null}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
