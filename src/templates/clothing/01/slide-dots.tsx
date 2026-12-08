"use client";

/**
 * clothing-01 hero slide numbers: scrolls the scroll-snap track horizontally (no page jump, no hash in the URL)
 * and marks the slide in view. Without JS the links still work as plain in-page anchors.
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export function SlideDots({ count, trackId, label, className }: { count: number; trackId: string; label: string; className?: string }) {
  const [active, setActive] = React.useState(0);

  React.useEffect(() => {
    const track = document.getElementById(trackId);
    if (!track) return;
    // the slide that covers most of the track is the active one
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
    // relative to the current scroll position, so it works in RTL too (where scrollLeft runs negative)
    const left = track.scrollLeft + slide.getBoundingClientRect().left - track.getBoundingClientRect().left;
    track.scrollTo({ left, behavior: "smooth" });
    setActive(i);
  };

  return (
    <div className={cn("flex justify-center gap-6", className)}>
      {Array.from({ length: count }, (_, i) => (
        <a
          key={i}
          href={`#${trackId}-${i}`}
          onClick={(e) => go(e, i)}
          aria-label={`${label} ${i + 1}`}
          aria-current={active === i ? "true" : undefined}
          className={cn(
            // hover in the deeper gold ink (--z-gold from the layout): the raw gold is 2.2:1 on the white band
            "border-b pb-1 text-[10px] font-semibold uppercase tracking-[0.3em] transition hover:text-[var(--z-gold)]",
            active === i ? "border-t-accent text-t-fg" : "border-transparent text-t-muted-fg",
          )}
        >
          {String(i + 1).padStart(2, "0")}
        </a>
      ))}
    </div>
  );
}
