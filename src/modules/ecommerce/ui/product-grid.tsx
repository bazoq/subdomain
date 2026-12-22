import type { ReactNode } from "react";
import { PackageSearch } from "lucide-react";
import { ls, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { gridClassOverrides, gridSizes } from "@/lib/responsive-image";
import type { LangCtx, ProductDTO } from "../types";
import { ProductCard, type ProductCardLayout, type ProductCardProps } from "./product-card";
import { sui } from "./strings";

/** A product card component (the shared `ProductCard`, or a template's own one, see `TemplateComponents.ProductCard`). */
export type ProductCardComponent = (props: ProductCardProps) => ReactNode | Promise<ReactNode>;

/**
 * The template's own card when the grid is rendered on a tenant site whose template exports one, so /shop, category
 * pages, related products and `FeaturedProducts` match the template's home grid. Loaded lazily (the template module is
 * already loaded for the page, and a static import would be circular: templates import this grid).
 */
async function templateCard(ctx: LangCtx): Promise<ProductCardComponent | undefined> {
  const id = (ctx as { template?: { id?: unknown } }).template?.id;
  if (typeof id !== "string") return undefined;
  try {
    const { loadTemplateComponents } = await import("@/templates/load");
    return (await loadTemplateComponents(id)).ProductCard;
  } catch {
    return undefined;
  }
}

/** Default visually hidden heading of a page-level grid (`srHeading`). */
const productsHeading = ls("Products", "مصنوعات");

/** last card of an odd count centred in a 2-column grid (phones: gap-3; sm and up: gap-5) */
const CENTER_LAST_PHONE = "max-sm:[&>:last-child:nth-child(odd)]:col-span-2 max-sm:[&>:last-child:nth-child(odd)]:w-[calc((100%-0.75rem)/2)] max-sm:[&>:last-child:nth-child(odd)]:justify-self-center";
const CENTER_LAST_SM = "sm:[&>:last-child:nth-child(odd)]:col-span-2 sm:[&>:last-child:nth-child(odd)]:w-[calc((100%-1.25rem)/2)] sm:[&>:last-child:nth-child(odd)]:justify-self-center";
const CENTER_LAST_TABLET =
  "sm:max-lg:[&>:last-child:nth-child(odd)]:col-span-2 sm:max-lg:[&>:last-child:nth-child(odd)]:w-[calc((100%-1.25rem)/2)] sm:max-lg:[&>:last-child:nth-child(odd)]:justify-self-center";

const SM_COLS = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3" } as const;
const LG_COLS = { 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5" } as const;
const DEFAULT_COLS = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-3 lg:grid-cols-4", 5: "sm:grid-cols-3 lg:grid-cols-5" } as const;
/** Column counts behind DEFAULT_COLS (sm, lg), for the card photo `sizes`. */
const DEFAULT_COUNTS = { 2: [2, 2], 3: [2, 3], 4: [3, 4], 5: [3, 5] } as const;

/** Card photo width in a list row: `w-28 sm:w-36` (see ProductCard). */
const LIST_SIZES = "(min-width: 640px) 144px, 112px";

/**
 * Card photo `sizes` of a grid: 2 columns on phones, `sm` / `lg` from `gridColumns` (gap-3 sm:gap-5), with the
 * columns and gaps a caller's own `className` sets (`sm:grid-cols-2 md:grid-cols-4`, `gap-2 sm:gap-3`), since those
 * win over the grid's classes (kitchen-02 drew 4 columns from md while the photos were sized for 3).
 */
export function productGridImageSizes(cols: { sm: number; lg: number }, callerClassName?: string): string {
  return gridSizes({ base: 2, sm: cols.sm, lg: cols.lg, ...gridClassOverrides(callerClassName) });
}

/**
 * Column classes that avoid a lone card in the last row (e.g. 9 products in 4 columns → 3 × 3, 8 products at tablet
 * width → 2 × 4 instead of 3 + 3 + 2). An odd count in a 2-column grid centres its last card. Callers that set their
 * own `grid-cols-*`, gap or last-child rules in `className` keep the plain column classes.
 */
function gridColumns(columns: 2 | 3 | 4 | 5, n: number, callerClassName?: string): { className: string; sm: number; lg: number } {
  if (/grid-cols|gap-|last-child/.test(callerClassName ?? "")) return { className: DEFAULT_COLS[columns], sm: DEFAULT_COUNTS[columns][0], lg: DEFAULT_COUNTS[columns][1] };
  const odd = n % 2 === 1 && n > 1;
  if (columns === 2) return { className: cn(SM_COLS[2], odd && CENTER_LAST_PHONE, odd && CENTER_LAST_SM), sm: 2, lg: 2 };

  // tablet (sm–lg): 2 columns for 2/3-column grids; 3 for wider ones unless that leaves a short last row and 2 does not
  const sm: 2 | 3 = columns === 3 || (n % 3 !== 0 && n % 2 === 0) ? 2 : 3;
  // desktop: fewer products than columns fill one row; otherwise drop a column when that makes every row full
  let lg: 2 | 3 | 4 | 5 = columns;
  if (n >= 3 && n < columns) lg = n as 3 | 4;
  else if (columns >= 4 && n > columns && n % columns !== 0 && n % (columns - 1) === 0) lg = (columns - 1) as 3 | 4;
  return { className: cn(SM_COLS[sm], LG_COLS[lg], odd && CENTER_LAST_PHONE, odd && sm === 2 && CENTER_LAST_TABLET), sm, lg };
}

/** Responsive product grid (or stacked list) with an empty state. */
export async function ProductGrid({
  products,
  ctx,
  layout = "grid",
  showQuickAdd = false,
  columns = 4,
  emptyText,
  hideFeaturedBadge,
  card,
  srHeading,
  className,
}: {
  products: ProductDTO[];
  ctx: LangCtx;
  layout?: ProductCardLayout;
  showQuickAdd?: boolean;
  /** desktop column count for grid/minimal layouts */
  columns?: 2 | 3 | 4 | 5;
  emptyText?: string;
  /** hide the "Featured" badge; by default it is hidden when every product in the grid is featured (it would mark nothing) */
  hideFeaturedBadge?: boolean;
  /** card component; defaults to the site template's `ProductCard` when it has one, else the shared card. `null` forces the shared card. */
  card?: ProductCardComponent | null;
  /**
   * Visually hidden h2 before the grid, for pages whose only visible heading is the h1 (/shop, /shop/c/*), so the
   * cards' h3 names do not skip a level. `true` = "Products" / "مصنوعات". Leave it off under a section heading.
   */
  srHeading?: boolean | string;
  className?: string;
}) {
  if (!products.length) {
    return (
      <div className={cn("t-card flex flex-col items-center justify-center px-6 py-16 text-center", className)}>
        <PackageSearch className="mb-3 size-10 text-t-muted-fg" />
        <p className="font-medium">{emptyText ?? t(sui.noProducts, ctx.lang)}</p>
      </div>
    );
  }
  const Card: ProductCardComponent = (card === undefined ? await templateCard(ctx) : card) ?? ProductCard;
  const hideFeatured = hideFeaturedBadge ?? (products.length > 1 && products.every((p) => p.isFeatured));
  const cols = gridColumns(columns, products.length, className);
  // photo width per breakpoint (2 columns on phones, gap-3 sm:gap-5, or the caller's columns), so cards load a
  // right-sized candidate
  const imageSizes = layout === "list" ? LIST_SIZES : productGridImageSizes(cols, className);
  const grid = (
    <div className={cn(layout === "list" ? "flex flex-col gap-3" : cn("grid grid-cols-2 gap-3 sm:gap-5", cols.className), className)}>
      {products.map((p) => (
        <Card key={p.id} product={p} ctx={ctx} layout={layout} showQuickAdd={showQuickAdd} hideFeaturedBadge={hideFeatured} imageSizes={imageSizes} />
      ))}
    </div>
  );
  if (!srHeading) return grid;
  // a sibling, not a grid child: the odd-last-card rules count children; sr-only is absolutely positioned (no gap)
  return (
    <>
      <h2 className="sr-only">{typeof srHeading === "string" ? srHeading : t(productsHeading, ctx.lang)}</h2>
      {grid}
    </>
  );
}
