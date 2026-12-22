"use client";

/**
 * kitchen-02 hero slider track + dots. The slides stay server-rendered (passed as children); this only adds
 * dot buttons that scroll the track horizontally (a plain `#slide` anchor also scrolled the whole page down
 * under the sticky header), marks the visible slide and makes the slides out of view inert.
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export function SlideTrack({ count, labels, label, children }: { count: number; labels: string[]; label: string; children: React.ReactNode }) {
  const track = React.useRef<HTMLDivElement>(null);
  const [active, setActive] = React.useState(0);

  const onScroll = () => {
    const el = track.current;
    if (!el || !el.clientWidth) return;
    // scrollLeft is negative in RTL; the magnitude is what matters
    setActive(Math.min(count - 1, Math.round(Math.abs(el.scrollLeft) / el.clientWidth)));
  };

  // Slides out of view are inert: their links are clipped by the track, so they are taken out of the Tab order and
  // the accessibility tree (the dots bring a slide into view first), as in the APG carousel pattern
  React.useEffect(() => {
    const el = track.current;
    if (!el) return;
    Array.from(el.children).forEach((slide, i) => slide.toggleAttribute("inert", i !== active));
  }, [active, count]);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    // scroll only the track: scrollIntoView({ block: "nearest" }) also scrolled the page when the slider was partly
    // under the sticky header. Every slide is one track width; RTL tracks scroll towards negative scrollLeft.
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollTo({ left: (rtl ? -1 : 1) * i * el.clientWidth });
  };

  return (
    <>
      <div ref={track} onScroll={onScroll} role="region" aria-roledescription="carousel" aria-label={label} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto scroll-smooth rounded-[var(--t-radius)] motion-reduce:scroll-auto">
        {children}
      </div>
      {count > 1 ? (
        <div className="mt-1 flex justify-center">
          {labels.map((dot, i) => (
            // 24px hit area around the small pill (WCAG 2.5.8); the inactive pill is dark enough for 3:1 on the grey band
            <button key={i} type="button" onClick={() => go(i)} aria-label={dot} aria-current={i === active ? "true" : undefined} className="group grid h-6 min-w-6 place-items-center px-1">
              <span className={cn("block h-2.5 rounded-full transition-all", i === active ? "w-6 bg-t-primary" : "w-2.5 bg-t-fg/50 group-hover:bg-t-primary/70")} />
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}
