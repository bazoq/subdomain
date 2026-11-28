import { cn, urduDayPart } from "@/lib/utils";

/*
 * Time formatting for opening hours. No server or client directive: used by server components and by the
 * client renderers of hours-table / open-badge (which recompute "open now" from the browser clock).
 */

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
  if (lang !== "ur") return <bdi dir="ltr">{`${t12.clock} ${t12.part}`}</bdi>;
  return (
    <bdi dir="rtl">
      {t12.part}
      {" "}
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
      {" – "}
      <TimeBdi hhmm={close} lang={lang} />
    </bdi>
  );
}
