/**
 * Extra listing filters for /shop and /shop/c/[slug]: made to order (`?mto=1`), in stock now (`?stock=1`), blade
 * steel (`?steel=damascus`) and a price band (`?min=5000&max=15000`). Optional additions to the existing
 * `?q=&sort=&page=&tags=` params: a URL without them lists exactly what it listed before. Pure and client-safe.
 */
import { ls, t, type Lang, type LocalizedString } from "@/lib/i18n";
import { isInStock, minPrice } from "../pricing";
import type { ProductDTO } from "../types";

export interface ListingFilters {
  mto: boolean;
  inStock: boolean;
  steel?: string;
  min?: number;
  max?: number;
}

export type ListingFilterSearch = { mto?: string | string[]; stock?: string | string[]; steel?: string | string[]; min?: string | string[]; max?: string | string[] };

const MAX_PRICE = 100_000_000;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function amount(raw: string | string[] | undefined): number | undefined {
  const v = first(raw)?.trim() ?? "";
  if (!/^\d{1,9}$/.test(v)) return undefined;
  return Math.min(Number(v), MAX_PRICE);
}

const flag = (raw: string | string[] | undefined) => ["1", "true", "yes"].includes(first(raw)?.trim().toLowerCase() ?? "");

/** Reads the filter params; malformed values are ignored (never an error page). A min above the max is swapped. */
export function parseListingFilters(sp: ListingFilterSearch): ListingFilters {
  const steel = first(sp.steel)?.trim().toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40) || undefined;
  let min = amount(sp.min);
  let max = amount(sp.max);
  if (min !== undefined && max !== undefined && min > max) [min, max] = [max, min];
  if (min === 0) min = undefined;
  return { mto: flag(sp.mto), inStock: flag(sp.stock), ...(steel ? { steel } : {}), ...(min !== undefined ? { min } : {}), ...(max !== undefined ? { max } : {}) };
}

export function hasListingFilters(f: ListingFilters): boolean {
  return f.mto || f.inStock || !!f.steel || f.min !== undefined || f.max !== undefined;
}

/** The filter params in a fixed order (for links and the filter bar). */
export function listingFilterParams(f: ListingFilters): [string, string][] {
  const out: [string, string][] = [];
  if (f.mto) out.push(["mto", "1"]);
  if (f.inStock) out.push(["stock", "1"]);
  if (f.steel) out.push(["steel", f.steel]);
  if (f.min !== undefined) out.push(["min", String(f.min)]);
  if (f.max !== undefined) out.push(["max", String(f.max)]);
  return out;
}

/** `href` with the filter params appended (pagination links keep the filters). */
export function withListingFilters(href: string, f: ListingFilters): string {
  const extra = listingFilterParams(f);
  if (!extra.length) return href;
  const qs = new URLSearchParams(extra).toString();
  return `${href}${href.includes("?") ? "&" : "?"}${qs}`;
}

/* ---------- steel ---------- */

/** Known steel families: a free-text "Blade steel" spec ("Damascus (1095 + 15N20)…") maps to one or more of these. */
const STEELS: { key: string; test: RegExp; label: LocalizedString }[] = [
  { key: "damascus", test: /damascus|دمشقی/i, label: ls("Damascus", "دمشقی") },
  { key: "1095", test: /\b1095\b/, label: ls("1095 high-carbon", "1095 ہائی کاربن") },
  { key: "5160", test: /\b5160\b/, label: ls("5160 spring steel", "5160 اسپرنگ اسٹیل") },
  { key: "d2", test: /\bd2\b/i, label: ls("D2 tool steel", "D2 ٹول اسٹیل") },
  { key: "stainless", test: /stainless|\b440c?\b/i, label: ls("Stainless steel", "اسٹین لیس اسٹیل") },
  { key: "carbon", test: /carbon/i, label: ls("Carbon steel", "کاربن اسٹیل") },
];

const STEEL_KEY = /^(blade\s*)?steel$/i;

/** The product's steel text (English), from its specs or attributes ("Blade steel" / "Steel"); "" when none. */
export function steelText(p: Pick<ProductDTO, "specs" | "attributes">): string {
  const kv = [...p.specs, ...p.attributes].find((x) => STEEL_KEY.test(x.key.trim()));
  return kv?.value ?? "";
}

/**
 * Steel families of a steel text: "1095 clay-tempered or folded Damascus" → ["damascus", "1095"]. A specific family
 * (1095, 5160, D2) wins over the generic "carbon"; "1095 high-carbon steel" is "1095" only.
 */
export function steelFamilies(text: string): string[] {
  if (!text.trim()) return [];
  const hits = STEELS.filter((s) => s.test.test(text)).map((s) => s.key);
  const specific = hits.some((k) => k === "1095" || k === "5160" || k === "d2");
  return specific ? hits.filter((k) => k !== "carbon") : hits;
}

/** Steel options present in `products`, in the fixed family order, with how many products each matches. */
export function steelOptions(products: Pick<ProductDTO, "specs" | "attributes">[], lang: Lang): { key: string; label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of products) for (const k of steelFamilies(steelText(p))) counts.set(k, (counts.get(k) ?? 0) + 1);
  return STEELS.filter((s) => counts.has(s.key)).map((s) => ({ key: s.key, label: t(s.label, lang), count: counts.get(s.key) ?? 0 }));
}

/* ---------- price bands ---------- */

/** Price bands of the filter bar (PKR, inclusive). */
export const PRICE_BANDS: { min?: number; max?: number }[] = [{ max: 5000 }, { min: 5000, max: 15000 }, { min: 15000, max: 40000 }, { min: 40000 }];

export function bandValue(b: { min?: number; max?: number }): string {
  return `${b.min ?? 0}-${b.max ?? ""}`;
}

export function parseBand(value: string): { min?: number; max?: number } {
  const m = /^(\d*)-(\d*)$/.exec(value);
  if (!m) return {};
  const min = m[1] ? Number(m[1]) : undefined;
  const max = m[2] ? Number(m[2]) : undefined;
  return { ...(min ? { min } : {}), ...(max !== undefined ? { max } : {}) };
}

/* ---------- filtering ---------- */

type FilterableProduct = Pick<ProductDTO, "price" | "variants" | "trackStock" | "stock" | "madeToOrder" | "specs" | "attributes">;

/** Products matching every active filter (order kept). The price is the lowest variant-aware price. */
export function applyListingFilters<P extends FilterableProduct>(products: P[], f: ListingFilters): P[] {
  return products.filter((p) => {
    if (f.mto && !p.madeToOrder) return false;
    // "in stock" = ready to ship now: made-to-order pieces are made after the order
    if (f.inStock && (p.madeToOrder || !isInStock(p))) return false;
    if (f.steel && !steelFamilies(steelText(p)).includes(f.steel)) return false;
    const price = minPrice(p);
    if (f.min !== undefined && price < f.min) return false;
    if (f.max !== undefined && price > f.max) return false;
    return true;
  });
}
