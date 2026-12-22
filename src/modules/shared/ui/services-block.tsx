import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import type { Service } from "@/generated/prisma/client";
import type { SiteContext } from "@/templates/types";
import { Container, Icon, Img, SectionHeading } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
import { gridSizes, restylesImageBox } from "@/lib/responsive-image";
import { getServices } from "@/modules/shared/queries";
import { asLocalizedList, localizedText } from "@/modules/shared/content-types";

type HeadingData = { eyebrow?: LocalizedString | string; title?: LocalizedString; subtitle?: LocalizedString };

/** Image-card photo width in a 1 → 2 (sm) → 3 (lg) column grid with gap-6: the default of `ServiceCard`. */
const SERVICE_CARD_SIZES = gridSizes({ base: 1, sm: 2, lg: 3, gap: 24, gapSm: 24 });

/**
 * Plain-text "From Rs 2,500 · per 100" label. Urdu reads "2,500 روپے سے" (amount formatted in Urdu so no
 * Latin "Rs" is stranded in the RTL run). The priceNote is a LocalizedString (or a legacy plain string) shown
 * in the page language; in JSX prefer <ServicePrice>, which bidi-isolates the amount and the note.
 */
type PricedService = Pick<Service, "priceFrom"> & { priceNote?: unknown };

export function servicePriceLabel(s: PricedService, lang: "en" | "ur"): string {
  // Urdu: the amount and the note (often with Latin runs such as "100 (A5)") are each wrapped in first-strong
  // isolates (U+2068 … U+2069), the plain-text <bdi>, so "2,500 روپے سے · فی 100 (A5)" does not reorder.
  const iso = (x: string) => (lang === "ur" && x ? `⁨${x}⁩` : x);
  const note = iso(localizedText(s.priceNote, lang));
  if (s.priceFrom == null) return note;
  const amount = iso(formatPKR(s.priceFrom, { lang }));
  const from = lang === "ur" ? `${amount} سے` : `From ${amount}`;
  return note ? `${from} · ${note}` : from;
}

/** True when the service shows any price (a starting amount or a note). */
export function hasServicePrice(s: PricedService): boolean {
  return s.priceFrom != null || localizedText(s.priceNote) !== "";
}

/** Same text as servicePriceLabel, with the amount and the (often English) note each in a <bdi>. */
export function ServicePrice({
  service: s,
  lang,
  className,
  stacked = false,
  noteClassName,
}: {
  service: PricedService;
  lang: "en" | "ur";
  className?: string;
  /** Put the note on its own smaller line under the amount (large price displays). */
  stacked?: boolean;
  /** With `stacked`: classes of the note line under an amount (default: smaller, muted text). */
  noteClassName?: string;
}) {
  const note = localizedText(s.priceNote, lang);
  if (s.priceFrom == null && !note) return null;
  const amount = s.priceFrom != null ? <bdi>{formatPKR(s.priceFrom, { lang })}</bdi> : null;
  return (
    <span className={className}>
      {amount ? lang === "ur" ? <>{amount} سے</> : <>From {amount}</> : null}
      {stacked ? (
        note ? (
          // the muted AA text colour, not the amount's colour at 75% opacity (primary/75 was 3.25:1 on the white
          // sidebar card of /services/<slug>, travel-06)
          <span className={cn("block", amount && (noteClassName ?? "mt-1 text-sm font-medium text-t-muted-fg"))}>
            <bdi>{note}</bdi>
          </span>
        ) : null
      ) : (
        <>
          {amount && note ? " · " : null}
          {note ? <bdi>{note}</bdi> : null}
        </>
      )}
    </span>
  );
}

const ARROW_MOTION = "transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1";

