"use client";

import { dayName, isOpenNow, type DayHours, type KarachiTime } from "@/lib/hours";
import { t, ui, type Lang } from "@/lib/i18n";
import { useKarachiNow } from "@/lib/use-karachi-now";
import { formatTime12h } from "@/modules/shared/ui/time-range";

type Next = { inDays: number; day: number; time: string };

/** While the cafe is closed: the next opening, today (before opening time) or on the next open day. */
function nextOpening(hours: readonly DayHours[], now: KarachiTime): Next | null {
  for (let k = 0; k < 7; k++) {
    const day = (now.day + k) % 7;
    const h = hours.find((x) => x.day === day);
    if (!h || h.closed) continue;
    const [hh, mm] = h.open.split(":").map(Number);
    if (Number.isNaN(hh)) return null;
    if (k === 0 && now.minutes >= hh * 60 + (mm || 0)) continue;
    return { inDays: k, day, time: h.open };
  }
  return null;
}

/** "Opens today at 10:00 AM" / "آج 10:00 صبح کھلے گا"; the time is bidi-isolated so it never flips in Urdu. */
function OpensLine({ next, lang }: { next: Next; lang: Lang }) {
  const time = <bdi>{formatTime12h(next.time, lang)}</bdi>;
  if (lang === "ur") {
    const when = next.inDays === 0 ? "آج" : next.inDays === 1 ? "کل" : `${dayName(next.day, lang)} کو`;
    return (
      <>
        {when} {time} کھلے گا
      </>
    );
  }
  const when = next.inDays === 0 ? "today" : next.inDays === 1 ? "tomorrow" : dayName(next.day, lang);
  return (
    <>
      Opens {when} at {time}
    </>
  );
}

/**
 * The cafe sign's heading + big painted "Open now / Closed" + next opening. A client component so the status
 * follows the visitor's clock on ISR-cached pages (the server's time is used for hydration only).
 */
export function CafeStatus({ hours, lang, title, eyebrowClass, serverTime }: { hours: DayHours[]; lang: Lang; title: string; eyebrowClass: string; serverTime: KarachiTime }) {
  const now = useKarachiNow(serverTime);
  const open = isOpenNow(hours, now);
  const next = open === false ? nextOpening(hours, now) : null;
  if (open === null) return <h2 className="font-heading text-3xl font-normal text-t-primary sm:text-4xl rtl:leading-[1.6]">{title}</h2>;
  return (
    <>
      <h2 className={eyebrowClass}>{title}</h2>
      <p className="font-heading mt-3 text-3xl font-normal text-t-primary sm:text-4xl rtl:leading-[1.6]">{open ? t(ui.openNow, lang) : t(ui.closedNow, lang)}</p>
      {next ? (
        <p className="mt-2 text-sm text-t-muted-fg rtl:mt-3 rtl:leading-7">
          <OpensLine next={next} lang={lang} />
        </p>
      ) : null}
    </>
  );
}
