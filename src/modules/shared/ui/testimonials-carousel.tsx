"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ls, t, ui, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { TestimonialCard, type TestimonialItem } from "./testimonial-card";

export type { TestimonialItem } from "./testimonial-card";

const cs = {
  previous: ls("Previous testimonial", "پچھلا تاثر"),
  next: ls("Next testimonial", "اگلا تاثر"),
  goTo: ls("Go to testimonial", "تاثر پر جائیں"),
  ofN: ls("of", "از"),
} as const;

function isRtl(el: HTMLElement): boolean {
  return getComputedStyle(el).direction === "rtl";
}

/** True when the visitor's OS asks for reduced motion (false during SSR / first paint). */
export function usePrefersReducedMotion(): boolean {
  const subscribe = React.useCallback((cb: () => void) => {
    if (typeof window === "undefined" || !window.matchMedia) return () => undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
  }, []);
  return React.useSyncExternalStore(
    subscribe,
    () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false),
    () => false,
  );
}

/**
 * Scroll-snap carousel with arrows, dots and auto-advance.
 * a11y: `aria-roledescription="carousel"`, slides labelled "n of N", the track is `aria-live="polite"` while
 * rotation is paused (hover / focus / reduced motion / single slide) and `off` while auto-advancing, so
 * screen readers are not interrupted every few seconds. `prefers-reduced-motion` disables auto-advance and
 * smooth scrolling.
 */
export function TestimonialsCarousel({ items, light, lang = "en", autoMs = 6000 }: { items: TestimonialItem[]; light?: boolean; lang?: Lang; autoMs?: number }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const autoplay = !paused && !reducedMotion && items.length > 1 && autoMs > 0;

  const goTo = React.useCallback(
    (i: number) => {
      const el = ref.current;
      if (!el) return;
      const n = items.length;
      const next = ((i % n) + n) % n;
      const child = el.children[next] as HTMLElement | undefined;
      if (child) {
        // Align the slide's start edge with the track's start edge via rect deltas: works in LTR and RTL (RTL
        // scrollLeft runs 0 → negative and offsetLeft is not mirrored). Slides that cannot reach the start (the
        // last ones) stop at the scroll end; `onScroll` keeps such a requested index.
        const c = child.getBoundingClientRect();
        const b = el.getBoundingClientRect();
        const left = isRtl(el) ? c.right - b.right : c.left - b.left;
        el.scrollBy({ left, behavior: reducedMotion ? "auto" : "smooth" });
      }
      setIndex(next);
    },
    [items.length, reducedMotion],
  );

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => {
      // Active slide = the one whose start edge is nearest the track's start edge (direction-aware; slides are
      // snap-start). The old centre test picked slide 2 at rest on load (three cards per view at lg) and the
      // wrong end in Urdu, so autoplay advanced from the wrong index.
      const rtl = isRtl(el);
      const b = el.getBoundingClientRect();
      const start = rtl ? b.right : b.left;
      let best = -1;
      let dist = Infinity;
      Array.from(el.children).forEach((k, i) => {
        const r = k.getBoundingClientRect();
        const d = Math.abs((rtl ? r.right : r.left) - start);
        if (d < dist) {
          dist = d;
          best = i;
        }
      });
      if (best < 0) return;
      // At the scroll end the last slides cannot reach the start edge: keep a later index the visitor (or
      // autoplay) asked for instead of snapping the dot back to the first slide that does.
      const atEnd = Math.abs(el.scrollLeft) >= el.scrollWidth - el.clientWidth - 2;
      setIndex((prev) => (atEnd && prev > best ? prev : best));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    if (!autoplay) return;
    const id = window.setInterval(() => goTo(index + 1), autoMs);
    return () => window.clearInterval(id);
  }, [autoplay, index, autoMs, goTo]);

  // Also pause while the tab is hidden so the visitor does not come back to a jumped carousel.
  React.useEffect(() => {
    const onVis = () => setPaused((p) => (document.visibilityState === "hidden" ? true : p));
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  if (!items.length) return null;
  const arrow = cn("t-card flex size-10 items-center justify-center transition hover:bg-t-muted disabled:opacity-40", light && "border-white/20 bg-white/5 text-t-dark-fg hover:bg-white/10");
  return (
    <div className="relative" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      {/* tabIndex: a scrollable region must be reachable by keyboard (axe scrollable-region-focusable) so the slides
          can be scrolled with the arrow keys; focusing it also pauses auto-advance. The ring is the global
          `[tabindex]:focus-visible` outline. */}
      <div
        ref={ref}
        tabIndex={0}
        className={cn("flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", !reducedMotion && "scroll-smooth")}
        role="region"
        aria-roledescription="carousel"
        aria-label={t(ui.testimonials, lang)}
        aria-live={autoplay ? "off" : "polite"}
      >
        {items.map((it, i) => (
          <div
            key={it.id}
            className="flex w-[88%] shrink-0 snap-start sm:w-[60%] lg:w-[calc((100%-2.5rem)/3)]"
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} ${t(cs.ofN, lang)} ${items.length}`}
          >
            <TestimonialCard item={it} light={light} lang={lang} className="w-full" />
          </div>
        ))}
      </div>
      {items.length > 1 ? (
        <div className="mt-5 flex items-center justify-center gap-4">
          <button type="button" onClick={() => goTo(index - 1)} className={arrow} aria-label={t(cs.previous, lang)}>
            <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
          </button>
          {/* each dot is a 24×24 target (WCAG 2.5.8) with the small visual dot centred inside; no gap needed.
              Inactive dots reach 3:1 (WCAG 1.4.11; `bg-t-border` was ~1.2:1 on the muted band): muted text at 80% is
              ≥3.1:1 on every catalogue page, muted band and card, white at 50% ≥3.2:1 on every `--t-dark` band
              (tests/unit/shared-blocks-c3.test.ts). */}
          <div className="flex items-center" role="tablist" aria-label={t(ui.testimonials, lang)}>
            {items.map((_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`${t(cs.goTo, lang)} ${i + 1}`}
                onClick={() => goTo(i)}
                className={cn("flex h-6 min-w-6 items-center justify-center", "before:block before:h-2 before:rounded-full before:transition-all", i === index ? cn("before:w-6", light ? "before:bg-t-accent" : "before:bg-t-primary") : cn("before:w-2", light ? "before:bg-white/50" : "before:bg-t-muted-fg/80"))}
              />
            ))}
          </div>
          <button type="button" onClick={() => goTo(index + 1)} className={arrow} aria-label={t(cs.next, lang)}>
            <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