export function ServiceCard({
  ctx,
  service,
  variant = "icon",
  light,
  className,
  showFeatures = false,
  showPrice = true,
  compact = false,
  hideFeaturedBadge = false,
  imageSizes = SERVICE_CARD_SIZES,
  cropImage = true,
}: {
  ctx: SiteContext;
  service: Service;
  variant?: "icon" | "image" | "list";
  light?: boolean;
  className?: string;
  showFeatures?: boolean;
  showPrice?: boolean;
  /** list variant only: price always stacked under the title and no summary (narrow sidebars). */
  compact?: boolean;
  /** image variant: no "Featured" pill (pass it when every listed service is featured, where it tells nothing). */
  hideFeaturedBadge?: boolean;
  /** image variant: the photo's `sizes` in the grid it sits in (default: 1 → 2 → 3 columns, gap-6) */
  imageSizes?: string;
  /** image variant: crop the CDN photo to the 4:3 box; pass false when the caller restyles that box */
  cropImage?: boolean;
}) {
  const href = `/services/${service.slug}`;
  const name = t(service.name as LocalizedString, ctx.lang);
  const summary = t(service.summary as LocalizedString, ctx.lang);
  // Urdu text inherits the page's RTL direction even when it opens with a Latin token ("A5/A4 فلائرز…"); only
  // the English fallback of a service without an Urdu summary gets dir="auto" so it still reads left-to-right.
  const rawSummary = service.summary as LocalizedString | string | null;
  const summaryDir =
    ctx.lang === "ur" && !(rawSummary && typeof rawSummary === "object" && rawSummary.ur?.trim()) ? "auto" : undefined;
  const priced = showPrice && hasServicePrice(service);
  const price = priced ? <ServicePrice service={service} lang={ctx.lang} /> : null;
  // Image / icon cards: the note goes on its own muted line under the amount, so a long "From Rs 5,000 · service
  // fee, excl. embassy fee" no longer wraps a lone word onto a second line on narrow cards.
  const cardPrice = priced ? <ServicePrice service={service} lang={ctx.lang} stacked noteClassName={cn("mt-0.5 font-medium", light ? "text-t-dark-fg/70" : "text-t-muted-fg")} /> : null;
  // Small primary text (price, "View details"): the AA ink shade on light cards; raw primary on dark bands.
  const ink = light ? "text-t-primary" : "text-t-primary-ink";
  const features = showFeatures ? asLocalizedList(service.features).slice(0, 4) : [];

  if (variant === "list") {
    return (
      <Link href={href} className={cn("group flex items-start gap-4 border-b py-5 last:border-0", light ? "border-white/10" : "border-t-border", className)}>
        <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-[var(--t-radius)] [&_svg]:size-5", light ? "bg-white/10 text-t-accent" : "bg-t-primary/10 text-t-primary")}>
          <Icon name={service.icon ?? undefined} />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("font-heading block font-bold group-hover:text-t-primary-ink", compact ? "text-base leading-snug" : "text-lg", light && "text-t-dark-fg")}>{name}</span>
          {summary && !compact ? (
            <span dir={summaryDir} className={cn("mt-1 line-clamp-2 block text-sm rtl:py-[0.2em] rtl:leading-7", light ? "text-t-dark-fg/70" : "text-t-muted-fg")}>
              {summary}
            </span>
          ) : null}
          {price ? <span className={cn("mt-1 block text-sm font-semibold rtl:leading-7", ink, !compact && "sm:hidden")}>{price}</span> : null}
        </span>
        <span className="flex shrink-0 items-center gap-3 self-center">
          {price && !compact ? <span className={cn("hidden text-sm font-semibold sm:inline rtl:leading-7", ink)}>{price}</span> : null}
          <ArrowRight aria-hidden className={cn("size-5 text-t-muted-fg group-hover:text-t-primary-ink", ARROW_MOTION)} />
        </span>
      </Link>
    );
  }
  // Without a photo the 4:3 placeholder box looks broken, so such services fall back to the icon card.
  if (variant === "image" && service.imageUrl) {
    return (
      <article className={cn("t-card group relative flex h-full flex-col overflow-hidden", light && "border-white/10 bg-white/5", className)}>
        {/* The title link and "View details" go to the same page: the photo link stays clickable but out of the tab
            order and hidden from AT (3 tab stops per card before). The "Featured" pill sits beside it, not inside,
            so it is still announced; Urdu gets the 13px RTL `text-xs` instead of 11px Nastaliq. */}
        <Link href={href} tabIndex={-1} aria-hidden="true" className="relative block overflow-hidden">
          <Img src={service.imageUrl} alt="" sizes={imageSizes} crop={cropImage ? 4 / 3 : undefined} className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105" fallback={<Icon name={service.icon ?? undefined} className="size-10 opacity-40" />} />
        </Link>
        {service.isFeatured && !hideFeaturedBadge ? <span className="absolute start-3 top-3 rounded-[var(--t-radius)] bg-t-accent px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-t-accent-fg rtl:text-xs rtl:tracking-normal rtl:normal-case">{t(ui.featured, ctx.lang)}</span> : null}
        <div className="flex flex-1 flex-col p-5">
          <h3 className={cn("font-heading text-lg font-bold", light ? "text-t-dark-fg" : "text-t-fg")}>
            <Link href={href} className="hover:text-t-primary-ink">
              {name}
            </Link>
          </h3>
          {summary ? (
            <p dir={summaryDir} className={cn("mt-1.5 line-clamp-2 text-sm rtl:py-[0.2em] rtl:leading-7", light ? "text-t-dark-fg/70" : "text-t-muted-fg")}>
              {summary}
            </p>
          ) : null}
          {features.length ? (
            <ul className="mt-3 space-y-1 text-sm rtl:leading-7">
              {features.map((f, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-t-primary rtl:mt-1.5" /> {t(f, ctx.lang)}
                </li>
              ))}
            </ul>
          ) : null}
          {/* The price always sits above "View details", so every card's footer has the same shape whatever the price length */}
          <div className="mt-auto flex flex-col gap-2 pt-4">
            {cardPrice ? <span className={cn("min-w-0 text-sm font-bold rtl:leading-7", ink)}>{cardPrice}</span> : null}
            <Link href={href} className={cn("inline-flex shrink-0 self-end items-center gap-1 whitespace-nowrap text-sm font-semibold hover:underline", ink)}>
              {t(ui.viewDetails, ctx.lang)} <ArrowRight aria-hidden className="size-4 rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </article>
    );
  }
  return (
    <Link href={href} className={cn("t-card group flex h-full flex-col p-6 transition hover:-translate-y-0.5 hover:shadow-lg", light && "border-white/10 bg-white/5", className)}>
      <span className={cn("flex size-12 items-center justify-center rounded-[var(--t-radius)] [&_svg]:size-6", light ? "bg-white/10 text-t-accent" : "bg-t-primary/10 text-t-primary")}>
        <Icon name={service.icon ?? undefined} />
      </span>
      <h3 className={cn("font-heading mt-4 text-lg font-bold group-hover:text-t-primary-ink", light ? "text-t-dark-fg" : "text-t-fg")}>{name}</h3>
      {summary ? (
        <p dir={summaryDir} className={cn("mt-2 line-clamp-3 text-sm rtl:py-[0.2em] rtl:leading-7", light ? "text-t-dark-fg/70" : "text-t-muted-fg")}>
          {summary}
        </p>
      ) : null}
      {features.length ? (
        <ul className="mt-3 space-y-1 text-sm rtl:leading-7">
          {features.map((f, i) => (
            <li key={i} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-t-primary rtl:mt-1.5" /> {t(f, ctx.lang)}
            </li>
          ))}
        </ul>
      ) : null}
      <span className={cn("mt-auto flex items-end justify-between gap-3 pt-4 text-sm font-semibold rtl:leading-7", ink)}>
        {cardPrice ?? t(ui.readMore, ctx.lang)}
        <ArrowRight aria-hidden className={cn("size-4 shrink-0", ARROW_MOTION)} />
      </span>
    </Link>
  );
}

