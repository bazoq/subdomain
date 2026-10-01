/**
 * Urdu for the short display labels the demo seed writes into LocalizedString columns: package and service
 * price notes, itineraries and inclusions, job experience, team specialties and product attribute / spec values. Keyed by the exact
 * English text used in demo-data.ts; `seedLabel` warns (once per text) when a label has no Urdu, so a new
 * English string cannot silently ship without a translation.
 */
import { ls, type LocalizedString } from "@/lib/i18n";

export const SEED_URDU: Record<string, string> = {
  /* ---------- travel package price notes ---------- */
  "per person, by air": "فی کس، بذریعہ ہوائی سفر",
  "per person, double sharing": "فی کس، ڈبل شیئرنگ",
  "per person, double sharing, e-visa included": "فی کس، ڈبل شیئرنگ، ای ویزا شامل",
  "per person, double sharing, incl. visa": "فی کس، ڈبل شیئرنگ، ویزا سمیت",
  "per person, from Islamabad": "فی کس، اسلام آباد سے",
  "per person, from Lahore": "فی کس، لاہور سے",
  "per person, quad sharing": "فی کس، کواڈ شیئرنگ",
  "per person, water villa, half board": "فی کس، واٹر ولا، ہاف بورڈ",

  /* ---------- service price notes ---------- */
  "Best fare guarantee": "بہترین کرائے کی ضمانت",
  "Fee per demand letter": "فیس فی ڈیمانڈ لیٹر",
  "Fee per successful hire": "فیس صرف کامیاب تقرری پر",
  'per 100 (3" round)': "فی 100 (3 انچ گول)",
  "per 100 A5": "فی 100 (A5)",
  "per 100 cards": "فی 100 کارڈز",
  "per 100 letterheads": "فی 100 لیٹر ہیڈز",
  "per box (min 500)": "فی ڈبہ (کم از کم 500)",
  "per card (min 100)": "فی کارڈ (کم از کم 100)",
  "per month (12 sessions)": "ماہانہ (12 سیشنز)",
  "per month (8 classes)": "ماہانہ (8 کلاسز)",
  "per session": "فی سیشن",
  "per shirt": "فی شرٹ",
  "per sq ft": "فی مربع فٹ",
  "per sign (2 × 1 ft)": "فی سائن (2 × 1 فٹ)",
  "per roll-up (2.5 × 6 ft)": "فی رول اپ (2.5 × 6 فٹ)",
  "service fee, excl. embassy fee": "سروس فیس، سفارت خانے کی فیس الگ",

  /* ---------- job experience ---------- */
  "1 year café experience": "کیفے میں 1 سال کا تجربہ",
  "1+ year fine dining": "فائن ڈائننگ میں 1 سال سے زائد",
  "1-3 years": "1 سے 3 سال",
  "3 years, trade test": "3 سال، ٹریڈ ٹیسٹ",
  "B.Sc Civil + 5 years": "بی ایس سی سول + 5 سال",
  "Graduate, 160 cm+, swimming": "گریجویٹ، قد 160 سینٹی میٹر سے زائد، تیراکی",
  "Graduate, fluent English": "گریجویٹ، روانی سے انگریزی",
  "No experience needed": "تجربہ ضروری نہیں",
  /* product attribute / spec values of the per-template catalogues */
  "10 years compressor": "کمپریسر پر 10 سال",
  "5 years compressor": "کمپریسر پر 5 سال",
  "12 years": "12 سال",
  "3 years": "3 سال",
  "6 months": "6 ماہ",
  "D2 steel": "ڈی 2 اسٹیل",
  "Damascus steel": "دمشقی اسٹیل",
  "RTX 4060 8 GB": "RTX 4060 8 جی بی",
  "2+ years": "2 سال سے زائد",
  "3 years banquet operations": "بینکوئٹ آپریشنز میں 3 سال",
  "3+ years GCC licence": "3 سال سے زائد، جی سی سی لائسنس",
  "4+ years React/TypeScript": "React / TypeScript میں 4 سال سے زائد",
  "ACCA/CA Inter, 2 years": "ACCA / CA انٹر، 2 سال",
  "AWS, Kubernetes, 3+ years": "AWS، Kubernetes، 3 سال سے زائد",
  "BS MLT + 3 years": "بی ایس ایم ایل ٹی + 3 سال",
  "BSN + 2 years": "بی ایس این + 2 سال",
  "BSN + 2 years ICU, Prometric": "بی ایس این + آئی سی یو میں 2 سال، پرومیٹرک",
  "CCNA/MCSA, 2 years": "CCNA / MCSA، 2 سال",
  "Culinary diploma, 2 years": "کُلنری ڈپلومہ، 2 سال",
  "Cypress/Playwright, 2+ years": "Cypress / Playwright، 2 سال سے زائد",
  "DPT + HCPC registration": "ڈی پی ٹی + ایچ سی پی سی رجسٹریشن",
  "Django/FastAPI, 3+ years": "Django / FastAPI، 3 سال سے زائد",
  "Ex-army preferred": "سابق فوجی کو ترجیح",
  "Figma portfolio, 2+ years": "Figma پورٹ فولیو، 2 سال سے زائد",
  "Fluent English": "روانی سے انگریزی",
  "Hotel diploma + 1 year": "ہوٹل ڈپلومہ + 1 سال",
  "Hotel experience preferred": "ہوٹل کے تجربے کو ترجیح",
  "MBBS + DHA licence eligible": "ایم بی بی ایس + ڈی ایچ اے لائسنس کے اہل",
  "Pharm-D, PCP registered": "فارم ڈی، پی سی پی رجسٹرڈ",
  "Trade test required": "ٹریڈ ٹیسٹ لازمی",
  "DAE Electrical, 3 years": "ڈی اے ای الیکٹریکل، 3 سال",
  "ACCA + 3 years": "ACCA + 3 سال",
  "BBA/MBA HR, 2 years": "بی بی اے / ایم بی اے (ایچ آر)، 2 سال",
  "CA/ACCA + 7 years": "CA / ACCA + 7 سال",
  "CA/ACCA + 12 years": "CA / ACCA + 12 سال",
  "2+ years React": "React میں 2 سال سے زائد",
  "8+ years HR": "ایچ آر میں 8 سال سے زائد",
  "Ex-forces officer, 10 years": "سابق فوجی افسر، 10 سال",
  "B.E Mechanical + 10 years": "بی ای مکینیکل + 10 سال",
  "BSN/MSN + 12 years": "بی ایس این / ایم ایس این + 12 سال",
  "B.Sc Civil + 15 years": "بی ایس سی سول + 15 سال",
  "15 years, 5 as GM": "15 سال، جن میں 5 سال جنرل منیجر",
  "MBA + 10 years": "ایم بی اے + 10 سال",

  /* ---------- team specialties ---------- */
  Apartments: "اپارٹمنٹس",
  "Back care": "کمر کی دیکھ بھال",
  "Bahria Town": "بحریہ ٹاؤن",
  Bail: "ضمانت",
  Beginners: "نئے سیکھنے والے",
  Civil: "دیوانی",
  Commercial: "کمرشل",
  Conditioning: "کنڈیشننگ",
  Constitutional: "آئینی",
  Corporate: "کارپوریٹ",
  Criminal: "فوجداری",
  CrossFit: "کراس فٹ",
  Custody: "بچوں کی حوالگی",
  DHA: "ڈی ایچ اے",
  "Diet plans": "ڈائٹ پلان",
  Family: "خاندانی",
  "Family law": "فیملی لاء",
  HIIT: "ہائی انٹینسٹی ٹریننگ",
  Hatha: "ہٹھا یوگا",
  Hypertrophy: "ہائپر ٹرافی",
  Inheritance: "وراثت",
  Khula: "خلع",
  Mobility: "موبلٹی",
  Meditation: "مراقبہ",
  Breathwork: "سانس کی مشق",
  "Olympic lifting": "اولمپک لفٹنگ",
  Nutrition: "غذائیت",
  Offices: "دفاتر",
  Overseas: "اوورسیز",
  Pilates: "پیلاٹیز",
  Plots: "پلاٹس",
  "Post-natal": "زچگی کے بعد فٹنس",
  Powerlifting: "پاور لفٹنگ",
  "Prenatal yoga": "پری نیٹل یوگا",
  Property: "پراپرٹی",
  Rentals: "کرایہ داری",
  SECP: "ایس ای سی پی",
  Strength: "اسٹرینتھ",
  "Supreme Court": "سپریم کورٹ",
  Tax: "ٹیکس",
  Trial: "ٹرائل",
  Vinyasa: "وِنیاسا یوگا",
  "Weight loss": "وزن میں کمی",
  Yoga: "یوگا",
  Zumba: "زومبا",

  /* ---------- travel itineraries (day title / details) ---------- */
  Departure: "روانگی",
  "Departure.": "روانگی۔",
  Arrival: "آمد",
  Return: "واپسی",
  "Return flight.": "واپسی کی پرواز۔",
  "Return via KL.": "کوالالمپور کے راستے واپسی۔",
  "Return to Istanbul": "استنبول واپسی",
  Makkah: "مکہ",
  Madinah: "مدینہ",
  "Fly Lahore → Jeddah, transfer to Makkah hotel (800m from Haram).": "لاہور سے جدہ پرواز، مکہ کے ہوٹل (حرم سے 800 میٹر) منتقلی۔",
  "Perform Umrah with our guide.": "ہمارے گائیڈ کے ساتھ عمرہ کی ادائیگی۔",
  "Ziyarat of Jabal-e-Noor, Jabal-e-Thawr, Mina, Arafat.": "جبلِ نور، جبلِ ثور، منیٰ اور عرفات کی زیارت۔",
  "Bus transfer, hotel 300m from Masjid-e-Nabwi.": "بس کے ذریعے منتقلی، مسجدِ نبوی سے 300 میٹر پر ہوٹل۔",
  "Ziyarat of Quba, Uhud, Qiblatain.": "قبا، احد اور قبلتین کی زیارت۔",
  "Fly Madinah → Lahore.": "مدینہ سے لاہور پرواز۔",
  "Direct flight, VIP transfer to Swissotel Makkah.": "براہِ راست پرواز، سوئس ہوٹل مکہ تک وی آئی پی منتقلی۔",
  "Umrah and Haram visits.": "عمرہ اور حرم کی حاضری۔",
  "Anwar Al Madinah Mövenpick, 5 nights.": "انوار المدینہ موون پک میں 5 راتیں۔",
  "Direct flight home.": "براہِ راست پرواز سے وطن واپسی۔",
  "Islamabad → Naran": "اسلام آباد سے ناران",
  "Drive via Kaghan valley, night in Naran.": "وادیٔ کاغان کے راستے سفر، رات ناران میں۔",
  "Naran → Hunza": "ناران سے ہنزہ",
  "Babusar Top, Rakaposhi view point, night in Karimabad.": "بابوسر ٹاپ، راکاپوشی ویو پوائنٹ، رات کریم آباد میں۔",
  Hunza: "ہنزہ",
  "Baltit Fort, Altit Fort, Eagle's Nest sunset.": "بلتت قلعہ، التت قلعہ، ایگلز نیسٹ پر غروبِ آفتاب۔",
  "Attabad Lake & Passu Cones": "عطا آباد جھیل اور پسو کونز",
  "Boating, Hussaini bridge, Khunjerab optional.": "کشتی رانی، حسینی پل، خنجراب اختیاری۔",
  "Hunza → Islamabad via KKH.": "قراقرم ہائی وے کے راستے ہنزہ سے اسلام آباد۔",
  "Fly Islamabad → Skardu": "اسلام آباد سے اسکردو پرواز",
  "Check in, Shangrila Resort visit.": "ہوٹل میں چیک اِن، شنگریلا ریزورٹ کی سیر۔",
  Shigar: "شگر",
  "Shigar Fort, cold desert.": "شگر قلعہ، سرد صحرا۔",
  "Deosai Plains": "دیوسائی کے میدان",
  "Sheosar Lake, wildlife.": "شیوسر جھیل، جنگلی حیات۔",
  Khaplu: "خپلو",
  "Khaplu Palace, Chaqchan mosque.": "خپلو محل، چقچن مسجد۔",
  "Upper Kachura Lake": "اپر کچورا جھیل",
  "Boating and lunch.": "کشتی رانی اور دوپہر کا کھانا۔",
  "Free day": "آزاد دن",
  "Skardu bazaar.": "اسکردو بازار۔",
  "Lahore → Malam Jabba": "لاہور سے مالم جبہ",
  "Chair lift, zip line.": "چیئر لفٹ، زپ لائن۔",
  Kalam: "کالام",
  "Ushu forest, Mahodand lake jeep ride.": "اوشو جنگل، مہوڈنڈ جھیل تک جیپ کی سواری۔",
  "Fizagat park, Mingora bazaar.": "فضاگٹ پارک، مینگورہ بازار۔",
  "Airport transfer, Dubai Marina dhow cruise dinner.": "ایئرپورٹ سے منتقلی، دبئی مرینا میں ڈاؤ کروز پر عشائیہ۔",
  "City tour": "شہر کی سیر",
  "Burj Khalifa (124th floor), Dubai Mall, Jumeirah mosque.": "برج خلیفہ (124ویں منزل)، دبئی مال، جمیرا مسجد۔",
  "Desert safari": "صحرائی سفاری",
  "Dune bashing, BBQ dinner, belly dance show.": "ڈیون بیشنگ، باربی کیو ڈنر اور ثقافتی شو۔",
  "Shopping at Deira gold souk, airport transfer.": "دیرہ گولڈ سوق میں خریداری، ایئرپورٹ منتقلی۔",
  "Istanbul, Sultanahmet walk.": "استنبول، سلطان احمد میں پیدل سیر۔",
  "Old city": "پرانا شہر",
  "Blue Mosque, Hagia Sophia, Grand Bazaar.": "نیلی مسجد، آیا صوفیہ، گرینڈ بازار۔",
  Bosphorus: "باسفورس",
  "Cruise and Dolmabahçe Palace.": "کروز اور دولما باغچہ محل۔",
  "Fly to Cappadocia": "کپاڈوکیہ کی پرواز",
  "Göreme open-air museum.": "گوریمے اوپن ایئر میوزیم۔",
  Cappadocia: "کپاڈوکیہ",
  "Sunrise balloon ride (optional), underground city.": "طلوعِ آفتاب پر غبارے کی سواری (اختیاری)، زیرِ زمین شہر۔",
  "Taksim and Istiklal Street.": "تقسیم اسکوائر اور استقلال اسٹریٹ۔",
  "Kuala Lumpur": "کوالالمپور",
  "Petronas Towers, KL Tower.": "پیٹروناس ٹاورز، کے ایل ٹاور۔",
  "Genting Highlands": "گینٹنگ ہائی لینڈز",
  "Cable car & theme park.": "کیبل کار اور تھیم پارک۔",
  "Fly to Langkawi": "لنکاوی کی پرواز",
  "Beach hotel.": "ساحلی ہوٹل۔",
  Langkawi: "لنکاوی",
  "Island hopping, Sky Bridge.": "جزیروں کی سیر، اسکائی برج۔",
  "Duty-free shopping.": "ڈیوٹی فری خریداری۔",
  "Speedboat to the resort.": "اسپیڈ بوٹ کے ذریعے ریزورٹ تک۔",
  "Island day": "جزیرے کا دن",
  "Snorkelling and sunset cruise.": "اسنارکلنگ اور غروبِ آفتاب کروز۔",
  "Spa day": "اسپا کا دن",
  "Couple's massage and beach dinner.": "جوڑے کے لیے مساج اور ساحل پر عشائیہ۔",
  "Water sports.": "واٹر اسپورٹس۔",
  "Old City walking tour, Maiden Tower.": "اولڈ سٹی کی پیدل سیر، میڈن ٹاور۔",
  Gobustan: "گوبستان",
  "Mud volcanoes, rock art.": "مٹی کے آتش فشاں، قدیم چٹانی نقوش۔",
  Absheron: "آبشیرون",
  "Ateshgah fire temple, Yanar Dag.": "آتش گاہ مندر، یانار داغ۔",
  "Gabala day trip": "قبالہ کا دن بھر کا سفر",
  "Tufandag cable car.": "توفان داغ کیبل کار۔",

  /* ---------- travel inclusions / exclusions ---------- */
  "Return airfare": "آنے جانے کا ہوائی ٹکٹ",
  Visa: "ویزا",
  Hotels: "ہوٹل",
  Hotel: "ہوٹل",
  Transport: "ٹرانسپورٹ",
  Ziyarat: "زیارات",
  Meals: "کھانے",
  "Personal expenses": "ذاتی اخراجات",
  "5-star hotels with breakfast": "ناشتے کے ساتھ فائیو اسٹار ہوٹل",
  "Private transport": "پرائیویٹ ٹرانسپورٹ",
  "Lunch & dinner": "دوپہر اور رات کا کھانا",
  "Transport (coaster/AC)": "ٹرانسپورٹ (کوسٹر / اے سی)",
  Breakfast: "ناشتہ",
  "Tour guide": "ٹور گائیڈ",
  "Lunch, dinner": "دوپہر اور رات کا کھانا",
  "Entry tickets": "داخلہ ٹکٹ",
  Airfare: "ہوائی ٹکٹ",
  Jeep: "جیپ",
  "Jeep to Mahodand": "مہوڈنڈ تک جیپ",
  "4-star hotel": "فور اسٹار ہوٹل",
  Tours: "سیاحتی دورے",
  Lunches: "دوپہر کے کھانے",
  "Optional tours": "اختیاری دورے",
  "Hotels with breakfast": "ناشتے کے ساتھ ہوٹل",
  "Domestic flight": "اندرونِ ملک پرواز",
  "Guided tours": "گائیڈ کے ساتھ دورے",
  "Visa fee": "ویزا فیس",
  "Balloon ride": "غبارے کی سواری",
  Transfers: "ایئرپورٹ منتقلی",
  "Water villa": "واٹر ولا",
  "Breakfast & dinner": "ناشتہ اور رات کا کھانا",
  "Speedboat transfers": "اسپیڈ بوٹ منتقلی",
  Lunch: "دوپہر کا کھانا",
  Excursions: "سیاحتی دورے (اضافی)",
  "E-visa": "ای ویزا",

  /* ---------- product attribute / spec values ---------- */
  "1 year": "1 سال",
  "1 year official": "1 سال (آفیشل)",
  "2 years": "2 سال",
  Aluminium: "ایلومینیم",
  "Aluminium, non-stick coating": "ایلومینیم، نان اسٹک کوٹنگ",
  "Stainless steel": "اسٹین لیس اسٹیل",
  "Damascus steel 256 layers": "دمشقی اسٹیل، 256 تہیں",
  "1095 carbon steel": "1095 کاربن اسٹیل",
  "440C stainless steel": "440C اسٹین لیس اسٹیل",
  Sialkot: "سیالکوٹ",
  Wazirabad: "وزیرآباد",
  "103 cm": "103 سینٹی میٹر",
};

