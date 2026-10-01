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
import { seedAttributes, seedLabel } from "./urdu-labels";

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
export const DEMO_DATA_VERSION = 6; // 6: Urdu-script team and reviewer names (LocalizedString). 5: section rows re-provisioned, per-template catalogues, matched photos, office hours, local reviewers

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

/** Social links so the icon rows of social-first templates are not empty on the demos (platform home pages). */
export const DEMO_SOCIAL: TenantSettings["social"] = {
  facebook: "https://www.facebook.com/",
  instagram: "https://www.instagram.com/",
  tiktok: "https://www.tiktok.com/",
  youtube: "https://www.youtube.com/",
};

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
  umrah: ["1591004272853-1462c050dca8", "1591604129939-f1efa4d9f7fa", "1693590614566-1d3ea9ef32f7", "1575101261474-5cb5653bb416", "1605553378313-22d0dc541393", "1605976528013-638e49b6599f", "1589827577276-65d717348780"],
  north: ["1514558427911-8e293bebf18c", "1709634483655-c0384d8a100f", "1602147557719-1d65f9e58a24", "1624087267589-41ea77e28b1a", "1614703185698-5bb9810638af", "1649279585660-b29ab13b93a8", "1626440847069-d8073e1a0cca", "1569173112611-52a7cd38bea9"],
  dubai: ["1512453979798-5ea266f8880c", "1651467606797-e1c660cf3fda", "1607414851776-f2fcc379fb48"],
  turkey: ["1524231757912-21f4fe3a7200", "1623621534850-d325a1980c7e", "1564407727371-3eece6c58961"],
  malaysia: ["1596422846543-75c6fc197f07", "1508062878650-88b52897f298"],
  baku: ["1596306499300-0b7b1689b9f6"],
  beach: ["1514282401047-d79a71a590e8"],
  visa: ["1581553673739-c4906b5d0de8", "1553697388-94e804e2f0f6", "1530469525856-cf37954301f7"],
  flight: ["1436491865332-7a61a109cc05", "1530469525856-cf37954301f7"],
  health: ["1516841273335-e39b37888115", "1584432810601-6c7f27d2362b", "1624727828489-a1e03b79bba8", "1551601651-2a8555f1a136", "1622253692010-333f2da6031d", "1576091160550-2173dba999ef", "1594824476967-48c8b964273f"],
  hospitality: ["1759038085950-1234ca8f5fed", "1599640842225-85d111c60e6b", "1771812967957-2e32963cc31d", "1622021142947-da7dedc7c39a", "1769955821416-9273532bb148", "1580256081112-e49377338b7f"],
  it: ["1629904853716-f0bc54eea481", "1515879218367-8466d910aaa4", "1534972195531-d756b9bfa9f2", "1607799279861-4dd421887fb3", "1461749280684-dccba630e2f6"],
  labour: ["1541888946425-d81bb19240f5", "1694521787193-9293daeddbaa", "1589939705384-5185137a7f0f", "1587582423116-ec07293f0395", "1593313637552-29c2c0dacd35"],
  interview: ["1686771416282-3888ddaf249b", "1573497620053-ea5300f94f21", "1698047682091-782b1e5c6536", "1549923746-c502d488b3ea", "1521791136064-7986c2920216"],
  yoga: ["1599447421321-1c96150f0f6b", "1554245064-3ab88761ac5d", "1761035005546-62b8018b212a", "1730672961077-45090d35fa83", "1667061481921-b31e615ae740", "1593164842264-854604db2260", "1599447332412-6bc6830c815a"],
  ladiesGym: ["1649884213944-52c27f2bbcc9", "1660155002587-3b0efeeec64f", "1768929096150-9a76dc1d6560", "1649888187589-552bfa7bf681", "1571019613454-1cb2f99b2d8b"],
  gym: ["1534438327276-14e5300c3a48", "1517836357463-d25dfeac3438", "1549060279-7e168fcee0c2", "1571902943202-507ec2618e8f", "1540497077202-7c8a3999166f"],
  outdoor: ["1464547323744-4edd0cd0c746", "1551632811-561732d1e306", "1504280390367-361c6d9f38f4", "1622260614153-03223fb72052", "1509762774605-f07235a08f1f", "1537905569824-f89f14cceb68", "1485809052957-5113b0ff51af", "1622260614927-208cfe3f5cfd", "1596055746427-d5f61aa5df99", "1586022045497-31fcf76fa6cc"],
  rackets: ["1708312604109-16c0be9326cd", "1622163642998-1ea32b0bbc67", "1542144582-1ba00456b5e3", "1559309106-ed14040fd35d", "1632755898125-36cd72575dde", "1521537634581-0dced2fee2ef"],
  forge: ["1766940973188-598a6bd59ad6", "1775403909624-1d598d64648f", "1716469801932-3b1b5494615c", "1777621285361-c99fc0b82adc"],
  swords: ["1689493720779-f762ab7bb5ae", "1635517006593-cd753762f253", "1662826321315-c72a74f871c0", "1542403764-19e1bb75cc75", "1671015522549-e7aa41ded44f"],
  hunting: ["1582843117210-42646734ab9e", "1588202807093-b41294df13af", "1613504113118-f2a45ece270e", "1588597575483-f4e43e191c94", "1606976467874-31e4342935f4"],
  chefKnives: ["1717126763826-77696b14d5ca", "1602063238855-524c4d8b9b18", "1704895291242-1e6f3e761c6b", "1593618998160-e34014e67546", "1778233770164-2c318e80aac8"],
  solar: ["1509391366360-2e959784a276", "1624397640148-949b1732bb0a", "1508514177221-188b1cf16e9d"],
  gaming: ["1542751371-adc38448a05e", "1593305841991-05c297ba4575", "1600861194942-f883de0dfe96"],
  appliances: ["1588854337115-1c67d9247e4d", "1597418048367-7dd01e4404ee", "1783700776216-cf661c778151"],
  banner: ["1693031630369-bd429a57f115", "1770017863955-56a1501a3c93", "1502739423516-a7da6332f56f", "1693031630146-568e2f72db0e"],
};

const IMG = {
  // (the menu photos at the end give pizza templates with many image slots enough distinct photos: no deal card repeats the hero)
  pizza: ["1513104890138-7c749659a591", "1548369937-47519962c11a", "1628840042765-356cda07504e", "1609795829951-325b91a41471", "1594007654729-407eedc4be65", "1565299624946-b28f40a0ae38", "1574071318508-1cdbab80d002", "1571997478779-2adcbbe9ab2f", "1604382354936-07c5d9983bd3", "1534308983496-4fabb1a015ee", "1541745537411-b8046dc6d66c"],
  bakery: ["1606983340126-99ab4feaa64a", "1635117492718-695a17a5977a", "1555507036-ab1f4038808a", "1509440159596-0249088772ff", "1486427944299-d1955d23e34d", "1498099916438-d96f52d0c7ff", "1586765501019-cbe3973ef8fa", "1713152752939-07f9975301ea"],
  // women's lawn / pret first (the lead photos of a clothing store), then menswear and fabric
  clothing: ["1747847471517-952a3eb93a89", "1705920824583-0e783235394d", "1701252072712-e939599623f2", "1597983073493-88cd35cf93b0", "1733731402869-57e0cce24aea", "1583391733956-3750e0ff4e8b", "1787733570933-0a19550065f7", "1734418040900-e964f84e8abb", "1681003564665-62848f8d481e", "1481325545291-94394fe1cf95"],
  shoes: ["1542291026-7eec264c27ff", "1549298916-b41d501d3772", "1600185365926-3a2ce3cdb9eb", "1595950653106-6c9ebd614d3a", "1560769629-975ec94e6a86", "1608231387042-66d1773070a5"],
  kitchen: ["1556911220-bff31c812dba", "1590794056226-79ef3a8147e1", "1556910602-38f53e68e15d", "1556909212-d5b604d0c90d", "1556910096-6f5e72db6803", "1580929753603-10519c6e480a", "1518291344630-4857135fb581", "1584990347193-6bebebfeaeee"],
  electronics: ["1511707171634-5f897ff02aa9", "1496181133206-80ce9b88a853", "1505740420928-5e560c06d30e", "1783700776216-cf661c778151", "1761494296583-99b15e9063c5", "1541807084-5c52b6b3adef", "1579586337278-3befd40fd17a", "1606220588913-b3aacb4d2f46"],
  // cricket, football and fitness gear (what the sports catalogue sells; no track or cycling photos)
  sports: ["1531415074968-036ba1b575da", "1624526267942-ab0ff8a3e972", "1614632537190-23e4146777db", "1552667466-07770ae110d0", "1579952363873-27f3bade9f55", "1576678927484-cc907957088c", "1601925260368-ae2f83cf8b7f", "1517963879433-6ad2b056d712"],
  gifts: ["1513201099705-a9746e1e201f", "1707944145479-12755f0434d8", "1625552187571-7ee60ac43d2b", "1625552186152-668cd2f0b707", "1572454591674-2739f30d8c40", "1494336956603-39a3641efa1c", "1647221598398-934ed5cb0e4f", "1781263538938-561a5e1acc51"],
  blades: ["1766940973188-598a6bd59ad6", "1717126763826-77696b14d5ca", "1775403909624-1d598d64648f", "1593618998160-e34014e67546", "1689493720779-f762ab7bb5ae", "1762514806172-ab9f8c0a0b79", "1716469801932-3b1b5494615c", "1635517006593-cd753762f253", "1582843117210-42646734ab9e"],
  medical: ["1580281657527-47f249e8f4df", "1576091358783-a212ec293ff3", "1603706580932-6befcf7d8521", "1471864190281-a93a3070b6de", "1628771065518-0d82f1938462", "1607619056574-7b8d3ee536b2", "1584308666744-24d5c474f2ae", "1615486511484-92e172cc4fe0"],
  // office / interview photos only (construction-site photos live in T.labour for the blue-collar agencies)
  office: ["1521791136064-7986c2920216", "1686771416282-3888ddaf249b", "1573497620053-ea5300f94f21", "1549923746-c502d488b3ea", "1698047682091-782b1e5c6536", "1552664730-d307ca884978"],
  travel: ["1514558427911-8e293bebf18c", "1512453979798-5ea266f8880c", "1524231757912-21f4fe3a7200", "1602147557719-1d65f9e58a24", "1596422846543-75c6fc197f07", "1488646953014-85cb44e25828", "1709634483655-c0384d8a100f", "1514282401047-d79a71a590e8"],
  realestate: ["1564013799919-ab600027ffc6", "1568605114967-8130f3a36994", "1570129477492-45c003edd2be", "1580587771525-78b9dba3b914", "1512917774080-9991f1c4c750", "1502672260266-1c1ef2d93688", "1522708323590-d24dbb6b0267", "1600596542815-ffad4c1539a9", "1600607687939-ce8a6c25118c", "1600585154340-be6161a56a0c"],
  gym: ["1534438327276-14e5300c3a48", "1571019613454-1cb2f99b2d8b", "1517836357463-d25dfeac3438", "1549060279-7e168fcee0c2", "1571902943202-507ec2618e8f", "1540497077202-7c8a3999166f"],
  law: ["1589829545856-d10d557cf95f", "1505664194779-8beaceb93744", "1521791055366-0d553872125f", "1450101499163-c8848c66ca85", "1479142506502-19b3a3b7ff33", "1436450412740-6b988f486c6b"],
  printing: ["1503694978374-8a2fa686963a", "1758183961426-88d64eb5f787", "1581079289196-67865ea83118", "1718670013988-c6e3edb92345", "1633037773384-27d7ac0491e7", "1556227996-370b60576b84", "1540651810471-5699df74834f"],
};

function poolFor(key: CategoryKey): string[] {
  return key === "recruiting" ? IMG.office : IMG[key];
}

