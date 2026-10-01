"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Horizontal snap row for the packages carousel with previous/next buttons.
 * On desktop a mouse cannot swipe, so without buttons the cards past the container edge were unreachable
 * (only shift+wheel scrolled). The buttons scroll by one card and work in RTL too (scrollLeft runs negative
 * there, so "next" scrolls towards the left). They are disabled at either end.
 */
export function SnapRow({
  children,
  className,
  prevLabel,
  nextLabel,
  rtl: rtlInitial = false,
}: {
  children: React.ReactNode;
  className?: string;
  prevLabel: string;
  nextLabel: string;
  /** Page direction from the server, so the edge fade is on the correct side before hydration. */
  rtl?: boolean;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [edges, setEdges] = React.useState({ start: true, end: false, rtl: rtlInitial });

  const update = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const pos = Math.abs(el.scrollLeft);
    const max = el.scrollWidth - el.clientWidth;
    const rtl = getComputedStyle(el).direction === "rtl";
    setEdges((prev) => {
      const next = { start: pos <= 2, end: pos >= max - 2, rtl };
      return prev.start === next.start && prev.end === next.end && prev.rtl === next.rtl ? prev : next;
    });
  }, []);

  React.useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  const go = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const step = (card?.offsetWidth ?? 320) + 20;
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollBy({ left: dir * step * (rtl ? -1 : 1), behavior: "smooth" });
  };

  const btn =
    "flex size-10 items-center justify-center rounded-full border border-t-border bg-t-card text-t-primary shadow-sm transition hover:border-t-primary hover:bg-t-primary hover:text-t-primary-fg disabled:pointer-events-none disabled:opacity-40";

  // Fade the edge(s) that still have cards behind them: the peeking card was cut hard at the container line,
  // mid-title ("Dubai City Break – 4 D") with half a "View package" link. The fade reads as "more this way".
  const FADE = "48px";
  const fadeStart = !edges.start;
  const fadeEnd = !edges.end;
  const mask =
    fadeStart || fadeEnd
      ? `linear-gradient(to ${edges.rtl ? "left" : "right"}, ${fadeStart ? "transparent" : "#000"} 0, #000 ${fadeStart ? FADE : "0px"}, #000 calc(100% - ${fadeEnd ? FADE : "0px"}), ${fadeEnd ? "transparent" : "#000"} 100%)`
      : undefined;

  return (
    <div>
      <div ref={ref} className={className} style={mask ? { WebkitMaskImage: mask, maskImage: mask } : undefined}>
        {children}
      </div>
      {edges.start && edges.end ? null : (
        <div className="mt-4 hidden justify-end gap-2 sm:flex">
          <button type="button" className={btn} onClick={() => go(-1)} disabled={edges.start} aria-label={prevLabel}>
            <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
          </button>
          <button type="button" className={btn} onClick={() => go(1)} disabled={edges.end} aria-label={nextLabel}>
            <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
