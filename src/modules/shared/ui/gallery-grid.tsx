"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { ls, t, ui, type Lang } from "@/lib/i18n";
import { cn, safeImageSrc } from "@/lib/utils";
import { gridClassOverrides, gridSizes, responsiveSrcSet, restylesImageBox } from "@/lib/responsive-image";

export type GalleryImage = { id: string; src: string; caption: string };

const gs = {
  openImage: ls("Open image", "تصویر کھولیں"),
  photo: ls("photo", "تصویر"),
  viewer: ls("Image viewer", "تصویر دیکھیں"),
  close: ls("Close", "بند کریں"),
  previous: ls("Previous image", "پچھلی تصویر"),
  next: ls("Next image", "اگلی تصویر"),
  ofN: ls("of", "از"),
  photos: ls("Photos", "تصاویر"),
} as const;

/**
 * Name of a gallery photo: its caption, else "<gallery title> – photo N" / "<title> – تصویر N" when the caller passes
 * the section title, else "Open image N" / "تصویر کھولیں N" (uncaptioned portfolio photos were all "Open image 1…8").
 */
export function galleryPhotoName(caption: string, index: number, lang: Lang, label?: string): string {
  if (caption) return caption;
  const title = label?.trim();
  return title ? `${title} – ${t(gs.photo, lang)} ${index + 1}` : `${t(gs.openImage, lang)} ${index + 1}`;
}

/**
 * Tile photo `sizes`: a strip slide (w-64 sm:w-80), else one of 2 columns on phones and `columns` from md (gap-3),
 * with the columns, gaps and max width the caller's own `className` sets on the grid (`grid-cols-3`, `max-w-md` …).
 */
export function galleryTileSizes(variant: "grid" | "masonry" | "strip", columns: 2 | 3 | 4, className?: string): string {
  if (variant === "strip") return "(min-width: 640px) 320px, 256px";
  // `columns` 2 is a plain grid-cols-2 (no md step), so a caller's `grid-cols-1` holds at every width
  return gridSizes({ base: 2, md: columns === 2 ? undefined : columns, gap: 12, gapSm: 12, ...(variant === "grid" ? gridClassOverrides(className) : {}) });
}

/**
 * Image grid with a dependency-free lightbox (keyboard: Esc / arrows).
 * a11y: every tile is a labelled button, the lightbox is a modal dialog that takes focus on open and gives it
 * back on close, the "n of N" counter is `aria-live="polite"`, and the `strip` variant is announced as a carousel.
 */
