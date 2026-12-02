import { asLocalized, type PriceTier } from "@/modules/shared/content-types";

/**
 * How to read `Service.features` price tiers `[{ qty, price }]` (no "use client"/"server-only": the service detail
 * page, the quote form wrapper and the client estimator all use it). A tier is either the total for that quantity
 * (100 cards → Rs 1,200, 500 → Rs 4,200) or a per-unit rate with volume breaks (1 sq ft → Rs 180, 50 → Rs 166;
 * boxes from 500 → Rs 45 each). Totals always grow with the quantity and rates never do, so two or more tiers whose
 * price never rises are rates. A single tier is read as a total, as before.
 */
export function tiersAreUnitRates(tiers: PriceTier[]): boolean {
  return tiers.length > 1 && tiers.every((x, i) => i === 0 || x.price <= tiers[i - 1].price);
}

/** "per sq ft", "Rs/sft", "per square foot", "فی مربع فٹ": the service is priced by area (signage, flex, vinyl). */
export function isPerSqFt(note: string | null | undefined): boolean {
  return !!note && /\bsq\.?\s*f(?:ee)?t\b|\bsft\b|\bsquare\s+f(?:oo|ee)t\b|مربع\s*فٹ/i.test(note);
}

/** `isPerSqFt` for a `Service.priceNote` Json column, in either language. */
export function servicePerSqFt(priceNote: unknown): boolean {
  const note = asLocalized(priceNote);
  return isPerSqFt(note.en) || isPerSqFt(note.ur);
}
