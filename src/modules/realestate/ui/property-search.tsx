"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import type { SiteContext } from "@/templates/types";
import { ls, t, ui } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
import { PROPERTY_TYPES, RENT_PRICE_STEPS, SALE_PRICE_STEPS, type Purpose } from "../constants";
import { cityLabel, propertiesHref, typeLabel } from "../helpers";
import { rs } from "../strings";

export interface PropertySearchValues {
  purpose?: string;
  type?: string;
  city?: string;
  minPrice?: string;
  maxPrice?: string;
  bedrooms?: string;
  q?: string;
  sort?: string;
}

/** Short enough for the narrowest keyword field; the full hint stays in the accessible label. */
const keywordPlaceholder = ls("Area or society", "علاقہ یا سوسائٹی");
/** Visible placeholders of the price selects: the full Urdu "… قیمت" labels overflow the field; the sr-only labels keep them. */
const minShort = ls("Min price", "کم از کم");
const maxShort = ls("Max price", "زیادہ سے زیادہ");
/** Any-purpose price scale: sale and monthly-rent steps together. */
const ANY_PRICE_STEPS = [...RENT_PRICE_STEPS, ...SALE_PRICE_STEPS].sort((a, b) => a - b);

/**
 * Search bar for heroes and the listing page: Buy/Rent toggle, type, city, price range, beds, keyword → GET /properties.
 * Price steps switch between sale (Lac/Crore) and rent (monthly) scales when the purpose toggles.
 * `defaultPurpose=""` (the listing page) adds an "All" tab that is active while no purpose is chosen;
 * heroes keep "Buy" preselected.
 */
