"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * "New drops" horizontal scroll row. Touch users swipe; mouse users get previous / next buttons (sm+), since a
 * plain overflow row cannot be scrolled with a vertical wheel. Buttons are disabled at either end, and in RTL
 * "next" scrolls towards the left, following the reading direction.
 */
export function DropsRow({ children, labels }: { children: React.ReactNode; labels: { prev: string; next: string; region: string } }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [edge, setEdge] = React.useState({ start: true, end: false });

  const update = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    // scrollLeft is 0 at the start and negative towards the end in RTL: compare magnitudes
    const pos = Math.abs(el.scrollLeft);
    const max = el.scrollWidth - el.clientWidth;
    setEdge({ start: pos <= 2, end: pos >= max - 2 });
  }, []);

  React.useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update]);

  const go = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollBy({ left: dir * (rtl ? -1 : 1) * el.clientWidth * 0.8, behavior: "smooth" });
  };

  const btn =
    "flex size-10 items-center justify-center border-2 border-t-secondary bg-t-card text-t-secondary transition hover:bg-t-primary disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-t-card focus:outline-none focus-visible:ring-2 focus-visible:ring-t-primary focus-visible:ring-offset-2";

  return (
    <div>
      <div
        ref={ref}
        onScroll={update}
        role="region"
        aria-label={labels.region}
        tabIndex={0}
        // scroll-px keeps the snapped first card on the page gutter on phones (the row bleeds to the screen edge)
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-t-primary sm:mx-0 sm:scroll-px-0 sm:px-0"
      >
        {children}
      </div>
      {edge.start && edge.end ? null : (
        <div className="mt-4 hidden justify-end gap-2 sm:flex">
          <button type="button" className={btn} onClick={() => go(-1)} disabled={edge.start} aria-label={labels.prev}>
            <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
          </button>
          <button type="button" className={btn} onClick={() => go(1)} disabled={edge.end} aria-label={labels.next}>
            <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