/**
 * Grid classes that avoid a lone orphan card: 4 items → 2×2, other counts that don't fill whole rows of 3
 * are centred with flex-wrap. Pair with `serviceGridItemClass` on each child. Odd counts never get a 2-column
 * step (it always leaves one card alone): one centred column below md, then 3 per row.
 */
export function serviceGridClass(count: number): string {
  if (count === 1) return "mx-auto grid max-w-md gap-6";
  if (count === 2 || count === 4) return "mx-auto grid max-w-4xl gap-6 sm:grid-cols-2";
  // 6, 12 …: whole rows at 2 and at 3 columns. Other counts take the centred flex-wrap path below.
  if (count % 6 === 0) return "grid gap-6 sm:grid-cols-2 lg:grid-cols-3";
  return "flex flex-wrap justify-center gap-6";
}
export function serviceGridItemClass(count: number): string | undefined {
  if (count === 1 || count === 2 || count === 4 || count % 6 === 0) return undefined;
  // h-auto: the cards are h-full, which blocks the flex row's stretch, so a row's cards would differ in height.
  if (count % 2) return "h-auto w-full max-w-md md:max-w-none md:w-[calc((100%-3rem)/3)]";
  return "h-auto w-full sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]";
}
/**
 * Image-card photo `sizes` for the `serviceGridClass` / `serviceGridItemClass` layout of `count` cards (pass it to
 * `ServiceCard imageSizes`): one card is max-w-md (448px); 2 and 4 sit 2 per row in a max-w-4xl grid; odd counts are
 * one max-w-md column below md, then 3 per row; 6, 12 … and other even counts go 1 → 2 (sm) → 3 (lg). Gap-6 throughout.
 */
