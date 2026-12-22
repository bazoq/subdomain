"use client";

/**
 * pizza-09 hero slide dots. The server-only anchor dots were 10×10px tap targets (axe/WCAG 2.5.8), showed no slide
 * as current, and an anchor jump scrolled the whole page down to the hero. These scroll the scroll-snap track
 * sideways only (works in RTL), mark the slide in view and keep a 24×24 target around each dot. Without JS the links
 * still work as plain in-page anchors.
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export function HeroDots({ trackId, count, groupLabel, slideLabel }: { trackId: string; count: number; groupLabel: string; slideLabel: string }) {
  const [active, setActive] = React.useState(0);

  React.useEffect(() => {
    const track = document.getElementById(trackId);
    if (!track) return;
    // the slide that fills most of the track is the current one (also after a swipe)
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

  const go = (e: React.MouseEvent<HTMLAnchorElement>, i: number) => {
    const track = document.getElementById(trackId);
    const slide = track?.querySelector<HTMLElement>(`[data-slide="${i}"]`);
    if (!track || !slide) return;
    e.preventDefault();
    // relative to the current position, so it also works in RTL (where scrollLeft runs negative)
    const left = track.scrollLeft + slide.getBoundingClientRect().left - track.getBoundingClientRect().left;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
    setActive(i);
  };

  return (
    <div role="group" aria-label={groupLabel} className="flex justify-center gap-1">
      {Array.from({ length: count }, (_, i) => (
        <a
          key={i}
          href={`#slide-${i + 1}`}
          onClick={(e) => go(e, i)}
          aria-label={`${slideLabel} ${i + 1} / ${count}`}
          aria-current={active === i ? "true" : undefined}
          className="group flex h-6 min-w-6 items-center justify-center rounded-full"
        >
          {/* the current slide is a wider red bar; the others are white dots that brighten on hover */}
          <span
            aria-hidden="true"
            className={cn(
              "block h-2.5 rounded-full transition-all motion-reduce:transition-none",
              active === i ? "w-6 bg-t-primary" : "w-2.5 bg-t-dark-fg/60 group-hover:bg-t-dark-fg",
            )}
          />
        </a>
      ))}
    </div>
  );
}
