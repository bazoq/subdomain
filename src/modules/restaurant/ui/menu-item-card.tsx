"use client";

import * as React from "react";
import { ImageIcon, Plus } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
import { responsiveSrcSet } from "@/lib/responsive-image";
import { rs } from "../strings";
import { itemStartingPrice, type MenuItemDto, type RestaurantCtx } from "../types";
import { TagBadges } from "./tag-badges";

export type MenuLayout = "cards" | "list" | "compact";

/**
 * Rendered width of the photo per layout, for the responsive candidates: a cards-layout card is the full width on
 * phones, half from sm and a third (or a quarter) from lg, at most ~400px; a list-layout thumbnail is 96px (112px from
 * sm). Without them phones downloaded the 800-1600px desktop file for a 96px thumbnail.
 */
const CARD_SIZES = "(min-width: 1280px) 400px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw";
const THUMB_SIZES = "(min-width: 640px) 112px, 96px";

/** Cards-layout photo width for a grid of `cols` columns from lg (1 on phones, 2 from sm; container max 1216px). */
export function cardSizesFor(cols: number): string {
  if (cols >= 4) return "(min-width: 1280px) 292px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw";
  if (cols === 2) return "(min-width: 1280px) 600px, (min-width: 640px) 50vw, 100vw";
  return CARD_SIZES;
}

/** Item photo with an icon placeholder when there is no image or it fails to load (instead of an empty pale box). */
function ItemImage({ src, alt, sizes, crop }: { src: string | null | undefined; alt: string; sizes: string; crop: number }) {
  const [failed, setFailed] = React.useState(false);
  const ref = React.useRef<HTMLImageElement>(null);
  // a server-rendered <img> can fail before hydration attaches onError: check it once on mount
  React.useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) {
      const id = window.setTimeout(() => setFailed(true), 0);
      return () => window.clearTimeout(id);
    }
  }, []);
  if (!src || failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-t-muted text-t-muted-fg" role={alt ? "img" : undefined} aria-label={alt || undefined}>
        <ImageIcon className="size-8 opacity-40" aria-hidden="true" />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      srcSet={responsiveSrcSet(src, { ratio: crop })}
      sizes={sizes}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
    />
  );
}

export function needsCustomizer(item: MenuItemDto): boolean {
  return item.sizes.length > 1 || item.modifierGroups.length > 0;
}

/**
 * One menu item. `onSelect` opens the customizer; `onQuickAdd` adds the default configuration.
 * When neither is provided (e.g. on a home page without a provider) the card links to /menu#item-<slug>.
 */
