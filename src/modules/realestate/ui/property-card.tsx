import Link from "next/link";
import { Bath, BedDouble, MapPin, Ruler } from "lucide-react";
import type { Property } from "@/generated/prisma/client";
import type { SiteContext } from "@/templates/types";
import { Img } from "@/templates/ui";
import { ls, t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { gridSizes, restylesImageBox } from "@/lib/responsive-image";
import { asLocalized } from "@/modules/shared/content-types";
import { areaText, cityLabel, propertyPrice, purposeLabel, typeLabel } from "../helpers";
import { rs } from "../strings";

/**
 * "DHA Phase 6, Lahore" — the city is appended only when the location does not already name it.
 * `location` is the English text (also the keyword-search key); Urdu pages show the listing's own Urdu label
 * (`locationLabel.ur`) with the city in Urdu, else the English text as typed.
 */
export function propertyLocation(p: Pick<Property, "location" | "city"> & { locationLabel?: unknown }, lang: Lang = "en"): string {
  const ur = lang === "ur" ? asLocalized(p.locationLabel).ur?.trim() : undefined;
  const location = ur || p.location.trim();
  const city = (ur ? cityLabel(p.city, "ur") : p.city).trim();
  if (!city) return location;
  if (!location) return city;
  return location.toLowerCase().includes(city.toLowerCase()) ? location : `${location}${ur ? "، " : ", "}${city}`;
}

const photos = ls("photos", "تصاویر");
function photoCount(n: number, lang: Lang): string {
  return `${n} ${t(photos, lang)}`;
}

/** Photo width of a card in the 1 → 2 (sm) → 3 (lg) column grids (gap-5) of /properties and `FeaturedProperties`. */
export const PROPERTY_CARD_SIZES = gridSizes({ base: 1, sm: 2, lg: 3, gap: 20, gapSm: 20 });

export function PropertyCard({
  property: p,
  ctx,
  className,
  imageSizes = PROPERTY_CARD_SIZES,
}: {
  property: Property;
  ctx: SiteContext;
  className?: string;
  /** photo `sizes` for the grid the card sits in (default: 1 → 2 → 3 columns, gap-5) */
  imageSizes?: string;
}) {
  const lang = ctx.lang;
  const title = t(p.title as LocalizedString, lang);
  const href = `/properties/${p.slug}`;
  const area = areaText(p, lang);
  return (
    <article className={cn("t-card group relative flex flex-col overflow-hidden transition hover:shadow-lg", className)}>
      <div className="relative aspect-[4/3] overflow-hidden">
        {/* the photo box is 4:3 at every width, so the CDN photo is cropped to it (unless the caller restyles the box) */}
        <Img src={p.images[0]} alt={title} sizes={imageSizes} crop={restylesImageBox(className) ? undefined : 4 / 3} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        {/* Urdu: 13px (the RTL text-xs step) without caps/tracking; 11px Nastaliq was unreadable and letter-spacing breaks its joins */}
        <div className="absolute left-3 top-3 flex gap-1.5 text-[11px] font-semibold uppercase tracking-wide rtl:left-auto rtl:right-3 rtl:text-xs rtl:normal-case rtl:tracking-normal">
          <span className={cn("rounded-full px-2 py-0.5", p.purpose === "RENT" ? "bg-t-secondary text-t-secondary-fg" : "bg-t-primary text-t-primary-fg")}>{purposeLabel(p.purpose, lang)}</span>
          {p.isFeatured ? <span className="rounded-full bg-t-accent px-2 py-0.5 text-t-accent-fg">{t(ui.featured, lang)}</span> : null}
        </div>
        <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur rtl:left-auto rtl:right-3">{typeLabel(p.type, lang)}</span>
        {p.images.length > 1 ? <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white rtl:left-3 rtl:right-auto rtl:text-xs"><bdi>{photoCount(p.images.length, lang)}</bdi></span> : null}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="font-heading text-xl font-bold text-t-primary">
          <bdi>{propertyPrice(p, lang)}</bdi>
        </p>
        <h3 className="font-heading font-semibold leading-snug">
          <Link href={href} className="after:absolute after:inset-0 hover:text-t-primary">
            {title}
          </Link>
        </h3>
        {/* up to two lines: a one-line `truncate` cut long addresses ("DHA Phase 9 Prism, Block K, La…" at 320 and
            1024) with no way to read the rest. The pin box is one line tall (h-lh), so it stays on the first line. */}
        <p className="flex items-start gap-1 text-sm text-t-muted-fg">
          <MapPin className="h-lh w-3.5 shrink-0" aria-hidden="true" />
          <span className="line-clamp-2 min-w-0 [overflow-wrap:anywhere]">{propertyLocation(p, lang)}</span>
        </p>
        <ul className="mt-auto flex flex-wrap gap-x-4 gap-y-1 border-t border-t-border pt-3 text-sm text-t-muted-fg">
          {p.bedrooms != null ? (
            <li className="inline-flex items-center gap-1">
              <BedDouble className="size-4" aria-hidden="true" />
              {p.bedrooms}
              <span className="sr-only"> {t(rs.bedrooms, lang)}</span>
            </li>
          ) : null}
          {p.bathrooms != null ? (
            <li className="inline-flex items-center gap-1">
              <Bath className="size-4" aria-hidden="true" />
              {p.bathrooms}
              <span className="sr-only"> {t(rs.bathrooms, lang)}</span>
            </li>
          ) : null}
          {area ? (
            <li className="inline-flex items-center gap-1">
              <Ruler className="size-4" aria-hidden="true" />
              {area}
            </li>
          ) : null}
        </ul>
      </div>
    </article>
  );
}