export function PropertySearch({
  ctx,
  cities = [],
  current = {},
  className,
  variant = "card",
  showKeyword = true,
  defaultPurpose = "SALE",
}: {
  ctx: SiteContext;
  cities?: { value: string; count?: number }[] | string[];
  current?: PropertySearchValues;
  className?: string;
  variant?: "card" | "plain";
  showKeyword?: boolean;
  defaultPurpose?: Purpose | "";
}) {
  const lang = ctx.lang;
  const initial: Purpose | "" = current.purpose === "RENT" || current.purpose === "SALE" ? current.purpose : defaultPurpose;
  const [purpose, setPurpose] = React.useState<Purpose | "">(initial);
  const steps = purpose === "RENT" ? RENT_PRICE_STEPS : purpose === "SALE" ? SALE_PRICE_STEPS : ANY_PRICE_STEPS;
  const tabs: (Purpose | "")[] = defaultPurpose === "" ? ["", "SALE", "RENT"] : ["SALE", "RENT"];
  const tabLabel = (p: Purpose | "") => (p === "SALE" ? t(rs.buy, lang) : p === "RENT" ? t(rs.rent, lang) : t(ui.all, lang));
  const cityList = cities.map((c) => (typeof c === "string" ? { value: c, count: undefined } : c));
  const cityKnown = current.city && !cityList.some((c) => c.value === current.city) ? [{ value: current.city, count: undefined }, ...cityList] : cityList;
  // Chrome clips Nastaliq's tall strokes inside form controls (کوئی reads as لوئی whatever the height),
  // so Urdu selects/inputs use a Naskh face; Latin text keeps the template's body font.
  const router = useRouter();
  // A plain GET form sends every field, blank ones too (?q=&type=&minPrice=…). With JS, navigate to a clean URL
  // holding only the chosen filters; without JS the native submit still works.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const params: Record<string, string> = {};
    for (const [k, v] of new FormData(e.currentTarget)) if (typeof v === "string" && v.trim()) params[k] = v.trim();
    router.push(propertiesHref(params));
  };
  const sel = "t-input h-11 py-0 rtl:[font-family:var(--t-font-body-latin,ui-sans-serif),'Noto_Naskh_Arabic','Segoe_UI',Tahoma,sans-serif] rtl:px-2.5 rtl:text-sm";

  return (
    <form method="get" action="/properties" role="search" aria-label={t(rs.search, lang)} onSubmit={onSubmit} className={cn("w-full", variant === "card" && "t-card p-3 shadow-lg sm:p-4", className)}>
      {current.sort ? <input type="hidden" name="sort" value={current.sort} /> : null}
      <div className="mb-3 inline-flex rounded-[var(--t-radius)] bg-t-muted p-1" role="radiogroup" aria-label={t(rs.purpose, lang)}>
        {tabs.map((p) => (
          // The radio is visually hidden, so its label shows the keyboard focus ring and aria-label names it directly.
          // All tabs share name="purpose" so they form one arrow-key group; "All" submits a blank purpose, which
          // the JS submit drops and the listing page reads as "any".
          <label
            key={p || "ANY"}
            className={cn(
              "cursor-pointer rounded-[calc(var(--t-radius)-2px)] px-4 py-1.5 text-sm font-semibold transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-t-primary",
              purpose === p ? "bg-t-primary text-t-primary-fg shadow" : "text-t-muted-fg hover:text-t-fg",
            )}
          >
            <input type="radio" name="purpose" value={p} checked={purpose === p} onChange={() => setPurpose(p)} aria-label={tabLabel(p)} className="sr-only" />
            {tabLabel(p)}
          </label>
        ))}
      </div>
      <div className={cn("grid gap-2 sm:grid-cols-2", showKeyword ? "lg:grid-cols-[1.2fr_1fr_1fr_1fr_1fr_minmax(8rem,0.95fr)_auto]" : "lg:grid-cols-[1fr_1fr_1fr_1fr_minmax(8rem,0.95fr)_auto]")}>
        {showKeyword ? (
          <label className="sm:col-span-2 lg:col-span-1">
            <span className="sr-only">{t(rs.keyword, lang)}</span>
            <input name="q" defaultValue={current.q ?? ""} placeholder={t(keywordPlaceholder, lang)} title={t(rs.keyword, lang)} className={sel} />
          </label>
        ) : null}
        <label>
          <span className="sr-only">{t(rs.propertyType, lang)}</span>
          <select name="type" defaultValue={current.type ?? ""} className={sel}>
            <option value="">{t(rs.anyType, lang)}</option>
            {PROPERTY_TYPES.map((x) => (
              <option key={x} value={x}>
                {typeLabel(x, lang)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">{t(rs.city, lang)}</span>
          <select name="city" defaultValue={current.city ?? ""} className={sel}>
            <option value="">{t(rs.anyCity, lang)}</option>
            {cityKnown.map((c) => (
              <option key={c.value} value={c.value}>
                {cityLabel(c.value, lang)}
                {c.count ? ` (${c.count})` : ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">{t(rs.minPrice, lang)}</span>
          <select name="minPrice" key={`min-${purpose}`} defaultValue={current.minPrice ?? ""} className={sel}>
            <option value="">{t(minShort, lang)}</option>
            {steps.map((v) => (
              <option key={v} value={v}>
                {formatPKR(v, { compact: true, lang })}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">{t(rs.maxPrice, lang)}</span>
          <select name="maxPrice" key={`max-${purpose}`} defaultValue={current.maxPrice ?? ""} className={sel}>
            <option value="">{t(maxShort, lang)}</option>
            {steps.map((v) => (
              <option key={v} value={v}>
                {formatPKR(v, { compact: true, lang })}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">{t(rs.beds, lang)}</span>
          <select name="bedrooms" defaultValue={current.bedrooms ?? ""} className={sel}>
            <option value="">{t(rs.anyBeds, lang)}</option>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n}+ {t(rs.beds, lang)}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="t-btn t-btn-primary h-11 py-0">
          <Search className="size-4" aria-hidden="true" />
          {t(rs.search, lang)}
        </button>
      </div>
    </form>
  );
}
