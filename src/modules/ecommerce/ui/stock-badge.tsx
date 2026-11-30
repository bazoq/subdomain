import { t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { availableStock } from "../pricing";
import type { LangCtx, ProductDTO, VariantDTO } from "../types";
import { fmt, sui } from "./strings";

/**
 * Tints mixed into the page background and inks mixed with the text colour, so the pill is a soft pastel on light
 * themes and a dark tint with light text on dark ones (fixed -50 pastels glared on dark pages). About 5:1 or more
 * on light and dark themes (a 55% ink: 70% was 4.1:1 on gifts-04's dark green).
 */
const TONE = {
  out: "bg-[color-mix(in_srgb,#ef4444_12%,var(--t-bg))] text-[color-mix(in_srgb,#dc2626_55%,var(--t-fg))]",
  low: "bg-[color-mix(in_srgb,#f59e0b_15%,var(--t-bg))] text-[color-mix(in_srgb,#b45309_55%,var(--t-fg))]",
  in: "bg-[color-mix(in_srgb,#10b981_15%,var(--t-bg))] text-[color-mix(in_srgb,#047857_55%,var(--t-fg))]",
} as const;

/** In stock / low stock / out of stock pill (a pill on rounded themes, square on radius-none ones). */
export function StockBadge({
  product,
  variant,
  ctx,
  lowThreshold = 5,
  className,
}: {
  product: Pick<ProductDTO, "trackStock" | "stock" | "variants">;
  variant?: Pick<VariantDTO, "stock"> | null;
  ctx: LangCtx;
  lowThreshold?: number;
  className?: string;
}) {
  const avail = availableStock(product, variant);
  const base = "inline-flex items-center gap-1 rounded-[calc(var(--t-radius,9999px)*1000)] px-2 py-0.5 text-xs font-semibold";
  if (avail <= 0) return <span className={cn(base, TONE.out, className)}>{t(ui.outOfStock, ctx.lang)}</span>;
  if (Number.isFinite(avail) && avail <= lowThreshold) return <span className={cn(base, TONE.low, className)}>{fmt(t(sui.lowStock, ctx.lang), { n: avail })}</span>;
  return <span className={cn(base, TONE.in, className)}>{t(ui.inStock, ctx.lang)}</span>;
}
