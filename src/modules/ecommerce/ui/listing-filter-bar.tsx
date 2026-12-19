"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
import type { LangCtx } from "../types";
import { shopHref } from "../shop-params";
import type { ProductSort } from "../queries";
import { PRICE_BANDS, bandValue, parseBand, withListingFilters, type ListingFilters } from "./listing-filters";
import { sui } from "./strings";

/**
 * Made to order / In stock toggles, a steel select and a price band select under the search bar. Each change loads the
 * listing again from page 1 with `?mto=1&stock=1&steel=…&min=…&max=…`, keeping the search, sort and collection tags.
 */
export function ListingFilterBar({
  ctx,
  basePath,
  current,
  options,
  className,
}: {
  ctx: LangCtx;
  /** listing path: "/shop" or "/shop/c/<slug>" */
  basePath: string;
  current: { q?: string; sort?: ProductSort; tags?: string[]; filters: ListingFilters };
  /** what the unfiltered listing offers: the toggle / select appear only when they can narrow it */
  options: { mto: boolean; steels: { key: string; label: string; count: number }[] };
  className?: string;
}) {
  const router = useRouter();
  const lang = ctx.lang;
  const f = current.filters;
  const go = (next: ListingFilters) => router.push(withListingFilters(shopHref(basePath, { q: current.q, sort: current.sort, tags: current.tags }), next), { scroll: false });
  const band = f.min !== undefined || f.max !== undefined ? bandValue({ min: f.min, max: f.max }) : "";
  const knownBand = !band || PRICE_BANDS.some((b) => bandValue(b) === band);
  const bandLabel = (b: { min?: number; max?: number }) =>
    b.min === undefined ? `≤ ${formatPKR(b.max ?? 0, { lang })}` : b.max === undefined ? `${formatPKR(b.min, { lang })}+` : `${formatPKR(b.min, { lang })} – ${formatPKR(b.max, { lang })}`;

  const chip = (on: boolean) =>
    cn(
      "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition",
      on ? "border-t-primary bg-t-primary text-t-primary-fg" : "border-t-border bg-t-bg text-t-fg hover:border-t-primary",
    );

  return (
    <div role="group" aria-label={t(sui.filters, lang)} className={cn("flex flex-wrap items-center gap-2", className)}>
      {options.mto || f.mto ? (
        <button type="button" aria-pressed={f.mto} onClick={() => go({ ...f, mto: !f.mto })} className={chip(f.mto)}>
          {f.mto ? <Check className="size-3.5" aria-hidden="true" /> : null}
          {t(sui.filterMto, lang)}
        </button>
      ) : null}
      <button type="button" aria-pressed={f.inStock} onClick={() => go({ ...f, inStock: !f.inStock })} className={chip(f.inStock)}>
        {f.inStock ? <Check className="size-3.5" aria-hidden="true" /> : null}
        {t(sui.filterInStock, lang)}
      </button>
      {options.steels.length > 1 || f.steel ? (
        <>
          <label htmlFor="shop-steel" className="sr-only">
            {t(sui.filterSteel, lang)}
          </label>
          <select id="shop-steel" value={f.steel ?? ""} onChange={(e) => go({ ...f, steel: e.target.value || undefined })} className="t-input w-auto min-w-36 py-1.5 text-sm">
            <option value="">{t(sui.anySteel, lang)}</option>
            {options.steels.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label} ({s.count})
              </option>
            ))}
            {f.steel && !options.steels.some((s) => s.key === f.steel) ? <option value={f.steel}>{f.steel}</option> : null}
          </select>
        </>
      ) : null}
      <label htmlFor="shop-price" className="sr-only">
        {t(sui.priceRange, lang)}
      </label>
      <select
        id="shop-price"
        value={band}
        onChange={(e) => {
          const b = parseBand(e.target.value);
          go({ ...f, min: b.min, max: b.max });
        }}
        className="t-input w-auto min-w-36 py-1.5 text-sm"
      >
        <option value="">{t(sui.anyPrice, lang)}</option>
        {PRICE_BANDS.map((b) => (
          <option key={bandValue(b)} value={bandValue(b)}>
            {bandLabel(b)}
          </option>
        ))}
        {!knownBand ? <option value={band}>{bandLabel({ min: f.min, max: f.max })}</option> : null}
      </select>
      {f.mto || f.inStock || f.steel || band ? (
        <button type="button" onClick={() => go({ mto: false, inStock: false })} className="text-sm text-t-muted-fg underline underline-offset-2 hover:text-t-fg">
          {t(sui.clearFilters, lang)}
        </button>
      ) : null}
    </div>
  );
}
