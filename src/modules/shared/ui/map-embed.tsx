import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

/** Only Google Maps embed URLs are allowed inside the iframe. */
export function safeMapUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url.trim());
    if (u.protocol !== "https:") return null;
    const okHost = u.hostname === "www.google.com" || u.hostname === "maps.google.com" || u.hostname === "google.com";
    if (!okHost) return null;
    if (u.hostname !== "maps.google.com" && !u.pathname.startsWith("/maps")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

/**
 * Google Maps iframe. Without a valid embed URL it renders nothing, unless `fallbackQuery` (e.g. the address)
 * is given: then it shows a "View on Google Maps" link card instead of an empty box.
 */
export function MapEmbed({
  url,
  className,
  title = "Map",
  aspect = "aspect-[4/3]",
  fallbackQuery,
  fallbackText,
  fallbackLabel = "View on Google Maps",
}: {
  url?: string | null;
  className?: string;
  title?: string;
  aspect?: string;
  fallbackQuery?: string | null;
  /** address shown on the placeholder (defaults to `fallbackQuery`); e.g. the Urdu address while the search uses the English one */
  fallbackText?: string | null;
  fallbackLabel?: string;
}) {
  const src = safeMapUrl(url);
  const mapsHref = fallbackQuery ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fallbackQuery)}` : null;
  if (!src) {
    if (!mapsHref) return null;
    return (
      <a
        href={mapsHref}
        target="_blank"
        rel="noreferrer"
        className={cn(
          "group flex flex-col items-center justify-center gap-3 rounded-[var(--t-radius)] border border-dashed border-t-border bg-t-muted p-6 text-center text-t-fg",
          aspect,
          className,
        )}
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-t-primary/10 text-t-primary">
          <MapPin className="size-6" />
        </span>
        <bdi className="max-w-xs text-sm text-t-muted-fg">{fallbackText || fallbackQuery}</bdi>
        <span className="text-sm font-semibold text-t-primary group-hover:underline">{fallbackLabel}</span>
      </a>
    );
  }
  return (
    <div className={cn("flex flex-col overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-muted", aspect, className)}>
      <div className="relative min-h-0 flex-1">
        {/* placeholder under the (transparent until loaded) iframe: a slow embed is never an empty box */}
        <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-t-primary/10 text-t-primary">
            <MapPin className="size-6" />
          </span>
          {fallbackQuery ? <bdi className="max-w-xs text-sm text-t-muted-fg">{fallbackText || fallbackQuery}</bdi> : null}
        </div>
        <iframe
          src={src}
          title={title}
          className="absolute inset-0 block h-full w-full"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
          sandbox="allow-scripts allow-same-origin allow-popups"
        />
      </div>
      {/* outside the iframe (never covers Google's own controls) and still usable when the embed is blocked */}
      {mapsHref ? (
        <a
          href={mapsHref}
          target="_blank"
          rel="noreferrer"
          className="flex shrink-0 items-center justify-center gap-1.5 border-t border-t-border bg-t-bg px-3 py-2 text-xs font-semibold text-t-primary hover:underline"
        >
          <MapPin className="size-3.5" />
          {fallbackLabel}
        </a>
      ) : null}
    </div>
  );
}
