import type { Lang, LocalizedString } from "@/lib/i18n";

/** LRI…PDI isolate so a Latin run such as "10,000+" keeps its order inside Urdu (RTL) text. */
const iso = (s: string) => `⁦${s}⁩`;

/**
 * Urdu for the stock English trust / deal badges. Section defaults now ship `{ en, ur }`, but rows
 * saved while hero `badges[].text` and deals `badge` were plain strings come back from the schema as
 * `{ en }` only; this table still gives those an Urdu label. Keys are lower-case English.
 */
const BADGE_UR: Record<string, string> = {
  "cash on delivery": "کیش آن ڈیلیوری",
  "nationwide delivery": "ملک بھر میں ڈیلیوری",
  "same-day delivery": "اسی دن ڈیلیوری",
  "same-day pickup": "اسی دن پک اپ",
  "free delivery": "مفت ڈیلیوری",
  "halal certified": "حلال سرٹیفائیڈ",
  "freshly brewed coffee": "تازہ بنی کافی",
  "eid & wedding orders": "عید اور شادی کے آرڈرز",
  "bridal orders welcome": "برائیڈل آرڈرز دستیاب",
  "certified trainers": "سرٹیفائیڈ ٹرینرز",
  "certified instructors": "سرٹیفائیڈ انسٹرکٹرز",
  "ladies timings": "خواتین کے اوقات",
  "ladies batches": "خواتین کے بیچ",
  "private women-only floor": "خواتین کے لیے علیحدہ فلور",
  "high court advocates": "ہائی کورٹ کے وکلاء",
  "trial & appellate advocates": "ٹرائل اور اپیل کے وکلاء",
  confidential: "خفیہ",
  "confidential advice": "رازدارانہ مشاورت",
  "confidential consultation": "رازدارانہ مشاورت",
  "confidential first consultation": "پہلی مشاورت مکمل رازداری میں",
  "family law specialists": "خاندانی قانون کے ماہر",
  "secp & fbr specialists": "ایس ای سی پی اور ایف بی آر کے ماہر",
  "personally handles every case": "ہر مقدمہ خود دیکھتے ہیں",
  "verified listings": "تصدیق شدہ لسٹنگز",
  "registered agency": "رجسٹرڈ ایجنسی",
  "govt. licensed (oep)": "حکومت سے لائسنس یافتہ (OEP)",
  "10,000+ placed": `${iso("10,000+")} تعینات`,
  "prometric prep": "پرومیٹرک کی تیاری",
  "nmc (uk) support": "این ایم سی (یو کے) سپورٹ",
  "dataflow verified": "ڈیٹا فلو تصدیق",
  "iata accredited": "آئی اے ٹی اے سے منظور شدہ",
  "24/7 support": "24/7 سپورٹ",
  "kids under 5 travel free": "5 سال سے کم عمر بچوں کا سفر مفت",
  "family rooms & safe transport": "فیملی کمرے اور محفوظ ٹرانسپورٹ",
  "24-hr turnaround": "24 گھنٹے میں تیاری",
  "free design check": "ڈیزائن کی مفت جانچ",
  "flex banners": "فلیکس بینرز",
  signboards: "سائن بورڈز",
  "vehicle wraps": "وہیکل ریپس",
  "free size exchange": "سائز کی مفت تبدیلی",
  "free exchanges": "مفت تبدیلی",
  "7-day easy exchange": "7 دن میں آسان تبدیلی",
  "easy returns": "آسان واپسی",
  "new drops every friday": "ہر جمعہ نئے ڈراپس",
  "free installation": "مفت انسٹالیشن",
  "official warranty": "آفیشل وارنٹی",
  "genuine products": "اصل مصنوعات",
  "free delivery above rs 3000": "3000 روپے سے زائد پر مفت ڈیلیوری",
  // deals
  "most popular": "سب سے مقبول",
  "late night": "رات گئے",
  "best value": "بہترین ویلیو",
  "new": "نیا",
};

/** Urdu for a stock English badge, or null when the text is custom. */
function stockBadgeUr(en: string): string | null {
  const key = en.trim().toLowerCase();
  const known = BADGE_UR[key];
  if (known) return known;
  const mins = /^(\d+)[-\s]?min(?:ute)?s? delivery$/.exec(key);
  if (mins) return `${mins[1]} منٹ میں ڈیلیوری`;
  const save = /^save rs\.? ?([\d,]+)$/.exec(key);
  if (save) return `${save[1]} روپے کی بچت`;
  return null;
}

/**
 * Display text for a hero trust badge (`badges[].text`) or a deal badge (`items[].badge`) — the one
 * helper every renderer uses: `{badgeLabel(b.text, lang)}`.
 *
 * Accepts the current `{ en, ur }` shape and a legacy plain string (rows saved before the fields became
 * localized; the section schema also coerces those to `{ en }`). Urdu wins when the tenant filled it;
 * otherwise a stock English default is translated ("30-min delivery" → "30 منٹ میں ڈیلیوری",
 * "Save Rs 600" → "600 روپے کی بچت") and unknown custom text falls back to the English.
 */
export function badgeLabel(value: LocalizedString | string | null | undefined, lang: Lang): string {
  if (value == null) return "";
  const en = typeof value === "string" ? value : (value.en ?? "");
  if (lang !== "ur") return en;
  if (typeof value !== "string" && value.ur?.trim()) return value.ur;
  return stockBadgeUr(en) ?? en;
}
