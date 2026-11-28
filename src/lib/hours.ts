import type { Lang } from "@/lib/i18n";
import { karachiNow } from "@/lib/utils";

/**
 * Opening-hours logic shared by server and client code (no server or React imports).
 *
 * Every function takes the current Asia/Karachi time as an argument (`now`, default: the real clock), so
 * client components on ISR-cached pages can recompute "open now" / "today" from the browser's clock instead of
 * showing whatever was true when the page was rendered.
 */

export type DayHours = { day: number; open: string; close: string; closed: boolean };
/** Day of week (0 = Sunday) and minutes since midnight, in Asia/Karachi. */
export type KarachiTime = { day: number; minutes: number };

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAYS_UR = ["اتوار", "پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"];

export function dayName(d: number, lang: Lang) {
  const i = ((d % 7) + 7) % 7;
  return lang === "ur" ? DAYS_UR[i] : DAYS[i];
}

/** Strict "HH:MM" → minutes since midnight; null for anything else. */
function toMinutes(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  if (h > 24 || mi > 59) return null;
  return h * 60 + mi;
}

/** Open at `now`? null when no hours are configured or today's times are unreadable. Handles overnight ranges. */
export function isOpenNow(hours: readonly DayHours[], now: KarachiTime = karachiNow()): boolean | null {
  if (!hours.length) return null;
  const h = hours.find((x) => x.day === now.day);
  if (!h || h.closed) return false;
  const o = toMinutes(h.open);
  const c = toMinutes(h.close);
  if (o == null || c == null) return null;
  const cur = now.minutes;
  return c > o ? cur >= o && cur < c : cur >= o || cur < c; // overnight
}
