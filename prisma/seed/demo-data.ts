/**
 * Realistic Pakistani sample data for demo tenants, per business category (and, where a template's brief
 * needs it, per template: a women-only gym, a yoga studio, a solo advocate, an IT recruiter …).
 * `seedCategoryData` is idempotent: each block is skipped when the tenant already has rows in that table.
 * `resetDemoContent` wipes the seeded content of a demo tenant so a newer version of this file can be
 * applied on the next seed (the seed calls it when DEMO_DATA_VERSION changes).
 * Images are Unsplash URLs (no uploads); every id below was checked to load and to show what it is used for.
 */
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { CategoryKey } from "@/lib/categories";
import type { OpeningHours, TenantSettings } from "@/lib/tenant-settings";
import { ls, type LocalizedString } from "@/lib/i18n";
import { dosageFormLabel } from "@/modules/ecommerce/ui/medical-ui";
import { seedAttributes, seedLabel, techUr } from "./urdu-labels";
import { FORGE_CATALOGUE, FORGE_POOL, FORGE_PRODUCT_REVIEWS, FORGE_REVIEWS, forgeFaq } from "./blades-01";

type Db = PrismaClient | Prisma.TransactionClient;
const J = <T,>(v: T) => v as unknown as Prisma.InputJsonValue;
const u = (id: string, w = 800) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;
const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * Bump when the demo content below changes: the seed then resets the content of existing demo tenants
 * (catalogue, team, reviews, FAQ, gallery, posts, section rows and their seeded photos) and seeds it again.
 */
export const DEMO_DATA_VERSION = 13; // 13: round-5 seed fixes: heroes that do not render `hero.slides` get none (HERO_SLIDE_TEMPLATES), a non-own profile's own photos before the category's, `keepEmpty` (medical-01 icon chips), a tennis / padel topic, team-kit and medical topic photos no card shows, same-day ETA for the 60-minute store; new photo sets (Umrah / north / Dubai / Turkey, signs, heels and bridal heels, shoe workshop, home gym, cafe, hampers, boardrooms, house exteriors, mithai), own pools for bakery-05, blades-03 and sports-02, profiles for gifts-01, law-04 and realestate-01, a desi portrait without a bindi, no bookshelf with a readable spine, no charred-logs or empty-frame gift photos; catalogue and copy: bread-first menu with sourdough, croissant and milk bread (bakery-02), appliance FAQ (electronics-03), Urdu medicine lines, a card line per sports product, distinct racket-bag / socks / silver-pump photos, dark-background kitchen pan and board, "Kitchen tools", senior overseas jobs without labour-visa text, no 30-minute pizza review. 12: blades-01 redesign: three department tiles (Swords, Knives, Accessories) with warm, dark category photos, three product rows (shelf, shelf2, shelf3), eight curated bestsellers, hero proof row and photo, About photo without firearms. 11: blades-01 production catalogue: sword / knife / accessory category tree (parentId, EN + UR intros, own photos), 38 products with specs (admin preset keys), stock, variants and payment rules (made to order with PERCENT / FIXED / FULL advances, COD off on high-value and made-to-order pieces), its own reviews and payment FAQ; the reseed keeps its orders (products they point at are archived); category tiles show the category photos. 10: blades-01 production pass: COD-only payment FAQ (the checkout offers nothing else), band photos (CTA, banner) never repeat a section photo, dead flyers photo replaced, blades-01 category tiles + forge stats. 9: round-4 catalog overrides; per-brief catalogues, pools, teams, FAQ and jobs; distinct gallery photos (no "Gallery N" captions). 8: round-3 follow-ups: localized area names, employers page copy, realestate-03 contact subjects, clothing-02 banner, blades-03 stats, promo minimum. 7: round-3 catalog overrides + pinned catalog photos kept, per-template content (reviews, FAQ, jobs, services, team), distinct product photos, Urdu job places and property locations. 6: Urdu-script team and reviewer names (LocalizedString). 5: section rows re-provisioned, per-template catalogues, matched photos, office hours, local reviewers

/* ------------------------------------------------------------------ */
/* cities (addresses, delivery zones)                                   */
/* ------------------------------------------------------------------ */

/** `road` + `area` form the street address (`roadUr` + `areaUr`: the Urdu one); `at` is the map pin (lat,lng) of that area. */
type CityInfo = { ur: string; road: string; area: string; roadUr: string; areaUr: string; at?: string; zones: [string, string][] };
const CITIES: Record<string, CityInfo> = {
  Lahore: { ur: "لاہور", road: "Main Boulevard", area: "Gulberg III", roadUr: "مین بلیوارڈ", areaUr: "گلبرگ 3", at: "31.5127,74.3436", zones: [["DHA", "ڈی ایچ اے"], ["Gulberg", "گلبرگ"], ["Johar Town", "جوہر ٹاؤن"], ["Model Town", "ماڈل ٹاؤن"]] },
  Karachi: { ur: "کراچی", road: "Khayaban-e-Ittehad", area: "DHA Phase 6", roadUr: "خیابانِ اتحاد", areaUr: "ڈی ایچ اے فیز 6", at: "24.7963,67.0612", zones: [["Clifton", "کلفٹن"], ["DHA", "ڈی ایچ اے"], ["Gulshan-e-Iqbal", "گلشنِ اقبال"], ["PECHS", "پی ای سی ایچ ایس"]] },
  Islamabad: { ur: "اسلام آباد", road: "Jinnah Avenue", area: "Blue Area", roadUr: "جناح ایونیو", areaUr: "بلیو ایریا", at: "33.7104,73.0581", zones: [["Blue Area", "بلیو ایریا"], ["F-7", "ایف-7"], ["F-10", "ایف-10"], ["E-11", "ای-11"]] },
  Rawalpindi: { ur: "راولپنڈی", road: "Murree Road", area: "Satellite Town", roadUr: "مری روڈ", areaUr: "سیٹلائٹ ٹاؤن", at: "33.6385,73.0712", zones: [["Saddar", "صدر"], ["Satellite Town", "سیٹلائٹ ٹاؤن"], ["Bahria Town", "بحریہ ٹاؤن"], ["Chaklala Scheme III", "چکلالہ اسکیم 3"]] },
  Faisalabad: { ur: "فیصل آباد", road: "Kohinoor City", area: "Jaranwala Road", roadUr: "کوہِ نور سٹی", areaUr: "جڑانوالہ روڈ", at: "31.4104,73.1124", zones: [["D Ground", "ڈی گراؤنڈ"], ["Madina Town", "مدینہ ٹاؤن"], ["Susan Road", "سوسن روڈ"], ["Peoples Colony", "پیپلز کالونی"]] },
  Multan: { ur: "ملتان", road: "Bosan Road", area: "Gulgasht Colony", roadUr: "بوسن روڈ", areaUr: "گلگشت کالونی", at: "30.2297,71.4794", zones: [["Gulgasht", "گلگشت"], ["Cantt", "کینٹ"], ["Bosan Road", "بوسن روڈ"], ["Shah Rukn-e-Alam", "شاہ رکنِ عالم"]] },
  Peshawar: { ur: "پشاور", road: "University Road", area: "University Town", roadUr: "یونیورسٹی روڈ", areaUr: "یونیورسٹی ٹاؤن", at: "34.0036,71.4896", zones: [["Hayatabad", "حیات آباد"], ["University Town", "یونیورسٹی ٹاؤن"], ["Saddar", "صدر"], ["Gulbahar", "گلبہار"]] },
  Sialkot: { ur: "سیالکوٹ", road: "Paris Road", area: "Cantt", roadUr: "پیرس روڈ", areaUr: "کینٹ", at: "32.5049,74.5406", zones: [["Cantt", "کینٹ"], ["Paris Road", "پیرس روڈ"], ["Model Town", "ماڈل ٹاؤن"], ["Defence Road", "ڈیفنس روڈ"]] },
  Wazirabad: { ur: "وزیرآباد", road: "GT Road", area: "Nizamabad", roadUr: "جی ٹی روڈ", areaUr: "نظام آباد", at: "32.4312,74.1175", zones: [["Nizamabad", "نظام آباد"], ["GT Road", "جی ٹی روڈ"], ["Sohdra", "سوہدرہ"], ["City Centre", "سٹی سینٹر"]] },
  Gujranwala: { ur: "گوجرانوالہ", road: "GT Road", area: "Satellite Town", roadUr: "جی ٹی روڈ", areaUr: "سیٹلائٹ ٹاؤن", at: "32.1781,74.1879", zones: [["Satellite Town", "سیٹلائٹ ٹاؤن"], ["Model Town", "ماڈل ٹاؤن"], ["Peoples Colony", "پیپلز کالونی"], ["DC Road", "ڈی سی روڈ"]] },
  Gujrat: { ur: "گجرات", road: "Rehman Shaheed Road", area: "Shadman Colony", roadUr: "رحمان شہید روڈ", areaUr: "شادمان کالونی", at: "32.5739,74.0789", zones: [["Shadman Colony", "شادمان کالونی"], ["Rehman Shaheed Road", "رحمان شہید روڈ"], ["Kutchery Chowk", "کچہری چوک"], ["Jalalpur Road", "جلالپور روڈ"]] },
};
const cityInfo = (city: string): CityInfo => CITIES[city] ?? { ur: city, road: "Main Boulevard", area: "City Centre", roadUr: "مین بلیوارڈ", areaUr: "سٹی سینٹر", zones: [["City Centre", "سٹی سینٹر"], ["Cantt", "کینٹ"], ["Model Town", "ماڈل ٹاؤن"], ["Satellite Town", "سیٹلائٹ ٹاؤن"]] };

/** Businesses that work from an office (chambers, agencies) rather than a shop front. */
const OFFICE_CATEGORIES = new Set<string>(["law", "recruiting", "travel", "realestate"]);

/** Street address WITHOUT the city (the contact block appends the city itself), shaped for the kind of business. */
export function demoAddress(city: string, category?: string): string {
  const c = cityInfo(city);
  const where = `${c.road}, ${c.area}`;
  if (category && OFFICE_CATEGORIES.has(category)) return `Office 7, 2nd Floor, ${where}`;
  if (category === "gym") return `1st Floor, Plot 21, ${where}`;
  return `Shop 4, ${where}`;
}

/** Urdu street address WITHOUT the city, the same shape as `demoAddress` (settings.contact.addressUr). */
export function demoAddressUr(city: string, category?: string): string {
  const c = cityInfo(city);
  const where = `${c.roadUr}، ${c.areaUr}`;
  if (category && OFFICE_CATEGORIES.has(category)) return `آفس 7، دوسری منزل، ${where}`;
  if (category === "gym") return `پہلی منزل، پلاٹ 21، ${where}`;
  return `دکان 4، ${where}`;
}

/** Urdu name of a demo city (settings.contact.cityUr). */
export function demoCityUr(city: string): string {
  return cityInfo(city).ur;
}

/** Google Maps embed pinned on the demo's area (a text search for the area can land in the wrong city). */
export function demoMapEmbed(city: string): string {
  const c = cityInfo(city);
  const q = c.at ?? `${c.area}, ${city}, Pakistan`;
  return `https://www.google.com/maps?q=${encodeURIComponent(q)}&z=15&output=embed`;
}

/**
 * Social links of one demo, so the icon rows of social-first templates are not empty and do not point at the bare
 * platform home pages: a profile handle made from the demo business name ("Sugar & Flour" → sugarflour.pk).
 */
export function demoSocialFor(name: string): TenantSettings["social"] {
  const handle = `${slugify(name).replace(/-/g, "") || "baxoqdemo"}.pk`;
  return {
    facebook: `https://www.facebook.com/${handle}`,
    instagram: `https://www.instagram.com/${handle}`,
    tiktok: `https://www.tiktok.com/@${handle}`,
    youtube: `https://www.youtube.com/@${handle}`,
  };
}

/** Urdu-script names of the demo businesses (settings.business.nameUr: header, footer and titles on Urdu pages). */
const DEMO_NAME_UR: Record<string, string> = {
  "Copper & Clay Kitchen": "کاپر اینڈ کلے کچن",
  "ChefLine Appliances": "شیف لائن اپلائنسز",
  "Nordic Table": "نارڈک ٹیبل",
  "Desi Rasoi Store": "دیسی رسوئی اسٹور",
  "Zarnish Couture": "زرنش کوتور",
  StreetForm: "اسٹریٹ فارم",
  "Gulaab Boutique": "گلاب بوتیک",
  "Khaadi Lane": "کھادی لین",
  "Sole Studio": "سول اسٹوڈیو",
  "Kolhapuri Co.": "کولہاپوری کمپنی",
  "Stride Footwear": "اسٹرائیڈ فٹ ویئر",
  "Maison Heel": "میزون ہیل",
  "Wrapped Gifts": "ریپڈ گفٹس",
  "Noor Hampers": "نور ہیمپرز",
  "Little Things": "لٹل تھنگز",
  "Bloom & Box": "بلوم اینڈ باکس",
  "Damascus Forge Wazirabad": "دمشق فورج وزیرآباد",
  "Steelcraft Heritage": "اسٹیل کرافٹ ہیریٹیج",
  "Edge Outdoors": "ایج آؤٹ ڈورز",
  "Kitchen Steel": "کچن اسٹیل",
  "Pitch Pro Sports": "پچ پرو اسپورٹس",
  "IronWorks Fitness Store": "آئرن ورکس فٹنس اسٹور",
  "Active Kids": "ایکٹو کڈز",
  "Summit Gear": "سمٹ گیئر",
  "Court Club": "کورٹ کلب",
  "Voltify Electronics": "وولٹیفائی الیکٹرانکس",
  "Nightshift Gaming": "نائٹ شفٹ گیمنگ",
  "HomeVolt Appliances": "ہوم وولٹ اپلائنسز",
  "CarePlus Pharmacy": "کیئر پلس فارمیسی",
  "Sehat Medical Store": "صحت میڈیکل اسٹور",
  MediDash: "میڈی ڈیش",
  "TalentBridge Overseas": "ٹیلنٹ برج اوورسیز",
  "GulfGate Recruitment": "گلف گیٹ ریکروٹمنٹ",
  HireHub: "ہائر ہب",
  "WorkForce PK": "ورک فورس پی کے",
  "MedStaff International": "میڈ اسٹاف انٹرنیشنل",
  "Skyline Careers": "اسکائی لائن کیریئرز",
  "Apna Rozgar Centre": "اپنا روزگار سینٹر",
  "Crew Connect": "کریو کنیکٹ",
  TechTalent: "ٹیک ٹیلنٹ",
  "Bridgeway Overseas": "برج وے اوورسیز",
  "Slice House": "سلائس ہاؤس",
  "Brick Oven Pizzeria": "برک اوون پزیریا",
  PizzaGo: "پیزا گو",
  "Napoli Verde": "ناپولی وردے",
  "Midnight Slice": "مڈنائٹ سلائس",
  "Family Feast Pizza": "فیملی فیسٹ پیزا",
  "Crust & Co.": "کرسٹ اینڈ کو",
  "Desi Tandoor Pizza": "دیسی تندور پیزا",
  "Slice Republic": "سلائس ریپبلک",
  "Cheesy Cartoon Pizza": "چیزی کارٹون پیزا",
  "Sugar & Flour": "شوگر اینڈ فلور",
  "Daily Crust Bakery": "ڈیلی کرسٹ بیکری",
  "Cake Studio": "کیک اسٹوڈیو",
  "Mithai & More": "مٹھائی اینڈ مور",
  "Morning Bun": "مارننگ بن",
  "Estate Prime": "اسٹیٹ پرائم",
  "Urban Nest Realty": "اربن نیسٹ ریئلٹی",
  "Plot Point Advisors": "پلاٹ پوائنٹ ایڈوائزرز",
  "IronPulse Gym": "آئرن پلس جم",
  "FitFam Family Gym": "فٹ فیم فیملی جم",
  "Zen Studio": "زین اسٹوڈیو",
  CrossBox: "کراس باکس",
  "Ladies Fit": "لیڈیز فٹ",
  "Lex Chambers": "لیکس چیمبرز",
  "Advocate Modern": "ایڈووکیٹ ماڈرن",
  "Family Counsel Associates": "فیملی کونسل ایسوسی ایٹس",
  "Corporate Counsel LLP": "کارپوریٹ کونسل ایل ایل پی",
  "Justice Chambers": "جسٹس چیمبرز",
  "Adv. Ahmed Raza Chambers": "ایڈووکیٹ احمد رضا چیمبرز",
  "PrintPress Digital": "پرنٹ پریس ڈیجیٹل",
  "Paper & Ink Press": "پیپر اینڈ اِنک پریس",
  "QuickPrint 24": "کوئیک پرنٹ 24",
  "Signage Studio": "سائنیج اسٹوڈیو",
  "Horizon Travels": "ہورائزن ٹریولز",
  "Noor Umrah Services": "نور عمرہ سروسز",
  "North Trails": "نارتھ ٹریلز",
  "JetSet Travel & Tours": "جیٹ سیٹ ٹریول اینڈ ٹورز",
  "Safar Luxury Travel": "سفر لگژری ٹریول",
  "Family Trips Pakistan": "فیملی ٹرپس پاکستان",
  "Desert Rose Tours": "ڈیزرٹ روز ٹورز",
  "Visa Desk Consultants": "ویزا ڈیسک کنسلٹنٹس",
  Wanderly: "وانڈرلی",
  "Corporate Travel Co.": "کارپوریٹ ٹریول کمپنی",
};

/** Urdu name of a demo business (undefined: the English name is shown on Urdu pages too). */
export function demoNameUr(name: string): string | undefined {
  return DEMO_NAME_UR[name];
}

const week = (open: string, close: string, closedDays: number[] = [], sunday?: [string, string]): OpeningHours =>
  [0, 1, 2, 3, 4, 5, 6].map((day) =>
    day === 0 && sunday ? { day, open: sunday[0], close: sunday[1], closed: false } : { day, open, close, closed: closedDays.includes(day) },
  );

/** Template-specific opening hours (undefined = the platform default, 10 am – 10 pm daily). */
export function demoHoursFor(templateId: string): OpeningHours | undefined {
  // late-night pizza joint: 4 pm to 3 am (overnight windows belong to the day they start)
  if (templateId === "pizza-05") return week("16:00", "03:00");
  // chambers and agencies keep office hours: Mon–Sat 9:30 am – 6 pm, Sunday closed
  if (/^(law|recruiting)-/.test(templateId)) return week("09:30", "18:00", [0]);
  // the same timings the gym FAQ promises (women-only gym-05: Mon–Sat 7 am – 9 pm)
  if (templateId === "gym-05") return week("07:00", "21:00", [0]);
  if (/^gym-0[124]$/.test(templateId)) return week("06:00", "23:00", [], ["08:00", "14:00"]);
  // yoga studio: the first classes start at 7 am (Mon–Sat), so the studio opens before them; no Sunday classes
  if (templateId === "gym-03") return week("06:30", "21:00", [0]);
  // "we open early" morning cafe: breakfast from 7 am; the bread bakery ("baked at 6am daily") opens at 7 am too
  if (templateId === "bakery-05" || templateId === "bakery-02") return week("07:00", "22:00");
  // corporate travel desk: office hours Mon–Sat (the 24/7 line is for travellers already on the road)
  if (templateId === "travel-10") return week("09:00", "19:00", [0]);
  return undefined;
}

/* ------------------------------------------------------------------ */
/* image pools                                                          */
/* ------------------------------------------------------------------ */

/** Portraits by gender, so names and faces match. */
const MEN = ["1507003211169-0a1dd7228f2d", "1649433658557-54cf58577c68", "1564490215983-296e5f56b623", "1500648767791-00dcc994a43e", "1519085360753-af0119f7cbe7", "1531339413195-cc6c17163974", "1472099645785-5658abf4ff4e", "1560250097-0b93528c311a", "1506794778202-cad84cf45f1d"];
const WOMEN = ["1729355796906-10a9809e0864", "1573496359142-b8d87734a5a2", "1718048170732-0ef8a77fce9e", "1494790108377-be9c29b29330", "1550546094-9835463f9f71", "1438761681033-6461ffad8d80", "1580489944761-15a19d654956", "1544005313-94ddf0286df2"];
/** mixed list for section portraits whose gender is unknown (founder, chef, trainer …) */
const PEOPLE = MEN.flatMap((m, i) => (WOMEN[i] ? [m, WOMEN[i]] : [m]));

/** Topic photo sets, reused by pools, products and topic-aware section images. */
const T = {
  // (the last six are no package photo: Madinah green dome ×2 and its umbrellas, pilgrims in ihram, the Kaaba with the
  // clock tower, the Haram courtyard; an Umrah agency's gallery was all package covers)
  umrah: ["1591004272853-1462c050dca8", "1591604129939-f1efa4d9f7fa", "1693590614566-1d3ea9ef32f7", "1575101261474-5cb5653bb416", "1605553378313-22d0dc541393", "1605976528013-638e49b6599f", "1589827577276-65d717348780", "1646424857576-2a66db82a65c", "1765892272462-bad4a8ba0fb9", "1768054582993-d60392cab0d9", "1633546707050-88e2b545831c", "1720549973451-018d3623b55a", "1770786106021-52580470e31e"],
  // (then, no package photo: the Karakoram Highway, a painted boat and the Hunza valley, Attabad Lake)
  north: ["1514558427911-8e293bebf18c", "1709634483655-c0384d8a100f", "1602147557719-1d65f9e58a24", "1624087267589-41ea77e28b1a", "1614703185698-5bb9810638af", "1649279585660-b29ab13b93a8", "1626440847069-d8073e1a0cca", "1569173112611-52a7cd38bea9", "1646514323421-094bb563cd37", "1640881193563-b5f0bf20019a", "1633596518282-2c49184577fa", "1662800291212-5d31184b861c"],
  // (the first two of dubai / turkey are the package photos; the rest: Burj Al Arab, Dubai Frame, Burj Khalifa, the
  // Marina at sunset, a dhow at night, the Marina from above / Eminönü ferries, Süleymaniye, Maiden Tower, Ortaköy
  // mosque and bridge, Rumeli fortress, the Bosphorus from above)
  dubai: ["1512453979798-5ea266f8880c", "1651467606797-e1c660cf3fda", "1607414851776-f2fcc379fb48", "1518684079-3c830dcef090", "1628859017536-c2f1d69f3c84", "1546412414-e1885259563a", "1580674684081-7617fbf3d745", "1768463852019-4881a17a1c0e", "1778008452928-8da3c5b9b9cd", "1722502831583-b4e93ecc6027"],
  turkey: ["1524231757912-21f4fe3a7200", "1623621534850-d325a1980c7e", "1564407727371-3eece6c58961", "1589561454226-796a8aa89b05", "1623439844752-524658b16ce6", "1636537511494-c3e558e0702b", "1763965368246-5e89755e4455", "1609370850684-aec46c8a285f", "1621873129944-8d88a5328a0c"],
  malaysia: ["1596422846543-75c6fc197f07", "1508062878650-88b52897f298"],
  baku: ["1596306499300-0b7b1689b9f6"],
  // Maldives water villas and resort islands (honeymoon / luxury)
  beach: ["1514282401047-d79a71a590e8", "1590523277543-a94d2e4eb00b", "1698726654908-834d3a5330d8", "1586861642026-74a6da22a3cd", "1544550581-5f7ceaf7f992", "1697898109604-e06e88b15271"],
  visa: ["1581553673739-c4906b5d0de8", "1553697388-94e804e2f0f6", "1530469525856-cf37954301f7"],
  flight: ["1436491865332-7a61a109cc05", "1530469525856-cf37954301f7"],
  // business travellers in airport terminals (corporate travel desk)
  airport: ["1504150558240-0b4fd8946624", "1522199873717-bc67b1a5e32b", "1532968899863-5b52ef155913", "1530521954074-e64f6810b32d", "1773734874748-8e7893de8e6f"],
  // families on mountain trips (family travel agency)
  family: ["1791821958983-3a01d7d46a4a", "1761839271800-f44070ff0eb9", "1770196567087-b59ba06aef12", "1559054109-82d938dac629"],
  health: ["1516841273335-e39b37888115", "1584432810601-6c7f27d2362b", "1624727828489-a1e03b79bba8", "1551601651-2a8555f1a136", "1622253692010-333f2da6031d", "1576091160550-2173dba999ef", "1594824476967-48c8b964273f"],
  hospitality: ["1759038085950-1234ca8f5fed", "1599640842225-85d111c60e6b", "1771812967957-2e32963cc31d", "1622021142947-da7dedc7c39a", "1769955821416-9273532bb148", "1580256081112-e49377338b7f"],
  // South Asian cabin crew in uniform (airline / airport roles)
  airline: ["1774850833592-c68ba97d7cf0", "1774852767820-c260ae3d2e93", "1774852609710-4b158117e45a", "1763641512143-fc097156951f"],
  // South Asian site workers (blue-collar agencies)
  site: ["1694521787193-9293daeddbaa", "1710585761854-57ff6839395c", "1785764684103-faa26519fc99", "1644657711115-ee46e8dd7c7d"],
  it: ["1629904853716-f0bc54eea481", "1515879218367-8466d910aaa4", "1534972195531-d756b9bfa9f2", "1607799279861-4dd421887fb3", "1461749280684-dccba630e2f6"],
  labour: ["1541888946425-d81bb19240f5", "1694521787193-9293daeddbaa", "1589939705384-5185137a7f0f", "1587582423116-ec07293f0395", "1593313637552-29c2c0dacd35"],
  interview: ["1686771416282-3888ddaf249b", "1573497620053-ea5300f94f21", "1698047682091-782b1e5c6536", "1549923746-c502d488b3ea", "1521791136064-7986c2920216"],
  yoga: ["1599447421321-1c96150f0f6b", "1554245064-3ab88761ac5d", "1761035005546-62b8018b212a", "1730672961077-45090d35fa83", "1667061481921-b31e615ae740", "1593164842264-854604db2260", "1599447332412-6bc6830c815a"],
  ladiesGym: ["1649884213944-52c27f2bbcc9", "1660155002587-3b0efeeec64f", "1768929096150-9a76dc1d6560", "1649888187589-552bfa7bf681", "1571019613454-1cb2f99b2d8b", "1541534741688-6078c6bfb5c5", "1546483875-ad9014c88eba", "1518611012118-696072aa579a", "1606903037631-f09fd0bd74b4"],
  gym: ["1534438327276-14e5300c3a48", "1517836357463-d25dfeac3438", "1549060279-7e168fcee0c2", "1571902943202-507ec2618e8f", "1540497077202-7c8a3999166f"],
  outdoor: ["1464547323744-4edd0cd0c746", "1551632811-561732d1e306", "1504280390367-361c6d9f38f4", "1622260614153-03223fb72052", "1509762774605-f07235a08f1f", "1537905569824-f89f14cceb68", "1485809052957-5113b0ff51af", "1622260614927-208cfe3f5cfd", "1596055746427-d5f61aa5df99", "1586022045497-31fcf76fa6cc"],
  rackets: ["1708312604109-16c0be9326cd", "1622163642998-1ea32b0bbc67", "1542144582-1ba00456b5e3", "1559309106-ed14040fd35d", "1632755898125-36cd72575dde", "1521537634581-0dced2fee2ef"],
  // players on court (section photos that are not also racket product shots)
  badminton: ["1785488802921-39ce9353e77d", "1722087642932-9b070e9a066e", "1733141732294-f7bbadfa2541", "1776923563156-78ed1e0121a1", "1748323850805-5d6e76e59639", "1748323850888-9ca0943cbd0b"],
  cricket: ["1593766821405-f605e0f9535f", "1785906359458-a03460ad7073", "1624526267942-ab0ff8a3e972", "1785906359814-d4c467499076", "1531415074968-036ba1b575da", "1602151831496-60a6c9520b52"],
  football: ["1551958219-acbc608c6377", "1614632537190-23e4146777db", "1486286701208-1d58e9338013", "1575361204480-aadea25e6e68", "1579952363873-27f3bade9f55"],
  // children playing (kids' sports store)
  kids: ["1631194758628-71ec7c35137e", "1630739297562-edb7ba5379af", "1624825602528-2ac658281cd7", "1763639700458-38a0fd25335d", "1574744918163-6cef6f4a31b0", "1651614158095-b98b6c1da74b"],
  // teams in matching numbered kits (no club crests or sponsors), then the two jersey product photos
  teamKits: ["1782605178586-6f201fcd4cd7", "1752681304960-bd4e018a04bb", "1624295059100-0ca889087b54", "1582586302869-715be816f60b", "1489987707025-afc232f7ea0f", "1521572163474-6864f9cf17ab"],
  // tennis and padel players on court and a padel court (no racket product photos: those are in `rackets`)
  tennis: ["1545151414-8a948e1ea54f", "1614743758466-e569f4791116", "1770230901556-4e1c0bacfb09", "1767128890583-b3f8dc30bdbc", "1711290453815-43c5651e8ac8"],
  forge: ["1766940973188-598a6bd59ad6", "1775403909624-1d598d64648f", "1716469801932-3b1b5494615c", "1777621285361-c99fc0b82adc"],
  swords: ["1689493720779-f762ab7bb5ae", "1635517006593-cd753762f253", "1662826321315-c72a74f871c0", "1542403764-19e1bb75cc75", "1671015522549-e7aa41ded44f"],
  hunting: ["1582843117210-42646734ab9e", "1588202807093-b41294df13af", "1613504113118-f2a45ece270e", "1588597575483-f4e43e191c94", "1606976467874-31e4342935f4"],
  chefKnives: ["1717126763826-77696b14d5ca", "1602063238855-524c4d8b9b18", "1704895291242-1e6f3e761c6b", "1593618998160-e34014e67546", "1778233770164-2c318e80aac8", "1780761424870-9801ba23f90b", "1577398628388-516477602b3b", "1674660346036-4b3df3f07cca", "1780761423578-378dea8c11af"],
  solar: ["1509391366360-2e959784a276", "1624397640148-949b1732bb0a", "1508514177221-188b1cf16e9d", "1790212763318-bcbbc1831cdd", "1761472823286-9f6093ed6663"],
  // (then RGB gaming desks that no product card shows)
  gaming: ["1542751371-adc38448a05e", "1593305841991-05c297ba4575", "1600861194942-f883de0dfe96", "1626218174358-7769486c4b79", "1696710257827-75e2e5954059", "1603481588273-2f908a9a7a1b", "1636489953081-c4ebbd50fa3a", "1775410631936-7de96322df0b", "1775410633801-5d7997f795c6", "1775410633007-a78d0329bbc5", "1762219214808-154d74e0d761", "1614179924047-e1ab49a0a0cf"],
  appliances: ["1588854337115-1c67d9247e4d", "1597418048367-7dd01e4404ee", "1783700776216-cf661c778151", "1639405069836-f82aa6dcb900", "1649083048428-3d8ed23a3ce0"],
  banner: ["1693031630369-bd429a57f115", "1770017863955-56a1501a3c93", "1502739423516-a7da6332f56f", "1693031630146-568e2f72db0e"],
  // shop signs: illuminated boards, 3D letters, neon (signage house); then work no service card shows: lit
  // storefront fascias ×2, a hanging sign, window letters, vehicle wraps being fitted ×2, a backlit display wall and
  // a wall-mounted sign board
  signs: ["1704823821923-e72c36f6310b", "1721761961411-8d9a578eb246", "1754326450638-840ba690a379", "1676917824872-83f2fa04898b", "1604066867775-43f48e3957d8", "1635439953647-4568bd2a93af", "1782061816778-3a066b468d7a", "1744969942498-909386909fbe", "1797124171488-b27d1cf8807f", "1762599107139-0a10fd6ec27a", "1554663002-f77ee32ead62", "1761225646548-bc92fea0dc72", "1646531840695-62810bcd1171", "1560339845-a9903702afd9"],
  // women's footwear: heels and bridal pumps, one photo per style (the magenta glitter pair read as a copy of the silver
  // one); the gold and ivory bridal pairs are also `bridalHeels`
  heels: ["1784821926157-ba6162adcf2b", "1698265026614-a49b250850bf", "1515347619252-60a4bf4fff4f", "1581101767113-1677fc2beaa8", "1591884807537-0bce39888fe0", "1743012842733-6dd307ce3de7", "1551489186-ccb95a1ea6a3", "1642157690261-d8b52223c9fa", "1784821926301-400ec420e621", "1543163521-1bf539c55dd2", "1775202192060-b16d3fe9d260", "1678924722426-d10bb7f61526", "1605733513549-de9b150bd70d", "1562616441-69265b948285", "1773840356557-f8617677f2d9"],
  // gold and ivory bridal heels (gold with crystal bows, ivory satin, pearl straps, gold strappy, crystal straps, ivory ankle strap)
  bridalHeels: ["1784821926157-ba6162adcf2b", "1698265026614-a49b250850bf", "1743012842733-6dd307ce3de7", "1784821926301-400ec420e621", "1678924722426-d10bb7f61526", "1562616441-69265b948285"],
  khussa: ["1777980157996-6f689bb393ab", "1777980157986-6dcf6ab07790", "1777979926350-bd684446744b", "1777979926381-46ffc1395cf8", "1777980158663-eb1a4fdd230b", "1777979925976-723230e37453"],
  // women in lawn, pret and bridal wear (no menswear)
  womenswear: ["1747847471517-952a3eb93a89", "1705920824583-0e783235394d", "1701252072712-e939599623f2", "1597983073493-88cd35cf93b0", "1733731402869-57e0cce24aea", "1583391733956-3750e0ff4e8b", "1704119142483-1269733bcedb", "1708534419572-6e6614a53ca1", "1614098097306-c67b8020c04e", "1733731405209-d454771a8297", "1733731402680-50c115b0c5b3"],
  bridal: ["1701385206001-bd58ea5d8fe7", "1747847470930-4b672079da40", "1750164944624-e17f4d121a62", "1747847471517-952a3eb93a89"],
  menswear: ["1734418040900-e964f84e8abb", "1727835523545-70ee992b5763", "1628250521470-28c1fc54616c", "1701365676249-9d7ab5022dec", "1723051948247-01e16b6a1481"],
  streetwear: ["1615397587950-3cbb55f95b77", "1611817757591-c3f345024273", "1565978771542-0db9ab9ad3de", "1542327534-59a1fe8daf73", "1728394604722-c1007e3edf09", "1632682582909-2b3a2581eef7", "1771041279330-fbf9c497e7f3", "1652845007844-5592b02b52e5"],
  // property types: empty plots / aerial land (no seashore: the coastal one read as a beach plot in Islamabad),
  // apartment buildings (enough for every flat listing to have its own cover), commercial blocks
  plots: ["1764222233275-87dc016c11dc", "1586777144620-4869a8bc0f84", "1599809563132-4b678fb6f611", "1771939775110-a9876d394fb5", "1777063012792-e7c1ae9025da", "1745757392529-c04da3b8a116"],
  apartments: ["1624204386084-dd8c05e32226", "1626273947634-823f04de159e", "1592276040264-e10344a6a10e", "1784853879843-f3c5aacf2569", "1760235674447-fe0cc115b697", "1775733924031-521cd86c69cc", "1762172453959-38ab954a7aa4"],
  // city views: Karachi (port towers, skyline) and Islamabad (aerial with the Centaurus, Faisal Mosque)
  karachi: ["1642709441467-6816f4dec4af", "1602740337312-e28c0b7d27f9"],
  islamabad: ["1646514323937-e49758815da7", "1704310703651-a590038329c8"],
  // designer, birthday and wedding cakes (cake studios; none is a menu photo)
  cakes: ["1659271940584-25589f320198", "1588195538326-c5b1e9f80a1b", "1558301211-0d8c8ddee6ec", "1535254973040-607b474cb50d", "1623428454614-abaf00244e52", "1621303837174-89787a7d4729", "1761671613315-53157f91d0f8", "1610670444950-0b29430891b4", "1525257831700-183b9b8bf5c4", "1535141192574-5d4897c12636", "1604702433171-33756f3f3825", "1519654793190-2e8a4806f1f2", "1764380746142-b35392fe7428"],
  // loaves, sourdough and a baker at the oven (bread bakery)
  breads: ["1778472459221-0df20e520241", "1560427183-4efd29c38997", "1767065886426-832b32ce435a", "1549413468-cd78edb7e75c", "1613396874083-2d5fbe59ae79", "1622808516114-02a5749cd965", "1598373182133-52452f7691ef", "1590301157172-7ba48dd1c2b2", "1534620808146-d33bb39128b2", "1559811814-e2c57b5e69df"],
  // utensils, spatulas and ladles (kitchen tools tiles)
  kitchenTools: ["1730597363352-0a8fe6eb5d12", "1586969593928-1c87c1f9c2ef", "1777499455310-80354aa1021f", "1772453609632-2f4aa857f56e"],
  // a console with its controller that is not the PS5 product photo
  consoles: ["1607853202273-797f1c22a38e", "1731405858377-6de0070d8d65", "1622297845775-5ff3fef71d13"],
  commercial: ["1515263487990-61b07816b324", "1545324418-cc1a3fa10c00", "1579632652768-6cb9dcf85912"],
  // home gyms and kit at home (home-gym store; none is a product photo): a bench by the window, a multi-gym, a wall rack,
  // dumbbells with a band, a power rack, a gym room with a view
  homeGym: ["1786204413545-cc7f6d87a112", "1627257058769-0a99529e4312", "1771270786606-f5a0e57db762", "1584735935682-2f2b69dff9d2", "1784798228092-659924b1a15b", "1758448756350-3d0eec02ba37"],
  // shoemaking by hand: a cobbler among his pairs, carving a sole, tracing a pattern on leather, lacing a finished pair,
  // hides drying at a tannery, two shoemakers at work, a repair bench
  shoeWorkshop: ["1721755563962-7177a7b2e817", "1477517787936-70ba786643fd", "1787070534639-8fc823677aff", "1653868249587-284b275a1c67", "1758252510544-867de633a4cd", "1759662232622-6c0754a379f4", "1790253719855-e6f58150fc7f"],
  // conference rooms (corporate law practice): warm wood, bright glass, a city view
  boardroom: ["1764810815228-b7f9432eec5c", "1431540015161-0bf868a2d407", "1779700210487-a01758a3c55a"],
  // modern house exteriors that no listing uses (a DHA-style double storey first)
  houses: ["1721815693498-cc28507c0ba2", "1748063578185-3d68121b11ff", "1757524492552-d47a66a2b63e", "1706808849777-96e0d7be3bb7"],
  // a morning cafe: latte and croissants, a cafe table, coffee with a croissant, a tray of croissants
  cafe: ["1763647872237-c76e660cf38b", "1445116572660-236099ec97a0", "1684498362686-660247739171", "1623334044303-241021148842"],
  // bright hampers: a wooden crate of treats and flowers, a snack box on pink
  hampers: ["1773450970959-cef81e9b1053", "1773450269672-8075682144a6"],
};

/**
 * South Asian portraits, so Pakistani names get Pakistani-looking faces: the first ones (professional, suits) for
 * team members, the casual ones (DESI_MEN[4..], DESI_WOMEN[2..]) for reviewers.
 */
const DESI_MEN = ["1615787421240-3464c7739197", "1702346339546-b76ae98c0d83", "1766763845727-6970fb9b5295", "1637589274742-8d4c152720a2", "1761435756843-0ca5f4ff1d59", "1612683347796-c883224efbe2", "1774437676976-655ad890b6ff"];
// ([0] was a portrait with a bindi and sindoor, used for "Advocate Sadia Nawaz": now a woman in a blazer and dark scarf)
const DESI_WOMEN = ["1768326205125-e7a30f054696", "1739785248579-cd43cdaac06b", "1734865812496-b2fe2e1a56ca", "1764740128390-4196892b3f61", "1536766768598-e09213fdcf22"];

const IMG = {
  // (the menu photos at the end give pizza templates with many image slots enough distinct photos: no deal card repeats the hero)
  // then pizzas on the table, the counter and the oven, which no menu card uses (hero, about, CTA and the gallery
  // without repeating a menu photo)
  pizza: ["1513104890138-7c749659a591", "1548369937-47519962c11a", "1628840042765-356cda07504e", "1609795829951-325b91a41471", "1594007654729-407eedc4be65", "1565299624946-b28f40a0ae38", "1574071318508-1cdbab80d002", "1571997478779-2adcbbe9ab2f", "1604382354936-07c5d9983bd3", "1534308983496-4fabb1a015ee", "1541745537411-b8046dc6d66c", "1600628421066-f6bda6a7b976", "1651981075280-9a9e01acbff0", "1579751626657-72bc17010498", "1680405620826-83b0f0f61b28", "1621538997517-58ce53933faa", "1759311944061-db7b99b3e205", "1622880833523-7cf1c0bd4296"],
  bakery: ["1606983340126-99ab4feaa64a", "1635117492718-695a17a5977a", "1555507036-ab1f4038808a", "1509440159596-0249088772ff", "1486427944299-d1955d23e34d", "1498099916438-d96f52d0c7ff", "1586765501019-cbe3973ef8fa", "1713152752939-07f9975301ea"],
  // women's lawn / pret first (the lead photos of a clothing store), then menswear and fabric
  clothing: ["1747847471517-952a3eb93a89", "1705920824583-0e783235394d", "1701252072712-e939599623f2", "1597983073493-88cd35cf93b0", "1733731402869-57e0cce24aea", "1583391733956-3750e0ff4e8b", "1787733570933-0a19550065f7", "1734418040900-e964f84e8abb", "1681003564665-62848f8d481e", "1481325545291-94394fe1cf95"],
  // (sneakers worn and on display after the six shop shots: a lookbook that is not the product cards again)
  shoes: ["1542291026-7eec264c27ff", "1549298916-b41d501d3772", "1600185365926-3a2ce3cdb9eb", "1595950653106-6c9ebd614d3a", "1560769629-975ec94e6a86", "1608231387042-66d1773070a5", "1761777939781-2fb1b636d5fc", "1759306188476-99169b6259e3", "1525966222134-fcfa99b8ae77", "1600269452121-4f2416e55c28", "1600185365483-26d7a4cc7519", "1543508282-6319a3e2621f"],
  kitchen: ["1556911220-bff31c812dba", "1590794056226-79ef3a8147e1", "1556910602-38f53e68e15d", "1556909212-d5b604d0c90d", "1556910096-6f5e72db6803", "1580929753603-10519c6e480a", "1518291344630-4857135fb581", "1584990347193-6bebebfeaeee", "1730597363352-0a8fe6eb5d12", "1586969593928-1c87c1f9c2ef", "1777499455310-80354aa1021f", "1772453609632-2f4aa857f56e"],
  electronics: ["1511707171634-5f897ff02aa9", "1496181133206-80ce9b88a853", "1505740420928-5e560c06d30e", "1783700776216-cf661c778151", "1761494296583-99b15e9063c5", "1541807084-5c52b6b3adef", "1579586337278-3befd40fd17a", "1606220588913-b3aacb4d2f46"],
  // cricket, football and fitness gear (what the sports catalogue sells; no track or cycling photos)
  sports: ["1531415074968-036ba1b575da", "1624526267942-ab0ff8a3e972", "1614632537190-23e4146777db", "1552667466-07770ae110d0", "1579952363873-27f3bade9f55", "1576678927484-cc907957088c", "1601925260368-ae2f83cf8b7f", "1517963879433-6ad2b056d712"],
  // (no "empty frame" photo: hands holding a blank white box on a painted backdrop read as a missing image)
  gifts: ["1513201099705-a9746e1e201f", "1707944145479-12755f0434d8", "1625552186152-668cd2f0b707", "1572454591674-2739f30d8c40", "1494336956603-39a3641efa1c", "1647221598398-934ed5cb0e4f", "1521478706270-f2e33c203d95"],
  blades: ["1766940973188-598a6bd59ad6", "1717126763826-77696b14d5ca", "1775403909624-1d598d64648f", "1593618998160-e34014e67546", "1689493720779-f762ab7bb5ae", "1762514806172-ab9f8c0a0b79", "1716469801932-3b1b5494615c", "1635517006593-cd753762f253", "1582843117210-42646734ab9e"],
  medical: ["1580281657527-47f249e8f4df", "1576091358783-a212ec293ff3", "1603706580932-6befcf7d8521", "1471864190281-a93a3070b6de", "1628771065518-0d82f1938462", "1607619056574-7b8d3ee536b2", "1584308666744-24d5c474f2ae", "1615486511484-92e172cc4fe0", "1764795850513-fa8a469a4600", "1642055514517-7b52288890ec", "1580281657529-557a6abb6387", "1696861308115-54a5e5a134b0", "1580281658223-9b93f18ae9ae", "1676364423874-19c785db3e61", "1603398938378-e54eab446dde"],
  // office / interview photos only (construction-site photos live in T.labour for the blue-collar agencies)
  office: ["1521791136064-7986c2920216", "1686771416282-3888ddaf249b", "1573497620053-ea5300f94f21", "1549923746-c502d488b3ea", "1698047682091-782b1e5c6536", "1552664730-d307ca884978"],
  // (then destinations no package card shows, so hero slides and bands are not the package covers)
  travel: ["1514558427911-8e293bebf18c", "1512453979798-5ea266f8880c", "1524231757912-21f4fe3a7200", "1602147557719-1d65f9e58a24", "1596422846543-75c6fc197f07", "1488646953014-85cb44e25828", "1709634483655-c0384d8a100f", "1514282401047-d79a71a590e8", "1569173112611-52a7cd38bea9", "1589827577276-65d717348780", "1628859017536-c2f1d69f3c84", "1589561454226-796a8aa89b05", "1791821958983-3a01d7d46a4a"],
  realestate: ["1564013799919-ab600027ffc6", "1568605114967-8130f3a36994", "1570129477492-45c003edd2be", "1580587771525-78b9dba3b914", "1512917774080-9991f1c4c750", "1502672260266-1c1ef2d93688", "1522708323590-d24dbb6b0267", "1600596542815-ffad4c1539a9", "1600607687939-ce8a6c25118c", "1600585154340-be6161a56a0c"],
  gym: ["1534438327276-14e5300c3a48", "1571019613454-1cb2f99b2d8b", "1517836357463-d25dfeac3438", "1549060279-7e168fcee0c2", "1571902943202-507ec2618e8f", "1540497077202-7c8a3999166f"],
  law: ["1589829545856-d10d557cf95f", "1505664194779-8beaceb93744", "1521791055366-0d553872125f", "1450101499163-c8848c66ca85", "1777264935754-aa53096c2d68", "1436450412740-6b988f486c6b"],
  // (then an offset press, a colour proof under a loupe, paper stock and printed colour sheets: a print shop, not signage)
  printing: ["1503694978374-8a2fa686963a", "1758183961426-88d64eb5f787", "1581079289196-67865ea83118", "1718670013988-c6e3edb92345", "1633037773384-27d7ac0491e7", "1556227996-370b60576b84", "1540651810471-5699df74834f", "1562155695-fb6e1f95fcfd", "1715154470884-1c2be0b0129f", "1422036306541-00138cae4dbc", "1565562141896-9e2423ad19b5"],
};

function poolFor(key: CategoryKey): string[] {
  return key === "recruiting" ? IMG.office : IMG[key];
}

/** Desi sweets (bakery-04 "Mithai & More"). */
const MITHAI = {
  box: "1605194000384-439c3ced8d15",
  ladoo: "1610508500445-a4592435e27e",
  jamun: "1695568180070-8b5acead5cf4",
  samosa: "1601050690597-df0568f70950",
  samosaPlatter: "1601050690117-94f5f6fa8bd7",
  // kaju barfi with cashews, kaju katli laid out in a star, a brass tray of assorted mithai (no menu card uses them)
  barfi: "1695568181558-034b7d3e49eb",
  katli: "1699708263762-00ca477760bd",
  tray: "1695568181363-af5c78f4d059",
};

/**
 * Topic-aware section photos: an image field whose context (section key, field key and the texts next to
 * it, e.g. a destination tile's name and link) matches a pattern gets a photo of that topic instead of the
 * next photo of the pool. Checked in order, first match wins.
 */
const TOPICS: Partial<Record<CategoryKey, [RegExp, string[]][]>> = {
  travel: [
    [/umrah|hajj|makkah|mecca|kaaba|haram|madinah|medina|pilgrim|ziyarat/, T.umrah],
    [/hunza|skardu|swat|naran|kalam|gilgit|northern|mountain|trek|adventure|valley|trail/, T.north],
    [/dubai|\buae\b|emirates|desert/, T.dubai],
    [/turkey|istanbul|cappadocia/, T.turkey],
    [/malaysia|kuala|langkawi/, T.malaysia],
    [/baku|azerbaijan/, T.baku],
    [/maldives|honeymoon|beach|island|luxury/, T.beach],
    [/visa|passport|embassy|documents?\b/, T.visa],
    [/ticket|flight|airline|corporate|business travel/, T.flight],
  ],
  recruiting: [
    [/nurse|doctor|medical|health|hospital\b|clinic|medstaff/, T.health],
    // before hospitality: an "Airlines & airports" tile gets cabin crew, not a chef
    [/airline|airport|aviation|cabin/, T.airline],
    [/hotel|hospitality|cruise|chef|restaurant|crew/, T.hospitality],
    [/developer|software|\btech|remote|coding|devops|programmer|\bit\b/, T.it],
    [/construction|driver|welder|electrician|labou?r|skilled|trade|worker|blue.collar|gulf|saudi|manpower/, [...new Set([...T.site, ...T.labour])]],
    [/interview|family|people|trust|story|stories|candidate/, T.interview],
  ],
  gym: [
    [/yoga|pilates|meditation|mindful|calm|zen|breath/, T.yoga],
    [/ladies|women|female|sisters/, T.ladiesGym],
  ],
  sports: [
    // team kits before the sport rules: "Custom team kits" banners and a "Team kits" tile get jerseys
    [/team.?kits?|jerse?ys?|uniforms?\b/, T.teamKits],
    [/cricket|willow|\bbat\b|batting/, T.cricket],
    [/football|soccer|futsal/, T.football],
    [/outdoor|trek|camp|hik|summit|mountain|trail/, T.outdoor],
    // tennis and padel before badminton (a "Tennis & padel" tile got a badminton racket with shuttles), then the
    // tennis / padel racket product photos
    [/tennis|padel/, [...T.tennis, "1622163642998-1ea32b0bbc67", "1542144582-1ba00456b5e3"]],
    // players on court first: the racket photos are also the racket product photos
    [/racket|badminton|court/, [...T.badminton, ...T.rackets]],
    [/gym|fitness|dumbbell|strength|iron|weights/, T.gym],
  ],
  blades: [
    // (not "collect": it matched the "collections" section key, so an outdoor store's tiles got swords)
    [/sword|katana|talwar|scimitar|collector|collectible|museum|replica|heritage/, T.swords],
    [/hunt|outdoor|camp|field|tactical|rugged|bushcraft/, T.hunting],
    [/chef|kitchen|cleaver|cutlery|cook/, T.chefKnives],
    [/forge|craft|workshop|blacksmith|hand.?made|artisan|story|smith/, T.forge],
  ],
  electronics: [
    [/solar|inverter|\bups\b/, T.solar],
    [/gaming|gamer|console|neon|\brgb\b|esport/, T.gaming],
    [/appliance|fridge|refrigerator|washing|air.?condition|\bac\b/, T.appliances],
  ],
  kitchen: [
    [/appliance|air fryer|kettle|blender|gadget/, ["1695089028114-ce28248f0ab9", "1748408082799-94daff13e792", "1618506408870-64d8bec48248", "1745846664210-756817e1b19c"]],
    // a "Kitchen tools" tile got a photo of pans: utensils, spatulas and ladles
    [/\btools?\b|utensil|spatula|ladle|spoon/, T.kitchenTools],
    [/tableware|crockery|dinner|table|minimal|nordic/, ["1556910602-38f53e68e15d", "1556909212-d5b604d0c90d", "1556910096-6f5e72db6803"]],
    [/cookware|karahi|pot|tiffin|jahez|degchi/, ["1584990347163-2b86b71390d6", "1590794056226-79ef3a8147e1", "1580929753603-10519c6e480a"]],
  ],
  gifts: [
    [/flower|bouquet|florist|rose|botanical|bloom|lil(y|ies)/, ["1572454591674-2739f30d8c40", "1494336956603-39a3641efa1c", "1523693916903-027d144a2b7d", "1512056495345-913a0c261dc8"]],
    // bright hampers (no dark gift box on charred logs: it was gifts-01's Eid banner, gloomy for a cheerful brand)
    [/hamper|eid|corporate|premium/, ["1773450970981-793e2d72d820", ...T.hampers, "1610377507996-dcd4f0cfc125", "1674620213535-9b2a2553ef40"]],
    // (no plain white mug: it made a weak About photo)
    [/personal|mug|frame|keepsake|stationery|engrav|name/, ["1569397288884-4d43d6738fbd", "1611651525502-68b5e15c9195"]],
    [/wedding|anniversary/, ["1625552186152-668cd2f0b707", "1767986012174-9d5c7dd44d7c", "1764269724098-86dab13f5ae9", "1769038936677-98ccdae4fc3a", "1640253621029-7ec13d3b1ece", "1523693916903-027d144a2b7d"]],
    [/birthday|surprise/, ["1549465220-1a8b9238cd48", "1647221598398-934ed5cb0e4f"]],
  ],
  bakery: [
    // ("loa(f|ves)": "Fresh loaves, still warm" did not match "loaf" and got a birthday cake)
    [/bread|sourdough|loa(f|ves)|artisan|rustic|wheat|savour/, ["1509440159596-0249088772ff", "1586765501019-cbe3973ef8fa", "1549931319-a545dcf3bc73", "1598373182308-3270495d2f58", "1746632331935-d912a7f6a11d", "1515182629504-727d7753751f", "1556471013-0001958d2f12", "1732565729552-994c6af761e3", ...T.breads.slice(0, 4)]],
    [/coffee|cafe|café|croissant|brunch|morning/, ["1555507036-ab1f4038808a", "1498099916438-d96f52d0c7ff", "1713152752939-07f9975301ea"]],
    [/cupcake/, ["1486427944299-d1955d23e34d", "1563729784474-d77dbb933a9e"]],
    // a landscape sweets counter first: the mithai-box photo is a tall portrait that a 16:9 hero crops to bokeh
    [/mithai|ladoo|laddu|jamun|halwa|barfi|sweets?|festive|samosa/, ["1782033032439-a2c656ca2f59", "1760263217152-009971f0bccc", MITHAI.ladoo, MITHAI.jamun, MITHAI.box, MITHAI.samosa]],
    [/cookie|biscuit|khatai/, ["1558961363-fa8fdf82db35", "1499636136210-6f4ee915583e"]],
    [/cake|custom|wedding|birthday|designer/, ["1606983340126-99ab4feaa64a", "1635117492718-695a17a5977a", "1602351447937-745cb720612f", "1606890737304-57a1ca8a5b62", ...T.cakes.slice(0, 6)]],
  ],
  clothing: [
    // women first, with word boundaries: "womenswear" contains "menswear", so a Womenswear tile got a man in a kurta
    [/\bwomen|\bwomens\b|\bladies|bridal|lawn|pret\b|kurti|boutique|couture/, T.womenswear],
    [/\bkids?\b|children|\bgirls?\b|\bboys?\b|little/, ["1724805582310-62b856cfc510", "1651779470878-2a857735e97a", "1762005120040-727e8c3e87c8", "1739047595225-253ca081c99a"]],
    [/\bmen\b|\bmens\b|kurta|shalwar|\bmenswear/, T.menswear],
    [/fabric|unstitched|heritage|block.?print/, ["1681003564665-62848f8d481e", "1481325545291-94394fe1cf95"]],
    [/luxury|wedding|festive/, T.bridal],
  ],
  realestate: [
    // area / society tiles get neighbourhood houses that are not also listing photos
    [/\bdha\b|bahria|gulberg|clifton|society|societies|phase|sector|block|area|neighbou?rhood|location|town|enclave/, ["1582268611958-ebfd161ef9cf", "1523217582562-09d0def993a6", "1600047509807-ba8f99d2cdde", "1613490493576-7fde63acd811", "1591474200742-8e512e6f98f8", "1545324418-cc1a3fa10c00", "1605276374104-dee2a0ed3cd6"]],
    [/\bplots?\b|\bland\b|investment|installment/, T.plots],
    [/apartment|\bflats?\b|\brentals?\b/, T.apartments],
  ],
  medical: [
    // pharmacists at work (not the woman with a tablet in a dark storeroom: medical-03's About did not read as a pharmacy)
    [/pharmacist|pharmacy|trust|family|about/, ["1580281657527-47f249e8f4df", "1576091358783-a212ec293ff3", "1603706580932-6befcf7d8521"]],
    // a "Medicines" tile: pharmacy shelves, not the Panadol card photo
    [/medicines?\b/, ["1642055514517-7b52288890ec", "1607619056574-7b8d3ee536b2"]],
    // (each topic starts with photos no product card shows: medical-03's Vitamins / Devices / Prescription tiles
    // repeated the Surbex-Z, BP monitor and Risek cards right below them)
    [/prescription|upload|\brx\b/, ["1678940805259-e2be79fa33e4", "1758691462814-485c3672e447", "1562243061-204550d8a2c9", "1628771065518-0d82f1938462", "1576091358783-a212ec293ff3"]],
    [/device|monitor|glucose|bp\b/, ["1631815584191-0ed1723f0ead", "1780461159687-281752b8a85a", "1700832082200-af7deeb63d9b", "1615486511484-92e172cc4fe0", "1714642596931-2293df25c4a3"]],
    [/vitamin|wellness|supplement|immunity/, ["1664956618021-73c47736845e", "1732900490015-a5167a642998", "1624362772755-4d5843e67047", "1707129785947-ddc627a8bab9"]],
  ],
  printing: [
    [/sign|neon|acrylic|\bacp\b|3d letter|shop.?front|storefront|\bled\b/, T.signs],
    [/banner|flex|vehicle|large.?format|exhibition|billboard|wide/, T.banner],
    [/wedding|invitation|kraft|letterpress|craft/, ["1632610992723-82d7c212f6d7", "1633037773384-27d7ac0491e7", "1741893043659-ca8b82a8b637"]],
    [/business card|card|stationery|letterhead/, ["1718670013921-2f144aba173a", "1718670013988-c6e3edb92345", "1777652918753-d66882b15391"]],
    [/packag|\bbox/, ["1626253934161-08cfea22e968", "1556227996-370b60576b84"]],
    [/sticker|label/, ["1621252756235-7f37e5e5125e", "1540651810471-5699df74834f"]],
    [/t.?shirt|apparel/, ["1663433567177-9f94be0bff4c", "1643216674491-33878507b402"]],
    [/press|offset|machine|speed|fast|same.?day|quick|hour/, ["1503694978374-8a2fa686963a", "1758183961426-88d64eb5f787"]],
  ],
  pizza: [
    // soft drinks (deal cards and drink tiles), not another pizza
    [/drinks?\b|beverage|cola|soda|soft.?drink/, ["1568657624422-1b8713e79461"]],
  ],
};

/* ------------------------------------------------------------------ */
/* per-template profiles                                                */
/* ------------------------------------------------------------------ */

type Gender = "m" | "f";
export type Review = [en: string, ur: string, g: Gender];
type Profile = {
  /** preferred photos for section images (before the category pool) */
  pool?: string[];
  /** only `pool` (no category photos after it): the category pool does not fit the brand (a women's shoe store, a kids' store …) */
  own?: boolean;
  /** template topics, checked before the category's TOPICS (e.g. kids' cricket photos on a kids' store) */
  topics?: [RegExp, string[]][];
  /** extra words used to choose the hero photo (e.g. "umrah") */
  hero?: string;
  /** section portraits (founder, trainer …): women / men, or an explicit photo list */
  people?: "women" | "men" | string[];
  /** replaces the category's product catalogue */
  catalogue?: EcommerceSeed;
  jobs?: JobSeed[];
  reviews?: Review[];
  /** replaces the category FAQ */
  faq?: (city: string) => Faq[];
  /** replaces the category team (recruiting) */
  team?: TeamSeed[];
  /** menu items (by English name) to feature in addition to the category's featured ones */
  featuredMenu?: string[];
  /** only the `featuredMenu` items are featured */
  featuredMenuOnly?: boolean;
  /** products (by English name) to feature instead of the catalogue's featured ones */
  featuredProducts?: string[];
  /** travel packages (by English title) to feature, listed first in this order; the others follow unfeatured */
  packages?: string[];
  /** real estate: only the listings in the demo's own city (a single-city agency) */
  localOnly?: boolean;
  /** online store that delivers in its own city (FAQ and product copy do not promise COD across Pakistan): same-day or a 60-minute express */
  delivery?: "city" | "express";
  gym?: "yoga" | "women" | "crossfit";
  /** solo advocate (law-06), a corporate practice (law-04: corporate and tax services) or a family-law firm (law-03) */
  law?: "solo" | "corporate" | "family";
  /** bakery menu: a mithai shop (bakery-04), a custom-cake studio without savouries (bakery-03) or a bread-first bakery (bakery-02) */
  menu?: "mithai" | "cakes" | "bread";
  /** recruiting services: white-collar placement (recruiting-03), executive search (recruiting-06) or IT hiring (recruiting-09) instead of Gulf visas */
  services?: "office" | "executive" | "it";
  /** printing: a 24-hour digital shop (printing-03) or a signage / large-format house (printing-04) */
  printing?: "24h" | "signage";
  /** real estate: rentals and apartments first (realestate-02), or plots first (realestate-03) */
  realestate?: "rentals" | "plots";
  /**
   * A stale demo keeps its orders (test orders of the production program): resetDemoContent archives the products
   * that order lines point at (inactive, slug kept unless the new catalogue needs it) instead of deleting orders and
   * products, and seedEcommerce seeds the catalogue while no ACTIVE product is left.
   */
  keepOrders?: boolean;
  /**
   * Home "Shop by category" tiles that link to a category page (/shop/c/<slug>) keep an empty image: the template
   * shows the category's own photo (editable under Products › Categories) instead of a seeded section photo.
   */
  categoryTiles?: boolean;
  /**
   * Section keys whose image fields the seed leaves as the template's catalog entry sets them: an empty image there is
   * a design choice (medical-01's category chips are icons), not a slot to fill with a photo.
   */
  keepEmpty?: string[];
  /**
   * APPROVED product reviews of the demo store (seeded while it has no reviews without a customer). Each review is in
   * the language its writer used; `product` is the catalogue name (the slug is derived from it).
   */
  productReviews?: ProductReviewSeed[];
};

export type ProductReviewSeed = { product: string; name: string; rating: 1 | 2 | 3 | 4 | 5; title?: string; body: string; verified?: boolean; daysAgo: number };

/* ------------------------------------------------------------------ */
/* ecommerce                                                            */
/* ------------------------------------------------------------------ */

export type ProductSeed = {
  name: string;
  ur?: string;
  price: number;
  compare?: number;
  cat: number; // index into categories
  img?: number; // index into the image pool (when `imgs` is not given)
  imgs?: string[]; // explicit photo ids (first = main, second = hover)
  tags?: string[];
  attributes?: Record<string, unknown>;
  variants?: { options: Record<string, string>; price?: number; stock?: number }[];
  medical?: { requiresPrescription: boolean; genericName: string; manufacturer: string; dosageForm: string; strength: string };
  featured?: boolean;
  /** installed by the store's own team (a solar system), not shipped in a box */
  installed?: boolean;
  /** own card line and detail text [en, ur] instead of the generated store copy */
  short?: [string, string];
  desc?: [string, string];
  /** stock of a product without variants (default 25); 0 = sold out */
  stock?: number;
  /** false: cash on delivery is not offered (the order is prepaid), see src/modules/ecommerce/quote.ts */
  cod?: boolean;
  /** made to order: lead time in days and the advance (PERCENT 1–100, FIXED rupees per unit, FULL, NONE) */
  mto?: { days: number; advance: "NONE" | "PERCENT" | "FIXED" | "FULL"; value?: number };
};

/** Optional per-category data: parent (index of an earlier category), an [en, ur] intro and an explicit photo id. */
export type CategorySeed = { parent?: number; desc?: [string, string]; img?: string };
export type EcommerceSeed = { categories: [label: string, slug: string, extra?: CategorySeed][]; pool: string[]; products: ProductSeed[] };

const sizes = ["S", "M", "L", "XL"];
const colours = ["Black", "Navy", "Maroon"];
const clothingVariants = () => sizes.flatMap((s) => colours.map((c) => ({ options: { Size: s, Color: c }, stock: 8 })));
/** Shoe sizes 39–45. A variant price is only set when the big sizes cost more (`extra` > 0), as the full price. */
const shoeVariants = (base: number, extra = 0) =>
  [39, 40, 41, 42, 43, 44, 45].map((n) => ({ options: { Size: String(n) }, stock: n >= 41 && n <= 43 ? 12 : 5, ...(n >= 44 && extra > 0 ? { price: base + extra } : {}) }));

const ECOM: Partial<Record<CategoryKey, EcommerceSeed>> = {
  kitchen: {
    categories: [["Cookware|برتن", "cookware"], ["Kitchen tools|کچن ٹولز", "tools"], ["Appliances|آلات", "appliances"]],
    pool: IMG.kitchen,
    products: [
      { name: "Non-Stick Frying Pan 28cm", ur: "نان اسٹک فرائنگ پین", price: 2450, compare: 2990, cat: 0, imgs: ["1744486392222-e2de9c7fdfb6", "1592156328697-079f6ee0cfa5"], tags: ["bestseller"], featured: true, attributes: { brand: "Prestige", material: "Aluminium, non-stick coating" } },
      { name: "Pressure Cooker 7 Litre", ur: "پریشر ککر 7 لیٹر", price: 6800, compare: 7500, cat: 0, imgs: ["1693038603562-bb6191269ecc", "1612476930934-b7ef769cbae9"], attributes: { brand: "Sonex", material: "Aluminium" } },
      { name: "Karahi Set (3 pcs)", ur: "کڑاہی سیٹ", price: 5200, cat: 0, imgs: ["1584990347163-2b86b71390d6", "1584990347193-6bebebfeaeee"], attributes: { material: "Stainless steel" } },
      { name: "Stainless Steel Degchi 5 Ltr", ur: "اسٹیل دیگچی", price: 3300, cat: 0, imgs: ["1583778176476-4a8b02a64c01", "1604414499020-f9ac575bc5ec"] },
      { name: "Chef Knife Set (5 pcs)", ur: "شیف چاقو سیٹ", price: 3900, compare: 4500, cat: 1, imgs: ["1602063238855-524c4d8b9b18", "1704895291242-1e6f3e761c6b"], featured: true },
      { name: "Wooden Chopping Board", ur: "لکڑی کا چاپنگ بورڈ", price: 1250, cat: 1, imgs: ["1690983321709-0eccbcb20d00", "1587302108992-20648821725d"] },
      { name: "Silicone Spatula Set", ur: "سلیکون اسپیچولا سیٹ", price: 950, cat: 1, imgs: ["1678108040468-0cc9addd984d", "1556910602-38f53e68e15d"] },
      { name: "Roti Maker Tawa", ur: "روٹی تَوا", price: 1800, cat: 1, imgs: ["1780907084874-14d202d39bf1", "1780907084884-ded9fddbb474"], tags: ["new"] },
      { name: "Electric Kettle 1.8L", ur: "الیکٹرک کیتلی", price: 4200, compare: 4800, cat: 2, imgs: ["1748408082799-94daff13e792", "1594213114663-d94db9b17125"], featured: true, attributes: { brand: "Philips", warranty: "1 year" } },
      { name: "Hand Blender 400W", ur: "ہینڈ بلینڈر", price: 5600, cat: 2, imgs: ["1622818426197-d54f85b88690", "1745846664210-756817e1b19c"], attributes: { brand: "Anex", warranty: "1 year" } },
      { name: "Sandwich Maker", ur: "سینڈوچ میکر", price: 3800, cat: 2, imgs: ["1713164394509-79e8c579c860", "1600168487964-ec7be771d575"] },
      { name: "Air Fryer 5.5L Digital", ur: "ایئر فرائر", price: 18500, compare: 21000, cat: 2, imgs: ["1695089028114-ce28248f0ab9", "1774074645537-f72f70d40d12"], tags: ["bestseller"], attributes: { brand: "Philips", warranty: "2 years" } },
    ],
  },
  clothing: {
    categories: [["Women's Lawn|خواتین لان", "womens-lawn"], ["Men's Kurta & Shalwar|مردانہ کرتا", "mens"], ["Kids|بچے", "kids"]],
    pool: IMG.clothing,
    products: [
      { name: "3-Piece Printed Lawn Suit – Gulbahar", ur: "3 پیس پرنٹڈ لان سوٹ", price: 4850, compare: 5500, cat: 0, imgs: ["1701252072712-e939599623f2", "1705920823272-0faaada76d0b"], tags: ["bestseller"], featured: true, variants: [{ options: { Type: "Unstitched" } }, { options: { Type: "Stitched M" } }, { options: { Type: "Stitched L" } }] },
      { name: "Embroidered Chiffon Dupatta Suit", ur: "کڑھائی شفون سوٹ", price: 7900, cat: 0, imgs: ["1705920824583-0e783235394d", "1702974779825-7103511e5471"], featured: true },
      { name: "Printed Pret Kurti – Pink", ur: "پرنٹڈ پریٹ کرتی – گلابی", price: 2750, cat: 0, imgs: ["1597983073493-88cd35cf93b0", "1708534419572-6e6614a53ca1"], variants: sizes.map((s) => ({ options: { Size: s }, stock: 8 })) },
      { name: "Cotton Trouser – Blush Pink", ur: "کاٹن ٹراؤزر – گلابی", price: 1650, cat: 0, imgs: ["1594633312681-425c7b97ccd1", "1597983073493-88cd35cf93b0"], variants: sizes.map((s) => ({ options: { Size: s }, stock: 10 })) },
      { name: "Men's Wash & Wear Kurta – Off White", ur: "مردانہ کرتا", price: 3200, compare: 3800, cat: 1, imgs: ["1734418040900-e964f84e8abb", "1734418038940-2e5ee6a1b478"], featured: true, variants: clothingVariants() },
      { name: "Kameez Shalwar Boski – Black", ur: "بوسکی کمیض شلوار", price: 5500, cat: 1, imgs: ["1710242350089-65eef7e49364", "1744551358303-46edae8b374b"], variants: sizes.map((s) => ({ options: { Size: s }, stock: 6 })) },
      { name: "Cotton Kurta – Mint Green", ur: "کاٹن کرتا – ہلکا سبز", price: 3400, cat: 1, imgs: ["1727835523545-70ee992b5763", "1723051948247-01e16b6a1481"], variants: sizes.map((s) => ({ options: { Size: s }, stock: 4 })) },
      { name: "Men's Cotton T-Shirt – White", ur: "مردانہ کاٹن ٹی شرٹ – سفید", price: 1450, cat: 1, imgs: ["1521572163474-6864f9cf17ab", "1489987707025-afc232f7ea0f"], tags: ["new"], variants: sizes.map((s) => ({ options: { Size: s }, stock: 12 })) },
      { name: "Girls Frock – Pink Floral", ur: "بچیوں کا فراک", price: 2400, cat: 2, imgs: ["1724805582310-62b856cfc510", "1762005120040-727e8c3e87c8"], variants: ["2-3Y", "4-5Y", "6-7Y"].map((s) => ({ options: { Age: s }, stock: 8 })) },
      { name: "Boys Kurta Shalwar – Blue", ur: "لڑکوں کا کرتا شلوار", price: 2100, cat: 2, imgs: ["1651779470878-2a857735e97a", "1739047595225-253ca081c99a"], variants: ["2-3Y", "4-5Y", "6-7Y", "8-9Y"].map((s) => ({ options: { Age: s }, stock: 8 })) },
      { name: "Kids Hoodie – Grey", ur: "بچوں کی ہوڈی – سرمئی", price: 1750, cat: 2, imgs: ["1625595234473-c00c86c73353", "1556821840-3a63f95609a7"] },
      { name: "Knitted Winter Poncho – Ivory", ur: "بُنا ہوا سرمائی پونچو – آئیوری", price: 3900, compare: 4600, cat: 0, imgs: ["1434389677669-e08b4cac3105", "1614098097306-c67b8020c04e"] },
    ],
  },
  shoes: {
    categories: [["Men|مرد", "men"], ["Women|خواتین", "women"], ["Sports|اسپورٹس", "sports"]],
    pool: IMG.shoes,
    products: [
      { name: "Leather Formal Oxford – Brown", ur: "لیدر فارمل آکسفورڈ – براؤن", price: 6900, compare: 7900, cat: 0, imgs: ["1614253429340-98120bd6d753", "1449505278894-297fdb3edbc1"], featured: true, variants: shoeVariants(6900) },
      { name: "Leather Chukka Boots – Tan", ur: "لیدر چکا بوٹس – ٹین", price: 7800, cat: 0, imgs: ["1520639888713-7851133b1ed0", "1605812860427-4024433a70fd"], tags: ["bestseller"], variants: shoeVariants(7800) },
      { name: "Double Monk Strap – Brown", ur: "ڈبل مونک اسٹریپ – براؤن", price: 8500, cat: 0, imgs: ["1533867617858-e7b97e060509", "1614252235316-8c857d38b5f4"], variants: shoeVariants(8500) },
      { name: "Leather Strap Sandals", ur: "لیدر اسٹریپ سینڈل", price: 2600, cat: 0, imgs: ["1603487742131-4160ec999306", "1449505278894-297fdb3edbc1"], variants: shoeVariants(2600) },
      { name: "Women's Ankle Boots – Tan", ur: "خواتین اینکل بوٹس – ٹین", price: 5950, cat: 1, imgs: ["1531310197839-ccf54634509e"], featured: true, variants: [36, 37, 38, 39, 40, 41].map((n) => ({ options: { Size: String(n) }, stock: 6 })) },
      { name: "Platform Sandals – Maroon", ur: "پلیٹ فارم سینڈل – میرون", price: 3400, cat: 1, imgs: ["1562273138-f46be4ebdf33", "1535043934128-cf0b28d52f95"], variants: [36, 37, 38, 39, 40].map((n) => ({ options: { Size: String(n) }, stock: 6 })) },
      { name: "Classic Pumps – Nude", ur: "کلاسک پمپس – نیوڈ", price: 3900, cat: 1, imgs: ["1535043934128-cf0b28d52f95", "1515347619252-60a4bf4fff4f"], variants: [36, 37, 38, 39, 40].map((n) => ({ options: { Size: String(n) }, stock: 6 })) },
      { name: "Women's Sneakers – White", ur: "خواتین اسنیکرز – سفید", price: 4100, cat: 1, imgs: ["1603808033176-9d134e6f2c74", "1608231387042-66d1773070a5"], tags: ["new"], variants: [36, 37, 38, 39, 40].map((n) => ({ options: { Size: String(n) }, stock: 6 })) },
      { name: "Running Shoes – Air Mesh", ur: "رننگ شوز – ایئر میش", price: 7200, compare: 8500, cat: 2, imgs: ["1542291026-7eec264c27ff", "1560072810-1cffb09faf0f"], featured: true, variants: shoeVariants(7200) },
      { name: "Training Sneakers – Olive", ur: "ٹریننگ اسنیکرز – زیتونی", price: 6500, cat: 2, imgs: ["1582588678413-dbf45f4823e9", "1600185365926-3a2ce3cdb9eb"], variants: shoeVariants(6500) },
      { name: "Football Boots", ur: "فٹبال بوٹس", price: 5900, cat: 2, imgs: ["1511886929837-354d827aae26", "1579952363873-27f3bade9f55"], variants: shoeVariants(5900) },
      { name: "Gym Trainers", ur: "جم ٹرینرز", price: 4800, cat: 2, imgs: ["1600185365926-3a2ce3cdb9eb", "1608231387042-66d1773070a5"], variants: shoeVariants(4800) },
    ],
  },
  gifts: {
    categories: [["Gift Boxes|گفٹ باکس", "boxes"], ["Flowers|پھول", "flowers"], ["Personalised|پرسنلائزڈ", "personalised"]],
    pool: IMG.gifts,
    products: [
      { name: "Chocolate & Dry Fruit Box", ur: "چاکلیٹ اور ڈرائی فروٹ باکس", price: 3500, cat: 0, imgs: ["1548741487-18d363dc4469", "1481391319762-47dff72954d9"], featured: true, tags: ["bestseller", "eid", "wedding", "corporate"] },
      { name: "Eid Gift Hamper – Premium", ur: "عید گفٹ ہیمپر", price: 7500, compare: 8500, cat: 0, imgs: ["1773450970981-793e2d72d820", "1610377507996-dcd4f0cfc125"], featured: true, tags: ["eid", "corporate"] },
      { name: "Birthday Surprise Box", ur: "سالگرہ سرپرائز باکس", price: 4200, cat: 0, imgs: ["1549465220-1a8b9238cd48", "1647221598398-934ed5cb0e4f"], tags: ["birthday"] },
      { name: "Corporate Gift Set", ur: "کارپوریٹ گفٹ سیٹ", price: 5900, cat: 0, imgs: ["1674620213535-9b2a2553ef40", "1607344645866-009c320b63e0"], tags: ["corporate", "eid"] },
      { name: "Red Roses Bouquet (24)", ur: "سرخ گلاب کا گلدستہ", price: 3200, cat: 1, imgs: ["1512056495345-913a0c261dc8", "1518709779341-56cf4535e94b"], tags: ["bestseller", "anniversary", "birthday"] },
      { name: "Mixed Flowers Basket", ur: "ملے جلے پھولوں کی ٹوکری", price: 4500, cat: 1, imgs: ["1469317835793-6d02c2392778", "1605018209684-aa1f085cac8f"], tags: ["wedding", "birthday"] },
      { name: "Lilies & Orchids Arrangement", ur: "للی اور آرکڈ", price: 5800, cat: 1, imgs: ["1669240728303-305faaf6abf8", "1631407779166-86952be9dbd7"], tags: ["wedding", "anniversary"] },
      { name: "Anniversary Bouquet with Cake", ur: "شادی کی سالگرہ کا گلدستہ اور کیک", price: 6900, cat: 1, imgs: ["1523693916903-027d144a2b7d", "1623284060556-37e5ff559dd3"], featured: true, tags: ["anniversary", "wedding"] },
      { name: "Engraved Wooden Watch", ur: "کندہ لکڑی کی گھڑی", price: 4900, cat: 2, imgs: ["1622823251669-9da2507aa52d", "1564594995086-b32b7c7f4cd6"], tags: ["birthday", "anniversary"], variants: [{ options: { Engraving: "Name" } }, { options: { Engraving: "Name + Date" }, price: 5400 }] },
      { name: "Custom Photo Mug", ur: "فوٹو مگ", price: 950, cat: 2, imgs: ["1616241673111-508b4662c707", "1514228742587-6b1558fcca3d"], tags: ["new", "birthday"] },
      { name: "Personalised Name Necklace", ur: "نام والا ہار", price: 2800, cat: 2, imgs: ["1569397288884-4d43d6738fbd", "1589128777073-263566ae5e4d"], tags: ["birthday", "anniversary", "wedding"] },
      { name: "Photo Frame Collage", ur: "فوٹو فریم کولاج", price: 2200, cat: 2, imgs: ["1611651525502-68b5e15c9195", "1554907984-15263bfd63bd"], tags: ["wedding", "anniversary"] },
    ],
  },
  blades: {
    categories: [["Damascus Knives|دمشقی چاقو", "damascus"], ["Swords|تلواریں", "swords"], ["Hunting & Outdoor|شکاری", "outdoor"]],
    pool: IMG.blades,
    products: [
      { name: "Damascus Chef Knife 8\" – Rosewood Handle", ur: "دمشقی شیف چاقو", price: 12500, compare: 14500, cat: 0, imgs: ["1717126763826-77696b14d5ca", "1762514806172-ab9f8c0a0b79"], featured: true, tags: ["bestseller"], attributes: { material: "Damascus steel 256 layers", origin: "Wazirabad" } },
      { name: "Damascus Kitchen Set (3 pcs)", ur: "دمشقی کچن سیٹ", price: 24000, cat: 0, imgs: ["1778233770164-2c318e80aac8", "1778050035291-b5c7cd519a13"], featured: true },
      { name: "Damascus Folding Pocket Knife", ur: "دمشقی جیبی چاقو", price: 6800, cat: 0, imgs: ["1732942553411-ce0d40238aae", "1624482117299-7e03a4bcba7b"] },
      { name: "Damascus Cleaver", ur: "دمشقی کلیور", price: 13800, cat: 0, imgs: ["1602063238855-524c4d8b9b18", "1704895291242-1e6f3e761c6b"] },
      { name: "Handmade Katana – Carbon Steel", ur: "ہاتھ سے بنی کٹانا", price: 38000, cat: 1, imgs: ["1689493720779-f762ab7bb5ae", "1671015522549-e7aa41ded44f"], featured: true, attributes: { material: "1095 carbon steel", length: "103 cm" } },
      { name: "Arabian Scimitar Replica", ur: "عربی شمشیر", price: 29000, cat: 1, imgs: ["1662826321315-c72a74f871c0", "1779167326651-474a62cecc82"] },
      { name: "Talwar – Mughal Style", ur: "مغل طرز تلوار", price: 34500, cat: 1, imgs: ["1542403764-19e1bb75cc75", "1542403764-c26462c4697e"] },
      { name: "Decorative Wall Sword Set", ur: "ڈیکوریٹو تلوار سیٹ", price: 18500, cat: 1, imgs: ["1635517006593-cd753762f253", "1779167326651-474a62cecc82"] },
      { name: "Hunting Knife – Bone Handle", ur: "شکاری چاقو", price: 7900, cat: 2, imgs: ["1582843117210-42646734ab9e", "1588597575483-f4e43e191c94"] },
      { name: "Bowie Knife 12\"", ur: "بووی چاقو", price: 9200, cat: 2, imgs: ["1606976467874-31e4342935f4", "1762514772931-42fe31cecd9d"] },
      { name: "Camping Axe – Damascus", ur: "کیمپنگ کلہاڑی", price: 11000, cat: 2, imgs: ["1588202807093-b41294df13af", "1613504113118-f2a45ece270e"], tags: ["new"] },
      { name: "Leather Sheath (universal)", ur: "چمڑے کا غلاف", price: 1800, cat: 2, imgs: ["1592868433588-f0aabd1174ed", "1588597575483-f4e43e191c94"] },
    ],
  },
  sports: {
    categories: [["Cricket|کرکٹ", "cricket"], ["Football|فٹبال", "football"], ["Fitness|فٹنس", "fitness"]],
    pool: IMG.sports,
    products: [
      { name: "English Willow Cricket Bat – Grade 2", ur: "انگلش ولو کرکٹ بیٹ", price: 18500, compare: 21000, cat: 0, imgs: ["1624526267942-ab0ff8a3e972", "1593341646782-e0b495cff86d"], featured: true, tags: ["bestseller"], attributes: { brand: "CA", origin: "Sialkot" } },
      { name: "Kashmir Willow Bat", ur: "کشمیر ولو بیٹ", price: 6500, cat: 0, imgs: ["1758791184255-411236a49346", "1593766821405-f605e0f9535f"] },
      { name: "Hard Ball (Pack of 6)", ur: "ہارڈ بال (6)", price: 3600, cat: 0, imgs: ["1531415074968-036ba1b575da", "1593341646782-e0b495cff86d"] },
      { name: "Batting Pads & Gloves Set", ur: "بیٹنگ پیڈ اور دستانے", price: 8900, cat: 0, imgs: ["1785906359585-9c053458d551", "1785906359582-65821d0d469f"] },
      { name: "Match Football – Thermo Bonded", ur: "میچ فٹبال", price: 4200, cat: 1, imgs: ["1614632537190-23e4146777db", "1486286701208-1d58e9338013"], featured: true, attributes: { origin: "Sialkot", size: "5" } },
      { name: "Training Football (Size 4)", ur: "ٹریننگ فٹبال (سائز 4)", price: 1900, cat: 1, imgs: ["1575361204480-aadea25e6e68", "1552667466-07770ae110d0"] },
      { name: "Training Footballs (Pack of 3)", ur: "ٹریننگ فٹبال (3)", price: 5200, cat: 1, imgs: ["1551958219-acbc608c6377", "1575361204480-aadea25e6e68"] },
      { name: "Club Football Size 5", ur: "کلب فٹبال سائز 5", price: 2600, cat: 1, imgs: ["1486286701208-1d58e9338013", "1579952363873-27f3bade9f55"] },
      { name: "Adjustable Dumbbell Set 20kg", ur: "ڈمبل سیٹ 20 کلو", price: 12500, cat: 2, imgs: ["1576678927484-cc907957088c", "1583454110551-21f2fa2afe61"], featured: true },
      { name: "Yoga Mat 6mm", ur: "یوگا میٹ 6 ملی میٹر", price: 2200, cat: 2, imgs: ["1601925260368-ae2f83cf8b7f", "1592432678016-e910b452f9a2"], tags: ["new"] },
      { name: "Olympic Barbell 20kg", ur: "اولمپک باربل 20 کلو", price: 16500, cat: 2, imgs: ["1517963879433-6ad2b056d712", "1534438327276-14e5300c3a48"] },
      { name: "Battle Rope 12m", ur: "بیٹل روپ 12 میٹر", price: 7800, cat: 2, imgs: ["1599058917212-d750089bc07e", "1571019614242-c5c5dee9f50b"] },
    ],
  },
  electronics: {
    categories: [["Mobiles|موبائل", "mobiles"], ["Laptops|لیپ ٹاپ", "laptops"], ["Accessories|لوازمات", "accessories"]],
    pool: IMG.electronics,
    products: [
      { name: "Samsung Galaxy A55 8/256", ur: "سام سنگ گلیکسی A55 (8/256)", price: 129999, compare: 139999, cat: 0, imgs: ["1598327105666-5b89351aff97", "1592890288564-76628a30a657"], featured: true, tags: ["bestseller"], attributes: { brand: "Samsung", warranty: "1 year official", specs: { display: "6.6\" AMOLED", ram: "8 GB", storage: "256 GB", battery: "5000 mAh" } } },
      { name: "Infinix Note 40 Pro", ur: "انفینکس نوٹ 40 پرو (8/256)", price: 74999, cat: 0, imgs: ["1512428559087-560fa5ceab42", "1585060544812-6b45742d762f"], attributes: { brand: "Infinix", warranty: "1 year", specs: { display: "6.78\" AMOLED", ram: "8 GB", storage: "256 GB", battery: "5000 mAh" } } },
      { name: "Xiaomi Redmi 13C", ur: "شاؤمی ریڈمی 13C (4/128)", price: 34999, cat: 0, imgs: ["1585060544812-6b45742d762f", "1598327105666-5b89351aff97"], attributes: { brand: "Xiaomi", warranty: "1 year", specs: { display: "6.74\"", ram: "4 GB", storage: "128 GB", battery: "5000 mAh" } } },
      { name: "iPhone 15 128GB (PTA approved)", ur: "آئی فون 15 (128 جی بی، پی ٹی اے منظور شدہ)", price: 289999, cat: 0, imgs: ["1523206489230-c012c64b2b48", "1512941937669-90a1b58e7e9c"], featured: true, attributes: { brand: "Apple", warranty: "1 year", specs: { cpu: "A16 Bionic", display: "6.1\" OLED", storage: "128 GB", battery: "3349 mAh" } } },
      { name: "HP 15 Core i5 12th Gen 8/512", ur: "ایچ پی 15 کور i5 بارہویں جنریشن (8/512)", price: 184999, compare: 199999, cat: 1, imgs: ["1522199755839-a2bacb67c546", "1531297484001-80022131f5a1"], featured: true, attributes: { brand: "HP", warranty: "1 year", specs: { cpu: "Core i5-1235U", ram: "8 GB", ssd: "512 GB", display: "15.6\" FHD" } } },
      { name: "Lenovo IdeaPad Slim 3 Ryzen 5", ur: "لینووو آئیڈیا پیڈ سلم 3 رائزن 5", price: 159999, cat: 1, imgs: ["1593642632823-8f785ba67e45", "1525547719571-a2d4ac8945e2"], attributes: { brand: "Lenovo", warranty: "1 year", specs: { cpu: "Ryzen 5 7520U", ram: "8 GB", ssd: "512 GB", display: "15.6\" FHD" } } },
      { name: "MacBook Air M2 13\"", ur: "میک بک ایئر M2 (13 انچ)", price: 329999, cat: 1, imgs: ["1541807084-5c52b6b3adef", "1611186871348-b1ce696e52c9"], attributes: { brand: "Apple", warranty: "1 year", specs: { cpu: "Apple M2", ram: "8 GB", ssd: "256 GB", display: "13.6\" Liquid Retina" } } },
      { name: "Dell Vostro 3520 Core i3", ur: "ڈیل ووسٹرو 3520 کور i3", price: 119999, cat: 1, imgs: ["1496181133206-80ce9b88a853", "1531297484001-80022131f5a1"], tags: ["new"], attributes: { brand: "Dell", warranty: "1 year", specs: { cpu: "Core i3-1215U", ram: "8 GB", ssd: "256 GB", display: "15.6\" FHD" } } },
      { name: "Wireless Earbuds ANC", ur: "وائرلیس ایئر بڈز (اے این سی)", price: 6999, cat: 2, imgs: ["1606220588913-b3aacb4d2f46", "1590658268037-6bf12165a8df"], tags: ["bestseller"], attributes: { warranty: "6 months", specs: { battery: "30 hours" } } },
      { name: "Smart Watch – AMOLED", ur: "سمارٹ واچ – امولیڈ", price: 9499, cat: 2, imgs: ["1579586337278-3befd40fd17a", "1551816230-ef5deaed4a26"], attributes: { warranty: "1 year", specs: { display: "1.43\" AMOLED", battery: "7 days" } } },
      { name: "20,000 mAh Power Bank 22.5W", ur: "پاور بینک 20,000 ایم اے ایچ", price: 5499, cat: 2, imgs: ["1566554738544-d962991c3fee", "1613070541337-b40942ee6527"], attributes: { warranty: "6 months", specs: { battery: "20,000 mAh" } } },
      { name: "65W GaN Fast Charger", ur: "65 واٹ گین فاسٹ چارجر", price: 3299, cat: 2, imgs: ["1586254116951-5263e2cdb44c", "1627886107121-b7daaede3974"], attributes: { warranty: "1 year" } },
    ],
  },
  medical: {
    categories: [["Medicines|ادویات", "medicines"], ["Vitamins & Supplements|وٹامنز", "vitamins"], ["Devices & Care|آلات", "devices"]],
    pool: IMG.medical,
    products: [
      { name: "Panadol Extra Tablets (Strip of 10)", ur: "پیناڈول ایکسٹرا", price: 65, cat: 0, imgs: ["1584308666744-24d5c474f2ae", "1631549916768-4119b2e5f926"], tags: ["bestseller"], medical: { requiresPrescription: false, genericName: "Paracetamol + Caffeine", manufacturer: "GSK Pakistan", dosageForm: "Tablet", strength: "500mg/65mg" } },
      { name: "Augmentin 625mg (6 tablets)", ur: "آگمنٹن 625", price: 640, cat: 0, imgs: ["1631549916768-4119b2e5f926", "1512069772995-ec65ed45afd6"], medical: { requiresPrescription: true, genericName: "Amoxicillin + Clavulanic acid", manufacturer: "GSK Pakistan", dosageForm: "Tablet", strength: "625mg" } },
      { name: "Brufen 400mg (Strip of 10)", ur: "بروفن 400", price: 120, cat: 0, imgs: ["1573883430697-4c3479aae6b9", "1588718889344-f7bd7a565d20"], medical: { requiresPrescription: false, genericName: "Ibuprofen", manufacturer: "Abbott", dosageForm: "Tablet", strength: "400mg" } },
      { name: "Glucophage 500mg (Strip of 10)", ur: "گلوکوفیج 500", price: 95, cat: 0, imgs: ["1588718889344-f7bd7a565d20", "1584308666744-24d5c474f2ae"], medical: { requiresPrescription: true, genericName: "Metformin", manufacturer: "Merck", dosageForm: "Tablet", strength: "500mg" } },
      { name: "Risek 20mg Capsules (14)", ur: "رِسک 20", price: 310, cat: 0, imgs: ["1562243061-204550d8a2c9", "1607874963930-2edecc67a25a"], medical: { requiresPrescription: false, genericName: "Omeprazole", manufacturer: "Getz Pharma", dosageForm: "Capsule", strength: "20mg" } },
      { name: "Concor 5mg (Strip of 10)", ur: "کونکور 5", price: 260, cat: 0, imgs: ["1587854692152-cbe660dbde88", "1573883430697-4c3479aae6b9"], medical: { requiresPrescription: true, genericName: "Bisoprolol", manufacturer: "Merck", dosageForm: "Tablet", strength: "5mg" } },
      { name: "Surbex-Z (30 tablets)", ur: "سربیکس زیڈ", price: 480, cat: 1, imgs: ["1624362772755-4d5843e67047", "1707129785947-ddc627a8bab9"], featured: true, medical: { requiresPrescription: false, genericName: "Multivitamin + Zinc", manufacturer: "Abbott", dosageForm: "Tablet", strength: "—" } },
      { name: "Vitamin D3 200,000 IU Injection", ur: "وٹامن ڈی 3", price: 350, cat: 1, imgs: ["1576671081837-49000212a370", "1592323818181-f9b967ff537c"], medical: { requiresPrescription: true, genericName: "Cholecalciferol", manufacturer: "Hilton Pharma", dosageForm: "Injection", strength: "200,000 IU" } },
      { name: "CaC-1000 Plus (10 effervescent)", ur: "کیک 1000", price: 320, cat: 1, imgs: ["1707129785947-ddc627a8bab9", "1670850757896-e1b6c3e311ea"], medical: { requiresPrescription: false, genericName: "Calcium + Vitamin C", manufacturer: "GSK", dosageForm: "Effervescent tablet", strength: "1000mg" } },
      { name: "Digital Blood Pressure Monitor", ur: "بلڈ پریشر مانیٹر", price: 4800, compare: 5500, cat: 2, imgs: ["1615486511484-92e172cc4fe0", "1631815587646-b85a1bb027e1"], featured: true, attributes: { brand: "Omron", warranty: "2 years" } },
      { name: "Glucometer Kit with 25 Strips", ur: "گلوکومیٹر کٹ", price: 2900, cat: 2, imgs: ["1714642596931-2293df25c4a3", "1683727186226-910f31a9da45"] },
      { name: "Surgical Face Masks (Box of 50)", ur: "سرجیکل ماسک", price: 450, cat: 2, imgs: ["1584634731339-252c581abfc5", "1598971037244-8310c3f886b8"] },
    ],
  },
};

/** Outdoor / trekking store (sports-04). */
const OUTDOOR_CATALOGUE: EcommerceSeed = {
  categories: [["Camping|کیمپنگ", "camping"], ["Trekking|ٹریکنگ", "trekking"], ["Outdoor Accessories|آؤٹ ڈور لوازمات", "accessories"]],
  pool: T.outdoor,
  products: [
    { name: "4-Person Dome Tent – Waterproof", ur: "4 افراد کا واٹر پروف ڈوم ٹینٹ", price: 14500, compare: 16900, cat: 0, imgs: ["1504280390367-361c6d9f38f4", "1537905569824-f89f14cceb68"], featured: true, tags: ["bestseller"] },
    { name: "Sleeping Bag (-5°C)", ur: "سلیپنگ بیگ (منفی 5 ڈگری)", price: 7800, cat: 0, imgs: ["1558477280-1bfed08ea5db", "1518388389348-b60e09ab7627"] },
    { name: "Camping Chair – Foldable", ur: "فولڈنگ کیمپنگ چیئر", price: 3200, cat: 0, imgs: ["1557756731-a94d1274f2ac", "1558123567-01c8e1aca56f"] },
    { name: "Portable Gas Stove", ur: "پورٹیبل گیس چولہا", price: 2900, cat: 0, imgs: ["1522041350204-22285237eeca", "1546890948-82b45c9712c2"] },
    { name: "Trekking Backpack 50L", ur: "ٹریکنگ بیگ 50 لیٹر", price: 9500, compare: 11000, cat: 1, imgs: ["1622260614153-03223fb72052", "1622260614927-208cfe3f5cfd"], featured: true, tags: ["bestseller"] },
    { name: "Hiking Boots – Waterproof", ur: "واٹر پروف ہائیکنگ بوٹس", price: 12500, cat: 1, imgs: ["1655976795374-6b519928f1e1", "1575987116913-e96e7d490b8a"], featured: true, variants: shoeVariants(12500) },
    { name: "Trekking Poles (Pair)", ur: "ٹریکنگ پولز (جوڑی)", price: 4200, cat: 1, imgs: ["1632411316785-33d395035a3c", "1776006534692-2c35e298732a"] },
    { name: "Windproof Jacket", ur: "ونڈ پروف جیکٹ", price: 8900, cat: 1, imgs: ["1567955465163-c355df3b74bf", "1633965288332-cba23d7e157d"], variants: sizes.map((s) => ({ options: { Size: s }, stock: 6 })) },
    { name: "Headlamp 300 Lumens", ur: "ہیڈ لیمپ", price: 1800, cat: 2, imgs: ["1517457773273-412ec74a18cd", "1515444744559-7be63e1600de"], tags: ["new"] },
    { name: "Insulated Water Bottle 1L", ur: "انسولیٹڈ پانی کی بوتل", price: 2400, cat: 2, imgs: ["1544003484-3cd181d17917", "1622398285334-cad8e4052638"] },
    { name: "First Aid Kit – Outdoor", ur: "آؤٹ ڈور فرسٹ ایڈ کٹ", price: 2600, cat: 2, imgs: ["1624638760852-8ede1666ab07", "1564144573017-8dc932e0039e"] },
    // (the photos are hurricane lanterns, not a rechargeable LED one)
    { name: "Hurricane Lantern", ur: "ہریکین لالٹین", price: 3100, cat: 2, imgs: ["1512456489623-977da999566b", "1569474361233-0bdf04817133"] },
  ],
};

/** Racket sports & team kits (sports-05). */
const RACKET_CATALOGUE: EcommerceSeed = {
  categories: [["Badminton|بیڈمنٹن", "badminton"], ["Tennis & Padel|ٹینس اور پیڈل", "tennis"], ["Team Kits|ٹیم کٹس", "team-kits"]],
  pool: T.rackets,
  products: [
    { name: "Carbon Badminton Racket", ur: "کاربن بیڈمنٹن ریکٹ", price: 8500, compare: 9900, cat: 0, imgs: ["1708312604109-16c0be9326cd", "1521537634581-0dced2fee2ef"], featured: true, tags: ["bestseller"] },
    { name: "Feather Shuttlecocks (Tube of 12)", ur: "فیدر شٹل کاکس (12)", price: 2800, cat: 0, imgs: ["1521537634581-0dced2fee2ef", "1708312604109-16c0be9326cd"] },
    { name: "Badminton Racket Pair Set", ur: "بیڈمنٹن ریکٹ جوڑی", price: 4500, cat: 0, imgs: ["1559309106-ed14040fd35d", "1708312604109-16c0be9326cd"] },
    { name: "Court Shoes – Non-marking", ur: "نان مارکنگ کورٹ شوز", price: 9800, cat: 0, imgs: ["1750726134044-1861ce92184c", "1750726134039-9d3d65ece0ab"], variants: shoeVariants(9800) },
    { name: "Graphite Tennis Racket", ur: "گریفائٹ ٹینس ریکٹ", price: 16500, cat: 1, imgs: ["1622163642998-1ea32b0bbc67", "1542144582-1ba00456b5e3"], featured: true },
    { name: "Tennis Balls (Can of 3)", ur: "ٹینس بالز (3)", price: 1600, cat: 1, imgs: ["1632755898125-36cd72575dde", "1542144582-1ba00456b5e3"] },
    { name: "Padel Racket – Pro", ur: "پیڈل ریکٹ پرو", price: 19500, cat: 1, imgs: ["1542144582-1ba00456b5e3", "1622163642998-1ea32b0bbc67"], tags: ["new"] },
    { name: "Racket Bag – 6 Pack", ur: "ریکٹ بیگ", price: 6200, cat: 1, imgs: ["1672223303533-05fddcbf6e6c", "1670252751272-8ce520dc1a95"] },
    { name: "Custom Team Jersey (Sublimated)", ur: "کسٹم ٹیم جرسی", price: 1800, cat: 2, imgs: ["1489987707025-afc232f7ea0f", "1521572163474-6864f9cf17ab"], featured: true, variants: sizes.map((s) => ({ options: { Size: s }, stock: 20 })) },
    { name: "Team Shorts", ur: "ٹیم شارٹس", price: 1100, cat: 2, imgs: ["1521572163474-6864f9cf17ab", "1489987707025-afc232f7ea0f"], variants: sizes.map((s) => ({ options: { Size: s }, stock: 20 })) },
    { name: "Sports Socks (3 Pairs)", ur: "اسپورٹس موزے (3 جوڑے)", price: 900, cat: 2, imgs: ["1791598638669-d8f5ef5de755", "1631024724206-6ccc65ab31bd"] },
    { name: "Grip Tape (Pack of 3)", ur: "گرپ ٹیپ (3)", price: 750, cat: 2, imgs: ["1776923563156-78ed1e0121a1", "1722003184213-b5dfa47e2476"] },
  ],
};

/** Kitchen-knife store (blades-04): no swords or hunting knives. The "damascus" slug is the one the template links to. */
const KITCHEN_KNIFE_CATALOGUE: EcommerceSeed = {
  categories: [["Damascus Kitchen Knives|دمشقی کچن چاقو", "damascus"], ["Knife Sets|چاقو سیٹ", "sets"], ["Boards & Care|بورڈ اور دیکھ بھال", "care"]],
  pool: T.chefKnives,
  products: [
    { name: "Damascus Chef Knife 8\" – Rosewood Handle", ur: "دمشقی شیف چاقو 8 انچ", price: 12500, compare: 14500, cat: 0, imgs: ["1717126763826-77696b14d5ca", "1778070798261-0c887a3468e3"], featured: true, tags: ["bestseller"], attributes: { material: "Damascus steel 256 layers", origin: "Wazirabad" } },
    { name: "Damascus Santoku 7\"", ur: "دمشقی سانتوکو 7 انچ", price: 11800, cat: 0, imgs: ["1779506569509-5e0b80068e0e", "1778049692415-736a34626d9a"], featured: true, attributes: { material: "Damascus steel", origin: "Wazirabad" } },
    { name: "Damascus Cleaver", ur: "دمشقی کلیور", price: 13800, cat: 0, imgs: ["1778050511612-3aed10df030d", "1704895291242-1e6f3e761c6b"] },
    { name: "Damascus Slicing Knife 10\"", ur: "دمشقی سلائسنگ چاقو 10 انچ", price: 10900, cat: 0, imgs: ["1778050438966-027fb9e43941", "1778050035291-b5c7cd519a13"], tags: ["new"] },
    { name: "Damascus Kitchen Set (3 pcs)", ur: "دمشقی کچن سیٹ (3)", price: 24000, compare: 27000, cat: 1, imgs: ["1778233770164-2c318e80aac8", "1778049869184-bb8f17ac62c3"], featured: true },
    { name: "Chef Knife Set with Cleaver (5 pcs)", ur: "شیف چاقو سیٹ مع کلیور (5)", price: 29500, cat: 1, imgs: ["1602063238855-524c4d8b9b18", "1661045063563-2cb5cf28e7d8"], featured: true },
    { name: "Carving Set with Knife Roll", ur: "کارونگ سیٹ مع نائف رول", price: 32000, cat: 1, imgs: ["1593618998160-e34014e67546", "1690368675879-73bf1fb404d0"] },
    { name: "Walnut Chopping Board", ur: "اخروٹ کی لکڑی کا چاپنگ بورڈ", price: 3900, cat: 2, imgs: ["1624811533744-f85d5325d49c", "1690983322345-a848a22bf2f3"] },
    { name: "Olive Wood Serving Paddle", ur: "زیتون کی لکڑی کا سرونگ بورڈ", price: 2900, cat: 2, imgs: ["1587302108992-20648821725d", "1624811533744-f85d5325d49c"] },
  ],
};

/** Outdoor / hunting knife store (blades-03): outdoor knives lead, no swords. */
const OUTDOOR_KNIFE_CATALOGUE: EcommerceSeed = {
  categories: [["Hunting & Outdoor|شکاری اور آؤٹ ڈور", "outdoor"], ["Folding Knives|فولڈنگ چاقو", "folding"], ["Damascus Blades|دمشقی بلیڈ", "damascus"]],
  pool: T.hunting,
  products: [
    { name: "Hunting Knife – Rosewood Handle", ur: "شکاری چاقو – روز ووڈ دستہ", price: 7900, compare: 8900, cat: 0, imgs: ["1582843117210-42646734ab9e", "1606976467874-31e4342935f4"], featured: true, tags: ["bestseller"], attributes: { material: "D2 steel", length: "25 cm", weight: "260 g", origin: "Sialkot" } },
    { name: "Bushcraft Knife – Micarta", ur: "بش کرافٹ چاقو – مائیکارٹا", price: 8800, cat: 0, imgs: ["1588202807093-b41294df13af", "1613504113118-f2a45ece270e"], featured: true, attributes: { material: "1095 carbon steel", length: "23 cm", weight: "240 g", origin: "Sialkot" } },
    { name: "Bowie Knife 12\"", ur: "بووی چاقو 12 انچ", price: 9200, cat: 0, imgs: ["1606976467874-31e4342935f4", "1762514772931-42fe31cecd9d"], featured: true, attributes: { material: "440C stainless steel", length: "30 cm", weight: "380 g", origin: "Sialkot" } },
    { name: "Survival Knife – Green G10", ur: "سروائیول چاقو – سبز G10", price: 6900, cat: 0, imgs: ["1592868433588-f0aabd1174ed", "1588202807093-b41294df13af"], tags: ["new"], attributes: { material: "D2 steel", length: "24 cm", weight: "220 g", origin: "Sialkot" } },
    { name: "Damascus Folding Pocket Knife", ur: "دمشقی جیبی چاقو", price: 6800, cat: 1, imgs: ["1732942553411-ce0d40238aae", "1624482117299-7e03a4bcba7b"], featured: true, attributes: { material: "Damascus steel", length: "20 cm", weight: "140 g", origin: "Wazirabad" } },
    { name: "Tactical Folding Knife – Sand", ur: "ٹیکٹیکل فولڈنگ چاقو", price: 5400, cat: 1, imgs: ["1624482117299-7e03a4bcba7b", "1732942553411-ce0d40238aae"], attributes: { material: "440C stainless steel", length: "21 cm", weight: "160 g", origin: "Sialkot" } },
    { name: "Wood-Handle Folder", ur: "لکڑی کے دستے والا فولڈر", price: 3900, cat: 1, imgs: ["1588597575483-f4e43e191c94", "1624482117299-7e03a4bcba7b"], attributes: { material: "440C stainless steel", length: "17 cm", weight: "110 g", origin: "Sialkot" } },
    { name: "Damascus Skinner Knife", ur: "دمشقی اسکنر چاقو", price: 9800, cat: 2, imgs: ["1762514806172-ab9f8c0a0b79", "1613504113118-f2a45ece270e"], attributes: { material: "Damascus steel", length: "22 cm", weight: "230 g", origin: "Wazirabad" } },
    { name: "Damascus Hunter – Blue Handle", ur: "دمشقی ہنٹر – نیلا دستہ", price: 11500, cat: 2, imgs: ["1613504113118-f2a45ece270e", "1762514806172-ab9f8c0a0b79"], attributes: { material: "Damascus steel", length: "26 cm", weight: "270 g", origin: "Wazirabad" } },
  ],
};

/** Home-gym equipment store (sports-02). */
const FITNESS_CATALOGUE: EcommerceSeed = {
  categories: [["Strength|اسٹرینتھ", "strength"], ["Cardio & Conditioning|کارڈیو اور کنڈیشننگ", "cardio"], ["Mats & Accessories|میٹس اور لوازمات", "accessories"]],
  pool: T.gym,
  products: [
    { name: "Adjustable Dumbbell Set 20kg", ur: "ایڈجسٹ ایبل ڈمبل سیٹ 20 کلو", price: 12500, compare: 14000, cat: 0, imgs: ["1576678927484-cc907957088c", "1583454110551-21f2fa2afe61"], featured: true, tags: ["bestseller"] },
    { name: "Rubber Hex Dumbbells (Pair)", ur: "ربر ہیکس ڈمبلز (جوڑی)", price: 9800, cat: 0, imgs: ["1534438327276-14e5300c3a48", "1576678927484-cc907957088c"], variants: ["5 kg", "7.5 kg", "10 kg"].map((w, i) => ({ options: { Weight: w }, price: 9800 + i * 4000, stock: 6 })) },
    { name: "Olympic Barbell 20kg", ur: "اولمپک باربل 20 کلو", price: 16500, cat: 0, imgs: ["1517963879433-6ad2b056d712", "1517836357463-d25dfeac3438"], featured: true },
    { name: "Bumper Plates Set 50kg", ur: "بمپر پلیٹس سیٹ 50 کلو", price: 38000, cat: 0, imgs: ["1549060279-7e168fcee0c2", "1517963879433-6ad2b056d712"] },
    { name: "Magnetic Spin Bike", ur: "میگنیٹک اسپن بائیک", price: 74999, compare: 82000, cat: 1, imgs: ["1598289431512-b97b0917affc", "1540497077202-7c8a3999166f"], featured: true },
    { name: "Battle Rope 12m", ur: "بیٹل روپ 12 میٹر", price: 7800, cat: 1, imgs: ["1599058917212-d750089bc07e", "1571019614242-c5c5dee9f50b"] },
    { name: "Suspension Trainer Kit", ur: "سسپنشن ٹرینر کٹ", price: 6500, cat: 1, imgs: ["1616279969856-759f316a5ac1", "1571019614242-c5c5dee9f50b"], tags: ["new"] },
    { name: "Yoga Mat 6mm", ur: "یوگا میٹ 6 ملی میٹر", price: 2200, cat: 2, imgs: ["1601925260368-ae2f83cf8b7f", "1592432678016-e910b452f9a2"] },
    { name: "Pro Exercise Mat 10mm", ur: "پرو ایکسرسائز میٹ 10 ملی میٹر", price: 3600, cat: 2, imgs: ["1592432678016-e910b452f9a2", "1601925260368-ae2f83cf8b7f"] },
  ],
};

/** Kids' sports & school gear (sports-03). */
const KIDS_SPORTS_CATALOGUE: EcommerceSeed = {
  categories: [["Cricket|کرکٹ", "cricket"], ["Football & Games|فٹبال اور کھیل", "games"], ["School Sports|اسکول اسپورٹس", "school"]],
  pool: [...T.kids, "1551958219-acbc608c6377", "1575361204480-aadea25e6e68", "1708312604109-16c0be9326cd"],
  products: [
    { name: "Junior Cricket Bat", ur: "جونیئر کرکٹ بیٹ", price: 3900, compare: 4500, cat: 0, imgs: ["1624825602528-2ac658281cd7", "1758791184255-411236a49346"], featured: true, tags: ["bestseller"], variants: ["Size 3", "Size 4", "Size 5"].map((s) => ({ options: { Size: s }, stock: 8 })) },
    { name: "Tape Balls (Pack of 6)", ur: "ٹیپ بال (6)", price: 900, cat: 0, imgs: ["1531415074968-036ba1b575da", "1630739297562-edb7ba5379af"] },
    { name: "Kids Football (Size 3)", ur: "بچوں کا فٹبال (سائز 3)", price: 1500, cat: 1, imgs: ["1575361204480-aadea25e6e68", "1552667466-07770ae110d0"], featured: true },
    { name: "Mini Football Set (3 Balls)", ur: "منی فٹبال سیٹ (3 گیندیں)", price: 3900, cat: 1, imgs: ["1551958219-acbc608c6377", "1575361204480-aadea25e6e68"] },
    { name: "Junior Basketball (Size 5)", ur: "جونیئر باسکٹ بال (سائز 5)", price: 2400, cat: 1, imgs: ["1566308356054-9a2d0164508f", "1777613017000-b517b56efc3e"], tags: ["new"] },
    { name: "Junior Badminton Set", ur: "جونیئر بیڈمنٹن سیٹ", price: 3200, cat: 2, imgs: ["1708312604109-16c0be9326cd", "1559309106-ed14040fd35d"], featured: true },
    { name: "Kids Tennis Racket", ur: "بچوں کا ٹینس ریکٹ", price: 4500, cat: 2, imgs: ["1622163642998-1ea32b0bbc67", "1632755898125-36cd72575dde"] },
    { name: "Swimming Goggles & Cap Set", ur: "سوئمنگ گوگلز اور کیپ سیٹ", price: 1800, cat: 2, imgs: ["1555836685-31706a63b6f4", "1574744918163-6cef6f4a31b0"] },
    { name: "School PE Kit (Shirt + Shorts)", ur: "اسکول پی ای کٹ (شرٹ اور شارٹس)", price: 2200, cat: 2, imgs: ["1489987707025-afc232f7ea0f", "1521572163474-6864f9cf17ab"], variants: ["6-7Y", "8-9Y", "10-11Y", "12-13Y"].map((s) => ({ options: { Age: s }, stock: 10 })) },
  ],
};

/** Gaming & gadgets store (electronics-02). */
const GAMING_CATALOGUE: EcommerceSeed = {
  categories: [["Consoles & Controllers|کنسولز اور کنٹرولرز", "consoles"], ["Gaming PCs & Monitors|گیمنگ پی سی اور مانیٹر", "pcs"], ["Gaming Accessories|گیمنگ لوازمات", "accessories"]],
  pool: T.gaming,
  products: [
    { name: "PlayStation 5 Slim (Disc)", ur: "پلے اسٹیشن 5 سلم", price: 164999, compare: 174999, cat: 0, imgs: ["1606144042614-b2417e99c4e3", "1600861194942-f883de0dfe96"], featured: true, tags: ["bestseller"], attributes: { brand: "Sony", warranty: "1 year", specs: { storage: "1 TB SSD" } } },
    { name: "Wireless Controller – Neon Purple", ur: "وائرلیس کنٹرولر – نیون پرپل", price: 17999, cat: 0, imgs: ["1612287230202-1ff1d85d1bdf", "1600861194942-f883de0dfe96"], attributes: { warranty: "6 months", specs: { battery: "12 hours" } } },
    { name: "Xbox Wireless Controller", ur: "ایکس باکس وائرلیس کنٹرولر", price: 16499, cat: 0, imgs: ["1600861194942-f883de0dfe96", "1612287230202-1ff1d85d1bdf"], attributes: { brand: "Microsoft", warranty: "6 months", specs: { battery: "40 hours" } } },
    { name: "RTX 4060 Gaming PC – Core i5", ur: "آر ٹی ایکس 4060 گیمنگ پی سی", price: 289999, cat: 1, imgs: ["1587202372775-e229f172b9d7", "1593640408182-31c70c8268f5"], featured: true, attributes: { warranty: "1 year", specs: { cpu: "Core i5-13400F", gpu: "RTX 4060 8 GB", ram: "16 GB DDR5", ssd: "1 TB NVMe" } } },
    { name: "27\" 165Hz Gaming Monitor", ur: "27 انچ 165 ہرٹز گیمنگ مانیٹر", price: 64999, compare: 71999, cat: 1, imgs: ["1625842268584-8f3296236761", "1598550476439-6847785fcea6"], featured: true, attributes: { warranty: "3 years", specs: { display: "27\" IPS, 165 Hz" } } },
    { name: "Streamer Desk Bundle", ur: "اسٹریمر ڈیسک بنڈل", price: 119999, cat: 1, imgs: ["1598550476439-6847785fcea6", "1616588589676-62b3bd4ff6d2"], tags: ["new"] },
    { name: "Mechanical Keyboard – Hot-Swap", ur: "مکینیکل کی بورڈ – ہاٹ سویپ", price: 14999, cat: 2, imgs: ["1618384887929-16ec33fab9ef", "1593640408182-31c70c8268f5"], attributes: { warranty: "1 year" } },
    { name: "RGB Room & Desk Light Kit", ur: "آر جی بی لائٹ کٹ", price: 8999, cat: 2, imgs: ["1616588589676-62b3bd4ff6d2", "1593305841991-05c297ba4575"] },
    { name: "Over-Ear Gaming Headphones", ur: "اوور ایئر گیمنگ ہیڈ فونز", price: 12499, cat: 2, imgs: ["1585771724684-38269d6639fd", "1505740420928-5e560c06d30e"], featured: true, attributes: { warranty: "1 year" } },
  ],
};

/** Home appliances & solar (electronics-03). */
const APPLIANCE_CATALOGUE: EcommerceSeed = {
  categories: [["Refrigerators|فریج", "refrigerators"], ["Washing & Kitchen|واشنگ اور کچن", "home-appliances"], ["Solar & Backup|سولر اور بیک اپ", "solar"]],
  pool: T.appliances,
  products: [
    { name: "Double Door Inverter Refrigerator 14 cu ft", ur: "ڈبل ڈور انورٹر فریج 14 کیوبک فٹ", price: 189999, compare: 204999, cat: 0, imgs: ["1588854337115-1c67d9247e4d", "1584568694244-14fbdf83bd30"], featured: true, tags: ["bestseller"], attributes: { brand: "Dawlance", warranty: "10 years compressor" } },
    { name: "Retro Single Door Refrigerator – Mint", ur: "ریٹرو سنگل ڈور فریج – منٹ", price: 124999, cat: 0, imgs: ["1571175443880-49e1d25b2bc5", "1588854337115-1c67d9247e4d"], attributes: { warranty: "5 years compressor" } },
    { name: "Glass Door Beverage Chiller", ur: "گلاس ڈور بیوریج چلر", price: 159999, cat: 0, imgs: ["1584568694244-14fbdf83bd30", "1571175443880-49e1d25b2bc5"] },
    { name: "Front Load Washing Machine 8 kg", ur: "فرنٹ لوڈ واشنگ مشین 8 کلو", price: 149999, compare: 159999, cat: 1, imgs: ["1626806787461-102c1bfaaea1", "1597418048367-7dd01e4404ee"], featured: true, attributes: { brand: "Haier", warranty: "2 years" } },
    { name: "Microwave Oven 25 L", ur: "مائیکرو ویو اوون 25 لیٹر", price: 32999, cat: 1, imgs: ["1574269909862-7e1d70bb8078", "1597418048367-7dd01e4404ee"], attributes: { warranty: "1 year" } },
    { name: "Coffee Maker with Grinder", ur: "گرائنڈر والی کافی مشین", price: 45999, cat: 1, imgs: ["1570222094114-d054a817e56b", "1574269909862-7e1d70bb8078"], tags: ["new"] },
    { name: "550 W Mono Solar Panel", ur: "550 واٹ مونو سولر پینل", price: 31999, cat: 2, imgs: ["1509391366360-2e959784a276", "1508514177221-188b1cf16e9d"], featured: true, attributes: { warranty: "12 years" } },
    { name: "5 kW Solar System – Installed", ur: "5 کلو واٹ سولر سسٹم – انسٹالیشن سمیت", price: 849999, cat: 2, imgs: ["1624397640148-949b1732bb0a", "1509391366360-2e959784a276"], featured: true, installed: true },
    { name: "Hybrid Solar Inverter 6 kW", ur: "ہائبرڈ سولر انورٹر 6 کلو واٹ", price: 189999, cat: 2, imgs: ["1508514177221-188b1cf16e9d", "1624397640148-949b1732bb0a"] },
  ],
};

/** Streetwear brand (clothing-02): hoodies, tees and cargos. The slugs are the ones the template's tiles link to. */
const STREETWEAR_CATALOGUE: EcommerceSeed = {
  categories: [["Menswear|مردانہ", "mens"], ["Womenswear|خواتین", "womens-lawn"], ["Kids|بچے", "kids"]],
  pool: T.streetwear,
  products: [
    { name: "Heavyweight Hoodie – Sand", ur: "ہیوی ویٹ ہوڈی – ریتلا", price: 4900, compare: 5600, cat: 0, imgs: ["1564557287817-3785e38ec1f5", "1685328403732-64be6bb9d112"], featured: true, tags: ["bestseller"], variants: sizes.map((sz) => ({ options: { Size: sz }, stock: 10 })) },
    { name: "Graphic Hoodie – Mustard", ur: "گرافک ہوڈی – سرسوں", price: 5200, cat: 0, imgs: ["1609873814058-a8928924184a", "1578768079052-aa76e52ff62e"], featured: true, tags: ["new"], variants: sizes.map((sz) => ({ options: { Size: sz }, stock: 8 })) },
    { name: "Oversized Tee – Black", ur: "اوور سائزڈ ٹی شرٹ – سیاہ", price: 1950, cat: 0, imgs: ["1789938581278-4a28ff217f9c", "1789938581123-ed5a5cfddbcf"], featured: true, variants: sizes.map((sz) => ({ options: { Size: sz }, stock: 15 })) },
    { name: "Utility Cargo Trousers – Olive", ur: "یوٹیلیٹی کارگو ٹراؤزر – زیتونی", price: 4200, cat: 0, imgs: ["1652845008007-2a785735199c", "1652845007791-a69086c45e9f"], featured: true, tags: ["bestseller"], variants: sizes.map((sz) => ({ options: { Size: sz }, stock: 10 })) },
    { name: "Denim Trucker Jacket", ur: "ڈینم ٹرکر جیکٹ", price: 6900, compare: 7800, cat: 0, imgs: ["1773236286850-aaaf733e26c6", "1773235893614-eed521a99db5"], variants: sizes.map((sz) => ({ options: { Size: sz }, stock: 6 })) },
    { name: "Printed Cargo Pants – Yellow", ur: "پرنٹڈ کارگو پینٹ – پیلا", price: 4500, cat: 0, imgs: ["1758267928031-a87e5a5c6c5b", "1790644896494-7f28d6c65f29"], variants: sizes.map((sz) => ({ options: { Size: sz }, stock: 6 })) },
    { name: "Pullover Hoodie – White", ur: "پل اوور ہوڈی – سفید", price: 4600, cat: 0, imgs: ["1688111421205-a0a85415b224"], variants: sizes.map((sz) => ({ options: { Size: sz }, stock: 8 })) },
    { name: "Back-Print Hoodie – Black", ur: "بیک پرنٹ ہوڈی – سیاہ", price: 5400, cat: 0, imgs: ["1614214191247-5b2d3a734f1b"], tags: ["new"], variants: sizes.map((sz) => ({ options: { Size: sz }, stock: 8 })) },
    { name: "Women's Oversized Tee – White", ur: "خواتین کی اوور سائزڈ ٹی شرٹ – سفید", price: 1950, cat: 1, imgs: ["1780566759823-6ab515d86760", "1508216310976-c518daae0cdc"], featured: true, variants: sizes.map((sz) => ({ options: { Size: sz }, stock: 12 })) },
    { name: "Women's Hoodie – Black", ur: "خواتین کی ہوڈی – سیاہ", price: 4700, cat: 1, imgs: ["1633292750937-120a94f5c2bb", "1508216310976-c518daae0cdc"], featured: true, tags: ["new"], variants: sizes.map((sz) => ({ options: { Size: sz }, stock: 8 })) },
    { name: "Women's Cargo Joggers – Black", ur: "خواتین کے کارگو جوگرز – سیاہ", price: 3900, cat: 1, imgs: ["1552902865-b72c031ac5ea", "1783012687000-26e994270984"], variants: sizes.map((sz) => ({ options: { Size: sz }, stock: 8 })) },
    { name: "Kids Hoodie – Grey", ur: "بچوں کی ہوڈی – سرمئی", price: 1750, cat: 2, imgs: ["1625595234473-c00c86c73353", "1654363761792-5a9e1a562104"], variants: ["4-5Y", "6-7Y", "8-9Y"].map((a) => ({ options: { Age: a }, stock: 8 })) },
  ],
};

/** Women's heels and bridal footwear (shoes-04). The slugs are the ones the template's tiles link to (women, ?q=sandals). */
const WOMENS_SHOE_CATALOGUE: EcommerceSeed = {
  categories: [["Heels & Pumps|ہیلز اور پمپس", "women"], ["Sandals|سینڈل", "sandals"], ["Khussa & Flats|کھسہ اور فلیٹس", "khussa"]],
  pool: T.heels,
  products: [
    { name: "Classic Pumps – Nude", ur: "کلاسک پمپس – نیوڈ", price: 3900, cat: 0, imgs: ["1535043934128-cf0b28d52f95", "1591884807537-0bce39888fe0"], featured: true, tags: ["bestseller"], variants: [36, 37, 38, 39, 40, 41].map((n) => ({ options: { Size: String(n) }, stock: 6 })) },
    { name: "Glitter Bridal Pumps – Silver", ur: "گلیٹر برائیڈل پمپس – سلور", price: 6900, compare: 7900, cat: 0, imgs: ["1581101767113-1677fc2beaa8", "1524553879936-2ff074ae5816"], featured: true, tags: ["new"], variants: [36, 37, 38, 39, 40].map((n) => ({ options: { Size: String(n) }, stock: 5 })) },
    { name: "Pointed Stilettos – Black", ur: "پوائنٹڈ اسٹیلیٹوز – سیاہ", price: 4800, cat: 0, imgs: ["1596703263926-eb0762ee17e4", "1551489186-ccb95a1ea6a3"], featured: true, variants: [36, 37, 38, 39, 40].map((n) => ({ options: { Size: String(n) }, stock: 6 })) },
    { name: "Patent Stilettos – Pink", ur: "پیٹنٹ اسٹیلیٹوز – گلابی", price: 5200, cat: 0, imgs: ["1573100925118-870b8efc799d", "1686668572519-1793f1f5f37f"], variants: [36, 37, 38, 39, 40].map((n) => ({ options: { Size: String(n) }, stock: 5 })) },
    { name: "Women's Ankle Boots – Tan", ur: "خواتین اینکل بوٹس – ٹین", price: 5950, cat: 0, imgs: ["1531310197839-ccf54634509e"], variants: [36, 37, 38, 39, 40, 41].map((n) => ({ options: { Size: String(n) }, stock: 6 })) },
    { name: "Platform Sandals – Maroon", ur: "پلیٹ فارم سینڈل – میرون", price: 3400, cat: 1, imgs: ["1562273138-f46be4ebdf33", "1590099033615-be195f8d575c"], variants: [36, 37, 38, 39, 40].map((n) => ({ options: { Size: String(n) }, stock: 6 })) },
    { name: "Bow Strap Heeled Sandals – Nude", ur: "بو اسٹریپ ہیل سینڈل – نیوڈ", price: 4600, cat: 1, imgs: ["1590099033615-be195f8d575c", "1562273138-f46be4ebdf33"], featured: true, variants: [36, 37, 38, 39, 40].map((n) => ({ options: { Size: String(n) }, stock: 6 })) },
    { name: "Embellished Flat Sandals – Gold", ur: "نگینوں والے فلیٹ سینڈل – سنہری", price: 3600, cat: 1, imgs: ["1777979926381-46ffc1395cf8", "1777979925976-723230e37453"], tags: ["new"], variants: [36, 37, 38, 39, 40].map((n) => ({ options: { Size: String(n) }, stock: 8 })) },
    { name: "Bridal Khussa – Red Velvet", ur: "برائیڈل کھسہ – سرخ مخمل", price: 4500, compare: 5200, cat: 2, imgs: ["1777980157996-6f689bb393ab", "1777980158663-eb1a4fdd230b"], featured: true, tags: ["bestseller"], variants: [36, 37, 38, 39, 40].map((n) => ({ options: { Size: String(n) }, stock: 6 })) },
    { name: "Embroidered Khussa – Multicolour", ur: "کڑھائی والا کھسہ – رنگ برنگا", price: 3200, cat: 2, imgs: ["1777980157986-6dcf6ab07790", "1777980158663-eb1a4fdd230b"], variants: [36, 37, 38, 39, 40].map((n) => ({ options: { Size: String(n) }, stock: 8 })) },
    { name: "Kolhapuri Flats – Tan", ur: "کولہاپوری فلیٹس – ٹین", price: 2600, cat: 2, imgs: ["1777979926350-bd684446744b", "1777979925976-723230e37453"], variants: [36, 37, 38, 39, 40].map((n) => ({ options: { Size: String(n) }, stock: 8 })) },
  ],
};

/** Handmade leather shoes, khussa and sports pairs (shoes-02): the products the template's tile subtitles name. */
const HANDMADE_SHOE_CATALOGUE: EcommerceSeed = {
  categories: [["Men|مرد", "men"], ["Women|خواتین", "women"], ["Sports|اسپورٹس", "sports"]],
  pool: [...T.khussa, "1614253429340-98120bd6d753", "1533867617858-e7b97e060509"],
  products: [
    { name: "Handmade Leather Chappal – Tan", ur: "ہاتھ سے بنی چمڑے کی چپل – ٹین", price: 3800, compare: 4400, cat: 0, imgs: ["1777979926350-bd684446744b", "1777979925976-723230e37453"], featured: true, tags: ["bestseller"], variants: shoeVariants(3800) },
    { name: "Leather Formal Oxford – Brown", ur: "لیدر فارمل آکسفورڈ – براؤن", price: 6900, compare: 7900, cat: 0, imgs: ["1614253429340-98120bd6d753", "1449505278894-297fdb3edbc1"], featured: true, variants: shoeVariants(6900) },
    { name: "Double Monk Strap – Brown", ur: "ڈبل مونک اسٹریپ – براؤن", price: 8500, cat: 0, imgs: ["1533867617858-e7b97e060509", "1614252235316-8c857d38b5f4"], variants: shoeVariants(8500) },
    { name: "Leather Chukka Boots – Tan", ur: "لیدر چکا بوٹس – ٹین", price: 7800, cat: 0, imgs: ["1520639888713-7851133b1ed0", "1605812860427-4024433a70fd"], variants: shoeVariants(7800) },
    { name: "Embroidered Khussa – Maroon", ur: "کڑھائی والا کھسہ – میرون", price: 3200, cat: 1, imgs: ["1777980157996-6f689bb393ab", "1777980158663-eb1a4fdd230b"], featured: true, tags: ["new"], variants: [36, 37, 38, 39, 40].map((n) => ({ options: { Size: String(n) }, stock: 8 })) },
    { name: "Multicolour Khussa", ur: "رنگ برنگا کھسہ", price: 2900, cat: 1, imgs: ["1777980157986-6dcf6ab07790", "1777980158663-eb1a4fdd230b"], featured: true, variants: [36, 37, 38, 39, 40].map((n) => ({ options: { Size: String(n) }, stock: 8 })) },
    { name: "Embellished Flats – Gold", ur: "نگینوں والے فلیٹس – سنہری", price: 3400, cat: 1, imgs: ["1777979926381-46ffc1395cf8", "1777979925976-723230e37453"], variants: [36, 37, 38, 39, 40].map((n) => ({ options: { Size: String(n) }, stock: 6 })) },
    { name: "Running Shoes – Air Mesh", ur: "رننگ شوز – ایئر میش", price: 7200, compare: 8500, cat: 2, imgs: ["1542291026-7eec264c27ff", "1560072810-1cffb09faf0f"], featured: true, variants: shoeVariants(7200) },
    { name: "Football Boots", ur: "فٹبال بوٹس", price: 5900, cat: 2, imgs: ["1511886929837-354d827aae26", "1579952363873-27f3bade9f55"], variants: shoeVariants(5900) },
    { name: "Training Sneakers – Olive", ur: "ٹریننگ اسنیکرز – زیتونی", price: 6500, cat: 2, imgs: ["1582588678413-dbf45f4823e9", "1600185365926-3a2ce3cdb9eb"], variants: shoeVariants(6500) },
  ],
};

/**
 * Women's lawn, pret and bridal brands (clothing-01, clothing-03): no men's kurtas or T-shirts. The slugs are the
 * ones the templates' tiles link to (womens-lawn, kids); the men's category is a formal and bridal one instead.
 */
const WOMENS_CLOTHING_CATALOGUE: EcommerceSeed = {
  categories: [["Lawn & Kurtis|لان اور کرتیاں", "womens-lawn"], ["Formal & Bridal|فارمل اور برائیڈل", "formal"], ["Kids|بچے", "kids"]],
  pool: T.womenswear,
  products: [
    { name: "3-Piece Printed Lawn Suit – Gulbahar", ur: "3 پیس پرنٹڈ لان سوٹ", price: 4850, compare: 5500, cat: 0, imgs: ["1701252072712-e939599623f2", "1705920823272-0faaada76d0b"], tags: ["bestseller"], featured: true, variants: [{ options: { Type: "Unstitched" } }, { options: { Type: "Stitched M" } }, { options: { Type: "Stitched L" } }] },
    { name: "Printed Pret Kurti – Pink", ur: "پرنٹڈ پریٹ کرتی – گلابی", price: 2750, cat: 0, imgs: ["1597983073493-88cd35cf93b0", "1708534419572-6e6614a53ca1"], featured: true, variants: sizes.map((s) => ({ options: { Size: s }, stock: 8 })) },
    { name: "Cotton Trouser – Blush Pink", ur: "کاٹن ٹراؤزر – گلابی", price: 1650, cat: 0, imgs: ["1594633312681-425c7b97ccd1", "1597983073493-88cd35cf93b0"], variants: sizes.map((s) => ({ options: { Size: s }, stock: 10 })) },
    { name: "Knitted Winter Poncho – Ivory", ur: "بُنا ہوا سرمائی پونچو – آئیوری", price: 3900, compare: 4600, cat: 0, imgs: ["1434389677669-e08b4cac3105", "1614098097306-c67b8020c04e"], tags: ["new"] },
    { name: "Embroidered Chiffon Dupatta Suit", ur: "کڑھائی شفون سوٹ", price: 7900, cat: 1, imgs: ["1705920824583-0e783235394d", "1702974779825-7103511e5471"], featured: true },
    { name: "Bridal Lehenga – Red & Gold", ur: "برائیڈل لہنگا – سرخ اور سنہری", price: 185000, compare: 210000, cat: 1, imgs: ["1721324807083-e9ddaa99310e", "1634990107480-1422c742f9b5"], featured: true, tags: ["bestseller"] },
    { name: "Bridal Dress – Crimson", ur: "برائیڈل ڈریس – گہرا سرخ", price: 165000, cat: 1, imgs: ["1631549423660-c10874dc335f", "1760613129846-357d4b4ac931"], tags: ["new"] },
    { name: "Girls Frock – Pink Floral", ur: "بچیوں کا فراک", price: 2400, cat: 2, imgs: ["1724805582310-62b856cfc510", "1762005120040-727e8c3e87c8"], variants: ["2-3Y", "4-5Y", "6-7Y"].map((s) => ({ options: { Age: s }, stock: 8 })) },
    { name: "Boys Kurta Shalwar – Blue", ur: "لڑکوں کا کرتا شلوار", price: 2100, cat: 2, imgs: ["1651779470878-2a857735e97a", "1739047595225-253ca081c99a"], variants: ["2-3Y", "4-5Y", "6-7Y", "8-9Y"].map((s) => ({ options: { Age: s }, stock: 8 })) },
  ],
};

/** One-line card text per store type (not "genuine quality" boilerplate for everything). */
const SHORT_COPY: Partial<Record<CategoryKey, [string, string]>> = {
  kitchen: ["Checked and bubble-wrapped before dispatch, with cash on delivery.", "روانگی سے پہلے چیک اور ببل ریپ، کیش آن ڈیلیوری کے ساتھ۔"],
  clothing: ["Easy size exchange within 7 days, with cash on delivery.", "7 دن میں سائز کی آسان تبدیلی، کیش آن ڈیلیوری کے ساتھ۔"],
  shoes: ["Easy size exchange within 7 days, with cash on delivery.", "7 دن میں سائز کی آسان تبدیلی، کیش آن ڈیلیوری کے ساتھ۔"],
  gifts: ["Gift-wrapped with a handwritten card, delivered on the date you choose.", "ہاتھ سے لکھے کارڈ کے ساتھ گفٹ پیک، آپ کی چنی ہوئی تاریخ پر ڈیلیوری۔"],
  blades: ["Hand-finished in Pakistan and packed in a protective box.", "پاکستان میں ہاتھ سے تیار، حفاظتی ڈبے میں پیک۔"],
  sports: ["Tested gear with cash on delivery across Pakistan.", "جانچا ہوا سامان، پورے پاکستان میں کیش آن ڈیلیوری۔"],
  electronics: ["Sealed box with warranty card and invoice.", "سیل بند ڈبہ، وارنٹی کارڈ اور انوائس کے ساتھ۔"],
  medical: ["Sealed pack with warranty, delivered by the pharmacy.", "سیل بند پیک وارنٹی کے ساتھ، فارمیسی کی طرف سے ڈیلیوری۔"],
};

/**
 * Card line (also the PDP meta description) of each sports product, by English name: what is particular to it. The store
 * line "Tested gear with cash on delivery across Pakistan." was the same on every sports product (sports-03, sports-05).
 */
const SPORTS_SHORT: Record<string, [string, string]> = {
  "English Willow Cricket Bat – Grade 2": ["Grade 2 English willow from Sialkot, knocked-in and ready to play, with a full cane handle.", "سیالکوٹ کی گریڈ 2 انگلش ولو، نوکنگ شدہ اور کھیلنے کے لیے تیار، مکمل کین ہینڈل کے ساتھ۔"],
  "Kashmir Willow Bat": ["Kashmir willow for club and street cricket, with a lighter pick-up for growing players.", "کلب اور گلی کرکٹ کے لیے کشمیر ولو، بڑھتے کھلاڑیوں کے لیے ہلکا وزن۔"],
  "Hard Ball (Pack of 6)": ["Six hand-stitched leather balls for nets and club matches.", "نیٹس اور کلب میچز کے لیے ہاتھ سے سلی چمڑے کی چھ گیندیں۔"],
  "Batting Pads & Gloves Set": ["Lightweight batting pads with matching gloves, for nets and matches.", "نیٹس اور میچز کے لیے ہلکے بیٹنگ پیڈ اور ان سے میچ کرتے دستانے۔"],
  "Match Football – Thermo Bonded": ["Size 5 thermo-bonded match ball made in Sialkot: a true flight and little water uptake.", "سیالکوٹ میں بنا سائز 5 تھرمو بانڈڈ میچ بال: سیدھی اڑان اور بہت کم پانی جذب کرتا ہے۔"],
  "Training Football (Size 4)": ["Size 4 machine-stitched training ball for juniors and five-a-side.", "جونیئرز اور فائیو اے سائیڈ کے لیے سائز 4 کا مشین سے سلا ٹریننگ بال۔"],
  "Training Footballs (Pack of 3)": ["Three size 5 training balls for team practice, with a mesh carry bag.", "ٹیم پریکٹس کے لیے سائز 5 کی تین ٹریننگ گیندیں، جالی والے بیگ کے ساتھ۔"],
  "Club Football Size 5": ["Size 5 hand-stitched club ball for grass and turf pitches.", "گھاس اور ٹرف کے میدانوں کے لیے سائز 5 کا ہاتھ سے سلا کلب بال۔"],
  "Adjustable Dumbbell Set 20kg": ["Two adjustable dumbbells with spin-lock collars and plates up to 20 kg in total.", "اسپن لاک کالرز والے دو ایڈجسٹ ایبل ڈمبل، کل 20 کلو تک کی پلیٹس کے ساتھ۔"],
  "Rubber Hex Dumbbells (Pair)": ["Rubber hex dumbbells in pairs of 5, 7.5 or 10 kg that neither roll nor mark the floor.", "5، 7.5 یا 10 کلو کی جوڑی میں ربر ہیکس ڈمبلز، جو نہ لڑھکتے ہیں نہ فرش پر نشان چھوڑتے ہیں۔"],
  "Olympic Barbell 20kg": ["20 kg Olympic bar, 2.2 m long, with a knurled grip and 50 mm sleeves.", "20 کلو کا اولمپک بار، 2.2 میٹر لمبا، کھردری گرفت اور 50 ملی میٹر سلیوز کے ساتھ۔"],
  "Bumper Plates Set 50kg": ["50 kg of solid rubber bumper plates, safe to drop on a home-gym floor.", "50 کلو ٹھوس ربر بمپر پلیٹس، جنہیں گھر کے جم کے فرش پر گرانا محفوظ ہے۔"],
  "Magnetic Spin Bike": ["Quiet magnetic resistance, an 18 kg flywheel and a screen for time, speed and calories.", "خاموش میگنیٹک ریزسٹنس، 18 کلو کا فلائی وہیل اور وقت، رفتار اور کیلوریز کی اسکرین۔"],
  "Battle Rope 12m": ["A 12 m, 38 mm battle rope with a protective sleeve, for conditioning circuits.", "حفاظتی کور والا 12 میٹر، 38 ملی میٹر بیٹل روپ، کنڈیشننگ سرکٹس کے لیے۔"],
  "Suspension Trainer Kit": ["Straps, handles and a door anchor for full-body workouts at home.", "گھر پر پورے جسم کی ورزش کے لیے اسٹریپس، ہینڈلز اور دروازے کا اینکر۔"],
  "Yoga Mat 6mm": ["A 6 mm non-slip mat with a carry strap, for yoga, stretching and floor work.", "کیری اسٹریپ والا 6 ملی میٹر نان سلپ میٹ، یوگا، اسٹریچنگ اور فرش کی ورزش کے لیے۔"],
  "Pro Exercise Mat 10mm": ["A 10 mm cushioned mat for floor work, core training and stretching.", "فرش کی ورزش، کور ٹریننگ اور اسٹریچنگ کے لیے 10 ملی میٹر کا نرم میٹ۔"],
  "4-Person Dome Tent – Waterproof": ["Sleeps four, with a waterproof flysheet and a porch for boots and bags.", "چار افراد کے لیے، واٹر پروف فلائی شیٹ اور جوتوں اور بیگز کے لیے برآمدہ۔"],
  "Sleeping Bag (-5°C)": ["Rated to -5°C for nights at Deosai and Fairy Meadows; packs into its own sack.", "منفی 5 ڈگری تک کے لیے، دیوسائی اور فیری میڈوز کی راتوں کے لیے؛ اپنے تھیلے میں پیک ہو جاتا ہے۔"],
  "Camping Chair – Foldable": ["Folds flat in seconds, with a cup holder and a carry bag.", "سیکنڈوں میں فولڈ، کپ ہولڈر اور کیری بیگ کے ساتھ۔"],
  "Portable Gas Stove": ["A single-burner stove in a carry case, for tea and cooking at camp.", "کیری کیس میں ایک برنر کا چولہا، کیمپ میں چائے اور کھانا پکانے کے لیے۔"],
  "Trekking Backpack 50L": ["50 litres with a padded hip belt, a rain cover and side pockets for long treks.", "50 لیٹر، گدی دار ہپ بیلٹ، رین کور اور سائیڈ جیبوں کے ساتھ، لمبے ٹریکس کے لیے۔"],
  "Hiking Boots – Waterproof": ["Waterproof boots with ankle support and a grippy sole, sizes 39–45.", "ٹخنوں کو سہارا دینے والے واٹر پروف بوٹس، مضبوط گرفت والا سول، سائز 39 تا 45۔"],
  "Trekking Poles (Pair)": ["Adjustable aluminium poles with cork grips and snow baskets, sold as a pair.", "کارک گرپ اور اسنو باسکٹ والی ایڈجسٹ ایبل ایلومینیم پولز، جوڑی میں۔"],
  "Windproof Jacket": ["A light windproof shell that packs into its own pocket, sizes S–XL.", "ہلکی ونڈ پروف جیکٹ جو اپنی ہی جیب میں پیک ہو جاتی ہے، سائز S تا XL۔"],
  "Headlamp 300 Lumens": ["300 lumens with a red-light mode, rechargeable over USB.", "300 لیومنز، سرخ روشنی کا موڈ، یو ایس بی سے چارج ہونے والا۔"],
  "Insulated Water Bottle 1L": ["A 1 litre steel bottle that keeps tea hot for 12 hours.", "1 لیٹر کی اسٹیل بوتل جو چائے کو 12 گھنٹے گرم رکھتی ہے۔"],
  "First Aid Kit – Outdoor": ["A compact kit with bandages, antiseptic, blister plasters and a foil blanket.", "پٹیاں، اینٹی سیپٹک، چھالوں کے پلاسٹر اور فوائل کمبل والی مختصر کٹ۔"],
  "Hurricane Lantern": ["A classic kerosene lantern with a glass chimney, for camp and power cuts.", "شیشے کی چمنی والی روایتی مٹی کے تیل کی لالٹین، کیمپ اور لوڈ شیڈنگ کے لیے۔"],
  "Carbon Badminton Racket": ["A full-carbon, head-light frame for fast defence, strung at 24 lbs.", "تیز دفاع کے لیے ہلکے سر والا مکمل کاربن فریم، 24 پاؤنڈ پر اسٹرنگ شدہ۔"],
  "Feather Shuttlecocks (Tube of 12)": ["Twelve goose-feather shuttles for club play, speed 77.", "کلب کھیل کے لیے ہنس کے پروں کی بارہ شٹلز، اسپیڈ 77۔"],
  "Badminton Racket Pair Set": ["Two aluminium rackets with a shuttle and a cover, for families and beginners.", "دو ایلومینیم ریکٹ، ایک شٹل اور کور کے ساتھ، فیملیز اور نئے کھلاڑیوں کے لیے۔"],
  "Court Shoes – Non-marking": ["Non-marking gum soles with side support for quick court moves, sizes 39–45.", "تیز حرکت کے لیے سائیڈ سپورٹ اور نشان نہ چھوڑنے والا گم سول، سائز 39 تا 45۔"],
  "Graphite Tennis Racket": ["A graphite frame with a 100 sq in head, strung and ready to play.", "100 مربع انچ ہیڈ والا گریفائٹ فریم، اسٹرنگ شدہ اور کھیلنے کے لیے تیار۔"],
  "Tennis Balls (Can of 3)": ["Pressurised all-court balls in a sealed can of three.", "ہر کورٹ کے لیے پریشرائزڈ گیندیں، تین کا سیل بند ڈبہ۔"],
  "Padel Racket – Pro": ["A carbon face over an EVA foam core, with a round head for control.", "ای وی اے فوم کور پر کاربن فیس، کنٹرول کے لیے گول ہیڈ کے ساتھ۔"],
  "Racket Bag – 6 Pack": ["Holds six rackets, with a shoe pocket and padded shoulder straps.", "چھ ریکٹ کی جگہ، جوتوں کی جیب اور گدی دار کندھے کے اسٹریپس کے ساتھ۔"],
  "Custom Team Jersey (Sublimated)": ["Sublimated in your club colours, with names and numbers; sizes S–XL.", "آپ کے کلب کے رنگوں میں سبلیمیشن پرنٹ، نام اور نمبر کے ساتھ؛ سائز S تا XL۔"],
  "Team Shorts": ["Breathable polyester shorts with an elastic waist, to match the team jerseys.", "لچکدار کمر والی ہوا دار پالئیسٹر شارٹس، ٹیم جرسیوں سے میچ کرتی ہوئی۔"],
  "Sports Socks (3 Pairs)": ["Three pairs of cushioned crew socks for court and field.", "کورٹ اور میدان کے لیے گدی دار کریو موزوں کے تین جوڑے۔"],
  "Grip Tape (Pack of 3)": ["Three tacky overgrips for badminton, tennis and padel handles.", "بیڈمنٹن، ٹینس اور پیڈل ہینڈلز کے لیے تین چپکنے والی اوور گرپس۔"],
  "Junior Cricket Bat": ["A light Kashmir willow bat in sizes 3 to 5, easy for young players to swing.", "سائز 3 تا 5 میں ہلکا کشمیر ولو بیٹ، چھوٹے کھلاڑیوں کے لیے چلانا آسان۔"],
  "Tape Balls (Pack of 6)": ["Six taped tennis balls for street and backyard cricket.", "گلی اور صحن کی کرکٹ کے لیے ٹیپ لگی چھ ٹینس گیندیں۔"],
  "Kids Football (Size 3)": ["A size 3 soft-touch ball for children up to 8.", "8 سال تک کے بچوں کے لیے سائز 3 کا نرم فٹبال۔"],
  "Mini Football Set (3 Balls)": ["Three mini balls for garden games and practice drills.", "باغ کے کھیلوں اور پریکٹس ڈرلز کے لیے تین چھوٹی گیندیں۔"],
  "Junior Basketball (Size 5)": ["A size 5 rubber basketball with a good grip, for juniors and school courts.", "اچھی گرفت والا سائز 5 ربر باسکٹ بال، جونیئرز اور اسکول کورٹس کے لیے۔"],
  "Junior Badminton Set": ["Two short-handled rackets and three shuttles, sized for children.", "بچوں کے سائز کے دو چھوٹے ہینڈل والے ریکٹ اور تین شٹلز۔"],
  "Kids Tennis Racket": ["A 23-inch junior racket, light enough for first lessons.", "23 انچ کا جونیئر ریکٹ، پہلے اسباق کے لیے کافی ہلکا۔"],
  "Swimming Goggles & Cap Set": ["Anti-fog goggles with a silicone cap, for beginners and swimming class.", "دھند سے بچانے والی گوگلز اور سلیکون کیپ، نئے تیراکوں اور سوئمنگ کلاس کے لیے۔"],
  "School PE Kit (Shirt + Shorts)": ["A breathable shirt and shorts for school PE, ages 6 to 13.", "اسکول پی ای کے لیے ہوا دار شرٹ اور شارٹس، عمر 6 سے 13 سال۔"],
};

/** A value from `seedAttributes`: a plain string (brand, model) or `{ en, ur }`, as an [en, ur] pair. */
const pairOf = (v: unknown): [string, string] | undefined => {
  if (typeof v === "string") return v ? [v, v] : undefined;
  if (v && typeof v === "object" && typeof (v as LocalizedString).en === "string") {
    const l = v as LocalizedString;
    return [l.en, l.ur || l.en];
  }
  return undefined;
};

/** Gift occasions (product tags) for a gift's card line. */
const OCCASIONS: Record<string, [string, string]> = { birthday: ["birthdays", "سالگرہ"], anniversary: ["anniversaries", "شادی کی سالگرہ"], wedding: ["weddings", "شادیوں"], eid: ["Eid", "عید"], corporate: ["corporate gifting", "کارپوریٹ تحائف"] };
const listEn = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const listUr = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join("، ")} اور ${xs.at(-1)}`);

/**
 * What is particular to a product, for the start of its card line (also the PDP meta description): brand, up to
 * three specs, material and length, warranty, where it is made, the size / age range of its variants, or its
 * occasions. A product with none of these keeps the store's line alone.
 */
function productLead(p: ProductSeed): [string, string] | undefined {
  const a = seedAttributes(p.attributes ?? {});
  const en: string[] = [];
  const ur: string[] = [];
  const push = (pair: [string, string] | undefined) => {
    if (pair) {
      en.push(pair[0]);
      ur.push(pair[1]);
    }
  };
  push(pairOf(a.brand));
  const specs = (a.specs && typeof a.specs === "object" ? a.specs : {}) as Record<string, unknown>;
  const SPEC_WORDS: [key: string, en: string, ur: string][] = [["display", "", ""], ["cpu", "", ""], ["gpu", "", ""], ["ram", " RAM", " ریم"], ["storage", " storage", " اسٹوریج"], ["ssd", " SSD", " ایس ایس ڈی"], ["battery", "", ""]];
  for (const [k, we, wu] of SPEC_WORDS.filter(([k]) => pairOf(specs[k])).slice(0, 3)) {
    const [ve, vu] = pairOf(specs[k])!;
    if (k === "battery") push(/mAh/i.test(ve) ? [`${ve} battery`, `${vu} بیٹری`] : [`${ve} battery life`, `بیٹری ٹائم ${vu}`]);
    else push([`${ve}${we}`, `${vu}${wu}`]);
  }
  push(pairOf(a.material));
  push(pairOf(a.length));
  const warranty = pairOf(a.warranty);
  if (warranty && en.length < 3) push([`${warranty[0]} warranty`, `${warranty[1]} وارنٹی`]);
  const origin = typeof p.attributes?.origin === "string" ? p.attributes.origin : "";
  if (origin) push([`made in ${origin}`, `${cityInfo(origin).ur} میں تیار`]);
  const opts = (k: string) => [...new Set((p.variants ?? []).map((v) => v.options[k]).filter(Boolean))];
  const size = opts("Size").map((s) => s.replace(/^size\s*/i, ""));
  if (size.length > 1) push([`sizes ${size[0]}–${size.at(-1)}`, `سائز ${size[0]} تا ${size.at(-1)}`]);
  const age = opts("Age");
  if (age.length > 1) {
    const from = age[0].match(/\d+/)?.[0];
    const to = age.at(-1)!.match(/(\d+)\D*$/)?.[1];
    if (from && to) push([`ages ${from}–${to}`, `عمر ${from} تا ${to} سال`]);
  }
  const weight = opts("Weight");
  if (weight.length > 1) push([`${weight[0]} to ${weight.at(-1)}`, `${techUr(weight[0]) ?? weight[0]} تا ${techUr(weight.at(-1)!) ?? weight.at(-1)}`]);
  if (opts("Type").some((t) => /unstitched/i.test(t))) push(["unstitched or stitched", "ان سلا یا سلا ہوا"]);
  const occasions = (p.tags ?? []).filter((t) => OCCASIONS[t]).map((t) => OCCASIONS[t]);
  if (occasions.length) push([`for ${listEn(occasions.map(([e]) => e))}`, `${listUr(occasions.map(([, u]) => u))} کے لیے`]);
  if (!en.length) return undefined;
  const lead = en.join(", ");
  return [lead.charAt(0).toUpperCase() + lead.slice(1), ur.join("، ")];
}

/** Card text and detail text of a seeded product (medicines get pharmacy copy, gifts the same-day promise). */
function productCopy(key: CategoryKey, p: ProductSeed, city: string, profile: Profile = {}): { shortDesc: Prisma.InputJsonValue; description: Prisma.InputJsonValue } {
  const cu = cityInfo(city).ur;
  const ur = (text: string) => (p.ur ? text : undefined);
  // a catalogue that writes its own copy (blades-01: specific sentences per product)
  if (p.desc) return { shortDesc: J(ls(p.short?.[0] ?? "", p.short?.[1])), description: J(ls(p.desc[0], p.desc[1])) };
  if (p.medical) {
    const m = p.medical;
    const strength = m.strength && m.strength !== "—" ? ` ${m.strength}` : "";
    // Urdu pages get an Urdu line around the generic name, strength and maker, which stay in Latin script (isolated, so
    // their "+" and "·" keep their place in RTL text): "گولی: Amoxicillin + Clavulanic acid 625mg، GSK Pakistan کی تیار کردہ"
    const iso = (latin: string) => `\u2068${latin}\u2069`;
    const formUr = dosageFormLabel(m.dosageForm, "ur");
    const madeUr = `${iso(`${m.genericName}${strength}`)}، ${iso(m.manufacturer)} کی تیار کردہ`;
    return {
      shortDesc: J(ls(`${m.genericName}${strength} · ${m.manufacturer}`, ur(`${formUr}: ${madeUr}`))),
      description: J(
        ls(
          `${p.name} (${m.genericName}${strength}), ${m.dosageForm.toLowerCase()} by ${m.manufacturer}. Dispensed by a registered pharmacist from original stock, with the batch number and expiry date on the pack.${m.requiresPrescription ? " A valid prescription is checked before dispatch." : ""} Take only as directed by your doctor.`,
          ur(`${p.ur}، ${formUr}: ${madeUr}۔ رجسٹرڈ فارماسسٹ کی نگرانی میں اصل اسٹاک سے فراہم، پیک پر بیچ نمبر اور ایکسپائری درج ہے۔${m.requiresPrescription ? " روانگی سے پہلے درست نسخہ چیک کیا جاتا ہے۔" : ""} صرف ڈاکٹر کی ہدایت کے مطابق استعمال کریں۔`),
        ),
      ),
    };
  }
  if (p.installed) {
    // installed by the store's team: no sealed box, courier or 7-day exchange
    return {
      shortDesc: J(ls("Site survey, installation and net-metering paperwork by our own engineers.", ur("سائٹ سروے، تنصیب اور نیٹ میٹرنگ کی کاغذی کارروائی ہمارے اپنے انجینئرز کرتے ہیں۔"))),
      description: J(
        ls(
          `${p.name}. Our engineers survey the roof, install and commission the system, and file the net-metering application. Installed in ${city} and nearby cities within 7–10 days of the survey.`,
          ur(`${p.ur}۔ ہمارے انجینئرز چھت کا سروے، سسٹم کی تنصیب اور کمیشننگ کرتے ہیں اور نیٹ میٹرنگ کی درخواست جمع کراتے ہیں۔ ${cu} اور قریبی شہروں میں سروے کے 7 سے 10 دن کے اندر تنصیب۔`),
        ),
      ),
    };
  }
  const [storeEn, storeUr] = SHORT_COPY[key] ?? ["Cash on delivery anywhere in Pakistan.", "پورے پاکستان میں کیش آن ڈیلیوری۔"];
  // the card line starts with what is particular to the product, so the PDP meta descriptions are not all the same
  const lead = productLead(p);
  // a product's own card line (sports products: SPORTS_SHORT) replaces the composed one
  const own = p.short ?? (key === "sports" ? SPORTS_SHORT[p.name] : undefined);
  const shortEn = own ? own[0] : lead ? `${lead[0]}. ${storeEn}` : storeEn;
  const shortUr = own ? own[1] : lead ? `${lead[1]}۔ ${storeUr}` : storeUr;
  const [deliveryEn, deliveryUr]: [string, string] =
    profile.delivery === "express"
      ? [`Delivered within 60 minutes in ${city}, cash on delivery.`, `${cu} میں 60 منٹ کے اندر ڈیلیوری، کیش آن ڈیلیوری کے ساتھ۔`]
      : key === "gifts" || profile.delivery === "city"
        ? [`Same-day delivery in ${city} for orders placed before 3pm; 2-4 working days elsewhere in Pakistan.`, `${cu} میں دوپہر 3 بجے سے پہلے کے آرڈر کی اسی دن ڈیلیوری؛ باقی پاکستان میں 2 سے 4 ورکنگ دن۔`]
        : ["Nationwide delivery in 2-4 working days.", "پورے ملک میں 2 سے 4 ورکنگ دن میں ڈیلیوری۔"];
  // pharmacy devices and care products: sealed-pack exchange, not the fashion "7-day easy exchange"
  const [checkEn, checkUr] =
    key === "medical"
      ? ["Original sealed pack from authorised distributors, with the warranty card where the maker gives one. Unopened devices can be exchanged within 7 days.", "مجاز ڈسٹری بیوٹرز سے اصل سیل بند پیک، جہاں کمپنی دیتی ہے وہاں وارنٹی کارڈ کے ساتھ۔ نہ کھولے گئے آلات 7 دن میں تبدیل ہو سکتے ہیں۔"]
      : ["Carefully checked before dispatch. 7-day easy exchange on unused items.", "روانگی سے پہلے اچھی طرح چیک کیا جاتا ہے۔ غیر استعمال شدہ اشیاء پر 7 دن میں آسان تبدیلی۔"];
  return {
    shortDesc: J(ls(shortEn, ur(shortUr))),
    description: J(ls(`${p.name}. ${checkEn} ${deliveryEn}`, ur(`${p.ur}۔ ${checkUr} ${deliveryUr}`))),
  };
}

async function seedEcommerce(db: Db, tenantId: string, key: CategoryKey, city: string, profile: Profile) {
  const seed = profile.catalogue ?? ECOM[key];
  if (!seed) return;
  const imgsOf = (p: ProductSeed) => p.imgs ?? [seed.pool[(p.img ?? 0) % seed.pool.length], seed.pool[((p.img ?? 0) + 1) % seed.pool.length]];
  // keepOrders: the archived (inactive) products of the previous catalogue stay for the kept orders
  if ((await db.product.count({ where: profile.keepOrders ? { tenantId, isActive: true } : { tenantId } })) === 0) {
    const cats: { id: string }[] = [];
    for (const [i, [label, slug, extra]] of seed.categories.entries()) {
      const [en, ur] = label.split("|");
      const first = seed.products.find((p) => p.cat === i);
      cats.push(
        await db.productCategory.create({
          data: {
            tenantId,
            slug,
            name: J(ls(en, ur)),
            sortOrder: i,
            imageUrl: u(extra?.img ?? (first ? imgsOf(first)[0] : seed.pool[i % seed.pool.length])),
            ...(extra?.parent !== undefined ? { parentId: cats[extra.parent].id } : {}),
            ...(extra?.desc ? { description: J(ls(extra.desc[0], extra.desc[1])) } : {}),
          },
        }),
      );
    }
    for (const [i, p] of seed.products.entries()) {
      const product = await db.product.create({
        data: {
          tenantId,
          categoryId: cats[p.cat].id,
          slug: slugify(p.name),
          name: J(ls(p.name, p.ur)),
          ...productCopy(key, p, city, profile),
          price: p.price,
          comparePrice: p.compare ?? null,
          sku: `${key.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(3, "0")}`,
          stock: p.variants || p.mto ? 0 : (p.stock ?? 25),
          trackStock: !p.variants,
          images: imgsOf(p).map((id) => u(id)),
          attributes: J(seedAttributes(p.attributes ?? {})),
          // discounted products are in the "Sale" collection that the packs and footers link to (/shop?tags=sale)
          tags: [...new Set([...(p.tags ?? []), ...(p.compare ? ["sale"] : [])])],
          // a profile can name the featured products instead (shoes-03 features its sports pairs, not the oxfords)
          isFeatured: profile.featuredProducts ? profile.featuredProducts.includes(p.name) : (p.featured ?? false),
          sortOrder: i,
          ...(p.medical ?? {}),
          // payment / fulfilment rules (quote.ts); absent = the schema defaults (COD allowed, ready stock)
          ...(p.cod === false ? { codAllowed: false } : {}),
          ...(p.mto ? { madeToOrder: true, leadTimeDays: p.mto.days, advanceType: p.mto.advance, advanceValue: p.mto.value ?? 0 } : {}),
        },
      });
      if (p.variants) {
        await db.productVariant.createMany({
          data: p.variants.map((v, k) => ({
            tenantId,
            productId: product.id,
            name: Object.values(v.options).join(" / "),
            options: J(v.options),
            // a variant price is a full price; never store 0 (it would read as "free")
            price: v.price && v.price > 0 ? v.price : null,
            stock: v.stock ?? 5,
            sku: `${product.sku}-${k + 1}`,
          })),
        });
      }
    }
  }
  if ((await db.shippingZone.count({ where: { tenantId } })) === 0) {
    await db.shippingZone.createMany({
      data: [
        // same-day / 60-minute stores: the checkout ETA of their own city is not "1-2 days". A 60-minute store says
        // "Same day" ("0"), not "Same or next day" ("0-1"): every section of medical-03 promises about an hour. Gift shops
        // deliver in their own city the same day (the gifts FAQ and product pages: "order before 3pm").
        { tenantId, name: city, cities: [city], fee: 150, freeAbove: 3000, etaDays: profile.delivery === "express" ? "0" : profile.delivery || key === "gifts" ? "0-1" : "1-2", sortOrder: 0 },
        { tenantId, name: "Rest of Pakistan", cities: [], fee: 250, freeAbove: 5000, etaDays: "2-4", sortOrder: 1 },
      ],
    });
  }
  if ((await db.coupon.count({ where: { tenantId } })) === 0) {
    await db.coupon.create({ data: { tenantId, code: "WELCOME10", type: "PERCENT", value: 10, minOrder: 1500, maxUses: 500 } });
  }
  // demo reviews have no customer (real ones always do), so a visitor's review on the demo never blocks or doubles them
  if (profile.productReviews?.length && (await db.productReview.count({ where: { tenantId, customerId: null } })) === 0) {
    const ids = new Map((await db.product.findMany({ where: { tenantId, isActive: true }, select: { id: true, slug: true } })).map((p) => [p.slug, p.id]));
    const now = Date.now();
    const data = profile.productReviews.flatMap((r) => {
      const productId = ids.get(slugify(r.product));
      if (!productId) return [];
      const createdAt = new Date(now - r.daysAgo * 86_400_000);
      return [{ tenantId, productId, name: r.name, rating: r.rating, title: r.title ?? null, body: r.body, status: "APPROVED" as const, verified: r.verified ?? false, createdAt, updatedAt: createdAt }];
    });
    if (data.length) await db.productReview.createMany({ data });
  }
}

/* ------------------------------------------------------------------ */
/* restaurant                                                           */
/* ------------------------------------------------------------------ */

type MenuSeed = { name: string; ur?: string; price: number; sizes?: { name: string; price: number }[]; tags?: string[]; featured?: boolean; desc: string; descUr: string; img: string };

async function seedRestaurant(db: Db, tenantId: string, key: "pizza" | "bakery", city: string, profile: Profile = {}) {
  if ((await db.menuItem.count({ where: { tenantId } })) > 0) return;
  const pool = key === "pizza" ? IMG.pizza : IMG.bakery;
  const pizzaSizes = [
    { name: "Small", price: 0 },
    { name: "Medium", price: 500 },
    { name: "Large", price: 900 },
    { name: "Family", price: 1500 },
  ];
  // bigger cakes are a little cheaper per pound; full prices rounded to Rs 100 (Rs 1,800 → 3,500 → 5,100)
  const round100 = (n: number) => Math.round(n / 100) * 100;
  const pound = (base: number) => [
    { name: "1 lb", price: 0 },
    { name: "2 lb", price: round100(base * 1.95) - base },
    { name: "3 lb", price: round100(base * 2.85) - base },
  ];
  const piece = (n: number, price: number) => [
    { name: `${n} pcs`, price: 0 },
    { name: `${n * 2} pcs`, price },
  ];

  type MenuCat = { cat: [string, string, string]; items: MenuSeed[] };
  const bakeryMenu = (): MenuCat[] => {
    const cakes: MenuCat = {
      cat: ["Cakes", "کیک", "cakes"],
      items: [
        { name: "Chocolate Fudge Cake", ur: "چاکلیٹ فج کیک", price: 1800, sizes: pound(1800), tags: ["bestseller"], featured: true, desc: "Moist chocolate sponge layered with rich fudge.", descUr: "گاڑھے فج کی تہوں والا نرم چاکلیٹ اسپنج۔", img: "1578985545062-69928b1d9587" },
        { name: "Red Velvet Cake", ur: "ریڈ ویلویٹ کیک", price: 2000, sizes: pound(2000), featured: true, desc: "Classic red velvet with cream cheese frosting.", descUr: "کریم چیز فروسٹنگ کے ساتھ کلاسک ریڈ ویلویٹ۔", img: "1560172797-c656dbab1a39" },
        { name: "Pineapple Cream Cake", ur: "پائن ایپل کیک", price: 1600, sizes: pound(1600), desc: "Light vanilla sponge with fresh pineapple and cream.", descUr: "تازہ انناس اور کریم کے ساتھ ہلکا ونیلا اسپنج۔", img: "1602351447937-745cb720612f" },
        { name: "Black Forest Cake", ur: "بلیک فاریسٹ", price: 1900, sizes: pound(1900), featured: true, desc: "Chocolate sponge, cherries and whipped cream.", descUr: "چاکلیٹ اسپنج، چیریز اور وہپڈ کریم۔", img: "1606890737304-57a1ca8a5b62" },
        { name: "Lotus Biscoff Cake", ur: "لوٹس کیک", price: 2400, sizes: pound(2400), tags: ["new"], desc: "Biscoff cream layers with caramelised biscuit crumb.", descUr: "بسکوف کریم کی تہیں اور کیریمل بسکٹ کا چورا۔", img: "1586985289906-406988974504" },
      ],
    };
    const pastries: MenuCat = {
      cat: ["Pastries & Cupcakes", "پیسٹری", "pastries"],
      items: [
        { name: "Chocolate Pastry", ur: "چاکلیٹ پیسٹری", price: 180, sizes: piece(1, 170), desc: "Single-serve chocolate slice.", descUr: "ایک فرد کے لیے چاکلیٹ کا ٹکڑا۔", img: "1517427294546-5aa121f68e8a" },
        { name: "Vanilla Cupcakes", ur: "ونیلا کپ کیک", price: 600, sizes: piece(6, 550), featured: true, desc: "Box of buttercream cupcakes.", descUr: "بٹر کریم کپ کیکس کا ڈبہ۔", img: "1563729784474-d77dbb933a9e" },
        { name: "Cheesecake Slice", ur: "چیز کیک", price: 350, desc: "New York style baked cheesecake.", descUr: "نیویارک اسٹائل بیکڈ چیز کیک۔", img: "1524351199678-941a58a3df50" },
      ],
    };
    const breads: MenuCat = {
      cat: ["Breads & Savouries", "بریڈ", "breads"],
      items: [
        { name: "Chicken Patties", ur: "چکن پیٹیز", price: 120, sizes: piece(1, 110), tags: ["bestseller"], desc: "Flaky puff pastry with spicy chicken filling.", descUr: "مصالحے دار چکن سے بھری خستہ پف پیسٹری۔", img: "1608582037152-adefa9decb70" },
        { name: "Garlic Bread Loaf", ur: "گارلک بریڈ", price: 250, desc: "Freshly baked with garlic butter.", descUr: "گارلک بٹر کے ساتھ تازہ بیک کی گئی۔", img: "1556008531-57e6eefc7be4" },
        { name: "Whole Wheat Bread", ur: "براؤن بریڈ", price: 200, desc: "Baked daily, no preservatives.", descUr: "روزانہ تازہ بیک، کوئی پریزرویٹو نہیں۔", img: "1598373182308-3270495d2f58" },
        { name: "Pizza Bun", ur: "پیزا بن", price: 150, sizes: piece(1, 140), desc: "Soft bun topped with chicken and cheese.", descUr: "چکن اور پنیر سے سجا نرم بن۔", img: "1713152752939-07f9975301ea" },
      ],
    };
    const cookies: MenuCat = {
      cat: ["Cookies & Sweets", "بسکٹ", "cookies"],
      items: [
        { name: "Chocolate Chip Cookies (250g)", ur: "چاکلیٹ چپ کوکیز", price: 450, desc: "Crunchy outside, chewy inside.", descUr: "باہر سے کرنچی، اندر سے نرم۔", img: "1499636136210-6f4ee915583e" },
        { name: "Nan Khatai (500g)", ur: "نان خطائی", price: 550, desc: "Traditional buttery cardamom biscuits.", descUr: "الائچی والے روایتی مکھنی بسکٹ۔", img: "1630782622114-613e6e9c5dc6" },
      ],
    };
    // Mithai & More (bakery-04): desi sweets lead, then a few cakes and namkeen
    const mithai: MenuCat = {
      cat: ["Mithai", "مٹھائی", "mithai"],
      items: [
        { name: "Gulab Jamun", ur: "گلاب جامن", price: 1400, sizes: [{ name: "500 g", price: -650 }, { name: "1 kg", price: 0 }], tags: ["bestseller"], featured: true, desc: "Soft khoya jamuns soaked in cardamom syrup.", descUr: "الائچی کے شیرے میں ڈوبے نرم کھوئے کے جامن۔", img: MITHAI.jamun },
        { name: "Motichoor Ladoo", ur: "موتی چور لڈو", price: 1300, sizes: [{ name: "500 g", price: -600 }, { name: "1 kg", price: 0 }], featured: true, desc: "Fine boondi ladoos made in pure desi ghee.", descUr: "خالص دیسی گھی میں بنے باریک بوندی کے لڈو۔", img: MITHAI.ladoo },
        { name: "Assorted Mithai Box (1 kg)", ur: "مکس مٹھائی کا ڈبہ (1 کلو)", price: 1800, tags: ["new"], featured: true, desc: "Barfi, ladoo, gulab jamun and cham cham in a festive gift box.", descUr: "برفی، لڈو، گلاب جامن اور چم چم، تہوار کے گفٹ باکس میں۔", img: MITHAI.box },
      ],
    };
    const namkeen: MenuCat = {
      cat: ["Namkeen & Savouries", "نمکین", "namkeen"],
      items: [
        { name: "Aloo Samosa", ur: "آلو سموسہ", price: 360, sizes: piece(6, 300), desc: "Crisp samosas with spiced potato filling.", descUr: "مصالحے دار آلو سے بھرے خستہ سموسے۔", img: MITHAI.samosa },
        { name: "Samosa Platter with Chutney", ur: "سموسہ پلیٹر مع چٹنی", price: 650, desc: "Twelve cocktail samosas with imli and green chutney.", descUr: "بارہ کاک ٹیل سموسے، املی اور ہری چٹنی کے ساتھ۔", img: MITHAI.samosaPlatter },
        ...breads.items.slice(0, 1),
      ],
    };
    // Daily Crust (bakery-02): the loaves its hero, About and reviews name (sourdough, croissants, milk bread) lead the
    // bread list, then whole wheat and garlic bread, then the patties and buns
    const breadFirst: MenuCat = {
      ...breads,
      items: [
        { name: "Sourdough Loaf", ur: "سار ڈو لوف", price: 650, sizes: [{ name: "Half loaf", price: -300 }, { name: "Full loaf", price: 0 }], tags: ["bestseller"], desc: "Slow-fermented for 24 hours, with a crackling crust and a soft, open crumb.", descUr: "24 گھنٹے آہستہ خمیر، کڑکڑاتی کرسٹ اور اندر سے نرم، ہوادار۔", img: "1778472459221-0df20e520241" },
        { name: "Butter Croissant", ur: "بٹر کروسان", price: 220, sizes: piece(1, 200), desc: "Flaky, all-butter layers, baked every morning.", descUr: "خالص مکھن کی خستہ تہیں، ہر صبح تازہ بیک۔", img: "1629610207316-1f58e0ea19e4" },
        { name: "Milk Bread", ur: "ملک بریڈ", price: 260, sizes: [{ name: "Small", price: 0 }, { name: "Large", price: 160 }], desc: "Soft, slightly sweet sandwich loaf made with fresh milk.", descUr: "تازہ دودھ سے بنی نرم، ہلکی میٹھی سینڈوچ بریڈ۔", img: "1598373182133-52452f7691ef" },
        ...[2, 1, 0, 3].map((k) => breads.items[k]),
      ],
    };
    // Cake Studio (bakery-03): custom cakes only, no savouries; Daily Crust (bakery-02): breads lead
    return profile.menu === "mithai"
      ? [mithai, { ...cakes, items: cakes.items.slice(0, 3) }, namkeen, cookies]
      : profile.menu === "cakes"
        ? [cakes, pastries, cookies]
        : profile.menu === "bread"
          ? [breadFirst, cakes, pastries, cookies]
          : [cakes, pastries, breads, cookies];
  };
  const menu: MenuCat[] =
    key === "pizza"
      ? [
          {
            cat: ["Signature Pizzas", "خصوصی پیزا", "pizzas"],
            items: [
              { name: "Chicken Tikka Pizza", ur: "چکن تکہ پیزا", price: 850, sizes: pizzaSizes, tags: ["bestseller", "spicy"], featured: true, desc: "Tandoori chicken tikka, onions, green chillies and mozzarella.", descUr: "تندوری چکن تکہ، پیاز، ہری مرچیں اور موزریلا۔", img: "1604382354936-07c5d9983bd3" },
              { name: "Chicken Fajita Pizza", ur: "چکن فاجیتا پیزا", price: 850, sizes: pizzaSizes, tags: ["bestseller"], featured: true, desc: "Fajita chicken, capsicum, onions and a creamy fajita sauce.", descUr: "فاجیتا چکن، شملہ مرچ، پیاز اور کریمی فاجیتا ساس۔", img: "1565299624946-b28f40a0ae38" },
              { name: "Malai Boti Pizza", ur: "ملائی بوٹی پیزا", price: 900, sizes: pizzaSizes, featured: true, desc: "Creamy malai boti chunks with cheese and a hint of black pepper.", descUr: "کریمی ملائی بوٹی کے ٹکڑے، پنیر اور ہلکی سی کالی مرچ۔", img: "1574071318508-1cdbab80d002" },
              { name: "Beef Pepperoni", ur: "بیف پیپرونی", price: 950, sizes: pizzaSizes, desc: "Classic beef pepperoni with double mozzarella.", descUr: "کلاسک بیف پیپرونی اور ڈبل موزریلا۔", img: "1534308983496-4fabb1a015ee" },
              { name: "Veggie Supreme", ur: "ویجی سپریم", price: 750, sizes: pizzaSizes, tags: ["veg"], desc: "Mushrooms, olives, capsicum, onions, sweetcorn and tomatoes.", descUr: "مشروم، زیتون، شملہ مرچ، پیاز، سویٹ کارن اور ٹماٹر۔", img: "1571997478779-2adcbbe9ab2f" },
              { name: "Crown Crust Kebab Pizza", ur: "کراؤن کرسٹ پیزا", price: 1100, sizes: pizzaSizes, tags: ["new"], desc: "Cheesy crown crust filled with seekh kebab bites.", descUr: "سیخ کباب کے ٹکڑوں سے بھرا چیزی کراؤن کرسٹ۔", img: "1541745537411-b8046dc6d66c" },
            ],
          },
          {
            cat: ["Sides & Starters", "سائیڈز", "sides"],
            items: [
              { name: "Garlic Bread with Cheese", ur: "گارلک بریڈ", price: 350, sizes: piece(4, 300), desc: "Toasted garlic bread topped with mozzarella.", descUr: "موزریلا سے ڈھکی ٹوسٹ کی ہوئی گارلک بریڈ۔", img: "1556008531-57e6eefc7be4" },
              { name: "Chicken Wings (Hot)", ur: "چکن ونگز", price: 550, sizes: piece(6, 480), tags: ["spicy"], desc: "Crispy wings tossed in our house hot sauce.", descUr: "ہماری خاص ہاٹ ساس میں لپٹے کرسپی ونگز۔", img: "1567620832903-9fc6debc209f" },
              { name: "Cheesy Fries", ur: "چیزی فرائز", price: 300, desc: "Golden fries with cheese sauce and jalapeños.", descUr: "چیز ساس اور ہالاپینو کے ساتھ سنہری فرائز۔", img: "1639744210631-209fce3e256c" },
              { name: "Chicken Nuggets", ur: "چکن نگٹس", price: 420, sizes: piece(6, 380), desc: "Crunchy nuggets with garlic mayo dip.", descUr: "گارلک مایو ڈِپ کے ساتھ کرنچی نگٹس۔", img: "1627662055487-551888db3aa8" },
            ],
          },
          {
            cat: ["Pasta & Calzone", "پاستا", "pasta"],
            items: [
              { name: "Chicken Alfredo Pasta", ur: "چکن الفریڈو", price: 750, desc: "Fettuccine in a rich creamy white sauce with grilled chicken.", descUr: "گرلڈ چکن کے ساتھ گاڑھی کریمی وائٹ ساس میں فیٹوچینی۔", img: "1588013273468-315fd88ea34c" },
              { name: "Tikka Calzone", ur: "تکہ کالزون", price: 650, desc: "Folded pizza stuffed with chicken tikka and cheese.", descUr: "چکن تکہ اور پنیر سے بھرا فولڈ کیا ہوا پیزا۔", img: "1753656681797-3234c89d6d4d" },
            ],
          },
          {
            // (the Urdu name said only "drinks", so the lava cake read as a drink)
            cat: ["Drinks & Desserts", "مشروبات اور میٹھا", "drinks"],
            items: [
              { name: "Soft Drink 1.5 Ltr", ur: "کولڈ ڈرنک", price: 180, desc: "Pepsi / 7UP / Mirinda.", descUr: "پیپسی / سیون اپ / مرنڈا۔", img: "1568657624422-1b8713e79461" },
              { name: "Molten Lava Cake", ur: "لاوا کیک", price: 380, tags: ["new"], desc: "Warm chocolate cake with a gooey centre.", descUr: "درمیان سے پگھلتی چاکلیٹ والا گرم کیک۔", img: "1762631176731-42672d735b85" },
            ],
          },
        ]
      : bakeryMenu();

  const groups = await Promise.all(
    (key === "pizza"
      ? [
          { name: ls("Extra toppings", "اضافی ٹاپنگز"), min: 0, max: 4, mods: [["Extra cheese", "اضافی پنیر", 150], ["Chicken", "چکن", 200], ["Olives", "زیتون", 80], ["Jalapeños", "ہالاپینو", 60], ["Mushrooms", "مشروم", 90]] as const },
          { name: ls("Crust", "کرسٹ"), min: 1, max: 1, required: true, mods: [["Classic hand-tossed", "کلاسک ہینڈ ٹاسڈ", 0], ["Thin crust", "پتلا کرسٹ", 0], ["Cheese-stuffed crust", "چیز اسٹفڈ کرسٹ", 250]] as const },
        ]
      : [
          { name: ls("Cake message", "کیک پیغام"), min: 0, max: 1, mods: [["Happy Birthday", "ہیپی برتھ ڈے", 0], ["Happy Anniversary", "ہیپی اینیورسری", 0], ["Custom message", "اپنا پیغام", 100]] as const },
          { name: ls("Add-ons", "ایڈ آنز"), min: 0, max: 3, mods: [["Candles", "موم بتیاں", 50], ["Extra cream", "اضافی کریم", 150], ["Gift box", "گفٹ باکس", 200]] as const },
        ]
    ).map(async (g, i) => {
      const group = await db.modifierGroup.create({ data: { tenantId, name: J(g.name), minSelect: g.min, maxSelect: g.max, required: "required" in g ? g.required : false, sortOrder: i } });
      await db.modifier.createMany({ data: g.mods.map(([n, nu, p], k) => ({ tenantId, groupId: group.id, name: J(ls(n, nu)), price: p, sortOrder: k })) });
      return group;
    }),
  );

  for (const [ci, section] of menu.entries()) {
    const cat = await db.menuCategory.create({ data: { tenantId, slug: section.cat[2], name: J(ls(section.cat[0], section.cat[1])), sortOrder: ci, imageUrl: u(section.items[0]?.img ?? pool[ci % pool.length]) } });
    for (const [ii, it] of section.items.entries()) {
      const item = await db.menuItem.create({
        data: {
          tenantId,
          categoryId: cat.id,
          slug: slugify(it.name),
          name: J(ls(it.name, it.ur)),
          description: J(ls(it.desc, it.descUr)),
          price: it.price,
          // Seed sizes are written as add-ons to the base price; the app stores each size's full price.
          sizes: J((it.sizes ?? []).map((s) => ({ name: s.name, price: Math.round(it.price + s.price) }))),
          imageUrl: u(it.img),
          tags: it.tags ?? [],
          // `featuredMenuOnly`: only the profile's items (a bread bakery's chalkboard led with the cakes)
          isFeatured: (!profile.featuredMenuOnly && (it.featured ?? false)) || (profile.featuredMenu?.includes(it.name) ?? false),
          sortOrder: ii,
        },
      });
      // link modifiers to main items (pizzas / cakes)
      if (section.cat[2] === "pizzas" || section.cat[2] === "cakes") await db.menuItemModifierGroup.createMany({ data: groups.map((g) => ({ menuItemId: item.id, groupId: g.id })) });
    }
  }

  // delivery zones in the demo's own city
  const zones = cityInfo(city).zones;
  await db.deliveryZone.createMany({
    data: zones.map(([name, ur], i) => ({ tenantId, name: J(ls(name, ur)), fee: i < 2 ? 100 : 150, minOrder: i < 2 ? 500 : 800, etaMins: i < 2 ? 35 + i * 5 : 45, sortOrder: i })),
  });
}

/* ------------------------------------------------------------------ */
/* services + team (shared helpers)                                     */
/* ------------------------------------------------------------------ */

type ServiceSeed = { name: string; ur?: string; summary: string; summaryUr?: string; priceFrom?: number; priceNote?: string; icon?: string; features?: unknown[]; featured?: boolean; img?: string };
/** Last sentence of a service's detail text: how this kind of business takes the next step. */
const SERVICE_CLOSING = {
  quote: ["Contact us on WhatsApp for a quick quote and turnaround time.", "فوری کوٹ اور وقت جاننے کے لیے واٹس ایپ پر رابطہ کریں۔"],
  law: ["Book a consultation to discuss your matter; fees are confirmed in writing before any work starts.", "اپنے معاملے پر بات کے لیے مشاورت بک کریں؛ کام شروع ہونے سے پہلے فیس تحریری طور پر طے کی جاتی ہے۔"],
  // corporate practice (law-04): the same words as its "Book advisory call" buttons
  lawAdvisory: ["Book an advisory call to discuss what your company needs; fees are confirmed in writing before any work starts.", "اپنی کمپنی کی ضرورت پر بات کے لیے مشاورتی کال بک کریں؛ کام شروع ہونے سے پہلے فیس تحریری طور پر طے کی جاتی ہے۔"],
  gym: ["Ask at the front desk or message us on WhatsApp to book.", "بکنگ کے لیے فرنٹ ڈیسک پر پوچھیں یا واٹس ایپ پر پیغام بھیجیں۔"],
  travel: ["Message us on WhatsApp with your dates and we will send a quote.", "اپنی تاریخوں کے ساتھ واٹس ایپ پر پیغام بھیجیں، ہم کوٹ بھیج دیں گے۔"],
  realestate: ["Call or WhatsApp our team to discuss your property.", "اپنی پراپرٹی کے بارے میں بات کے لیے ہماری ٹیم کو کال یا واٹس ایپ کریں۔"],
  recruiting: ["Visit our office or message us on WhatsApp to get started.", "آغاز کے لیے ہمارے دفتر تشریف لائیں یا واٹس ایپ پر پیغام بھیجیں۔"],
} satisfies Record<string, [string, string]>;

async function seedServices(db: Db, tenantId: string, list: ServiceSeed[], closing: keyof typeof SERVICE_CLOSING = "quote") {
  const [endEn, endUr] = SERVICE_CLOSING[closing];
  if ((await db.service.count({ where: { tenantId } })) > 0) return;
  for (const [i, s] of list.entries()) {
    await db.service.create({
      data: {
        tenantId,
        slug: slugify(s.name),
        name: J(ls(s.name, s.ur)),
        summary: J(ls(s.summary, s.summaryUr)),
        description: J(ls(`${s.summary} ${endEn}`, s.summaryUr ? `${s.summaryUr} ${endUr}` : undefined)),
        priceFrom: s.priceFrom ?? null,
        ...(s.priceNote ? { priceNote: J(seedLabel(s.priceNote)) } : {}),
        icon: s.icon ?? null,
        imageUrl: s.img ? u(s.img) : null,
        features: J(s.features ?? []),
        // a short list features only its first service: when every card carries the "Featured" pill it says nothing
        isFeatured: s.featured ?? i < (list.length <= 3 ? 1 : 3),
        sortOrder: i,
      },
    });
  }
}

/**
 * `nameUr`: the person's name in Urdu script (Urdu pages show it; the slug comes from the English name).
 * `specialties`: labels from urdu-labels.ts, or [en, ur] pairs.
 */
type TeamSeed = { name: string; nameUr: string; role: string; roleUr: string; bio: string; bioUr: string; specialties?: (string | [string, string])[]; img: string; phone?: string };
async function seedTeam(db: Db, tenantId: string, list: TeamSeed[]) {
  if ((await db.teamMember.count({ where: { tenantId } })) > 0) return [];
  const rows = [];
  for (const [i, m] of list.entries()) {
    rows.push(
      await db.teamMember.create({
        data: {
          tenantId,
          slug: slugify(m.name),
          name: J(ls(m.name, m.nameUr)),
          role: J(ls(m.role, m.roleUr)),
          bio: J(ls(m.bio, m.bioUr)),
          imageUrl: u(m.img, 600),
          phone: m.phone ?? null,
          specialties: J((m.specialties ?? []).map((sp) => (Array.isArray(sp) ? ls(sp[0], sp[1]) : seedLabel(sp)))),
          sortOrder: i,
        },
      }),
    );
  }
  return rows;
}

/** Localized list item for Json lists rendered through asLocalizedList (plan features, service checklists). */
const li = (en: string, ur: string) => ls(en, ur);

/* ------------------------------------------------------------------ */
/* recruiting                                                           */
/* ------------------------------------------------------------------ */

type JobSeed = { title: string; ur: string; company: string; location: string; country: string; type: string; min: number; max: number; exp: string; vac: number; feat?: boolean };

const JOBS: JobSeed[] = [
  { title: "Heavy Duty Driver (HTV)", ur: "ہیوی ڈیوٹی ڈرائیور (ایچ ٹی وی)", company: "Al Futtaim Logistics", location: "Dubai", country: "UAE", type: "Overseas", min: 180000, max: 220000, exp: "3+ years GCC licence", vac: 15, feat: true },
  { title: "Electrician – Industrial", ur: "صنعتی الیکٹریشن", company: "Saudi Binladin Group", location: "Riyadh", country: "Saudi Arabia", type: "Overseas", min: 150000, max: 190000, exp: "2+ years", vac: 30, feat: true },
  { title: "Registered Nurse (Female)", ur: "رجسٹرڈ نرس (خاتون)", company: "Hamad Medical Corporation", location: "Doha", country: "Qatar", type: "Overseas", min: 350000, max: 450000, exp: "BSN + 2 years", vac: 10 },
  { title: "Welder 6G", ur: "ویلڈر 6G", company: "Petrofac", location: "Muscat", country: "Oman", type: "Overseas", min: 140000, max: 170000, exp: "Trade test required", vac: 20 },
  { title: "Accountant", ur: "اکاؤنٹنٹ", company: "Packages Ltd", location: "Lahore", country: "Pakistan", type: "Full-time", min: 80000, max: 120000, exp: "ACCA/CA Inter, 2 years", vac: 2 },
  { title: "Sales Executive – FMCG", ur: "سیلز ایگزیکٹو – ایف ایم سی جی", company: "National Foods", location: "Karachi", country: "Pakistan", type: "Full-time", min: 55000, max: 75000, exp: "1-3 years", vac: 5 },
  { title: "Customer Support Representative (Night)", ur: "کسٹمر سپورٹ نمائندہ (نائٹ)", company: "ibex.", location: "Islamabad", country: "Pakistan", type: "Full-time", min: 60000, max: 90000, exp: "Fluent English", vac: 25, feat: true },
  { title: "Security Guard", ur: "سیکیورٹی گارڈ", company: "Emirates Group Security", location: "Abu Dhabi", country: "UAE", type: "Overseas", min: 120000, max: 140000, exp: "Ex-army preferred", vac: 50 },
  // the pack's industry tiles search construction / hotel / engineer / technician / labour / airline
  { title: "Civil Engineer – Construction", ur: "سول انجینئر – کنسٹرکشن", company: "Nesma & Partners", location: "Jeddah", country: "Saudi Arabia", type: "Overseas", min: 280000, max: 350000, exp: "B.Sc Civil + 5 years", vac: 6, feat: true },
  { title: "Construction Labour (General Helper)", ur: "کنسٹرکشن لیبر (جنرل ہیلپر)", company: "Arabtec Construction", location: "Dubai", country: "UAE", type: "Overseas", min: 85000, max: 105000, exp: "No experience needed", vac: 100 },
  { title: "AC Technician (HVAC)", ur: "اے سی ٹیکنیشن (ایچ وی اے سی)", company: "Al Kifah Contracting", location: "Dammam", country: "Saudi Arabia", type: "Overseas", min: 130000, max: 160000, exp: "3 years, trade test", vac: 15 },
  { title: "Hotel Front Office Associate", ur: "ہوٹل فرنٹ آفس ایسوسی ایٹ", company: "Pearl Resorts", location: "Doha", country: "Qatar", type: "Overseas", min: 150000, max: 180000, exp: "Hotel diploma + 1 year", vac: 8 },
  { title: "Airline Ground Staff", ur: "ایئرلائن گراؤنڈ اسٹاف", company: "Gulf Aviation Services", location: "Riyadh", country: "Saudi Arabia", type: "Overseas", min: 170000, max: 210000, exp: "Graduate, fluent English", vac: 12 },
];

const MEDICAL_JOBS: JobSeed[] = [
  { title: "Staff Nurse (ICU)", ur: "اسٹاف نرس (آئی سی یو)", company: "King Faisal Specialist Hospital", location: "Riyadh", country: "Saudi Arabia", type: "Overseas", min: 320000, max: 420000, exp: "BSN + 2 years ICU, Prometric", vac: 20, feat: true },
  { title: "Registered Nurse (Female)", ur: "رجسٹرڈ نرس (خاتون)", company: "Hamad Medical Corporation", location: "Doha", country: "Qatar", type: "Overseas", min: 350000, max: 450000, exp: "BSN + 2 years", vac: 10, feat: true },
  { title: "Medical Officer", ur: "میڈیکل آفیسر", company: "Aster DM Healthcare", location: "Dubai", country: "UAE", type: "Overseas", min: 450000, max: 600000, exp: "MBBS + DHA licence eligible", vac: 6, feat: true },
  { title: "Lab Technologist", ur: "لیب ٹیکنالوجسٹ", company: "Mediclinic", location: "Abu Dhabi", country: "UAE", type: "Overseas", min: 220000, max: 280000, exp: "BS MLT + 3 years", vac: 8 },
  { title: "Physiotherapist", ur: "فزیو تھراپسٹ", company: "UK Care Homes Group", location: "Manchester", country: "United Kingdom", type: "Overseas", min: 750000, max: 900000, exp: "DPT + HCPC registration", vac: 4 },
  { title: "Clinical Pharmacist", ur: "کلینیکل فارماسسٹ", company: "Shifa International Hospital", location: "Islamabad", country: "Pakistan", type: "Full-time", min: 150000, max: 200000, exp: "Pharm-D, PCP registered", vac: 3 },
];

const HOSPITALITY_JOBS: JobSeed[] = [
  { title: "Cruise Ship Waiter", ur: "کروز شپ ویٹر", company: "Oceanic Cruise Lines", location: "Miami", country: "USA", type: "Overseas", min: 280000, max: 350000, exp: "1+ year fine dining", vac: 25, feat: true },
  { title: "Front Desk Agent", ur: "فرنٹ ڈیسک ایجنٹ", company: "Marina Bay Hotel", location: "Dubai", country: "UAE", type: "Overseas", min: 150000, max: 190000, exp: "Hotel diploma + 1 year", vac: 10, feat: true },
  { title: "Commis Chef", ur: "کومی شیف", company: "Al Nakheel Restaurants", location: "Riyadh", country: "Saudi Arabia", type: "Overseas", min: 140000, max: 180000, exp: "Culinary diploma, 2 years", vac: 12, feat: true },
  { title: "Housekeeping Attendant", ur: "ہاؤس کیپنگ اٹینڈنٹ", company: "Pearl Resorts", location: "Doha", country: "Qatar", type: "Overseas", min: 110000, max: 130000, exp: "Hotel experience preferred", vac: 30 },
  { title: "Barista", ur: "باریسٹا", company: "Brew Lane Cafés", location: "Muscat", country: "Oman", type: "Overseas", min: 120000, max: 150000, exp: "1 year café experience", vac: 8 },
  { title: "Airline Cabin Crew", ur: "ایئرلائن کیبن کریو", company: "Gulf Aviation Services", location: "Doha", country: "Qatar", type: "Overseas", min: 260000, max: 320000, exp: "Graduate, 160 cm+, swimming", vac: 15 },
  { title: "Banquet Supervisor", ur: "بینکوئٹ سپروائزر", company: "Grand Heritage Hotel", location: "Lahore", country: "Pakistan", type: "Full-time", min: 90000, max: 120000, exp: "3 years banquet operations", vac: 2 },
];

const IT_JOBS: JobSeed[] = [
  { title: "Senior React Developer (Remote)", ur: "سینئر ری ایکٹ ڈیولپر (ریموٹ)", company: "Northwind Labs", location: "Remote", country: "United Kingdom", type: "Remote", min: 450000, max: 650000, exp: "4+ years React/TypeScript", vac: 3, feat: true },
  { title: "DevOps Engineer", ur: "ڈیو اوپس انجینئر", company: "Systems Hub", location: "Islamabad", country: "Pakistan", type: "Full-time", min: 350000, max: 500000, exp: "AWS, Kubernetes, 3+ years", vac: 2, feat: true },
  { title: "Python Backend Developer (Remote)", ur: "پائتھن بیک اینڈ ڈیولپر (ریموٹ)", company: "DataBridge GmbH", location: "Remote", country: "Germany", type: "Remote", min: 500000, max: 700000, exp: "Django/FastAPI, 3+ years", vac: 2, feat: true },
  { title: "QA Automation Engineer", ur: "کیو اے آٹومیشن انجینئر", company: "CodeCraft Technologies", location: "Lahore", country: "Pakistan", type: "Full-time", min: 200000, max: 300000, exp: "Cypress/Playwright, 2+ years", vac: 4 },
  { title: "IT Support Engineer", ur: "آئی ٹی سپورٹ انجینئر", company: "Gulf Tech Services", location: "Dubai", country: "UAE", type: "Overseas", min: 180000, max: 230000, exp: "CCNA/MCSA, 2 years", vac: 5 },
  { title: "UI/UX Designer", ur: "یو آئی / یو ایکس ڈیزائنر", company: "Pixel Studio", location: "Karachi", country: "Pakistan", type: "Full-time", min: 180000, max: 260000, exp: "Figma portfolio, 2+ years", vac: 2 },
];

/**
 * White-collar placement (recruiting-03): office, tech, finance, sales and support roles. One nurse, one facilities
 * electrician and one overseas role stay, because the pack's sector tiles search "nurse", "electrician" and Overseas.
 */
const OFFICE_JOBS: JobSeed[] = [
  { title: "Registered Nurse (Female)", ur: "رجسٹرڈ نرس (خاتون)", company: "City Care Hospital", location: "Karachi", country: "Pakistan", type: "Full-time", min: 90000, max: 130000, exp: "BSN + 2 years", vac: 4 },
  { title: "Facilities Electrician", ur: "فیسیلیٹیز الیکٹریشن", company: "Harbour Towers Management", location: "Karachi", country: "Pakistan", type: "Full-time", min: 55000, max: 75000, exp: "DAE Electrical, 3 years", vac: 2 },
  { title: "Accountant – UAE", ur: "اکاؤنٹنٹ – متحدہ عرب امارات", company: "Gulf Trading LLC", location: "Dubai", country: "UAE", type: "Overseas", min: 250000, max: 320000, exp: "ACCA + 3 years", vac: 2 },
  { title: "Digital Marketing Executive", ur: "ڈیجیٹل مارکیٹنگ ایگزیکٹو", company: "Karachi Retail Group", location: "Karachi", country: "Pakistan", type: "Full-time", min: 70000, max: 100000, exp: "1-3 years", vac: 2 },
  { title: "HR Officer", ur: "ایچ آر آفیسر", company: "Karachi Retail Group", location: "Karachi", country: "Pakistan", type: "Full-time", min: 80000, max: 110000, exp: "BBA/MBA HR, 2 years", vac: 1 },
  { title: "Customer Support Representative", ur: "کسٹمر سپورٹ نمائندہ", company: "Northstar Telecom", location: "Karachi", country: "Pakistan", type: "Full-time", min: 60000, max: 85000, exp: "Fluent English", vac: 15 },
  { title: "Sales Executive – FMCG", ur: "سیلز ایگزیکٹو – ایف ایم سی جی", company: "Harbour Foods (Pvt) Ltd", location: "Karachi", country: "Pakistan", type: "Full-time", min: 55000, max: 75000, exp: "1-3 years", vac: 5, feat: true },
  { title: "Finance Manager", ur: "فنانس منیجر", company: "Seaview Pharma", location: "Karachi", country: "Pakistan", type: "Full-time", min: 300000, max: 420000, exp: "CA/ACCA + 7 years", vac: 1, feat: true },
  { title: "Software Engineer (React)", ur: "سافٹ ویئر انجینئر (ری ایکٹ)", company: "Clifton Software House", location: "Karachi", country: "Pakistan", type: "Full-time", min: 180000, max: 280000, exp: "2+ years React", vac: 3, feat: true },
  { title: "Accountant", ur: "اکاؤنٹنٹ", company: "Harbour Foods (Pvt) Ltd", location: "Karachi", country: "Pakistan", type: "Full-time", min: 90000, max: 130000, exp: "ACCA/CA Inter, 2 years", vac: 2, feat: true },
];

/**
 * Executive search (recruiting-06): senior roles for confidential clients. The titles still answer the pack's
 * sector tiles (construction, nurse, hotel, engineer, security).
 */
const EXEC_JOBS: JobSeed[] = [
  { title: "HR Business Partner", ur: "ایچ آر بزنس پارٹنر", company: "Confidential (telecom operator)", location: "Islamabad", country: "Pakistan", type: "Full-time", min: 450000, max: 650000, exp: "8+ years HR", vac: 1 },
  { title: "Head of Corporate Security", ur: "ہیڈ آف کارپوریٹ سیکیورٹی", company: "Confidential (commercial bank)", location: "Karachi", country: "Pakistan", type: "Full-time", min: 650000, max: 900000, exp: "Ex-forces officer, 10 years", vac: 1 },
  { title: "Plant Engineering Manager", ur: "پلانٹ انجینئرنگ منیجر", company: "Confidential (textile group)", location: "Faisalabad", country: "Pakistan", type: "Full-time", min: 700000, max: 950000, exp: "B.E Mechanical + 10 years", vac: 1 },
  { title: "Chief Nurse – Tertiary Hospital", ur: "چیف نرس – ٹرشری ہسپتال", company: "Confidential (private hospital)", location: "Karachi", country: "Pakistan", type: "Full-time", min: 600000, max: 850000, exp: "BSN/MSN + 12 years", vac: 1 },
  { title: "Construction Project Director", ur: "کنسٹرکشن پروجیکٹ ڈائریکٹر", company: "Confidential (real-estate developer)", location: "Riyadh", country: "Saudi Arabia", type: "Overseas", min: 1800000, max: 2500000, exp: "B.Sc Civil + 15 years", vac: 1 },
  { title: "Hotel General Manager", ur: "ہوٹل جنرل منیجر", company: "Confidential (5-star hotel group)", location: "Dubai", country: "UAE", type: "Overseas", min: 1500000, max: 2200000, exp: "15 years, 5 as GM", vac: 1, feat: true },
  { title: "Head of Sales – Pharmaceuticals", ur: "ہیڈ آف سیلز – فارماسیوٹیکلز", company: "Confidential (multinational pharma)", location: "Lahore", country: "Pakistan", type: "Full-time", min: 900000, max: 1300000, exp: "MBA + 10 years", vac: 1, feat: true },
  { title: "Chief Financial Officer – FMCG", ur: "چیف فنانشل آفیسر – ایف ایم سی جی", company: "Confidential (FMCG group)", location: "Karachi", country: "Pakistan", type: "Full-time", min: 1200000, max: 1800000, exp: "CA/ACCA + 12 years", vac: 1, feat: true },
];

/**
 * Blue-collar agency (recruiting-04): drivers, trades and labour only, two or three jobs for every trade tile and hero
 * button of the template (construction, driver, electrician, welder, hvac / technician, security, labour), so a
 * search does not end on a single card. No nurse or hotel jobs: the template's tiles are trades.
 */
const BLUE_COLLAR_JOBS: JobSeed[] = [
  JOBS[7],
  { title: "Plumber", ur: "پلمبر", company: "Capital Facilities Management", location: "Abu Dhabi", country: "UAE", type: "Overseas", min: 120000, max: 150000, exp: "2+ years", vac: 20 },
  { title: "Diesel Mechanic / Technician", ur: "ڈیزل مکینک / ٹیکنیشن", company: "Eastern Province Motors", location: "Dammam", country: "Saudi Arabia", type: "Overseas", min: 140000, max: 175000, exp: "3 years, trade test", vac: 10 },
  JOBS[10],
  { title: "Mason (Block & Plaster) – Construction", ur: "مستری (بلاک اور پلستر) – کنسٹرکشن", company: "Oman Build Group", location: "Muscat", country: "Oman", type: "Overseas", min: 110000, max: 135000, exp: "Trade test required", vac: 40 },
  { title: "Steel Fixer – Construction", ur: "اسٹیل فکسر – کنسٹرکشن", company: "Red Sea Contracting Co.", location: "Jeddah", country: "Saudi Arabia", type: "Overseas", min: 115000, max: 140000, exp: "3 years, trade test", vac: 35 },
  { title: "MIG/TIG Welder", ur: "مِگ / ٹِگ ویلڈر", company: "Gulf Steel Fabricators", location: "Jeddah", country: "Saudi Arabia", type: "Overseas", min: 135000, max: 165000, exp: "Trade test required", vac: 15 },
  JOBS[3],
  { title: "Building Electrician", ur: "بلڈنگ الیکٹریشن", company: "Doha Building Systems", location: "Doha", country: "Qatar", type: "Overseas", min: 130000, max: 160000, exp: "Trade test required", vac: 25 },
  JOBS[1],
  JOBS[9],
  { title: "Light Vehicle Driver (LTV)", ur: "لائٹ وہیکل ڈرائیور (ایل ٹی وی)", company: "Gulf Fleet Services", location: "Riyadh", country: "Saudi Arabia", type: "Overseas", min: 120000, max: 145000, exp: "2+ years", vac: 30 },
  JOBS[0],
].map((j) => ({ ...j, feat: /heavy duty driver|electrician – industrial|welder 6g|construction labour/i.test(j.title) }));

/** Senior titles (executive search): a single hire with professional requirements, not a trade crew with a labour visa. */
const SENIOR_TITLE = /\b(manager|director|chief|head|gm)\b/i;
/** Clinical roles a healthcare recruiter places against a licence (see jobTexts). */
const HEALTH_TITLE = /\b(doctor|physician|medical officer|nurse|nursing|pharmacist|physiotherapist|dentist|radiographer|surgeon|lab technologist)\b/i;

/** "a Driver" / "an Accountant" / "a UI/UX Designer". */
const article = (word: string) => (/^[aeiou]/i.test(word) && !/^(u[a-z]*\/|uni|us[aeiou]|eu)/i.test(word) ? "an" : "a");

/** Urdu names of the job cities and countries (Urdu job texts name the place in Urdu, not "Riyadh (Saudi Arabia)"). */
const PLACE_UR: Record<string, string> = {
  Dubai: "دبئی",
  "Abu Dhabi": "ابوظہبی",
  Riyadh: "ریاض",
  Jeddah: "جدہ",
  Dammam: "دمام",
  Doha: "دوحہ",
  Muscat: "مسقط",
  Manchester: "مانچسٹر",
  Miami: "میامی",
  Remote: "ریموٹ",
  UAE: "متحدہ عرب امارات",
  "Saudi Arabia": "سعودی عرب",
  Qatar: "قطر",
  Oman: "عمان",
  Pakistan: "پاکستان",
  USA: "امریکہ",
  "United Kingdom": "برطانیہ",
  Germany: "جرمنی",
};
const placeUr = (place: string) => PLACE_UR[place] ?? (CITIES[place] ? CITIES[place].ur : place);

/** The job's company inside an Urdu sentence: a Latin name is isolated (FSI…PDI) so its "&" or "." keeps its place in RTL text. */
const companyUr = (company: string) => (/^[؀-ۿ]/.test(company) ? company : `⁨${company}⁩`);

function jobTexts(j: JobSeed, city: string): { desc: LocalizedString; req: LocalizedString } {
  const cu = cityInfo(city).ur;
  const co = companyUr(j.company);
  if (j.type === "Remote")
    return {
      desc: ls(`${j.company} is hiring ${article(j.title)} ${j.title} to work remotely from Pakistan. Salary paid monthly in PKR equivalent; interviews are held online.`, `ادارہ ${co} (${placeUr(j.country)}) کو پاکستان سے ریموٹ کام کے لیے ${j.ur} درکار ہے۔ تنخواہ ماہانہ پاکستانی روپے کے برابر ادا کی جائے گی؛ انٹرویو آن لائن ہوں گے۔`),
      req: ls("Relevant degree or equivalent experience. A portfolio or GitHub profile. Reliable internet and a quiet workspace.", "متعلقہ ڈگری یا اس کے برابر تجربہ۔ پورٹ فولیو یا گِٹ ہب پروفائل۔ قابلِ اعتماد انٹرنیٹ اور پُرسکون جگہ۔"),
    };
  if (j.country === "Pakistan")
    return {
      desc: ls(`${j.company} is hiring ${article(j.title)} ${j.title} in ${j.location}. Interviews are held at our ${city} office.`, `ادارہ ${co} کو ${placeUr(j.location)} میں ${j.ur} کی ضرورت ہے۔ انٹرویو ہمارے ${cu} کے دفتر میں ہوں گے۔`),
      req: ls("Relevant degree or diploma. Experience as listed. Two professional references.", "متعلقہ ڈگری یا ڈپلومہ۔ درج کردہ تجربہ۔ دو پیشہ ورانہ حوالہ جات۔"),
    };
  // a senior role overseas (executive search: one General Manager, one Project Director) is no labour visa: "a Hotel
  // General Manager", a relocation package and professional requirements, not "… staff", GAMCA and a police certificate
  if (SENIOR_TITLE.test(j.title))
    return {
      desc: ls(`${j.company} is hiring ${article(j.title)} ${j.title} for ${j.location}, ${j.country}. The package includes housing and relocation support. Interviews are held at our ${city} office or by video call.`, `ادارہ ${co} کو ${placeUr(j.location)}، ${placeUr(j.country)} کے لیے ${j.ur} درکار ہے۔ پیکج میں رہائش اور منتقلی میں مدد شامل ہے۔ انٹرویو ہمارے ${cu} کے دفتر میں یا ویڈیو کال پر ہوں گے۔`),
      req: ls("Relevant degree and the experience listed. A valid passport. Two professional references.", "متعلقہ ڈگری اور درج کردہ تجربہ۔ کارآمد پاسپورٹ۔ دو پیشہ ورانہ حوالہ جات۔"),
    };
  // a doctor, nurse or other clinician overseas is hired against a licence, not as "… staff" with labour-visa papers:
  // professional registration, the destination's licence exam and DataFlow verification (healthcare recruiters)
  if (HEALTH_TITLE.test(j.title))
    return {
      desc: ls(`${j.company} is hiring ${article(j.title)} ${j.title} for ${j.location}, ${j.country}. Licensing and visa processing are handled with you; interviews are held at our ${city} office or by video call.`, `ادارہ ${co} کو ${placeUr(j.location)}، ${placeUr(j.country)} کے لیے ${j.ur} درکار ہے۔ لائسنس اور ویزا کا عمل آپ کے ساتھ مل کر مکمل کیا جاتا ہے؛ انٹرویو ہمارے ${cu} دفتر میں یا ویڈیو کال پر ہوتے ہیں۔`),
      req: ls("PMDC or PNC registration and the experience listed. The destination's licence exam (Prometric, DHA or MOH) passed or booked. DataFlow verification. A valid passport.", "پی ایم ڈی سی یا پی این سی رجسٹریشن اور درج کردہ تجربہ۔ متعلقہ ملک کا لائسنس امتحان (پرومیٹرک، ڈی ایچ اے یا ایم او ایچ) پاس یا بک شدہ۔ ڈیٹا فلو تصدیق۔ کارآمد پاسپورٹ۔"),
    };
  return {
    // ("staff" only after a trade: not "Airline Ground Staff staff" / "Cabin Crew staff")
    desc: ls(`${j.company} is hiring ${j.title}${/(staff|crew)$/i.test(j.title) ? "" : " staff"} for ${j.location}, ${j.country}. Accommodation and transport are provided. Interviews are held at our ${city} office.`, `ادارہ ${co} کو ${placeUr(j.location)}، ${placeUr(j.country)} کے لیے ${j.ur} درکار ہیں۔ رہائش اور ٹرانسپورٹ فراہم کی جاتی ہے۔ انٹرویو ہمارے ${cu} کے دفتر میں ہوں گے۔`),
    req: ls("Valid passport with 2+ years validity. Relevant experience. Medical fitness (GAMCA for Gulf). Police character certificate.", "کم از کم 2 سال کی میعاد والا پاسپورٹ۔ متعلقہ تجربہ۔ طبی فٹنس (خلیجی ممالک کے لیے گامکا)۔ پولیس کریکٹر سرٹیفکیٹ۔"),
  };
}

async function seedRecruiting(db: Db, tenantId: string, city: string, profile: Profile) {
  if ((await db.job.count({ where: { tenantId } })) === 0) {
    // created in list order: the last ones are the newest on /jobs
    for (const j of profile.jobs ?? JOBS) {
      const { desc, req } = jobTexts(j, city);
      await db.job.create({
        data: {
          tenantId,
          slug: slugify(`${j.title}-${j.location}`),
          title: J(ls(j.title, j.ur)),
          company: j.company,
          location: j.location,
          country: j.country,
          type: j.type,
          salaryMin: j.min,
          salaryMax: j.max,
          // no free-text salary (salaryText stays {}): the app formats min–max itself, in both languages
          experience: J(seedLabel(j.exp)),
          description: J(desc),
          requirements: J(req),
          vacancies: j.vac,
          // no deadline ("open until filled"): the demo is not re-seeded every week, and dated deadlines closed the
          // jobs a month later, so the trade tiles showed "No jobs match"
          deadline: null,
          isFeatured: j.feat ?? false,
        },
      });
    }
  }
  const services: ServiceSeed[] =
    profile.services === "it"
      ? [
          { name: "Technical Screening", ur: "تکنیکی جانچ", summary: "Every candidate passes a practical coding interview with one of our engineers before you meet them.", summaryUr: "ہر امیدوار آپ سے ملنے سے پہلے ہمارے کسی انجینئر کے ساتھ عملی کوڈنگ انٹرویو پاس کرتا ہے۔", icon: "CodeXml", img: T.it[1] },
          { name: "Remote Team Hiring", ur: "ریموٹ ٹیم ہائرنگ", summary: "Pre-screened developers, QA and DevOps engineers for international remote teams, with payroll in PKR.", summaryUr: "بین الاقوامی ریموٹ ٹیموں کے لیے جانچے ہوئے ڈیولپرز، کیو اے اور ڈیو اوپس انجینئرز، پاکستانی روپے میں پے رول کے ساتھ۔", priceNote: "Fee per successful hire", icon: "Globe", img: T.it[2] },
          { name: "CV & GitHub Review", ur: "سی وی اور گِٹ ہب ریویو", summary: "A senior engineer reviews your CV, GitHub and portfolio and tells you what to fix before you apply.", summaryUr: "ایک سینئر انجینئر آپ کا سی وی، گِٹ ہب اور پورٹ فولیو دیکھ کر بتاتا ہے کہ درخواست سے پہلے کیا بہتر کریں۔", priceFrom: 3000, icon: "FileText", img: T.it[0] },
        ]
      : profile.services === "executive"
        ? [
            { name: "Executive Search", ur: "ایگزیکٹو سرچ", summary: "Confidential headhunting for managers, directors and specialists, with a reference-checked shortlist in two to three weeks.", summaryUr: "مینیجرز، ڈائریکٹرز اور ماہرین کی رازدارانہ تلاش، دو سے تین ہفتوں میں تصدیق شدہ امیدواروں کی مختصر فہرست کے ساتھ۔", priceNote: "Fee per successful hire", icon: "Search", img: T.interview[3] },
            { name: "Leadership Assessment", ur: "قیادت کی جانچ", summary: "Structured interviews and psychometric assessment of senior candidates before you meet them.", summaryUr: "آپ سے ملاقات سے پہلے سینئر امیدواروں کے منظم انٹرویو اور نفسیاتی جانچ۔", icon: "ClipboardCheck", img: T.interview[4] },
            { name: "Salary Benchmarking", ur: "تنخواہ کا موازنہ", summary: "Market pay data for senior roles in Pakistan and the Gulf, so your offer lands the first time.", summaryUr: "پاکستان اور خلیج میں سینئر عہدوں کی تنخواہوں کا مارکیٹ ڈیٹا، تاکہ آپ کی پیشکش پہلی بار میں قبول ہو۔", priceFrom: 25000, icon: "Scale", img: "1552664730-d307ca884978" },
          ]
        : profile.services === "office"
        ? [
            { name: "Professional CV Writing", ur: "پروفیشنل سی وی رائٹنگ", summary: "ATS-friendly CVs written by HR professionals, delivered in 48 hours.", summaryUr: "ایچ آر ماہرین کے لکھے ATS کے مطابق سی وی، 48 گھنٹوں میں۔", priceFrom: 2500, icon: "FileText", img: T.interview[2] },
            { name: "Interview Coaching", ur: "انٹرویو کوچنگ", summary: "Mock interviews with HR managers for banking, sales, finance and customer-service roles.", summaryUr: "بینکنگ، سیلز، فنانس اور کسٹمر سروس کے عہدوں کے لیے ایچ آر منیجرز کے ساتھ فرضی انٹرویو۔", priceFrom: 3500, icon: "MessagesSquare", img: T.interview[1] },
            { name: "Hiring for Employers", ur: "آجروں کے لیے بھرتی", summary: "Shortlists of screened candidates for office roles within a week, with a free replacement in the first 90 days.", summaryUr: "دفتری عہدوں کے لیے ایک ہفتے میں جانچے ہوئے امیدواروں کی فہرست، پہلے 90 دن میں مفت متبادل کے ساتھ۔", priceNote: "Fee per successful hire", icon: "Briefcase", img: T.interview[4] },
          ]
        : [
            { name: "Professional CV Writing", ur: "پروفیشنل سی وی رائٹنگ", summary: "ATS-friendly CVs written by HR professionals, delivered in 48 hours.", summaryUr: "ایچ آر ماہرین کے لکھے ATS کے مطابق سی وی، 48 گھنٹوں میں۔", priceFrom: 2500, icon: "FileText", img: T.interview[2] },
            { name: "Visa Processing (Gulf)", ur: "ویزا پروسیسنگ (خلیج)", summary: "Work visa stamping, GAMCA medical, protector and document attestation.", summaryUr: "ورک ویزا اسٹیمپنگ، گامکا میڈیکل، پروٹیکٹر اور دستاویزات کی تصدیق۔", priceFrom: 15000, icon: "Stamp", img: T.visa[0] },
            { name: "Overseas Placement", ur: "بیرون ملک ملازمت", summary: "Licensed OEP (Bureau of Emigration) placement in UAE, KSA, Qatar and Oman.", summaryUr: "یو اے ای، سعودی عرب، قطر اور عمان میں لائسنس یافتہ او ای پی (بیورو آف امیگریشن) کے ذریعے تعیناتی۔",             // the last pool photo: the hero takes the first one, and a service card should not repeat it
            priceNote: "Fee per demand letter", icon: "Plane", img: (profile.pool ?? T.labour).at(-1) },
          ];
  await seedServices(db, tenantId, services, "recruiting");
  await seedTeam(db, tenantId, profile.team ?? [
    { name: "Muhammad Asif Chaudhry", nameUr: "محمد آصف چودھری", role: "Managing Director", roleUr: "منیجنگ ڈائریکٹر", bio: "20 years in overseas manpower with 12,000+ placements across the Gulf.", bioUr: "بیرون ملک افرادی قوت کے شعبے میں 20 سال، خلیجی ممالک میں 12,000 سے زائد تعیناتیاں۔", img: DESI_MEN[2] },
    { name: "Sana Malik", nameUr: "ثنا ملک", role: "HR & Placement Manager", roleUr: "ایچ آر اور پلیسمنٹ منیجر", bio: "Screens and shortlists candidates for employers in the Gulf and Pakistan.", bioUr: "خلیج اور پاکستان کے آجروں کے لیے امیدواروں کی جانچ اور شارٹ لسٹنگ کرتی ہیں۔", img: WOMEN[0] },
    { name: "Bilal Ahmed", nameUr: "بلال احمد", role: "Visa & Documentation Officer", roleUr: "ویزا اور دستاویزات آفیسر", bio: "Handles protector, attestation and GAMCA medical coordination.", bioUr: "پروٹیکٹر، دستاویزات کی تصدیق اور گامکا میڈیکل کی ذمہ داری سنبھالتے ہیں۔", img: MEN[1] },
  ]);
}

/* ------------------------------------------------------------------ */
/* travel                                                               */
/* ------------------------------------------------------------------ */

async function seedTravel(db: Db, tenantId: string, profile: Profile = {}) {
  if ((await db.travelPackage.count({ where: { tenantId } })) === 0) {
    const it = (days: string[]) => days.map((t, i) => ({ day: i + 1, title: seedLabel(t.split(":")[0]), description: seedLabel(t.split(":").slice(1).join(":").trim()) }));
    const pk = [
      { title: "Umrah Economy – 14 Days", ur: "عمرہ اکانومی – 14 دن", dest: "Makkah & Madinah", destUr: "مکہ اور مدینہ", kind: "UMRAH", days: 14, nights: 13, price: 245000, note: "per person, quad sharing", img: [T.umrah[0], T.umrah[1]], feat: true, it: it(["Departure: Fly Lahore → Jeddah, transfer to Makkah hotel (800m from Haram).", "Makkah: Perform Umrah with our guide.", "Makkah: Ziyarat of Jabal-e-Noor, Jabal-e-Thawr, Mina, Arafat.", "Madinah: Bus transfer, hotel 300m from Masjid-e-Nabwi.", "Madinah: Ziyarat of Quba, Uhud, Qiblatain.", "Return: Fly Madinah → Lahore."]), inc: ["Return airfare", "Visa", "Hotels", "Transport", "Ziyarat"], exc: ["Meals", "Personal expenses"] },
      { title: "Umrah Premium – 10 Days (5★)", ur: "عمرہ پریمیم – 10 دن (5 اسٹار)", dest: "Makkah & Madinah", destUr: "مکہ اور مدینہ", kind: "UMRAH", days: 10, nights: 9, price: 465000, note: "per person, double sharing", img: [T.umrah[2], T.umrah[3]], feat: true, it: it(["Departure: Direct flight, VIP transfer to Swissotel Makkah.", "Makkah: Umrah and Haram visits.", "Madinah: Anwar Al Madinah Mövenpick, 5 nights.", "Return: Direct flight home."]), inc: ["Return airfare", "Visa", "5-star hotels with breakfast", "Private transport"], exc: ["Lunch & dinner"] },
      { title: "Hunza Valley – 5 Days", ur: "وادی ہنزہ – 5 دن", dest: "Hunza, Gilgit-Baltistan", destUr: "ہنزہ، گلگت بلتستان", kind: "TOUR", days: 5, nights: 4, price: 38000, note: "per person, from Islamabad", img: [T.north[0], T.north[6]], feat: true, it: it(["Islamabad → Naran: Drive via Kaghan valley, night in Naran.", "Naran → Hunza: Babusar Top, Rakaposhi view point, night in Karimabad.", "Hunza: Baltit Fort, Altit Fort, Eagle's Nest sunset.", "Attabad Lake & Passu Cones: Boating, Hussaini bridge, Khunjerab optional.", "Return: Hunza → Islamabad via KKH."]), inc: ["Transport (coaster/AC)", "Hotels", "Breakfast", "Tour guide"], exc: ["Lunch, dinner", "Entry tickets"] },
      { title: "Skardu & Deosai – 7 Days", ur: "اسکردو اور دیوسائی – 7 دن", dest: "Skardu, Gilgit-Baltistan", destUr: "اسکردو، گلگت بلتستان", kind: "TOUR", days: 7, nights: 6, price: 62000, note: "per person, by air", img: [T.north[1], T.north[4]], it: it(["Fly Islamabad → Skardu: Check in, Shangrila Resort visit.", "Shigar: Shigar Fort, cold desert.", "Deosai Plains: Sheosar Lake, wildlife.", "Khaplu: Khaplu Palace, Chaqchan mosque.", "Upper Kachura Lake: Boating and lunch.", "Free day: Skardu bazaar.", "Return flight."]), inc: ["Airfare", "Hotels", "Jeep", "Breakfast"], exc: ["Meals", "Personal expenses"] },
      { title: "Swat & Kalam – 3 Days", ur: "سوات اور کالام – 3 دن", dest: "Swat, KPK", destUr: "سوات، خیبر پختونخوا", kind: "TOUR", days: 3, nights: 2, price: 18500, note: "per person, from Lahore", img: [T.north[3], T.north[5]], it: it(["Lahore → Malam Jabba: Chair lift, zip line.", "Kalam: Ushu forest, Mahodand lake jeep ride.", "Return: Fizagat park, Mingora bazaar."]), inc: ["Transport", "Hotels", "Breakfast"], exc: ["Lunch, dinner", "Jeep to Mahodand"] },
      { title: "Dubai City Break – 4 Days", ur: "دبئی سٹی بریک – 4 دن", dest: "Dubai, UAE", destUr: "دبئی، متحدہ عرب امارات", kind: "TOUR", days: 4, nights: 3, price: 145000, note: "per person, double sharing, incl. visa", img: [T.dubai[0], T.dubai[1]], feat: true, it: it(["Arrival: Airport transfer, Dubai Marina dhow cruise dinner.", "City tour: Burj Khalifa (124th floor), Dubai Mall, Jumeirah mosque.", "Desert safari: Dune bashing, BBQ dinner, belly dance show.", "Departure: Shopping at Deira gold souk, airport transfer."]), inc: ["Airfare", "Visa", "4-star hotel", "Tours"], exc: ["Lunches", "Optional tours"] },
      { title: "Istanbul & Cappadocia – 7 Days", ur: "استنبول اور کپاڈوکیہ – 7 دن", dest: "Istanbul, Turkey", destUr: "استنبول، ترکی", kind: "TOUR", days: 7, nights: 6, price: 265000, note: "per person, double sharing", img: [T.turkey[0], T.turkey[1]], feat: true, it: it(["Arrival: Istanbul, Sultanahmet walk.", "Old city: Blue Mosque, Hagia Sophia, Grand Bazaar.", "Bosphorus: Cruise and Dolmabahçe Palace.", "Fly to Cappadocia: Göreme open-air museum.", "Cappadocia: Sunrise balloon ride (optional), underground city.", "Return to Istanbul: Taksim and Istiklal Street.", "Departure."]), inc: ["Airfare", "Hotels with breakfast", "Domestic flight", "Guided tours"], exc: ["Visa fee", "Balloon ride"] },
      { title: "Malaysia – Kuala Lumpur & Langkawi 6 Days", ur: "ملائیشیا – کوالالمپور اور لنکاوی 6 دن", dest: "Malaysia", destUr: "ملائیشیا", kind: "HONEYMOON", days: 6, nights: 5, price: 198000, note: "per person, double sharing", img: [T.malaysia[0], T.malaysia[1]], it: it(["Kuala Lumpur: Petronas Towers, KL Tower.", "Genting Highlands: Cable car & theme park.", "Fly to Langkawi: Beach hotel.", "Langkawi: Island hopping, Sky Bridge.", "Free day: Duty-free shopping.", "Return via KL."]), inc: ["Airfare", "Hotels", "Breakfast", "Transfers"], exc: ["Visa fee", "Meals"] },
      { title: "Maldives Honeymoon – 5 Days", ur: "مالدیپ ہنی مون – 5 دن", dest: "Maldives", destUr: "مالدیپ", kind: "HONEYMOON", days: 5, nights: 4, price: 325000, note: "per person, water villa, half board", img: [T.beach[0], T.flight[0]], it: it(["Arrival: Speedboat to the resort.", "Island day: Snorkelling and sunset cruise.", "Spa day: Couple's massage and beach dinner.", "Free day: Water sports.", "Departure."]), inc: ["Airfare", "Water villa", "Breakfast & dinner", "Speedboat transfers"], exc: ["Lunch", "Excursions"] },
      { title: "Baku, Azerbaijan – 5 Days", ur: "باکو، آذربائیجان – 5 دن", dest: "Baku, Azerbaijan", destUr: "باکو، آذربائیجان", kind: "TOUR", days: 5, nights: 4, price: 172000, note: "per person, double sharing, e-visa included", img: [T.baku[0], T.flight[0]], it: it(["Arrival: Old City walking tour, Maiden Tower.", "Gobustan: Mud volcanoes, rock art.", "Absheron: Ateshgah fire temple, Yanar Dag.", "Gabala day trip: Tufandag cable car.", "Departure."]), inc: ["Airfare", "E-visa", "Hotel", "Tours"], exc: ["Lunch, dinner"] },
    ];
    // a profile's packages come first and are the featured ones (a honeymoon agency featured Umrah and Hunza)
    const chosen = profile.packages ?? [];
    const rank = (title: string) => (chosen.includes(title) ? chosen.indexOf(title) : chosen.length);
    const ordered = chosen.length ? [...pk].sort((a, b) => rank(a.title) - rank(b.title)) : pk;
    for (const [i, p] of ordered.entries()) {
      // monthly departures for half a year, each package on its own dates (every first departure was the same day)
      const first = 10 + ((i * 9) % 28);
      const departures = [0, 1, 2, 3, 4, 5].map((m) => new Date(Date.now() + (first + m * 30) * 86_400_000).toISOString().slice(0, 10));
      await db.travelPackage.create({
        data: {
          tenantId,
          slug: slugify(p.title),
          title: J(ls(p.title, p.ur)),
          destination: p.dest,
          destinationLabel: J(ls(p.dest, p.destUr)),
          kind: p.kind,
          days: p.days,
          nights: p.nights,
          price: p.price,
          priceNote: J(seedLabel(p.note)),
          images: p.img.map((k) => u(k)),
          summary: J(ls(`${p.days} days / ${p.nights} nights in ${p.dest}. Hassle-free, fully guided, with 24/7 WhatsApp support.`, `${p.destUr} میں ${p.days} دن اور ${p.nights} راتیں۔ بے فکر، مکمل رہنمائی کے ساتھ، اور 24/7 واٹس ایپ سپورٹ۔`)),
          itinerary: J(p.it),
          inclusions: J(p.inc.map(seedLabel)),
          exclusions: J(p.exc.map(seedLabel)),
          departures: J(departures),
          isFeatured: chosen.length ? chosen.includes(p.title) : (p.feat ?? false),
          sortOrder: i,
        },
      });
    }
  }
  await seedServices(db, tenantId, [
    {
      name: "Visa Consultancy",
      ur: "ویزا کنسلٹنسی",
      summary: "Visit visas for UAE, Turkey, Malaysia, Schengen and UK with document guidance.",
      summaryUr: "یو اے ای، ترکی، ملائیشیا، شینگن اور یو کے کے وزٹ ویزے، دستاویزات کی مکمل رہنمائی کے ساتھ۔",
      priceFrom: 5000,
      priceNote: "service fee, excl. embassy fee",
      icon: "Stamp",
      img: T.visa[0],
      features: [li("Passport valid for 6+ months", "کم از کم 6 ماہ کی میعاد والا پاسپورٹ"), li("Bank statement (last 6 months)", "بینک اسٹیٹمنٹ (پچھلے 6 ماہ)"), li("Two photos, white background", "سفید پس منظر کے ساتھ دو تصاویر"), li("Hotel and ticket reservation", "ہوٹل اور ٹکٹ کی ریزرویشن")],
    },
    {
      name: "Air Ticketing",
      ur: "ایئر ٹکٹنگ",
      summary: "Domestic and international tickets on PIA, Emirates, Qatar, Saudi and more at best fares.",
      summaryUr: "پی آئی اے، ایمریٹس، قطر، سعودیہ اور دیگر ایئرلائنز کے اندرون و بیرون ملک ٹکٹ بہترین کرایوں پر۔",
      icon: "Plane",
      priceNote: "Best fare guarantee",
      img: T.flight[0],
      features: [li("All major airlines", "تمام بڑی ایئرلائنز"), li("Group and Umrah fares", "گروپ اور عمرہ کرائے"), li("Date changes handled", "تاریخ کی تبدیلی کی سہولت"), li("E-ticket on WhatsApp", "واٹس ایپ پر ای ٹکٹ")],
    },
    {
      name: "Hotel Booking",
      ur: "ہوٹل بکنگ",
      summary: "Hotels in Makkah, Madinah, Dubai and across Pakistan with confirmed vouchers.",
      summaryUr: "مکہ، مدینہ، دبئی اور پورے پاکستان میں کنفرم واؤچر کے ساتھ ہوٹل بکنگ۔",
      icon: "Hotel",
      img: T.hospitality[0],
      features: [li("Hotels near the Haram", "حرم کے قریب ہوٹل"), li("Confirmed vouchers", "کنفرم واؤچر"), li("Family rooms", "فیملی رومز"), li("Pay in PKR", "پاکستانی روپے میں ادائیگی")],
    },
    {
      name: "Travel Insurance",
      ur: "ٹریول انشورنس",
      summary: "Schengen-compliant travel insurance issued within an hour.",
      summaryUr: "شینگن کے مطابق ٹریول انشورنس، ایک گھنٹے میں جاری۔",
      priceFrom: 3500,
      icon: "ShieldCheck",
      img: T.visa[1],
      features: [li("Schengen compliant", "شینگن کے مطابق"), li("Issued within an hour", "ایک گھنٹے میں جاری"), li("Medical and trip cover", "میڈیکل اور سفر کی کوریج"), li("Family plans", "فیملی پلانز")],
    },
  ], "travel");
  await seedTeam(db, tenantId, [
    { name: "Hafiz Naveed Iqbal", nameUr: "حافظ نوید اقبال", role: "Umrah Group Leader", roleUr: "عمرہ گروپ لیڈر", bio: "Has led 60+ Umrah groups and guides pilgrims through every ritual.", bioUr: "60 سے زائد عمرہ گروپس کی قیادت کر چکے ہیں اور ہر رکن میں زائرین کی رہنمائی کرتے ہیں۔", img: MEN[2] },
    { name: "Ayesha Rehman", nameUr: "عائشہ رحمان", role: "Tour Consultant", roleUr: "ٹور کنسلٹنٹ", bio: "Plans northern-areas and international holidays tailored to families.", bioUr: "خاندانوں کے لیے شمالی علاقوں اور بین الاقوامی چھٹیوں کی منصوبہ بندی کرتی ہیں۔", img: WOMEN[0] },
  ]);
}

/* ------------------------------------------------------------------ */
/* real estate                                                          */
/* ------------------------------------------------------------------ */

async function seedRealEstate(db: Db, tenantId: string, city: string, profile: Profile = {}) {
  const cu = cityInfo(city).ur;
  await seedServices(db, tenantId, [
    { name: "Buying & Selling", ur: "خرید و فروخت", summary: "Verified houses, plots and apartments with document checks and price negotiation.", summaryUr: "دستاویزات کی جانچ اور قیمت پر بات چیت کے ساتھ تصدیق شدہ گھر، پلاٹ اور اپارٹمنٹس۔", icon: "Home", img: IMG.realestate[0] },
    { name: "Rentals & Property Management", ur: "کرایہ داری اور پراپرٹی مینجمنٹ", summary: "Tenant screening, rent agreements and upkeep for owners in Pakistan and abroad.", summaryUr: "پاکستان اور بیرون ملک مالکان کے لیے کرایہ دار کی جانچ، کرایہ نامہ اور دیکھ بھال۔", icon: "KeyRound", img: IMG.realestate[5] },
    { name: "Property Valuation", ur: "پراپرٹی ویلیوایشن", summary: "Market-based valuation reports for sale, bank finance and inheritance.", summaryUr: "فروخت، بینک فنانس اور وراثت کے لیے مارکیٹ کے مطابق ویلیوایشن رپورٹس۔", priceFrom: 10000, icon: "Calculator", img: IMG.realestate[2] },
    { name: "Transfer & Legal Support", ur: "ٹرانسفر اور قانونی معاونت", summary: "Society transfer, FBR taxes, stamp duty and power of attorney handled end to end.", summaryUr: "سوسائٹی ٹرانسفر، ایف بی آر ٹیکس، اسٹامپ ڈیوٹی اور مختار نامہ شروع سے آخر تک۔", icon: "FileCheck", img: IMG.law[3] },
  ], "realestate");
  const agents = await seedTeam(db, tenantId, [
    { name: "Raja Tanveer Ahmed", nameUr: "راجہ تنویر احمد", role: "Senior Property Consultant", roleUr: "سینئر پراپرٹی کنسلٹنٹ", bio: `Specialises in houses and plots in ${city}'s DHA and Bahria Town.`, bioUr: `${cu} کے ڈی ایچ اے اور بحریہ ٹاؤن میں گھروں اور پلاٹوں کے ماہر۔`, specialties: ["DHA", "Bahria Town", "Plots"], img: DESI_MEN[3], phone: "+923001234567" },
    { name: "Farah Siddiqui", nameUr: "فرح صدیقی", role: "Rental & Apartments Specialist", roleUr: "کرایہ اور اپارٹمنٹس اسپیشلسٹ", bio: "Helps families find apartments and rentals near schools and offices.", bioUr: "خاندانوں کو اسکولوں اور دفاتر کے قریب اپارٹمنٹس اور کرائے کے گھر تلاش کرنے میں مدد دیتی ہیں۔", specialties: ["Apartments", "Rentals"], img: DESI_WOMEN[2], phone: "+923011234567" },
    { name: "Usman Khattak", nameUr: "عثمان خٹک", role: "Commercial Property Advisor", roleUr: "کمرشل پراپرٹی ایڈوائزر", bio: "Offices, shops and plazas in prime commercial areas.", bioUr: "اہم کمرشل علاقوں میں دفاتر، دکانیں اور پلازے۔", specialties: ["Commercial", "Offices"], img: DESI_MEN[4], phone: "+923021234567" },
  ]);
  if ((await db.property.count({ where: { tenantId } })) > 0) return;
  const existingAgents = agents.length ? agents : await db.teamMember.findMany({ where: { tenantId } });
  const agentId = (i: number) => existingAgents[i % existingAgents.length]?.id ?? null;
  type PropertySeed = { title: string; ur: string; purpose: string; type: string; price: number; priceUnit?: string; area: number; unit: string; bed?: number; bath?: number; city: string; loc: string; locUr: string; feat?: boolean; a: number };
  const all: PropertySeed[] = [
    { title: "1 Kanal Brand New House – DHA Phase 6", ur: "ایک کنال نیا گھر – ڈی ایچ اے فیز 6", purpose: "SALE", type: "HOUSE", price: 95_000_000, area: 20, unit: "MARLA", bed: 5, bath: 6, city: "Lahore", loc: "DHA Phase 6, Lahore", locUr: "ڈی ایچ اے فیز 6، لاہور", feat: true, a: 0 },
    { title: "10 Marla House – Bahria Town Sector C", ur: "10 مرلہ گھر – بحریہ ٹاؤن سیکٹر سی", purpose: "SALE", type: "HOUSE", price: 42_500_000, area: 10, unit: "MARLA", bed: 4, bath: 5, city: "Lahore", loc: "Bahria Town Sector C, Lahore", locUr: "بحریہ ٹاؤن سیکٹر سی، لاہور", feat: true, a: 0 },
    { title: "5 Marla Plot – DHA Phase 9 Prism", ur: "5 مرلہ پلاٹ – ڈی ایچ اے فیز 9 پرزم", purpose: "SALE", type: "PLOT", price: 13_500_000, area: 5, unit: "MARLA", city: "Lahore", loc: "DHA Phase 9 Prism, Block K", locUr: "ڈی ایچ اے فیز 9 پرزم، بلاک کے", a: 0 },
    { title: "2-Bed Apartment for Rent – Gulberg Heights", ur: "2 بیڈ اپارٹمنٹ کرایہ پر – گلبرگ", purpose: "RENT", type: "FLAT", price: 85_000, priceUnit: "MONTHLY", area: 1250, unit: "SQFT", bed: 2, bath: 2, city: "Lahore", loc: "Gulberg III, Lahore", locUr: "گلبرگ 3، لاہور", a: 1 },
    { title: "3-Bed Apartment – Creek Vista, DHA Phase 8", ur: "3 بیڈ اپارٹمنٹ – کریک وسٹا، ڈی ایچ اے فیز 8", purpose: "SALE", type: "FLAT", price: 68_000_000, area: 2400, unit: "SQFT", bed: 3, bath: 4, city: "Karachi", loc: "Creek Vista, DHA Phase 8, Karachi", locUr: "کریک وسٹا، ڈی ایچ اے فیز 8، کراچی", feat: true, a: 1 },
    { title: "500 Sq Yd Bungalow – Clifton Block 5", ur: "500 گز بنگلہ – کلفٹن بلاک 5", purpose: "SALE", type: "HOUSE", price: 185_000_000, area: 500, unit: "SQYD", bed: 6, bath: 7, city: "Karachi", loc: "Clifton Block 5, Karachi", locUr: "کلفٹن بلاک 5، کراچی", a: 1 },
    { title: "Bahria Town Karachi Precinct 12 – 250 Sq Yd Plot", ur: "بحریہ ٹاؤن کراچی پریسنکٹ 12 – 250 گز پلاٹ", purpose: "SALE", type: "PLOT", price: 9_800_000, area: 250, unit: "SQYD", city: "Karachi", loc: "Precinct 12, Bahria Town Karachi", locUr: "پریسنکٹ 12، بحریہ ٹاؤن کراچی", a: 1 },
    // Karachi rentals (an apartments-and-rentals brand in Karachi features these)
    { title: "2-Bed Apartment for Rent – Clifton Block 2", ur: "2 بیڈ اپارٹمنٹ کرایہ پر – کلفٹن بلاک 2", purpose: "RENT", type: "FLAT", price: 120_000, priceUnit: "MONTHLY", area: 1300, unit: "SQFT", bed: 2, bath: 2, city: "Karachi", loc: "Clifton Block 2, Karachi", locUr: "کلفٹن بلاک 2، کراچی", a: 1 },
    { title: "3-Bed Apartment for Rent – DHA Phase 6", ur: "3 بیڈ اپارٹمنٹ کرایہ پر – ڈی ایچ اے فیز 6", purpose: "RENT", type: "FLAT", price: 180_000, priceUnit: "MONTHLY", area: 2000, unit: "SQFT", bed: 3, bath: 3, city: "Karachi", loc: "Bukhari Commercial, DHA Phase 6, Karachi", locUr: "بخاری کمرشل، ڈی ایچ اے فیز 6، کراچی", a: 1 },
    { title: "Studio Apartment for Rent – Gulshan-e-Iqbal", ur: "اسٹوڈیو اپارٹمنٹ کرایہ پر – گلشنِ اقبال", purpose: "RENT", type: "FLAT", price: 55_000, priceUnit: "MONTHLY", area: 650, unit: "SQFT", bed: 1, bath: 1, city: "Karachi", loc: "Block 13-D, Gulshan-e-Iqbal, Karachi", locUr: "بلاک 13 ڈی، گلشنِ اقبال، کراچی", a: 1 },
    { title: "10 Marla House – DHA Phase 2", ur: "10 مرلہ گھر – ڈی ایچ اے فیز 2", purpose: "SALE", type: "HOUSE", price: 52_000_000, area: 10, unit: "MARLA", bed: 5, bath: 5, city: "Islamabad", loc: "DHA Phase 2, Islamabad", locUr: "ڈی ایچ اے فیز 2، اسلام آباد", feat: true, a: 0 },
    { title: "1 Kanal Plot – Bahria Enclave Sector H", ur: "ایک کنال پلاٹ – بحریہ انکلیو سیکٹر ایچ", purpose: "SALE", type: "PLOT", price: 21_000_000, area: 1, unit: "KANAL", city: "Islamabad", loc: "Bahria Enclave, Islamabad", locUr: "بحریہ انکلیو، اسلام آباد", a: 0 },
    // Islamabad plots (a plots-and-investment brand in Islamabad features these)
    { title: "10 Marla Plot – DHA Phase 5, Sector A", ur: "10 مرلہ پلاٹ – ڈی ایچ اے فیز 5، سیکٹر اے", purpose: "SALE", type: "PLOT", price: 17_500_000, area: 10, unit: "MARLA", city: "Islamabad", loc: "DHA Phase 5, Sector A, Islamabad", locUr: "ڈی ایچ اے فیز 5، سیکٹر اے، اسلام آباد", a: 0 },
    { title: "5 Marla Plot – B-17 Multi Gardens", ur: "5 مرلہ پلاٹ – بی 17 ملٹی گارڈنز", purpose: "SALE", type: "PLOT", price: 6_800_000, area: 5, unit: "MARLA", city: "Islamabad", loc: "B-17 Multi Gardens, Islamabad", locUr: "بی 17 ملٹی گارڈنز، اسلام آباد", a: 0 },
    { title: "2-Bed Apartment for Rent – Gulberg Greens", ur: "2 بیڈ اپارٹمنٹ کرایہ پر – گلبرگ گرینز", purpose: "RENT", type: "FLAT", price: 95_000, priceUnit: "MONTHLY", area: 1100, unit: "SQFT", bed: 2, bath: 2, city: "Islamabad", loc: "Gulberg Greens, Islamabad", locUr: "گلبرگ گرینز، اسلام آباد", a: 1 },
    { title: "1 Kanal House for Rent – F-10/3", ur: "ایک کنال گھر کرایہ پر – ایف 10/3", purpose: "RENT", type: "HOUSE", price: 350_000, priceUnit: "MONTHLY", area: 20, unit: "MARLA", bed: 6, bath: 6, city: "Islamabad", loc: "F-10/3, Islamabad", locUr: "ایف 10/3، اسلام آباد", a: 2 },
    { title: "Office Space 2,000 Sq Ft – Blue Area", ur: "آفس اسپیس 2,000 مربع فٹ – بلیو ایریا", purpose: "RENT", type: "COMMERCIAL", price: 400_000, priceUnit: "MONTHLY", area: 2000, unit: "SQFT", city: "Islamabad", loc: "Jinnah Avenue, Blue Area, Islamabad", locUr: "جناح ایونیو، بلیو ایریا، اسلام آباد", feat: true, a: 2 },
    { title: "4 Kanal Farmhouse – Bedian Road", ur: "4 کنال فارم ہاؤس – بیدیاں روڈ", purpose: "SALE", type: "FARMHOUSE", price: 120_000_000, area: 4, unit: "KANAL", bed: 4, bath: 4, city: "Lahore", loc: "Bedian Road, Lahore", locUr: "بیدیاں روڈ، لاہور", a: 0 },
  ];
  // the demo's own city first (and featured), then the rest; a rentals brand lists its rentals and apartments first,
  // a plots brand its plots, and features only those
  const rank = (p: PropertySeed) =>
    profile.realestate === "rentals" ? (p.purpose === "RENT" ? 0 : p.type === "FLAT" ? 1 : 2) : profile.realestate === "plots" ? (p.type === "PLOT" ? 0 : 1) : 0;
  const local = all.filter((p) => p.city === city).sort((a, b) => rank(a) - rank(b));
  // `localOnly`: a single-city agency (the Islamabad plots brand listed Karachi and Lahore homes too)
  const others = profile.localOnly ? [] : all.filter((p) => p.city !== city).sort((a, b) => rank(a) - rank(b)).map((p) => ({ ...p, feat: false }));
  const props = local.length ? [...local.map((p) => ({ ...p, feat: !profile.realestate || rank(p) <= (profile.realestate === "rentals" ? 1 : 0) })), ...others] : all;
  // photos that show the listing's type: houses, apartment blocks + interiors, empty plots, offices, a farmhouse
  const HOUSES = ["1564013799919-ab600027ffc6", "1568605114967-8130f3a36994", "1580587771525-78b9dba3b914", "1512917774080-9991f1c4c750", "1600596542815-ffad4c1539a9", "1600585154340-be6161a56a0c"];
  const INTERIORS = ["1600607687939-ce8a6c25118c", "1502672260266-1c1ef2d93688", "1522708323590-d24dbb6b0267"];
  const PHOTOS: Record<string, string[]> = { HOUSE: HOUSES, FLAT: T.apartments, PLOT: T.plots, COMMERCIAL: T.commercial, FARMHOUSE: ["1570129477492-45c003edd2be", "1745757392529-c04da3b8a116"] };
  const seen: Record<string, number> = {};
  const photosFor = (type: string): string[] => {
    const list = PHOTOS[type] ?? HOUSES;
    const k = (seen[type] = (seen[type] ?? -1) + 1);
    const inside = INTERIORS[k % INTERIORS.length];
    return type === "PLOT" ? [list[k % list.length], list[(k + 1) % list.length], list[(k + 2) % list.length]] : [list[k % list.length], inside, list[(k + 1) % list.length]];
  };
  // Property.locationLabel (Urdu location line) is written with SQL so the seed also runs on a client generated before
  // that column existed; skipped (once) when the database has no such column yet
  let labels = true;
  for (const [i, p] of props.entries()) {
    const row = await db.property.create({
      data: {
        tenantId,
        slug: slugify(p.title),
        title: J(ls(p.title, p.ur)),
        purpose: p.purpose,
        type: p.type,
        price: p.price,
        priceUnit: p.priceUnit ?? "TOTAL",
        areaValue: p.area,
        areaUnit: p.unit,
        bedrooms: p.bed ?? null,
        bathrooms: p.bath ?? null,
        city: p.city,
        location: p.loc,
        description: J(
          ls(
            `${p.title}. Prime location in ${p.loc}. ${p.type === "PLOT" ? "Possession available, all dues clear, ideal for investment." : "Well-maintained with modern fittings, gas, electricity and water available. Contact us to arrange a visit."}`,
            `${p.ur}۔ ${p.locUr} میں بہترین لوکیشن۔ ${p.type === "PLOT" ? "قبضہ دستیاب، تمام واجبات ادا، سرمایہ کاری کے لیے بہترین۔" : "اچھی حالت، جدید فٹنگز، گیس، بجلی اور پانی دستیاب۔ وزٹ کے لیے ہم سے رابطہ کریں۔"}`,
          ),
        ),
        features: p.type === "PLOT" ? ["Corner", "Possession", "Near park"] : ["Parking", "Servant quarter", "Backup generator", "Near mosque & school"],
        images: photosFor(p.type).map((id) => u(id)),
        agentId: agentId(p.a),
        isFeatured: p.feat ?? false,
        sortOrder: i,
      },
    });
    if (labels) {
      try {
        await db.$executeRaw`UPDATE "Property" SET "locationLabel" = ${JSON.stringify(ls(p.loc, p.locUr))}::jsonb WHERE "id" = ${row.id}`;
      } catch {
        labels = false;
        console.warn("  ! seed: Property.locationLabel is missing (run the 20261001100000_property_location_label migration); Urdu locations skipped");
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/* gym                                                                  */
/* ------------------------------------------------------------------ */

async function seedGym(db: Db, tenantId: string, profile: Profile) {
  const yoga = profile.gym === "yoga";
  const women = profile.gym === "women";
  // a CrossFit box (gym-04): no Zumba, ladies or yoga classes
  const crossfit = profile.gym === "crossfit";
  if ((await db.membershipPlan.count({ where: { tenantId } })) === 0) {
    await db.membershipPlan.createMany({
      data: yoga
        ? [
            { tenantId, name: J(ls("Monthly", "ماہانہ")), price: 7000, period: "MONTH", features: J([li("8 classes a month", "ماہانہ 8 کلاسز"), li("Mats and props provided", "میٹ اور سامان فراہم"), li("Any class style", "کوئی بھی کلاس")]), sortOrder: 0 },
            { tenantId, name: J(ls("Quarterly", "سہ ماہی")), price: 18000, period: "QUARTER", features: J([li("Unlimited classes", "لامحدود کلاسز"), li("1 private session", "ایک پرائیویٹ سیشن"), li("Meditation workshops", "مراقبہ ورکشاپس")]), isPopular: true, sortOrder: 1 },
            { tenantId, name: J(ls("Annual", "سالانہ")), price: 60000, period: "YEAR", features: J([li("Everything in Quarterly", "سہ ماہی پلان کی ہر سہولت"), li("1 private session a month", "ہر ماہ ایک پرائیویٹ سیشن"), li("Free studio mat", "مفت اسٹوڈیو میٹ"), li("Freeze up to 30 days", "30 دن تک ممبرشپ روکنے کی سہولت")]), sortOrder: 2 },
          ]
        : [
            { tenantId, name: J(ls("Monthly", "ماہانہ")), price: 6000, period: "MONTH", features: J([li("Gym floor access", "جم فلور تک رسائی"), li("Locker", "لاکر"), li("1 free PT session", "ایک مفت پی ٹی سیشن")]), sortOrder: 0 },
            { tenantId, name: J(ls("Quarterly", "سہ ماہی")), price: 15000, period: "QUARTER", features: J([li("Everything in Monthly", "ماہانہ پلان کی ہر سہولت"), li("All group classes", "تمام گروپ کلاسز"), li("Diet plan", "ڈائٹ پلان")]), isPopular: true, sortOrder: 1 },
            { tenantId, name: J(ls("Annual", "سالانہ")), price: 48000, period: "YEAR", features: J([li("Everything in Quarterly", "سہ ماہی پلان کی ہر سہولت"), li("4 PT sessions / month", "ہر ماہ 4 پی ٹی سیشن"), li("Free gym T-shirt", "مفت جم ٹی شرٹ"), li("Freeze up to 30 days", "30 دن تک ممبرشپ روکنے کی سہولت")]), sortOrder: 2 },
          ],
    });
  }
  const nutritionist: TeamSeed = { name: "Dr. Maria Qureshi", nameUr: "ڈاکٹر ماریہ قریشی", role: "Nutritionist", roleUr: "نیوٹریشنسٹ", bio: "Clinical nutritionist designing desi diet plans that actually work.", bioUr: "کلینیکل نیوٹریشنسٹ جو ایسے دیسی ڈائٹ پلان بناتی ہیں جو واقعی کام کرتے ہیں۔", specialties: ["Nutrition", "Diet plans"], img: WOMEN[1] };
  const hira: TeamSeed = { name: "Hira Baig", nameUr: "حرا بیگ", role: "Ladies Fitness & Zumba", roleUr: "لیڈیز فٹنس اور زومبا", bio: "Zumba and HIIT instructor with 6 years of experience in ladies-only sessions.", bioUr: "زومبا اور ہٹ انسٹرکٹر، خواتین کے سیشنز میں 6 سال کا تجربہ۔", specialties: ["Zumba", "HIIT", "Weight loss"], img: WOMEN[3] };
  const sadia: TeamSeed = { name: "Sadia Rauf", nameUr: "سعدیہ رؤف", role: yoga ? "Prenatal & Gentle Yoga" : "Yoga & Pilates", roleUr: yoga ? "پری نیٹل اور ہلکی یوگا" : "یوگا اور پیلاٹیز", bio: yoga ? "Leads prenatal and gentle yoga for beginners." : "Yoga Alliance certified teacher running the morning mobility classes.", bioUr: yoga ? "حاملہ خواتین اور نئے سیکھنے والوں کے لیے ہلکی یوگا کرواتی ہیں۔" : "یوگا الائنس سے سند یافتہ استاد، صبح کی موبلٹی کلاسز کرواتی ہیں۔", specialties: yoga ? ["Prenatal yoga", "Beginners"] : ["Yoga", "Pilates", "Mobility"], img: WOMEN[0] };
  // a yoga studio has a meditation teacher, not a gym nutritionist; its teachers are shown in the studio, not in office blazers
  const meditation: TeamSeed = { name: "Nida Hassan", nameUr: "ندا حسن", role: "Meditation & Breathwork", roleUr: "مراقبہ اور سانس کی مشق", bio: "Leads the Friday evening meditation and the weekend breathwork workshops.", bioUr: "جمعہ کی شام مراقبہ اور ویک اینڈ پر سانس کی مشق کی ورکشاپس کرواتی ہیں۔", specialties: ["Meditation", "Breathwork"], img: T.yoga[5] };
  const maham: TeamSeed = { name: "Coach Maham Ali", nameUr: "کوچ ماہم علی", role: "Olympic Lifting & Mobility", roleUr: "اولمپک لفٹنگ اور موبلٹی", bio: "CrossFit L1 coach who teaches the Olympic lifts and runs the mobility and recovery sessions.", bioUr: "کراس فٹ لیول 1 کوچ، اولمپک لفٹس سکھاتی ہیں اور موبلٹی اور ریکوری سیشنز کرواتی ہیں۔", specialties: ["Olympic lifting", "Mobility"], img: WOMEN[3] };
  const team: TeamSeed[] = yoga
    ? [
        { name: "Ayesha Siddiqui", nameUr: "عائشہ صدیقی", role: "Lead Yoga Teacher", roleUr: "لیڈ یوگا ٹیچر", bio: "500-hour certified Hatha and Vinyasa teacher with 10 years of practice.", bioUr: "500 گھنٹے کی سند یافتہ ہٹھا اور وِنیاسا ٹیچر، 10 سال کی مشق۔", specialties: ["Hatha", "Vinyasa"], img: T.yoga[3] },
        { name: "Omar Farooq", nameUr: "عمر فاروق", role: "Pilates & Mobility", roleUr: "پیلاٹیز اور موبلٹی", bio: "Physiotherapist-turned-Pilates coach focused on posture and back care.", bioUr: "فزیو تھراپسٹ سے پیلاٹیز کوچ بنے، پوسچر اور کمر کی دیکھ بھال پر توجہ۔", specialties: ["Pilates", "Back care"], img: "1758599879661-a656f9678ce2" },
        sadia,
        meditation,
      ]
    : women
      ? [
          { name: "Coach Amna Tariq", nameUr: "کوچ آمنہ طارق", role: "Head Trainer – Strength", roleUr: "ہیڈ ٹرینر – اسٹرینتھ", bio: "Certified strength coach specialising in women's strength and post-natal fitness.", bioUr: "خواتین کی اسٹرینتھ اور زچگی کے بعد فٹنس کی ماہر سرٹیفائیڈ کوچ۔", specialties: ["Strength", "Post-natal"], img: WOMEN[4] },
          hira,
          sadia,
          nutritionist,
        ]
      : [
          { name: "Coach Shahzaib Khan", nameUr: "کوچ شاہ زیب خان", role: "Head Trainer – Strength", roleUr: "ہیڈ ٹرینر – اسٹرینتھ", bio: "Certified S&C coach, former national-level powerlifter.", bioUr: "سرٹیفائیڈ اسٹرینتھ اینڈ کنڈیشننگ کوچ، سابق قومی سطح کے پاور لفٹر۔", specialties: ["Powerlifting", "Hypertrophy"], img: MEN[2] },
          crossfit ? maham : hira,
          { name: "Danish Ali", nameUr: "دانش علی", role: "CrossFit & Conditioning", roleUr: "کراس فٹ اور کنڈیشننگ", bio: "CrossFit L2 trainer, runs the morning conditioning classes.", bioUr: "کراس فٹ لیول 2 ٹرینر، صبح کی کنڈیشننگ کلاسز کرواتے ہیں۔", specialties: ["CrossFit", "Conditioning"], img: MEN[0] },
          nutritionist,
        ];
  const trainers = await seedTeam(db, tenantId, team);
  if ((await db.classSchedule.count({ where: { tenantId } })) === 0) {
    const t = trainers.length ? trainers : await db.teamMember.findMany({ where: { tenantId }, orderBy: { sortOrder: "asc" } });
    const tid = (i: number) => t[i % Math.max(1, t.length)]?.id ?? null;
    type ClassRow = [string, string, number, string, string, number, string];
    const classes: ClassRow[] = yoga
      ? [
          ["Morning Hatha", "صبح کی ہٹھا یوگا", 1, "07:00", "08:00", 0, "Beginner"],
          ["Pilates Mat", "پیلاٹیز میٹ", 1, "18:00", "19:00", 1, "Intermediate"],
          ["Vinyasa Flow", "وِنیاسا فلو", 2, "07:00", "08:00", 0, "Intermediate"],
          ["Prenatal Yoga", "پری نیٹل یوگا", 2, "11:00", "12:00", 2, "Beginner"],
          ["Morning Hatha", "صبح کی ہٹھا یوگا", 3, "07:00", "08:00", 0, "Beginner"],
          ["Back Care Pilates", "کمر کی دیکھ بھال – پیلاٹیز", 3, "18:00", "19:00", 1, "Beginner"],
          ["Vinyasa Flow", "وِنیاسا فلو", 4, "07:00", "08:00", 0, "Intermediate"],
          ["Prenatal Yoga", "پری نیٹل یوگا", 4, "11:00", "12:00", 2, "Beginner"],
          ["Meditation & Breathwork", "مراقبہ اور سانس کی مشق", 5, "19:00", "19:45", 3, "Beginner"],
          ["Weekend Yin Yoga", "ویک اینڈ ین یوگا", 6, "09:00", "10:15", 2, "Beginner"],
        ]
      : women
        ? [
            ["Morning Strength", "صبح کی اسٹرینتھ", 1, "08:00", "09:00", 0, "Beginner"],
            ["Ladies Zumba", "لیڈیز زومبا", 1, "11:00", "12:00", 1, "Beginner"],
            ["HIIT Burn", "ہٹ برن", 2, "08:00", "08:45", 1, "Intermediate"],
            ["Yoga & Mobility", "یوگا اور موبلٹی", 2, "11:00", "12:00", 2, "Beginner"],
            ["Strength Basics", "اسٹرینتھ بیسکس", 3, "18:00", "19:00", 0, "Beginner"],
            ["Ladies Zumba", "لیڈیز زومبا", 4, "11:00", "12:00", 1, "Beginner"],
            ["Aerobics", "ایروبکس", 4, "18:00", "19:00", 1, "Intermediate"],
            ["Yoga & Mobility", "یوگا اور موبلٹی", 5, "11:00", "12:00", 2, "Beginner"],
            ["Weekend Bootcamp", "ویک اینڈ بوٹ کیمپ", 6, "09:00", "10:30", 0, "Intermediate"],
          ]
        : crossfit
          ? [
              ["Morning WOD", "صبح کا ورک آؤٹ", 1, "07:00", "08:00", 2, "Intermediate"],
              ["Olympic Lifting", "اولمپک لفٹنگ", 1, "18:00", "19:00", 1, "Intermediate"],
              ["Strength Basics", "اسٹرینتھ بیسکس", 1, "19:15", "20:15", 0, "Beginner"],
              ["HIIT Burn", "ہٹ برن", 2, "07:00", "07:45", 2, "Advanced"],
              ["Mobility & Recovery", "موبلٹی اور ریکوری", 2, "19:00", "20:00", 1, "Beginner"],
              ["Powerlifting Club", "پاور لفٹنگ", 3, "18:00", "19:30", 0, "Advanced"],
              ["Morning WOD", "صبح کا ورک آؤٹ", 3, "07:00", "08:00", 2, "Intermediate"],
              ["Gymnastics Skills", "جمناسٹکس اسکلز", 4, "18:00", "19:00", 1, "Intermediate"],
              ["Boxing Conditioning", "باکسنگ کنڈیشننگ", 4, "19:00", "20:00", 2, "Intermediate"],
              ["Partner WOD", "پارٹنر ورک آؤٹ", 5, "18:00", "19:00", 2, "Intermediate"],
              ["Saturday Team WOD", "ہفتے کا ٹیم ورک آؤٹ", 6, "08:00", "09:30", 2, "Intermediate"],
              ["Open Gym", "اوپن جم", 0, "09:00", "11:00", 0, "Beginner"],
            ]
          : [
            ["Morning CrossFit", "صبح کراس فٹ", 1, "07:00", "08:00", 2, "Intermediate"],
            ["Ladies Zumba", "لیڈیز زومبا", 1, "11:00", "12:00", 1, "Beginner"],
            ["Strength Basics", "اسٹرینتھ بیسکس", 1, "18:00", "19:00", 0, "Beginner"],
            ["HIIT Burn", "ہٹ برن", 2, "07:00", "07:45", 2, "Advanced"],
            ["Ladies HIIT", "لیڈیز ہٹ", 2, "11:00", "12:00", 1, "Intermediate"],
            ["Powerlifting Club", "پاور لفٹنگ", 3, "18:00", "19:30", 0, "Advanced"],
            ["Morning CrossFit", "صبح کراس فٹ", 3, "07:00", "08:00", 2, "Intermediate"],
            ["Ladies Zumba", "لیڈیز زومبا", 4, "11:00", "12:00", 1, "Beginner"],
            ["Boxing Conditioning", "باکسنگ کنڈیشننگ", 4, "19:00", "20:00", 2, "Intermediate"],
            ["Strength Basics", "اسٹرینتھ بیسکس", 5, "18:00", "19:00", 0, "Beginner"],
            ["Weekend Bootcamp", "ویک اینڈ بوٹ کیمپ", 6, "08:00", "09:30", 2, "Intermediate"],
            ["Yoga & Mobility", "یوگا اور موبلٹی", 0, "09:00", "10:00", 1, "Beginner"],
          ];
    await db.classSchedule.createMany({
      data: classes.map(([n, ur, day, s, e, tr, lvl]) => ({ tenantId, name: J(ls(n, ur)), dayOfWeek: day, startTime: s, endTime: e, trainerId: tid(tr), capacity: yoga ? 14 : 20, level: lvl })),
    });
  }
  await seedServices(
    db,
    tenantId,
    yoga
      ? [
          { name: "Private Yoga Session", ur: "پرائیویٹ یوگا سیشن", summary: "One-on-one session planned around your body, goals and schedule.", summaryUr: "آپ کے جسم، اہداف اور وقت کے مطابق ون آن ون سیشن۔", priceFrom: 4000, priceNote: "per session", icon: "Flower2", img: T.yoga[6] },
          { name: "Prenatal Yoga", ur: "پری نیٹل یوگا", summary: "Gentle, doctor-approved sessions for every trimester.", summaryUr: "حمل کے ہر مرحلے کے لیے ڈاکٹر سے منظور شدہ ہلکے سیشنز۔", priceFrom: 9000, priceNote: "per month (8 classes)", icon: "HeartPulse", img: T.yoga[0] },
          { name: "Meditation Workshop", ur: "مراقبہ ورکشاپ", summary: "Weekend breathwork and meditation to manage stress and sleep better.", summaryUr: "ذہنی دباؤ کم کرنے اور بہتر نیند کے لیے ویک اینڈ پر سانس اور مراقبہ کی مشق۔", priceFrom: 3000, icon: "Sparkles", img: T.yoga[2] },
        ]
      : [
          { name: "Personal Training", ur: "پرسنل ٹریننگ", summary: "1-on-1 sessions with a certified coach, customised to your goal.", summaryUr: "سرٹیفائیڈ کوچ کے ساتھ ون آن ون سیشنز، آپ کے ہدف کے مطابق۔", priceFrom: 12000, priceNote: "per month (12 sessions)", icon: "Dumbbell", img: (women ? T.ladiesGym : T.gym)[1] },
          { name: "Diet & Nutrition Plan", ur: "ڈائٹ اور نیوٹریشن پلان", summary: "Desi-friendly meal plans with monthly follow-ups from our nutritionist.", summaryUr: "دیسی کھانوں کے مطابق میل پلان، نیوٹریشنسٹ کے ماہانہ فالو اپ کے ساتھ۔", priceFrom: 4000, icon: "Apple" },
          { name: "Body Composition Analysis", ur: "باڈی کمپوزیشن اینالسس", summary: "InBody scan with a printed report and coach consultation.", summaryUr: "ان باڈی اسکین، پرنٹ شدہ رپورٹ اور کوچ سے مشاورت۔", priceFrom: 1500, icon: "Activity" },
        ],
    "gym",
  );
}

/* ------------------------------------------------------------------ */
/* law                                                                  */
/* ------------------------------------------------------------------ */

async function seedLaw(db: Db, tenantId: string, profile: Profile) {
  const services: ServiceSeed[] = [
    { name: "Family Law", ur: "خاندانی قانون", summary: "Khula, divorce, child custody, maintenance and dower cases in family courts.", summaryUr: "خلع، طلاق، بچوں کی حوالگی، نان نفقہ اور حق مہر کے مقدمات فیملی عدالتوں میں۔", icon: "Users", featured: true },
    { name: "Property & Civil Litigation", ur: "پراپرٹی اور دیوانی مقدمات", summary: "Title disputes, illegal possession, partition suits and injunctions.", summaryUr: "ملکیت کے تنازعات، ناجائز قبضہ، تقسیم کے دعوے اور حکم امتناعی۔", icon: "Building2", featured: true },
    { name: "Criminal Defence", ur: "فوجداری دفاع", summary: "Bail (pre-arrest and post-arrest), FIR quashing, trial defence in sessions and high court.", summaryUr: "ضمانت (قبل از گرفتاری اور بعد از گرفتاری)، ایف آئی آر کا اخراج، سیشن اور ہائی کورٹ میں ٹرائل کا دفاع۔", icon: "Gavel", featured: true },
    { name: "Corporate & SECP Compliance", ur: "کارپوریٹ اور ایس ای سی پی کمپلائنس", summary: "Company registration, shareholder agreements, contracts and annual filings.", summaryUr: "کمپنی رجسٹریشن، شیئر ہولڈر معاہدے، کنٹریکٹس اور سالانہ فائلنگ۔", icon: "Briefcase" },
    { name: "Overseas Pakistanis Services", ur: "بیرون ملک پاکستانیوں کے لیے خدمات", summary: "Power of attorney, inheritance (wirasat) certificates and property matters handled remotely.", summaryUr: "مختار نامہ، وراثت سرٹیفکیٹ اور جائیداد کے معاملات دور رہتے ہوئے نمٹائے جاتے ہیں۔", icon: "Globe" },
    { name: "Taxation & FBR Matters", ur: "ٹیکس اور ایف بی آر معاملات", summary: "Income tax returns, notices, appeals before Commissioner and ATIR.", summaryUr: "انکم ٹیکس ریٹرن، نوٹسز، کمشنر اور اے ٹی آئی آر کے سامنے اپیلیں۔", icon: "Receipt" },
  ];
  // corporate practice (law-04): advisory work only, no family or criminal litigation cards
  const corporate: ServiceSeed[] = [
    services[3],
    services[5],
    { name: "Contracts & Commercial Agreements", ur: "معاہدے اور تجارتی دستاویزات", summary: "Drafting and review of supply, distribution, franchise, lease and shareholder agreements.", summaryUr: "سپلائی، ڈسٹری بیوشن، فرنچائز، لیز اور شیئر ہولڈر معاہدوں کی تیاری اور جائزہ۔", icon: "FileSignature" },
    { name: "Employment & Labour Law", ur: "ملازمت اور لیبر قوانین", summary: "Employment contracts, HR policies, EOBI and social security, and terminations done by the book.", summaryUr: "ملازمت کے معاہدے، ایچ آر پالیسیاں، ای او بی آئی اور سوشل سیکیورٹی، اور قانون کے مطابق برطرفیاں۔", icon: "UserCheck" },
    { name: "Trademarks & IP", ur: "ٹریڈ مارک اور دانشورانہ ملکیت", summary: "Trademark search and registration with IPO-Pakistan, copyright and licensing agreements.", summaryUr: "آئی پی او پاکستان میں ٹریڈ مارک کی تلاش اور رجسٹریشن، کاپی رائٹ اور لائسنسنگ معاہدے۔", icon: "BadgeCheck" },
    { ...services[1], name: "Commercial Disputes", ur: "تجارتی تنازعات", summary: "Recovery suits, banking-court matters and arbitration for companies and partnerships.", summaryUr: "کمپنیوں اور شراکت داریوں کے لیے ریکوری کے دعوے، بینکنگ کورٹ کے مقدمات اور ثالثی۔", featured: false },
  ].map((sv, i) => ({ ...sv, featured: i < 3 }));
  // family-law firm (law-03): family, custody, inheritance and the related property work; no corporate, tax or criminal
  const family: ServiceSeed[] = [
    services[0],
    { name: "Child Custody & Guardianship", ur: "بچوں کی حوالگی اور سرپرستی", summary: "Custody, visitation and guardianship petitions in the guardian courts, with the child's welfare first.", summaryUr: "گارڈین عدالتوں میں حوالگی، ملاقات اور سرپرستی کی درخواستیں، بچے کی بہتری کو مقدم رکھتے ہوئے۔", icon: "Baby", featured: true },
    { name: "Inheritance & Succession", ur: "وراثت اور جانشینی", summary: "Succession certificates, family partition of inherited property and shares under Muslim family law.", summaryUr: "وراثتی سرٹیفکیٹ، وراثتی جائیداد کی تقسیم اور مسلم عائلی قوانین کے تحت حصے۔", icon: "Scale", featured: true },
    { name: "Protection & Harassment Cases", ur: "تحفظ اور ہراسانی کے مقدمات", summary: "Protection orders under the domestic-violence laws and harassment complaints, handled discreetly.", summaryUr: "گھریلو تشدد کے قوانین کے تحت تحفظ کے احکامات اور ہراسانی کی شکایات، رازداری کے ساتھ۔", icon: "ShieldCheck" },
    services[4],
    { ...services[1], name: "Family Property Disputes", ur: "خاندانی جائیداد کے تنازعات", summary: "Partition, possession and title suits over family homes and land.", summaryUr: "خاندانی گھروں اور زمین کی تقسیم، قبضے اور ملکیت کے دعوے۔", featured: false },
  ];
  await seedServices(db, tenantId, profile.law === "corporate" ? corporate : profile.law === "family" ? family : services, profile.law === "corporate" ? "lawAdvisory" : "law");
  if (profile.law === "solo") {
    // single-advocate practice (law-06): one lawyer, matching the "Advocate High Court" hero
    await seedTeam(db, tenantId, [
      { name: "Adv. Ahmed Raza", nameUr: "ایڈووکیٹ احمد رضا", role: "Advocate High Court", roleUr: "ایڈووکیٹ ہائی کورٹ", bio: "LLB (Punjab University), 15 years of practice in civil, family and criminal matters before the Lahore High Court and the Faisalabad district courts.", bioUr: "ایل ایل بی (پنجاب یونیورسٹی)، لاہور ہائی کورٹ اور فیصل آباد کی ضلعی عدالتوں میں دیوانی، خاندانی اور فوجداری مقدمات میں 15 سالہ پریکٹس۔", specialties: ["Civil", "Family", "Criminal", "Property"], img: MEN[1] },
    ]);
    return;
  }
  // six advocates, matching the "6 Advocates" stat of the law pack, with South Asian portraits. A family-law firm
  // (law-03) and a corporate practice (law-04) have roles of their own practice areas, not criminal or family litigators.
  const kasuri = { name: "Barrister Ahmed Raza Kasuri", nameUr: "بیرسٹر احمد رضا قصوری", img: DESI_MEN[0] };
  const sadiaN = { name: "Advocate Sadia Nawaz", nameUr: "ایڈووکیٹ سعدیہ نواز", img: DESI_WOMEN[0] };
  const kamran = { name: "Advocate Kamran Sheikh", nameUr: "ایڈووکیٹ کامران شیخ", img: DESI_MEN[2] };
  const zainab = { name: "Advocate Zainab Mir", nameUr: "ایڈووکیٹ زینب میر", img: DESI_WOMEN[2] };
  const hamza = { name: "Advocate Hamza Butt", nameUr: "ایڈووکیٹ حمزہ بٹ", img: MEN[1] };
  const mehwish = { name: "Advocate Mehwish Anjum", nameUr: "ایڈووکیٹ مہوش انجم", img: WOMEN[0] };
  const overseas: TeamSeed = { ...mehwish, role: "Associate – Overseas & Inheritance", roleUr: "ایسوسی ایٹ – اوورسیز اور وراثت", bio: "Handles succession certificates and powers of attorney for overseas clients.", bioUr: "بیرون ملک موکلین کے لیے وراثت سرٹیفکیٹ اور مختار نامے کے معاملات دیکھتی ہیں۔", specialties: ["Inheritance", "Overseas"] };
  const familyLead: TeamSeed = { ...sadiaN, role: "Partner – Family Law", roleUr: "پارٹنر – فیملی لاء", bio: "Leads the family law practice; known for sensitive handling of custody matters.", bioUr: "فیملی لاء شعبے کی سربراہ؛ حوالگی کے مقدمات میں حساس اور ہمدردانہ طریقہ کار کے لیے مشہور۔", specialties: ["Family law", "Custody", "Khula"] };
  const taxLead: TeamSeed = { ...zainab, role: "Corporate & Tax", roleUr: "کارپوریٹ اور ٹیکس", bio: "LLM (Corporate Law), advises startups and SMEs on compliance and tax.", bioUr: "ایل ایل ایم (کارپوریٹ لاء)، اسٹارٹ اپس اور چھوٹے کاروباروں کو کمپلائنس اور ٹیکس پر مشورہ دیتی ہیں۔", specialties: ["Corporate", "SECP", "Tax"] };
  const team: TeamSeed[] =
    profile.law === "family"
      ? [
          { ...kasuri, role: "Senior Partner – Family Appeals", roleUr: "سینئر پارٹنر – خاندانی اپیلیں", bio: "Barrister-at-Law (Lincoln's Inn), 25 years of family and civil practice, and family appeals before the High Court.", bioUr: "بیرسٹر ایٹ لاء (لنکنز اِن)، خاندانی اور دیوانی مقدمات میں 25 سالہ تجربہ، ہائی کورٹ میں خاندانی اپیلیں۔", specialties: ["Family law", "Civil", ["Appeals", "اپیلیں"]] },
          familyLead,
          { ...kamran, role: "Associate – Custody & Guardianship", roleUr: "ایسوسی ایٹ – حوالگی اور سرپرستی", bio: "Files custody, visitation and guardianship petitions in the guardian courts.", bioUr: "گارڈین عدالتوں میں حوالگی، ملاقات اور سرپرستی کی درخواستیں دائر کرتے ہیں۔", specialties: ["Custody", ["Guardianship", "سرپرستی"]] },
          { ...zainab, role: "Associate – Khula & Maintenance", roleUr: "ایسوسی ایٹ – خلع اور نان نفقہ", bio: "Files khula, maintenance and dower suits and appears in the family courts.", bioUr: "خلع، نان نفقہ اور حق مہر کے دعوے دائر کرتی ہیں اور فیملی عدالتوں میں پیش ہوتی ہیں۔", specialties: ["Khula", ["Maintenance", "نان نفقہ"], ["Dower", "حق مہر"]] },
          { ...hamza, role: "Associate – Family Property", roleUr: "ایسوسی ایٹ – خاندانی جائیداد", bio: "Drafts and argues partition and possession suits over family homes and land.", bioUr: "خاندانی گھروں اور زمین کی تقسیم اور قبضے کے دعوے تیار کرتے اور ان کی پیروی کرتے ہیں۔", specialties: ["Property", ["Partition", "تقسیم"]] },
          overseas,
        ]
      : profile.law === "corporate"
        ? [
            { ...kasuri, role: "Senior Partner – Corporate & Commercial", roleUr: "سینئر پارٹنر – کارپوریٹ اور کمرشل", bio: "Barrister-at-Law (Lincoln's Inn), 25 years advising companies, boards and investors.", bioUr: "بیرسٹر ایٹ لاء (لنکنز اِن)، کمپنیوں، بورڈز اور سرمایہ کاروں کو 25 سال سے مشاورت۔", specialties: ["Corporate", ["Boards", "بورڈز"], ["Investment", "سرمایہ کاری"]] },
            taxLead,
            { ...sadiaN, role: "Partner – Contracts & Commercial", roleUr: "پارٹنر – معاہدے اور کمرشل", bio: "Drafts and negotiates supply, distribution, franchise and shareholder agreements.", bioUr: "سپلائی، ڈسٹری بیوشن، فرنچائز اور شیئر ہولڈر معاہدے تیار کرتی ہیں اور ان پر بات چیت کرتی ہیں۔", specialties: [["Contracts", "معاہدے"], ["Shareholder agreements", "شیئر ہولڈر معاہدے"]] },
            { ...kamran, role: "Commercial Disputes & Arbitration", roleUr: "تجارتی تنازعات اور ثالثی", bio: "Handles recovery suits, banking-court matters and arbitration for companies.", bioUr: "کمپنیوں کے لیے ریکوری کے دعوے، بینکنگ کورٹ کے مقدمات اور ثالثی دیکھتے ہیں۔", specialties: [["Arbitration", "ثالثی"], ["Recovery suits", "ریکوری کے دعوے"]] },
            { ...hamza, role: "Associate – Employment & Labour", roleUr: "ایسوسی ایٹ – ملازمت اور لیبر قوانین", bio: "Advises on employment contracts, HR policies, EOBI and social security.", bioUr: "ملازمت کے معاہدوں، ایچ آر پالیسیوں، ای او بی آئی اور سوشل سیکیورٹی پر مشورہ دیتے ہیں۔", specialties: [["Employment", "ملازمت"], ["HR policies", "ایچ آر پالیسیاں"]] },
            { ...mehwish, role: "Associate – Trademarks & IP", roleUr: "ایسوسی ایٹ – ٹریڈ مارک اور دانشورانہ ملکیت", bio: "Runs trademark searches and registrations with IPO-Pakistan and drafts licensing agreements.", bioUr: "آئی پی او پاکستان میں ٹریڈ مارک کی تلاش اور رجسٹریشن کرواتی ہیں اور لائسنسنگ معاہدے تیار کرتی ہیں۔", specialties: [["Trademarks", "ٹریڈ مارک"], ["Licensing", "لائسنسنگ"]] },
          ]
        : [
            { ...kasuri, role: "Senior Partner, Advocate Supreme Court", roleUr: "سینئر پارٹنر، ایڈووکیٹ سپریم کورٹ", bio: "Barrister-at-Law (Lincoln's Inn), 25 years of constitutional and civil practice.", bioUr: "بیرسٹر ایٹ لاء (لنکنز اِن)، آئینی اور دیوانی مقدمات میں 25 سالہ تجربہ۔", specialties: ["Constitutional", "Civil", "Supreme Court"] },
            familyLead,
            { ...kamran, role: "Criminal Litigation", roleUr: "فوجداری مقدمات", bio: "Handles bail and trial matters in the High Court and sessions courts.", bioUr: "ہائی کورٹ اور سیشن عدالتوں میں ضمانت اور ٹرائل کے مقدمات دیکھتے ہیں۔", specialties: ["Criminal", "Bail", "Trial"] },
            taxLead,
            { ...hamza, role: "Associate – Property & Civil", roleUr: "ایسوسی ایٹ – پراپرٹی اور دیوانی", bio: "Drafts and argues partition, possession and injunction suits.", bioUr: "تقسیم، قبضے اور حکم امتناعی کے دعوے تیار کرتے اور ان کی پیروی کرتے ہیں۔", specialties: ["Property", "Civil"] },
            overseas,
          ];
  await seedTeam(db, tenantId, team);
}

/* ------------------------------------------------------------------ */
/* printing                                                             */
/* ------------------------------------------------------------------ */

async function seedPrinting(db: Db, tenantId: string, profile: Profile = {}) {
  const tiers = (base: number) => [
    { qty: 100, price: base },
    { qty: 500, price: Math.round(base * 3.5) },
    { qty: 1000, price: Math.round(base * 6) },
  ];
  // per-sq-ft price breaks of a sign job (1 / 50 / 200 sq ft)
  const sqft = (base: number) => [
    { qty: 1, price: base },
    { qty: 50, price: Math.round(base * 0.92) },
    { qty: 200, price: Math.round(base * 0.8) },
  ];
  if (profile.printing === "signage") {
    // signage / large-format house (printing-04): boards, letters, neon, wraps and installation, not stationery
    await seedServices(db, tenantId, [
      { name: "Flex & Panaflex Signboards", ur: "فلیکس اور پینافلیکس سائن بورڈز", summary: "Backlit and front-lit shop boards up to 16 ft wide in one piece, with steel frames and fitting.", summaryUr: "16 فٹ تک چوڑے ایک ٹکڑا بیک لِٹ اور فرنٹ لِٹ دکان بورڈ، اسٹیل فریم اور فٹنگ کے ساتھ۔", priceFrom: 180, priceNote: "per sq ft", features: sqft(180), icon: "Store", img: T.signs[0] },
      { name: "ACP Boards & 3D Letters", ur: "اے سی پی بورڈز اور تھری ڈی حروف", summary: "Aluminium composite fascias with acrylic or steel 3D letters, lit with LED modules.", summaryUr: "ایلومینیم کمپوزٹ فاشیا پر ایکریلک یا اسٹیل کے تھری ڈی حروف، ایل ای ڈی ماڈیولز کے ساتھ روشن۔", priceFrom: 650, priceNote: "per sq ft", features: sqft(650), icon: "PanelsTopLeft", img: "1502739423516-a7da6332f56f" },
      { name: "Acrylic & Neon Signs", ur: "ایکریلک اور نیون سائنز", summary: "LED neon logos and lettering for shop fronts, cafés and reception walls, made in our workshop.", summaryUr: "دکانوں، کیفے اور ریسپشن کی دیواروں کے لیے ایل ای ڈی نیون لوگو اور حروف، ہماری اپنی ورکشاپ میں تیار۔", priceFrom: 14000, priceNote: "per sign (2 × 1 ft)", icon: "Lightbulb", img: T.signs[1] },
      { name: "Vehicle Branding & Wraps", ur: "گاڑیوں کی برانڈنگ اور ریپس", summary: "Cast-vinyl wraps and printed branding for delivery bikes, vans and company fleets.", summaryUr: "ڈیلیوری بائیکس، وینز اور کمپنی کی گاڑیوں کے لیے کاسٹ وینائل ریپ اور پرنٹڈ برانڈنگ۔", priceFrom: 220, priceNote: "per sq ft", features: sqft(220), icon: "Car", img: T.banner[0] },
      { name: "Roll-up Standees & Backdrops", ur: "رول اپ اسٹینڈیز اور بیک ڈراپس", summary: "Roll-ups, step-and-repeat backdrops and exhibition panels, printed overnight.", summaryUr: "رول اپس، اسٹیپ اینڈ ریپیٹ بیک ڈراپس اور نمائشی پینلز، راتوں رات پرنٹ۔", priceFrom: 6500, priceNote: "per roll-up (2.5 × 6 ft)", icon: "Flag", img: T.banner[1] },
      { name: "Window Vinyl & Frosted Film", ur: "ونڈو وینائل اور فراسٹڈ فلم", summary: "Cut-vinyl lettering, one-way vision and frosted privacy film for glass fronts and offices.", summaryUr: "شیشے کے سامنے والے حصوں اور دفاتر کے لیے کٹ وینائل حروف، ون وے وژن اور فراسٹڈ پرائیویسی فلم۔", priceFrom: 150, priceNote: "per sq ft", features: sqft(150), icon: "Sparkles", img: T.signs[5] },
    ]);
    return;
  }
  await seedServices(db, tenantId, [
    { name: "Business Cards", ur: "بزنس کارڈز", summary: "Matte, glossy, spot-UV and textured cards on 300–400gsm art card.", summaryUr: "300 سے 400 جی ایس ایم آرٹ کارڈ پر میٹ، گلوسی، اسپاٹ یو وی اور ٹیکسچرڈ کارڈز۔", priceFrom: 1200, priceNote: "per 100 cards", features: tiers(1200), icon: "CreditCard", img: "1718670013921-2f144aba173a" },
    { name: "Flyers & Brochures", ur: "فلائرز اور بروشرز", summary: "A5/A4 flyers and tri-fold brochures, single or double sided, full colour.", summaryUr: "A5/A4 فلائرز اور ٹرائی فولڈ بروشرز، یک طرفہ یا دو طرفہ، مکمل رنگین۔", priceFrom: 2500, priceNote: "per 100 A5", features: tiers(2500), icon: "FileText", img: "1769893715447-8f12c382e49c" },
    { name: "Banners & Standees", ur: "بینرز اور اسٹینڈیز", summary: "Flex and vinyl banners, roll-up standees and backdrops for events and shops.", summaryUr: "دکانوں اور تقریبات کے لیے فلیکس اور وینائل بینرز، رول اپ اسٹینڈیز اور بیک ڈراپس۔", priceFrom: 60, priceNote: "per sq ft", features: [{ qty: 1, price: 60 }, { qty: 50, price: 55 }, { qty: 200, price: 48 }], icon: "Flag", img: T.banner[0] },
    { name: "Packaging & Boxes", ur: "پیکیجنگ اور ڈبے", summary: "Custom printed boxes, mailer boxes and food packaging with die-cutting.", summaryUr: "ڈائی کٹنگ کے ساتھ کسٹم پرنٹڈ ڈبے، میلر باکس اور فوڈ پیکیجنگ۔", priceFrom: 45, priceNote: "per box (min 500)", features: [{ qty: 500, price: 45 }, { qty: 1000, price: 38 }, { qty: 5000, price: 29 }], icon: "Package", img: "1626253934161-08cfea22e968" },
    { name: "Stickers & Labels", ur: "اسٹیکرز اور لیبلز", summary: "Die-cut vinyl stickers, product labels and roll labels, waterproof options.", summaryUr: "ڈائی کٹ وینائل اسٹیکرز، پروڈکٹ لیبلز اور رول لیبلز، واٹر پروف آپشن کے ساتھ۔", priceFrom: 800, priceNote: "per 100 (3\" round)", features: tiers(800), icon: "Tag", img: "1621252756235-7f37e5e5125e" },
    { name: "Wedding Cards", ur: "شادی کارڈز", summary: "Elegant wedding invitations with foil, laser-cut and embossed finishes.", summaryUr: "فوائل، لیزر کٹ اور ابھرے ہوئے ڈیزائن کے ساتھ خوبصورت شادی کارڈز۔", priceFrom: 120, priceNote: "per card (min 100)", features: [{ qty: 100, price: 12000 }, { qty: 300, price: 33000 }, { qty: 500, price: 50000 }], icon: "Heart", img: "1632610992723-82d7c212f6d7" },
    { name: "Letterheads & Envelopes", ur: "لیٹر ہیڈ اور لفافے", summary: "Corporate stationery on premium bond paper with matching envelopes.", summaryUr: "پریمیم بانڈ پیپر پر کارپوریٹ اسٹیشنری اور میچنگ لفافے۔", priceFrom: 1800, priceNote: "per 100 letterheads", features: tiers(1800), icon: "Mail", img: "1658863025658-4a259cc68fc9" },
    { name: "T-Shirt Printing", ur: "ٹی شرٹ پرنٹنگ", summary: "DTF, screen and sublimation printing on cotton and dri-fit shirts, from 1 piece.", summaryUr: "کاٹن اور ڈرائی فٹ شرٹس پر ڈی ٹی ایف، اسکرین اور سبلیمیشن پرنٹنگ، ایک پیس سے بھی۔", priceFrom: 950, priceNote: "per shirt", features: [{ qty: 1, price: 950 }, { qty: 25, price: 21000 }, { qty: 100, price: 75000 }], icon: "Shirt", img: "1663433567177-9f94be0bff4c" },
  ]);
}

/* ------------------------------------------------------------------ */
/* testimonials + FAQ                                                   */
/* ------------------------------------------------------------------ */

/**
 * Reviewers: each name is paired with a South Asian portrait of the same gender (the European stock faces did not fit
 * "Ayesha Khan" or "Usman Tariq"). No review set has more than 3 men or 4 women short of the women's gym (5), so the
 * first photos are ones no team of such a demo uses: a customer should not wear a trainer's or a lawyer's face.
 * The dark, wide W2 portrait is not used: cropped to a small circle it read as a man next to "Fatima Noor".
 */
const REVIEWERS: Record<Gender, { names: LocalizedString[]; photos: string[] }> = {
  m: { names: [ls("Bilal Hussain", "بلال حسین"), ls("Usman Tariq", "عثمان طارق"), ls("Hamza Sheikh", "حمزہ شیخ"), ls("Imran Qureshi", "عمران قریشی"), ls("Ahmed Raza", "احمد رضا")], photos: ["1492562080023-ab3db95bfbce", DESI_MEN[5], DESI_MEN[6], MEN[3], MEN[8]] },
  f: { names: [ls("Fatima Noor", "فاطمہ نور"), ls("Ayesha Khan", "عائشہ خان"), ls("Sana Javed", "ثنا جاوید"), ls("Maryam Iqbal", "مریم اقبال"), ls("Hina Aslam", "حنا اسلم")], photos: ["1488426862026-3ee34a7d66df", DESI_WOMEN[3], DESI_WOMEN[4], DESI_WOMEN[1], DESI_WOMEN[0]] },
};
/** Square avatar cropped on the face: review cards show it at 40–64 px, some templates at up to ~180 px (2× density). */
const avatar = (id: string) => `https://images.unsplash.com/photo-${id}?w=400&h=400&q=80&auto=format&fit=crop&crop=faces`;
/** Businesses whose customers are local: every reviewer is from the demo city. Online stores ship nationwide. */
const LOCAL_CATEGORIES = new Set<CategoryKey>(["pizza", "bakery", "gym", "law", "realestate", "printing", "recruiting", "travel"]);

const REVIEWS: Record<CategoryKey, Review[]> = {
  kitchen: [
    ["The non-stick pan heats evenly and the coating is still perfect after three months. Delivered in two days.", "نان اسٹک پین یکساں گرم ہوتا ہے اور تین ماہ بعد بھی کوٹنگ بالکل ٹھیک ہے۔ دو دن میں ڈیلیوری ہو گئی۔", "m"],
    ["Ordered a complete karahi and degchi set for my daughter's jahez. Everything arrived well packed, not a single dent.", "بیٹی کے جہیز کے لیے کڑاہی اور دیگچی کا پورا سیٹ منگوایا۔ سب کچھ اچھی طرح پیک ہو کر آیا، ایک بھی ڈینٹ نہیں تھا۔", "f"],
    ["WhatsApp support helped me compare two air fryers and pick the right capacity for a family of six.", "واٹس ایپ سپورٹ نے دو ایئر فرائرز کا موازنہ کرنے اور چھ افراد کی فیملی کے لیے صحیح گنجائش چننے میں مدد کی۔", "m"],
    ["Genuine brands with official warranty cards. The kettle is excellent, I will order again.", "اصلی برانڈز، آفیشل وارنٹی کارڈ کے ساتھ۔ کیتلی بہترین ہے، دوبارہ ضرور آرڈر کروں گی۔", "f"],
    ["Cash on delivery, and the rider waited while I checked the box. Very honest service.", "کیش آن ڈیلیوری تھی اور رائیڈر نے ڈبہ چیک کرنے تک انتظار کیا۔ بہت ایماندار سروس۔", "m"],
  ],
  clothing: [
    ["The lawn fabric is soft and the print is exactly like the pictures. The stitching on the pret kurti is neat.", "لان کا کپڑا نرم ہے اور پرنٹ بالکل تصویروں جیسا ہے۔ پریٹ کرتی کی سلائی بہت صاف ہے۔", "f"],
    ["Bought a kurta shalwar for Eid; the fit was perfect and it arrived two days before Chand Raat.", "عید کے لیے کرتا شلوار خریدا، فٹنگ بالکل ٹھیک تھی اور چاند رات سے دو دن پہلے مل گیا۔", "m"],
    ["WhatsApp support helped me choose the right size from the size chart.", "واٹس ایپ سپورٹ نے سائز چارٹ سے صحیح سائز چننے میں میری مدد کی۔", "f"],
    ["Exchanged a kurti for a bigger size without any hassle.", "کرتی بغیر کسی پریشانی کے بڑے سائز سے تبدیل ہو گئی۔", "f"],
    ["Quality is far better than other online stores, and cash on delivery made it easy.", "کوالٹی دوسرے آن لائن اسٹورز سے کہیں بہتر ہے، اور کیش آن ڈیلیوری سے آسانی رہی۔", "m"],
  ],
  shoes: [
    ["The leather is genuine and the shoes were comfortable from the first day. Size 42 fit perfectly.", "چمڑا اصلی ہے اور جوتے پہلے دن سے آرام دہ تھے۔ 42 سائز بالکل فٹ آیا۔", "m"],
    ["My ankle boots arrived beautifully boxed and the leather is even softer in person.", "میرے اینکل بوٹس خوبصورت ڈبے میں آئے اور چمڑا حقیقت میں اور بھی نرم ہے۔", "f"],
    ["Exchanged my running shoes for half a size up; the new pair came in two days.", "رننگ شوز آدھا سائز بڑا کروانے کے لیے تبدیل کیے، نئی جوڑی دو دن میں آ گئی۔", "m"],
    ["Comfortable heels for a wedding. I was on my feet all night without any pain.", "شادی کے لیے آرام دہ ہیلز۔ ساری رات کھڑے رہنے کے باوجود کوئی درد نہیں ہوا۔", "f"],
    ["Fair prices and cash on delivery anywhere in Pakistan. I will order again.", "مناسب قیمتیں اور پورے پاکستان میں کیش آن ڈیلیوری۔ دوبارہ آرڈر کروں گا۔", "m"],
  ],
  gifts: [
    ["Sent an Eid hamper to my parents from Dubai; it arrived on time with a handwritten card.", "دبئی سے والدین کو عید ہیمپر بھیجا، وقت پر ہاتھ سے لکھے کارڈ کے ساتھ پہنچ گیا۔", "f"],
    ["The roses were fresh and the bouquet looked exactly like the photo. My wife loved it.", "گلاب تازہ تھے اور گلدستہ بالکل تصویر جیسا تھا۔ میری بیوی کو بہت پسند آیا۔", "m"],
    ["The name necklace was engraved perfectly and came gift-wrapped.", "نام والا ہار بالکل ٹھیک کندہ تھا اور گفٹ پیک ہو کر آیا۔", "f"],
    ["We ordered 50 corporate gift sets for clients; every box was consistent and on time.", "ہم نے کلائنٹس کے لیے 50 کارپوریٹ گفٹ سیٹ منگوائے، ہر ڈبہ یکساں اور وقت پر تھا۔", "m"],
    ["Same-day delivery of a birthday surprise saved my day. Thank you!", "سالگرہ کے سرپرائز کی اسی دن ڈیلیوری نے میرا دن بچا لیا۔ شکریہ!", "f"],
  ],
  blades: [
    ["The Damascus pattern is stunning and the edge is razor sharp out of the box.", "دمشقی پیٹرن شاندار ہے اور ڈبے سے نکلتے ہی دھار استرے جیسی تیز ہے۔", "m"],
    ["Bought a hunting knife for a trip to Kaghan. Solid build, and the leather sheath is well stitched.", "کاغان کے سفر کے لیے شکاری چاقو خریدا۔ مضبوط بناوٹ، اور چمڑے کے غلاف کی سلائی عمدہ ہے۔", "m"],
    ["Gifted a chef knife set to my husband; he says it is the best knife in our kitchen.", "شوہر کو شیف چاقو سیٹ تحفے میں دیا، وہ کہتے ہیں یہ ہمارے کچن کا بہترین چاقو ہے۔", "f"],
    ["The katana is well balanced and the finish is museum quality. Packed very safely.", "کٹانا اچھی طرح متوازن ہے اور فنشنگ عجائب گھر کے معیار کی ہے۔ بہت محفوظ طریقے سے پیک تھی۔", "m"],
    ["Real Wazirabad craftsmanship at a fair price, with cash on delivery.", "مناسب قیمت پر وزیرآباد کی اصلی کاریگری، کیش آن ڈیلیوری کے ساتھ۔", "f"],
  ],
  sports: [
    ["The English willow bat has a great ping and came knocked-in, ready to play.", "انگلش ولو بیٹ کی آواز شاندار ہے اور یہ نوکنگ کے بعد کھیلنے کے لیے تیار آیا۔", "m"],
    ["A match football from Sialkot, the same quality as the big brands at half the price.", "سیالکوٹ کا میچ فٹبال، بڑے برانڈز جیسا معیار آدھی قیمت میں۔", "m"],
    ["Ordered a yoga mat and dumbbells, both excellent quality and delivered in two days.", "یوگا میٹ اور ڈمبلز منگوائے، دونوں بہترین معیار کے اور دو دن میں مل گئے۔", "f"],
    ["The staff on WhatsApp helped me pick the right bat weight for my son.", "واٹس ایپ پر عملے نے بیٹے کے لیے صحیح وزن کا بیٹ چننے میں مدد کی۔", "m"],
    ["Genuine gear, fair prices and cash on delivery. Recommended.", "اصلی سامان، مناسب قیمتیں اور کیش آن ڈیلیوری۔ ضرور آزمائیں۔", "f"],
  ],
  electronics: [
    ["Got a PTA-approved phone with official warranty, a sealed box and an invoice. Delivered in two days.", "پی ٹی اے منظور شدہ فون آفیشل وارنٹی، سیل بند ڈبے اور انوائس کے ساتھ ملا۔ دو دن میں ڈیلیوری ہو گئی۔", "m"],
    ["The laptop was exactly the listed spec and the team set it up for free.", "لیپ ٹاپ بالکل بتائی گئی اسپیک کا تھا اور ٹیم نے مفت سیٹ اپ کر دیا۔", "f"],
    ["WhatsApp support compared three phones for me and helped me choose within my budget.", "واٹس ایپ سپورٹ نے میرے لیے تین فونز کا موازنہ کیا اور بجٹ کے اندر انتخاب میں مدد کی۔", "m"],
    ["The earbuds are genuine and the battery lasts all day. Fair price too.", "ایئر بڈز اصلی ہیں اور بیٹری سارا دن چلتی ہے۔ قیمت بھی مناسب ہے۔", "f"],
    ["Claimed warranty on a charger and they replaced it within a week.", "چارجر کی وارنٹی کلیم کی اور انہوں نے ایک ہفتے میں بدل دیا۔", "m"],
  ],
  medical: [
    ["Uploaded my mother's prescription and all the medicines were delivered the same evening.", "والدہ کا نسخہ اپ لوڈ کیا اور ساری دوائیں اسی شام گھر پہنچ گئیں۔", "f"],
    ["Genuine medicines with proper batch numbers and expiry dates. Prices match the printed MRP.", "اصلی دوائیں، درست بیچ نمبر اور ایکسپائری کے ساتھ۔ قیمتیں چھپی ہوئی قیمت کے مطابق ہیں۔", "m"],
    ["The pharmacist called to confirm the dosage before dispatching. Very professional.", "فارماسسٹ نے روانگی سے پہلے خوراک کی تصدیق کے لیے فون کیا۔ بہت پیشہ ورانہ۔", "f"],
    ["Bought a BP monitor and a glucometer for my father, both genuine with warranty.", "والد کے لیے بی پی مانیٹر اور گلوکومیٹر خریدا، دونوں اصلی اور وارنٹی کے ساتھ۔", "m"],
    ["The monthly refill of my diabetes medicines is now just one WhatsApp message.", "شوگر کی ماہانہ دواؤں کی ری فِل اب صرف ایک واٹس ایپ میسج ہے۔", "f"],
  ],
  pizza: [
    // (no minute promise: the checkout quotes the zone's own ETA, about 70 minutes with the kitchen time)
    ["The best chicken tikka pizza in town, delivered hot and fast.", "شہر کا بہترین چکن تکہ پیزا، جلدی اور گرم گرم ڈیلیور ہوا۔", "m"],
    ["Ordered the family deal for my son's birthday party; the kids loved the crown crust.", "بیٹے کی سالگرہ پارٹی کے لیے فیملی ڈیل منگوائی، بچوں کو کراؤن کرسٹ بہت پسند آیا۔", "f"],
    ["Online ordering is so convenient and the order status updates are accurate.", "آن لائن آرڈرنگ بہت آسان ہے اور آرڈر کی اپڈیٹس درست آتی ہیں۔", "m"],
    ["Generous toppings and a crispy base every single time.", "ہر بار بھرپور ٹاپنگز اور کرسپی بیس۔", "f"],
    ["Friendly riders, and the pizza always arrives well packed and hot.", "خوش اخلاق رائیڈرز، اور پیزا ہمیشہ اچھی طرح پیک اور گرم پہنچتا ہے۔", "m"],
  ],
  bakery: [
    ["Ordered a custom cake for my daughter's birthday; it was beautiful and delicious.", "بیٹی کی سالگرہ کے لیے کسٹم کیک بنوایا، بہت خوبصورت اور مزیدار تھا۔", "f"],
    ["Their chocolate fudge cake is part of every family get-together.", "ان کا چاکلیٹ فج کیک ہمارے ہر خاندانی اجتماع کا حصہ ہوتا ہے۔", "m"],
    ["The red velvet cake was moist and not too sweet. Delivered right on time.", "ریڈ ویلویٹ کیک نرم تھا اور زیادہ میٹھا نہیں تھا۔ بالکل وقت پر ڈیلیور ہوا۔", "f"],
    ["Ordered two kilos of nan khatai for Eid guests and everyone asked where it was from.", "عید کے مہمانوں کے لیے دو کلو نان خطائی منگوائی، سب نے پوچھا کہاں سے لی۔", "m"],
    ["Everything is baked fresh daily, and you can taste the difference.", "سب کچھ روزانہ تازہ بیک ہوتا ہے، اور ذائقے میں فرق صاف محسوس ہوتا ہے۔", "f"],
  ],
  gym: [
    ["Lost 12 kg in four months on the coaches' plan. The trainers actually track your progress.", "کوچز کے پلان سے چار مہینے میں 12 کلو وزن کم کیا۔ ٹرینرز واقعی آپ کی پیش رفت پر نظر رکھتے ہیں۔", "m"],
    ["The ladies timings and female trainers made me comfortable from day one.", "خواتین کے الگ اوقات اور خاتون ٹرینرز کی وجہ سے پہلے دن سے سکون محسوس ہوا۔", "f"],
    ["Clean equipment, working AC and no crowding in the evening slot.", "صاف ستھرا سامان، چلتا ہوا اے سی اور شام کے وقت رش نہیں۔", "m"],
    ["The nutritionist's desi diet plan is easy to follow with family meals.", "نیوٹریشنسٹ کا دیسی ڈائٹ پلان گھر کے کھانوں کے ساتھ آسانی سے چلتا ہے۔", "f"],
    ["Booked a free trial through the website and joined the same week.", "ویب سائٹ سے مفت ٹرائل بک کیا اور اسی ہفتے جوائن کر لیا۔", "m"],
  ],
  law: [
    ["They handled my khula case with sensitivity and kept me informed at every hearing.", "انہوں نے میرا خلع کا مقدمہ حساسیت سے نمٹایا اور ہر پیشی پر مجھے باخبر رکھا۔", "f"],
    ["Got pre-arrest bail within a week. Clear advice and honest fees.", "ایک ہفتے میں ضمانت قبل از گرفتاری مل گئی۔ واضح مشورہ اور ایماندارانہ فیس۔", "m"],
    ["As an overseas Pakistani I sorted out my inheritance matter without flying home.", "بیرون ملک پاکستانی ہوتے ہوئے میں نے وطن آئے بغیر وراثت کا معاملہ حل کر لیا۔", "m"],
    ["Our company registration and SECP filings were done quickly and correctly.", "ہماری کمپنی کی رجسٹریشن اور ایس ای سی پی فائلنگ جلد اور درست ہوئی۔", "f"],
    ["Every option was explained in plain language before the suit was filed.", "مقدمہ دائر کرنے سے پہلے ہر راستہ آسان الفاظ میں سمجھایا گیا۔", "m"],
  ],
  printing: [
    ["500 business cards with spot UV, delivered in three days, and the colours were spot on.", "اسپاٹ یو وی والے 500 بزنس کارڈز تین دن میں ملے اور رنگ بالکل درست تھے۔", "m"],
    ["Our gold-foil wedding cards looked stunning; every guest asked about them.", "گولڈ فوائل والے ہمارے شادی کارڈز شاندار لگ رہے تھے، ہر مہمان نے ان کے بارے میں پوچھا۔", "f"],
    ["They printed the flex banner for our shop opening overnight.", "انہوں نے ہماری دکان کے افتتاح کا فلیکس بینر راتوں رات پرنٹ کر دیا۔", "m"],
    ["Custom boxes for my home bakery: great quality at a fair price per piece.", "میری ہوم بیکری کے لیے کسٹم ڈبے، فی پیس مناسب قیمت پر بہترین معیار۔", "f"],
    ["They sent a free digital proof before printing, so there were no surprises.", "پرنٹنگ سے پہلے مفت ڈیجیٹل پروف بھیجا، اس لیے کوئی حیرانی نہیں ہوئی۔", "m"],
  ],
  realestate: [
    ["Found a 10 marla house within our budget in three weeks. They checked every document.", "تین ہفتوں میں بجٹ کے اندر 10 مرلہ گھر مل گیا۔ انہوں نے ہر دستاویز کی جانچ کی۔", "m"],
    ["Honest guidance and no hidden charges. They also handled the transfer at the society office.", "ایماندارانہ رہنمائی اور کوئی چھپی فیس نہیں۔ سوسائٹی دفتر میں ٹرانسفر بھی انہوں نے کروایا۔", "f"],
    ["As an overseas buyer I bought a plot through video calls and verified documents.", "بیرون ملک خریدار کے طور پر میں نے ویڈیو کالز اور تصدیق شدہ دستاویزات کے ذریعے پلاٹ خریدا۔", "m"],
    ["Rented a family apartment near my children's school; the agent was very patient.", "بچوں کے اسکول کے قریب فیملی اپارٹمنٹ کرائے پر لیا، ایجنٹ بہت صابر تھیں۔", "f"],
    ["Quick WhatsApp replies and real photos, no fake listings.", "واٹس ایپ پر فوری جواب اور اصلی تصاویر، کوئی جعلی لسٹنگ نہیں۔", "m"],
  ],
  recruiting: [
    ["My Saudi work visa and protector were done in five weeks. Transparent fees with receipts.", "پانچ ہفتوں میں سعودی ورک ویزا اور پروٹیکٹر ہو گیا۔ رسیدوں کے ساتھ شفاف فیس۔", "m"],
    ["They prepared me for the hospital interview and I now work as a nurse in Doha.", "انہوں نے ہسپتال کے انٹرویو کی تیاری کروائی اور اب میں دوحہ میں نرس ہوں۔", "f"],
    ["Genuine demand letters and a licensed office. My brother and I both flew to Dubai.", "اصلی ڈیمانڈ لیٹرز اور لائسنس یافتہ دفتر۔ میں اور میرا بھائی دونوں دبئی گئے۔", "m"],
    ["Their CV writing service got me three interview calls within a month.", "ان کی سی وی رائٹنگ سروس سے ایک مہینے میں تین انٹرویو کالز آئیں۔", "f"],
    ["We hire all our site staff through them. Candidates arrive screened and trade-tested.", "ہم اپنا سارا سائٹ اسٹاف انہی کے ذریعے رکھتے ہیں۔ امیدوار جانچے ہوئے اور ٹریڈ ٹیسٹ شدہ آتے ہیں۔", "m"],
  ],
  travel: [
    ["Our Umrah group was perfectly managed: a hotel five minutes from the Haram and on-time transport.", "ہمارا عمرہ گروپ بہترین انداز میں سنبھالا گیا، حرم سے پانچ منٹ پر ہوٹل اور وقت پر ٹرانسپورٹ۔", "m"],
    ["The Hunza family trip was the best holiday we have had. The guide was wonderful with the kids.", "ہنزہ کا فیملی ٹرپ ہماری بہترین چھٹی تھی۔ گائیڈ بچوں کے ساتھ بہت اچھے تھے۔", "f"],
    ["The Dubai visa came in four working days and the hotel was exactly as promised.", "دبئی کا ویزا چار ورکنگ دنوں میں آ گیا اور ہوٹل بالکل وعدے کے مطابق تھا۔", "m"],
    ["They took my elderly parents for Umrah with wheelchair assistance at every step.", "انہوں نے میرے بزرگ والدین کو ہر قدم پر وہیل چیئر کی سہولت کے ساتھ عمرہ کروایا۔", "f"],
    ["The best fares on tickets and quick WhatsApp replies, even at midnight.", "ٹکٹوں کے بہترین کرائے اور آدھی رات کو بھی واٹس ایپ پر فوری جواب۔", "m"],
  ],
};

const WOMEN_GYM_REVIEWS: Review[] = [
  ["A women-only floor with female trainers: I finally feel comfortable working out.", "صرف خواتین کا فلور اور خاتون ٹرینرز، آخرکار ورزش کرتے ہوئے سکون محسوس ہوتا ہے۔", "f"],
  ["Lost 9 kg after my second baby with the Zumba and strength classes.", "دوسرے بچے کے بعد زومبا اور اسٹرینتھ کلاسز سے 9 کلو وزن کم کیا۔", "f"],
  ["The morning batch fits perfectly after the school run.", "صبح کا بیچ بچوں کو اسکول چھوڑنے کے بعد بالکل مناسب ہے۔", "f"],
  ["The nutritionist's desi diet plan is easy to follow with family meals.", "نیوٹریشنسٹ کا دیسی ڈائٹ پلان گھر کے کھانوں کے ساتھ آسانی سے چلتا ہے۔", "f"],
  ["Clean changing rooms and a friendly, respectful environment.", "صاف چینجنگ رومز اور دوستانہ، باعزت ماحول۔", "f"],
];
const YOGA_REVIEWS: Review[] = [
  ["The morning Hatha class has helped my back pain more than any medicine.", "صبح کی ہٹھا یوگا کلاس نے میری کمر کے درد میں کسی دوا سے زیادہ فائدہ دیا۔", "f"],
  ["A calm studio, patient teachers and small batches. Perfect after long office days.", "پُرسکون اسٹوڈیو، صابر اساتذہ اور چھوٹے بیچ۔ دفتر کے لمبے دنوں کے بعد بہترین۔", "m"],
  ["The prenatal yoga sessions kept me active and relaxed throughout my pregnancy.", "پری نیٹل یوگا سیشنز نے حمل کے دوران مجھے متحرک اور پُرسکون رکھا۔", "f"],
  ["The Pilates classes improved my posture in just six weeks.", "پیلاٹیز کلاسز سے صرف چھ ہفتوں میں میرا پوسچر بہتر ہو گیا۔", "f"],
  ["Booked a trial class online and was welcomed like family.", "آن لائن ٹرائل کلاس بک کی اور گھر جیسا استقبال ہوا۔", "m"],
];
const OUTDOOR_REVIEWS: Review[] = [
  ["The dome tent survived a windy night at Fairy Meadows without a single leak.", "ڈوم ٹینٹ فیری میڈوز کی تیز ہوا والی رات میں بھی بالکل نہیں ٹپکا۔", "m"],
  ["The 50L backpack is comfortable even on long treks. Great value for money.", "50 لیٹر بیگ لمبے ٹریک پر بھی آرام دہ ہے۔ قیمت کے لحاظ سے بہترین۔", "f"],
  ["They helped me choose the right sleeping bag for Deosai in August.", "انہوں نے اگست میں دیوسائی کے لیے صحیح سلیپنگ بیگ چننے میں مدد کی۔", "m"],
  ["The hiking boots were waterproof and comfortable straight out of the box.", "ہائیکنگ بوٹس واٹر پروف تھے اور پہلے دن سے آرام دہ۔", "f"],
  ["Fast delivery to Gilgit and genuine gear. Recommended for every trekker.", "گلگت تک تیز ڈیلیوری اور اصلی سامان۔ ہر ٹریکر کے لیے تجویز کرتا ہوں۔", "m"],
];
const RACKET_REVIEWS: Review[] = [
  ["The carbon badminton racket is light and well balanced. My smashes have never been better.", "کاربن بیڈمنٹن ریکٹ ہلکا اور متوازن ہے۔ میرے اسمیش پہلے کبھی اتنے اچھے نہیں تھے۔", "m"],
  ["Ordered custom jerseys for our club; the sublimation print and names were perfect.", "اپنے کلب کے لیے کسٹم جرسیاں منگوائیں، سبلیمیشن پرنٹ اور نام بالکل درست تھے۔", "f"],
  ["They restrung my tennis racket in a day at the right tension.", "انہوں نے ایک دن میں صحیح ٹینشن پر میرا ٹینس ریکٹ دوبارہ اسٹرنگ کر دیا۔", "m"],
  ["Genuine feather shuttles that last much longer than the cheap ones.", "اصلی فیدر شٹلز جو سستی شٹلز سے کہیں زیادہ چلتی ہیں۔", "f"],
  ["Great advice on my first padel racket and delivery in two days.", "میرے پہلے پیڈل ریکٹ کے لیے بہترین مشورہ اور دو دن میں ڈیلیوری۔", "m"],
];
const FITNESS_REVIEWS: Review[] = [
  ["The adjustable dumbbells replaced a whole rack in my spare room. Solid locking and delivered in two days.", "ایڈجسٹ ایبل ڈمبلز نے میرے کمرے میں پورے ریک کی جگہ لے لی۔ مضبوط لاک اور دو دن میں ڈیلیوری۔", "m"],
  ["The spin bike is quiet enough for early mornings and the team helped me set it up on WhatsApp.", "اسپن بائیک صبح سویرے بھی خاموش چلتی ہے اور ٹیم نے واٹس ایپ پر سیٹ اپ میں مدد کی۔", "f"],
  ["Bought a barbell and bumper plates for our home gym. Good knurling and honest weights.", "گھر کے جم کے لیے باربل اور بمپر پلیٹس خریدیں۔ اچھی گرفت اور وزن بالکل درست۔", "m"],
  ["The thick exercise mat is perfect for my daily workout, no slipping at all.", "موٹا ایکسرسائز میٹ میری روزانہ ورزش کے لیے بہترین ہے، بالکل نہیں پھسلتا۔", "f"],
  ["Fair prices on heavy equipment with free delivery in the city.", "بھاری سامان کی مناسب قیمتیں اور شہر میں مفت ڈیلیوری۔", "m"],
];
const KIDS_SPORTS_REVIEWS: Review[] = [
  ["The size 4 bat was just right for my 9-year-old, and light enough for him to swing.", "سائز 4 کا بیٹ میرے 9 سالہ بیٹے کے لیے بالکل صحیح تھا اور اتنا ہلکا کہ آسانی سے چلا سکے۔", "f"],
  ["Ordered PE kits for both kids before the new term; the sizes matched the chart.", "نئے سیشن سے پہلے دونوں بچوں کے لیے پی ای کٹس منگوائیں، سائز چارٹ کے مطابق تھے۔", "f"],
  ["The junior badminton set keeps my daughters busy every evening.", "جونیئر بیڈمنٹن سیٹ ہر شام میری بیٹیوں کو مصروف رکھتا ہے۔", "m"],
  ["Good quality footballs that survived a whole summer of street games.", "اچھے معیار کے فٹبال جو پوری گرمیوں کی گلی کی کھیلوں کے بعد بھی ٹھیک ہیں۔", "m"],
  ["Quick delivery and they helped me pick swimming goggles for a 6-year-old.", "جلد ڈیلیوری، اور 6 سالہ بچے کے لیے سوئمنگ گوگلز چننے میں مدد کی۔", "f"],
];
const MEDICAL_RECRUIT_REVIEWS: Review[] = [
  ["I cleared the Prometric exam with their guidance and joined a hospital in Riyadh.", "ان کی رہنمائی سے پرومیٹرک امتحان پاس کیا اور ریاض کے ہسپتال میں ملازمت شروع کی۔", "f"],
  ["They handled my DataFlow verification and licence paperwork from start to finish.", "انہوں نے میری ڈیٹا فلو تصدیق اور لائسنس کی کاغذی کارروائی شروع سے آخر تک سنبھالی۔", "f"],
  ["Placed as a medical officer in Doha with family status. A very professional team.", "دوحہ میں فیملی اسٹیٹس کے ساتھ میڈیکل آفیسر کی تعیناتی ہوئی۔ بہت پیشہ ور ٹیم۔", "m"],
  ["Our hospital recruits staff nurses through them every year.", "ہمارا ہسپتال ہر سال اسٹاف نرسیں انہی کے ذریعے بھرتی کرتا ہے۔", "m"],
  ["Honest advice about UK registration requirements, with no false promises.", "یو کے رجسٹریشن کی شرائط کے بارے میں ایماندارانہ مشورہ، کوئی جھوٹے وعدے نہیں۔", "f"],
];
const HOSPITALITY_REVIEWS: Review[] = [
  ["Got a waiter job on a cruise ship after their interview training.", "ان کی انٹرویو ٹریننگ کے بعد کروز شپ پر ویٹر کی نوکری ملی۔", "m"],
  ["Placed as a front-desk agent at a Dubai hotel with accommodation included.", "دبئی کے ایک ہوٹل میں رہائش سمیت فرنٹ ڈیسک ایجنٹ کی نوکری ملی۔", "f"],
  ["As a chef I was placed in a Riyadh restaurant within six weeks.", "بطور شیف چھ ہفتوں میں ریاض کے ایک ریسٹورنٹ میں تعیناتی ہو گئی۔", "m"],
  ["Our hotel hires housekeeping staff through them every season.", "ہمارا ہوٹل ہر سیزن انہی کے ذریعے ہاؤس کیپنگ اسٹاف رکھتا ہے۔", "f"],
  ["Transparent fees and genuine offer letters.", "شفاف فیس اور اصلی آفر لیٹرز۔", "m"],
];
const IT_REVIEWS: Review[] = [
  ["Landed a remote React developer role with a UK company through their placement.", "ان کی پلیسمنٹ کے ذریعے برطانوی کمپنی میں ریموٹ ری ایکٹ ڈیولپر کی نوکری ملی۔", "m"],
  ["The technical interview prep was spot on and I cleared all three rounds.", "تکنیکی انٹرویو کی تیاری بالکل درست تھی اور میں نے تینوں راؤنڈ پاس کیے۔", "f"],
  ["We hired two DevOps engineers in three weeks, both pre-screened with coding tests.", "ہم نے تین ہفتوں میں دو ڈیو اوپس انجینئر رکھے، دونوں کوڈنگ ٹیسٹ سے پہلے جانچے ہوئے تھے۔", "m"],
  ["Honest salary guidance and no fees charged to candidates.", "تنخواہ کے بارے میں ایماندارانہ رہنمائی اور امیدواروں سے کوئی فیس نہیں۔", "f"],
  ["Quick replies on WhatsApp and regular updates after every interview.", "واٹس ایپ پر فوری جواب اور ہر انٹرویو کے بعد باقاعدہ اپڈیٹس۔", "m"],
];

/* per-template review sets: the category set talks about products or services the template does not sell */
const OUTDOOR_KNIFE_REVIEWS: Review[] = [
  ["Took the bushcraft knife to Fairy Meadows: it split kindling, cleaned fish and held its edge all week.", "بش کرافٹ چاقو فیری میڈوز لے گیا: لکڑیاں چیریں، مچھلی صاف کی اور پورا ہفتہ دھار برقرار رہی۔", "m"],
  ["The hunting knife sits well in the hand and the leather sheath is properly stitched.", "شکاری چاقو ہاتھ میں اچھی طرح بیٹھتا ہے اور چمڑے کے غلاف کی سلائی پختہ ہے۔", "m"],
  ["Bought a folding knife for my husband's hiking trips. Light, sharp and it locks firmly.", "شوہر کے ہائیکنگ ٹرپس کے لیے فولڈنگ چاقو خریدا۔ ہلکا، تیز اور مضبوطی سے لاک ہوتا ہے۔", "f"],
  ["The blade length and steel were exactly as listed. Delivered to Skardu in four days.", "بلیڈ کی لمبائی اور اسٹیل بالکل ویسا ہی تھا جیسا لکھا تھا۔ چار دن میں اسکردو پہنچ گیا۔", "m"],
  ["Real Sialkot workmanship at a fair price, with cash on delivery.", "مناسب قیمت پر سیالکوٹ کی اصلی کاریگری، کیش آن ڈیلیوری کے ساتھ۔", "f"],
];
const KITCHEN_KNIFE_REVIEWS: Review[] = [
  ["The Damascus chef knife glides through onions and tomatoes. It is the sharpest knife in my kitchen.", "دمشقی شیف چاقو پیاز اور ٹماٹر میں آسانی سے چلتا ہے۔ یہ میرے کچن کا سب سے تیز چاقو ہے۔", "f"],
  ["The cleaver handles bones for qeema and karahi without a chip in the edge.", "قیمے اور کڑاہی کے لیے ہڈیاں کاٹنے پر بھی کلیور کی دھار میں کوئی دندانہ نہیں آیا۔", "m"],
  ["Gifted the three-piece set to my mother; it came in a beautiful box with care instructions.", "تین پیس کا سیٹ والدہ کو تحفے میں دیا، خوبصورت ڈبے میں دیکھ بھال کی ہدایات کے ساتھ آیا۔", "f"],
  ["The walnut board is heavy, does not slip and looks lovely on the counter.", "اخروٹ کی لکڑی کا بورڈ وزنی ہے، پھسلتا نہیں اور کاؤنٹر پر بہت اچھا لگتا ہے۔", "m"],
  ["They sharpened my old santoku for free when I ordered a new one. Great service.", "نیا سانتوکو منگوانے پر انہوں نے میرا پرانا چاقو مفت تیز کر دیا۔ بہترین سروس۔", "f"],
];
const GAMING_REVIEWS: Review[] = [
  ["My PS5 came sealed with an official warranty card and two days before the weekend tournament.", "میرا پی ایس 5 سیل بند، آفیشل وارنٹی کارڈ کے ساتھ اور ویک اینڈ ٹورنامنٹ سے دو دن پہلے آ گیا۔", "m"],
  ["They built my RTX 4060 PC, cable-managed it and ran stress tests before delivery.", "انہوں نے میرا آر ٹی ایکس 4060 پی سی بنایا، کیبلز ترتیب دیں اور ڈیلیوری سے پہلے اسٹریس ٹیسٹ کیے۔", "m"],
  ["The 165Hz monitor is a huge upgrade for Valorant. No dead pixels, packed really well.", "165 ہرٹز مانیٹر ویلورینٹ کے لیے زبردست اپ گریڈ ہے۔ کوئی ڈیڈ پکسل نہیں، بہت اچھی پیکنگ۔", "f"],
  ["Genuine controllers, not copies. The neon one looks great with my RGB setup.", "اصلی کنٹرولرز، نقل نہیں۔ نیون والا میرے آر جی بی سیٹ اپ کے ساتھ بہت اچھا لگتا ہے۔", "m"],
  ["WhatsApp support helped me pick parts within my budget for a streaming desk.", "واٹس ایپ سپورٹ نے اسٹریمنگ ڈیسک کے لیے میرے بجٹ میں پرزے چننے میں مدد کی۔", "f"],
];
const APPLIANCE_REVIEWS: Review[] = [
  ["The inverter fridge was delivered and installed the same day, and our bill has gone down.", "انورٹر فریج اسی دن ڈیلیور اور انسٹال ہوا، اور ہمارا بل کم ہو گیا ہے۔", "f"],
  ["Their team installed a 5 kW solar system on our roof in two days and explained net metering clearly.", "ان کی ٹیم نے دو دن میں ہماری چھت پر 5 کلو واٹ سولر سسٹم لگایا اور نیٹ میٹرنگ اچھی طرح سمجھائی۔", "m"],
  ["The front-load washing machine is quiet and the installer levelled it properly.", "فرنٹ لوڈ واشنگ مشین خاموش چلتی ہے اور انسٹالر نے اسے صحیح طرح برابر کیا۔", "f"],
  ["Paid in easy instalments and the warranty card was registered for us.", "آسان اقساط میں ادائیگی کی اور وارنٹی کارڈ بھی انہوں نے رجسٹر کروا دیا۔", "m"],
  ["The hybrid inverter keeps the house running through load-shedding without a sound.", "ہائبرڈ انورٹر لوڈ شیڈنگ میں بغیر آواز کے گھر کو چلائے رکھتا ہے۔", "m"],
];
const FAMILY_LAW_REVIEWS: Review[] = [
  ["They handled my khula case with sensitivity and kept me informed at every hearing.", "انہوں نے میرا خلع کا مقدمہ حساسیت سے نمٹایا اور ہر پیشی پر مجھے باخبر رکھا۔", "f"],
  ["The custody arrangement was settled with my children's welfare first, without a long fight.", "حوالگی کا معاملہ بچوں کی بہتری کو مقدم رکھتے ہوئے، کسی لمبی لڑائی کے بغیر طے ہو گیا۔", "m"],
  ["Our family's inheritance was divided fairly and the succession certificate came in weeks.", "ہمارے خاندان کی وراثت منصفانہ تقسیم ہوئی اور وراثتی سرٹیفکیٹ چند ہفتوں میں مل گیا۔", "m"],
  ["Everything was explained in plain words, and the fee was agreed in writing on day one.", "ہر بات آسان الفاظ میں سمجھائی گئی، اور فیس پہلے ہی دن تحریری طور پر طے ہو گئی۔", "f"],
  ["As an overseas Pakistani I got my maintenance case resolved without flying home.", "بیرون ملک پاکستانی ہوتے ہوئے میرا نان نفقہ کا مقدمہ وطن آئے بغیر حل ہو گیا۔", "f"],
];
const CORPORATE_LAW_REVIEWS: Review[] = [
  ["Our private limited company was registered with the SECP in five working days.", "ہماری پرائیویٹ لمیٹڈ کمپنی پانچ ورکنگ دن میں ایس ای سی پی میں رجسٹر ہو گئی۔", "m"],
  ["They answered an FBR notice for us and the matter was closed without a penalty.", "انہوں نے ہماری طرف سے ایف بی آر نوٹس کا جواب دیا اور معاملہ بغیر جرمانے کے ختم ہو گیا۔", "f"],
  ["Clear shareholder and distribution agreements, drafted before our investor round.", "ہمارے سرمایہ کاری راؤنڈ سے پہلے واضح شیئر ہولڈر اور ڈسٹری بیوشن معاہدے تیار کیے۔", "m"],
  ["The monthly retainer keeps our filings on time; we have not missed a deadline in two years.", "ماہانہ ریٹینر سے ہماری فائلنگ وقت پر ہوتی ہے؛ دو سال میں کوئی تاریخ نہیں گزری۔", "f"],
  ["They registered our trademark and reviewed our employment contracts in one go.", "انہوں نے ہمارا ٹریڈ مارک رجسٹر کرایا اور ملازمت کے معاہدوں کا ایک ساتھ جائزہ لیا۔", "m"],
];
const OFFICE_RECRUIT_REVIEWS: Review[] = [
  ["Their CV rewrite and mock interview got me an accountant role at an FMCG company.", "ان کی سی وی کی دوبارہ تیاری اور فرضی انٹرویو سے مجھے ایک ایف ایم سی جی کمپنی میں اکاؤنٹنٹ کی نوکری ملی۔", "f"],
  ["We hired three sales executives in two weeks, all screened and ready to start.", "ہم نے دو ہفتوں میں تین سیلز ایگزیکٹوز رکھے، سب جانچے ہوئے اور کام کے لیے تیار۔", "m"],
  ["No fee for candidates and honest feedback after every interview.", "امیدواروں سے کوئی فیس نہیں اور ہر انٹرویو کے بعد ایماندارانہ رائے۔", "f"],
  ["They placed me as a React developer at a software house within a month.", "انہوں نے ایک مہینے میں مجھے ایک سافٹ ویئر ہاؤس میں ری ایکٹ ڈیولپر لگوا دیا۔", "m"],
  ["Our customer-support team was hired through them, with a free replacement when one person left.", "ہماری کسٹمر سپورٹ ٹیم انہی کے ذریعے بھرتی ہوئی، اور ایک شخص کے جانے پر مفت متبادل ملا۔", "m"],
];
const EXEC_REVIEWS: Review[] = [
  ["They found our new CFO in five weeks, and every candidate on the shortlist was strong.", "انہوں نے پانچ ہفتوں میں ہمارا نیا سی ایف او ڈھونڈ دیا، اور فہرست کا ہر امیدوار مضبوط تھا۔", "m"],
  ["A discreet approach while I was still employed; my move to head of sales was handled perfectly.", "ملازمت کے دوران ہی رازدارانہ رابطہ؛ ہیڈ آف سیلز کے عہدے پر میری منتقلی بہترین طریقے سے ہوئی۔", "f"],
  ["Their salary benchmark helped us make an offer that was accepted the first time.", "ان کے تنخواہ کے موازنے سے ہم نے ایسی پیشکش کی جو پہلی بار میں قبول ہو گئی۔", "m"],
  ["Reference checks were thorough and the consultant stayed in touch through my first quarter.", "حوالوں کی جانچ مکمل تھی اور کنسلٹنٹ میری پہلی سہ ماہی تک رابطے میں رہے۔", "f"],
  ["Placed as a hotel general manager in Dubai, with family status and a clear contract.", "دبئی میں فیملی اسٹیٹس اور واضح معاہدے کے ساتھ ہوٹل جنرل منیجر کی تعیناتی ہوئی۔", "m"],
];
const PRINT_24H_REVIEWS: Review[] = [
  ["Ordered 500 business cards at 6pm and picked them up the next morning. Colours were spot on.", "شام 6 بجے 500 بزنس کارڈز کا آرڈر دیا اور اگلی صبح لے لیے۔ رنگ بالکل درست تھے۔", "m"],
  ["Our event roll-up and flyers were printed overnight before the expo.", "نمائش سے پہلے ہمارا ایونٹ رول اپ اور فلائرز راتوں رات پرنٹ ہو گئے۔", "f"],
  ["They printed my thesis copies the same day and bound them neatly.", "انہوں نے میری تھیسس کی کاپیاں اسی دن پرنٹ کر کے صاف ستھری بائنڈنگ کر دی۔", "f"],
  ["Free digital proof on WhatsApp within an hour, so nothing went wrong.", "ایک گھنٹے میں واٹس ایپ پر مفت ڈیجیٹل پروف، اس لیے کوئی غلطی نہیں ہوئی۔", "m"],
  ["Product stickers for my home brand were ready in 24 hours, as promised.", "میرے ہوم برانڈ کے پروڈکٹ اسٹیکرز وعدے کے مطابق 24 گھنٹے میں تیار تھے۔", "f"],
];
const SIGNAGE_REVIEWS: Review[] = [
  ["Our ACP board with LED letters was made and fitted in six days. It looks premium at night.", "ہمارا ایل ای ڈی حروف والا اے سی پی بورڈ چھ دن میں تیار ہو کر لگ گیا۔ رات کو بہت شاندار لگتا ہے۔", "m"],
  ["The neon logo for our café is the first thing customers photograph.", "ہمارے کیفے کا نیون لوگو وہ پہلی چیز ہے جس کی گاہک تصویر لیتے ہیں۔", "f"],
  ["They wrapped all twelve of our delivery bikes in a weekend, colours matched perfectly.", "انہوں نے ایک ویک اینڈ میں ہماری بارہ ڈیلیوری بائیکس پر ریپ لگائے، رنگ بالکل میچ تھے۔", "m"],
  ["The scaled proof on a photo of our shop made it easy to approve the size.", "ہماری دکان کی تصویر پر اسکیل شدہ پروف سے سائز منظور کرنا آسان ہو گیا۔", "f"],
  ["Two summers on, the flex board still has not faded.", "دو گرمیاں گزرنے کے بعد بھی فلیکس بورڈ کا رنگ پھیکا نہیں پڑا۔", "m"],
];
const BUSINESS_TRAVEL_REVIEWS: Review[] = [
  ["They manage all our team's flights and hotels, with one monthly invoice and GST receipts.", "وہ ہماری پوری ٹیم کی پروازیں اور ہوٹل سنبھالتے ہیں، ایک ماہانہ انوائس اور جی ایس ٹی رسیدوں کے ساتھ۔", "m"],
  ["My Dubai meeting moved a day earlier and they rebooked the flight and hotel within an hour.", "میری دبئی کی میٹنگ ایک دن پہلے ہو گئی اور انہوں نے ایک گھنٹے میں پرواز اور ہوٹل دوبارہ بک کر دیے۔", "f"],
  ["The China business visa was processed with the invitation letter checked in advance.", "چین کا بزنس ویزا دعوت نامہ پہلے سے چیک کر کے پروسیس کیا گیا۔", "m"],
  ["Corporate fares on PIA and Emirates beat what we were finding online.", "پی آئی اے اور ایمریٹس پر کارپوریٹ کرائے آن لائن ملنے والے کرایوں سے بہتر تھے۔", "f"],
  ["A 24/7 WhatsApp line for travellers; someone always answers, even at 3am.", "مسافروں کے لیے 24/7 واٹس ایپ لائن؛ رات 3 بجے بھی کوئی نہ کوئی جواب دیتا ہے۔", "m"],
];
const STREETWEAR_REVIEWS: Review[] = [
  ["The heavyweight hoodie is thick, the oversized fit is spot on and it survived ten washes.", "ہیوی ویٹ ہوڈی موٹی ہے، اوور سائزڈ فٹ بالکل درست ہے اور دس دھلائیوں کے بعد بھی ویسی ہی ہے۔", "m"],
  ["The cargo pants have real pockets and the olive colour is exactly like the photos.", "کارگو پینٹ میں اصلی جیبیں ہیں اور زیتونی رنگ بالکل تصویروں جیسا ہے۔", "m"],
  ["Ordered the black women's hoodie in M; the size chart was accurate.", "خواتین کی سیاہ ہوڈی ایم سائز میں منگوائی؛ سائز چارٹ بالکل درست تھا۔", "f"],
  ["New drops every Friday, and my order still reached Lahore in two days.", "ہر جمعہ نئے ڈراپس، اور میرا آرڈر پھر بھی دو دن میں لاہور پہنچ گیا۔", "f"],
  ["Exchanged a tee for a bigger size without any hassle.", "ٹی شرٹ بغیر کسی پریشانی کے بڑے سائز سے تبدیل ہو گئی۔", "m"],
];
const WOMENS_SHOE_REVIEWS: Review[] = [
  ["My bridal khussa matched the lehenga perfectly and was comfortable all night.", "میرا برائیڈل کھسہ لہنگے سے بالکل میچ تھا اور ساری رات آرام دہ رہا۔", "f"],
  ["The nude pumps are elegant and the heel is stable enough for a long office day.", "نیوڈ پمپس خوبصورت ہیں اور ہیل اتنی مضبوط ہے کہ دفتر کا لمبا دن آرام سے گزر جاتا ہے۔", "f"],
  ["Ordered silver pumps for my walima; they arrived beautifully boxed in two days.", "اپنے ولیمے کے لیے سلور پمپس منگوائے؛ دو دن میں خوبصورت ڈبے میں پہنچ گئے۔", "f"],
  ["Exchanged a size 38 for a 39 with no questions asked.", "38 سائز بغیر کسی سوال کے 39 سے تبدیل ہو گیا۔", "f"],
  ["Bought heels as a gift for my wife; she loved the fit and the finish.", "بیوی کے لیے تحفے میں ہیلز خریدیں؛ انہیں فٹنگ اور فنشنگ بہت پسند آئی۔", "m"],
];

/** Bread-first bakery (bakery-02): loaves, rusks and the early opening, not birthday cakes. */
const BREAD_REVIEWS: Review[] = [
  ["The sourdough has a proper crust and a soft, open crumb. I pick up a loaf every morning on the way to work.", "سار ڈو کی کرسٹ واقعی خستہ اور اندر سے نرم ہے۔ میں روز صبح دفتر جاتے ہوئے ایک لوف لیتا ہوں۔", "m"],
  ["Their whole wheat bread is still warm at seven, and it stays soft for days without preservatives.", "ان کی براؤن بریڈ صبح سات بجے بھی گرم ملتی ہے، اور پریزرویٹو کے بغیر کئی دن نرم رہتی ہے۔", "f"],
  ["The garlic bread loaf is a family favourite with our Sunday karahi.", "گارلک بریڈ لوف اتوار کی کڑاہی کے ساتھ ہماری فیملی کی پسندیدہ ہے۔", "m"],
  ["Chicken patties straight out of the oven, flaky and not oily at all.", "تنور سے نکلی تازہ چکن پیٹیز، خستہ اور بالکل بھی چکنی نہیں۔", "f"],
  ["Fresh bread every day at fair prices. You can smell the bakery from down the street.", "مناسب قیمت پر روزانہ تازہ بریڈ۔ گلی کے کونے سے ہی بیکری کی خوشبو آ جاتی ہے۔", "m"],
];

/** Custom-cake studio (bakery-03): designer, wedding and birthday cakes. */
const CAKE_REVIEWS: Review[] = [
  ["They made a three-tier wedding cake exactly like our sketch, and it tasted as good as it looked.", "انہوں نے ہمارے خاکے کے عین مطابق تین منزلہ شادی کا کیک بنایا، اور ذائقہ بھی اتنا ہی اچھا تھا جتنا دیکھنے میں۔", "f"],
  ["Ordered a theme cake for my son's birthday three days ahead. The fondant work was perfect.", "بیٹے کی سالگرہ کے لیے تین دن پہلے تھیم کیک آرڈر کیا۔ فونڈنٹ کا کام بہترین تھا۔", "m"],
  ["The red velvet is moist and not too sweet. Delivered right on time for the party.", "ریڈ ویلویٹ نرم ہے اور زیادہ میٹھا نہیں۔ پارٹی کے لیے بالکل وقت پر ڈیلیور ہوا۔", "f"],
  ["They sent a design sketch on WhatsApp before baking and changed the colours twice without fuss.", "بیک کرنے سے پہلے واٹس ایپ پر ڈیزائن کا خاکہ بھیجا اور بغیر کسی پریشانی کے دو بار رنگ بدلے۔", "f"],
  ["The best chocolate fudge cake in the city. Our office orders one every month.", "شہر کا بہترین چاکلیٹ فج کیک۔ ہمارا دفتر ہر مہینے ایک منگواتا ہے۔", "m"],
];

export type Faq = [q: string, qUr: string, a: string, aUr: string];

/** Corporate & tax practice (law-04): advisory questions, not "which courts". */
const CORPORATE_LAW_FAQ: Faq[] = [
  ["How do I book an advisory call?", "ایڈوائزری کال کیسے بک کروں؟", "Use the consultation form or WhatsApp us. A partner confirms a time within one working day, at our office or by video call.", "مشاورت فارم استعمال کریں یا واٹس ایپ کریں۔ ایک پارٹنر ایک ورکنگ دن کے اندر دفتر یا ویڈیو کال پر وقت طے کر دیتا ہے۔"],
  ["How are your fees charged?", "آپ کی فیس کیسے لی جاتی ہے؟", "Company formation and filings are fixed-fee. Ongoing advisory is a monthly retainer, and every engagement is quoted in writing before work starts.", "کمپنی رجسٹریشن اور فائلنگ کی فیس مقرر ہے۔ مسلسل مشاورت ماہانہ ریٹینر پر ہوتی ہے، اور ہر کام کی فیس شروع ہونے سے پہلے تحریری طور پر بتائی جاتی ہے۔"],
  ["How long does it take to register a company with the SECP?", "ایس ای سی پی میں کمپنی رجسٹر کرانے میں کتنا وقت لگتا ہے؟", "Name reservation takes 1–2 days and incorporation usually 3–5 working days once the documents are signed.", "نام کی منظوری میں 1 سے 2 دن اور دستاویزات پر دستخط کے بعد رجسٹریشن میں عموماً 3 سے 5 ورکنگ دن لگتے ہیں۔"],
  ["Can you handle our annual SECP and FBR compliance?", "کیا آپ ہماری سالانہ ایس ای سی پی اور ایف بی آر کمپلائنس سنبھال سکتے ہیں؟", "Yes. We keep a compliance calendar for each client and file annual returns, statutory forms and tax returns before the deadlines.", "جی ہاں۔ ہم ہر کلائنٹ کے لیے کمپلائنس کیلنڈر رکھتے ہیں اور سالانہ ریٹرنز، قانونی فارمز اور ٹیکس ریٹرنز مقررہ تاریخ سے پہلے جمع کراتے ہیں۔"],
  ["Is our information kept confidential?", "کیا ہماری معلومات راز میں رہیں گی؟", "Yes. Everything you share is protected by advocate–client privilege, and we sign an NDA on request.", "جی ہاں۔ آپ کی ہر بات وکیل اور موکل کے درمیان رازداری کے اصول کے تحت محفوظ رہتی ہے، اور درخواست پر ہم این ڈی اے پر دستخط کرتے ہیں۔"],
];

/** Signage / large-format house (printing-04). */
const signageFaq = (city: string): Faq[] => {
  const cu = cityInfo(city).ur;
  return [
    ["How long does a signboard take?", "سائن بورڈ میں کتنا وقت لگتا ہے؟", "Flex and vinyl jobs are ready in 1–2 days. ACP boards with 3D or LED letters take 5–7 days, including installation.", "فلیکس اور وینائل کا کام 1 سے 2 دن میں تیار ہو جاتا ہے۔ تھری ڈی یا ایل ای ڈی حروف والے اے سی پی بورڈز میں تنصیب سمیت 5 سے 7 دن لگتے ہیں۔"],
    ["Do you install the signs?", "کیا آپ سائن لگاتے بھی ہیں؟", `Yes. Our own team measures, fits and wires every board. Site visits in ${city} are free.`, `جی ہاں۔ ہماری اپنی ٹیم ہر بورڈ کی پیمائش، فٹنگ اور وائرنگ کرتی ہے۔ ${cu} میں سائٹ وزٹ مفت ہے۔`],
    ["How big can you print?", "آپ کتنا بڑا پرنٹ کر سکتے ہیں؟", "Up to 16 ft wide in one piece. Larger walls and billboards are printed in panels and joined on site.", "ایک ٹکڑے میں 16 فٹ تک چوڑا۔ اس سے بڑی دیواریں اور بل بورڈز پینلز میں پرنٹ ہو کر سائٹ پر جوڑے جاتے ہیں۔"],
    ["Will the print fade outdoors?", "کیا باہر لگا پرنٹ پھیکا پڑ جائے گا؟", "We use UV-resistant inks and laminates rated for 3–5 years outdoors in Pakistani summers.", "ہم یو وی سے محفوظ انکس اور لیمینیشن استعمال کرتے ہیں جو پاکستانی گرمیوں میں 3 سے 5 سال باہر چلتی ہیں۔"],
    ["Will I see the design before it is made?", "کیا بننے سے پہلے ڈیزائن دیکھ سکوں گا؟", "Yes. We send a scaled proof on WhatsApp, with the board drawn on a photo of your shop front, and start only after you approve it.", "جی ہاں۔ ہم واٹس ایپ پر اسکیل شدہ پروف بھیجتے ہیں جس میں بورڈ آپ کی دکان کی تصویر پر دکھایا جاتا ہے، اور منظوری کے بعد ہی کام شروع کرتے ہیں۔"],
  ];
};

/**
 * Home appliances & solar (electronics-03, "Installation included"): installation, warranty claims and the solar survey
 * first, then delivery, payment and returns. Six questions, so the two-column FAQ splits 3 + 3. Payment is cash on delivery
 * only, like every demo store (the checkout offers nothing else).
 */
const applianceFaq = (city: string): Faq[] => {
  const cu = cityInfo(city).ur;
  return [
    ["Is installation included?", "کیا تنصیب شامل ہے؟", `Yes, in ${city}. Our own technicians install refrigerators, washing machines and ovens free on the day of delivery or the next day: unpacking, levelling, water and drain connections and a test run, and they take the packaging away. A wall bracket, extra pipe or a new socket is quoted before the work starts.`, `جی ہاں، ${cu} میں۔ ہمارے اپنے ٹیکنیشنز فریج، واشنگ مشین اور اوون کی تنصیب ڈیلیوری کے دن یا اگلے دن مفت کرتے ہیں: پیکنگ کھولنا، برابر کرنا، پانی اور نکاسی کے کنکشن اور ٹیسٹ رن، اور پیکنگ کا سامان ساتھ لے جاتے ہیں۔ دیوار کا بریکٹ، اضافی پائپ یا نیا ساکٹ ہو تو کام سے پہلے اس کی قیمت بتا دی جاتی ہے۔`],
    ["How do I claim the warranty?", "وارنٹی کلیم کیسے کروں؟", "Send your order number and a photo or video of the fault on WhatsApp. We book the brand's service visit for you and follow it up until the unit is repaired or replaced. The warranty of each product is listed on its page.", "اپنا آرڈر نمبر اور خرابی کی تصویر یا ویڈیو واٹس ایپ پر بھیجیں۔ ہم کمپنی کے سروس وزٹ کی بکنگ کرتے ہیں اور مرمت یا تبدیلی تک پیروی کرتے ہیں۔ ہر پروڈکٹ کی وارنٹی اس کے صفحے پر درج ہے۔"],
    ["Do you survey the site before a solar quote?", "کیا سولر کوٹ سے پہلے سائٹ کا سروے ہوتا ہے؟", `Yes, and the survey is free in ${city} and nearby cities. Our engineer checks the roof, the shade and your load, and you get a written quote within 48 hours. Installation follows within 7–10 days of the survey, and we file the net-metering application for you.`, `جی ہاں، اور ${cu} اور قریبی شہروں میں سروے مفت ہے۔ ہمارا انجینئر چھت، سائے اور آپ کے لوڈ کا جائزہ لیتا ہے، اور 48 گھنٹے میں تحریری کوٹ مل جاتا ہے۔ سروے کے 7 سے 10 دن کے اندر تنصیب ہوتی ہے، اور نیٹ میٹرنگ کی درخواست ہم جمع کراتے ہیں۔`],
    ["How long does delivery take?", "ڈیلیوری میں کتنا وقت لگتا ہے؟", `1-2 working days within ${city} and 2-4 working days to other cities. Large appliances come on our own vehicle, carried to your floor.`, `${cu} میں 1 سے 2 ورکنگ دن اور دوسرے شہروں میں 2 سے 4 ورکنگ دن۔ بڑے آلات ہماری اپنی گاڑی پر آتے ہیں اور آپ کی منزل تک پہنچائے جاتے ہیں۔`],
    ["How do I pay?", "ادائیگی کیسے ہوتی ہے؟", "Cash on delivery: you pay when the appliance reaches you and you have checked it, or when a solar system is installed and running. Nothing is paid in advance.", "کیش آن ڈیلیوری: آلہ ملنے اور چیک کرنے کے بعد، یا سولر سسٹم کی تنصیب مکمل ہو کر چلنے پر ادائیگی کریں۔ پیشگی کوئی رقم نہیں لی جاتی۔"],
    ["Can I return an appliance?", "کیا میں کوئی آلہ واپس کر سکتا ہوں؟", "An unused appliance in its sealed box can be returned or exchanged within 7 days of delivery. A unit that arrives damaged or faulty is replaced free: tell us within 48 hours, with a photo.", "سیل بند ڈبے میں غیر استعمال شدہ آلہ ڈیلیوری کے 7 دن کے اندر واپس یا تبدیل ہو سکتا ہے۔ خراب یا ٹوٹا ہوا آلہ پہنچے تو 48 گھنٹے میں تصویر کے ساتھ بتائیں، اسے مفت تبدیل کیا جاتا ہے۔"],
  ];
};

/** IT recruiter (recruiting-09): free for candidates, technical screening, remote roles. */
const IT_RECRUIT_FAQ: Faq[] = [
  ["How do I apply?", "درخواست کیسے دوں؟", "Open any vacancy and send your CV with a GitHub or portfolio link. Shortlisted candidates hear from us within 3 working days.", "کسی بھی آسامی کو کھولیں اور اپنا سی وی گِٹ ہب یا پورٹ فولیو لنک کے ساتھ بھیجیں۔ شارٹ لسٹ امیدواروں سے ہم 3 ورکنگ دن کے اندر رابطہ کرتے ہیں۔"],
  ["Do you charge candidates?", "کیا آپ امیدواروں سے فیس لیتے ہیں؟", "No. Employers pay our fee, so applying, the technical screen and interview prep are free for candidates.", "نہیں۔ ہماری فیس آجر ادا کرتے ہیں، اس لیے درخواست، تکنیکی جانچ اور انٹرویو کی تیاری امیدواروں کے لیے مفت ہے۔"],
  ["What is the technical screen?", "تکنیکی جانچ کیا ہوتی ہے؟", "A 45-minute practical interview with one of our engineers: a small coding task and a talk through your past projects.", "ہمارے کسی انجینئر کے ساتھ 45 منٹ کا عملی انٹرویو: ایک چھوٹا کوڈنگ ٹاسک اور آپ کے پچھلے پروجیکٹس پر بات چیت۔"],
  ["Do you place remote roles?", "کیا آپ ریموٹ نوکریاں بھی دلواتے ہیں؟", "Yes. Many of our roles are with UK, EU and Gulf teams who hire developers working from Pakistan, paid monthly.", "جی ہاں۔ ہماری بہت سی نوکریاں برطانیہ، یورپ اور خلیج کی ان ٹیموں کے ساتھ ہیں جو پاکستان سے کام کرنے والے ڈیولپرز رکھتی ہیں، ماہانہ تنخواہ کے ساتھ۔"],
  ["How long does hiring take?", "بھرتی میں کتنا وقت لگتا ہے؟", "Usually 2–4 weeks from the technical screen to an offer.", "تکنیکی جانچ سے آفر تک عموماً 2 سے 4 ہفتے۔"],
];

/** Healthcare recruiter (recruiting-05): licensing exams, DataFlow and PNC / PMDC, not the labour-visa answers. */
const MEDICAL_RECRUIT_FAQ: Faq[] = [
  ["How do I apply?", "درخواست کیسے دوں؟", "Open any vacancy and send your CV with your licence and registration details. Shortlisted candidates hear from us within 3 working days.", "کسی بھی آسامی کو کھولیں اور اپنا سی وی لائسنس اور رجسٹریشن کی تفصیل کے ساتھ بھیجیں۔ شارٹ لسٹ امیدواروں سے ہم 3 ورکنگ دن کے اندر رابطہ کرتے ہیں۔"],
  ["Which licences and exams do I need?", "کون سے لائسنس اور امتحان درکار ہیں؟", "Gulf hospitals need a Prometric, DHA, DOH or MOH exam, a DataFlow check of your degree and experience, and PNC (nurses) or PMDC (doctors) registration in good standing. UK roles need NMC or HCPC registration and IELTS or OET.", "خلیجی ہسپتالوں کے لیے پرومیٹرک، ڈی ایچ اے، ڈی او ایچ یا ایم او ایچ کا امتحان، ڈگری اور تجربے کی ڈیٹا فلو تصدیق، اور پی این سی (نرسز) یا پی ایم ڈی سی (ڈاکٹرز) کی فعال رجسٹریشن ضروری ہے۔ برطانیہ کے لیے این ایم سی یا ایچ سی پی سی رجسٹریشن اور آئیلٹس یا او ای ٹی درکار ہے۔"],
  ["Do you help with DataFlow and the licence?", "کیا آپ ڈیٹا فلو اور لائسنس میں مدد کرتے ہیں؟", "Yes. Our licensing officer files your DataFlow, books the exam and follows your licence until the visa is issued.", "جی ہاں۔ ہمارا لائسنسنگ آفیسر آپ کی ڈیٹا فلو فائل کرتا ہے، امتحان بک کرواتا ہے اور ویزا جاری ہونے تک لائسنس کی پیروی کرتا ہے۔"],
  ["Do you charge candidates?", "کیا آپ امیدواروں سے فیس لیتے ہیں؟", "Registration and interview preparation are free. Government-approved processing fees are charged only after you receive an offer, always against a receipt.", "رجسٹریشن اور انٹرویو کی تیاری مفت ہے۔ حکومت سے منظور شدہ پروسیسنگ فیس صرف آفر ملنے کے بعد اور ہمیشہ رسید کے ساتھ لی جاتی ہے۔"],
  ["How long does the process take?", "پورے عمل میں کتنا وقت لگتا ہے؟", "Usually 2–4 months for the Gulf (exam, DataFlow and licence) and 4–6 months for the UK.", "خلیج کے لیے عموماً 2 سے 4 ماہ (امتحان، ڈیٹا فلو اور لائسنس) اور برطانیہ کے لیے 4 سے 6 ماہ۔"],
];

/** Corporate travel desk (travel-10): company accounts, policy and approvals, not group tours and custom holidays. */
const CORPORATE_TRAVEL_FAQ: Faq[] = [
  ["Do you offer credit terms to companies?", "کیا آپ کمپنیوں کو ادھار کی سہولت دیتے ہیں؟", "Yes. Approved companies get a monthly credit line and one consolidated invoice with GST receipts.", "جی ہاں۔ منظور شدہ کمپنیوں کو ماہانہ کریڈٹ لائن اور جی ایس ٹی رسیدوں کے ساتھ ایک مشترکہ انوائس ملتی ہے۔"],
  ["Can you follow our travel policy?", "کیا آپ ہماری ٹریول پالیسی کے مطابق بکنگ کر سکتے ہیں؟", "Yes. We set up your fare classes, hotel limits and approvers, and check every booking against the policy before ticketing.", "جی ہاں۔ ہم آپ کی کرایہ کلاسز، ہوٹل کی حدیں اور منظوری دینے والے افراد درج کرتے ہیں، اور ٹکٹ سے پہلے ہر بکنگ پالیسی کے مطابق چیک کرتے ہیں۔"],
  ["How do approvals work?", "منظوری کیسے ہوتی ہے؟", "Your account manager sends the options to the approver by email or WhatsApp, and we issue tickets only after approval.", "آپ کا اکاؤنٹ منیجر آپشنز ای میل یا واٹس ایپ پر منظوری دینے والے کو بھیجتا ہے، اور ٹکٹ صرف منظوری کے بعد جاری ہوتے ہیں۔"],
  ["What if a flight changes after office hours?", "اگر دفتری اوقات کے بعد پرواز بدل جائے تو؟", "Travellers call our 24/7 line for rebooking, and the account manager follows up the next working morning.", "مسافر دوبارہ بکنگ کے لیے ہماری 24/7 لائن پر کال کرتے ہیں، اور اکاؤنٹ منیجر اگلے ورکنگ دن صبح پیروی کرتا ہے۔"],
  ["Do you handle visas and group travel for staff?", "کیا آپ عملے کے ویزے اور گروپ سفر کا انتظام کرتے ہیں؟", "Yes. Business visas, conference and sales-team trips, and staff Umrah groups, with flights, hotels and transfers on one invoice.", "جی ہاں۔ بزنس ویزے، کانفرنس اور سیلز ٹیم کے دورے، اور عملے کے عمرہ گروپس، پرواز، ہوٹل اور ٹرانسفر سمیت ایک ہی انوائس پر۔"],
];

/** White-collar placement (recruiting-03) or executive search (recruiting-06): no protector, GAMCA or OEP licence. */
const officeRecruitFaq = (executive: boolean): Faq[] => [
  executive
    ? ["How do I share my CV in confidence?", "اپنا سی وی رازداری سے کیسے بھیجوں؟", "Send it through any vacancy or on WhatsApp. It is never shared with an employer without your permission.", "کسی بھی آسامی کے ذریعے یا واٹس ایپ پر بھیجیں۔ آپ کی اجازت کے بغیر یہ کسی آجر کو نہیں دکھایا جاتا۔"]
    : ["How do I apply for a job?", "نوکری کے لیے درخواست کیسے دوں؟", "Open any vacancy and submit your CV with the form. Shortlisted candidates get a call within 3 working days.", "کسی بھی آسامی کو کھولیں اور فارم کے ساتھ اپنا سی وی جمع کریں۔ شارٹ لسٹ امیدواروں کو 3 ورکنگ دن کے اندر کال آتی ہے۔"],
  ["Do you charge candidates?", "کیا آپ امیدواروں سے فیس لیتے ہیں؟", "No. Our fee is paid by the employer, so registration and interviews are free for candidates.", "نہیں۔ ہماری فیس آجر ادا کرتے ہیں، اس لیے رجسٹریشن اور انٹرویو امیدواروں کے لیے مفت ہیں۔"],
  executive
    ? ["How long does a search take?", "تلاش میں کتنا وقت لگتا ہے؟", "A shortlist of three to five interviewed, reference-checked candidates in two to three weeks; most searches close within eight weeks.", "تین سے پانچ انٹرویو شدہ اور تصدیق شدہ امیدواروں کی فہرست دو سے تین ہفتوں میں؛ زیادہ تر تلاشیں آٹھ ہفتوں میں مکمل ہو جاتی ہیں۔"]
    : ["How long does hiring take?", "بھرتی میں کتنا وقت لگتا ہے؟", "Most office roles are filled in 2–4 weeks from the first interview.", "زیادہ تر دفتری عہدے پہلے انٹرویو سے 2 سے 4 ہفتوں میں پُر ہو جاتے ہیں۔"],
  ["Which employers do you recruit for?", "آپ کن آجروں کے لیے بھرتی کرتے ہیں؟", executive ? "Leading companies in Pakistan and the Gulf: FMCG, pharma, banking, telecom, textiles and hospitality." : "Banks, FMCG, telecom, software houses and retail groups in Pakistan, and a few employers in the Gulf.", executive ? "پاکستان اور خلیج کے بڑے ادارے: ایف ایم سی جی، فارما، بینکنگ، ٹیلی کام، ٹیکسٹائل اور ہاسپیٹیلیٹی۔" : "پاکستان میں بینک، ایف ایم سی جی، ٹیلی کام، سافٹ ویئر ہاؤسز اور ریٹیل گروپس، اور خلیج کے کچھ آجر۔"],
  ["Do you help employers hire?", "کیا آپ آجروں کے لیے بھرتی کرتے ہیں؟", "Yes. Send us the role; you get a screened shortlist, and a free replacement if a hire leaves in the first 90 days.", "جی ہاں۔ ہمیں عہدے کی تفصیل بھیجیں؛ آپ کو جانچے ہوئے امیدواروں کی فہرست ملے گی، اور اگر نیا ملازم پہلے 90 دن میں چھوڑ دے تو مفت متبادل۔"],
];

function faqsFor(key: CategoryKey, city: string, profile: Profile): Faq[] {
  if (profile.faq) return profile.faq(city);
  const c = cityInfo(city);
  const cu = c.ur;
  // a store that delivers in its own city (same day, or a 60-minute express) does not promise COD "across Pakistan".
  // Payment: cash on delivery only. The checkout has no other method (tenant settings: `commerce.codEnabled`; orders
  // store paymentMethod "COD"), so the FAQ promises no bank transfer, JazzCash, EasyPaisa or card.
  const delivery: [Faq, Faq] =
    profile.delivery === "express"
      ? [
          ["How do I pay?", "ادائیگی کیسے ہوتی ہے؟", `Cash on delivery: you pay the rider in cash when your order reaches you, anywhere we deliver in ${city}. Nothing is paid in advance.`, `کیش آن ڈیلیوری: ${cu} میں جہاں بھی ہم ڈیلیوری کرتے ہیں، آرڈر ملنے پر رائیڈر کو نقد ادائیگی کریں۔ پیشگی کوئی رقم نہیں لی جاتی۔`],
          ["How long does delivery take?", "ڈیلیوری میں کتنا وقت لگتا ہے؟", `Within 60 minutes anywhere in ${city}, every day until closing time.`, `${cu} میں کہیں بھی 60 منٹ کے اندر، ہر روز دکان بند ہونے تک۔`],
        ]
      : profile.delivery === "city"
        ? [
            ["How do I pay?", "ادائیگی کیسے ہوتی ہے؟", `Cash on delivery: in ${city} you pay our rider, and in other cities the courier, when the parcel reaches you. Nothing is paid in advance.`, `کیش آن ڈیلیوری: ${cu} میں ہمارے رائیڈر کو اور دوسرے شہروں میں کوریئر کو، پارسل ملنے پر ادائیگی کریں۔ پیشگی کوئی رقم نہیں لی جاتی۔`],
            ["How long does delivery take?", "ڈیلیوری میں کتنا وقت لگتا ہے؟", `Same day in ${city} for orders placed before 3pm, and 2-4 working days to other cities.`, `${cu} میں دوپہر 3 بجے سے پہلے کے آرڈر اسی دن، اور دوسرے شہروں میں 2 سے 4 ورکنگ دن۔`],
          ]
        : [
            ["How do I pay?", "ادائیگی کیسے ہوتی ہے؟", "Cash on delivery, anywhere in Pakistan: you pay the courier when the parcel reaches you. Nothing is paid in advance.", "پورے پاکستان میں کیش آن ڈیلیوری: پارسل ملنے پر کوریئر کو ادائیگی کریں۔ پیشگی کوئی رقم نہیں لی جاتی۔"],
            ["How long does delivery take?", "ڈیلیوری میں کتنا وقت لگتا ہے؟", `1-2 working days within ${city} and 2-4 working days for the rest of Pakistan.`, `${cu} میں 1 سے 2 ورکنگ دن اور باقی پاکستان میں 2 سے 4 ورکنگ دن۔`],
          ];
  const ecom = (last: Faq): Faq[] => [
    ...delivery,
    key === "medical"
      ? ["Can I return medicines?", "کیا دوائیں واپس ہو سکتی ہیں؟", "Sealed devices can be exchanged within 7 days. For safety, medicines cannot be returned once delivered unless we sent the wrong item.", "سیل بند آلات 7 دن کے اندر تبدیل ہو سکتے ہیں۔ حفاظت کی خاطر ڈیلیور شدہ دوائیں واپس نہیں ہوتیں، سوائے اس کے کہ ہم نے غلط چیز بھیجی ہو۔"]
      : ["Can I exchange or return an item?", "کیا میں کوئی چیز تبدیل یا واپس کر سکتا ہوں؟", "Unused items in their original packaging can be exchanged within 7 days of delivery.", "غیر استعمال شدہ اشیاء اصل پیکنگ میں ڈیلیوری کے 7 دن کے اندر تبدیل کی جا سکتی ہیں۔"],
    // (there is no "Track Order" lookup page: the order page opens right after checkout)
    ["How do I track my order?", "آرڈر کیسے ٹریک کروں؟", "After checkout you land on your order page, which shows its status. Keep that link, or send us your order number on WhatsApp for an update.", "چیک آؤٹ کے بعد آپ اپنے آرڈر کے صفحے پر پہنچتے ہیں جہاں اس کی صورتحال نظر آتی ہے۔ وہ لنک محفوظ رکھیں، یا تازہ صورتحال کے لیے واٹس ایپ پر اپنا آرڈر نمبر بھیجیں۔"],
    last,
  ];
  const genuine: Faq = ["Are the products genuine?", "کیا مصنوعات اصلی ہیں؟", "Yes. We source directly from brands and authorised distributors, and every item is checked before dispatch.", "جی ہاں۔ ہم براہ راست برانڈز اور مجاز ڈسٹری بیوٹرز سے خریدتے ہیں، اور ہر چیز روانگی سے پہلے چیک کی جاتی ہے۔"];
  const restaurant = (special: Faq): Faq[] => [
    ["Which areas do you deliver to?", "آپ کن علاقوں میں ڈیلیوری کرتے ہیں؟", `${c.zones.map(([n]) => n).join(", ")} and nearby areas of ${city}. The delivery fee depends on the zone.`, `${c.zones.map(([, n]) => n).join("، ")} اور ${cu} کے قریبی علاقے۔ ڈیلیوری فیس علاقے کے حساب سے ہے۔`],
    ["What is the minimum order for delivery?", "ڈیلیوری کے لیے کم از کم آرڈر کتنا ہے؟", "Rs 500 for nearby zones and Rs 800 for farther zones.", "قریبی علاقوں کے لیے کم از کم آرڈر 500 روپے اور دور کے علاقوں کے لیے 800 روپے ہے۔"],
    ["Can I pay online?", "کیا آن لائن ادائیگی ممکن ہے؟", "Not yet: you pay in cash, to the rider for delivery orders and at the counter for pickup orders.", "ابھی نہیں: ادائیگی نقد ہوتی ہے، ڈیلیوری آرڈرز میں رائیڈر کو اور پک اپ آرڈرز میں کاؤنٹر پر۔"],
    special,
    ["Is everything halal?", "کیا سب کچھ حلال ہے؟", "Yes, all our ingredients are 100% halal and come from trusted suppliers.", "جی ہاں، ہمارے تمام اجزاء 100% حلال ہیں اور قابلِ اعتماد سپلائرز سے آتے ہیں۔"],
  ];
  switch (key) {
    case "medical":
      return ecom(["Do I need a prescription?", "کیا نسخہ ضروری ہے؟", "Prescription medicines are dispatched only after our pharmacist checks a valid prescription. Upload a clear photo on the Upload Prescription page.", "نسخے والی دوائیں ہمارا فارماسسٹ درست نسخہ چیک کرنے کے بعد ہی بھیجتا ہے۔ نسخہ اپ لوڈ کرنے والے صفحے پر صاف تصویر اپ لوڈ کریں۔"]);
    case "gifts":
      return ecom(["Can you deliver on a specific date?", "کیا آپ کسی خاص تاریخ پر ڈیلیوری کر سکتے ہیں؟", `Yes, choose your date at checkout. Same-day delivery is available in ${city} for orders placed before 3pm.`, `جی ہاں، چیک آؤٹ پر تاریخ منتخب کریں۔ ${cu} میں دوپہر 3 بجے سے پہلے کے آرڈرز کی اسی دن ڈیلیوری ہو سکتی ہے۔`]);
    case "blades":
      return ecom(["How do I care for Damascus steel?", "دمشقی اسٹیل کی دیکھ بھال کیسے کریں؟", "Hand-wash, dry immediately and apply a few drops of oil every few weeks. Never put Damascus blades in a dishwasher.", "ہاتھ سے دھوئیں، فوراً خشک کریں اور ہر چند ہفتے بعد تیل کے چند قطرے لگائیں۔ دمشقی بلیڈ کبھی ڈش واشر میں نہ ڈالیں۔"]);
    case "electronics":
      return ecom(["Do products come with a warranty?", "کیا مصنوعات کے ساتھ وارنٹی ملتی ہے؟", "Yes. Every product lists its official or shop warranty, and we help you claim it.", "جی ہاں۔ ہر پروڈکٹ کے ساتھ اس کی آفیشل یا دکان کی وارنٹی درج ہے، اور کلیم میں ہم مدد کرتے ہیں۔"]);
    case "clothing":
    case "shoes":
      return ecom(["How do I find my size?", "اپنا سائز کیسے معلوم کروں؟", "Each product has a size chart. Send us your measurements on WhatsApp and we will suggest the best size.", "ہر پروڈکٹ کے ساتھ سائز چارٹ موجود ہے۔ واٹس ایپ پر اپنی پیمائش بھیجیں، ہم بہترین سائز تجویز کریں گے۔"]);
    case "kitchen":
    case "sports":
      return ecom(genuine);
    case "pizza":
      return restaurant(["Do you cater for parties and events?", "کیا آپ پارٹیوں اور تقریبات کے لیے آرڈر لیتے ہیں؟", "Yes. WhatsApp us the date and headcount and we will share our party deals.", "جی ہاں۔ تاریخ اور مہمانوں کی تعداد کے ساتھ واٹس ایپ کریں، ہم اپنی پارٹی ڈیلز بھیج دیں گے۔"]);
    case "bakery":
      return restaurant(["How early should I order a custom cake?", "کسٹم کیک کتنے دن پہلے آرڈر کروں؟", "At least 24 hours ahead, or 3 days ahead for tiered and theme cakes.", "کم از کم 24 گھنٹے پہلے، اور ٹائرڈ یا تھیم کیک کے لیے 3 دن پہلے۔"]);
    case "gym":
      if (profile.gym === "yoga")
        return [
          ["Do I need experience to join?", "کیا شامل ہونے کے لیے تجربہ ضروری ہے؟", "No. Beginner classes start every week and our teachers offer modifications for every level.", "نہیں۔ ہر ہفتے بیگنر کلاسز شروع ہوتی ہیں اور ہمارے اساتذہ ہر سطح کے لیے آسان متبادل بتاتے ہیں۔"],
          ["What should I bring?", "مجھے ساتھ کیا لانا ہوگا؟", "Comfortable clothes and a water bottle. Mats and props are provided at the studio.", "آرام دہ کپڑے اور پانی کی بوتل۔ میٹس اور دیگر سامان اسٹوڈیو میں موجود ہے۔"],
          ["Can I try a class first?", "کیا پہلے ایک کلاس آزما سکتا ہوں؟", "Yes, book a free trial class online or on WhatsApp.", "جی ہاں، آن لائن یا واٹس ایپ پر مفت ٹرائل کلاس بک کریں۔"],
          ["Is prenatal yoga safe?", "کیا حمل کے دوران یوگا محفوظ ہے؟", "Our prenatal classes are gentle and designed for every trimester. Please bring your doctor's approval before joining.", "ہماری پری نیٹل کلاسز ہلکی پھلکی ہیں اور حمل کے ہر مرحلے کے لیے بنائی گئی ہیں۔ شامل ہونے سے پہلے اپنے ڈاکٹر کی اجازت ضرور لائیں۔"],
          ["Can I freeze my membership?", "کیا ممبرشپ روکی جا سکتی ہے؟", "Annual members can freeze their membership for up to 30 days for travel or illness.", "سالانہ ممبرز سفر یا بیماری کی صورت میں 30 دن تک ممبرشپ روک سکتے ہیں۔"],
        ];
      return [
        ["Can I try the gym before joining?", "کیا جوائن کرنے سے پہلے جم آزما سکتے ہیں؟", "Yes, book a free trial session online or on WhatsApp and a coach will show you around.", "جی ہاں، آن لائن یا واٹس ایپ پر مفت ٹرائل سیشن بک کریں، کوچ آپ کو پورا جم دکھائیں گے۔"],
        profile.gym === "women"
          ? ["What are the timings?", "اوقات کیا ہیں؟", "We are a women-only gym, open Monday to Saturday from 7am to 9pm, with female trainers on the floor at all times.", "یہ جم صرف خواتین کے لیے ہے، پیر تا ہفتہ صبح 7 سے رات 9 بجے تک کھلا رہتا ہے، اور فلور پر ہر وقت خاتون ٹرینرز موجود ہوتی ہیں۔"]
          : ["What are the timings?", "اوقات کیا ہیں؟", "Monday to Saturday 6am to 11pm, Sunday 8am to 2pm. Ladies have separate timings every day.", "پیر تا ہفتہ صبح 6 سے رات 11 بجے، اتوار صبح 8 سے دوپہر 2 بجے۔ خواتین کے لیے روزانہ الگ اوقات ہیں۔"],
        ["Is personal training included?", "کیا پرسنل ٹریننگ شامل ہے؟", "The Monthly plan includes one free PT session and the Annual plan four a month. Extra sessions can be added anytime.", "ماہانہ پلان میں ایک مفت پی ٹی سیشن اور سالانہ پلان میں ہر ماہ چار سیشن شامل ہیں۔ اضافی سیشن کسی بھی وقت لیے جا سکتے ہیں۔"],
        ["Can I freeze my membership?", "کیا ممبرشپ روکی جا سکتی ہے؟", "Annual members can freeze their membership for up to 30 days for travel or illness.", "سالانہ ممبرز سفر یا بیماری کی صورت میں 30 دن تک ممبرشپ روک سکتے ہیں۔"],
        ["Do you offer diet plans?", "کیا آپ ڈائٹ پلان دیتے ہیں؟", "Yes, our nutritionist prepares desi-friendly diet plans with monthly follow-ups.", "جی ہاں، ہماری نیوٹریشنسٹ دیسی کھانوں کے مطابق ڈائٹ پلان بناتی ہیں اور ہر مہینے فالو اپ کرتی ہیں۔"],
      ];
    case "law":
      if (profile.law === "corporate") return CORPORATE_LAW_FAQ;
      return [
        ["How do I book a consultation?", "مشاورت کیسے بک کروں؟", "Use the consultation form or WhatsApp us. We confirm a time within one working day, at the office or by video call.", "مشاورت فارم استعمال کریں یا واٹس ایپ کریں۔ ہم ایک ورکنگ دن کے اندر دفتر یا ویڈیو کال پر وقت طے کر دیتے ہیں۔"],
        ["What are your consultation fees?", "مشاورت کی فیس کتنی ہے؟", "The first 15-minute call is free. Detailed consultations and case fees are quoted in writing before any work starts.", "پہلی 15 منٹ کی کال مفت ہے۔ تفصیلی مشاورت اور مقدمے کی فیس کام شروع ہونے سے پہلے تحریری طور پر بتائی جاتی ہے۔"],
        ["Is my information kept confidential?", "کیا میری معلومات راز میں رہیں گی؟", "Yes. Everything you share is protected by advocate–client privilege.", "جی ہاں۔ آپ کی ہر بات وکیل اور موکل کے درمیان رازداری کے اصول کے تحت محفوظ رہتی ہے۔"],
        ["Do you help overseas Pakistanis?", "کیا آپ بیرون ملک پاکستانیوں کی مدد کرتے ہیں؟", "Yes. Powers of attorney, inheritance and property matters are handled remotely, with updates on WhatsApp and email.", "جی ہاں۔ مختار نامہ، وراثت اور جائیداد کے معاملات دور رہتے ہوئے نمٹائے جاتے ہیں اور واٹس ایپ و ای میل پر اپڈیٹس دی جاتی ہیں۔"],
        profile.law === "family"
          ? ["Which courts do you appear in?", "آپ کن عدالتوں میں پیش ہوتے ہیں؟", "Family and guardian courts, civil courts for inheritance and property, and the High Court for appeals.", "فیملی اور گارڈین عدالتیں، وراثت اور جائیداد کے لیے سول عدالتیں، اور اپیلوں کے لیے ہائی کورٹ۔"]
          : ["Which courts do you appear in?", "آپ کن عدالتوں میں پیش ہوتے ہیں؟", "Family, civil and sessions courts, the High Court, and tax tribunals such as the ATIR.", "فیملی، سول اور سیشن عدالتیں، ہائی کورٹ، اور اے ٹی آئی آر جیسے ٹیکس ٹربیونلز۔"],
      ];
    case "printing":
      if (profile.printing === "signage") return signageFaq(city);
      return [
        profile.printing === "24h"
          ? ["How long does printing take?", "پرنٹنگ میں کتنا وقت لگتا ہے؟", "Most digital jobs (business cards, flyers, stickers and banners) are ready within 24 hours, and same-day on request. Offset, packaging and wedding cards take 3–5 days.", "زیادہ تر ڈیجیٹل کام (بزنس کارڈز، فلائرز، اسٹیکرز اور بینرز) 24 گھنٹوں میں تیار ہو جاتے ہیں، اور درخواست پر اسی دن۔ آفسیٹ، پیکیجنگ اور شادی کارڈز میں 3 سے 5 دن لگتے ہیں۔"]
          : ["How long does printing take?", "پرنٹنگ میں کتنا وقت لگتا ہے؟", "Digital jobs such as business cards and flyers are ready in 1–2 working days. Offset, packaging and wedding cards take 5–7 days.", "بزنس کارڈز اور فلائرز جیسے ڈیجیٹل کام 1 سے 2 ورکنگ دن میں تیار ہو جاتے ہیں۔ آفسیٹ، پیکیجنگ اور شادی کارڈز میں 5 سے 7 دن لگتے ہیں۔"],
        ["Which file formats do you accept?", "آپ کون سے فائل فارمیٹ قبول کرتے ہیں؟", "Print-ready PDF, AI, CDR or high-resolution PNG/JPG (300 dpi, CMYK). No design yet? Our designers can make one.", "پرنٹ کے لیے تیار PDF، AI، CDR یا ہائی ریزولوشن PNG/JPG (300 ڈی پی آئی، CMYK)۔ ڈیزائن نہیں ہے؟ ہمارے ڈیزائنر بنا دیں گے۔"],
        ["Is there a minimum order quantity?", "کیا کم از کم آرڈر کی کوئی حد ہے؟", "Business cards and flyers start at 100 and custom boxes at 500. Banners and T-shirts can be printed from a single piece.", "بزنس کارڈز اور فلائرز کم از کم 100 اور کسٹم ڈبے 500 سے شروع ہوتے ہیں۔ بینرز اور ٹی شرٹس ایک پیس سے بھی پرنٹ ہو سکتی ہیں۔"],
        ["Will I see a proof before printing?", "کیا پرنٹنگ سے پہلے پروف ملے گا؟", "Yes. We send a free digital proof on WhatsApp and print only after you approve it.", "جی ہاں۔ ہم واٹس ایپ پر مفت ڈیجیٹل پروف بھیجتے ہیں اور آپ کی منظوری کے بعد ہی پرنٹ کرتے ہیں۔"],
        ["Do you deliver?", "کیا آپ ڈیلیوری کرتے ہیں؟", `Free pickup from our ${city} shop, or courier delivery anywhere in Pakistan in 1–3 days.`, `${cu} کی دکان سے مفت پک اپ، یا پورے پاکستان میں 1 سے 3 دن میں کوریئر ڈیلیوری۔`],
      ];
    case "travel":
      return [
        ["How long does a visit visa take?", "وزٹ ویزا میں کتنا وقت لگتا ہے؟", "UAE visas usually take 3–5 working days, Turkey e-visas 1–2 days, and Schengen or UK visas 15–30 days after the appointment.", "یو اے ای ویزا عموماً 3 سے 5 ورکنگ دن، ترکی کا ای ویزا 1 سے 2 دن، اور شینگن یا یو کے ویزا اپائنٹمنٹ کے بعد 15 سے 30 دن لیتا ہے۔"],
        ["What documents are needed for Umrah?", "عمرہ کے لیے کون سی دستاویزات چاہییں؟", "A passport valid for at least 6 months, a CNIC copy, two passport-size photos and your vaccination record. We handle the Umrah visa and Nusuk registration.", "کم از کم 6 ماہ کی میعاد والا پاسپورٹ، شناختی کارڈ کی کاپی، دو پاسپورٹ سائز تصاویر اور ویکسینیشن ریکارڈ۔ عمرہ ویزا اور نسک رجسٹریشن ہم کرواتے ہیں۔"],
        ["How do I pay, and can I get a refund?", "ادائیگی کیسے ہوگی اور کیا رقم واپس ہو سکتی ہے؟", "Pay a 30% deposit to confirm and the balance 15 days before departure. Cancellations are refunded minus airline and visa charges already paid.", "بکنگ کی تصدیق کے لیے 30% ایڈوانس اور باقی رقم روانگی سے 15 دن پہلے ادا کریں۔ منسوخی پر ایئرلائن اور ویزا کے ادا شدہ چارجز کاٹ کر رقم واپس کی جاتی ہے۔"],
        ["Do you run group departures?", "کیا آپ گروپ ٹورز کرواتے ہیں؟", "Yes. Umrah groups leave every week, and northern-areas tours leave every Friday from April to October.", "جی ہاں۔ عمرہ گروپس ہر ہفتے، اور شمالی علاقوں کے ٹورز اپریل سے اکتوبر تک ہر جمعہ کو روانہ ہوتے ہیں۔"],
        ["Can you plan a custom trip?", "کیا آپ مرضی کا سفر ترتیب دے سکتے ہیں؟", "Tell us your dates, budget and number of travellers and we will send a tailor-made itinerary within an hour.", "اپنی تاریخیں، بجٹ اور مسافروں کی تعداد بتائیں، ہم ایک گھنٹے میں آپ کی مرضی کا سفری پروگرام بھیج دیں گے۔"],
      ];
    case "realestate":
      return [
        ["How do I arrange a property visit?", "پراپرٹی دیکھنے کا وقت کیسے طے کروں؟", "Open the listing and send an enquiry, or WhatsApp the agent. Visits are arranged 7 days a week, usually within 24 hours.", "لسٹنگ کھولیں اور انکوائری بھیجیں یا ایجنٹ کو واٹس ایپ کریں۔ وزٹ ہفتے کے ساتوں دن، عموماً 24 گھنٹے کے اندر طے ہو جاتا ہے۔"],
        ["Do you verify property documents?", "کیا آپ پراپرٹی کی دستاویزات کی تصدیق کرتے ہیں؟", "Yes. We check the title, society NOC, dues clearance and approved map before any token payment.", "جی ہاں۔ کسی بھی ٹوکن ادائیگی سے پہلے ہم ملکیت، سوسائٹی این او سی، واجبات کی ادائیگی اور منظور شدہ نقشہ چیک کرتے ہیں۔"],
        ["What is your commission?", "آپ کا کمیشن کتنا ہے؟", "The standard commission is 1% of the sale price, or one month's rent for rentals, agreed in writing.", "معیاری کمیشن فروخت کی قیمت کا 1% یا کرائے کی صورت میں ایک ماہ کا کرایہ ہے، جو تحریری طور پر طے ہوتا ہے۔"],
        ["Can overseas Pakistanis buy through you?", "کیا بیرون ملک پاکستانی آپ کے ذریعے خرید سکتے ہیں؟", "Yes. We share video walkthroughs and verified documents, and complete the transfer through a power of attorney.", "جی ہاں۔ ہم ویڈیو وزٹ اور تصدیق شدہ دستاویزات بھیجتے ہیں اور مختار نامے کے ذریعے ٹرانسفر مکمل کرواتے ہیں۔"],
        ["Do you help with the transfer and taxes?", "کیا آپ ٹرانسفر اور ٹیکس میں مدد کرتے ہیں؟", "Our team guides you through the society transfer, FBR withholding taxes and stamp duty, step by step.", "ہماری ٹیم سوسائٹی ٹرانسفر، ایف بی آر ود ہولڈنگ ٹیکس اور اسٹامپ ڈیوٹی میں قدم بہ قدم رہنمائی کرتی ہے۔"],
      ];
    case "recruiting":
      if (profile.services === "it") return IT_RECRUIT_FAQ;
      if (profile.services === "office" || profile.services === "executive") return officeRecruitFaq(profile.services === "executive");
      return [
        ["How do I apply for a job?", "نوکری کے لیے درخواست کیسے دوں؟", "Open any vacancy and submit your CV with the form. Shortlisted candidates get a call within 3 working days.", "کسی بھی آسامی کو کھولیں اور فارم کے ساتھ اپنا سی وی جمع کریں۔ شارٹ لسٹ امیدواروں کو 3 ورکنگ دن کے اندر کال آتی ہے۔"],
        ["Is your agency licensed?", "کیا آپ کی ایجنسی لائسنس یافتہ ہے؟", "Yes, we are a licensed Overseas Employment Promoter registered with the Bureau of Emigration & Overseas Employment.", "جی ہاں، ہم بیورو آف امیگریشن اینڈ اوورسیز ایمپلائمنٹ سے رجسٹرڈ لائسنس یافتہ اوورسیز ایمپلائمنٹ پروموٹر ہیں۔"],
        ["What documents do I need?", "کون سی دستاویزات درکار ہیں؟", "A passport valid for 2+ years, your CNIC, education and experience certificates, and a police character certificate. We guide you through the medical.", "کم از کم 2 سال کی میعاد والا پاسپورٹ، شناختی کارڈ، تعلیمی اور تجربے کی اسناد، اور پولیس کریکٹر سرٹیفکیٹ۔ میڈیکل کے بارے میں ہم رہنمائی کرتے ہیں۔"],
        ["Do you charge candidates?", "کیا آپ امیدواروں سے فیس لیتے ہیں؟", "Registration is free. Government-approved processing fees are charged only after you receive an offer, always against a receipt.", "رجسٹریشن مفت ہے۔ حکومت سے منظور شدہ پروسیسنگ فیس صرف آفر ملنے کے بعد اور ہمیشہ رسید کے ساتھ لی جاتی ہے۔"],
        ["How long does the process take?", "پورے عمل میں کتنا وقت لگتا ہے؟", "Usually 4–8 weeks from the interview, depending on the country and the employer.", "انٹرویو کے بعد عموماً 4 سے 8 ہفتے، ملک اور آجر کے حساب سے۔"],
      ];
  }
}

/* ------------------------------------------------------------------ */
/* profiles                                                             */
/* ------------------------------------------------------------------ */

/* recruiting teams per brief: the default team is an overseas-manpower office (protector, GAMCA) */
// South Asian portraits for the Pakistani names (the blue-collar team below sets its own)
const asif = { name: "Muhammad Asif Chaudhry", nameUr: "محمد آصف چودھری", img: DESI_MEN[2] };
const sana = { name: "Sana Malik", nameUr: "ثنا ملک", img: WOMEN[0] };
const bilal = { name: "Bilal Ahmed", nameUr: "بلال احمد", img: MEN[1] };
const RECRUIT_TEAMS: Record<"office" | "executive" | "it" | "medical" | "hospitality" | "blue", TeamSeed[]> = {
  office: [
    { ...asif, role: "Managing Director", roleUr: "منیجنگ ڈائریکٹر", bio: "18 years in corporate recruitment for banks, FMCG and telecom companies.", bioUr: "بینکوں، ایف ایم سی جی اور ٹیلی کام کمپنیوں کے لیے کارپوریٹ بھرتی میں 18 سال کا تجربہ۔" },
    { ...sana, role: "HR & Placement Manager", roleUr: "ایچ آر اور پلیسمنٹ منیجر", bio: "Screens and shortlists candidates for finance, sales and customer-service roles.", bioUr: "فنانس، سیلز اور کسٹمر سروس کے عہدوں کے لیے امیدواروں کی جانچ اور شارٹ لسٹنگ کرتی ہیں۔" },
    { ...bilal, role: "Senior Recruiter – Tech & Sales", roleUr: "سینئر ریکروٹر – ٹیک اور سیلز", bio: "Runs tech and sales hiring and prepares candidates for their interviews.", bioUr: "ٹیک اور سیلز کی بھرتی سنبھالتے ہیں اور امیدواروں کو انٹرویو کے لیے تیار کرتے ہیں۔" },
  ],
  executive: [
    { ...asif, role: "Managing Partner", roleUr: "منیجنگ پارٹنر", bio: "20 years of executive search for boards and leadership teams in Pakistan and the Gulf.", bioUr: "پاکستان اور خلیج میں بورڈز اور قیادت کی ٹیموں کے لیے 20 سال کی ایگزیکٹو سرچ۔" },
    { ...sana, role: "Principal Consultant – Finance & HR", roleUr: "پرنسپل کنسلٹنٹ – فنانس اور ایچ آر", bio: "Leads the CFO, finance-head and HR-director searches.", bioUr: "سی ایف او، فنانس سربراہ اور ایچ آر ڈائریکٹر کی تلاش کی قیادت کرتی ہیں۔" },
    { ...bilal, role: "Search Consultant – Sales & Operations", roleUr: "سرچ کنسلٹنٹ – سیلز اور آپریشنز", bio: "Maps the market and approaches senior sales and plant leaders in confidence.", bioUr: "مارکیٹ کا جائزہ لیتے ہیں اور سینئر سیلز اور پلانٹ لیڈرز سے رازداری کے ساتھ رابطہ کرتے ہیں۔" },
  ],
  it: [
    { ...asif, role: "Founder", roleUr: "بانی", bio: "15 years placing engineers with software houses and remote teams.", bioUr: "سافٹ ویئر ہاؤسز اور ریموٹ ٹیموں میں انجینئرز کی تعیناتی کا 15 سالہ تجربہ۔" },
    { ...sana, role: "Talent Partner – Remote Teams", roleUr: "ٹیلنٹ پارٹنر – ریموٹ ٹیمیں", bio: "Works with UK and EU clients who hire developers in Pakistan.", bioUr: "پاکستان میں ڈیولپرز رکھنے والے برطانوی اور یورپی کلائنٹس کے ساتھ کام کرتی ہیں۔" },
    { ...bilal, role: "Technical Recruiter", roleUr: "ٹیکنیکل ریکروٹر", bio: "A former backend developer who runs our coding screens.", bioUr: "سابق بیک اینڈ ڈیولپر جو ہماری کوڈنگ جانچ کرواتے ہیں۔" },
  ],
  medical: [
    { ...asif, role: "Managing Director", roleUr: "منیجنگ ڈائریکٹر", bio: "16 years placing nurses, doctors and allied health staff in the Gulf and the UK.", bioUr: "خلیج اور برطانیہ میں نرسوں، ڈاکٹروں اور الائیڈ ہیلتھ اسٹاف کی تعیناتی کا 16 سالہ تجربہ۔" },
    { ...sana, role: "Healthcare Placement Manager", roleUr: "ہیلتھ کیئر پلیسمنٹ منیجر", bio: "Screens and shortlists candidates for hospitals and clinics.", bioUr: "ہسپتالوں اور کلینکس کے لیے امیدواروں کی جانچ اور شارٹ لسٹنگ کرتی ہیں۔" },
    { ...bilal, role: "Licensing & Documentation Officer", roleUr: "لائسنسنگ اور دستاویزات آفیسر", bio: "Handles DataFlow, Prometric and licence paperwork.", bioUr: "ڈیٹا فلو، پرومیٹرک اور لائسنس کی کاغذی کارروائی سنبھالتے ہیں۔" },
  ],
  hospitality: [
    { ...asif, role: "Managing Director", roleUr: "منیجنگ ڈائریکٹر", bio: "18 years placing hotel, cruise and airline staff in the Gulf and abroad.", bioUr: "خلیج اور بیرون ملک ہوٹل، کروز اور ایئرلائن اسٹاف کی تعیناتی کا 18 سالہ تجربہ۔" },
    { ...sana, role: "HR & Placement Manager", roleUr: "ایچ آر اور پلیسمنٹ منیجر", bio: "Screens candidates for hotels, cruise lines and airlines.", bioUr: "ہوٹلوں، کروز لائنز اور ایئرلائنز کے لیے امیدواروں کی جانچ کرتی ہیں۔" },
    { ...bilal, role: "Visa & Documentation Officer", roleUr: "ویزا اور دستاویزات آفیسر", bio: "Handles protector, attestation and medical coordination.", bioUr: "پروٹیکٹر، دستاویزات کی تصدیق اور میڈیکل کی ذمہ داری سنبھالتے ہیں۔" },
  ],
  // blue-collar agency in Gujrat: the same roles, with local portraits instead of Western office stock
  blue: [
    { ...asif, role: "Managing Director", roleUr: "منیجنگ ڈائریکٹر", bio: "20 years in overseas manpower with 12,000+ placements across the Gulf.", bioUr: "بیرون ملک افرادی قوت کے شعبے میں 20 سال، خلیجی ممالک میں 12,000 سے زائد تعیناتیاں۔", img: DESI_MEN[0] },
    { ...sana, role: "HR & Placement Manager", roleUr: "ایچ آر اور پلیسمنٹ منیجر", bio: "Arranges trade tests and shortlists drivers, technicians and site workers.", bioUr: "ٹریڈ ٹیسٹ کرواتی ہیں اور ڈرائیوروں، ٹیکنیشنز اور سائٹ ورکرز کی شارٹ لسٹ بناتی ہیں۔", img: DESI_WOMEN[0] },
    { ...bilal, role: "Visa & Documentation Officer", roleUr: "ویزا اور دستاویزات آفیسر", bio: "Handles protector, attestation and GAMCA medical coordination.", bioUr: "پروٹیکٹر، دستاویزات کی تصدیق اور گامکا میڈیکل کی ذمہ داری سنبھالتے ہیں۔", img: DESI_MEN[1] },
  ],
};

/** Kids' cricket (sports-03): children batting, not adult cricketers. */
const KIDS_CRICKET = ["1624825602528-2ac658281cd7", "1630739297562-edb7ba5379af", "1631194758628-71ec7c35137e"];

const PROFILES: Record<string, Profile> = {
  // cake patisserie: cakes and cupcakes only (the bakery pool gave it a gallery of bread racks and an imarti stall)
  // ("sweet" too: the "Craving something sweet?" band matched the mithai topic)
  "bakery-01": { pool: [...T.cakes.slice(0, 8), "1606983340126-99ab4feaa64a", "1635117492718-695a17a5977a", "1486427944299-d1955d23e34d", "1555507036-ab1f4038808a"], own: true, topics: [[/cake|custom|wedding|birthday|designer|cupcake|celebrat|sweet|treat|dessert/, T.cakes]] },
  // bread-first bakery: breads lead the menu, only breads and savouries are featured (the sourdough, croissant and milk
  // bread its copy names first, the chalkboard opened with Chicken Patties), bread reviews, loaves in the gallery
  "bakery-02": { pool: ["1509440159596-0249088772ff", "1586765501019-cbe3973ef8fa", "1549931319-a545dcf3bc73", ...T.breads, "1555507036-ab1f4038808a"], menu: "bread", featuredMenu: ["Sourdough Loaf", "Butter Croissant", "Milk Bread", "Whole Wheat Bread", "Garlic Bread Loaf", "Chicken Patties"], featuredMenuOnly: true, reviews: BREAD_REVIEWS },
  // landscape sweets first (the hero is 16:9); no cake or bread photos from the category pool (and no chocolate-chip cookies);
  // barfi, katli and a mithai tray instead of the two samosa menu photos ("Made fresh every morning" showed two samosas)
  "bakery-04": { pool: ["1782033032439-a2c656ca2f59", "1760263217152-009971f0bccc", MITHAI.ladoo, MITHAI.jamun, MITHAI.barfi, MITHAI.box, MITHAI.tray, "1760263215713-a866691b58b2", "1649140041688-0f75446e707e", "1760263217153-ef719ca2da19", MITHAI.katli], own: true, hero: "mithai", menu: "mithai", topics: [[/custom|bulk|\beid\b|wedding|event/, ["1758910536889-43ce7b3199fd", MITHAI.box]]] },
  // custom-cake studio: designer and wedding cakes only (the 5-photo pool was topped up with bread racks), cake reviews
  "bakery-03": { menu: "cakes", pool: [...T.cakes.slice(3), "1606983340126-99ab4feaa64a", "1635117492718-695a17a5977a", "1602351447937-745cb720612f", "1606890737304-57a1ca8a5b62", "1486427944299-d1955d23e34d"], own: true, topics: [[/cake|custom|wedding|birthday|designer|cupcake|celebrat|sweet|treat|dessert/, T.cakes]], reviews: CAKE_REVIEWS },
  // morning cafe: savouries and pastries featured next to the cakes; cafe, croissant and pastry photos only (`own`: the
  // bakery pool topped its gallery up with a mithai counter and an imarti stall)
  "bakery-05": { pool: [...T.cafe, "1555507036-ab1f4038808a", "1498099916438-d96f52d0c7ff", "1486427944299-d1955d23e34d", "1606983340126-99ab4feaa64a", "1713152752939-07f9975301ea"], own: true, featuredMenu: ["Chicken Patties", "Pizza Bun", "Cheesecake Slice", "Chocolate Pastry"] },
  // women's brands: women's photos only (no menswear group shot on a Womenswear tile) and a women's catalogue
  "clothing-01": { pool: [...T.bridal, ...T.womenswear], own: true, people: "women", catalogue: WOMENS_CLOTHING_CATALOGUE },
  "clothing-03": { pool: [...T.womenswear, ...T.bridal], own: true, people: "women", catalogue: WOMENS_CLOTHING_CATALOGUE },
  // (then a hoodie no card shows first, and the hover photos of two hoodie cards, before the hero is repeated)
  "clothing-02": { pool: [...T.streetwear, "1542406775-ade58c52d2e4", "1685328403732-64be6bb9d112", "1578768079052-aa76e52ff62e"], own: true, topics: [[/\bwomen|\bwomens\b/, ["1508216310976-c518daae0cdc", "1780566759823-6ab515d86760"]], [/\bmen\b|\bmens\b|\bmenswear/, ["1632682582909-2b3a2581eef7", "1615397587950-3cbb55f95b77", "1611817757591-c3f345024273"]]], catalogue: STREETWEAR_CATALOGUE, reviews: STREETWEAR_REVIEWS },
  // production store (blades-01 production program): sword / knife / accessory tree, 38 products with specs and payment
  // rules, its own reviews and FAQ; test orders survive a reseed; section photos are pinned in the catalog entry and
  // the category tiles show the categories' photos
  "blades-01": { pool: FORGE_POOL, own: true, catalogue: FORGE_CATALOGUE, reviews: FORGE_REVIEWS, productReviews: FORGE_PRODUCT_REVIEWS, faq: forgeFaq, keepOrders: true, categoryTiles: true },
  "blades-02": { pool: T.swords },
  // outdoor knives (`own`: the blades pool gave its gallery swords and chef knives), then camping scenes
  "blades-03": { pool: [...T.hunting, ...T.forge, "1464547323744-4edd0cd0c746", "1537905569824-f89f14cceb68", "1596055746427-d5f61aa5df99"], own: true, catalogue: OUTDOOR_KNIFE_CATALOGUE, reviews: OUTDOOR_KNIFE_REVIEWS },
  "blades-04": { pool: T.chefKnives, catalogue: KITCHEN_KNIFE_CATALOGUE, reviews: KITCHEN_KNIFE_REVIEWS },
  // (a "Consoles & controllers" tile gets a console photo that is not the Xbox pad / PS5 card photo)
  "electronics-02": { pool: [...T.gaming, ...T.consoles, "1606144042614-b2417e99c4e3", "1587202372775-e229f172b9d7", "1598550476439-6847785fcea6", "1616588589676-62b3bd4ff6d2"], own: true, topics: [[/console|controller|playstation|xbox/, T.consoles]], catalogue: GAMING_CATALOGUE, reviews: GAMING_REVIEWS },
  // installation-first appliance & solar store: its own FAQ (installation, warranty claims, the solar survey)
  "electronics-03": { pool: [...T.appliances, "1626806787461-102c1bfaaea1", "1571175443880-49e1d25b2bc5", ...T.solar], own: true, catalogue: APPLIANCE_CATALOGUE, reviews: APPLIANCE_REVIEWS, faq: applianceFaq },
  // a cheerful brand: the bright ribbon box, then bright hampers (its Eid banner was a gift box on charred logs)
  "gifts-01": { delivery: "city", pool: ["1513201099705-a9746e1e201f", ...T.hampers] },
  // the category chips are icon chips on purpose (the catalog sets their images to ""): no product photos in them
  "medical-01": { delivery: "city", keepEmpty: ["collections"] },
  // a bright pharmacist photo for the hero (the dark pharmacy street front read dull under the navy overlay)
  "medical-03": { pool: ["1580281657527-47f249e8f4df", "1576091358783-a212ec293ff3", "1615486511484-92e172cc4fe0", "1624362772755-4d5843e67047", "1628771065518-0d82f1938462"], delivery: "express" },
  // handmade leather and khussa house: workshop photos first, so the "made by hand" row and the lookbook are not the
  // product cards again
  "shoes-02": { pool: [...T.shoeWorkshop, ...T.khussa, "1614253429340-98120bd6d753", "1449505278894-297fdb3edbc1", "1533867617858-e7b97e060509", "1520639888713-7851133b1ed0", "1603487742131-4160ec999306"], own: true, catalogue: HANDMADE_SHOE_CATALOGUE },
  // sports shoes with more photos than the six-photo category pool; the featured row is the sports and everyday pairs,
  // not oxfords, monk straps and heels
  "shoes-03": { pool: ["1571008887538-b36bb32f4571", "1597892657493-6847b9640bac", "1709258228137-19a8c193be39", "1562183241-b937e95585b6", "1585944672394-4c58a015c1fb", "1469395446868-fb6a048d5ca3", "1606107557195-0e29a4b5b4aa", "1676041669566-fead69bd7007", "1590646299178-1b26ab821e34"], featuredProducts: ["Running Shoes – Air Mesh", "Training Sneakers – Olive", "Football Boots", "Gym Trainers", "Women's Sneakers – White", "Leather Strap Sandals"] },
  // women's heels and bridal brand: one khussa per style (two red khussa and two kolhapuri read as repeats); the bridal
  // banner ("mehndi, barat and walima", gold and ivory heels) gets a gold or ivory pair
  "shoes-04": { pool: [...T.heels, T.khussa[0], T.khussa[1], T.khussa[2], T.khussa[3]], own: true, topics: [[/mehndi|barat|walima|bridal|wedding|shaadi/, T.bridalHeels]], people: "women", catalogue: WOMENS_SHOE_CATALOGUE, reviews: WOMENS_SHOE_REVIEWS },
  // cricket-first store
  "sports-01": { pool: [...T.cricket, ...T.football], hero: "cricket" },
  // home-gym store: home gyms and gym photos only (`own`: the sports pool gave it a cricket-and-football gallery)
  "sports-02": { pool: [...T.homeGym, ...T.gym, "1576678927484-cc907957088c", "1598289431512-b97b0917affc", "1599058917212-d750089bc07e"], own: true, catalogue: FITNESS_CATALOGUE, reviews: FITNESS_REVIEWS },
  // kids' store: children only, also on the Cricket / Football tiles
  "sports-03": { pool: KIDS_SPORTS_CATALOGUE.pool, own: true, topics: [[/cricket|willow|\bbat\b/, KIDS_CRICKET], [/./, T.kids]], catalogue: KIDS_SPORTS_CATALOGUE, reviews: KIDS_SPORTS_REVIEWS },
  "sports-04": { pool: [...T.outdoor, ...T.north.slice(0, 3)], catalogue: OUTDOOR_CATALOGUE, reviews: OUTDOOR_REVIEWS },
  // players on court and team kits, not a red running shoe
  "sports-05": { pool: [...T.badminton, ...T.teamKits, ...T.tennis, ...T.rackets], own: true, catalogue: RACKET_CATALOGUE, reviews: RACKET_REVIEWS },
  // yoga photos only (`own`: the gym pool gave the CTA a dumbbell rack); T.yoga[3] and [5] are teacher portraits, so
  // they come last, after a man in a standing split
  "gym-03": { pool: [T.yoga[0], T.yoga[1], T.yoga[2], T.yoga[4], T.yoga[6], "1761539157110-e21a70539dc4", T.yoga[3], T.yoga[5]], own: true, gym: "yoga", reviews: YOGA_REVIEWS, people: "women" },
  "gym-04": { pool: ["1517836357463-d25dfeac3438", "1549060279-7e168fcee0c2", "1534438327276-14e5300c3a48"], gym: "crossfit" },
  // women-only gym: no photo with men, also on the CTA band
  "gym-05": { pool: T.ladiesGym, own: true, gym: "women", reviews: WOMEN_GYM_REVIEWS, people: "women" },
  "law-03": { law: "family", reviews: FAMILY_LAW_REVIEWS },
  // corporate practice: conference rooms for the hero, About and CTA ("abstract office photo"; it got a bookshelf)
  "law-04": { law: "corporate", reviews: CORPORATE_LAW_REVIEWS, pool: T.boardroom },
  "law-06": { law: "solo", people: "men" },
  "printing-03": { printing: "24h", reviews: PRINT_24H_REVIEWS },
  "printing-04": { pool: [...T.signs, ...T.banner], own: true, printing: "signage", reviews: SIGNAGE_REVIEWS },
  // house exteriors that no listing uses for the hero and About (they were an apartment interior and the first listing)
  "realestate-01": { pool: T.houses },
  // Karachi apartments and rentals: the city and apartment blocks for the hero and About (it got a listing's pool villa)
  "realestate-02": { realestate: "rentals", pool: [...T.karachi, ...T.apartments.slice(3), "1545324418-cc1a3fa10c00"] },
  // Islamabad plots: Islamabad listings only, an aerial Islamabad hero, then plots
  "realestate-03": { pool: [...T.islamabad, ...T.plots, "1582268611958-ebfd161ef9cf", "1523217582562-09d0def993a6"], own: true, realestate: "plots", localOnly: true },
  "recruiting-03": { services: "office", jobs: OFFICE_JOBS, reviews: OFFICE_RECRUIT_REVIEWS, team: RECRUIT_TEAMS.office },
  // blue-collar agency: site workers and local portraits, no office stock
  "recruiting-04": { pool: [...new Set([...T.site, ...T.labour])], own: true, topics: [[/interview|family|people|trust|story|stories|candidate|employer|hiring|about/, [...new Set([...T.site, ...T.labour])]]], jobs: BLUE_COLLAR_JOBS, team: RECRUIT_TEAMS.blue, people: [...DESI_MEN.slice(0, 4), ...DESI_WOMEN.slice(0, 2)] },
  "recruiting-05": { pool: T.health, jobs: MEDICAL_JOBS, reviews: MEDICAL_RECRUIT_REVIEWS, team: RECRUIT_TEAMS.medical, faq: () => MEDICAL_RECRUIT_FAQ },
  "recruiting-06": { pool: [T.interview[3], T.interview[4], "1552664730-d307ca884978"], services: "executive", jobs: EXEC_JOBS, reviews: EXEC_REVIEWS, team: RECRUIT_TEAMS.executive },
  // the hero photo and its slides are the sector tiles in order: hotels, cruise, restaurants, airlines
  "recruiting-08": { pool: [T.hospitality[0], T.hospitality[1], T.hospitality[3], T.airline[0], T.hospitality[2], T.hospitality[4], T.hospitality[5], T.airline[2]], jobs: HOSPITALITY_JOBS, reviews: HOSPITALITY_REVIEWS, team: RECRUIT_TEAMS.hospitality },
  "recruiting-09": { pool: T.it, jobs: IT_JOBS, reviews: IT_REVIEWS, services: "it", team: RECRUIT_TEAMS.it },
  "recruiting-10": { pool: T.interview },
  "travel-01": { hero: "hunza" },
  // Umrah agency: Haram photos first, then the northern tours it also runs (its gallery was mostly Maldives villas)
  "travel-02": { hero: "umrah", pool: [...T.umrah, ...T.north], own: true },
  "travel-03": { hero: "hunza", pool: T.north },
  "travel-04": { hero: "flight" },
  // luxury honeymoons: Maldives first, not a gallery of Burj Khalifa and KL towers; the honeymoon packages are featured
  "travel-05": { hero: "maldives", pool: [...T.beach, T.turkey[1], T.turkey[2], T.dubai[2], T.turkey[5], T.dubai[3]], own: true, packages: ["Maldives Honeymoon – 5 Days", "Malaysia – Kuala Lumpur & Langkawi 6 Days", "Istanbul & Cappadocia – 7 Days", "Baku, Azerbaijan – 5 Days"] },
  // family trips from Rawalpindi: families in the mountains and the northern areas (no Maldives, Singapore or Istanbul)
  "travel-06": { hero: "hunza", pool: [...T.family, ...T.north], own: true },
  // Dubai, Istanbul and Baku specialist (plus Umrah): no Maldives villas or Hunza in its gallery
  "travel-07": { hero: "dubai", pool: [...T.dubai, ...T.turkey, ...T.baku, T.umrah[4], T.umrah[5]], own: true },
  "travel-08": { hero: "visa passport", pool: [...T.visa, ...T.flight] },
  // Pakistan's north, Dubai, Istanbul and Umrah only (no Kuala Lumpur, Baku or Maldives), one destination each, and
  // not the package covers first (the Istanbul hero topic had filled 3 of the 5 hero tiles)
  // (then six more that no package shows, before the package covers: its gallery was 4 covers of 7)
  "travel-09": { hero: "istanbul", pool: [T.turkey[0], T.north[2], T.dubai[2], T.umrah[4], T.dubai[4], T.turkey[4], T.north[7], T.umrah[5], T.turkey[3], T.dubai[6], T.north[8], T.dubai[7], T.turkey[6], T.north[9], T.dubai[8], T.turkey[7], T.umrah[7], T.north[0], T.dubai[0], T.umrah[0]], own: true },
  // corporate travel desk: airports and business travellers, a corporate FAQ and office hours (demoHoursFor)
  "travel-10": { hero: "flight corporate", pool: [...T.airport, ...T.flight, ...T.visa.slice(0, 2), T.dubai[2], T.dubai[6], T.hospitality[0]], own: true, reviews: BUSINESS_TRAVEL_REVIEWS, faq: () => CORPORATE_TRAVEL_FAQ },
};
const profileFor = (templateId?: string): Profile => (templateId ? (PROFILES[templateId] ?? {}) : {});

/** Section and gallery photos of a template: its own pool first, then the category's (only its own with `own`). */
function photoPool(profile: Profile, key: CategoryKey): string[] {
  return profile.own && profile.pool?.length ? [...new Set(profile.pool)] : [...new Set([...(profile.pool ?? []), ...poolFor(key)])];
}

/** Topics of a template: its own first, then the category's. */
function topicsFor(profile: Profile, key: CategoryKey): [RegExp, string[]][] {
  return [...(profile.topics ?? []), ...(TOPICS[key] ?? [])];
}

/**
 * Topic photos that are no gallery material for the category: the soft-drink bottles in a pizza gallery, passports in
 * a travel gallery, shop signs at a digital printer. A template whose own pool has them (travel-08, printing-04)
 * keeps them.
 */
const GALLERY_SKIP: Partial<Record<CategoryKey, string[]>> = { pizza: ["1568657624422-1b8713e79461"], travel: T.visa, printing: T.signs };

/** Round-robin over lists ([a1, b1, c1, a2, b2, …]): one photo of every topic before a second one of any. */
function interleave(lists: string[][]): string[] {
  const out: string[] = [];
  const longest = Math.max(0, ...lists.map((l) => l.length));
  for (let k = 0; k < longest; k++) for (const l of lists) if (k < l.length) out.push(l[k]);
  return out;
}

/**
 * Gallery photos of a template: its pool, then its topics' photos taken in turn, so a travel gallery is not five
 * Maldives villas in a row (only its own topics with `own`: no menswear in a women's brand gallery).
 */
function galleryPhotos(profile: Profile, key: CategoryKey): string[] {
  const skip = new Set(GALLERY_SKIP[key] ?? []);
  const topics = (profile.own ? (profile.topics ?? []) : topicsFor(profile, key)).map(([, ids]) => ids.filter((id) => !skip.has(id)));
  return [...new Set([...photoPool(profile, key), ...interleave(topics)])];
}

/* ------------------------------------------------------------------ */
/* shared content for every category                                    */
/* ------------------------------------------------------------------ */

const CITY_ROTATION = ["Lahore", "Karachi", "Islamabad", "Faisalabad", "Rawalpindi", "Multan", "Peshawar", "Sialkot"];

async function seedShared(db: Db, tenantId: string, key: CategoryKey, city: string, profile: Profile, albums: string[]) {
  const pool = photoPool(profile, key);
  if ((await db.testimonial.count({ where: { tenantId } })) === 0) {
    // local businesses: every reviewer from the demo city; online stores: the demo city first, then other cities
    const cities = LOCAL_CATEGORIES.has(key) ? [city] : [city, city, ...CITY_ROTATION.filter((c) => c !== city)];
    const used: Record<Gender, number> = { m: 0, f: 0 };
    await db.testimonial.createMany({
      data: (profile.reviews ?? REVIEWS[key]).map(([en, ur, g], i) => {
        const k = used[g]++;
        const reviewerCity = cities[i % cities.length];
        return { tenantId, name: J(REVIEWERS[g].names[k % 5]), role: J(ls(reviewerCity, cityInfo(reviewerCity).ur)), text: J(ls(en, ur)), rating: i === 3 ? 4 : 5, imageUrl: avatar(REVIEWERS[g].photos[k % 5]), sortOrder: i };
      }),
    });
  }
  if ((await db.faqItem.count({ where: { tenantId } })) === 0) {
    await db.faqItem.createMany({ data: faqsFor(key, city, profile).map(([q, qu, a, au], i) => ({ tenantId, question: J(ls(q, qu)), answer: J(ls(a, au)), sortOrder: i })) });
  }
  if ((await db.galleryItem.count({ where: { tenantId } })) === 0) {
    // eight photos in every album the template's sections read (e.g. "general" and "portfolio"); the albums take
    // different photos (pool first, then the category's topic photos) so the gallery's "All" tab has no duplicates.
    // w=600: the grid shows them as thumbnails. fillDemoSectionImages later swaps or drops the ones that repeat.
    // No caption: "Gallery 1 … Gallery 8" was read out as the tile labels (the grid falls back to "Open image N").
    const photos = galleryPhotos(profile, key);
    // up to 8 per album, fewer when the photos would otherwise repeat (min 4 per album)
    const per = Math.min(8, Math.max(4, Math.floor(photos.length / albums.length)));
    await db.galleryItem.createMany({
      data: albums.flatMap((album, a) => Array.from({ length: per }, (_, i) => ({ tenantId, imageUrl: u(photos[(a * per + i) % photos.length], 600), album, sortOrder: i }))),
    });
  }
  if ((await db.tenantPost.count({ where: { tenantId } })) === 0) {
    const posts: [string, string, string, string][] = [
      ["We are now online — order from anywhere in Pakistan", "ہم اب آن لائن ہیں — پاکستان میں کہیں سے بھی آرڈر کریں", "Our new website lets you browse everything we offer, place orders or enquiries in a minute and reach us on WhatsApp instantly. Cash on delivery and nationwide service available.", "ہماری نئی ویب سائٹ پر آپ ہماری تمام خدمات دیکھ سکتے ہیں، ایک منٹ میں آرڈر یا انکوائری کر سکتے ہیں اور فوراً واٹس ایپ پر رابطہ کر سکتے ہیں۔ کیش آن ڈیلیوری اور ملک بھر میں سروس دستیاب ہے۔"],
      ["Ramadan & Eid offers announced", "رمضان اور عید آفرز کا اعلان", "Enjoy special discounts and bundles this season. Use code WELCOME10 for 10% off your first order of Rs 1,500 or more. Offers valid while stocks last.", "اس سیزن خصوصی رعایتوں اور بنڈلز سے فائدہ اٹھائیں۔ 1,500 روپے یا زیادہ کے پہلے آرڈر پر کوڈ WELCOME10 سے 10% رعایت حاصل کریں۔ آفرز اسٹاک رہنے تک۔"],
    ];
    for (const [i, [t, tu, body, bodyUr]] of posts.entries()) {
      await db.tenantPost.create({
        data: {
          tenantId,
          slug: slugify(t),
          title: J(ls(t, tu)),
          excerpt: J(ls(body.slice(0, 120), bodyUr.slice(0, 120))),
          content: J(ls(body, bodyUr)),
          coverUrl: u(pool[(i + 2) % pool.length], 1200),
          published: true,
          publishedAt: new Date(Date.now() - (i + 1) * 7 * 86_400_000),
        },
      });
    }
  }
}

/* ------------------------------------------------------------------ */
/* entry point                                                          */
/* ------------------------------------------------------------------ */

export type LocalizedSeed = LocalizedString;

export type SeedOptions = {
  /** template id, for per-template demo content (e.g. "gym-05") */
  templateId?: string;
  /** the demo's city (delivery zones, FAQ, local listings) */
  city?: string;
  /** gallery albums the template's sections read; "general" is always seeded */
  albums?: string[];
};

/** Gallery albums a template's sections ask for (section defaults with an `album` field). */
export function galleryAlbumsFor(sections: { key: string; defaults?: unknown }[]): string[] {
  const albums = new Set(["general"]);
  for (const s of sections) {
    const album = (s.defaults as { album?: unknown } | undefined)?.album;
    // "transformations" (gym before/after) must stay empty until the gym uploads real photos
    if (typeof album === "string" && album && album !== "all" && album !== "transformations") albums.add(album);
  }
  return [...albums];
}

/** Seed category-specific + shared sample data for a tenant. Idempotent per table. */
export async function seedCategoryData(db: Db, tenantId: string, categoryKey: CategoryKey, opts: SeedOptions = {}): Promise<void> {
  const city = opts.city || "Lahore";
  const profile = profileFor(opts.templateId);
  const albums = opts.albums?.length ? opts.albums : ["general"];
  switch (categoryKey) {
    case "kitchen":
    case "clothing":
    case "shoes":
    case "gifts":
    case "blades":
    case "sports":
    case "electronics":
    case "medical":
      await seedEcommerce(db, tenantId, categoryKey, city, profile);
      break;
    case "pizza":
    case "bakery":
      await seedRestaurant(db, tenantId, categoryKey, city, profile);
      break;
    case "recruiting":
      await seedRecruiting(db, tenantId, city, profile);
      break;
    case "travel":
      await seedTravel(db, tenantId, profile);
      break;
    case "realestate":
      await seedRealEstate(db, tenantId, city, profile);
      break;
    case "gym":
      await seedGym(db, tenantId, profile);
      break;
    case "law":
      await seedLaw(db, tenantId, profile);
      break;
    case "printing":
      await seedPrinting(db, tenantId, profile);
      break;
  }
  await seedShared(db, tenantId, categoryKey, city, profile, albums);
}

/**
 * keepOrders: products that an order line points at are archived (inactive, not featured) so the order keeps its
 * product link; when the new catalogue reuses such a product's slug, the old one is renamed "<slug>-archived" first.
 * Every other product is deleted. Order lines keep their own name / price / image snapshots either way.
 */
async function archiveOrderedProducts(db: Db, tenantId: string, profile: Profile): Promise<void> {
  const lines = await db.orderItem.findMany({ where: { tenantId, productId: { not: null } }, select: { productId: true } });
  const ids = [...new Set(lines.map((l) => l.productId).filter((id): id is string => Boolean(id)))];
  const nextSlugs = new Set((profile.catalogue?.products ?? []).map((p) => slugify(p.name)));
  for (const p of await db.product.findMany({ where: { tenantId, id: { in: ids } }, select: { id: true, slug: true } })) {
    // free the slug for the new catalogue; the id suffix keeps it unique when a later reseed archives another
    // product of the same name (a fixed "-archived" suffix would collide on (tenantId, slug) and fail the seed)
    const slug = nextSlugs.has(p.slug) ? `${p.slug}-archived-${p.id.slice(-8)}` : p.slug;
    await db.product.update({ where: { id: p.id }, data: { isActive: false, isFeatured: false, slug } });
  }
  await db.product.deleteMany({ where: { tenantId, id: { notIn: ids } } });
}

/**
 * Demo tenants only: delete everything `seedCategoryData` (and the inbox seed's orders / bookings /
 * applications, which point at that content) created, so the next seed writes the current version.
 * Leads, reservations, customers, pages, prescriptions and settings are kept. A profile with `keepOrders` keeps its
 * orders (and their payments) too: see archiveOrderedProducts.
 */
export async function resetDemoContent(db: Db, tenantId: string, opts: { templateId?: string } = {}): Promise<void> {
  const where = { tenantId };
  // (prisma/seed.ts passes no template: the tenant row has it)
  const templateId = opts.templateId ?? (await db.tenant.findUnique({ where: { id: tenantId }, select: { templateId: true } }))?.templateId ?? undefined;
  const profile = profileFor(templateId);
  // the seeded (customer-less) product reviews; customers' own reviews go with their product when it is deleted
  await db.productReview.deleteMany({ where: { tenantId, customerId: null } });
  if (profile.keepOrders) await archiveOrderedProducts(db, tenantId, profile);
  else await db.order.deleteMany({ where });
  await db.foodOrder.deleteMany({ where });
  await db.application.deleteMany({ where });
  await db.booking.deleteMany({ where });
  if (!profile.keepOrders) await db.product.deleteMany({ where });
  await db.productCategory.deleteMany({ where });
  await db.shippingZone.deleteMany({ where });
  await db.coupon.deleteMany({ where });
  await db.menuItem.deleteMany({ where });
  await db.menuCategory.deleteMany({ where });
  await db.modifierGroup.deleteMany({ where });
  await db.deliveryZone.deleteMany({ where });
  await db.job.deleteMany({ where });
  await db.travelPackage.deleteMany({ where });
  await db.property.deleteMany({ where });
  await db.classSchedule.deleteMany({ where });
  await db.membershipPlan.deleteMany({ where });
  await db.teamMember.deleteMany({ where });
  await db.service.deleteMany({ where });
  await db.testimonial.deleteMany({ where });
  await db.faqItem.deleteMany({ where });
  await db.galleryItem.deleteMany({ where });
  await db.tenantPost.deleteMany({ where });
}

/* ------------------------------------------------------------------ */
/* section images                                                       */
/* ------------------------------------------------------------------ */

type SectionField = { type: string; key: string; fields?: SectionField[]; max?: number };

/** Field keys that show a person (team member, testimonial avatar …) rather than the business. */
const PERSON_KEY = /(avatar|photo|portrait|person|author|founder|owner|chef|trainer|agent|lawyer|doctor|member)/i;
/** Unsplash photos in section data. Seed photos are re-chosen on a refresh; catalog-pinned ones (in the defaults) are not. */
const isSeedPhoto = (v: unknown) => typeof v === "string" && v.startsWith("https://images.unsplash.com/photo-");
const PHOTO_ID = /images\.unsplash\.com\/photo-([0-9a-f]+-[0-9a-f]+)/g;
/** Unsplash photo ids anywhere in a JSON value (a URL, a section's data, a list of URLs). */
const photoIds = (v: unknown): string[] => [...JSON.stringify(v ?? null).matchAll(PHOTO_ID)].map((m) => m[1]);

/**
 * Full-width band sections whose image is a background (CTA, banner, Umrah band …). Their photo is never a second copy
 * of a photo already shown in another section: when no unused photo is left the field stays empty (the band then
 * renders on its colour, which reads better than the craft or hero photo again).
 */
const BAND_SECTIONS = new Set(["cta", "banner", "umrah", "employersCta", "customCake", "prescriptionCta"]);

/**
 * Templates whose hero renders `hero.slides` (a slider, a photo mosaic or tiles next to the main image). Every other
 * hero ignores the field, so the seed leaves it empty: three hidden slides took the best pool photos before any other
 * section (travel-02's Umrah band got a Hunza range, printing-04's About and CTA got card photos) and kept them out of
 * the gallery. tests/unit/demo-seed-content.test.ts checks this list against the template sources (`.slides`).
 */
export const HERO_SLIDE_TEMPLATES: ReadonlySet<string> = new Set([
  "bakery-03",
  "clothing-01",
  "clothing-03",
  "clothing-04",
  "electronics-01",
  "gifts-03",
  "gym-02",
  "kitchen-02",
  "pizza-06",
  "pizza-09",
  "printing-01",
  "recruiting-08",
  "shoes-04",
  "travel-06",
  "travel-09",
]);

/** Short identifying texts of a section / repeater item (not body copy, which mentions everything). */
const CONTEXT_KEYS = new Set(["name", "title", "label", "href", "cta", "caption", "alt", "tag"]);

/** English name / title / link of a section or repeater item, used to match image topics. */
function contextOf(data: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(data)) {
    if (!CONTEXT_KEYS.has(k)) continue;
    if (typeof v === "string" && !v.startsWith("http")) parts.push(v);
    else if (v && typeof v === "object" && !Array.isArray(v)) {
      const o = v as { en?: unknown; href?: unknown; label?: { en?: unknown } };
      for (const x of [o.en, o.href, o.label?.en]) if (typeof x === "string") parts.push(x);
    }
  }
  return parts.join(" ").toLowerCase();
}

/**
 * Demo sites only: fill every EMPTY image field of the tenant's sections (hero, about, CTA, slides,
 * nested list items …) with photos, so the live demos and the gallery screenshots show a finished website
 * instead of placeholders. Photos are chosen by topic first (an Umrah band gets the Kaaba, a "Dubai" tile
 * the Dubai skyline, a yoga studio's hero a yoga class), then from the template's / category's pool, and
 * a photo is not repeated within the site while unused ones remain: section photos avoid each other and,
 * while other photos remain, the photos of the products, menu items, packages, services and listings.
 * A top-level photo (hero, banner, About, CTA) takes a fresh pool photo before a topic photo that is already a card's
 * main photo (the kitchen banner repeated the Karahi Set card); a tile keeps its topic first (a "Flowers" tile may show
 * a bouquet that is also sold). A card's second (hover) photo is used before its main one. A template profile that is
 * not `own` uses its own photos before the category's. Heroes that do not render `hero.slides` (HERO_SLIDE_TEMPLATES)
 * get no slides, and a profile's `keepEmpty` sections keep the empty images their catalog entry sets.
 * Values somebody already set are never touched, so re-running the seed is safe; with `refresh` the photos a
 * previous seed wrote are chosen again, except the photos a template's catalog entry pins in its section defaults.
 * Afterwards the seeded gallery photos that repeat a section photo (or each other) are swapped for unused ones, or
 * dropped when none is left (an album keeps at least 4), so a small pool gives a shorter gallery, not repeats.
 * `offset` varies the photos between templates of a category.
 */
export async function fillDemoSectionImages(
  db: Db,
  tenantId: string,
  categoryKey: CategoryKey,
  sections: { key: string; fields: SectionField[]; defaults?: unknown }[],
  offset = 0,
  opts: { templateId?: string; refresh?: boolean } = {},
): Promise<number> {
  const profile = profileFor(opts.templateId);
  const pool = photoPool(profile, categoryKey);
  // A non-`own` profile's pool is followed by the category's photos; its own photos (even a card's hover photo) come
  // first: sports-02, a home-gym store, got a cricket ball as its hero and a football as its "Complete home gym
  // packages" banner from the sports pool while gym photos were left. (`own` profiles have no category photos.)
  const ownPool = !profile.own && profile.pool?.length ? [...new Set(profile.pool)] : [];
  // heroes that do not render `hero.slides` get none (see HERO_SLIDE_TEMPLATES); without a template id, as before.
  // blades-01 is finished and live: its sections and gallery stay exactly as v12 seeded them (three hidden slides
  // included: without them the gallery would take those photos too)
  const showsSlides = !opts.templateId || HERO_SLIDE_TEMPLATES.has(opts.templateId) || opts.templateId === "blades-01";
  const people = Array.isArray(profile.people) ? profile.people : profile.people === "women" ? WOMEN : profile.people === "men" ? MEN : PEOPLE;
  const topics = topicsFor(profile, categoryKey);
  // Every photo the template may show (pool, then each topic's and the gallery's photos; only its own with `own`): the
  // reserve once the pool and the field's topic are used up, before a card's main photo or a second copy is taken
  // (blades-01's 9-photo pool gave the craft essay two product photos and the CTA band the craft photo again).
  const wide = [...new Set([...pool, ...(profile.own ? (profile.topics ?? []) : topics).flatMap(([, ids]) => ids), ...galleryPhotos(profile, categoryKey)])];
  // photos the template's catalog entry sets in its section defaults: kept on a refresh, and not repeated elsewhere
  const pinned = new Set(sections.flatMap((s) => photoIds(s.defaults)));
  const seeded = (v: unknown) => isSeedPhoto(v) && !photoIds(v).some((id) => pinned.has(id));
  const used = new Set<string>(pinned);
  // photos the visitor already sees on the catalogue / menu / package / service / listing cards
  const [products, categories, menuItems, packages, services, properties] = await Promise.all([
    db.product.findMany({ where: { tenantId }, select: { images: true } }),
    db.productCategory.findMany({ where: { tenantId }, select: { imageUrl: true } }),
    db.menuItem.findMany({ where: { tenantId }, select: { imageUrl: true } }),
    db.travelPackage.findMany({ where: { tenantId }, select: { images: true } }),
    db.service.findMany({ where: { tenantId }, select: { imageUrl: true } }),
    db.property.findMany({ where: { tenantId }, select: { images: true } }),
  ]);
  // `avoid`: every card photo; `avoidMain`: the ones a card shows without hovering (the first photo of a product /
  // package / listing, and the category, menu and service photos)
  const avoid = new Set(photoIds([products, categories, menuItems, packages, services, properties]));
  const avoidMain = new Set(photoIds([[...products, ...packages, ...properties].map((r) => r.images[0] ?? ""), categories, menuItems, services]));
  let n = profile.pool ? 0 : offset * 2;
  let p = offset;
  let filled = 0;
  // only the first hero photo follows the hero topic; the hero's slides / mosaic tiles take pool photos
  // (travel-09's "istanbul" hero filled 3 of its 5 tiles with Istanbul)
  let heroTopicUsed = false;

  /** `level` 2: not on any card; 1: at most a card's second (hover) photo; 0: any photo. */
  const free = (id: string, level: 0 | 1 | 2) => (level === 2 ? !avoid.has(id) : level === 1 ? !avoidMain.has(id) : true);
  /** First photo of `list` (from `start`) not shown in a section yet and free at `level`. */
  const firstFree = (list: string[], from: number, level: 0 | 1 | 2) => {
    for (let k = 0; k < list.length; k++) {
      const id = list[(from + k) % list.length];
      if (!used.has(id) && free(id, level)) return id;
    }
    return undefined;
  };
  // hero and full-bleed bands need wide photos; the rest sits in half-width blocks or small tiles
  const width = (sectionKey: string, top: boolean, person: boolean) =>
    person ? (top ? 900 : 500) : !top ? 800 : sectionKey === "hero" || sectionKey === "cta" ? 1600 : 1200;
  const pick = (sectionKey: string, fieldKey: string, context: string, top: boolean): string => {
    if (PERSON_KEY.test(fieldKey)) return u(people[p++ % people.length], width(sectionKey, top, true));
    // The hero follows the template's own topic (profile) or pool: its copy is pack-wide and names every
    // service ("Umrah, tours and tickets"), so matching it would give every template of a category the same hero.
    const hero = sectionKey === "hero";
    const ctx = hero ? (heroTopicUsed ? "" : (profile.hero ?? "")) : `${sectionKey} ${fieldKey} ${context}`;
    const topic = ctx ? topics.find(([re]) => re.test(ctx))?.[1] : undefined;
    if (hero && topic) heroTopicUsed = true;
    // a fresh topic photo, else a fresh pool photo (not a topic photo shown twice: two "Wedding" / "Anniversary"
    // tiles), else, everything shown once, repeat. A top-level photo prefers a pool photo no card shows to a topic
    // photo that is a card's main photo; a tile prefers its topic (the category's own product is the right picture).
    const start = n++;
    const fromTopic = (level: 0 | 1 | 2) => (topic ? firstFree(topic, 0, level) : undefined);
    const fromPool = (level: 0 | 1 | 2) => firstFree(pool, start, level);
    const fromOwn = (level: 0 | 1 | 2) => (ownPool.length ? firstFree(ownPool, start, level) : undefined);
    const fromWide = (level: 0 | 1 | 2) => firstFree(wide, 0, level);
    // the wider reserve comes before any card's main photo; a tile still prefers its own topic (also a card photo):
    // a pool photo no card shows is often off-subject (blades-03's "Hunting & outdoor" tile got a blacksmith, its
    // "Damascus" tile a kitchen knife), so the topics carry photos no card shows first (medical Vitamins / Devices)
    const fresh = top
      ? (fromTopic(2) ?? fromOwn(2) ?? fromOwn(1) ?? fromPool(2) ?? fromTopic(1) ?? fromPool(1) ?? fromWide(2) ?? fromWide(1) ?? fromTopic(0) ?? fromPool(0) ?? fromWide(0))
      : (fromTopic(2) ?? fromTopic(1) ?? fromTopic(0) ?? fromOwn(2) ?? fromOwn(1) ?? fromPool(2) ?? fromPool(1) ?? fromWide(2) ?? fromWide(1) ?? fromPool(0) ?? fromWide(0));
    // everything shown once: a band background stays empty rather than repeat a section photo; other fields repeat
    if (!fresh && top && BAND_SECTIONS.has(sectionKey)) return "";
    const id = fresh ?? (topic ? topic[start % topic.length] : pool[start % pool.length]);
    used.add(id);
    return u(id, width(sectionKey, top, false));
  };
  const empty = (v: unknown) => typeof v !== "string" || !v.trim() || (opts.refresh === true && seeded(v));
  const walk = (sectionKey: string, fields: SectionField[], data: Record<string, unknown>, top: boolean) => {
    const context = contextOf(data);
    for (const f of fields) {
      const v = data[f.key];
      // categoryTiles: a tile that opens a category page shows the category's photo (template fallback)
      if (profile.categoryTiles && !top && sectionKey === "collections" && f.type === "image" && /^\/shop\/c\/[\w-]+$/.test(String(data.href ?? ""))) continue;
      // keepEmpty: the catalog's empty images in this section stay empty (a refresh drops photos an older seed wrote)
      if (f.type === "image" && profile.keepEmpty?.includes(sectionKey)) {
        if (opts.refresh === true && seeded(v)) {
          data[f.key] = "";
          filled++;
        }
        continue;
      }
      // a hero that does not render its slides gets none (a refresh drops the ones an older seed wrote)
      if (f.type === "images" && top && sectionKey === "hero" && f.key === "slides" && !showsSlides) {
        if (opts.refresh === true && Array.isArray(v) && v.length > 0 && v.every(seeded)) {
          data[f.key] = [];
          filled++;
        }
        continue;
      }
      if (f.type === "image" && empty(v)) {
        const url = pick(sectionKey, f.key, context, top);
        data[f.key] = url;
        // (a band left empty on a refresh drops the repeated photo a previous seed wrote: that is a change too)
        if (url || (typeof v === "string" && v)) filled++;
      } else if (f.type === "images" && (!Array.isArray(v) || v.length === 0 || (opts.refresh === true && v.every(seeded)))) {
        data[f.key] = Array.from({ length: Math.min(f.max ?? 3, 3) }, () => pick(sectionKey, f.key, context, top));
        filled++;
      } else if (f.fields && Array.isArray(v) && !/logo/i.test(f.key)) {
        // (brand logo slots stay empty: the brands strip then shows the brand names instead of random photos)
        for (const item of v) if (item && typeof item === "object") walk(sectionKey, f.fields, item as Record<string, unknown>, false);
      }
    }
  };

  // page order (the database returned rows in update order, so which section got the last fresh photo changed from one
  // seed to the next), then the hero first, so it gets the best topic photo and later sections avoid repeating it
  const rows = await db.siteSection.findMany({ where: { tenantId }, select: { id: true, key: true, data: true }, orderBy: { sortOrder: "asc" } });
  rows.sort((a, b) => Number(b.key === "hero") - Number(a.key === "hero"));
  // photos already in the sections stay, and are not repeated (on a refresh only the pinned ones stay)
  if (!opts.refresh) for (const row of rows) for (const id of photoIds(row.data)) used.add(id);
  const sectionPhotos = new Set<string>();
  for (const row of rows) {
    const def = sections.find((s) => s.key === row.key);
    if (!def || !row.data || typeof row.data !== "object" || Array.isArray(row.data)) continue;
    const data = structuredClone(row.data) as Record<string, unknown>;
    const before = filled;
    walk(row.key, def.fields, data, true);
    for (const id of photoIds(data)) sectionPhotos.add(id);
    if (filled > before) await db.siteSection.update({ where: { id: row.id }, data: { data: J(data) } });
  }

  // Gallery: a seeded photo that is also a section photo (the hero as gallery tile 1, the About photo) or a
  // second copy of a gallery photo is swapped for a photo shown nowhere else; a photo that is also a card's main
  // photo only when a photo no card shows (or only as a hover photo) is left. When nothing is left, a second copy
  // is dropped, so is a section photo while its album keeps 4 photos, and a card's main photo while it keeps 6:
  // a small pool gives a shorter gallery instead of repeats. Idempotent: a second run finds nothing to swap or drop.
  const gallery = await db.galleryItem.findMany({ where: { tenantId }, select: { id: true, imageUrl: true, album: true }, orderBy: [{ album: "asc" }, { sortOrder: "asc" }] });
  const candidates = galleryPhotos(profile, categoryKey);
  const shown = new Set<string>();
  const kept: Record<string, number> = {};
  const fresh = (level: 0 | 1 | 2) => candidates.find((id) => !sectionPhotos.has(id) && !shown.has(id) && free(id, level));
  for (const item of gallery) {
    const [id] = photoIds(item.imageUrl);
    if (!id || !isSeedPhoto(item.imageUrl)) continue;
    const copy = shown.has(id);
    const clash = copy || sectionPhotos.has(id);
    const swap = clash ? (fresh(2) ?? fresh(1) ?? fresh(0)) : avoidMain.has(id) ? (fresh(2) ?? fresh(1)) : avoid.has(id) ? fresh(2) : undefined;
    if (swap) {
      await db.galleryItem.update({ where: { id: item.id }, data: { imageUrl: u(swap, 600) } });
      shown.add(swap);
    } else if (copy || (clash && (kept[item.album] ?? 0) >= 4) || (avoidMain.has(id) && (kept[item.album] ?? 0) >= 6)) {
      await db.galleryItem.delete({ where: { id: item.id } });
      continue;
    } else shown.add(id);
    kept[item.album] = (kept[item.album] ?? 0) + 1;
  }
  return filled;
}

/**
 * Repair for demo tenants seeded before sizes were stored as full prices: a size priced 0 meant
 * "base price" and showed as "From Rs 0". Adds the item's base price to every size of such items.
 * Idempotent: after the repair no size is priced 0, so a second run changes nothing.
 */
export async function repairDemoMenuSizes(db: Db, tenantId: string): Promise<number> {
  const items = await db.menuItem.findMany({ where: { tenantId }, select: { id: true, price: true, sizes: true } });
  let fixed = 0;
  for (const it of items) {
    const sizes = Array.isArray(it.sizes) ? (it.sizes as { name: string; price: number }[]) : [];
    if (!sizes.length || !sizes.some((s) => s.price === 0)) continue;
    await db.menuItem.update({ where: { id: it.id }, data: { sizes: J(sizes.map((s) => ({ name: s.name, price: Math.round(it.price + s.price) }))) } });
    fixed++;
  }
  return fixed;
}

/** Repair: a product variant priced 0 (older shoe seed) means "no own price". Idempotent. */
export async function repairDemoVariantPrices(db: Db, tenantId: string): Promise<number> {
  const { count } = await db.productVariant.updateMany({ where: { tenantId, price: { lte: 0 } }, data: { price: null } });
  return count;
}
