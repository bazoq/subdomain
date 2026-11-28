"use client";

import { useSyncExternalStore } from "react";
import type { KarachiTime } from "@/lib/hours";
import { karachiNow } from "@/lib/utils";

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 30_000);
  return () => window.clearInterval(id);
}

const keyOf = (t: KarachiTime) => `${t.day}:${t.minutes}`;

/**
 * Current Asia/Karachi day + minute for client components on ISR-cached pages ("open now", "today").
 *
 * During SSR and hydration it returns `serverTime` (the time the server rendered with), so the markup matches
 * the cached HTML exactly; right after hydration it switches to the browser's clock and keeps updating every
 * 30 s. A page cached an hour ago therefore never shows a stale "Open now".
 */
export function useKarachiNow(serverTime: KarachiTime): KarachiTime {
  const key = useSyncExternalStore(
    subscribe,
    () => keyOf(karachiNow()),
    () => keyOf(serverTime),
  );
  const [day, minutes] = key.split(":").map(Number);
  return { day, minutes };
}
