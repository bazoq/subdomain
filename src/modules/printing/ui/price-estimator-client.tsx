"use client";

import * as React from "react";
import Link from "next/link";
import { Calculator } from "lucide-react";
import { cn, formatPKR } from "@/lib/utils";
import type { PriceTier } from "@/modules/shared/content-types";
import { isPerSqFt, tiersAreUnitRates } from "@/modules/printing/tiers";

export type EstimatorService = { id: string; label: string; tiers: PriceTier[]; priceFrom: number | null; priceNote: string | null };

/**
 * Price estimate from `Service.features` tiers `[{ qty, price }]`.
 * Totals (price = total for that qty): between tiers we interpolate linearly; beyond the last tier we extrapolate
 * with the last unit price. Unit rates (`perUnit`, see `tiersAreUnitRates`: 1 sq ft → Rs 180, 50 → Rs 166): the
 * quantity times the rate of the highest break it reaches (below the first break, the first rate as an estimate).
 */
export function estimate(tiers: PriceTier[], qty: number, perUnit = false): { total: number; exact: boolean } | null {
  if (!tiers.length || qty <= 0) return null;
  if (perUnit) {
    const rate = tiers.reduce((r, x) => (qty >= x.qty ? x.price : r), tiers[0].price);
    return { total: Math.round(rate * qty), exact: qty >= tiers[0].qty };
  }
  const hit = tiers.find((t) => t.qty === qty);
  if (hit) return { total: hit.price, exact: true };
  const first = tiers[0];
  if (qty < first.qty) return { total: Math.round((first.price / first.qty) * qty), exact: false };
  for (let i = 0; i < tiers.length - 1; i++) {
    const a = tiers[i];
    const b = tiers[i + 1];
    if (qty > a.qty && qty < b.qty) {
      const ratio = (qty - a.qty) / (b.qty - a.qty);
      return { total: Math.round(a.price + (b.price - a.price) * ratio), exact: false };
    }
  }
  const last = tiers[tiers.length - 1];
  return { total: Math.round((last.price / last.qty) * qty), exact: false };
}

/**
 * Ink of the result box's small print ("Estimated price", "per piece · 500 pcs", "per 100 cards", the GST note):
 * the AA muted ink (`--t-muted-fg` is AA on bg, muted and card), not the inherited text at opacity-70, which fell to
 * 3.3–3.5:1 on printing-01/03 (axe color-contrast). The on-dark variant keeps a light ink.
 */
export function estimatorSoftText(light?: boolean): string {
  return light ? "text-t-dark-fg/80" : "text-t-muted-fg";
}