export function serviceGridImageSizes(count: number): string {
  if (count === 1) return "(min-width: 480px) 448px, calc(100vw - 32px)";
  // (896 - 24) / 2 once the container is 896px wide (from 944px, sm padding)
  if (count === 2 || count === 4) return "(min-width: 944px) 436px, (min-width: 640px) calc((100vw - 72px) / 2), calc(100vw - 32px)";
  if (count % 6 !== 0 && count % 2) {
    return "(min-width: 1280px) 390px, (min-width: 1024px) calc((100vw - 112px) / 3), (min-width: 768px) calc((100vw - 96px) / 3), (min-width: 480px) 448px, calc(100vw - 32px)";
  }
  return SERVICE_CARD_SIZES;
}

/**
 * Centres an odd last card at column width where a block's card grid is 2 columns wide: from sm up for a
 * 2-column grid, and between sm and lg (the tablet step of 3- and 4-column grids). The grid stays a `.grid`, so
 * template overrides written against it keep working; a caller whose className already restyles the grid or its
 * last card (`.grid`, `grid-cols-*`, `last-child`) is left alone (see `orphanFreeGrid`).
 */
const TABLET_ORPHAN =
  "sm:max-lg:[&>:last-child:nth-child(odd)]:col-span-2 sm:max-lg:[&>:last-child:nth-child(odd)]:mx-auto sm:max-lg:[&>:last-child:nth-child(odd)]:w-[calc((100%-1.5rem)/2)]";
const TWO_COL_ORPHAN =
  "sm:[&>:last-child:nth-child(odd)]:col-span-2 sm:[&>:last-child:nth-child(odd)]:mx-auto sm:[&>:last-child:nth-child(odd)]:w-[calc((100%-1.5rem)/2)]";

export function orphanFreeGrid(columns: 2 | 3 | 4, callerClassName?: string): string | undefined {
  if (/grid|last-child/.test(callerClassName ?? "")) return undefined;
  return columns === 2 ? TWO_COL_ORPHAN : TABLET_ORPHAN;
}

export async function ServicesBlock({
  ctx,
  variant = "icon",
  columns = 3,
  featuredOnly,
  take = 9,
  heading,
  light,
  className,
  id = "services",
  bare,
  showFeatures,
  showPrice,
}: {
  ctx: SiteContext;
  variant?: "icon" | "image" | "list";
  columns?: 2 | 3 | 4;
  featuredOnly?: boolean;
  take?: number;
  heading?: HeadingData;
  light?: boolean;
  className?: string;
  id?: string;
  bare?: boolean;
  showFeatures?: boolean;
  showPrice?: boolean;
}) {
  const rows = await getServices(ctx.tenant.id, { featuredOnly, take });
  if (!rows.length) return null;
  const h = heading ?? ((ctx.sections.services?.data as HeadingData | undefined) ?? { title: ui.services });
  const cols = columns === 2 ? "sm:grid-cols-2" : columns === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-3";
  // A "Featured" pill on every card (all listed services featured, or a featured-only list) carries no information.
  const hideFeaturedBadge = rows.every((s) => s.isFeatured);
  // image cards: photo width per column step (gap-6); no 4:3 CDN crop when the template restyles the photo box
  // (printing-04 `[&_article_img]:aspect-[2/1]`)
  const imageSizes = gridSizes({ base: 1, sm: 2, lg: columns, gap: 24, gapSm: 24 });
  const cropImage = !restylesImageBox(className);
  const body =
    variant === "list" ? (
      <div className="mx-auto max-w-4xl">
        {rows.map((s) => (
          <ServiceCard key={s.id} ctx={ctx} service={s} variant="list" light={light} showPrice={showPrice} />
        ))}
      </div>
    ) : (
      <div className={cn("grid gap-6", cols, orphanFreeGrid(columns, className))}>
        {rows.map((s) => (
          <ServiceCard key={s.id} ctx={ctx} service={s} variant={variant} light={light} showFeatures={showFeatures} showPrice={showPrice} hideFeaturedBadge={hideFeaturedBadge} imageSizes={imageSizes} cropImage={cropImage} />
        ))}
      </div>
    );
  if (bare) return <div className={className}>{body}</div>;
  return (
    <section id={id} className={cn("py-16 sm:py-20", light && "bg-t-dark text-t-dark-fg", className)}>
      <Container>
        <SectionHeading eyebrow={h.eyebrow} title={h.title} subtitle={h.subtitle} lang={ctx.lang} light={light} />
        {body}
      </Container>
    </section>
  );
}