export function MenuItemCard({
  item,
  ctx,
  layout = "cards",
  onSelect,
  onQuickAdd,
  className,
  imageSizes,
}: {
  item: MenuItemDto;
  ctx: RestaurantCtx;
  layout?: MenuLayout;
  onSelect?: (item: MenuItemDto) => void;
  onQuickAdd?: (item: MenuItemDto) => void;
  className?: string;
  /** `sizes` of the cards-layout photo when the grid knows its column count (see cardSizesFor) */
  imageSizes?: string;
}) {
  const lang = ctx.lang;
  const name = t(item.name, lang);
  const desc = t(item.description, lang);
  const from = itemStartingPrice(item);
  const hasSizes = item.sizes.length > 1;
  const interactive = !!onSelect;
  const canAdd = interactive || !!onQuickAdd;
  const href = `/menu#item-${item.slug}`;

  const handleAdd = () => {
    if (needsCustomizer(item) || !onQuickAdd) onSelect?.(item);
    else onQuickAdd(item);
  };

  /** Clickable region: opens the customizer when interactive, otherwise links to the menu page. */
  const wrap = (cls: string, children: React.ReactNode) =>
    interactive ? (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect?.(item)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect?.(item);
          }
        }}
        className={cls}
      >
        {children}
      </div>
    ) : (
      <a href={href} className={cls}>
        {children}
      </a>
    );

  // Urdu puts "سے شروع" after the amount ("850 روپے سے شروع"); English keeps "From Rs 850". The amount is a <bdi>
  // so the amount run stays intact next to the label.
  const fromLabel = hasSizes ? <span className="text-xs font-normal text-t-muted-fg">{t(rs.fromSuffix, lang)}</span> : null;
  const price = (
    <span className="inline-flex items-baseline gap-1 whitespace-nowrap font-semibold text-t-primary">
      {lang === "ur" ? null : fromLabel}
      <bdi>{formatPKR(from, { lang })}</bdi>
      {lang === "ur" ? fromLabel : null}
    </span>
  );

  const addButton = canAdd ? (
    <button
      type="button"
      onClick={handleAdd}
      className={cn("t-btn t-btn-primary inline-flex h-9 items-center gap-1 px-3 text-sm", layout === "compact" && "size-9 rounded-full p-0")}
      aria-label={`${t(rs.add, lang)} ${name}`}
    >
      <Plus className="size-4" />
      {layout === "compact" ? null : t(rs.add, lang)}
    </button>
  ) : (
    <a href={href} className="t-btn t-btn-outline h-9 px-3 text-sm">
      {t(rs.customize, lang)}
    </a>
  );

  const image = <ItemImage key={item.imageUrl ?? ""} src={item.imageUrl} alt={name} sizes={layout === "list" ? THUMB_SIZES : (imageSizes ?? CARD_SIZES)} crop={layout === "list" ? 1 : 4 / 3} />;

  if (layout === "compact") {
    return (
      <div id={`item-${item.slug}`} className={cn("flex items-center justify-between gap-3 border-b border-t-border py-3", className)}>
        {wrap(
          "min-w-0 flex-1 cursor-pointer",
          <>
            <div className="flex items-center gap-2">
              <p className="truncate font-medium">{name}</p>
              <TagBadges tags={item.tags} lang={lang} compact />
            </div>
            {desc ? <p className="line-clamp-1 text-xs text-t-muted-fg rtl:text-[13px] rtl:leading-6"><bdi>{desc}</bdi></p> : null}
          </>,
        )}
        <div className="flex shrink-0 items-center gap-3">
          {price}
          {addButton}
        </div>
      </div>
    );
  }

  if (layout === "list") {
    return (
      <div id={`item-${item.slug}`} className={cn("t-card group flex gap-3 overflow-hidden p-3 sm:gap-4", className)}>
        {wrap("relative size-24 shrink-0 cursor-pointer overflow-hidden rounded-[var(--t-radius)] sm:size-28", image)}
        <div className="flex min-w-0 flex-1 flex-col">
          {wrap(
            "cursor-pointer",
            <>
              <TagBadges tags={item.tags} lang={lang} className="mb-1" />
              <h3 className="font-heading text-lg font-semibold leading-snug">{name}</h3>
              {desc ? <p className="mt-1 line-clamp-2 text-sm text-t-muted-fg rtl:text-[15px] rtl:leading-7"><bdi>{desc}</bdi></p> : null}
            </>,
          )}
          {/* wraps on narrow phones so the Add / Customize button drops under the price instead of being clipped */}
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
            {price}
            {addButton}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id={`item-${item.slug}`} className={cn("t-card group flex flex-col overflow-hidden", className)}>
      {wrap(
        "relative block aspect-[4/3] cursor-pointer overflow-hidden",
        <>
          {image}
          <TagBadges tags={item.tags} lang={lang} className="absolute start-2 top-2" />
        </>,
      )}
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        {wrap(
          "cursor-pointer",
          <>
            <h3 className="font-heading text-lg font-semibold leading-snug">{name}</h3>
            {desc ? <p className="mt-1 line-clamp-2 text-sm text-t-muted-fg rtl:text-[15px] rtl:leading-7"><bdi>{desc}</bdi></p> : null}
          </>,
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
          {price}
          {addButton}
        </div>
      </div>
    </div>
  );
}
