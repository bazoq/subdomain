import Link from "next/link";
import { Banknote, FileHeart, Hourglass, SlidersHorizontal, Sparkles } from "lucide-react";
import { Img } from "@/templates/ui";
import { ls, t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { effectivePrice, isInStock, minPrice, salePercent } from "../pricing";
import type { LangCtx, ProductDTO } from "../types";
import { PriceTag } from "./price-tag";
import { QuickAddButton } from "./islands";
import { sui } from "./strings";

export type ProductCardLayout = "grid" | "list" | "minimal";

const rxLabel = ls("Rx", "نسخہ");
/** Card button label for products with variants (they open the detail page to pick one). */
const chooseOptions = ls("Choose options", "آپشن منتخب کریں");

export interface ProductCardProps {
  product: ProductDTO;
  ctx: LangCtx;
  layout?: ProductCardLayout;
  /**
   * grid and list layouts: an "Add" button for simple in-stock products ("Choose options" on grid cards with variants,
   * "View details" on list rows otherwise). The `minimal` layout (photo, name, price) has no button and ignores it.
   */
  showQuickAdd?: boolean;
  /** hide the "Featured" badge, e.g. inside a "Featured products" section where every card would repeat it */
  hideFeaturedBadge?: boolean;
  /**
   * `sizes` of the card photo (its rendered width per breakpoint; `ProductGrid` passes the one for its columns).
   * Default: a 2-column phone grid up to 3–4 columns on desktop, erring large so photos are never upscaled.
   */
  imageSizes?: string;
  /** a small "COD available" chip under the price (stores that also sell prepaid / made-to-order items) */
  showCodChip?: boolean;
  className?: string;
}

/** Card photo width when no grid says otherwise: half the phone screen, a third from lg, at most 400px. */
export const DEFAULT_CARD_SIZES = "(min-width: 1280px) 400px, (min-width: 1024px) 33vw, 50vw";
/** Photo width of a list-layout card (`w-28 sm:w-36`). */
const LIST_CARD_SIZES = "(min-width: 640px) 144px, 112px";

/**
 * "From Rs X" on a card: only when the product's active variants do not all sell at the price shown (the lowest).
 * A base price that is itself the cheapest option counts too (Rubber Hex 5 kg 9,800 / 7.5 kg 13,800 showed a bare
 * 9,800); variants that all cost the same show a bare price.
 */
export function showsFromPrice(product: Pick<ProductDTO, "price" | "variants">): boolean {
  const lowest = minPrice(product);
  return product.variants.some((v) => v.isActive && effectivePrice(product, v) !== lowest);
}

/**
 * Server-safe product card. `showQuickAdd` renders a client button for simple products
 * (products with variants link to the detail page instead; the `minimal` layout has no button).
 *
 * The photo link repeats the title link (same URL), so it is out of the tab order and hidden from screen readers:
 * one named link per product, plus its button (medical-01, sports-05: 16 tab stops for 8 cards).
 */
export function ProductCard({ product, ctx, layout = "grid", showQuickAdd = false, hideFeaturedBadge = false, imageSizes, showCodChip = false, className }: ProductCardProps) {
  const lang = ctx.lang;
  const name = t(product.name, lang);
  const href = `/shop/${product.slug}`;
  const inStock = isInStock(product);
  const hasVariants = product.variants.length > 0;
  const lowest = minPrice(product);
  // A variant with its own price makes the product-level compare price meaningless, so the struck-through price and
  // the "-12%" badge only show when every variant sells at the base price (or there are no variants).
  const comparePrice = product.variants.every((v) => effectivePrice(product, v) === product.price) ? product.comparePrice : null;
  const pct = salePercent(product.price, comparePrice);
  const from = showsFromPrice(product) ? t(sui.from, lang) : undefined;
  // opt-in chip: cash on delivery for this product alone (no advance, not made to order)
  const codChip = showCodChip && product.codAllowed && !product.madeToOrder && product.advanceType === "NONE";

  const badges = (
    // one wrapping row (not a stack), so "-12%" and "Featured" sit side by side instead of covering the photo. A size
    // container: on cards too narrow for both (2-column grids on 320–339px phones: a 120px row, the pair needs ~123px),
    // "Featured" gives way to the discount, so the pair never breaks into two rows on some screens and one on others.
    <div className="pointer-events-none absolute inset-x-2 top-2 flex flex-wrap items-start gap-1 @container">
      {/* dir="ltr" keeps "-12%" from being reordered to "12%-" in Urdu; the word badges are 13px in Urdu (Nastaliq floor) */}
      {pct ? (
        <span dir="ltr" className="rounded-[var(--t-radius)] bg-t-accent px-2 py-0.5 text-[11px] font-bold uppercase text-t-accent-fg">
          -{pct}%
        </span>
      ) : null}
      {product.isFeatured && !hideFeaturedBadge ? (
        <span className={cn("inline-flex items-center gap-1 rounded-[var(--t-radius)] bg-t-primary px-2 py-0.5 text-[11px] font-semibold text-t-primary-fg rtl:text-[13px] rtl:leading-6", pct && "@max-[8rem]:hidden rtl:@max-[8.5rem]:hidden")}>
          <Sparkles className="size-3" /> {t(ui.featured, lang)}
        </span>
      ) : null}
      {product.madeToOrder ? (
        // prepared after the order (lead time, advance): never shown as ready stock
        <span className="inline-flex items-center gap-1 rounded-[var(--t-radius)] bg-t-dark/85 px-2 py-0.5 text-[11px] font-semibold text-t-dark-fg rtl:text-[13px] rtl:leading-6">
          <Hourglass className="size-3" aria-hidden="true" /> {t(sui.madeToOrder, lang)}
        </span>
      ) : null}
      {product.requiresPrescription ? (
        // theme secondary (a fixed sky-600 clashed with green / amber pharmacy palettes); distinct from the primary "Featured" badge
        <span className="inline-flex items-center gap-1 rounded-[var(--t-radius)] bg-t-secondary px-2 py-0.5 text-[11px] font-semibold text-t-secondary-fg rtl:text-[13px] rtl:leading-6">
          <FileHeart className="size-3" /> {t(rxLabel, lang)}
        </span>
      ) : null}
    </div>
  );

  const soldOut = !inStock ? (
    <div className="absolute inset-0 flex items-center justify-center bg-t-bg/60">
      <span className="rounded-[var(--t-radius)] bg-t-dark px-3 py-1 text-xs font-semibold uppercase tracking-wide text-t-dark-fg rtl:tracking-normal">{t(sui.soldOut, lang)}</span>
    </div>
  ) : null;

  if (layout === "list") {
    return (
      <article className={cn("t-card group relative flex gap-4 p-3 transition hover:shadow-md", className)}>
        <Link href={href} className="relative block w-28 shrink-0 overflow-hidden rounded-[var(--t-radius)] bg-t-muted sm:w-36" tabIndex={-1} aria-hidden="true">
          <Img src={product.images[0]} alt={name} sizes={LIST_CARD_SIZES} crop={1} className="aspect-square h-full w-full object-cover transition duration-300 group-hover:scale-105" />
          {badges}
          {soldOut}
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          {product.category ? <span className="text-xs text-t-muted-fg rtl:mb-1 rtl:leading-6">{t(product.category.name, lang)}</span> : null}
          <h3 className="font-heading line-clamp-2 text-base font-semibold leading-snug">
            <Link href={href} className="hover:text-t-primary-ink">
              {name}
            </Link>
          </h3>
          {t(product.shortDesc, lang) ? <p className="mt-1 line-clamp-2 text-sm text-t-muted-fg">{t(product.shortDesc, lang)}</p> : null}
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
            {/* the discount already shows as the image badge */}
            <PriceTag price={lowest} comparePrice={comparePrice} from={from} showPercent={false} lang={lang} />
            {showQuickAdd && inStock && !hasVariants ? (
              <QuickAddButton product={product} lang={lang} />
            ) : (
              <Link href={href} className="t-btn t-btn-outline px-3 py-2 text-sm">
                {t(ui.viewDetails, lang)}
              </Link>
            )}
          </div>
        </div>
      </article>
    );
  }

  if (layout === "minimal") {
    return (
      <article className={cn("group relative", className)}>
        <Link href={href} className="relative block overflow-hidden rounded-[var(--t-radius)] bg-t-muted" tabIndex={-1} aria-hidden="true">
          <Img src={product.images[0]} alt={name} sizes={imageSizes ?? DEFAULT_CARD_SIZES} crop={1} className="aspect-square w-full object-cover transition duration-300 group-hover:scale-105" />
          {badges}
          {soldOut}
        </Link>
        <h3 className="mt-2 line-clamp-1 text-sm font-medium">
          <Link href={href} className="hover:text-t-primary-ink">
            {name}
          </Link>
        </h3>
        <PriceTag price={lowest} comparePrice={comparePrice} from={from} size="sm" showPercent={false} lang={lang} />
      </article>
    );
  }

  return (
    <article className={cn("t-card group relative flex flex-col overflow-hidden transition hover:shadow-md", className)}>
      <Link href={href} className="relative block overflow-hidden bg-t-muted" tabIndex={-1} aria-hidden="true">
        <Img src={product.images[0]} alt={name} sizes={imageSizes ?? DEFAULT_CARD_SIZES} crop={1} className="aspect-square w-full object-cover transition duration-300 group-hover:scale-105" />
        {product.images[1] ? (
          <Img src={product.images[1]} alt="" sizes={imageSizes ?? DEFAULT_CARD_SIZES} crop={1} className="absolute inset-0 aspect-square w-full object-cover opacity-0 transition duration-300 group-hover:opacity-100" aria-hidden="true" />
        ) : null}
        {badges}
        {soldOut}
      </Link>
      {/* a size container: narrow cards (phones, 3-4 column tablet grids, Urdu at 1024) stack the price over the button */}
      <div className="@container flex flex-1 flex-col p-3 sm:p-4">
        {product.category ? <span className="text-xs text-t-muted-fg rtl:mb-1 rtl:leading-6">{t(product.category.name, lang)}</span> : null}
        <h3 className="font-heading line-clamp-2 text-sm font-semibold leading-snug sm:text-base">
          <Link href={href} className="hover:text-t-primary-ink">
            {name}
          </Link>
        </h3>
        {/* price and button side by side from 15.5rem of card width, stacked (full-width button) below it, so a long
            price never meets "آپشن منتخب کریں"; cards in one grid row share a width, so the row stays uniform. 15.5rem
            (not 16rem) so the 4-column desktop grid (255px) matches the 3-column one (home teasers vs /shop) */}
        <div className="mt-auto flex flex-col items-stretch gap-2 pt-3 @[15.5rem]:flex-row @[15.5rem]:items-end @[15.5rem]:justify-between">
          {/* the discount already shows as the image badge */}
          {codChip ? (
            <div className="min-w-0">
              <PriceTag price={lowest} comparePrice={comparePrice} from={from} showPercent={false} lang={lang} />
              <span className="mt-1 flex items-center gap-1 text-[11px] text-t-muted-fg rtl:text-[13px]">
                <Banknote className="size-3" aria-hidden="true" /> {t(sui.codAvailable, lang)}
              </span>
            </div>
          ) : (
            <PriceTag price={lowest} comparePrice={comparePrice} from={from} showPercent={false} lang={lang} className="min-w-0" />
          )}
          {showQuickAdd ? (
            inStock && !hasVariants ? (
              <QuickAddButton product={product} lang={lang} className="shrink-0" />
            ) : inStock ? (
              // filled like "Add", so one grid row never mixes outlined and filled actions; shown on phones too. Stacked
              // (full-width, ~150px on 2-column phones) it drops the icon and side padding, and below 8rem (320px
              // phones) the type steps down (2px less font = 1px x leading more padding per side), so the label stays
              // on one line exactly as tall as "+ Add" in the next card, in English and Urdu
              <Link
                href={href}
                className="t-btn t-btn-primary shrink-0 px-3 py-2 text-sm @max-[15.5rem]:px-2 @max-[8rem]:py-[calc(0.5rem+var(--tw-leading,1.25)*1px)] @max-[8rem]:text-xs"
                aria-label={`${t(chooseOptions, lang)}: ${name}`}
              >
                <SlidersHorizontal className="size-4 @max-[15.5rem]:hidden" aria-hidden="true" />
                <span>{t(chooseOptions, lang)}</span>
              </Link>
            ) : null
          ) : null}
        </div>
      </div>
    </article>
  );
}
