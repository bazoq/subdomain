import * as React from "react";
import { safeImageSrc } from "@/lib/utils";
import { responsiveSrcSet } from "@/lib/responsive-image";
import { ImgPlaceholder, ImgWithFallback } from "./img";

/*
 * `Img` lives in its own module (re-exported by `@/templates/ui`) so client components can import it from
 * `@/templates/ui/image` without pulling the ui barrel, whose name-based `Icon` needs the whole lucide icon set.
 */

/* ---------- image with graceful fallback ---------- */
/**
 * Plain `<img>` (next/image is deliberately unused: no Vercel image optimisation) with validated src, lazy loading
 * by default and an empty-state box when no image is set. Pass `priority` for the LCP image (hero, product photo).
 *
 * `sizes` — the rendered width at each breakpoint — turns on responsive candidates: for a CDN URL that resizes by
 * param (Unsplash) a `srcSet` over a width ladder is generated (see `responsiveSrcSet`), so phones no longer load
 * the desktop file. `crop` (box width / height) additionally crops each candidate to the box ratio; pass it only when
 * the image fills an `object-cover` box of that ratio at every breakpoint. An explicit `srcSet` wins.
 */
export function Img({
  src,
  alt = "",
  className,
  fallback,
  priority = false,
  loading,
  decoding,
  sizes,
  srcSet,
  crop,
  ...rest
}: React.ImgHTMLAttributes<HTMLImageElement> & { fallback?: React.ReactNode; priority?: boolean; crop?: number }) {
  const safe = safeImageSrc(typeof src === "string" ? src : undefined);
  if (!safe) return <ImgPlaceholder alt={alt} className={className} fallback={fallback} />;
  const set = srcSet ?? (sizes ? responsiveSrcSet(safe, { ratio: crop }) : undefined);
  // Client component: swaps to the same placeholder when the URL fails to load (404 / dead CDN).
  return (
    <ImgWithFallback
      src={safe}
      srcSet={set}
      sizes={set ? sizes : undefined}
      alt={alt}
      className={className}
      fallback={fallback}
      loading={loading ?? (priority ? "eager" : "lazy")}
      decoding={decoding ?? (priority ? "sync" : "async")}
      fetchPriority={priority ? "high" : undefined}
      {...rest}
    />
  );
}