/** Desi sweets (bakery-04 "Mithai & More"). */
const MITHAI = { box: "1605194000384-439c3ced8d15", ladoo: "1610508500445-a4592435e27e", jamun: "1695568180070-8b5acead5cf4", samosa: "1601050690597-df0568f70950", samosaPlatter: "1601050690117-94f5f6fa8bd7" };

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
    [/hotel|hospitality|cruise|chef|restaurant|crew/, T.hospitality],
    [/developer|software|\btech|remote|coding|devops|programmer|\bit\b/, T.it],
    [/construction|driver|welder|electrician|labou?r|skilled|trade|worker|blue.collar|gulf|saudi/, T.labour],
    [/interview|family|people|trust|story|stories|candidate/, T.interview],
  ],
  gym: [
    [/yoga|pilates|meditation|mindful|calm|zen|breath/, T.yoga],
    [/ladies|women|female|sisters/, T.ladiesGym],
  ],
  sports: [
    [/outdoor|trek|camp|hik|summit|mountain|trail/, T.outdoor],
    [/racket|badminton|tennis|padel|court/, T.rackets],
    [/gym|fitness|dumbbell|strength|iron|weights/, T.gym],
  ],
  blades: [
    [/sword|katana|talwar|scimitar|collect|museum|replica|heritage/, T.swords],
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
    [/tableware|crockery|dinner|table|minimal|nordic/, ["1556910602-38f53e68e15d", "1556909212-d5b604d0c90d", "1556910096-6f5e72db6803"]],
    [/cookware|karahi|pot|tiffin|jahez|degchi/, ["1584990347163-2b86b71390d6", "1590794056226-79ef3a8147e1", "1580929753603-10519c6e480a"]],
  ],
  gifts: [
    [/flower|bouquet|florist|rose|botanical|bloom|lil(y|ies)/, ["1572454591674-2739f30d8c40", "1494336956603-39a3641efa1c", "1523693916903-027d144a2b7d", "1512056495345-913a0c261dc8"]],
    [/hamper|eid|corporate|premium/, ["1773450970981-793e2d72d820", "1781263538938-561a5e1acc51", "1508899203029-1c9eb493c9bd"]],
    // (no plain white mug: it made a weak About photo)
    [/personal|mug|frame|keepsake|stationery|engrav|name/, ["1569397288884-4d43d6738fbd", "1611651525502-68b5e15c9195"]],
    [/wedding|anniversary/, ["1625552186152-668cd2f0b707", "1523693916903-027d144a2b7d"]],
    [/birthday|surprise/, ["1549465220-1a8b9238cd48", "1647221598398-934ed5cb0e4f"]],
  ],
  bakery: [
    [/bread|sourdough|loaf|artisan|rustic|wheat|savour/, ["1509440159596-0249088772ff", "1586765501019-cbe3973ef8fa", "1549931319-a545dcf3bc73", "1598373182308-3270495d2f58"]],
    [/coffee|cafe|café|croissant|brunch|morning/, ["1555507036-ab1f4038808a", "1498099916438-d96f52d0c7ff", "1713152752939-07f9975301ea"]],
    [/cupcake/, ["1486427944299-d1955d23e34d", "1563729784474-d77dbb933a9e"]],
    [/mithai|ladoo|laddu|jamun|halwa|barfi|sweets?|festive|samosa/, [MITHAI.box, MITHAI.ladoo, MITHAI.jamun, MITHAI.samosa]],
    [/cookie|biscuit|khatai/, ["1558961363-fa8fdf82db35", "1499636136210-6f4ee915583e"]],
    [/cake|custom|wedding|birthday|designer/, ["1606983340126-99ab4feaa64a", "1635117492718-695a17a5977a", "1602351447937-745cb720612f", "1606890737304-57a1ca8a5b62"]],
  ],
  clothing: [
    [/\bmen\b|kurta|shalwar|menswear/, ["1787733570933-0a19550065f7", "1734418040900-e964f84e8abb"]],
    [/fabric|unstitched|heritage|block.?print/, ["1681003564665-62848f8d481e", "1481325545291-94394fe1cf95"]],
    [/bridal|luxury|couture|lawn|pret|women|boutique|kurti/, ["1747847471517-952a3eb93a89", "1705920824583-0e783235394d", "1701252072712-e939599623f2", "1733731402869-57e0cce24aea"]],
  ],
  realestate: [
    // area / society tiles get neighbourhood houses that are not also listing photos
    [/dha|bahria|gulberg|clifton|society|societies|phase|sector|block|area|neighbou?rhood|location|town|enclave/, ["1582268611958-ebfd161ef9cf", "1523217582562-09d0def993a6", "1600047509807-ba8f99d2cdde", "1613490493576-7fde63acd811", "1591474200742-8e512e6f98f8", "1545324418-cc1a3fa10c00", "1605276374104-dee2a0ed3cd6"]],
  ],
  medical: [
    [/pharmacist|pharmacy|trust|family|about/, ["1580281657527-47f249e8f4df", "1576091358783-a212ec293ff3", "1603706580932-6befcf7d8521"]],
    [/prescription|upload|\brx\b/, ["1562243061-204550d8a2c9", "1628771065518-0d82f1938462"]],
    [/device|monitor|glucose|bp\b/, ["1615486511484-92e172cc4fe0", "1714642596931-2293df25c4a3"]],
    [/vitamin|wellness|supplement|immunity/, ["1624362772755-4d5843e67047", "1707129785947-ddc627a8bab9"]],
  ],
  printing: [
    [/banner|flex|sign|vehicle|large.?format|exhibition|billboard|wide/, T.banner],
    [/wedding|invitation|kraft|letterpress|craft/, ["1632610992723-82d7c212f6d7", "1633037773384-27d7ac0491e7", "1741893043659-ca8b82a8b637"]],
    [/business card|card|stationery|letterhead/, ["1718670013921-2f144aba173a", "1718670013988-c6e3edb92345", "1777652918753-d66882b15391"]],
    [/packag|\bbox/, ["1626253934161-08cfea22e968", "1556227996-370b60576b84"]],
    [/sticker|label/, ["1621252756235-7f37e5e5125e", "1540651810471-5699df74834f"]],
    [/t.?shirt|apparel/, ["1663433567177-9f94be0bff4c", "1643216674491-33878507b402"]],
    [/press|offset|machine|speed|fast|same.?day|quick|hour/, ["1503694978374-8a2fa686963a", "1758183961426-88d64eb5f787"]],
  ],
};

/* ------------------------------------------------------------------ */
/* per-template profiles                                                */
/* ------------------------------------------------------------------ */

type Gender = "m" | "f";
type Review = [en: string, ur: string, g: Gender];
type Profile = {
  /** preferred photos for section images (before the category pool) */
  pool?: string[];
  /** extra words used to choose the hero photo (e.g. "umrah") */
  hero?: string;
  /** section portraits (founder, trainer …) */
  people?: "women" | "men";
  /** replaces the category's product catalogue */
  catalogue?: EcommerceSeed;
  jobs?: JobSeed[];
  reviews?: Review[];
  gym?: "yoga" | "women";
  /** solo advocate (law-06) or a corporate practice (law-04: corporate and tax services lead) */
  law?: "solo" | "corporate";
  /** bakery menu: a mithai shop (bakery-04) or a custom-cake studio without savouries (bakery-03) */
  menu?: "mithai" | "cakes";
  /** recruiting services: white-collar placement (recruiting-03) or IT hiring (recruiting-09) instead of Gulf visas */
  services?: "office" | "it";
};

/* ------------------------------------------------------------------ */
/* ecommerce                                                            */
/* ------------------------------------------------------------------ */

type ProductSeed = {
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
};

type EcommerceSeed = { categories: [string, string][]; pool: string[]; products: ProductSeed[] };

const sizes = ["S", "M", "L", "XL"];
const colours = ["Black", "Navy", "Maroon"];
const clothingVariants = () => sizes.flatMap((s) => colours.map((c) => ({ options: { Size: s, Color: c }, stock: 8 })));
/** Shoe sizes 39–45. A variant price is only set when the big sizes cost more (`extra` > 0), as the full price. */
const shoeVariants = (base: number, extra = 0) =>
  [39, 40, 41, 42, 43, 44, 45].map((n) => ({ options: { Size: String(n) }, stock: n >= 41 && n <= 43 ? 12 : 5, ...(n >= 44 && extra > 0 ? { price: base + extra } : {}) }));