export function GalleryGrid({
  items,
  variant = "grid",
  columns = 3,
  lang = "en",
  className,
  rounded = true,
  legacyMasonry = false,
  label,
  sizes,
  cropTiles = true,
}: {
  items: GalleryImage[];
  variant?: "grid" | "masonry" | "strip";
  columns?: 2 | 3 | 4;
  lang?: Lang;
  className?: string;
  rounded?: boolean;
  /** masonry: keep the old CSS-columns layout with natural photo heights (callers that restyle its columns or images) */
  legacyMasonry?: boolean;
  /** the gallery's title (section heading): names uncaptioned photos "<label> – photo N" (see galleryPhotoName) */
  label?: string;
  /** tile photo `sizes`, for callers whose styles change the columns where `className` cannot show it (default: `galleryTileSizes`) */
  sizes?: string;
  /**
   * Crop CDN photos to their tile box (grid squares, 4:3 strip slides, the masonry tile ratios). Pass false when the
   * caller restyles the tiles' aspect from outside; classes in `className` that do are detected (`restylesImageBox`).
   */
  cropTiles?: boolean;
}) {
  const [active, setActive] = React.useState<number | null>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const openerRef = React.useRef<HTMLElement | null>(null);
  const close = React.useCallback(() => setActive(null), []);
  const step = React.useCallback(
    (d: -1 | 1) => setActive((i) => (i == null ? i : (i + d + items.length) % items.length)),
    [items.length],
  );

  React.useEffect(() => {
    if (active == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      openerRef.current?.focus();
    };
  }, [active, close, step]);

  if (!items.length) return null;
  const r = rounded ? "rounded-[var(--t-radius)]" : "";
  const colCls = columns === 2 ? "grid-cols-2" : columns === 4 ? "grid-cols-2 md:grid-cols-4" : "grid-cols-2 md:grid-cols-3";
  // CDN photos (Unsplash) load a right-sized candidate, cropped to the tile box where it has a fixed ratio
  const tileSizes = sizes ?? galleryTileSizes(variant, columns, className);
  const crop = cropTiles && !restylesImageBox(className);
  const tile = (img: GalleryImage, i: number, extra?: string, style?: React.CSSProperties, ratio?: number) => {
    const src = safeImageSrc(img.src) ?? undefined;
    const srcSet = responsiveSrcSet(src, { ratio: crop ? ratio : undefined });
    return (
      <button
        key={img.id}
        type="button"
        style={style}
        onClick={(e) => {
          openerRef.current = e.currentTarget;
          setActive(i);
        }}
        className={cn("group relative block w-full overflow-hidden bg-t-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-t-primary", r, extra)}
        aria-label={galleryPhotoName(img.caption, i, lang, label)}
        aria-haspopup="dialog"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} srcSet={srcSet} sizes={srcSet ? tileSizes : undefined} alt="" loading="lazy" decoding="async" className={cn("h-full w-full object-cover transition duration-500 group-hover:scale-105", variant === "masonry" && (legacyMasonry ? "h-auto" : "absolute inset-0"))} />
        <span className="absolute inset-0 flex items-end bg-gradient-to-t from-black/60 to-transparent p-3 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true">
          <span className="flex w-full items-center justify-between text-xs font-medium text-white">
            <span className="line-clamp-1">{img.caption}</span>
            <ZoomIn className="size-4 shrink-0" />
          </span>
        </span>
      </button>
    );
  };

  /**
   * Masonry as `n` flex columns filled round-robin (reading order stays row by row). Tiles alternate tall 4:5 and
   * square in a checkerboard, so each column mixes heights and a tile reserves its box (grey placeholder) before
   * its photo loads instead of collapsing to 0px. When the count does not divide by `n`, the short columns (one
   * tile fewer) scale all their tiles taller so they cover the same height as the full columns, instead of the last
   * tile stretching into a tall sliver. The last tile of every column still grows by the small remainder (one gap,
   * the square vs 4:5 mix), so the columns end level. Photos are object-cover in their box.
   */
  const masonry = (n: number, display: string) => {
    const cols = Array.from({ length: Math.min(n, items.length) }, (_, c) =>
      items.map((img, i) => ({ img, i, h: (Math.floor(i / n) + c) % 2 ? 1 : 1.25 })).filter(({ i }) => i % n === c),
    );
    const sum = (col: { h: number }[]) => col.reduce((a, x) => a + x.h, 0);
    const maxLen = Math.max(...cols.map((col) => col.length));
    const target = Math.max(...cols.map(sum));
    return (
      <div className={cn(display, "items-stretch gap-3")}>
        {cols.map((col, c) => {
          const scale = col.length < maxLen ? target / sum(col) : 1;
          return (
            <div key={c} className="flex min-w-0 flex-1 flex-col gap-3">
              {col.map(({ img, i, h }, k) =>
                tile(
                  img,
                  i,
                  cn(scale === 1 && (h === 1 ? "aspect-square" : "aspect-[4/5]"), k === col.length - 1 && "flex-1"),
                  scale === 1 ? undefined : { aspectRatio: `1 / ${+(h * scale).toFixed(3)}` },
                  // the last tile grows (flex-1) to level the columns: its box has no fixed ratio, so no crop
                  k === col.length - 1 ? undefined : 1 / +(h * scale).toFixed(3),
                ),
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {variant === "masonry" && legacyMasonry ? (
        <div className={cn("gap-3 space-y-3", columns === 2 ? "columns-2" : columns === 4 ? "columns-2 md:columns-4" : "columns-2 md:columns-3", className)}>
          {items.map((img, i) => (
            <div key={img.id} className="break-inside-avoid">
              {tile(img, i)}
            </div>
          ))}
        </div>
      ) : variant === "masonry" ? (
        // 2 columns on phones, `columns` from md up (one layout per step; the hidden one's lazy images never load)
        <div className={className}>
          {masonry(2, columns === 2 ? "flex" : "flex md:hidden")}
          {columns === 2 ? null : masonry(columns, "hidden md:flex")}
        </div>
      ) : variant === "strip" ? (
        <div className={cn("flex snap-x gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]", className)} role="region" aria-roledescription="carousel" aria-label={t(ui.gallery, lang)}>
          {items.map((img, i) => (
            <div key={img.id} role="group" aria-roledescription="slide" aria-label={`${i + 1} ${t(gs.ofN, lang)} ${items.length}`} className="shrink-0 snap-start">
              {tile(img, i, "aspect-[4/3] w-64 sm:w-80", undefined, 4 / 3)}
            </div>
          ))}
        </div>
      ) : (
        <div className={cn("grid gap-3", colCls, className)}>{items.map((img, i) => tile(img, i, "aspect-square", undefined, 1))}</div>
      )}

      {active != null ? (
        <div className="fixed inset-0 z-[90] flex flex-col bg-black/95 text-white" role="dialog" aria-modal="true" aria-label={t(gs.viewer, lang)} onClick={close}>
          <div className="flex items-center justify-between p-4">
            <span className="text-sm opacity-80" aria-live="polite" aria-atomic="true">
              {active + 1} {t(gs.ofN, lang)} {items.length}
              {items[active].caption ? <span className="sr-only">: {items[active].caption}</span> : null}
            </span>
            <button ref={closeRef} type="button" onClick={close} className="flex size-11 items-center justify-center rounded-full hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white" aria-label={t(gs.close, lang)}>
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-4 pb-4" onClick={(e) => e.stopPropagation()}>
            {items.length > 1 ? (
              <button
                type="button"
                onClick={() => step(-1)}
                className="absolute left-2 top-1/2 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:left-6"
                aria-label={t(gs.previous, lang)}
              >
                <ChevronLeft className="size-6" aria-hidden="true" />
              </button>
            ) : null}
            <figure className="flex max-h-full max-w-5xl flex-col items-center">
              {/* the photo is the dialog's content: an uncaptioned one is named like its tile (with a title) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={items[active].src} alt={items[active].caption || (label?.trim() ? galleryPhotoName("", active, lang, label) : "")} className="max-h-[75vh] w-auto max-w-full object-contain" />
              {items[active].caption ? <figcaption className="mt-3 text-center text-sm opacity-90">{items[active].caption}</figcaption> : null}
            </figure>
            {items.length > 1 ? (
              <button
                type="button"
                onClick={() => step(1)}
                className="absolute right-2 top-1/2 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-6"
                aria-label={t(gs.next, lang)}
              >
                <ChevronRight className="size-6" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
