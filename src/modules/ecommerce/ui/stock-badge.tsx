import { cn } from "@/lib/utils";
import type { LangCtx, VariantDTO } from "../types";
import { LOW_STOCK, stockLabel, stockState, type StockProduct } from "./stock-state";

/**
 * Tints mixed into the page background and inks mixed with the text colour, so the pill is a soft pastel on light
 * themes and a dark tint with light text on dark ones (fixed -50 pastels glared on dark pages). About 5:1 or more
 * on light and dark themes (a 55% ink: 70% was 4.1:1 on gifts-04's dark green). Made to order uses the sky tone:
 * not a warning, not "ready to ship".
 */
const TONE = {
  out: "bg-[color-mix(in_srgb,#ef4444_12%,var(--t-bg))] text-[color-mix(in_srgb,#dc2626_55%,var(--t-fg))]",
  low: "bg-[color-mix(in_srgb,#f59e0b_15%,var(--t-bg))] text-[color-mix(in_srgb,#b45309_55%,var(--t-fg))]",
  in: "bg-[color-mix(in_srgb,#10b981_15%,var(--t-bg))] text-[color-mix(in_srgb,#047857_55%,var(--t-fg))]",
  mto: "bg-[color-mix(in_srgb,#0ea5e9_14%,var(--t-bg))] text-[color-mix(in_srgb,#0369a1_55%,var(--t-fg))]",
} as const;

/** In stock / only N left / sold out / made to order · ships in ~N days pill (a pill on rounded themes, square on radius-none ones). */
export function StockBadge({
  product,
  variant,
  ctx,
  lowThreshold = LOW_STOCK,
  className,
}: {
  product: StockProduct;
  variant?: Pick<VariantDTO, "stock"> | null;
  ctx: LangCtx;
  lowThreshold?: number;
  className?: string;
}) {
  const state = stockState(product, variant, lowThreshold);
  const base = "inline-flex items-center gap-1 rounded-[calc(var(--t-radius,9999px)*1000)] px-2 py-0.5 text-xs font-semibold";
  return <span className={cn(base, TONE[state.kind], className)}>{stockLabel(state, ctx.lang)}</span>;
}
