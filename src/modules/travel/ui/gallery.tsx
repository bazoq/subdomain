"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, ImageIcon } from "lucide-react";
import { t, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { responsiveSrcSet } from "@/lib/responsive-image";
import { ts } from "../strings";

/** The 16:9 photo fills the main column of the package page (`lg:grid-cols-[1fr_360px]`, gap-8, in `.t-container`). */
const MAIN_SIZES = "(min-width: 1280px) 824px, (min-width: 1024px) calc(100vw - 456px), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)";

/**
 * Image step for an arrow key: the key pointing to the reading end goes forward (ArrowRight in English, ArrowLeft in
 * Urdu, where the "next" button sits on the left), the other one back; 0 for any other key.
 */
export function galleryKeyStep(key: string, rtl: boolean): -1 | 0 | 1 {
  if (key !== "ArrowLeft" && key !== "ArrowRight") return 0;
  return (key === "ArrowRight") !== rtl ? 1 : -1;
}

/**
 * Main image + thumbnail strip with keyboard arrows. Works with 0..n images. `lang` localizes the screen-reader
 * labels and mirrors the previous/next buttons in Urdu (previous on the right, next on the left).
 */
export function PackageGallery({ images, alt, lang = "en", className }: { images: string[]; alt: string; lang?: Lang; className?: string }) {
  const [i, setI] = React.useState(0);
  const n = images.length;
  const rtl = lang === "ur";
  const go = (d: number) => setI((x) => (n ? (x + d + n) % n : 0));
  if (n === 0) {
    return (
      <div className={cn("flex aspect-[16/9] items-center justify-center rounded-[var(--t-radius)] bg-t-muted text-t-muted-fg", className)}>
        <ImageIcon className="size-10 opacity-40" aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className={className}>
      <div
        className="group relative aspect-[16/9] overflow-hidden rounded-[var(--t-radius)] bg-t-muted"
        tabIndex={0}
        role="region"
        aria-label={t(ts.galleryOf, lang).replace("{title}", () => alt)}
        onKeyDown={(e) => {
          const d = n > 1 ? galleryKeyStep(e.key, rtl) : 0;
          if (d) go(d);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[i]} srcSet={responsiveSrcSet(images[i], { ratio: 16 / 9 })} sizes={MAIN_SIZES} alt={`${alt} — ${i + 1} / ${n}`} className="h-full w-full object-cover" />
        {n > 1 ? (
          <>
            <button type="button" onClick={() => go(-1)} aria-label={t(ts.prevImage, lang)} className="absolute start-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white opacity-0 transition group-hover:opacity-100 focus:opacity-100">
              <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label={t(ts.nextImage, lang)} className="absolute end-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white opacity-0 transition group-hover:opacity-100 focus:opacity-100">
              <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
            </button>
            <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
              {i + 1} / {n}
            </span>
          </>
        ) : null}
      </div>
      {n > 1 ? (
        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
          {images.map((src, k) => (
            <button
              key={src + k}
              type="button"
              onClick={() => setI(k)}
              aria-label={t(ts.showImage, lang).replace("{n}", String(k + 1))}
              aria-pressed={k === i}
              className={cn("h-16 w-24 shrink-0 overflow-hidden rounded-[var(--t-radius)] border-2 transition", k === i ? "border-t-primary" : "border-transparent opacity-70 hover:opacity-100")}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} srcSet={responsiveSrcSet(src, { ratio: 96 / 64 })} sizes="96px" alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
