"use client";

/**
 * kitchen-02 hero slider track + dots. The slides stay server-rendered (passed as children); this only adds
 * dot buttons that scroll the track horizontally (a plain `#slide` anchor also scrolled the whole page down
 * under the sticky header) and marks the visible slide.
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export function SlideTrack({ count, labels, children }: { count: number; labels: string[]; children: React.ReactNode }) {
  const track = React.useRef<HTMLDivElement>(null);
  const [active, setActive] = React.useState(0);

  const onScroll = () => {
    const el = track.current;
    if (!el || !el.clientWidth) return;
    // scrollLeft is negative in RTL; the magnitude is what matters
    setActive(Math.min(count - 1, Math.round(Math.abs(el.scrollLeft) / el.clientWidth)));
  };

  const go = (i: number) => {
    const slide = track.current?.children[i] as HTMLElement | undefined;
    slide?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
  };

  return (
    <>
      <div ref={track} onScroll={onScroll} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto scroll-smooth rounded-[var(--t-radius)]">
        {children}
      </div>
      {count > 1 ? (
        <div className="mt-3 flex justify-center gap-2">
          {labels.map((label, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              aria-label={label}
              aria-current={i === active ? "true" : undefined}
              className={cn("h-2.5 rounded-full transition-all", i === active ? "w-6 bg-t-primary" : "w-2.5 bg-t-fg/25 hover:bg-t-primary/60")}
            />
          ))}
        </div>
      ) : null}
    </>
  );
}
