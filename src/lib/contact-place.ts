import type { Lang } from "@/lib/i18n";
import { pkCityUr } from "@/lib/pk-cities";
import type { TenantSettings } from "@/lib/tenant-settings";

/*
 * Client-safe address helpers. ./tenant-settings re-exports them, but Client Components import them from here:
 * tenant-settings holds the zod schemas of the whole settings object, which must not ship to the browser.
 */

const URDU_SCRIPT = /[\u0600-\u06FF]/;

/**
 * "address, city" without repeating the city when the address already names it ("Main Boulevard, Lahore" +
 * "Lahore"). An Urdu address is joined with the Urdu comma.
 */
export function joinAddress(address: string | null | undefined, city: string | null | undefined): string {
  const a = (address ?? "").trim().replace(/[,،\s]+$/, "");
  const c = (city ?? "").trim();
  if (!a) return c;
  if (!c) return a;
  const esc = c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (new RegExp(`(^|[\\s,،\\-])${esc}($|[\\s,،.۔\\-])`, "iu").test(a)) return a;
  return URDU_SCRIPT.test(a) ? `${a}، ${c}` : `${a}, ${c}`;
}

export type ContactPlace = {
  /** street address in the page language (the English one when no Urdu address was entered) */
  address: string;
  /** city in the page language (on Urdu pages: `cityUr`, else the Urdu name of a known city, else the English) */
  city: string;
  /** address + city in one script: an English-only address keeps the English city, so the line never mixes scripts */
  full: string;
  /** English address + city, for map searches (Google geocodes the Latin address best) and admin screens */
  fullEn: string;
};

/**
 * Address and city to show in `lang`. English pages use `address` / `city`. Urdu pages use `addressUr` /
 * `cityUr` when the tenant filled them in; a missing Urdu city falls back to the Urdu name of a known
 * Pakistani city ("Lahore" → "لاہور"), and a missing Urdu address to the English one.
 */
export function contactPlace(contact: Pick<TenantSettings["contact"], "address" | "city" | "addressUr" | "cityUr">, lang: Lang): ContactPlace {
  const address = (contact.address ?? "").trim();
  const city = (contact.city ?? "").trim();
  const fullEn = joinAddress(address, city);
  if (lang !== "ur") return { address, city, full: fullEn, fullEn };
  const addressUr = contact.addressUr?.trim() ?? "";
  const cityUr = contact.cityUr?.trim() || pkCityUr(city) || city;
  return {
    address: addressUr || address,
    city: cityUr,
    full: addressUr ? joinAddress(addressUr, cityUr) : address ? fullEn : cityUr,
    fullEn,
  };
}
