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
/** Photos outside that range are cropped to fill the frame when that cuts off at most this share (a 2:3 shot in 3:4 loses 11%). */
const MAX_CROP = 0.2;

/**
 * Rendered width of the main photo: the left half of the PDP's `lg:grid-cols-2 lg:gap-12` split inside `.t-container`,
 * the full container width below lg. The frame follows the photo's ratio, so the width alone decides the candidate.
 */
const MAIN_SIZES = "(min-width: 1280px) 584px, (min-width: 1024px) calc(50vw - 56px), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)";
/** Thumbnails: `size-16 sm:size-20` square buttons (2px border). */
const THUMB_SIZES = "(min-width: 640px) 76px, 60px";

/** Main image + thumbnail strip with keyboard-accessible prev/next (mirrored on Urdu pages). */
export function ProductGallery({ images, alt, lang = "en", className }: { images: string[]; alt: string; lang?: Lang; className?: string }) {
  const list = React.useMemo(() => Array.from(new Set(images.filter(Boolean))), [images]);
  const [index, setIndex] = React.useState(0);
  /** per photo: the frame ratio (clamped) and whether the photo may be cropped to fill it */
  const [ratios, setRatios] = React.useState<Record<string, { frame: number; cover: boolean }>>({});
  const safeIndex = Math.min(index, Math.max(0, list.length - 1));
  const current = list[safeIndex];
  const shape = current ? ratios[current] : undefined;

  const go = (dir: -1 | 1) => setIndex((i) => (list.length ? (i + dir + list.length) % list.length : 0));

  const frame = React.useRef<HTMLDivElement>(null);

  const measure = React.useCallback(
    (img: HTMLImageElement | null | undefined) => {
      if (!current || !img || !img.naturalWidth || !img.naturalHeight) return;
      const natural = img.naturalWidth / img.naturalHeight;
      const frame = Math.min(MAX_RATIO, Math.max(MIN_RATIO, natural));
      // the share of the photo a cover fit would cut off (0 when the photo fits the frame exactly)
      const cut = 1 - Math.min(natural, frame) / Math.max(natural, frame);
      const cover = cut <= MAX_CROP;
      setRatios((m) => (m[current]?.frame === frame && m[current]?.cover === cover ? m : { ...m, [current]: { frame, cover } }));
    },
    [current],
  );

  // Hydration attaches the <img> load listener before the gallery is committed and yields to the browser in between,
  // so a cached photo can fire onLoad on a not-yet-mounted component ("Can't perform a React state update on a
  // component that hasn't mounted yet" in dev, UR PDP). Loads before mount are skipped; the effect below measures them.
  const mounted = React.useRef(false);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // the first photo usually finishes loading before hydration, when React's onLoad is not attached yet
  React.useEffect(() => {
    const img = frame.current?.querySelector<HTMLImageElement>("img[data-main]");
    if (img?.complete) measure(img);
  }, [measure]);

  return (
    <div className={cn("space-y-3", className)}>
      <div ref={frame} className="relative overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-muted" style={{ aspectRatio: shape?.frame ?? 1 }}>
        {/* a blurred cover copy fills the sides when a very tall or very wide photo is shown whole */}
        {/* heavily blurred, so a small candidate is enough */}
        {current && shape && !shape.cover ? <Img src={current} alt="" aria-hidden="true" sizes="160px" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-2xl" /> : null}
        {/* cover until measured (and for photos close to the frame, e.g. 2:3 in 3:4), so the frame never shows bars.
            The first photo is the page's LCP image (high priority); later ones load when picked. */}
        <Img
          key={current}
          src={current}
          alt={alt}
          data-main=""
          onLoad={(e) => {
            if (mounted.current) measure(e.currentTarget);
          }}
          sizes={MAIN_SIZES}
          priority={safeIndex === 0}
          loading="eager"
          className={cn("relative h-full w-full", shape && !shape.cover ? "object-contain" : "object-cover")}
        />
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
              <Img src={src} alt="" sizes={THUMB_SIZES} crop={1} width={80} height={80} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
