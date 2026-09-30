"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Img } from "@/templates/ui";
import { t, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { fmt, sui } from "./strings";

/** The main frame follows the photo's own shape between 3:4 and 3:2, so portrait and landscape shots fill it without bars. */
const MIN_RATIO = 3 / 4;
const MAX_RATIO = 3 / 2;

/** Main image + thumbnail strip with keyboard-accessible prev/next (mirrored on Urdu pages). */
export function ProductGallery({ images, alt, lang = "en", className }: { images: string[]; alt: string; lang?: Lang; className?: string }) {
  const list = React.useMemo(() => Array.from(new Set(images.filter(Boolean))), [images]);
  const [index, setIndex] = React.useState(0);
  const [ratios, setRatios] = React.useState<Record<string, number>>({});
  const safeIndex = Math.min(index, Math.max(0, list.length - 1));
  const current = list[safeIndex];
  const ratio = current ? ratios[current] : undefined;

  const go = (dir: -1 | 1) => setIndex((i) => (list.length ? (i + dir + list.length) % list.length : 0));

  const frame = React.useRef<HTMLDivElement>(null);

  const measure = React.useCallback(
    (img: HTMLImageElement | null | undefined) => {
      if (!current || !img || !img.naturalWidth || !img.naturalHeight) return;
      const r = Math.min(MAX_RATIO, Math.max(MIN_RATIO, img.naturalWidth / img.naturalHeight));
      setRatios((m) => (m[current] === r ? m : { ...m, [current]: r }));
    },
    [current],
  );

  // the first photo usually finishes loading before hydration, when React's onLoad is not attached yet
  React.useEffect(() => {
    const img = frame.current?.querySelector<HTMLImageElement>("img[data-main]");
    if (img?.complete) measure(img);
  }, [measure]);

  return (
    <div className={cn("space-y-3", className)}>
      <div ref={frame} className="relative overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-muted" style={{ aspectRatio: ratio ?? 1 }}>
        {/* a blurred cover copy fills any sliver left when a photo is wider than 3:2 or taller than 3:4 */}
        {current ? <Img src={current} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-2xl" /> : null}
        <Img key={current} src={current} alt={alt} data-main="" onLoad={(e) => measure(e.currentTarget)} className="relative h-full w-full object-contain" loading="eager" />
        {list.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={t(sui.prevImage, lang)}
              className="absolute start-2 top-1/2 -translate-y-1/2 rounded-full bg-t-card/90 p-2 shadow hover:bg-t-card"
            >
              <ChevronLeft className="size-5 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={t(sui.nextImage, lang)}
              className="absolute end-2 top-1/2 -translate-y-1/2 rounded-full bg-t-card/90 p-2 shadow hover:bg-t-card"
            >
              <ChevronRight className="size-5 rtl:rotate-180" />
            </button>
          </>
        ) : null}
      </div>
      {list.length > 1 ? (
        <div className="no-scrollbar flex gap-2 overflow-x-auto" role="tablist" aria-label={t(sui.productImages, lang)}>
          {list.map((src, i) => (
            <button
              key={src}
              type="button"
              role="tab"
              aria-selected={i === safeIndex}
              aria-label={fmt(t(sui.imageN, lang), { n: i + 1 })}
              onClick={() => setIndex(i)}
              className={cn(
                "size-16 shrink-0 overflow-hidden rounded-[var(--t-radius)] border-2 bg-t-muted transition sm:size-20",
                i === safeIndex ? "border-t-primary" : "border-transparent hover:border-t-border",
              )}
            >
              <Img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
