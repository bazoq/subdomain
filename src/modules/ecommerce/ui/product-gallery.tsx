"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { Img } from "@/templates/ui/image";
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

/**
 * Zoom and prev/next buttons on the photo follow the theme corners: discs on rounded themes, squares on radius-none
 * ones (clothing-02). The lightbox buttons on black stay round.
 */
const DISC = "rounded-[calc(var(--t-radius,9999px)*1000)]";

/** A horizontal swipe at least this long (px), and clearly more horizontal than vertical, changes the photo. */
const SWIPE_MIN = 40;
/** Magnification of the zoom view when the photo is tapped / clicked. */
const MAGNIFY = 2.5;

/**
 * Touch swipe → previous / next photo. The finger moving toward the reading start shows the next photo (to the left
 * on English pages, to the right on Urdu pages). Two fingers (pinch) never count as a swipe.
 */
function useSwipe(onSwipe: (dir: -1 | 1) => void, rtl: boolean, disabled = false) {
  const start = React.useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart(e: React.TouchEvent) {
      const p = e.touches[0];
      start.current = !disabled && e.touches.length === 1 && p ? { x: p.clientX, y: p.clientY } : null;
    },
    onTouchEnd(e: React.TouchEvent) {
      const s = start.current;
      start.current = null;
      const p = e.changedTouches[0];
      if (!s || !p || disabled) return;
      const dx = p.clientX - s.x;
      const dy = p.clientY - s.y;
      if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      onSwipe((rtl ? dx > 0 : dx < 0) ? 1 : -1);
    },
  };
}

/**
 * Main image + thumbnail strip with keyboard-accessible prev/next (mirrored on Urdu pages), touch swipe, and a
 * full-screen zoom view (native modal <dialog>: Esc closes it, the page behind is inert, focus returns to the
 * "Enlarge" button) where a tap / click magnifies the photo at that point and moving the pointer pans it.
 */
