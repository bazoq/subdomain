import { Quote, Star } from "lucide-react";
import { ls, t, type Lang } from "@/lib/i18n";
import { responsiveSrcSet } from "@/lib/responsive-image";
import { cn, safeImageSrc } from "@/lib/utils";

/*
 * Server-rendered testimonial card and avatar (no hooks, no handlers): grid and single-quote layouts ship no
 * JavaScript for them; the client carousel (./testimonials-carousel) renders the same card in its slides.
 */

export type TestimonialItem = { id: string; name: string; role: string | null; text: string; rating: number; imageUrl: string | null };

const cs = {
  /** "{n} out of 5 stars" — same wording as the shared <Rating> in @/templates/ui; the number sits inside the phrase in both languages. */
  rating: ls("{n} out of 5 stars", "{n} از 5 ستارے"),
} as const;

/**
 * Avatar shape: a circle on rounded themes, square on square-corner ones (`--t-radius: 0px` → 0 × 999 = 0).
 * Any non-zero theme radius × 999 overshoots, which the browser clamps to a full circle.
 */
const AVATAR_RADIUS = "rounded-[calc(var(--t-radius,9999px)*999)]";

/**
 * Round reviewer photo (validated URL, fixed size so the caption never shifts, right-sized candidates for CDN URLs).
 * Shared by the card and the single-quote layout.
 */
export function TestimonialAvatar({ src, size, className }: { src: string; size: number; className?: string }) {
  const safe = safeImageSrc(src);
  if (!safe) return null;
  const srcSet = responsiveSrcSet(safe, { ratio: 1 });
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={safe}
      srcSet={srcSet}
      sizes={srcSet ? `${size}px` : undefined}
      width={size}
      height={size}
      alt=""
      loading="lazy"
      decoding="async"
      className={cn("shrink-0 object-cover", AVATAR_RADIUS, className)}
    />
  );
}

export function TestimonialCard({ item, light, lang = "en", className }: { item: TestimonialItem; light?: boolean; lang?: Lang; className?: string }) {
  return (
    // `self-stretch` (not `h-full`): a percentage height cannot resolve in a flex row and would block
    // equal-height rows; grid cells and the carousel's flex slide stretch the card instead.
    <figure className={cn("t-card flex flex-col self-stretch p-6", light && "border-white/10 bg-white/5 text-t-dark-fg", className)}>
      <Quote className={cn("size-7 rtl:-scale-x-100", light ? "text-t-accent" : "text-t-primary/40")} aria-hidden="true" />
      {/* Stars: primary on normal cards (a pastel / neutral accent has no contrast on white); accent on dark `light` bands. */}
      <span className={cn("mt-3 inline-flex", light ? "text-t-accent" : "text-t-primary")} role="img" aria-label={t(cs.rating, lang).replace("{n}", String(item.rating))}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className={cn("size-4", i < item.rating ? "fill-current" : "opacity-30")} aria-hidden="true" />
        ))}
      </span>
      <blockquote className={cn("mt-3 flex-1 text-base leading-relaxed rtl:leading-[1.9]", light ? "text-t-dark-fg/85" : "text-t-fg")}>{item.text}</blockquote>
      <figcaption className="mt-5 flex items-center gap-3">
        {item.imageUrl && safeImageSrc(item.imageUrl) ? (
          <TestimonialAvatar src={item.imageUrl} size={44} className="size-11" />
        ) : (
          <span className={cn("flex size-11 items-center justify-center font-semibold", AVATAR_RADIUS, light ? "bg-white/10" : "bg-t-primary/10 text-t-primary")} aria-hidden="true">
            {item.name.charAt(0).toUpperCase()}
          </span>
        )}
        <span>
          <span className="block font-semibold">{item.name}</span>
          {item.role ? <span className={cn("block text-xs", light ? "text-t-dark-fg/60" : "text-t-muted-fg")}>{item.role}</span> : null}
        </span>
      </figcaption>
    </figure>
  );
}