const ECOM: Partial<Record<CategoryKey, EcommerceSeed>> = {
  kitchen: {
    categories: [["Cookware|برتن", "cookware"], ["Kitchen Tools|کچن ٹولز", "tools"], ["Appliances|آلات", "appliances"]],
    pool: IMG.kitchen,
    products: [
      { name: "Non-Stick Frying Pan 28cm", ur: "نان اسٹک فرائنگ پین", price: 2450, compare: 2990, cat: 0, imgs: ["1592156328697-079f6ee0cfa5", "1518291344630-4857135fb581"], tags: ["bestseller"], featured: true, attributes: { brand: "Prestige", material: "Aluminium, non-stick coating" } },
      { name: "Pressure Cooker 7 Litre", ur: "پریشر ککر 7 لیٹر", price: 6800, compare: 7500, cat: 0, imgs: ["1693038603562-bb6191269ecc", "1612476930934-b7ef769cbae9"], attributes: { brand: "Sonex", material: "Aluminium" } },
      { name: "Karahi Set (3 pcs)", ur: "کڑاہی سیٹ", price: 5200, cat: 0, imgs: ["1584990347163-2b86b71390d6", "1584990347193-6bebebfeaeee"], attributes: { brand: "Chef", material: "Stainless steel" } },
      { name: "Stainless Steel Degchi 5 Ltr", ur: "اسٹیل دیگچی", price: 3300, cat: 0, imgs: ["1580929753603-10519c6e480a", "1584990347193-6bebebfeaeee"] },
      { name: "Chef Knife Set (5 pcs)", ur: "شیف چاقو سیٹ", price: 3900, compare: 4500, cat: 1, imgs: ["1602063238855-524c4d8b9b18", "1704895291242-1e6f3e761c6b"], featured: true },
      { name: "Wooden Chopping Board", ur: "لکڑی کا چاپنگ بورڈ", price: 1250, cat: 1, imgs: ["1587302108992-20648821725d", "1624811533744-f85d5325d49c"] },
      { name: "Silicone Spatula Set", ur: "سلیکون اسپیچولا سیٹ", price: 950, cat: 1, imgs: ["1678108040468-0cc9addd984d", "1556910602-38f53e68e15d"] },
      { name: "Roti Maker Tawa", ur: "روٹی تَوا", price: 1800, cat: 1, imgs: ["1653806347022-d40d152ca3a4", "1592824555997-fdf785dad8d4"], tags: ["new"] },
      { name: "Electric Kettle 1.8L", ur: "الیکٹرک کیتلی", price: 4200, compare: 4800, cat: 2, imgs: ["1748408082799-94daff13e792", "1594213114663-d94db9b17125"], featured: true, attributes: { brand: "Westpoint", warranty: "1 year" } },
      { name: "Hand Blender 400W", ur: "ہینڈ بلینڈر", price: 5600, cat: 2, imgs: ["1622818426197-d54f85b88690", "1745846664210-756817e1b19c"], attributes: { brand: "Anex", warranty: "1 year" } },
      { name: "Sandwich Maker", ur: "سینڈوچ میکر", price: 3800, cat: 2, imgs: ["1618506408870-64d8bec48248", "1649264191931-9235c8dd03ef"] },
      { name: "Air Fryer 5.5L Digital", ur: "ایئر فرائر", price: 18500, compare: 21000, cat: 2, imgs: ["1695089028114-ce28248f0ab9", "1774074645537-f72f70d40d12"], tags: ["bestseller"], attributes: { brand: "Dawlance", warranty: "2 years" } },
    ],
  },
  clothing: {
    categories: [["Women's Lawn|خواتین لان", "womens-lawn"], ["Men's Kurta & Shalwar|مردانہ کرتا", "mens"], ["Kids|بچے", "kids"]],
    pool: IMG.clothing,
    products: [
      { name: "3-Piece Printed Lawn Suit – Gulbahar", ur: "3 پیس پرنٹڈ لان سوٹ", price: 4850, compare: 5500, cat: 0, imgs: ["1701252072712-e939599623f2", "1681003564665-62848f8d481e"], tags: ["bestseller"], featured: true, variants: [{ options: { Type: "Unstitched" } }, { options: { Type: "Stitched M" } }, { options: { Type: "Stitched L" } }] },
      { name: "Embroidered Chiffon Dupatta Suit", ur: "کڑھائی شفون سوٹ", price: 7900, cat: 0, imgs: ["1705920824583-0e783235394d", "1733731402869-57e0cce24aea"], featured: true },
      { name: "Printed Pret Kurti – Pink", ur: "پرنٹڈ پریٹ کرتی – گلابی", price: 2750, cat: 0, imgs: ["1597983073493-88cd35cf93b0", "1701252072712-e939599623f2"], variants: sizes.map((s) => ({ options: { Size: s }, stock: 8 })) },
      { name: "Cotton Trouser – Blush Pink", ur: "کاٹن ٹراؤزر – گلابی", price: 1650, cat: 0, imgs: ["1594633312681-425c7b97ccd1", "1597983073493-88cd35cf93b0"], variants: sizes.map((s) => ({ options: { Size: s }, stock: 10 })) },
      { name: "Men's Wash & Wear Kurta – Off White", ur: "مردانہ کرتا", price: 3200, compare: 3800, cat: 1, imgs: ["1734418040900-e964f84e8abb", "1787733570933-0a19550065f7"], featured: true, variants: clothingVariants() },
      { name: "Kameez Shalwar Boski – Black", ur: "بوسکی کمیض شلوار", price: 5500, cat: 1, imgs: ["1787733570933-0a19550065f7", "1734418040900-e964f84e8abb"], variants: sizes.map((s) => ({ options: { Size: s }, stock: 6 })) },
      { name: "Cotton Kurta – Mint Green", ur: "کاٹن کرتا – ہلکا سبز", price: 3400, cat: 1, imgs: ["1787733570933-0a19550065f7", "1734418040900-e964f84e8abb"], variants: sizes.map((s) => ({ options: { Size: s }, stock: 4 })) },
      { name: "Men's Cotton T-Shirt – White", ur: "مردانہ کاٹن ٹی شرٹ – سفید", price: 1450, cat: 1, imgs: ["1521572163474-6864f9cf17ab", "1489987707025-afc232f7ea0f"], tags: ["new"], variants: sizes.map((s) => ({ options: { Size: s }, stock: 12 })) },
      { name: "Girls Frock – Pink Floral", ur: "بچیوں کا فراک", price: 2400, cat: 2, imgs: ["1481325545291-94394fe1cf95", "1681003564665-62848f8d481e"], variants: ["2-3Y", "4-5Y", "6-7Y"].map((s) => ({ options: { Age: s }, stock: 8 })) },
      { name: "Boys Kurta Shalwar – Blue", ur: "لڑکوں کا کرتا شلوار", price: 2100, cat: 2, imgs: ["1787733570933-0a19550065f7", "1734418040900-e964f84e8abb"], variants: ["2-3Y", "4-5Y", "6-7Y", "8-9Y"].map((s) => ({ options: { Age: s }, stock: 8 })) },
      { name: "Kids Hoodie – Grey", ur: "بچوں کی ہوڈی – سرمئی", price: 1750, cat: 2, imgs: ["1556821840-3a63f95609a7", "1515886657613-9f3515b0c78f"] },
      { name: "Winter Shawl – Kashmiri", ur: "کشمیری شال", price: 3900, compare: 4600, cat: 0, imgs: ["1434389677669-e08b4cac3105", "1481325545291-94394fe1cf95"] },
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
      { name: "Women's Ankle Boots – Tan", ur: "خواتین اینکل بوٹس – ٹین", price: 5950, cat: 1, imgs: ["1531310197839-ccf54634509e", "1614252235316-8c857d38b5f4"], featured: true, variants: [36, 37, 38, 39, 40, 41].map((n) => ({ options: { Size: String(n) }, stock: 6 })) },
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
    categories: [["Gift Boxes|گفٹ باکس", "boxes"], ["Flowers|پھول", "flowers"], ["Personalised|ذاتی", "personalised"]],
    pool: IMG.gifts,
    products: [
      { name: "Chocolate & Dry Fruit Box", ur: "چاکلیٹ اور ڈرائی فروٹ باکس", price: 3500, cat: 0, imgs: ["1548741487-18d363dc4469", "1481391319762-47dff72954d9"], featured: true, tags: ["bestseller", "eid", "wedding", "corporate"] },
      { name: "Eid Gift Hamper – Premium", ur: "عید گفٹ ہیمپر", price: 7500, compare: 8500, cat: 0, imgs: ["1773450970981-793e2d72d820", "1508899203029-1c9eb493c9bd"], featured: true, tags: ["eid", "corporate"] },
      { name: "Birthday Surprise Box", ur: "سالگرہ سرپرائز باکس", price: 4200, cat: 0, imgs: ["1549465220-1a8b9238cd48", "1647221598398-934ed5cb0e4f"], tags: ["birthday"] },
      { name: "Corporate Gift Set", ur: "کارپوریٹ گفٹ سیٹ", price: 5900, cat: 0, imgs: ["1674620213535-9b2a2553ef40", "1607344645866-009c320b63e0"], tags: ["corporate", "eid"] },
      { name: "Red Roses Bouquet (24)", ur: "سرخ گلاب کا گلدستہ", price: 3200, cat: 1, imgs: ["1512056495345-913a0c261dc8", "1518709779341-56cf4535e94b"], tags: ["bestseller", "anniversary", "birthday"] },
      { name: "Mixed Flowers Basket", ur: "ملے جلے پھولوں کی ٹوکری", price: 4500, cat: 1, imgs: ["1469317835793-6d02c2392778", "1605018209684-aa1f085cac8f"], tags: ["wedding", "birthday"] },
      { name: "Lilies & Orchids Arrangement", ur: "للی اور آرکڈ", price: 5800, cat: 1, imgs: ["1669240728303-305faaf6abf8", "1631407779166-86952be9dbd7"], tags: ["wedding", "anniversary"] },
      { name: "Anniversary Bouquet with Cake", ur: "سالگرہ گلدستہ اور کیک", price: 6900, cat: 1, imgs: ["1523693916903-027d144a2b7d", "1623284060556-37e5ff559dd3"], featured: true, tags: ["anniversary", "wedding"] },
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
      { name: "Kashmir Willow Bat", ur: "کشمیر ولو بیٹ", price: 6500, cat: 0, imgs: ["1593341646782-e0b495cff86d", "1624526267942-ab0ff8a3e972"] },
      { name: "Hard Ball (Pack of 6)", ur: "ہارڈ بال (6)", price: 3600, cat: 0, imgs: ["1531415074968-036ba1b575da", "1593341646782-e0b495cff86d"] },
      { name: "Batting Pads & Gloves Set", ur: "بیٹنگ پیڈ اور دستانے", price: 8900, cat: 0, imgs: ["1593341646782-e0b495cff86d", "1531415074968-036ba1b575da"] },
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
      { name: "Samsung Galaxy A55 8/256", ur: "سام سنگ گلیکسی A55", price: 129999, compare: 139999, cat: 0, imgs: ["1598327105666-5b89351aff97", "1592890288564-76628a30a657"], featured: true, tags: ["bestseller"], attributes: { brand: "Samsung", warranty: "1 year official", specs: { display: "6.6\" AMOLED", ram: "8 GB", storage: "256 GB", battery: "5000 mAh" } } },
      { name: "Infinix Note 40 Pro", ur: "انفینکس نوٹ 40 پرو", price: 74999, cat: 0, imgs: ["1512428559087-560fa5ceab42", "1585060544812-6b45742d762f"], attributes: { brand: "Infinix", warranty: "1 year" } },
      { name: "Xiaomi Redmi 13C", ur: "ریڈمی 13C", price: 34999, cat: 0, imgs: ["1585060544812-6b45742d762f", "1598327105666-5b89351aff97"], attributes: { brand: "Xiaomi", warranty: "1 year" } },
      { name: "iPhone 15 128GB (PTA approved)", ur: "آئی فون 15", price: 289999, cat: 0, imgs: ["1523206489230-c012c64b2b48", "1512941937669-90a1b58e7e9c"], featured: true, attributes: { brand: "Apple", warranty: "1 year" } },
      { name: "HP 15 Core i5 12th Gen 8/512", ur: "ایچ پی لیپ ٹاپ", price: 184999, compare: 199999, cat: 1, imgs: ["1522199755839-a2bacb67c546", "1531297484001-80022131f5a1"], featured: true, attributes: { brand: "HP", warranty: "1 year", specs: { cpu: "Core i5-1235U", ram: "8 GB", ssd: "512 GB" } } },
      { name: "Lenovo IdeaPad Slim 3 Ryzen 5", ur: "لینووو آئیڈیا پیڈ", price: 159999, cat: 1, imgs: ["1593642632823-8f785ba67e45", "1525547719571-a2d4ac8945e2"], attributes: { brand: "Lenovo", warranty: "1 year" } },
      { name: "MacBook Air M2 13\"", ur: "میک بک ایئر M2", price: 329999, cat: 1, imgs: ["1541807084-5c52b6b3adef", "1611186871348-b1ce696e52c9"], attributes: { brand: "Apple", warranty: "1 year" } },
      { name: "Dell Vostro 3520 Core i3", ur: "ڈیل ووسٹرو", price: 119999, cat: 1, imgs: ["1496181133206-80ce9b88a853", "1531297484001-80022131f5a1"], tags: ["new"] },
      { name: "Wireless Earbuds ANC", ur: "وائرلیس ایئر بڈز", price: 6999, cat: 2, imgs: ["1606220588913-b3aacb4d2f46", "1590658268037-6bf12165a8df"], tags: ["bestseller"] },
      { name: "Smart Watch – AMOLED", ur: "سمارٹ واچ", price: 9499, cat: 2, imgs: ["1579586337278-3befd40fd17a", "1551816230-ef5deaed4a26"] },
      { name: "20,000 mAh Power Bank 22.5W", ur: "پاور بینک", price: 5499, cat: 2, imgs: ["1566554738544-d962991c3fee", "1613070541337-b40942ee6527"] },
      { name: "65W GaN Fast Charger", ur: "فاسٹ چارجر", price: 3299, cat: 2, imgs: ["1586254116951-5263e2cdb44c", "1627886107121-b7daaede3974"] },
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
    { name: "Sleeping Bag (-5°C)", ur: "سلیپنگ بیگ (منفی 5 ڈگری)", price: 7800, cat: 0, imgs: ["1485809052957-5113b0ff51af", "1596055746427-d5f61aa5df99"] },
    { name: "Camping Chair – Foldable", ur: "فولڈنگ کیمپنگ چیئر", price: 3200, cat: 0, imgs: ["1464547323744-4edd0cd0c746", "1504280390367-361c6d9f38f4"] },
    { name: "Portable Gas Stove", ur: "پورٹیبل گیس چولہا", price: 2900, cat: 0, imgs: ["1596055746427-d5f61aa5df99", "1485809052957-5113b0ff51af"] },
    { name: "Trekking Backpack 50L", ur: "ٹریکنگ بیگ 50 لیٹر", price: 9500, compare: 11000, cat: 1, imgs: ["1622260614153-03223fb72052", "1622260614927-208cfe3f5cfd"], featured: true, tags: ["bestseller"] },
    { name: "Hiking Boots – Waterproof", ur: "واٹر پروف ہائیکنگ بوٹس", price: 12500, cat: 1, imgs: ["1485809052957-5113b0ff51af", "1551632811-561732d1e306"], featured: true, variants: shoeVariants(12500) },
    { name: "Trekking Poles (Pair)", ur: "ٹریکنگ پولز (جوڑی)", price: 4200, cat: 1, imgs: ["1551632811-561732d1e306", "1509762774605-f07235a08f1f"] },
    { name: "Windproof Jacket", ur: "ونڈ پروف جیکٹ", price: 8900, cat: 1, imgs: ["1551632811-561732d1e306", "1622260614927-208cfe3f5cfd"], variants: sizes.map((s) => ({ options: { Size: s }, stock: 6 })) },
    { name: "Headlamp 300 Lumens", ur: "ہیڈ لیمپ", price: 1800, cat: 2, imgs: ["1537905569824-f89f14cceb68", "1596055746427-d5f61aa5df99"], tags: ["new"] },
    { name: "Insulated Water Bottle 1L", ur: "انسولیٹڈ پانی کی بوتل", price: 2400, cat: 2, imgs: ["1509762774605-f07235a08f1f", "1622260614153-03223fb72052"] },
    { name: "First Aid Kit – Outdoor", ur: "آؤٹ ڈور فرسٹ ایڈ کٹ", price: 2600, cat: 2, imgs: ["1596055746427-d5f61aa5df99", "1485809052957-5113b0ff51af"] },
    { name: "Camping Lantern – Rechargeable", ur: "ری چارج ایبل لالٹین", price: 3100, cat: 2, imgs: ["1537905569824-f89f14cceb68", "1464547323744-4edd0cd0c746"] },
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
    { name: "Court Shoes – Non-marking", ur: "نان مارکنگ کورٹ شوز", price: 9800, cat: 0, imgs: ["1542291026-7eec264c27ff", "1600185365926-3a2ce3cdb9eb"], variants: shoeVariants(9800) },
    { name: "Graphite Tennis Racket", ur: "گریفائٹ ٹینس ریکٹ", price: 16500, cat: 1, imgs: ["1622163642998-1ea32b0bbc67", "1542144582-1ba00456b5e3"], featured: true },
    { name: "Tennis Balls (Can of 3)", ur: "ٹینس بالز (3)", price: 1600, cat: 1, imgs: ["1632755898125-36cd72575dde", "1542144582-1ba00456b5e3"] },
    { name: "Padel Racket – Pro", ur: "پیڈل ریکٹ پرو", price: 19500, cat: 1, imgs: ["1542144582-1ba00456b5e3", "1622163642998-1ea32b0bbc67"], tags: ["new"] },
    { name: "Racket Bag – 6 Pack", ur: "ریکٹ بیگ", price: 6200, cat: 1, imgs: ["1632755898125-36cd72575dde", "1622163642998-1ea32b0bbc67"] },
    { name: "Custom Team Jersey (Sublimated)", ur: "کسٹم ٹیم جرسی", price: 1800, cat: 2, imgs: ["1489987707025-afc232f7ea0f", "1521572163474-6864f9cf17ab"], featured: true, variants: sizes.map((s) => ({ options: { Size: s }, stock: 20 })) },
    { name: "Team Shorts", ur: "ٹیم شارٹس", price: 1100, cat: 2, imgs: ["1521572163474-6864f9cf17ab", "1489987707025-afc232f7ea0f"], variants: sizes.map((s) => ({ options: { Size: s }, stock: 20 })) },
    { name: "Sports Socks (3 Pairs)", ur: "اسپورٹس موزے (3 جوڑے)", price: 900, cat: 2, imgs: ["1489987707025-afc232f7ea0f", "1521572163474-6864f9cf17ab"] },
    { name: "Grip Tape (Pack of 3)", ur: "گرپ ٹیپ (3)", price: 750, cat: 2, imgs: ["1559309106-ed14040fd35d", "1521537634581-0dced2fee2ef"] },
  ],
};

/** Kitchen-knife store (blades-04): no swords or hunting knives. The "damascus" slug is the one the template links to. */
const KITCHEN_KNIFE_CATALOGUE: EcommerceSeed = {
  categories: [["Damascus Kitchen Knives|دمشقی کچن چاقو", "damascus"], ["Knife Sets|چاقو سیٹ", "sets"], ["Boards & Care|بورڈ اور دیکھ بھال", "care"]],
  pool: T.chefKnives,
  products: [
    { name: "Damascus Chef Knife 8\" – Rosewood Handle", ur: "دمشقی شیف چاقو 8 انچ", price: 12500, compare: 14500, cat: 0, imgs: ["1717126763826-77696b14d5ca", "1778233770164-2c318e80aac8"], featured: true, tags: ["bestseller"], attributes: { material: "Damascus steel 256 layers", origin: "Wazirabad" } },
    { name: "Damascus Santoku 7\"", ur: "دمشقی سانتوکو 7 انچ", price: 11800, cat: 0, imgs: ["1778233770164-2c318e80aac8", "1717126763826-77696b14d5ca"], featured: true, attributes: { material: "Damascus steel", origin: "Wazirabad" } },
    { name: "Damascus Cleaver", ur: "دمشقی کلیور", price: 13800, cat: 0, imgs: ["1704895291242-1e6f3e761c6b", "1602063238855-524c4d8b9b18"] },
    { name: "Damascus Slicing Knife 10\"", ur: "دمشقی سلائسنگ چاقو 10 انچ", price: 10900, cat: 0, imgs: ["1778050035291-b5c7cd519a13", "1778233770164-2c318e80aac8"], tags: ["new"] },
    { name: "Damascus Kitchen Set (3 pcs)", ur: "دمشقی کچن سیٹ (3)", price: 24000, compare: 27000, cat: 1, imgs: ["1778050035291-b5c7cd519a13", "1778233770164-2c318e80aac8"], featured: true },
    { name: "Chef Knife Set with Cleaver (5 pcs)", ur: "شیف چاقو سیٹ مع کلیور (5)", price: 29500, cat: 1, imgs: ["1602063238855-524c4d8b9b18", "1704895291242-1e6f3e761c6b"], featured: true },
    { name: "Carving Set with Knife Roll", ur: "کارونگ سیٹ مع نائف رول", price: 32000, cat: 1, imgs: ["1593618998160-e34014e67546", "1602063238855-524c4d8b9b18"] },
    { name: "Walnut Chopping Board", ur: "اخروٹ کی لکڑی کا چاپنگ بورڈ", price: 3900, cat: 2, imgs: ["1624811533744-f85d5325d49c", "1587302108992-20648821725d"] },
    { name: "Olive Wood Serving Paddle", ur: "زیتون کی لکڑی کا سرونگ بورڈ", price: 2900, cat: 2, imgs: ["1587302108992-20648821725d", "1624811533744-f85d5325d49c"] },
  ],
};

/** Outdoor / hunting knife store (blades-03): outdoor knives lead, no swords. */
const OUTDOOR_KNIFE_CATALOGUE: EcommerceSeed = {
  categories: [["Hunting & Outdoor|شکاری اور آؤٹ ڈور", "outdoor"], ["Folding Knives|فولڈنگ چاقو", "folding"], ["Damascus Blades|دمشقی بلیڈ", "damascus"]],
  pool: T.hunting,
  products: [
    { name: "Hunting Knife – Rosewood Handle", ur: "شکاری چاقو – روز ووڈ دستہ", price: 7900, compare: 8900, cat: 0, imgs: ["1582843117210-42646734ab9e", "1606976467874-31e4342935f4"], featured: true, tags: ["bestseller"], attributes: { material: "D2 steel", origin: "Sialkot" } },
    { name: "Bushcraft Knife – Micarta", ur: "بش کرافٹ چاقو – مائیکارٹا", price: 8800, cat: 0, imgs: ["1588202807093-b41294df13af", "1613504113118-f2a45ece270e"], featured: true },
    { name: "Bowie Knife 12\"", ur: "بووی چاقو 12 انچ", price: 9200, cat: 0, imgs: ["1606976467874-31e4342935f4", "1762514772931-42fe31cecd9d"], featured: true },
    { name: "Survival Knife – Green G10", ur: "سروائیول چاقو – سبز G10", price: 6900, cat: 0, imgs: ["1592868433588-f0aabd1174ed", "1588202807093-b41294df13af"], tags: ["new"] },
    { name: "Damascus Folding Pocket Knife", ur: "دمشقی جیبی چاقو", price: 6800, cat: 1, imgs: ["1732942553411-ce0d40238aae", "1624482117299-7e03a4bcba7b"], featured: true },
    { name: "Tactical Folding Knife – Sand", ur: "ٹیکٹیکل فولڈنگ چاقو", price: 5400, cat: 1, imgs: ["1624482117299-7e03a4bcba7b", "1732942553411-ce0d40238aae"] },
    { name: "Wood-Handle Folder", ur: "لکڑی کے دستے والا فولڈر", price: 3900, cat: 1, imgs: ["1588597575483-f4e43e191c94", "1624482117299-7e03a4bcba7b"] },
    { name: "Damascus Skinner Knife", ur: "دمشقی اسکنر چاقو", price: 9800, cat: 2, imgs: ["1762514806172-ab9f8c0a0b79", "1613504113118-f2a45ece270e"] },
    { name: "Damascus Hunter – Blue Handle", ur: "دمشقی ہنٹر – نیلا دستہ", price: 11500, cat: 2, imgs: ["1613504113118-f2a45ece270e", "1762514806172-ab9f8c0a0b79"] },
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
  pool: ["1551958219-acbc608c6377", "1519766304817-4f37bda74a26", "1624526267942-ab0ff8a3e972", "1575361204480-aadea25e6e68", "1560089000-7433a4ebbd64", "1708312604109-16c0be9326cd"],
  products: [
    { name: "Junior Cricket Bat (Size 4)", ur: "جونیئر کرکٹ بیٹ (سائز 4)", price: 3900, compare: 4500, cat: 0, imgs: ["1624526267942-ab0ff8a3e972", "1593341646782-e0b495cff86d"], featured: true, tags: ["bestseller"], variants: ["Size 3", "Size 4", "Size 5"].map((s) => ({ options: { Size: s }, stock: 8 })) },
    { name: "Tape Balls (Pack of 6)", ur: "ٹیپ بال (6)", price: 900, cat: 0, imgs: ["1531415074968-036ba1b575da", "1624526267942-ab0ff8a3e972"] },
    { name: "Kids Football (Size 3)", ur: "بچوں کا فٹبال (سائز 3)", price: 1500, cat: 1, imgs: ["1575361204480-aadea25e6e68", "1552667466-07770ae110d0"], featured: true },
    { name: "Mini Football Set (3 Balls)", ur: "منی فٹبال سیٹ (3 گیندیں)", price: 3900, cat: 1, imgs: ["1551958219-acbc608c6377", "1575361204480-aadea25e6e68"] },
    { name: "Junior Basketball (Size 5)", ur: "جونیئر باسکٹ بال (سائز 5)", price: 2400, cat: 1, imgs: ["1519766304817-4f37bda74a26", "1551958219-acbc608c6377"], tags: ["new"] },
    { name: "Junior Badminton Set", ur: "جونیئر بیڈمنٹن سیٹ", price: 3200, cat: 2, imgs: ["1708312604109-16c0be9326cd", "1559309106-ed14040fd35d"], featured: true },
    { name: "Kids Tennis Racket", ur: "بچوں کا ٹینس ریکٹ", price: 4500, cat: 2, imgs: ["1622163642998-1ea32b0bbc67", "1632755898125-36cd72575dde"] },
    { name: "Swimming Goggles & Cap Set", ur: "سوئمنگ گوگلز اور کیپ سیٹ", price: 1800, cat: 2, imgs: ["1560089000-7433a4ebbd64", "1552667466-07770ae110d0"] },
    { name: "School PE Kit (Shirt + Shorts)", ur: "اسکول پی ای کٹ (شرٹ اور شارٹس)", price: 2200, cat: 2, imgs: ["1489987707025-afc232f7ea0f", "1521572163474-6864f9cf17ab"], variants: ["6-7Y", "8-9Y", "10-11Y", "12-13Y"].map((s) => ({ options: { Age: s }, stock: 10 })) },
  ],
};

/** Gaming & gadgets store (electronics-02). */
const GAMING_CATALOGUE: EcommerceSeed = {
  categories: [["Consoles & Controllers|کنسولز اور کنٹرولرز", "consoles"], ["Gaming PCs & Monitors|گیمنگ پی سی اور مانیٹر", "pcs"], ["Gaming Accessories|گیمنگ لوازمات", "accessories"]],
  pool: T.gaming,
  products: [
    { name: "PlayStation 5 Slim (Disc)", ur: "پلے اسٹیشن 5 سلم", price: 164999, compare: 174999, cat: 0, imgs: ["1606144042614-b2417e99c4e3", "1600861194942-f883de0dfe96"], featured: true, tags: ["bestseller"], attributes: { brand: "Sony", warranty: "1 year" } },
    { name: "Wireless Controller – Neon Purple", ur: "وائرلیس کنٹرولر – نیون", price: 17999, cat: 0, imgs: ["1612287230202-1ff1d85d1bdf", "1600861194942-f883de0dfe96"], attributes: { warranty: "6 months" } },
    { name: "Xbox Wireless Controller", ur: "ایکس باکس وائرلیس کنٹرولر", price: 16499, cat: 0, imgs: ["1600861194942-f883de0dfe96", "1612287230202-1ff1d85d1bdf"], attributes: { brand: "Microsoft", warranty: "6 months" } },
    { name: "RTX 4060 Gaming PC – Core i5", ur: "آر ٹی ایکس 4060 گیمنگ پی سی", price: 289999, cat: 1, imgs: ["1587202372775-e229f172b9d7", "1593640408182-31c70c8268f5"], featured: true, attributes: { warranty: "1 year", specs: { cpu: "Core i5-13400F", gpu: "RTX 4060 8 GB", ram: "16 GB DDR5", ssd: "1 TB NVMe" } } },
    { name: "27\" 165Hz Gaming Monitor", ur: "27 انچ 165 ہرٹز گیمنگ مانیٹر", price: 64999, compare: 71999, cat: 1, imgs: ["1625842268584-8f3296236761", "1598550476439-6847785fcea6"], featured: true, attributes: { warranty: "3 years" } },
    { name: "Streamer Desk Bundle", ur: "اسٹریمر ڈیسک بنڈل", price: 119999, cat: 1, imgs: ["1598550476439-6847785fcea6", "1616588589676-62b3bd4ff6d2"], tags: ["new"] },
    { name: "Mechanical Keyboard – Hot-Swap", ur: "مکینیکل کی بورڈ", price: 14999, cat: 2, imgs: ["1618384887929-16ec33fab9ef", "1593640408182-31c70c8268f5"] },
    { name: "RGB Room & Desk Light Kit", ur: "آر جی بی لائٹ کٹ", price: 8999, cat: 2, imgs: ["1616588589676-62b3bd4ff6d2", "1593305841991-05c297ba4575"] },
    { name: "Over-Ear Gaming Headphones", ur: "اوور ایئر گیمنگ ہیڈ فونز", price: 12499, cat: 2, imgs: ["1585771724684-38269d6639fd", "1505740420928-5e560c06d30e"], featured: true },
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
    { name: "5 kW Solar System – Installed", ur: "5 کلو واٹ سولر سسٹم – انسٹالیشن سمیت", price: 849999, cat: 2, imgs: ["1624397640148-949b1732bb0a", "1509391366360-2e959784a276"], featured: true },
    { name: "Hybrid Solar Inverter 6 kW", ur: "ہائبرڈ سولر انورٹر 6 کلو واٹ", price: 189999, cat: 2, imgs: ["1508514177221-188b1cf16e9d", "1624397640148-949b1732bb0a"] },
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

/** Card text and detail text of a seeded product (medicines get pharmacy copy, gifts the same-day promise). */
function productCopy(key: CategoryKey, p: ProductSeed, city: string): { shortDesc: Prisma.InputJsonValue; description: Prisma.InputJsonValue } {
  const cu = cityInfo(city).ur;
  const ur = (text: string) => (p.ur ? text : undefined);
  if (p.medical) {
    const m = p.medical;
    const strength = m.strength && m.strength !== "—" ? ` ${m.strength}` : "";
    return {
      shortDesc: J(ls(`${m.genericName}${strength} · ${m.manufacturer}`, ur(`${m.genericName}${strength} · ${m.manufacturer}`))),
      description: J(
        ls(
          `${p.name} (${m.genericName}${strength}), ${m.dosageForm.toLowerCase()} by ${m.manufacturer}. Dispensed by a registered pharmacist from original stock, with the batch number and expiry date on the pack.${m.requiresPrescription ? " A valid prescription is checked before dispatch." : ""} Take only as directed by your doctor.`,
          ur(`${p.ur}۔ رجسٹرڈ فارماسسٹ کی نگرانی میں اصل اسٹاک سے فراہم، پیک پر بیچ نمبر اور ایکسپائری درج ہے۔${m.requiresPrescription ? " روانگی سے پہلے درست نسخہ چیک کیا جاتا ہے۔" : ""} صرف ڈاکٹر کی ہدایت کے مطابق استعمال کریں۔`),
        ),
      ),
    };
  }
  const [shortEn, shortUr] = SHORT_COPY[key] ?? ["Cash on delivery anywhere in Pakistan.", "پورے پاکستان میں کیش آن ڈیلیوری۔"];
  const [deliveryEn, deliveryUr] =
    key === "gifts"
      ? [`Same-day delivery in ${city} for orders placed before 3pm; 2-4 working days elsewhere in Pakistan.`, `${cu} میں دوپہر 3 بجے سے پہلے کے آرڈر کی اسی دن ڈیلیوری؛ باقی پاکستان میں 2 سے 4 ورکنگ دن۔`]
      : ["Nationwide delivery in 2-4 working days.", "پورے ملک میں 2 سے 4 ورکنگ دن میں ڈیلیوری۔"];
  return {
    shortDesc: J(ls(shortEn, ur(shortUr))),
    description: J(ls(`${p.name}. Carefully checked before dispatch. 7-day easy exchange on unused items. ${deliveryEn}`, ur(`${p.ur}۔ روانگی سے پہلے اچھی طرح چیک کیا جاتا ہے۔ غیر استعمال شدہ اشیاء پر 7 دن میں آسان تبدیلی۔ ${deliveryUr}`))),
  };
}

async function seedEcommerce(db: Db, tenantId: string, key: CategoryKey, city: string, profile: Profile) {
  const seed = profile.catalogue ?? ECOM[key];
  if (!seed) return;
  const imgsOf = (p: ProductSeed) => p.imgs ?? [seed.pool[(p.img ?? 0) % seed.pool.length], seed.pool[((p.img ?? 0) + 1) % seed.pool.length]];
  if ((await db.product.count({ where: { tenantId } })) === 0) {
    const cats = [];
    for (const [i, [label, slug]] of seed.categories.entries()) {
      const [en, ur] = label.split("|");
      const first = seed.products.find((p) => p.cat === i);
      cats.push(await db.productCategory.create({ data: { tenantId, slug, name: J(ls(en, ur)), sortOrder: i, imageUrl: u(first ? imgsOf(first)[0] : seed.pool[i % seed.pool.length]) } }));
    }
    for (const [i, p] of seed.products.entries()) {
      const product = await db.product.create({
        data: {
          tenantId,
          categoryId: cats[p.cat].id,
          slug: slugify(p.name),
          name: J(ls(p.name, p.ur)),
          ...productCopy(key, p, city),
          price: p.price,
          comparePrice: p.compare ?? null,
          sku: `${key.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(3, "0")}`,
          stock: p.variants ? 0 : 25,
          trackStock: !p.variants,
          images: imgsOf(p).map((id) => u(id)),
          attributes: J(seedAttributes(p.attributes ?? {})),
          // discounted products are in the "Sale" collection that the packs and footers link to (/shop?tags=sale)
          tags: [...new Set([...(p.tags ?? []), ...(p.compare ? ["sale"] : [])])],
          isFeatured: p.featured ?? false,
          sortOrder: i,
          ...(p.medical ?? {}),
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
        { tenantId, name: city, cities: [city], fee: 150, freeAbove: 3000, etaDays: "1-2", sortOrder: 0 },
        { tenantId, name: "Rest of Pakistan", cities: [], fee: 250, freeAbove: 5000, etaDays: "2-4", sortOrder: 1 },
      ],
    });
  }
  if ((await db.coupon.count({ where: { tenantId } })) === 0) {
    await db.coupon.create({ data: { tenantId, code: "WELCOME10", type: "PERCENT", value: 10, minOrder: 1500, maxUses: 500 } });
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
        { name: "Nan Khatai (500g)", ur: "نان خطائی", price: 550, desc: "Traditional buttery cardamom biscuits.", descUr: "الائچی والے روایتی مکھنی بسکٹ۔", img: "1558961363-fa8fdf82db35" },
      ],
    };
    // Mithai & More (bakery-04): desi sweets lead, then a few cakes and namkeen
    const mithai: MenuCat = {
      cat: ["Mithai", "مٹھائی", "mithai"],
      items: [
        { name: "Gulab Jamun (1 kg)", ur: "گلاب جامن (1 کلو)", price: 1400, sizes: [{ name: "500 g", price: -650 }, { name: "1 kg", price: 0 }], tags: ["bestseller"], featured: true, desc: "Soft khoya jamuns soaked in cardamom syrup.", descUr: "الائچی کے شیرے میں ڈوبے نرم کھوئے کے جامن۔", img: MITHAI.jamun },
        { name: "Motichoor Ladoo (1 kg)", ur: "موتی چور لڈو (1 کلو)", price: 1300, sizes: [{ name: "500 g", price: -600 }, { name: "1 kg", price: 0 }], featured: true, desc: "Fine boondi ladoos made in pure desi ghee.", descUr: "خالص دیسی گھی میں بنے باریک بوندی کے لڈو۔", img: MITHAI.ladoo },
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
    // Cake Studio (bakery-03): custom cakes only, no savouries
    return profile.menu === "mithai"
      ? [mithai, { ...cakes, items: cakes.items.slice(0, 3) }, namkeen, cookies]
      : profile.menu === "cakes"
        ? [cakes, pastries, cookies]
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
              { name: "Tikka Calzone", ur: "تکہ کالزون", price: 650, desc: "Folded pizza stuffed with chicken tikka and cheese.", descUr: "چکن تکہ اور پنیر سے بھرا فولڈ کیا ہوا پیزا۔", img: "1594007654729-407eedc4be65" },
            ],
          },
          {
            cat: ["Drinks & Desserts", "مشروبات", "drinks"],
            items: [
              { name: "Soft Drink 1.5 Ltr", ur: "کولڈ ڈرنک", price: 180, desc: "Pepsi / 7UP / Mirinda.", descUr: "پیپسی / سیون اپ / مرنڈا۔", img: "1506354666786-959d6d497f1a" },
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
          isFeatured: it.featured ?? false,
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
        isFeatured: s.featured ?? i < 3,
        sortOrder: i,
      },
    });
  }
}

/** `nameUr`: the person's name in Urdu script (Urdu pages show it; the slug comes from the English name) */
type TeamSeed = { name: string; nameUr: string; role: string; roleUr: string; bio: string; bioUr: string; specialties?: string[]; img: string; phone?: string };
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
          specialties: J((m.specialties ?? []).map(seedLabel)),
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

/** "a Driver" / "an Accountant" / "a UI/UX Designer". */
const article = (word: string) => (/^[aeiou]/i.test(word) && !/^(u[a-z]*\/|uni|us[aeiou]|eu)/i.test(word) ? "an" : "a");

function jobTexts(j: JobSeed, city: string): { desc: LocalizedString; req: LocalizedString } {
  const cu = cityInfo(city).ur;
  if (j.type === "Remote")
    return {
      desc: ls(`${j.company} is hiring ${article(j.title)} ${j.title} to work remotely from Pakistan. Salary paid monthly in PKR equivalent; interviews are held online.`, `${j.company} کو پاکستان سے ریموٹ کام کے لیے ${j.ur} درکار ہے۔ تنخواہ ماہانہ پاکستانی روپے کے برابر ادا کی جائے گی؛ انٹرویو آن لائن ہوں گے۔`),
      req: ls("Relevant degree or equivalent experience. A portfolio or GitHub profile. Reliable internet and a quiet workspace.", "متعلقہ ڈگری یا اس کے برابر تجربہ۔ پورٹ فولیو یا گِٹ ہب پروفائل۔ قابلِ اعتماد انٹرنیٹ اور پُرسکون جگہ۔"),
    };
  if (j.country === "Pakistan")
    return {
      desc: ls(`${j.company} is hiring ${article(j.title)} ${j.title} in ${j.location}. Interviews are held at our ${city} office.`, `${j.company} کو ${j.location} میں ${j.ur} کی ضرورت ہے۔ انٹرویو ہمارے ${cu} کے دفتر میں ہوں گے۔`),
      req: ls("Relevant degree or diploma. Experience as listed. Two professional references.", "متعلقہ ڈگری یا ڈپلومہ۔ درج کردہ تجربہ۔ دو پیشہ ورانہ حوالہ جات۔"),
    };
  return {
    desc: ls(`${j.company} is hiring ${j.title} staff for ${j.location}, ${j.country}. Accommodation and transport are provided. Interviews are held at our ${city} office.`, `${j.company} کو ${j.location} (${j.country}) کے لیے ${j.ur} درکار ہیں۔ رہائش اور ٹرانسپورٹ فراہم کی جاتی ہے۔ انٹرویو ہمارے ${cu} کے دفتر میں ہوں گے۔`),
    req: ls("Valid passport with 2+ years validity. Relevant experience. Medical fitness (GAMCA for Gulf). Police character certificate.", "کم از کم 2 سال کی میعاد والا پاسپورٹ۔ متعلقہ تجربہ۔ طبی فٹنس (خلیجی ممالک کے لیے گامکا)۔ پولیس کریکٹر سرٹیفکیٹ۔"),
  };
}

async function seedRecruiting(db: Db, tenantId: string, city: string, profile: Profile) {
  if ((await db.job.count({ where: { tenantId } })) === 0) {
    for (const [i, j] of (profile.jobs ?? JOBS).entries()) {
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
          deadline: new Date(Date.now() + (30 + i * 5) * 86_400_000),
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
      : profile.services === "office"
        ? [
            { name: "Professional CV Writing", ur: "پروفیشنل سی وی رائٹنگ", summary: "ATS-friendly CVs written by HR professionals, delivered in 48 hours.", summaryUr: "ایچ آر ماہرین کے لکھے ATS کے مطابق سی وی، 48 گھنٹوں میں۔", priceFrom: 2500, icon: "FileText", img: T.interview[2] },
            { name: "Interview Coaching", ur: "انٹرویو کوچنگ", summary: "Mock interviews with HR managers for banking, sales, finance and customer-service roles.", summaryUr: "بینکنگ، سیلز، فنانس اور کسٹمر سروس کے عہدوں کے لیے ایچ آر منیجرز کے ساتھ فرضی انٹرویو۔", priceFrom: 3500, icon: "MessagesSquare", img: T.interview[1] },
            { name: "Hiring for Employers", ur: "آجروں کے لیے بھرتی", summary: "Shortlists of screened candidates for office roles within a week, with a free replacement in the first 90 days.", summaryUr: "دفتری عہدوں کے لیے ایک ہفتے میں جانچے ہوئے امیدواروں کی فہرست، پہلے 90 دن میں مفت متبادل کے ساتھ۔", priceNote: "Fee per successful hire", icon: "Briefcase", img: T.interview[4] },
          ]
        : [
            { name: "Professional CV Writing", ur: "پروفیشنل سی وی رائٹنگ", summary: "ATS-friendly CVs written by HR professionals, delivered in 48 hours.", summaryUr: "ایچ آر ماہرین کے لکھے ATS کے مطابق سی وی، 48 گھنٹوں میں۔", priceFrom: 2500, icon: "FileText", img: T.interview[2] },
            { name: "Visa Processing (Gulf)", ur: "ویزا پروسیسنگ (خلیج)", summary: "Work visa stamping, GAMCA medical, protector and document attestation.", summaryUr: "ورک ویزا اسٹیمپنگ، گامکا میڈیکل، پروٹیکٹر اور دستاویزات کی تصدیق۔", priceFrom: 15000, icon: "Stamp", img: T.visa[0] },
            { name: "Overseas Placement", ur: "بیرون ملک ملازمت", summary: "Licensed OEP (Bureau of Emigration) placement in UAE, KSA, Qatar and Oman.", summaryUr: "یو اے ای، سعودی عرب، قطر اور عمان میں لائسنس یافتہ او ای پی (بیورو آف امیگریشن) کے ذریعے تعیناتی۔", priceNote: "Fee per demand letter", icon: "Plane", img: (profile.pool ?? T.labour)[0] },
          ];
  await seedServices(db, tenantId, services, "recruiting");
  await seedTeam(db, tenantId, [
    { name: "Muhammad Asif Chaudhry", nameUr: "محمد آصف چودھری", role: "Managing Director", roleUr: "منیجنگ ڈائریکٹر", bio: "20 years in overseas manpower with 12,000+ placements across the Gulf.", bioUr: "بیرون ملک افرادی قوت کے شعبے میں 20 سال، خلیجی ممالک میں 12,000 سے زائد تعیناتیاں۔", img: MEN[7] },
    { name: "Sana Malik", nameUr: "ثنا ملک", role: "HR & Placement Manager", roleUr: "ایچ آر اور پلیسمنٹ منیجر", bio: "Screens and shortlists candidates for healthcare and corporate clients.", bioUr: "صحت اور کارپوریٹ کلائنٹس کے لیے امیدواروں کی جانچ اور شارٹ لسٹنگ کرتی ہیں۔", img: WOMEN[1] },
    { name: "Bilal Ahmed", nameUr: "بلال احمد", role: "Visa & Documentation Officer", roleUr: "ویزا اور دستاویزات آفیسر", bio: "Handles protector, attestation and GAMCA medical coordination.", bioUr: "پروٹیکٹر، دستاویزات کی تصدیق اور گامکا میڈیکل کی ذمہ داری سنبھالتے ہیں۔", img: MEN[1] },
  ]);
}

/* ------------------------------------------------------------------ */
/* travel                                                               */
/* ------------------------------------------------------------------ */

async function seedTravel(db: Db, tenantId: string) {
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
    for (const [i, p] of pk.entries()) {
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
          departures: J([1, 2, 3].map((m) => new Date(Date.now() + m * 30 * 86_400_000).toISOString().slice(0, 10))),
          isFeatured: p.feat ?? false,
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

async function seedRealEstate(db: Db, tenantId: string, city: string) {
  const cu = cityInfo(city).ur;
  await seedServices(db, tenantId, [
    { name: "Buying & Selling", ur: "خرید و فروخت", summary: "Verified houses, plots and apartments with document checks and price negotiation.", summaryUr: "دستاویزات کی جانچ اور قیمت پر بات چیت کے ساتھ تصدیق شدہ گھر، پلاٹ اور اپارٹمنٹس۔", icon: "Home", img: IMG.realestate[0] },
    { name: "Rentals & Property Management", ur: "کرایہ داری اور پراپرٹی مینجمنٹ", summary: "Tenant screening, rent agreements and upkeep for owners in Pakistan and abroad.", summaryUr: "پاکستان اور بیرون ملک مالکان کے لیے کرایہ دار کی جانچ، کرایہ نامہ اور دیکھ بھال۔", icon: "KeyRound", img: IMG.realestate[5] },
    { name: "Property Valuation", ur: "پراپرٹی ویلیوایشن", summary: "Market-based valuation reports for sale, bank finance and inheritance.", summaryUr: "فروخت، بینک فنانس اور وراثت کے لیے مارکیٹ کے مطابق ویلیوایشن رپورٹس۔", priceFrom: 10000, icon: "Calculator", img: IMG.realestate[2] },
    { name: "Transfer & Legal Support", ur: "ٹرانسفر اور قانونی معاونت", summary: "Society transfer, FBR taxes, stamp duty and power of attorney handled end to end.", summaryUr: "سوسائٹی ٹرانسفر، ایف بی آر ٹیکس، اسٹامپ ڈیوٹی اور مختار نامہ شروع سے آخر تک۔", icon: "FileCheck", img: IMG.law[3] },
  ], "realestate");
  const agents = await seedTeam(db, tenantId, [
    { name: "Raja Tanveer Ahmed", nameUr: "راجہ تنویر احمد", role: "Senior Property Consultant", roleUr: "سینئر پراپرٹی کنسلٹنٹ", bio: `Specialises in houses and plots in ${city}'s DHA and Bahria Town.`, bioUr: `${cu} کے ڈی ایچ اے اور بحریہ ٹاؤن میں گھروں اور پلاٹوں کے ماہر۔`, specialties: ["DHA", "Bahria Town", "Plots"], img: MEN[7], phone: "+923001234567" },
    { name: "Farah Siddiqui", nameUr: "فرح صدیقی", role: "Rental & Apartments Specialist", roleUr: "کرایہ اور اپارٹمنٹس اسپیشلسٹ", bio: "Helps families find apartments and rentals near schools and offices.", bioUr: "خاندانوں کو اسکولوں اور دفاتر کے قریب اپارٹمنٹس اور کرائے کے گھر تلاش کرنے میں مدد دیتی ہیں۔", specialties: ["Apartments", "Rentals"], img: WOMEN[5], phone: "+923011234567" },
    { name: "Usman Khattak", nameUr: "عثمان خٹک", role: "Commercial Property Advisor", roleUr: "کمرشل پراپرٹی ایڈوائزر", bio: "Offices, shops and plazas in prime commercial areas.", bioUr: "اہم کمرشل علاقوں میں دفاتر، دکانیں اور پلازے۔", specialties: ["Commercial", "Offices"], img: MEN[0], phone: "+923021234567" },
  ]);
  if ((await db.property.count({ where: { tenantId } })) > 0) return;
  const existingAgents = agents.length ? agents : await db.teamMember.findMany({ where: { tenantId } });
  const agentId = (i: number) => existingAgents[i % existingAgents.length]?.id ?? null;
  const all = [
    { title: "1 Kanal Brand New House – DHA Phase 6", ur: "ایک کنال نیا گھر – ڈی ایچ اے فیز 6", purpose: "SALE", type: "HOUSE", price: 95_000_000, area: 20, unit: "MARLA", bed: 5, bath: 6, city: "Lahore", loc: "DHA Phase 6, Lahore", feat: true, a: 0 },
    { title: "10 Marla House – Bahria Town Sector C", ur: "10 مرلہ گھر – بحریہ ٹاؤن سیکٹر سی", purpose: "SALE", type: "HOUSE", price: 42_500_000, area: 10, unit: "MARLA", bed: 4, bath: 5, city: "Lahore", loc: "Bahria Town Sector C, Lahore", feat: true, a: 0 },
    { title: "5 Marla Plot – DHA Phase 9 Prism", ur: "5 مرلہ پلاٹ – ڈی ایچ اے فیز 9 پرزم", purpose: "SALE", type: "PLOT", price: 13_500_000, area: 5, unit: "MARLA", city: "Lahore", loc: "DHA Phase 9 Prism, Block K", a: 0 },
    { title: "2-Bed Apartment for Rent – Gulberg Heights", ur: "2 بیڈ اپارٹمنٹ کرایہ پر – گلبرگ", purpose: "RENT", type: "FLAT", price: 85_000, priceUnit: "MONTHLY", area: 1250, unit: "SQFT", bed: 2, bath: 2, city: "Lahore", loc: "Gulberg III, Lahore", a: 1 },
    { title: "3-Bed Apartment – Creek Vista, DHA Phase 8", ur: "3 بیڈ اپارٹمنٹ – کریک وسٹا، ڈی ایچ اے فیز 8", purpose: "SALE", type: "FLAT", price: 68_000_000, area: 2400, unit: "SQFT", bed: 3, bath: 4, city: "Karachi", loc: "Creek Vista, DHA Phase 8, Karachi", feat: true, a: 1 },
    { title: "500 Sq Yd Bungalow – Clifton Block 5", ur: "500 گز بنگلہ – کلفٹن بلاک 5", purpose: "SALE", type: "HOUSE", price: 185_000_000, area: 500, unit: "SQYD", bed: 6, bath: 7, city: "Karachi", loc: "Clifton Block 5, Karachi", a: 1 },
    { title: "Bahria Town Karachi Precinct 12 – 250 Sq Yd Plot", ur: "بحریہ ٹاؤن کراچی پریسنکٹ 12 – 250 گز پلاٹ", purpose: "SALE", type: "PLOT", price: 9_800_000, area: 250, unit: "SQYD", city: "Karachi", loc: "Precinct 12, Bahria Town Karachi", a: 1 },
    { title: "10 Marla House – DHA Phase 2", ur: "10 مرلہ گھر – ڈی ایچ اے فیز 2", purpose: "SALE", type: "HOUSE", price: 52_000_000, area: 10, unit: "MARLA", bed: 5, bath: 5, city: "Islamabad", loc: "DHA Phase 2, Islamabad", feat: true, a: 0 },
    { title: "1 Kanal Plot – Bahria Enclave Sector H", ur: "ایک کنال پلاٹ – بحریہ انکلیو سیکٹر ایچ", purpose: "SALE", type: "PLOT", price: 21_000_000, area: 1, unit: "KANAL", city: "Islamabad", loc: "Bahria Enclave, Islamabad", a: 0 },
    { title: "2-Bed Apartment for Rent – Gulberg Greens", ur: "2 بیڈ اپارٹمنٹ کرایہ پر – گلبرگ گرینز", purpose: "RENT", type: "FLAT", price: 95_000, priceUnit: "MONTHLY", area: 1100, unit: "SQFT", bed: 2, bath: 2, city: "Islamabad", loc: "Gulberg Greens, Islamabad", a: 1 },
    { title: "1 Kanal House for Rent – F-10/3", ur: "ایک کنال گھر کرایہ پر – ایف 10/3", purpose: "RENT", type: "HOUSE", price: 350_000, priceUnit: "MONTHLY", area: 20, unit: "MARLA", bed: 6, bath: 6, city: "Islamabad", loc: "F-10/3, Islamabad", a: 2 },
    { title: "Office Space 2,000 Sq Ft – Blue Area", ur: "آفس اسپیس 2,000 مربع فٹ – بلیو ایریا", purpose: "RENT", type: "COMMERCIAL", price: 400_000, priceUnit: "MONTHLY", area: 2000, unit: "SQFT", city: "Islamabad", loc: "Jinnah Avenue, Blue Area, Islamabad", feat: true, a: 2 },
    { title: "4 Kanal Farmhouse – Bedian Road", ur: "4 کنال فارم ہاؤس – بیدیاں روڈ", purpose: "SALE", type: "FARMHOUSE", price: 120_000_000, area: 4, unit: "KANAL", bed: 4, bath: 4, city: "Lahore", loc: "Bedian Road, Lahore", a: 0 },
  ];
  // the demo's own city first (and featured), then the rest
  const local = all.filter((p) => p.city === city);
  const props = local.length ? [...local.map((p) => ({ ...p, feat: true })), ...all.filter((p) => p.city !== city).map((p) => ({ ...p, feat: false }))] : all;
  for (const [i, p] of props.entries()) {
    await db.property.create({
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
            `${p.ur}۔ بہترین لوکیشن۔ ${p.type === "PLOT" ? "قبضہ دستیاب، تمام واجبات ادا، سرمایہ کاری کے لیے بہترین۔" : "اچھی حالت، جدید فٹنگز، گیس، بجلی اور پانی دستیاب۔ وزٹ کے لیے ہم سے رابطہ کریں۔"}`,
          ),
        ),
        features: p.type === "PLOT" ? ["Corner", "Possession", "Near park"] : ["Parking", "Servant quarter", "Backup generator", "Near mosque & school"],
        images: [u(IMG.realestate[i % IMG.realestate.length]), u(IMG.realestate[(i + 3) % IMG.realestate.length]), u(IMG.realestate[(i + 6) % IMG.realestate.length])],
        agentId: agentId(p.a),
        isFeatured: p.feat ?? false,
        sortOrder: i,
      },
    });
  }
}

/* ------------------------------------------------------------------ */
/* gym                                                                  */
/* ------------------------------------------------------------------ */

async function seedGym(db: Db, tenantId: string, profile: Profile) {
  const yoga = profile.gym === "yoga";
  const women = profile.gym === "women";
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
  const team: TeamSeed[] = yoga
    ? [
        { name: "Ayesha Siddiqui", nameUr: "عائشہ صدیقی", role: "Lead Yoga Teacher", roleUr: "لیڈ یوگا ٹیچر", bio: "500-hour certified Hatha and Vinyasa teacher with 10 years of practice.", bioUr: "500 گھنٹے کی سند یافتہ ہٹھا اور وِنیاسا ٹیچر، 10 سال کی مشق۔", specialties: ["Hatha", "Vinyasa"], img: WOMEN[2] },
        { name: "Omar Farooq", nameUr: "عمر فاروق", role: "Pilates & Mobility", roleUr: "پیلاٹیز اور موبلٹی", bio: "Physiotherapist-turned-Pilates coach focused on posture and back care.", bioUr: "فزیو تھراپسٹ سے پیلاٹیز کوچ بنے، پوسچر اور کمر کی دیکھ بھال پر توجہ۔", specialties: ["Pilates", "Back care"], img: MEN[1] },
        sadia,
        nutritionist,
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
          hira,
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
          ["Meditation & Breathwork", "مراقبہ اور سانس کی مشق", 5, "19:00", "19:45", 0, "Beginner"],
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
          { name: "Private Yoga Session", ur: "پرائیویٹ یوگا سیشن", summary: "One-on-one session planned around your body, goals and schedule.", summaryUr: "آپ کے جسم، اہداف اور وقت کے مطابق ون آن ون سیشن۔", priceFrom: 4000, priceNote: "per session", icon: "Flower2", img: T.yoga[3] },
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
  const corporateFirst = ["Corporate & SECP Compliance", "Taxation & FBR Matters", "Overseas Pakistanis Services", "Property & Civil Litigation", "Family Law", "Criminal Defence"];
  await seedServices(
    db,
    tenantId,
    profile.law === "corporate"
      ? corporateFirst.map((n, i) => ({ ...services.find((sv) => sv.name === n)!, featured: i < 3 }))
      : services,
    "law",
  );
  if (profile.law === "solo") {
    // single-advocate practice (law-06): one lawyer, matching the "Advocate High Court" hero
    await seedTeam(db, tenantId, [
      { name: "Adv. Ahmed Raza", nameUr: "ایڈووکیٹ احمد رضا", role: "Advocate High Court", roleUr: "ایڈووکیٹ ہائی کورٹ", bio: "LLB (Punjab University), 15 years of practice in civil, family and criminal matters before the Lahore High Court and the Faisalabad district courts.", bioUr: "ایل ایل بی (پنجاب یونیورسٹی)، لاہور ہائی کورٹ اور فیصل آباد کی ضلعی عدالتوں میں دیوانی، خاندانی اور فوجداری مقدمات میں 15 سالہ پریکٹس۔", specialties: ["Civil", "Family", "Criminal", "Property"], img: MEN[1] },
    ]);
    return;
  }
  // six advocates, matching the "6 Advocates" stat of the law pack
  await seedTeam(db, tenantId, [
    { name: "Barrister Ahmed Raza Kasuri", nameUr: "بیرسٹر احمد رضا قصوری", role: "Senior Partner, Advocate Supreme Court", roleUr: "سینئر پارٹنر، ایڈووکیٹ سپریم کورٹ", bio: "Barrister-at-Law (Lincoln's Inn), 25 years of constitutional and civil practice.", bioUr: "بیرسٹر ایٹ لاء (لنکنز اِن)، آئینی اور دیوانی مقدمات میں 25 سالہ تجربہ۔", specialties: ["Constitutional", "Civil", "Supreme Court"], img: MEN[7] },
    { name: "Advocate Sadia Nawaz", nameUr: "ایڈووکیٹ سعدیہ نواز", role: "Partner – Family Law", roleUr: "پارٹنر – فیملی لاء", bio: "Leads the family law practice; known for sensitive handling of custody matters.", bioUr: "فیملی لاء شعبے کی سربراہ؛ حوالگی کے مقدمات میں حساس اور ہمدردانہ طریقہ کار کے لیے مشہور۔", specialties: ["Family law", "Custody", "Khula"], img: WOMEN[1] },
    { name: "Advocate Kamran Sheikh", nameUr: "ایڈووکیٹ کامران شیخ", role: "Criminal Litigation", roleUr: "فوجداری مقدمات", bio: "Handles bail and trial matters in the High Court and sessions courts.", bioUr: "ہائی کورٹ اور سیشن عدالتوں میں ضمانت اور ٹرائل کے مقدمات دیکھتے ہیں۔", specialties: ["Criminal", "Bail", "Trial"], img: MEN[4] },
    { name: "Advocate Zainab Mir", nameUr: "ایڈووکیٹ زینب میر", role: "Corporate & Tax", roleUr: "کارپوریٹ اور ٹیکس", bio: "LLM (Corporate Law), advises startups and SMEs on compliance and tax.", bioUr: "ایل ایل ایم (کارپوریٹ لاء)، اسٹارٹ اپس اور چھوٹے کاروباروں کو کمپلائنس اور ٹیکس پر مشورہ دیتی ہیں۔", specialties: ["Corporate", "SECP", "Tax"], img: WOMEN[3] },
    { name: "Advocate Hamza Butt", nameUr: "ایڈووکیٹ حمزہ بٹ", role: "Associate – Property & Civil", roleUr: "ایسوسی ایٹ – پراپرٹی اور دیوانی", bio: "Drafts and argues partition, possession and injunction suits.", bioUr: "تقسیم، قبضے اور حکم امتناعی کے دعوے تیار کرتے اور ان کی پیروی کرتے ہیں۔", specialties: ["Property", "Civil"], img: MEN[1] },
    { name: "Advocate Mehwish Anjum", nameUr: "ایڈووکیٹ مہوش انجم", role: "Associate – Overseas & Inheritance", roleUr: "ایسوسی ایٹ – اوورسیز اور وراثت", bio: "Handles succession certificates and powers of attorney for overseas clients.", bioUr: "بیرون ملک موکلین کے لیے وراثت سرٹیفکیٹ اور مختار نامے کے معاملات دیکھتی ہیں۔", specialties: ["Inheritance", "Overseas"], img: WOMEN[0] },
  ]);
}

/* ------------------------------------------------------------------ */
/* printing                                                             */
/* ------------------------------------------------------------------ */

async function seedPrinting(db: Db, tenantId: string) {
  const tiers = (base: number) => [
    { qty: 100, price: base },
    { qty: 500, price: Math.round(base * 3.5) },
    { qty: 1000, price: Math.round(base * 6) },
  ];
  await seedServices(db, tenantId, [
    { name: "Business Cards", ur: "بزنس کارڈز", summary: "Matte, glossy, spot-UV and textured cards on 300–400gsm art card.", summaryUr: "300 سے 400 جی ایس ایم آرٹ کارڈ پر میٹ، گلوسی، اسپاٹ یو وی اور ٹیکسچرڈ کارڈز۔", priceFrom: 1200, priceNote: "per 100 cards", features: tiers(1200), icon: "CreditCard", img: "1718670013921-2f144aba173a" },
    { name: "Flyers & Brochures", ur: "فلائرز اور بروشرز", summary: "A5/A4 flyers and tri-fold brochures, single or double sided, full colour.", summaryUr: "A5/A4 فلائرز اور ٹرائی فولڈ بروشرز، یک طرفہ یا دو طرفہ، مکمل رنگین۔", priceFrom: 2500, priceNote: "per 100 A5", features: tiers(2500), icon: "FileText", img: "1695634621121-691d54259d37" },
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
 * Reviewers: each name is paired with a portrait of the same gender, and the first photos are ones the team
 * seeds do not use (a customer should not wear a trainer's or a lawyer's face). The dark, wide W2 portrait is
 * not used: cropped to a small circle it read as a man next to "Fatima Noor".
 */
const REVIEWERS: Record<Gender, { names: LocalizedString[]; photos: string[] }> = {
  m: { names: [ls("Bilal Hussain", "بلال حسین"), ls("Usman Tariq", "عثمان طارق"), ls("Hamza Sheikh", "حمزہ شیخ"), ls("Imran Qureshi", "عمران قریشی"), ls("Ahmed Raza", "احمد رضا")], photos: ["1492562080023-ab3db95bfbce", MEN[3], MEN[8], "1633332755192-727a05c4013d", MEN[6]] },
  f: { names: [ls("Fatima Noor", "فاطمہ نور"), ls("Ayesha Khan", "عائشہ خان"), ls("Sana Javed", "ثنا جاوید"), ls("Maryam Iqbal", "مریم اقبال"), ls("Hina Aslam", "حنا اسلم")], photos: ["1488426862026-3ee34a7d66df", WOMEN[6], WOMEN[7], WOMEN[5], "1554151228-14d9def656e4"] },
};
/** Small square avatar cropped on the face (review cards show it at 40–64 px). */
const avatar = (id: string) => `https://images.unsplash.com/photo-${id}?w=160&h=160&q=80&auto=format&fit=crop&crop=faces`;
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
    ["The best chicken tikka pizza in town, delivered hot within 30 minutes.", "شہر کا بہترین چکن تکہ پیزا، 30 منٹ میں گرم گرم ڈیلیور ہوا۔", "m"],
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

type Faq = [q: string, qUr: string, a: string, aUr: string];

function faqsFor(key: CategoryKey, city: string, profile: Profile): Faq[] {
  const c = cityInfo(city);
  const cu = c.ur;
  const ecom = (last: Faq): Faq[] => [
    ["Do you offer cash on delivery?", "کیا آپ کیش آن ڈیلیوری کی سہولت دیتے ہیں؟", "Yes, cash on delivery is available across Pakistan. You can also pay by bank transfer, JazzCash or EasyPaisa.", "جی ہاں، پورے پاکستان میں کیش آن ڈیلیوری دستیاب ہے۔ آپ بینک ٹرانسفر، جاز کیش یا ایزی پیسہ سے بھی ادائیگی کر سکتے ہیں۔"],
    ["How long does delivery take?", "ڈیلیوری میں کتنا وقت لگتا ہے؟", `1-2 working days within ${city} and 2-4 working days for the rest of Pakistan.`, `${cu} میں 1 سے 2 ورکنگ دن اور باقی پاکستان میں 2 سے 4 ورکنگ دن۔`],
    key === "medical"
      ? ["Can I return medicines?", "کیا دوائیں واپس ہو سکتی ہیں؟", "Sealed devices can be exchanged within 7 days. For safety, medicines cannot be returned once delivered unless we sent the wrong item.", "سیل بند آلات 7 دن کے اندر تبدیل ہو سکتے ہیں۔ حفاظت کی خاطر ڈیلیور شدہ دوائیں واپس نہیں ہوتیں، سوائے اس کے کہ ہم نے غلط چیز بھیجی ہو۔"]
      : ["Can I exchange or return an item?", "کیا میں کوئی چیز تبدیل یا واپس کر سکتا ہوں؟", "Unused items in their original packaging can be exchanged within 7 days of delivery.", "غیر استعمال شدہ اشیاء اصل پیکنگ میں ڈیلیوری کے 7 دن کے اندر تبدیل کی جا سکتی ہیں۔"],
    ["How do I track my order?", "آرڈر کیسے ٹریک کروں؟", "Enter the order number from your confirmation message and your phone number on the Track Order page.", "ٹریک آرڈر پیج پر تصدیقی میسج والا آرڈر نمبر اور اپنا فون نمبر درج کریں۔"],
    last,
  ];
  const genuine: Faq = ["Are the products genuine?", "کیا مصنوعات اصلی ہیں؟", "Yes. We source directly from brands and authorised distributors, and every item is checked before dispatch.", "جی ہاں۔ ہم براہ راست برانڈز اور مجاز ڈسٹری بیوٹرز سے خریدتے ہیں، اور ہر چیز روانگی سے پہلے چیک کی جاتی ہے۔"];
  const restaurant = (special: Faq): Faq[] => [
    ["Which areas do you deliver to?", "آپ کن علاقوں میں ڈیلیوری کرتے ہیں؟", `${c.zones.map(([n]) => n).join(", ")} and nearby areas of ${city}. The delivery fee depends on the zone.`, `${c.zones.map(([, n]) => n).join("، ")} اور ${cu} کے قریبی علاقے۔ ڈیلیوری فیس علاقے کے حساب سے ہے۔`],
    ["What is the minimum order for delivery?", "ڈیلیوری کے لیے کم از کم آرڈر کتنا ہے؟", "Rs 500 for nearby zones and Rs 800 for farther zones.", "قریبی علاقوں کے لیے کم از کم آرڈر 500 روپے اور دور کے علاقوں کے لیے 800 روپے ہے۔"],
    ["Can I pay online?", "کیا آن لائن ادائیگی ممکن ہے؟", "We accept cash on delivery, and card or cash at the counter for pickup orders.", "ہم کیش آن ڈیلیوری قبول کرتے ہیں، اور پک اپ آرڈرز کے لیے کاؤنٹر پر کارڈ یا نقد ادائیگی۔"],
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
      return [
        ["How do I book a consultation?", "مشاورت کیسے بک کروں؟", "Use the consultation form or WhatsApp us. We confirm a time within one working day, at the office or by video call.", "مشاورت فارم استعمال کریں یا واٹس ایپ کریں۔ ہم ایک ورکنگ دن کے اندر دفتر یا ویڈیو کال پر وقت طے کر دیتے ہیں۔"],
        ["What are your consultation fees?", "مشاورت کی فیس کتنی ہے؟", "The first 15-minute call is free. Detailed consultations and case fees are quoted in writing before any work starts.", "پہلی 15 منٹ کی کال مفت ہے۔ تفصیلی مشاورت اور مقدمے کی فیس کام شروع ہونے سے پہلے تحریری طور پر بتائی جاتی ہے۔"],
        ["Is my information kept confidential?", "کیا میری معلومات راز میں رہیں گی؟", "Yes. Everything you share is protected by advocate–client privilege.", "جی ہاں۔ آپ کی ہر بات وکیل اور موکل کے درمیان رازداری کے اصول کے تحت محفوظ رہتی ہے۔"],
        ["Do you help overseas Pakistanis?", "کیا آپ بیرون ملک پاکستانیوں کی مدد کرتے ہیں؟", "Yes. Powers of attorney, inheritance and property matters are handled remotely, with updates on WhatsApp and email.", "جی ہاں۔ مختار نامہ، وراثت اور جائیداد کے معاملات دور رہتے ہوئے نمٹائے جاتے ہیں اور واٹس ایپ و ای میل پر اپڈیٹس دی جاتی ہیں۔"],
        ["Which courts do you appear in?", "آپ کن عدالتوں میں پیش ہوتے ہیں؟", "Family, civil and sessions courts, the High Court, and tax tribunals such as the ATIR.", "فیملی، سول اور سیشن عدالتیں، ہائی کورٹ، اور اے ٹی آئی آر جیسے ٹیکس ٹربیونلز۔"],
      ];
    case "printing":
      return [
        ["How long does printing take?", "پرنٹنگ میں کتنا وقت لگتا ہے؟", "Digital jobs such as business cards and flyers are ready in 1–2 working days. Offset, packaging and wedding cards take 5–7 days.", "بزنس کارڈز اور فلائرز جیسے ڈیجیٹل کام 1 سے 2 ورکنگ دن میں تیار ہو جاتے ہیں۔ آفسیٹ، پیکیجنگ اور شادی کارڈز میں 5 سے 7 دن لگتے ہیں۔"],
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

const PROFILES: Record<string, Profile> = {
  "bakery-02": { pool: ["1509440159596-0249088772ff", "1586765501019-cbe3973ef8fa", "1549931319-a545dcf3bc73", "1598373182308-3270495d2f58", "1555507036-ab1f4038808a"] },
  "bakery-04": { pool: [MITHAI.box, MITHAI.ladoo, MITHAI.jamun, MITHAI.samosa, MITHAI.samosaPlatter, "1558961363-fa8fdf82db35"], hero: "mithai", menu: "mithai" },
  "bakery-03": { menu: "cakes", pool: ["1606983340126-99ab4feaa64a", "1635117492718-695a17a5977a", "1602351447937-745cb720612f", "1606890737304-57a1ca8a5b62", "1486427944299-d1955d23e34d"] },
  "bakery-05": { pool: ["1555507036-ab1f4038808a", "1498099916438-d96f52d0c7ff", "1713152752939-07f9975301ea", "1486427944299-d1955d23e34d"] },
  "clothing-01": { pool: ["1747847471517-952a3eb93a89", "1705920824583-0e783235394d", "1701252072712-e939599623f2", "1597983073493-88cd35cf93b0", "1733731402869-57e0cce24aea", "1583391733956-3750e0ff4e8b"] },
  "clothing-03": { pool: ["1705920824583-0e783235394d", "1597983073493-88cd35cf93b0", "1583391733956-3750e0ff4e8b", "1701252072712-e939599623f2", "1747847471517-952a3eb93a89", "1733731402869-57e0cce24aea"] },
  "clothing-02": { pool: ["1489987707025-afc232f7ea0f", "1521572163474-6864f9cf17ab", "1515886657613-9f3515b0c78f", "1539533018447-63fcce2678e3"] },
  "blades-02": { pool: T.swords },
  "blades-03": { pool: [...T.hunting, ...T.forge], catalogue: OUTDOOR_KNIFE_CATALOGUE },
  "blades-04": { pool: T.chefKnives, catalogue: KITCHEN_KNIFE_CATALOGUE },
  "electronics-02": { pool: [...T.gaming, "1606144042614-b2417e99c4e3", "1587202372775-e229f172b9d7", "1598550476439-6847785fcea6", "1616588589676-62b3bd4ff6d2"], catalogue: GAMING_CATALOGUE },
  "electronics-03": { pool: [...T.appliances, "1626806787461-102c1bfaaea1", "1571175443880-49e1d25b2bc5", ...T.solar], catalogue: APPLIANCE_CATALOGUE },
  "shoes-02": { pool: ["1614253429340-98120bd6d753", "1449505278894-297fdb3edbc1", "1614252235316-8c857d38b5f4", "1533867617858-e7b97e060509", "1520639888713-7851133b1ed0", "1605812860427-4024433a70fd", "1603487742131-4160ec999306", "1531310197839-ccf54634509e"] },
  "sports-02": { pool: [...T.gym, "1576678927484-cc907957088c", "1598289431512-b97b0917affc", "1599058917212-d750089bc07e"], catalogue: FITNESS_CATALOGUE, reviews: FITNESS_REVIEWS },
  "sports-03": { pool: KIDS_SPORTS_CATALOGUE.pool, catalogue: KIDS_SPORTS_CATALOGUE, reviews: KIDS_SPORTS_REVIEWS },
  "sports-04": { pool: [...T.outdoor, ...T.north.slice(0, 3)], catalogue: OUTDOOR_CATALOGUE, reviews: OUTDOOR_REVIEWS },
  "sports-05": { pool: [...T.rackets, "1489987707025-afc232f7ea0f", "1521572163474-6864f9cf17ab", "1600185365926-3a2ce3cdb9eb", "1542291026-7eec264c27ff"], catalogue: RACKET_CATALOGUE, reviews: RACKET_REVIEWS },
  "gym-03": { pool: T.yoga, gym: "yoga", reviews: YOGA_REVIEWS, people: "women" },
  "gym-04": { pool: ["1517836357463-d25dfeac3438", "1549060279-7e168fcee0c2", "1534438327276-14e5300c3a48"] },
  "gym-05": { pool: T.ladiesGym, gym: "women", reviews: WOMEN_GYM_REVIEWS, people: "women" },
  "law-04": { law: "corporate" },
  "law-06": { law: "solo", people: "men" },
  "printing-04": { pool: T.banner },
  "recruiting-03": { services: "office" },
  "recruiting-04": { pool: T.labour },
  "recruiting-05": { pool: T.health, jobs: MEDICAL_JOBS, reviews: MEDICAL_RECRUIT_REVIEWS },
  "recruiting-06": { pool: [T.interview[3], T.interview[4], "1552664730-d307ca884978"] },
  "recruiting-08": { pool: T.hospitality, jobs: HOSPITALITY_JOBS, reviews: HOSPITALITY_REVIEWS },
  "recruiting-09": { pool: T.it, jobs: IT_JOBS, reviews: IT_REVIEWS, services: "it" },
  "recruiting-10": { pool: T.interview },
  "travel-01": { hero: "hunza" },
  "travel-02": { hero: "umrah", pool: T.umrah },
  "travel-03": { hero: "hunza", pool: T.north },
  "travel-04": { hero: "flight" },
  "travel-05": { hero: "maldives", pool: [...T.beach, ...T.turkey, ...T.dubai, ...T.malaysia] },
  "travel-06": { hero: "hunza" },
  "travel-07": { hero: "dubai", pool: [...T.dubai, ...T.turkey, ...T.baku] },
  "travel-08": { hero: "visa passport", pool: [...T.visa, ...T.flight] },
  "travel-09": { hero: "istanbul" },
  "travel-10": { hero: "flight corporate", pool: [...T.flight, ...T.dubai] },
};
const profileFor = (templateId?: string): Profile => (templateId ? (PROFILES[templateId] ?? {}) : {});

/* ------------------------------------------------------------------ */
/* shared content for every category                                    */
/* ------------------------------------------------------------------ */

const CITY_ROTATION = ["Lahore", "Karachi", "Islamabad", "Faisalabad", "Rawalpindi", "Multan", "Peshawar", "Sialkot"];

async function seedShared(db: Db, tenantId: string, key: CategoryKey, city: string, profile: Profile, albums: string[]) {
  const pool = [...new Set([...(profile.pool ?? []), ...poolFor(key)])];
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
    // w=600: the grid shows them as thumbnails.
    const photos = [...new Set([...pool, ...(TOPICS[key] ?? []).flatMap(([, ids]) => ids)])];
    // up to 8 per album, fewer when the photos would otherwise repeat (min 4 per album)
    const per = Math.min(8, Math.max(4, Math.floor(photos.length / albums.length)));
    await db.galleryItem.createMany({
      data: albums.flatMap((album, a) => Array.from({ length: per }, (_, i) => ({ tenantId, imageUrl: u(photos[(a * per + i) % photos.length], 600), caption: J(ls(`Gallery ${i + 1}`, `گیلری ${i + 1}`)), album, sortOrder: i }))),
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
      await seedTravel(db, tenantId);
      break;
    case "realestate":
      await seedRealEstate(db, tenantId, city);
      break;
    case "gym":
      await seedGym(db, tenantId, profile);
      break;
    case "law":
      await seedLaw(db, tenantId, profile);
      break;
    case "printing":
      await seedPrinting(db, tenantId);
      break;
  }
  await seedShared(db, tenantId, categoryKey, city, profile, albums);
}

/**
 * Demo tenants only: delete everything `seedCategoryData` (and the inbox seed's orders / bookings /
 * applications, which point at that content) created, so the next seed writes the current version.
 * Leads, reservations, customers, pages, prescriptions and settings are kept.
 */
export async function resetDemoContent(db: Db, tenantId: string): Promise<void> {
  const where = { tenantId };
  await db.order.deleteMany({ where });
  await db.foodOrder.deleteMany({ where });
  await db.application.deleteMany({ where });
  await db.booking.deleteMany({ where });
  await db.product.deleteMany({ where });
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
/** Photos this seed wrote into sections (templates ship no Unsplash URLs of their own). */
const isSeedPhoto = (v: unknown) => typeof v === "string" && v.startsWith("https://images.unsplash.com/photo-");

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
 * a photo is not repeated within the site while unused ones remain. Values somebody already set are never
 * touched, so re-running the seed is safe; with `refresh` the photos a previous seed wrote are chosen again.
 * `offset` varies the photos between templates of a category.
 */
export async function fillDemoSectionImages(
  db: Db,
  tenantId: string,
  categoryKey: CategoryKey,
  sections: { key: string; fields: SectionField[] }[],
  offset = 0,
  opts: { templateId?: string; refresh?: boolean } = {},
): Promise<number> {
  const profile = profileFor(opts.templateId);
  const pool = [...new Set([...(profile.pool ?? []), ...poolFor(categoryKey)])];
  const people = profile.people === "women" ? WOMEN : profile.people === "men" ? MEN : PEOPLE;
  const topics = TOPICS[categoryKey] ?? [];
  const used = new Set<string>();
  let n = profile.pool ? 0 : offset * 2;
  let p = offset;
  let filled = 0;

  const unused = (list: string[], start: number) => {
    for (let k = 0; k < list.length; k++) {
      const id = list[(start + k) % list.length];
      if (!used.has(id)) return id;
    }
    return undefined;
  };
  const pick = (sectionKey: string, fieldKey: string, context: string, wide: boolean) => {
    if (PERSON_KEY.test(fieldKey)) return u(people[p++ % people.length], wide ? 1600 : 900);
    // The hero follows the template's own topic (profile) or pool: its copy is pack-wide and names every
    // service ("Umrah, tours and tickets"), so matching it would give every template of a category the same hero.
    const hero = sectionKey === "hero";
    const ctx = hero ? (profile.hero ?? "") : `${sectionKey} ${fieldKey} ${context}`;
    const topic = ctx ? topics.find(([re]) => re.test(ctx))?.[1] : undefined;
    // an unused topic photo, else an unused pool photo, else (everything shown once) repeat
    const start = n++;
    const id = topic ? (unused(topic, 0) ?? topic[start % topic.length]) : (unused(pool, start) ?? pool[start % pool.length]);
    used.add(id);
    return u(id, wide ? 1600 : 900);
  };
  const empty = (v: unknown) => typeof v !== "string" || !v.trim() || (opts.refresh === true && isSeedPhoto(v));
  const walk = (sectionKey: string, fields: SectionField[], data: Record<string, unknown>, top: boolean) => {
    const context = contextOf(data);
    for (const f of fields) {
      const v = data[f.key];
      if (f.type === "image" && empty(v)) {
        data[f.key] = pick(sectionKey, f.key, context, top);
        filled++;
      } else if (f.type === "images" && (!Array.isArray(v) || v.length === 0 || (opts.refresh === true && v.every(isSeedPhoto)))) {
        data[f.key] = Array.from({ length: Math.min(f.max ?? 3, 3) }, () => pick(sectionKey, f.key, context, top));
        filled++;
      } else if (f.fields && Array.isArray(v) && !/logo/i.test(f.key)) {
        // (brand logo slots stay empty: the brands strip then shows the brand names instead of random photos)
        for (const item of v) if (item && typeof item === "object") walk(sectionKey, f.fields, item as Record<string, unknown>, false);
      }
    }
  };

  const rows = await db.siteSection.findMany({ where: { tenantId }, select: { id: true, key: true, data: true } });
  // hero first, so it gets the best topic photo and later sections avoid repeating it
  rows.sort((a, b) => Number(b.key === "hero") - Number(a.key === "hero"));
  // photos already in the sections stay, and are not repeated (on a refresh they are all re-chosen)
  if (!opts.refresh) for (const row of rows) for (const m of JSON.stringify(row.data ?? {}).matchAll(/images\.unsplash\.com\/photo-([0-9a-f-]+)/g)) used.add(m[1]);
  for (const row of rows) {
    const def = sections.find((s) => s.key === row.key);
    if (!def || !row.data || typeof row.data !== "object" || Array.isArray(row.data)) continue;
    const data = structuredClone(row.data) as Record<string, unknown>;
    const before = filled;
    walk(row.key, def.fields, data, true);
    if (filled > before) await db.siteSection.update({ where: { id: row.id }, data: { data: J(data) } });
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
