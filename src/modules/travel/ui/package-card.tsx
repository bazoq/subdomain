import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin, Moon } from "lucide-react";
import type { TravelPackage } from "@/generated/prisma/client";
import type { SiteContext } from "@/templates/types";
import { Img } from "@/templates/ui";
import { t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
import { gridSizes, restylesImageBox } from "@/lib/responsive-image";
import { localizedText } from "@/modules/shared/content-types";
import { durationText, kindLabel, packageDestination, parseDepartures } from "../helpers";
import { ts } from "../strings";

/** Badge/chip corners: a pill on rounded themes, square on radius-none themes (any radius x 1000 is a pill). */
export const PILL = "rounded-[calc(var(--t-radius,9999px)*1000)]";

/** Format an ISO departure date ("2026-10-28") in the site language; UTC so the day never shifts. */
export function formatDeparture(iso: string, lang: Lang, weekday = false): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang === "ur" ? "ur-PK" : "en-PK", {
    ...(weekday ? { weekday: "short" as const } : {}),
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Photo width of a card in the 1 → 2 (sm) → 3 (lg) column grids (gap-5) of /packages, `FeaturedPackages` and Umrah. */
export const PACKAGE_CARD_SIZES = gridSizes({ base: 1, sm: 2, lg: 3, gap: 20, gapSm: 20 });

export function PackageCard({
  pkg,
  ctx,
  className,
  imageSizes = PACKAGE_CARD_SIZES,
}: {
  pkg: TravelPackage;
  ctx: SiteContext;
  className?: string;
  /** photo `sizes` for the grid the card sits in (default: 1 → 2 → 3 columns, gap-5) */
  imageSizes?: string;
}) {
  const lang = ctx.lang;
  const title = t(pkg.title as LocalizedString, lang);
  const href = `/packages/${pkg.slug}`;
  const next = parseDepartures(pkg.departures, true)[0];
  const priceNote = localizedText(pkg.priceNote, lang);
  return (
    <article className={cn("t-card group relative flex flex-col overflow-hidden transition hover:shadow-lg", className)}>
      <div className="relative aspect-[4/3] overflow-hidden">
        {/* the photo box is 4:3 at every width, so the CDN photo is cropped to it, unless the caller restyles the box
            (the wide 16:9 tail cards of /packages) */}
        <Img src={pkg.images[0]} alt={title} sizes={imageSizes} crop={restylesImageBox(className) ? undefined : 4 / 3} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        {/* Urdu: the 13px `text-xs` step, no letter-spacing (uppercase and tracking mean nothing in Nastaliq; 11px was hard to read) */}
        <div className="absolute left-3 top-3 flex gap-1.5 text-[11px] font-semibold uppercase tracking-wide rtl:left-auto rtl:right-3 rtl:text-xs rtl:tracking-normal rtl:normal-case">
          <span className={cn(PILL, "bg-t-primary px-2 py-0.5 text-t-primary-fg")}>{kindLabel(pkg.kind, lang)}</span>
          {pkg.isFeatured ? <span className={cn(PILL, "bg-t-accent px-2 py-0.5 text-t-accent-fg")}>{t(ui.featured, lang)}</span> : null}
        </div>
        <span className={cn(PILL, "absolute bottom-3 right-3 inline-flex items-center gap-1 bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur rtl:left-3 rtl:right-auto")}>
          <Moon className="size-3" aria-hidden="true" />
          <bdi>{lang === "ur" ? durationText(pkg, lang) : `${pkg.days}D / ${pkg.nights}N`}</bdi>
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="inline-flex items-center gap-1 text-xs text-t-muted-fg">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          <bdi>{packageDestination(pkg, lang)}</bdi>
        </p>
        <h3 className="font-heading text-lg font-bold leading-snug">
          <Link href={href} className="after:absolute after:inset-0 hover:text-t-primary">
            {title}
          </Link>
        </h3>
        {next ? (
          <p className="inline-flex items-center gap-1 text-xs text-t-muted-fg">
            <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
            <bdi>{formatDeparture(next, lang)}</bdi>
          </p>
        ) : null}
        <div className="mt-auto pt-2">
          {/* The price never breaks inside the amount ("Rs" / "245,000"): on a narrow card "View package" wraps
              under it instead of squeezing it. */}
          <div className="flex flex-wrap items-end justify-between gap-x-2 gap-y-1">
            <div className="min-w-0">
              {/* Urdu "سے شروع" reads after the amount (never split over two lines); English "From" sits above it */}
              {lang === "ur" ? null : <p className="text-[11px] uppercase tracking-wide text-t-muted-fg">{t(ts.from, lang)}</p>}
              <p className="font-heading whitespace-nowrap text-xl font-bold text-t-primary">
                <bdi>{formatPKR(pkg.price, { lang })}</bdi>
                {lang === "ur" ? <span className="ms-1.5 whitespace-nowrap font-sans text-xs font-medium text-t-muted-fg">{t(ts.from, lang)}</span> : null}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-t-primary group-hover:underline">
              {t(ts.viewPackage, lang)}
              <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            </span>
          </div>
          {/* Full-width line under the price row, so a long note never pushes "View package" around */}
          {priceNote ? (
            <p className="mt-0.5 line-clamp-2 text-[11px] text-t-muted-fg rtl:text-xs" title={priceNote}>
              <bdi>{priceNote}</bdi>
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}
