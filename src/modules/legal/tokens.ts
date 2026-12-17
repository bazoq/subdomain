import type { Lang } from "@/lib/i18n";
import { businessName, contactPlace, type TenantSettings } from "@/lib/tenant-settings";
import { pkCityUr } from "@/lib/pk-cities";
import { formatDate, formatPKR, formatPkPhone } from "@/lib/utils";
import type { TokenKey } from "./meta";
import type { LegalSettings } from "./settings";

/** Resolved token values for one language; a missing / blank value means "not available" (its line is dropped). */
export type TokenValues = Partial<Record<TokenKey, string>>;

export interface TokenSource {
  /** `Tenant.name` (the English / Latin store name). */
  tenantName: string;
  settings: Pick<TenantSettings, "business" | "contact" | "commerce">;
  legal: LegalSettings;
  lang: Lang;
  /** Host the page is served on (the website domain shown in the texts). */
  host: string;
  /** Last fallback for `{effectiveDate}` (the store's creation date). */
  createdAt: Date | string;
}

const clean = (v: string | null | undefined) => (v ?? "").replace(/\s+/g, " ").trim();

/**
 * Every token value for `lang`, from the live tenant row and settings. Fallbacks:
 *  - legalName → (Urdu: legalNameUr →) legalName → store name; `tradingName` is the store name only when it differs.
 *  - jurisdictionCity → the store city (Urdu: jurisdictionCityUr → known Urdu city name → the English value).
 *  - effectiveDate → last save of the legal settings → store creation date.
 *  - freeShippingAbove / shippingFee are blank when not set or zero, so their sentences disappear.
 * Contact fields that are blank stay blank: the renderer drops the line that needs them.
 */
export function buildTokenValues(src: TokenSource): TokenValues {
  const { lang, legal, settings } = src;
  const ur = lang === "ur";
  const storeName = clean(businessName(src.tenantName, settings, lang));
  const legalEn = clean(legal.legalName);
  const legalName = (ur ? clean(legal.legalNameUr) : "") || legalEn || storeName;
  const sameName = (a: string, b: string) => a.toLocaleLowerCase("en") === b.toLocaleLowerCase("en");
  const tradingName = sameName(legalName, storeName) || sameName(legalName, clean(src.tenantName)) ? "" : storeName;

  const place = contactPlace(settings.contact, lang);
  const contact = settings.contact;
  const jurisdictionEn = clean(legal.jurisdictionCity) || clean(contact.city);
  const jurisdictionCity = ur
    ? clean(legal.jurisdictionCityUr) || pkCityUr(jurisdictionEn) || (legal.jurisdictionCity ? "" : clean(place.city)) || jurisdictionEn
    : jurisdictionEn;

  const effective = legal.effectiveDate ? `${legal.effectiveDate}T00:00:00+05:00` : legal.updatedAt || src.createdAt;
  const free = settings.commerce.freeShippingAbove;
  const fee = settings.commerce.defaultShippingFee;

  return {
    storeName,
    legalName,
    tradingName,
    address: clean(place.full),
    city: clean(place.city),
    phone: contact.phone ? clean(formatPkPhone(contact.phone)) : "",
    whatsapp: contact.whatsapp ? clean(formatPkPhone(contact.whatsapp)) : "",
    email: clean(contact.email),
    domain: clean(src.host).toLowerCase().replace(/:\d+$/, ""),
    effectiveDate: formatDate(effective, false, lang),
    jurisdictionCity,
    returnDays: String(legal.returnDays),
    minAge: String(legal.minAge),
    freeShippingAbove: free && free > 0 ? formatPKR(free, { lang }) : "",
    shippingFee: fee > 0 ? formatPKR(fee, { lang }) : "",
  };
}