export function PriceEstimatorClient({ lang, services, className, light, quoteHref = "/quote" }: { lang: "en" | "ur"; services: EstimatorService[]; className?: string; light?: boolean; quoteHref?: string }) {
  const ur = lang === "ur";
  const usable = services.filter((s) => s.tiers.length || s.priceFrom != null);
  const [sid, setSid] = React.useState(usable[0]?.id ?? "");
  const [qty, setQty] = React.useState(usable[0]?.tiers[0]?.qty ?? 100);
  const svc = usable.find((s) => s.id === sid);
  const unitRates = !!svc && tiersAreUnitRates(svc.tiers);
  const est = svc ? estimate(svc.tiers, qty, unitRates) : null;
  // per-sq-ft services (signage, flex): the quantity is an area, not a piece count
  const area = isPerSqFt(svc?.priceNote);
  const id = React.useId();
  const soft = estimatorSoftText(light);

  if (!usable.length) return null;

  return (
    // own text colour: inside a dark band the card would otherwise inherit light text on its white background.
    // `light` is the translucent on-dark variant (.t-card is in @layer components, so bg-white/5 wins).
    <div className={cn("t-card p-6 sm:p-8", light ? "border-white/10 bg-white/5 text-t-dark-fg" : "text-t-fg", className)}>
      {/* h2: the card follows the page h1 (/quote, the printing-03 hero); an h3 skipped a level */}
      <h2 className="font-heading flex items-center gap-2 text-xl font-bold">
        <Calculator className="size-5 text-t-primary" aria-hidden /> {ur ? "فوری قیمت کا اندازہ" : "Instant price estimate"}
      </h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label htmlFor={`${id}-s`} className="block text-sm font-medium">
          {ur ? "پروڈکٹ" : "Product"}
          <select
            id={`${id}-s`}
            className="t-input mt-1.5 text-t-fg"
            value={sid}
            onChange={(e) => {
              setSid(e.target.value);
              const next = usable.find((s) => s.id === e.target.value);
              if (next?.tiers[0]) setQty(next.tiers[0].qty);
            }}
          >
            {usable.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={`${id}-q`} className="block text-sm font-medium">
          {area ? (ur ? "رقبہ (مربع فٹ)" : "Area (sq ft)") : ur ? "تعداد" : "Quantity"}
          <input id={`${id}-q`} type="number" min={1} inputMode="numeric" className="t-input mt-1.5 text-t-fg" value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} list={`${id}-tiers`} />
          {svc?.tiers.length ? (
            <datalist id={`${id}-tiers`}>
              {svc.tiers.map((t) => (
                <option key={t.qty} value={t.qty} />
              ))}
            </datalist>
          ) : null}
        </label>
      </div>
      {svc?.tiers.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {svc.tiers.map((t) => (
            <button key={t.qty} type="button" onClick={() => setQty(t.qty)} className={cn("rounded-[var(--t-radius)] border px-2.5 py-1 text-xs font-medium transition", qty === t.qty ? "border-t-primary bg-t-primary text-t-primary-fg" : light ? "border-white/20 hover:bg-white/10" : "border-t-border hover:bg-t-muted")}>
              {t.qty.toLocaleString("en-PK")}
            </button>
          ))}
        </div>
      ) : null}
      <div className={cn("mt-6 rounded-[var(--t-radius)] p-5", light ? "bg-t-primary/10" : "bg-t-muted")} aria-live="polite">
        {est ? (
          <>
            <p className={cn("text-sm", soft)}>{est.exact ? (ur ? "قیمت" : "Price") : ur ? "تخمینی قیمت" : "Estimated price"}</p>
            <p className="font-heading text-3xl font-extrabold text-t-primary">{formatPKR(est.total, { lang })}</p>
            <p className={cn("mt-1 text-xs", soft)}>
              {/* a listed unit rate is the real rate, not an average */}
              {unitRates && est.exact ? "" : "≈ "}
              {formatPKR(Math.round((est.total / qty) * 100) / 100, { lang })} {area ? (ur ? "فی مربع فٹ" : "per sq ft") : ur ? "فی پیس" : "per piece"} · {qty.toLocaleString("en-PK")} {area ? (ur ? "مربع فٹ" : "sq ft") : ur ? "پیس" : "pcs"}
            </p>
          </>
        ) : svc?.priceFrom != null ? (
          <>
            <p className={cn("text-sm", soft)}>{ur ? "قیمت شروع" : "Starting from"}</p>
            <p className="font-heading text-3xl font-extrabold text-t-primary">{formatPKR(svc.priceFrom, { lang })}</p>
            {svc.priceNote ? <p className={cn("mt-1 text-xs", soft)}>{svc.priceNote}</p> : null}
          </>
        ) : (
          <p className="text-sm">{ur ? "اس پروڈکٹ کی قیمت کے لیے ہم سے رابطہ کریں۔" : "Contact us for pricing on this product."}</p>
        )}
        <p className={cn("mt-3 text-xs", soft)}>
          {area
            ? ur
              ? "حتمی قیمت سائز، میٹیریل اور فٹنگ پر منحصر ہے۔ GST لاگو ہو سکتا ہے۔"
              : "Final price depends on size, material and fitting. GST may apply."
            : ur
              ? "حتمی قیمت میٹیریل، فنشنگ اور ڈیزائن پر منحصر ہے۔ GST لاگو ہو سکتا ہے۔"
              : "Final price depends on material, finishing and artwork. GST may apply."}
        </p>
      </div>
      {/* an area (sq ft) is not the quote form's piece count, so only a piece quantity is passed on */}
      <Link href={`${quoteHref}?service=${encodeURIComponent(sid)}${area ? "" : `&qty=${qty}`}`} className="t-btn t-btn-primary mt-5 w-full sm:w-auto">
        {ur ? "درست قیمت حاصل کریں" : "Get an exact quote"}
      </Link>
    </div>
  );
}
