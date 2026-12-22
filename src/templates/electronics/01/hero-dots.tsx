"use client";

/**
 * electronics-01 hero photo picker. The scroll-snap photo track sits behind the hero copy, so it cannot be swiped
 * and was a scrollable region with no keyboard access (axe "scrollable-region-focusable"). The track is now
 * `overflow-hidden` and these dots scroll it horizontally (no page jump, works in RTL) and mark the photo in view.
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export function HeroDots({ trackId, count, groupLabel, slideLabel, className }: { trackId: string; count: number; groupLabel: string; slideLabel: string; className?: string }) {
  const [active, setActive] = React.useState(0);

  React.useEffect(() => {
    const track = document.getElementById(trackId);
    if (!track) return;
    // the photo that fills most of the track is the active one
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio >= 0.6) setActive(Number((e.target as HTMLElement).dataset.slide ?? 0));
        }
      },
      { root: track, threshold: [0.6] },
    );
    track.querySelectorAll<HTMLElement>("[data-slide]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [trackId]);

  const go = (i: number) => {
    const track = document.getElementById(trackId);
    const slide = track?.querySelector<HTMLElement>(`[data-slide="${i}"]`);
    if (!track || !slide) return;
    // relative to the current position, so it also works in RTL (where scrollLeft runs negative)
    const left = track.scrollLeft + slide.getBoundingClientRect().left - track.getBoundingClientRect().left;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
    setActive(i);
  };

  return (
    <div role="group" aria-label={groupLabel} className={cn("flex items-center rounded-full bg-t-secondary/70 px-1 backdrop-blur-sm", className)}>
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => go(i)}
          aria-label={`${slideLabel} ${i + 1} / ${count}`}
          aria-current={active === i ? "true" : undefined}
          // 24×24 tap target around a small dot; the active photo is a wider amber pill
          className="flex h-6 min-w-6 items-center justify-center rounded-full"
        >
          <span aria-hidden="true" className={cn("block h-2 rounded-full transition-all motion-reduce:transition-none", active === i ? "w-5 bg-t-accent" : "w-2 bg-t-secondary-fg/80")} />
        </button>
      ))}
    </div>
  );
}
