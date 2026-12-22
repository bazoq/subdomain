"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, ImageIcon, X } from "lucide-react";
import { t, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { responsiveSrcSet } from "@/lib/responsive-image";
import { rs } from "../strings";

/*
 * Photo widths on the property page: the gallery fills the main column of `lg:grid-cols-[1fr_360px]` (gap-8) in
 * `.t-container` — 100vw - 32px / - 48px from sm, 100vw - 456px from lg, 824px from 1280. From md the cover takes 2/3
 * of it (`md:grid-cols-[2fr_1fr]`, gap-2) and the thumbnails the last third.
 */
const COVER_SIZES =
  "(min-width: 1280px) 544px, (min-width: 1024px) calc((100vw - 464px) * 2 / 3), (min-width: 768px) calc((100vw - 56px) * 2 / 3), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)";
/**
 * Thumbnails: 4 per row (4:3) below md; from md their boxes follow the cover's height, mostly portrait-ish, so a
 * landscape photo needs about the column's width (a lone thumbnail spans both rows: about 5/8 of the gallery).
 */
function thumbSizes(m: number): string {
  const md = (minus: number) => (m === 1 ? `calc((100vw - ${minus}px) * 5 / 8)` : `calc((100vw - ${minus}px) / 3)`);
  return `(min-width: 1280px) ${m === 1 ? 510 : 272}px, (min-width: 1024px) ${md(464)}, (min-width: 768px) ${md(56)}, (min-width: 640px) calc((100vw - 72px) / 4), calc((100vw - 56px) / 4)`;
}

/**
 * Cover photo + up to 4 thumbnails of the other photos, with a full-screen lightbox. Handles 0..n images.
 * The cover is always the first photo, so the thumbnails never repeat it; any click opens the lightbox there.
 * From md the thumbnail block is absolutely sized to the cover's height (it never makes the row taller) and fills
 * its area: 1 photo spans it, 2 stack, 3 put the first across the top, 4 make a 2×2.
 * `lang` localizes the buttons' accessible names, so Urdu pages announce them in Urdu.
 */
export function PropertyGallery({ images, alt, lang = "en", className }: { images: string[]; alt: string; lang?: Lang; className?: string }) {
  const showLabel = (k: number) => t(rs.showImage, lang).replace("{n}", String(k + 1));
  const [i, setI] = React.useState(0);
  const [open, setOpen] = React.useState(false);
  const n = images.length;
  const thumbs = images.slice(1, 5);
  const m = thumbs.length;
  const more = n - 1 - m; // photos beyond the thumbnails, shown as "+N" on the last one
  const show = (k: number) => {
    setI(k);
    setOpen(true);
  };
  const go = React.useCallback((d: number) => setI((x) => (n ? (x + d + n) % n : 0)), [n]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, go]);

  if (n === 0) {
    return (
      <div className={cn("flex aspect-[16/10] items-center justify-center rounded-[var(--t-radius)] bg-t-muted text-t-muted-fg", className)}>
        <ImageIcon className="size-10 opacity-40" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="grid gap-2 md:grid-cols-[2fr_1fr]">
        <button type="button" onClick={() => show(0)} className="group relative aspect-[16/10] overflow-hidden rounded-[var(--t-radius)] bg-t-muted" aria-label={t(rs.openGallery, lang)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[0]} srcSet={responsiveSrcSet(images[0], { ratio: 16 / 10 })} sizes={COVER_SIZES} alt={`${alt} — 1 / ${n}`} className="h-full w-full object-cover transition group-hover:scale-[1.02]" />
          <span dir="ltr" className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">
            1 / {n}
          </span>
        </button>
        {m > 0 ? (
          <div className="md:relative">
            <div className={cn("grid grid-cols-4 gap-2 md:absolute md:inset-0 md:grid-rows-2", m <= 2 ? "md:grid-cols-1" : "md:grid-cols-2")}>
              {thumbs.map((src, j) => {
                const k = j + 1;
                const last = j === m - 1 && more > 0;
                return (
                  <button
                    key={src + k}
                    type="button"
                    onClick={() => show(k)}
                    aria-label={showLabel(k)}
                    className={cn("relative aspect-[4/3] overflow-hidden rounded-[var(--t-radius)] bg-t-muted md:aspect-auto", m === 1 && "md:row-span-2", m === 3 && j === 0 && "md:col-span-2")}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} srcSet={responsiveSrcSet(src)} sizes={thumbSizes(m)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    {last ? <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-semibold text-white">+{more}</span> : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {open ? (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white" role="dialog" aria-modal="true" aria-label={t(rs.galleryPhotos, lang).replace("{title}", () => alt)}>
          <div className="flex items-center justify-between p-3">
            <span dir="ltr" className="text-sm">
              {i + 1} / {n}
            </span>
            <button type="button" onClick={() => setOpen(false)} aria-label={t(rs.closeGallery, lang)} className="rounded-full p-2 hover:bg-white/10">
              <X className="size-6" />
            </button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-12">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={images[i]} alt={`${alt} — ${i + 1} / ${n}`} className="max-h-full max-w-full object-contain" />
            {n > 1 ? (
              <>
                <button type="button" onClick={() => go(-1)} aria-label={t(rs.prevImage, lang)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 hover:bg-white/20">
                  <ChevronLeft className="size-6" />
                </button>
                <button type="button" onClick={() => go(1)} aria-label={t(rs.nextImage, lang)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 hover:bg-white/20">
                  <ChevronRight className="size-6" />
                </button>
              </>
            ) : null}
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto p-3">
            {images.map((src, k) => (
              <button key={src + k} type="button" onClick={() => setI(k)} aria-label={showLabel(k)} className={cn("h-14 w-20 shrink-0 overflow-hidden rounded border-2", k === i ? "border-white" : "border-transparent opacity-60 hover:opacity-100")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} srcSet={responsiveSrcSet(src, { ratio: 80 / 56 })} sizes="80px" alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