export function ProductGallery({ images, alt, lang = "en", className }: { images: string[]; alt: string; lang?: Lang; className?: string }) {
  const list = React.useMemo(() => Array.from(new Set(images.filter(Boolean))), [images]);
  const [index, setIndex] = React.useState(0);
  /** per photo: the frame ratio (clamped) and whether the photo may be cropped to fill it */
  const [ratios, setRatios] = React.useState<Record<string, { frame: number; cover: boolean }>>({});
  const safeIndex = Math.min(index, Math.max(0, list.length - 1));
  const current = list[safeIndex];
  const shape = current ? ratios[current] : undefined;

  const go = React.useCallback((dir: -1 | 1) => setIndex((i) => (list.length ? (i + dir + list.length) % list.length : 0)), [list.length]);
  const rtl = lang === "ur";
  const many = list.length > 1;

  // zoom view
  const dialog = React.useRef<HTMLDialogElement>(null);
  const zoomButton = React.useRef<HTMLButtonElement>(null);
  const [zoomOpen, setZoomOpen] = React.useState(false);
  /** magnified at this point of the photo (percent), or not magnified */
  const [focus, setFocus] = React.useState<{ x: number; y: number } | null>(null);
  const openZoom = () => {
    if (!current || !dialog.current) return;
    setFocus(null);
    setZoomOpen(true);
    dialog.current.showModal();
    // the page behind must not scroll under the full-screen view
    document.documentElement.style.overflow = "hidden";
  };
  const onZoomClosed = () => {
    setZoomOpen(false);
    setFocus(null);
    document.documentElement.style.overflow = "";
    zoomButton.current?.focus();
  };
  React.useEffect(
    () => () => {
      document.documentElement.style.overflow = "";
    },
    [],
  );
  const point = (el: HTMLElement, x: number, y: number) => {
    const r = el.getBoundingClientRect();
    const clamp = (v: number) => Math.min(100, Math.max(0, v));
    return { x: clamp(((x - r.left) / r.width) * 100), y: clamp(((y - r.top) / r.height) * 100) };
  };
  const step = (dir: -1 | 1) => {
    setFocus(null);
    go(dir);
  };
  const frameSwipe = useSwipe(go, rtl, !many);
  const zoomSwipe = useSwipe(step, rtl, !many || focus !== null);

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
      <div ref={frame} {...frameSwipe} className="relative overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-muted" style={{ aspectRatio: shape?.frame ?? 1 }}>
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
          onClick={current ? openZoom : undefined}
          className={cn("relative h-full w-full", current && "cursor-zoom-in", shape && !shape.cover ? "object-contain" : "object-cover")}
        />
        {current ? (
          <button
            ref={zoomButton}
            type="button"
            onClick={openZoom}
            aria-label={t(sui.zoomImage, lang)}
            aria-haspopup="dialog"
            className={cn("absolute end-2 top-2 bg-t-card/90 p-2 shadow hover:bg-t-card", DISC)}
          >
            <Maximize2 className="size-5" />
          </button>
        ) : null}
        {many ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={t(sui.prevImage, lang)}
              className={cn("absolute start-2 top-1/2 -translate-y-1/2 bg-t-card/90 p-2 shadow hover:bg-t-card", DISC)}
            >
              <ChevronLeft className="size-5 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={t(sui.nextImage, lang)}
              className={cn("absolute end-2 top-1/2 -translate-y-1/2 bg-t-card/90 p-2 shadow hover:bg-t-card", DISC)}
            >
              <ChevronRight className="size-5 rtl:rotate-180" />
            </button>
          </>
        ) : null}
      </div>
      {many ? (
        <div className="no-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label={t(sui.productImages, lang)}>
          {list.map((src, i) => (
            <button
              key={src}
              type="button"
              aria-current={i === safeIndex ? "true" : undefined}
              aria-label={fmt(t(sui.imageOf, lang), { n: i + 1, total: list.length })}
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

      <dialog
        ref={dialog}
        aria-label={alt}
        onClose={onZoomClosed}
        onKeyDown={(e) => {
          if (!many || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
          e.preventDefault();
          step((e.key === "ArrowRight") !== rtl ? 1 : -1);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-black p-0 text-white backdrop:bg-black"
      >
        <div {...zoomSwipe} className="relative flex h-full w-full items-center justify-center">
          {zoomOpen && current ? (
            <Img
              key={current}
              src={current}
              alt={alt}
              sizes="100vw"
              onClick={(e) => {
                const at = point(e.currentTarget, e.clientX, e.clientY);
                setFocus((f) => (f ? null : at));
              }}
              onMouseMove={(e) => {
                if (focus) setFocus(point(e.currentTarget, e.clientX, e.clientY));
              }}
              onTouchMove={(e) => {
                const p = e.touches[0];
                if (focus && p && e.touches.length === 1) setFocus(point(e.currentTarget, p.clientX, p.clientY));
              }}
              style={focus ? { transform: `scale(${MAGNIFY})`, transformOrigin: `${focus.x}% ${focus.y}%` } : undefined}
              className={cn("h-full w-full touch-pinch-zoom object-contain transition-transform duration-200 motion-reduce:transition-none", focus ? "cursor-zoom-out" : "cursor-zoom-in")}
            />
          ) : null}
          {/* the bar lets taps through to the photo below it; only its Close button takes them */}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-3 bg-gradient-to-b from-black/60 to-transparent p-3">
            <p className="text-sm tabular-nums" aria-live="polite">
              {many ? fmt(t(sui.imageOf, lang), { n: safeIndex + 1, total: list.length }) : null}
            </p>
            <button type="button" onClick={() => dialog.current?.close()} aria-label={t(sui.closeImage, lang)} className="pointer-events-auto rounded-full bg-white/15 p-2.5 hover:bg-white/25">
              <X className="size-5" />
            </button>
          </div>
          {many ? (
            <>
              <button type="button" onClick={() => step(-1)} aria-label={t(sui.prevImage, lang)} className="absolute start-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 hover:bg-white/25">
                <ChevronLeft className="size-6 rtl:rotate-180" />
              </button>
              <button type="button" onClick={() => step(1)} aria-label={t(sui.nextImage, lang)} className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 hover:bg-white/25">
                <ChevronRight className="size-6 rtl:rotate-180" />
              </button>
            </>
          ) : null}
          <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-3 text-center text-xs text-white/80">{t(sui.zoomIn, lang)}</p>
        </div>
      </dialog>
    </div>
  );
}
