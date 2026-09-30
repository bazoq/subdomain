import type { Property } from "@/generated/prisma/client";
import { type Lang, t } from "@/lib/i18n";
import { formatPKR } from "@/lib/utils";
import { googleMapsEmbedUrl, isHttpUrl } from "@/modules/shared/validation";
import {
  AREA_UNIT_LABELS,
  AREA_UNITS,
  PROPERTY_TYPE_LABELS,
  PROPERTY_TYPES,
  PURPOSE_LABELS,
  PURPOSES,
  SORT_OPTIONS,
  type AreaUnit,
  type PropertyType,
  type Purpose,
  type SortKey,
} from "./constants";
import { rs } from "./strings";

export const isPurpose = (v: string): v is Purpose => (PURPOSES as readonly string[]).includes(v);
export const isPropertyType = (v: string): v is PropertyType => (PROPERTY_TYPES as readonly string[]).includes(v);
export const isAreaUnit = (v: string): v is AreaUnit => (AREA_UNITS as readonly string[]).includes(v);
export const isSortKey = (v: string): v is SortKey => (SORT_OPTIONS as readonly string[]).includes(v);

export function purposeLabel(v: string, lang: Lang): string {
  return isPurpose(v) ? t(PURPOSE_LABELS[v], lang) : v;
}
export function typeLabel(v: string, lang: Lang): string {
  return isPropertyType(v) ? t(PROPERTY_TYPE_LABELS[v], lang) : v;
}
export function areaUnitLabel(v: string, lang: Lang): string {
  return isAreaUnit(v) ? t(AREA_UNIT_LABELS[v], lang) : v;
}

export function isMonthly(p: Pick<Property, "purpose" | "priceUnit">): boolean {
  return p.priceUnit === "MONTHLY" || p.purpose === "RENT";
}

/** "Rs 2.5 Crore" or "Rs 85,000/month" (Urdu: "2.5 کروڑ روپے", "85,000 روپے/ماہ"). */
export function propertyPrice(p: Pick<Property, "price" | "purpose" | "priceUnit">, lang: Lang): string {
  const base = formatPKR(p.price, { compact: true, lang });
  return isMonthly(p) ? `${base}${t(rs.perMonth, lang)}` : base;
}

/** "10 Marla", "1 Kanal", "1,250 Sq. Ft." — null when no area set. */
export function areaText(p: Pick<Property, "areaValue" | "areaUnit">, lang: Lang): string | null {
  if (p.areaValue == null || p.areaValue <= 0) return null;
  const n = Number.isInteger(p.areaValue) ? p.areaValue.toLocaleString("en-PK") : p.areaValue.toLocaleString("en-PK", { maximumFractionDigits: 2 });
  return `${n} ${areaUnitLabel(p.areaUnit, lang)}`;
}

/** Urdu names of the common Pakistani cities; other values are shown as typed. */
const CITY_UR: Record<string, string> = {
  lahore: "لاہور",
  karachi: "کراچی",
  islamabad: "اسلام آباد",
  rawalpindi: "راولپنڈی",
  faisalabad: "فیصل آباد",
  multan: "ملتان",
  peshawar: "پشاور",
  gujranwala: "گوجرانوالہ",
  sialkot: "سیالکوٹ",
  hyderabad: "حیدرآباد",
  quetta: "کوئٹہ",
  bahawalpur: "بہاولپور",
};

/** City for display: the Urdu name of a known city on Urdu pages, otherwise the stored text. */
export function cityLabel(city: string, lang: Lang): string {
  return lang === "ur" ? (CITY_UR[city.trim().toLowerCase()] ?? city) : city;
}

/** Urdu labels for the admin's COMMON_FEATURES chips and the demo listings' features (keyed lower-case). */
const FEATURE_UR: Record<string, string> = {
  "corner plot": "کارنر پلاٹ",
  corner: "کارنر",
  "park facing": "پارک فیسنگ",
  "near park": "پارک کے قریب",
  "main boulevard": "مین بلیوارڈ",
  gas: "گیس",
  electricity: "بجلی",
  "sui gas connection": "سوئی گیس کنکشن",
  boring: "بورنگ",
  "water supply": "پانی کی فراہمی",
  "servant quarter": "سرونٹ کوارٹر",
  basement: "بیسمنٹ",
  lift: "لفٹ",
  parking: "پارکنگ",
  generator: "جنریٹر",
  "backup generator": "بیک اپ جنریٹر",
  "solar panels": "سولر پینلز",
  lawn: "لان",
  "drawing room": "ڈرائنگ روم",
  "dining room": "ڈائننگ روم",
  "study room": "اسٹڈی روم",
  "store room": "اسٹور روم",
  "powder room": "پاؤڈر روم",
  terrace: "ٹیرس",
  "roof top": "روف ٹاپ",
  "security guard": "سیکیورٹی گارڈ",
  "gated community": "گیٹڈ کمیونٹی",
  possession: "قبضہ دستیاب",
  "possession available": "قبضہ دستیاب",
  furnished: "فرنشڈ",
  "semi-furnished": "سیمی فرنشڈ",
  "near mosque & school": "مسجد اور اسکول کے قریب",
};

/** Feature for display: the Urdu label of a known feature on Urdu pages, otherwise the stored text. */
export function featureLabel(feature: string, lang: Lang): string {
  return lang === "ur" ? (FEATURE_UR[feature.trim().toLowerCase()] ?? feature) : feature;
}

/**
 * Google Maps embed URL if `mapUrl` is an https google.com/maps embed link, otherwise null
 * (the detail page then renders a plain external link — never an iframe to an arbitrary host).
 */
export function mapEmbedUrl(mapUrl: string | null | undefined): string | null {
  return googleMapsEmbedUrl(mapUrl);
}

/** YouTube embed URL for watch / youtu.be / shorts links (https only), otherwise null. */
export function videoEmbedUrl(videoUrl: string | null | undefined): string | null {
  if (!videoUrl || !isHttpUrl(videoUrl)) return null;
  const m = /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(videoUrl.trim());
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}

/** External link target for video/map when not embeddable: http(s) only. */
export function safeExternalUrl(url: string | null | undefined): string | null {
  return isHttpUrl(url) ? url.trim() : null;
}

export function propertiesHref(params: Record<string, string | number | undefined | null>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "" || (k === "page" && Number(v) <= 1)) continue;
    qs.set(k, String(v));
  }
  const s = qs.toString();
  return s ? `/properties?${s}` : "/properties";
}
