"use client";

import * as React from "react";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Client half of `Img` (templates/ui): renders the validated `<img>` and swaps to the empty-state
 * box when the image fails to load (404, dead CDN URL), instead of the browser's broken-image icon
 * with the alt text printed over it. `src` must already be validated with `safeImageSrc()`.
 */
export function ImgPlaceholder({ alt, className, fallback }: { alt: string; className?: string; fallback?: React.ReactNode }) {
  return (
    <div
      className={cn("flex items-center justify-center bg-t-muted text-t-muted-fg", className)}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
    >
      {fallback ?? <ImageIcon className="size-8 opacity-40" aria-hidden="true" focusable="false" />}
    </div>
  );
}

export function ImgWithFallback({
  src,
  alt,
  className,
  fallback,
  onError,
  ...rest
}: Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src" | "alt"> & { src: string; alt: string; fallback?: React.ReactNode }) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const ref = React.useRef<HTMLImageElement>(null);

  // An image that already failed before hydration never fires a React `onError`: check once mounted.
  React.useEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth === 0 && el.currentSrc) setFailedSrc(src);
  }, [src]);

  if (failedSrc === src) return <ImgPlaceholder alt={alt} className={className} fallback={fallback} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt={alt}
      className={className}
      onError={(e) => {
        setFailedSrc(src);
        onError?.(e);
      }}
      {...rest}
    />
  );
}