const missing = new Set<string>();

/** Units in technical values, in Urdu ("8 GB" → "8 جی بی", "6.6\"" → "6.6 انچ"). Latin model names stay as they are. */
const UNIT_UR: [RegExp, string][] = [
  [/\bGB\b/g, "جی بی"],
  [/\bTB\b/g, "ٹی بی"],
  [/\bmAh\b/g, "ایم اے ایچ"],
  [/(\d)\s?"/g, "$1 انچ"],
  [/\bHz\b/g, "ہرٹز"],
  [/(\d)\s?kW\b/g, "$1 کلو واٹ"],
  [/(\d)\s?W\b/g, "$1 واٹ"],
  [/(\d)\s?cm\b/g, "$1 سینٹی میٹر"],
  [/(\d)\s?mm\b/g, "$1 ملی میٹر"],
  [/(\d)\s?kg\b/g, "$1 کلو"],
  [/(\d)\s?g\b/g, "$1 گرام"],
  [/(\d)\s?L\b/g, "$1 لیٹر"],
  [/\bcu ft\b/g, "کیوبک فٹ"],
  [/\bhours?\b/g, "گھنٹے"],
  [/\bdays?\b/g, "دن"],
  [/\byears?\b/g, "سال"],
];

/** Urdu for a technical value made of numbers, units and model names; undefined when nothing in it translates. */
export function techUr(en: string): string | undefined {
  let ur = en;
  for (const [re, to] of UNIT_UR) ur = ur.replace(re, to);
  return ur !== en ? ur : undefined;
}

/** `{ en, ur }` for a seeded label; warns once when the English text has no Urdu in SEED_URDU (or in its units). */
export function seedLabel(en: string): LocalizedString {
  if (!en.trim()) return { en };
  const ur = SEED_URDU[en] ?? techUr(en);
  if (!ur && !missing.has(en)) {
    missing.add(en);
    console.warn(`  ! seed: no Urdu for label "${en}" (add it to prisma/seed/urdu-labels.ts)`);
  }
  return ls(en, ur);
}

/**
 * Product attribute values that read the same in both languages apart from their units: brand names and
 * technical values ("Samsung", "8 GB", "Core i5-1235U"). Their units get Urdu ("8 جی بی") so every spec chip of a
 * product reads the same way on Urdu pages; a value without units stays a plain string. Everything else gets
 * `{ en, ur }` through seedLabel.
 */
const LANGUAGE_NEUTRAL_KEYS = new Set(["brand", "ram", "storage", "ssd", "cpu", "gpu", "chip", "battery", "display", "size", "panel", "refresh", "resolution", "capacity", "output", "ports", "bluetooth", "water", "connection", "driver", "switches", "layout"]);

/** Product attributes JSON with Urdu values: `{ warranty: "1 year" }` → `{ warranty: { en: "1 year", ur: "1 سال" } }`. */
export function seedAttributes(attrs: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "specs" && v && typeof v === "object" && !Array.isArray(v)) out[k] = seedAttributes(v as Record<string, unknown>);
    else if (typeof v === "string" && !LANGUAGE_NEUTRAL_KEYS.has(k)) out[k] = seedLabel(v);
    else if (typeof v === "string" && k !== "brand") {
      const ur = techUr(v);
      out[k] = ur ? ls(v, ur) : v;
    } else out[k] = v;
  }
  return out;
}
