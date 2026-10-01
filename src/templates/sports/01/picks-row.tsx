"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * "Top picks" horizontal scroller. Touch users swipe; mouse users get previous / next buttons (sm+), because a
 * scrollbar-less overflow row cannot be scrolled with a vertical wheel, so the cards past the container edge
 * were unreachable on desktop. The buttons sit beside the section's "View all" link (`head`), are disabled at
 * either end, hide when everything fits, and in RTL "next" scrolls towards the left (reading direction).
 */
export function PicksRow({
  head,
  more,
  children,
  labels,
}: {
  head: React.ReactNode;
  more?: React.ReactNode;
  children: React.ReactNode;
  labels: { prev: string; next: string; region: string };
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [edge, setEdge] = React.useState({ start: true, end: true });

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
    const card = el.firstElementChild as HTMLElement | null;
    // one card at a time on small screens, most of a viewport on wide ones
    const step = Math.max((card?.offsetWidth ?? 288) + 16, el.clientWidth - (card?.offsetWidth ?? 288));
    el.scrollBy({ left: dir * (rtl ? -1 : 1) * step, behavior: "smooth" });
  };

  const btn =
    "flex size-11 items-center justify-center rounded-full border-2 border-t-primary bg-t-card text-t-primary transition hover:bg-t-primary hover:text-t-primary-fg disabled:pointer-events-none disabled:border-t-border disabled:text-t-muted-fg disabled:opacity-60";
  const fits = edge.start && edge.end;

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        {head}
        <div className="hidden items-center gap-3 sm:flex">
          {fits ? null : (
            <>
              <button type="button" className={btn} onClick={() => go(-1)} disabled={edge.start} aria-label={labels.prev}>
                <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
              </button>
              <button type="button" className={btn} onClick={() => go(1)} disabled={edge.end} aria-label={labels.next}>
                <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
              </button>
            </>
          )}
          {more}
        </div>
      </div>
      {/* scroll-px keeps the 16px gutter when snapping to the first card on phones. `relative` makes the scroller the
          containing block of the cards' absolutely positioned sr-only labels, which otherwise escape the overflow clip
          and widen the whole page (855px of horizontal scroll at 1440). */}
      <div
        ref={ref}
        onScroll={update}
        role="region"
        aria-label={labels.region}
        tabIndex={0}
        className="no-scrollbar relative -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:scroll-px-0 sm:px-0"
      >
        {children}
      </div>
    </>
  );
}
