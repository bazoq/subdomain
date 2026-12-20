/**
 * blades-01 "Damascus Forge" demo catalogue (blades-01 production program, workstream F): a sword / knife /
 * accessory category tree, 38 products with specs (admin preset keys), stock, variants and the payment rules of
 * src/modules/ecommerce/quote.ts (made to order with PERCENT / FIXED / FULL advances; COD off on the high-value
 * in-stock swords), plus the store's reviews and FAQ. Made-to-order pieces keep codAllowed: their advance already
 * rules out paying everything on delivery, and the balance is the cash-on-delivery part (codAllowed=false would make
 * the whole order prepaid and the 40% / Rs 15,000 advances meaningless). Every photo id was checked against a thumbnail: the
 * photo shows the item named (see docs/work-log/blades-01-production/design.md, "Photo verification").
 */
import type { EcommerceSeed, Faq, ProductReviewSeed, ProductSeed, Review } from "./demo-data";

type Pair = { en: string; ur: string };
const v = (en: string, ur: string): Pair => ({ en, ur });

/** Admin spec preset keys (src/modules/ecommerce/admin-helpers.ts BLADE_SPEC_PRESETS), in the admin's order. */
type BladeSpecs = Partial<Record<"Blade length" | "Overall length" | "Blade steel" | "Hardness (HRC)" | "Handle material" | "Weight" | "Sheath included" | "Origin" | "Material" | "Length" | "Turnaround", Pair | string>>;

const WAZIRABAD = v("Wazirabad, Pakistan", "وزیرآباد، پاکستان");
const DAMASCUS = v("Damascus (1095 + 15N20), about 200 layers", "دمشقی (1095 + 15N20)، تقریباً 200 تہیں");
const STEEL_1095 = v("1095 high-carbon steel", "1095 ہائی کاربن اسٹیل");
const SPRING_5160 = v("5160 spring steel", "5160 اسپرنگ اسٹیل");
const BLUNT_STAINLESS = v("Stainless steel, unsharpened", "اسٹین لیس اسٹیل، بغیر دھار");
const LEATHER_SHEATH = v("Yes, leather", "ہاں، چمڑے کا");
const GIFT_BOX = v("No (gift box included)", "نہیں (گفٹ باکس ساتھ ہے)");
const cm = (n: string) => v(`${n} cm`, `${n} سینٹی میٹر`);
const kg = (n: string) => v(`${n} kg`, `${n} کلو`);
/** Rockwell hardness reads the same in both languages ({ en, ur } so the seed does not look it up as a label). */
const hrc = (range: string) => v(range, range);

const specs = (s: BladeSpecs) => ({ specs: s });

/** Category indexes (parents first: a child's `parent` is the index of a category created before it). */
const C = {
  swords: 0,
  knives: 1,
  accessories: 2,
  katana: 3,
  wakizashi: 4,
  talwar: 5,
  shamshir: 6,
  medieval: 7,
  decorative: 8,
  kitchen: 9,
  hunting: 10,
  folding: 11,
  khukri: 12,
  daggers: 13,
  sheaths: 14,
  display: 15,
  care: 16,
  gifts: 17,
} as const;

const products: ProductSeed[] = [
  /* ---------- Swords › Katana ---------- */
  {
    name: "Clay-Tempered Katana – 1095 Carbon Steel",
    ur: "مٹی سے ٹیمپر کی گئی کٹانا – 1095 کاربن اسٹیل",
    price: 42000,
    compare: 48000,
    cat: C.katana,
    imgs: ["1689493720779-f762ab7bb5ae", "1689493720756-af73e2b3ddbd"],
    featured: true,
    tags: ["bestseller"],
    cod: false,
    variants: [
      { options: { "Handle wrap": "Black cotton" }, stock: 4 },
      { options: { "Handle wrap": "Red silk" }, price: 45000, stock: 2 },
    ],
    short: ["Clay-tempered 1095 blade with a real hamon, 71 cm, in a lacquered saya.", "اصلی ہامون والا مٹی سے ٹیمپر 1095 بلیڈ، 71 سینٹی میٹر، لاکھ والی نیام میں۔"],
    desc: [
      "Forged from 1095 high-carbon steel and clay-tempered by hand, so the edge is hard while the spine stays springy. The hamon line is real, not etched, and every blade's pattern is different. Full tang with two bamboo mekugi pegs, a ray-skin handle and a lacquered wooden saya. It is sharp on delivery, so it ships with a blade guard and a care card.",
      "1095 ہائی کاربن اسٹیل سے ڈھالی گئی اور ہاتھ سے مٹی لگا کر ٹیمپر کی گئی، اس لیے دھار سخت اور پشت لچکدار رہتی ہے۔ ہامون کی لکیر اصلی ہے، تیزاب سے بنائی ہوئی نہیں، اور ہر بلیڈ کا نقش الگ ہوتا ہے۔ فل ٹینگ، بانس کی دو میکوگی کیلیں، رے اسکن کا دستہ اور لاکھ والی لکڑی کی نیام۔ ڈیلیوری پر دھار تیز ہوتی ہے، اس لیے بلیڈ گارڈ اور دیکھ بھال کے کارڈ کے ساتھ بھیجی جاتی ہے۔",
    ],
    attributes: specs({
      "Blade length": cm("71"),
      "Overall length": cm("103"),
      "Blade steel": v("1095 high-carbon, clay-tempered", "1095 ہائی کاربن، مٹی سے ٹیمپر"),
      "Hardness (HRC)": hrc("58–60"),
      "Handle material": v("Ray skin, cotton or silk wrap", "رے اسکن، سوتی یا ریشمی لپیٹ"),
      Weight: kg("1.1"),
      "Sheath included": v("Yes, lacquered wooden saya", "ہاں، لاکھ والی لکڑی کی نیام"),
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Folded Damascus Katana – Black Saya",
    ur: "فولڈڈ دمشقی کٹانا – سیاہ نیام",
    price: 55000,
    cat: C.katana,
    imgs: ["1671015522549-e7aa41ded44f"],
    stock: 2,
    tags: ["new"],
    cod: false,
    short: ["Folded Damascus blade with a visible grain, black saya and an iron tsuba.", "نمایاں دانے دار نقش والا فولڈڈ دمشقی بلیڈ، سیاہ نیام اور لوہے کا سوبا۔"],
    desc: [
      "The blade is folded from 1095 and 15N20 steel into about 200 layers, then etched to bring out the grain. It is differentially hardened, sharpened by hand and mounted with a hand-filed iron tsuba. The black lacquered saya is finished with a horn tip. Two pieces are in stock; more are forged in small batches.",
      "بلیڈ 1095 اور 15N20 اسٹیل کو تقریباً 200 تہوں میں فولڈ کر کے بنایا گیا ہے، پھر نقش ابھارنے کے لیے ایچ کیا گیا۔ اسے حصوں میں الگ الگ سختی دی گئی، ہاتھ سے دھار لگائی گئی اور ہاتھ سے ریتے گئے لوہے کے سوبا کے ساتھ جوڑا گیا۔ سیاہ لاکھ والی نیام کے سرے پر سینگ لگا ہے۔ اسٹاک میں دو عدد ہیں؛ مزید چھوٹی کھیپوں میں ڈھالی جاتی ہیں۔",
    ],
    attributes: specs({
      "Blade length": cm("70"),
      "Overall length": cm("102"),
      "Blade steel": DAMASCUS,
      "Hardness (HRC)": hrc("57–59"),
      "Handle material": v("Ray skin, black cotton wrap", "رے اسکن، سیاہ سوتی لپیٹ"),
      Weight: kg("1.2"),
      "Sheath included": v("Yes, black lacquered saya", "ہاں، سیاہ لاکھ والی نیام"),
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Custom Katana – Made to Order",
    ur: "کسٹم کٹانا – آرڈر پر تیار",
    price: 85000,
    cat: C.katana,
    imgs: ["1795330112975-aca0b48c1253"],
    featured: true,
    mto: { days: 21, advance: "PERCENT", value: 40 },
    variants: [{ options: { Steel: "1095 clay-tempered" } }, { options: { Steel: "Folded Damascus" }, price: 98000 }],
    short: ["Your choice of steel, wrap colour and engraving, forged in about 21 days.", "اسٹیل، دستے کی لپیٹ کا رنگ اور کندہ کاری آپ کی پسند سے، تقریباً 21 دن میں تیار۔"],
    desc: [
      "Choose the steel, the blade length (68–74 cm), the tsuka-ito colour and a name engraved on the habaki. We send a sketch on WhatsApp before forging starts, and photos while the blade is polished. It takes about 21 days to make: you pay a 40% advance when you order and the balance on delivery. Shown on a stand, which is sold separately.",
      "اسٹیل، بلیڈ کی لمبائی (68 سے 74 سینٹی میٹر)، دستے کی لپیٹ کا رنگ اور ہاباکی پر کندہ نام آپ خود چنیں۔ ڈھلائی شروع ہونے سے پہلے ہم واٹس ایپ پر خاکہ بھیجتے ہیں، اور پالش کے دوران تصاویر بھی۔ بنانے میں تقریباً 21 دن لگتے ہیں: آرڈر پر 40 فیصد ایڈوانس اور باقی رقم ڈیلیوری پر۔ تصویر میں اسٹینڈ پر رکھی ہے؛ اسٹینڈ الگ سے ملتا ہے۔",
    ],
    attributes: specs({
      "Blade length": v("68–74 cm (your choice)", "68 سے 74 سینٹی میٹر (آپ کی پسند)"),
      "Overall length": v("100–106 cm", "100 سے 106 سینٹی میٹر"),
      "Blade steel": v("1095 clay-tempered or folded Damascus", "مٹی سے ٹیمپر 1095 یا فولڈڈ دمشقی"),
      "Hardness (HRC)": hrc("58–60"),
      "Handle material": v("Ray skin, wrap colour of your choice", "رے اسکن، لپیٹ کا رنگ آپ کی پسند"),
      Weight: v("1.1–1.3 kg", "1.1 سے 1.3 کلو"),
      "Sheath included": v("Yes, lacquered saya", "ہاں، لاکھ والی نیام"),
      Origin: WAZIRABAD,
    }),
  },

  /* ---------- Swords › Wakizashi & Tanto ---------- */
  {
    name: "Tanto – 1095 Steel, Copper Habaki",
    ur: "ٹانٹو – 1095 اسٹیل، تانبے کی ہاباکی",
    price: 14500,
    cat: C.wakizashi,
    imgs: ["1662826321315-c72a74f871c0"],
    stock: 9,
    tags: ["new"],
    short: ["A 25 cm Japanese short blade with a copper habaki and a wooden saya.", "25 سینٹی میٹر کا جاپانی چھوٹا بلیڈ، تانبے کی ہاباکی اور لکڑی کی نیام کے ساتھ۔"],
    desc: [
      "A compact tanto with a 25 cm blade of 1095 high-carbon steel and a hand-filed copper habaki. The handle is wrapped over ray skin and the blade rests in a plain wooden saya. A good first Japanese blade for a collection, or a companion piece for a katana.",
      "1095 ہائی کاربن اسٹیل کے 25 سینٹی میٹر بلیڈ اور ہاتھ سے ریتی گئی تانبے کی ہاباکی والا مختصر ٹانٹو۔ دستہ رے اسکن پر لپٹا ہے اور بلیڈ سادہ لکڑی کی نیام میں رہتا ہے۔ کلیکشن کا پہلا جاپانی بلیڈ، یا کٹانا کے ساتھ جوڑی کے لیے اچھا انتخاب۔",
    ],
    attributes: specs({
      "Blade length": cm("25"),
      "Overall length": cm("38"),
      "Blade steel": STEEL_1095,
      "Hardness (HRC)": hrc("57–59"),
      "Handle material": v("Ray skin, cotton wrap", "رے اسکن، سوتی لپیٹ"),
      Weight: kg("0.35"),
      "Sheath included": v("Yes, wooden saya", "ہاں، لکڑی کی نیام"),
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Daisho Set – Katana & Wakizashi",
    ur: "دائشو سیٹ – کٹانا اور واکیزاشی",
    price: 120000,
    cat: C.wakizashi,
    imgs: ["1779167326651-474a62cecc82"],
    mto: { days: 28, advance: "PERCENT", value: 50 },
    short: ["A matched katana and wakizashi pair with the wrap colours you choose, made in about 28 days.", "آپ کے چنے ہوئے رنگوں کی لپیٹ والی کٹانا اور واکیزاشی کی جوڑی، تقریباً 28 دن میں تیار۔"],
    desc: [
      "A matched pair forged from the same batch of steel: a 71 cm katana and a 50 cm wakizashi with matching tsuba and handle wraps. The photo shows red and black wraps; you choose the colours when you order. Each set takes about 28 days, with a 50% advance at order and the balance on delivery.",
      "ایک ہی اسٹیل کی کھیپ سے ڈھالی گئی جوڑی: 71 سینٹی میٹر کی کٹانا اور 50 سینٹی میٹر کی واکیزاشی، ملتے جلتے سوبا اور دستے کی لپیٹ کے ساتھ۔ تصویر میں سرخ اور سیاہ لپیٹ ہے؛ رنگ آپ آرڈر کرتے وقت چنتے ہیں۔ ہر سیٹ تقریباً 28 دن میں بنتا ہے، آرڈر پر 50 فیصد ایڈوانس اور باقی رقم ڈیلیوری پر۔",
    ],
    attributes: specs({
      "Blade length": v("71 cm + 50 cm", "71 + 50 سینٹی میٹر"),
      "Overall length": v("103 cm + 72 cm", "103 + 72 سینٹی میٹر"),
      "Blade steel": v("1095 high-carbon, clay-tempered", "1095 ہائی کاربن، مٹی سے ٹیمپر"),
      "Hardness (HRC)": hrc("58–60"),
      "Handle material": v("Ray skin, wrap colours of your choice", "رے اسکن، لپیٹ کے رنگ آپ کی پسند"),
      Weight: v("1.9 kg (pair)", "1.9 کلو (جوڑی)"),
      "Sheath included": v("Yes, two lacquered saya", "ہاں، لاکھ والی دو نیامیں"),
      Origin: WAZIRABAD,
    }),
  },

  /* ---------- Swords › Talwar ---------- */
  {
    name: "Indo-Persian Talwar – Turquoise Scabbard",
    ur: "ہند ایرانی تلوار – فیروزی نیام",
    price: 46000,
    cat: C.talwar,
    imgs: ["1787483901624-3c35879b7145"],
    stock: 5,
    cod: false,
    short: ["A curved Indo-Persian sword with a turquoise-inlaid scabbard and engraved fittings.", "فیروزی جڑاؤ والی نیام اور کندہ فٹنگ کے ساتھ خمدار ہند ایرانی تلوار۔"],
    desc: [
      "A curved talwar in the Indo-Persian style, with a 78 cm blade of 5160 spring steel. The scabbard is inlaid with turquoise-coloured stones and finished with engraved metal fittings. A centrepiece for a drawing room or a gift for a collector; the edge is sharpened only if you ask for it.",
      "ہند ایرانی طرز کی خمدار تلوار، 5160 اسپرنگ اسٹیل کے 78 سینٹی میٹر بلیڈ کے ساتھ۔ نیام میں فیروزی رنگ کے پتھر جڑے ہیں اور اس پر کندہ دھاتی فٹنگ لگی ہے۔ ڈرائنگ روم کی سجاوٹ یا کسی کلیکٹر کے لیے تحفہ؛ دھار صرف آپ کے کہنے پر لگائی جاتی ہے۔",
    ],
    attributes: specs({
      "Blade length": cm("78"),
      "Overall length": cm("94"),
      "Blade steel": SPRING_5160,
      "Hardness (HRC)": hrc("52–54"),
      "Handle material": v("Engraved metal hilt", "کندہ دھاتی دستہ"),
      Weight: kg("1.3"),
      "Sheath included": v("Yes, turquoise-inlaid scabbard", "ہاں، فیروزی جڑاؤ والی نیام"),
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Wedding Talwar – Beaded White Scabbard",
    ur: "شادی کی تلوار – سفید موتیوں والی نیام",
    price: 26000,
    compare: 29500,
    cat: C.talwar,
    imgs: ["1795846029478-0449eb190065"],
    featured: true,
    tags: ["bestseller", "wedding"],
    variants: [
      { options: { Engraving: "None" }, stock: 8 },
      { options: { Engraving: "Groom's name" }, price: 28000, stock: 4 },
    ],
    short: ["A groom's sword in a white beaded scabbard, ready for the baraat.", "سفید موتیوں والی نیام میں دولہا کی تلوار، بارات کے لیے تیار۔"],
    desc: [
      "Made for the baraat and the wedding stage: a curved sword in a white scabbard covered in hand-stitched beads. The blade is stainless and left blunt, so it is safe to carry in a crowd. Add the groom's name, engraved on the blade, and we still dispatch within 2 days.",
      "بارات اور شادی کے اسٹیج کے لیے: ہاتھ سے سلے موتیوں سے ڈھکی سفید نیام میں خمدار تلوار۔ بلیڈ اسٹین لیس اور کند ہے، اس لیے ہجوم میں لے جانا محفوظ ہے۔ دولہا کا نام بلیڈ پر کندہ کروائیں، پھر بھی ہم 2 دن میں روانہ کر دیتے ہیں۔",
    ],
    attributes: specs({
      "Blade length": cm("75"),
      "Overall length": cm("92"),
      "Blade steel": BLUNT_STAINLESS,
      "Handle material": v("Metal hilt", "دھاتی دستہ"),
      Weight: kg("1.0"),
      "Sheath included": v("Yes, white beaded scabbard", "ہاں، سفید موتیوں والی نیام"),
      Origin: WAZIRABAD,
    }),
  },

  /* ---------- Swords › Shamshir & Scimitar ---------- */
  {
    name: "Persian Shamshir – Calligraphy Blade",
    ur: "ایرانی شمشیر – خطاطی والا بلیڈ",
    price: 48000,
    cat: C.shamshir,
    imgs: ["1787483901771-ea5cca3fe3b4"],
    mto: { days: 21, advance: "FIXED", value: 15000 },
    short: ["A deeply curved shamshir with gold calligraphy on the blade, made in about 21 days.", "بلیڈ پر سنہری خطاطی والی گہری خمدار شمشیر، تقریباً 21 دن میں تیار۔"],
    desc: [
      "A deeply curved Persian shamshir with a green handle and gold calligraphy inlaid along the blade. Each one is made to order, so you choose the verse or the name to be inlaid. Making takes about 21 days: you pay Rs 15,000 in advance per sword and the rest on delivery.",
      "سبز دستے اور بلیڈ پر سنہری خطاطی والی گہری خمدار ایرانی شمشیر۔ ہر شمشیر آرڈر پر بنتی ہے، اس لیے آیت یا نام آپ خود چنتے ہیں۔ بنانے میں تقریباً 21 دن لگتے ہیں: فی تلوار 15,000 روپے ایڈوانس اور باقی رقم ڈیلیوری پر۔",
    ],
    attributes: specs({
      "Blade length": cm("80"),
      "Overall length": cm("95"),
      "Blade steel": STEEL_1095,
      "Hardness (HRC)": hrc("55–57"),
      "Handle material": v("Green handle, metal guard", "سبز دستہ، دھاتی گارڈ"),
      Weight: kg("1.2"),
      "Sheath included": v("Yes, leather-covered scabbard", "ہاں، چمڑے سے ڈھکی نیام"),
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Museum-Style Shamshir Replica",
    ur: "میوزیم طرز کی شمشیر (ریپلیکا)",
    price: 39000,
    cat: C.shamshir,
    imgs: ["1796580802698-3c7d261051b0"],
    stock: 4,
    cod: false,
    short: ["A faithful replica of a museum shamshir, with calligraphy engraved near the hilt.", "میوزیم کی شمشیر کی ہوبہو نقل، دستے کے قریب کندہ خطاطی کے ساتھ۔"],
    desc: [
      "Modelled on a shamshir in a museum collection: a slim, strongly curved blade with Arabic calligraphy engraved near the hilt. It is a display replica with a blunt edge and comes with a wall bracket. Every piece is finished by hand, so the engraving varies slightly.",
      "میوزیم کی ایک شمشیر کے نمونے پر: پتلا، زیادہ خمدار بلیڈ جس پر دستے کے قریب عربی خطاطی کندہ ہے۔ یہ کند دھار والی ڈسپلے ریپلیکا ہے اور دیوار پر لگانے کے بریکٹ کے ساتھ آتی ہے۔ ہر نمونہ ہاتھ سے فنش ہوتا ہے، اس لیے کندہ کاری میں معمولی فرق ہو سکتا ہے۔",
    ],
    attributes: specs({
      "Blade length": cm("82"),
      "Overall length": cm("96"),
      "Blade steel": v("Carbon steel, unsharpened", "کاربن اسٹیل، بغیر دھار"),
      "Handle material": v("Engraved metal hilt", "کندہ دھاتی دستہ"),
      Weight: kg("1.1"),
      "Sheath included": v("No (wall bracket included)", "نہیں (دیوار کا بریکٹ ساتھ ہے)"),
      Origin: WAZIRABAD,
    }),
  },

  /* ---------- Swords › Medieval & Longswords ---------- */
  {
    name: "Medieval Arming Sword – 5160 Spring Steel",
    ur: "قرونِ وسطیٰ کی آرمنگ سورڈ – 5160 اسپرنگ اسٹیل",
    price: 36000,
    cat: C.medieval,
    imgs: ["1787483901705-9c5ab97a6b4d"],
    stock: 5,
    cod: false,
    short: ["A one-handed knightly sword with a 79 cm double-edged blade.", "79 سینٹی میٹر دو دھاری بلیڈ والی ایک ہاتھ کی نائٹ تلوار۔"],
    desc: [
      "The one-handed sword of a medieval knight: a 79 cm double-edged blade of 5160 spring steel with a straight cross-guard and a leather-wrapped grip. It is tempered to flex and return, so it suits cutting practice as well as display. Supplied with a leather-covered wooden scabbard.",
      "قرونِ وسطیٰ کے نائٹ کی ایک ہاتھ والی تلوار: 5160 اسپرنگ اسٹیل کا 79 سینٹی میٹر دو دھاری بلیڈ، سیدھا کراس گارڈ اور چمڑے سے لپٹی گرفت۔ اسے لچک کر واپس آنے کے لیے ٹیمپر کیا گیا ہے، اس لیے یہ کٹنگ پریکٹس اور ڈسپلے دونوں کے لیے موزوں ہے۔ چمڑے سے ڈھکی لکڑی کی نیام ساتھ ہے۔",
    ],
    attributes: specs({
      "Blade length": cm("79"),
      "Overall length": cm("97"),
      "Blade steel": SPRING_5160,
      "Hardness (HRC)": hrc("50–52"),
      "Handle material": v("Leather-wrapped grip, steel guard", "چمڑے سے لپٹی گرفت، اسٹیل گارڈ"),
      Weight: kg("1.2"),
      "Sheath included": v("Yes, leather-covered scabbard", "ہاں، چمڑے سے ڈھکی نیام"),
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Hand-and-a-Half Longsword",
    ur: "ہینڈ اینڈ اے ہاف لانگ سورڈ",
    price: 45000,
    cat: C.medieval,
    imgs: ["1787483901673-2c10bf647965"],
    stock: 6,
    cod: false,
    short: ["A 92 cm longsword with a grip long enough for one or both hands.", "92 سینٹی میٹر کی لانگ سورڈ، ایک یا دونوں ہاتھوں کے لیے لمبی گرفت کے ساتھ۔"],
    desc: [
      "A longsword with a 92 cm double-edged blade and a grip long enough for one or two hands. The wide cross-guard and heavy pommel keep the balance close to the hilt, so it feels lighter than it is. Forged from 5160 spring steel and supplied with a leather scabbard.",
      "92 سینٹی میٹر دو دھاری بلیڈ والی لانگ سورڈ، جس کی گرفت ایک یا دونوں ہاتھوں کے لیے کافی لمبی ہے۔ چوڑا کراس گارڈ اور بھاری پومل توازن کو دستے کے قریب رکھتے ہیں، اس لیے یہ اپنے وزن سے ہلکی محسوس ہوتی ہے۔ 5160 اسپرنگ اسٹیل سے ڈھالی گئی، چمڑے کی نیام کے ساتھ۔",
    ],
    attributes: specs({
      "Blade length": cm("92"),
      "Overall length": cm("118"),
      "Blade steel": SPRING_5160,
      "Hardness (HRC)": hrc("50–52"),
      "Handle material": v("Leather over wood, steel pommel", "لکڑی پر چمڑا، اسٹیل پومل"),
      Weight: kg("1.5"),
      "Sheath included": v("Yes, leather scabbard", "ہاں، چمڑے کی نیام"),
      Origin: WAZIRABAD,
    }),
  },

  /* ---------- Swords › Decorative & Wall Swords ---------- */
  {
    name: "Crown-Guard Decorative Sword",
    ur: "تاج نما گارڈ والی آرائشی تلوار",
    price: 18500,
    compare: 21000,
    cat: C.decorative,
    imgs: ["1542403764-19e1bb75cc75", "1542403764-c26462c4697e"],
    stock: 7,
    short: ["An ornate European-style display sword with a crown-shaped guard.", "تاج نما گارڈ والی منقش یورپی طرز کی ڈسپلے تلوار۔"],
    desc: [
      "A decorative sword with an ornate crown-shaped guard and a polished, engraved blade. It is made for a wall or a display stand, so the edge is blunt. Ships with a wall bracket and fixing screws.",
      "منقش تاج نما گارڈ اور چمکدار، کندہ بلیڈ والی آرائشی تلوار۔ یہ دیوار یا ڈسپلے اسٹینڈ کے لیے بنی ہے، اس لیے دھار کند ہے۔ دیوار کے بریکٹ اور پیچوں کے ساتھ روانہ کی جاتی ہے۔",
    ],
    attributes: specs({
      "Blade length": cm("76"),
      "Overall length": cm("98"),
      "Blade steel": BLUNT_STAINLESS,
      "Handle material": v("Cast metal, antique finish", "ڈھلی دھات، اینٹیک فنش"),
      Weight: kg("1.4"),
      "Sheath included": v("No (wall bracket included)", "نہیں (دیوار کا بریکٹ ساتھ ہے)"),
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Crossed Swords & Shield Wall Plaque",
    ur: "ڈھال اور کراس تلواروں کی وال پلاک",
    price: 22000,
    cat: C.decorative,
    imgs: ["1541543975512-86aad5d2cf93"],
    stock: 3,
    short: ["Two crossed swords mounted on a round shield, ready to hang.", "گول ڈھال پر نصب دو کراس تلواریں، دیوار پر لٹکانے کے لیے تیار۔"],
    desc: [
      "Two swords crossed behind a round shield and mounted on one bracket, so the set hangs as a single piece. The swords lift out of their clips if you want to display them on their own. A statement piece for a hall, an office or a restaurant wall.",
      "گول ڈھال کے پیچھے کراس کی گئی دو تلواریں ایک ہی بریکٹ پر نصب ہیں، اس لیے پورا سیٹ ایک ٹکڑے کی طرح لٹکتا ہے۔ چاہیں تو تلواریں کلپس سے نکال کر الگ بھی سجا سکتے ہیں۔ ہال، دفتر یا ریسٹورنٹ کی دیوار کے لیے نمایاں سجاوٹ۔",
    ],
    attributes: specs({
      "Blade length": v("2 × 70 cm", "2 × 70 سینٹی میٹر"),
      "Blade steel": BLUNT_STAINLESS,
      Weight: kg("4.5"),
      "Sheath included": v("No (wall bracket included)", "نہیں (دیوار کا بریکٹ ساتھ ہے)"),
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Gold-Finish Ceremonial Sword",
    ur: "سنہری فنش والی رسمی تلوار",
    price: 15000,
    cat: C.decorative,
    imgs: ["1579860823000-fe1f66864d88"],
    stock: 0,
    short: ["A gold-finish ceremonial sword for awards, gifts and display.", "ایوارڈ، تحفے اور سجاوٹ کے لیے سنہری فنش والی رسمی تلوار۔"],
    desc: [
      "A ceremonial sword with a gold-finish hilt, often given as an award or a farewell gift. The blade is stainless and blunt. This batch has sold out; message us on WhatsApp and we will tell you when the next one is ready.",
      "سنہری فنش دستے والی رسمی تلوار، جو اکثر ایوارڈ یا الوداعی تحفے کے طور پر دی جاتی ہے۔ بلیڈ اسٹین لیس اور کند ہے۔ یہ کھیپ ختم ہو چکی ہے؛ واٹس ایپ پر پیغام بھیجیں، اگلی کھیپ تیار ہوتے ہی ہم بتا دیں گے۔",
    ],
    attributes: specs({
      "Blade length": cm("72"),
      "Overall length": cm("90"),
      "Blade steel": BLUNT_STAINLESS,
      "Handle material": v("Gold-finish metal", "سنہری فنش دھات"),
      Weight: kg("1.0"),
      Origin: WAZIRABAD,
    }),
  },

  /* ---------- Knives › Damascus Kitchen ---------- */
  {
    name: 'Damascus Chef Knife 8" – Rosewood Handle',
    ur: "دمشقی شیف نائف 8 انچ – شیشم کا دستہ",
    price: 12500,
    compare: 14500,
    cat: C.kitchen,
    imgs: ["1778070798261-0c887a3468e3", "1717126763826-77696b14d5ca"],
    featured: true,
    tags: ["bestseller"],
    variants: [
      { options: { Handle: "Rosewood" }, stock: 10 },
      { options: { Handle: "Walnut" }, stock: 6 },
      { options: { Handle: "Stabilised resin" }, price: 13500, stock: 4 },
    ],
    short: ["A 20 cm Damascus chef knife of about 200 layers, with a rosewood, walnut or resin handle.", "تقریباً 200 تہوں والا 20 سینٹی میٹر دمشقی شیف نائف، شیشم، اخروٹ یا ریزن کے دستے کے ساتھ۔"],
    desc: [
      "Our best-selling kitchen knife: a 20 cm Damascus blade of about 200 layers, ground thin behind the edge so it slices onions, meat and herbs cleanly. The full-tang handle is fixed with brass pins. Hand-wash and dry it after use and oil the blade now and then; high-carbon Damascus can stain if it is left wet.",
      "ہمارا سب سے زیادہ بکنے والا کچن نائف: تقریباً 200 تہوں والا 20 سینٹی میٹر دمشقی بلیڈ، دھار کے پیچھے سے پتلا گھسا ہوا تاکہ پیاز، گوشت اور ہری بوٹیاں صاف کٹیں۔ فل ٹینگ دستہ پیتل کی کیلوں سے جڑا ہے۔ استعمال کے بعد ہاتھ سے دھو کر خشک کریں اور کبھی کبھار تیل لگائیں؛ گیلا چھوڑنے پر ہائی کاربن دمشقی اسٹیل پر داغ آ سکتے ہیں۔",
    ],
    attributes: specs({
      "Blade length": cm("20"),
      "Overall length": cm("33"),
      "Blade steel": DAMASCUS,
      "Hardness (HRC)": hrc("58–60"),
      "Handle material": v("Rosewood, walnut or stabilised resin", "شیشم، اخروٹ یا اسٹیبلائزڈ ریزن"),
      Weight: kg("0.24"),
      "Sheath included": GIFT_BOX,
      Origin: WAZIRABAD,
    }),
  },
  {
    name: 'Damascus Santoku 7"',
    ur: "دمشقی سانتوکو 7 انچ",
    price: 9800,
    cat: C.kitchen,
    imgs: ["1779506569509-5e0b80068e0e"],
    stock: 15,
    tags: ["new"],
    short: ["An 18 cm Damascus santoku for slicing, dicing and mincing, in a gift box.", "کاٹنے، ٹکڑے کرنے اور قیمہ بنانے کے لیے 18 سینٹی میٹر دمشقی سانتوکو، گفٹ باکس میں۔"],
    desc: [
      "A Japanese-style santoku with an 18 cm Damascus blade and a flat edge made for push-cutting vegetables. The wide blade scoops chopped food off the board. Delivered in a black gift box, as in the photo.",
      "جاپانی طرز کا سانتوکو، 18 سینٹی میٹر دمشقی بلیڈ اور سیدھی دھار کے ساتھ جو سبزیاں دبا کر کاٹنے کے لیے بنی ہے۔ چوڑا بلیڈ کٹی ہوئی چیزیں تختے سے اٹھانے میں مدد دیتا ہے۔ تصویر کی طرح سیاہ گفٹ باکس میں ڈیلیور ہوتا ہے۔",
    ],
    attributes: specs({
      "Blade length": cm("18"),
      "Overall length": cm("31"),
      "Blade steel": DAMASCUS,
      "Hardness (HRC)": hrc("58–60"),
      "Handle material": v("Hardwood", "سخت لکڑی"),
      Weight: kg("0.2"),
      "Sheath included": GIFT_BOX,
      Origin: WAZIRABAD,
    }),
  },
  {
    name: 'Yanagiba Sashimi Knife 10"',
    ur: "یاناگیبا ساشیمی نائف 10 انچ",
    price: 16500,
    cat: C.kitchen,
    imgs: ["1793722912442-340e84f8b019"],
    stock: 2,
    short: ["A 27 cm single-bevel slicing knife for fish and thin cuts of meat.", "مچھلی اور گوشت کے باریک ٹکڑوں کے لیے 27 سینٹی میٹر کا ایک رخی دھار والا سلائسنگ نائف۔"],
    desc: [
      "A long, single-bevel yanagiba that slices fish, carpaccio and roast meat in one pull. The 27 cm blade is ground on one side only, the traditional Japanese way, so it is sharpened differently from a chef knife; a sharpening card is included. Made for right-handed cooks.",
      "مچھلی، کارپاچیو اور روسٹ گوشت کو ایک ہی کھنچاؤ میں کاٹنے والا لمبا، ایک رخی دھار کا یاناگیبا۔ 27 سینٹی میٹر کا بلیڈ روایتی جاپانی طریقے سے صرف ایک طرف گھسا ہوا ہے، اس لیے اس کی دھار شیف نائف سے مختلف طریقے سے لگتی ہے؛ دھار لگانے کا کارڈ ساتھ ہے۔ دائیں ہاتھ سے کام کرنے والوں کے لیے۔",
    ],
    attributes: specs({
      "Blade length": cm("27"),
      "Overall length": cm("41"),
      "Blade steel": STEEL_1095,
      "Hardness (HRC)": hrc("60–61"),
      "Handle material": v("Wooden handle", "لکڑی کا دستہ"),
      Weight: kg("0.22"),
      "Sheath included": v("No", "نہیں"),
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Damascus Kitchen Set – 5 pcs, Olive Wood",
    ur: "دمشقی کچن سیٹ – 5 عدد، زیتون کی لکڑی",
    price: 29500,
    compare: 34000,
    cat: C.kitchen,
    imgs: ["1602063238855-524c4d8b9b18"],
    stock: 5,
    featured: true,
    short: ["Five Damascus kitchen knives, including a cleaver, with olive-wood handles.", "پانچ دمشقی کچن نائف، کلیور سمیت، زیتون کی لکڑی کے دستوں کے ساتھ۔"],
    desc: [
      "Everything a home kitchen needs in one set: five Damascus knives, from a heavy cleaver for bones to a small knife for peeling, all with matching olive-wood handles. Every blade is sharpened by hand before it is boxed. A popular wedding and housewarming gift.",
      "گھر کے کچن کی ہر ضرورت ایک سیٹ میں: پانچ دمشقی چاقو، ہڈی کاٹنے کے بھاری کلیور سے چھیلنے کے چھوٹے چاقو تک، سب ایک جیسے زیتون کی لکڑی کے دستوں کے ساتھ۔ ڈبے میں رکھنے سے پہلے ہر بلیڈ کو ہاتھ سے دھار دی جاتی ہے۔ شادی اور نئے گھر کا مقبول تحفہ۔",
    ],
    attributes: specs({
      "Blade length": v("9–20 cm", "9 سے 20 سینٹی میٹر"),
      "Blade steel": DAMASCUS,
      "Hardness (HRC)": hrc("58–60"),
      "Handle material": v("Olive wood", "زیتون کی لکڑی"),
      Weight: v("1.4 kg (set)", "1.4 کلو (سیٹ)"),
      "Sheath included": GIFT_BOX,
      Origin: WAZIRABAD,
    }),
  },

  /* ---------- Knives › Hunting & Outdoor ---------- */
  {
    name: "Damascus Hunting Knife – Walnut Handle",
    ur: "دمشقی شکاری چاقو – اخروٹ کا دستہ",
    price: 8900,
    cat: C.hunting,
    imgs: ["1762514806172-ab9f8c0a0b79"],
    featured: true,
    tags: ["bestseller"],
    variants: [
      { options: { Handle: "Walnut" }, stock: 8 },
      { options: { Handle: "Stag horn" }, price: 10400, stock: 4 },
    ],
    short: ["A 10 cm Damascus drop-point hunter with a hand-stitched leather sheath.", "ہاتھ سے سلے چمڑے کے غلاف کے ساتھ 10 سینٹی میٹر دمشقی ڈراپ پوائنٹ شکاری چاقو۔"],
    desc: [
      "A field knife for skinning and camp work: a 10 cm Damascus drop-point blade with a full tang and a walnut or stag-horn handle. The hand-stitched leather sheath has a belt loop. It holds its edge through a full day's work and touches up quickly on a stone.",
      "کھال اتارنے اور کیمپ کے کام کے لیے فیلڈ نائف: فل ٹینگ کے ساتھ 10 سینٹی میٹر کا دمشقی ڈراپ پوائنٹ بلیڈ اور اخروٹ یا بارہ سنگھے کے سینگ کا دستہ۔ ہاتھ سے سلے چمڑے کے غلاف میں بیلٹ لوپ ہے۔ پورے دن کے کام میں دھار برقرار رہتی ہے اور پتھر پر جلد دوبارہ تیز ہو جاتی ہے۔",
    ],
    attributes: specs({
      "Blade length": cm("10"),
      "Overall length": cm("22"),
      "Blade steel": DAMASCUS,
      "Hardness (HRC)": hrc("57–59"),
      "Handle material": v("Walnut or stag horn", "اخروٹ یا بارہ سنگھے کا سینگ"),
      Weight: kg("0.21"),
      "Sheath included": LEATHER_SHEATH,
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Damascus Tracker Knife – Resin Handle",
    ur: "دمشقی ٹریکر نائف – ریزن کا دستہ",
    price: 9800,
    cat: C.hunting,
    imgs: ["1762514785720-b5d7fe911b66", "1762514795314-2f921ad397b5"],
    stock: 6,
    tags: ["new"],
    short: ["A thick-spined Damascus tracker with a bright pink-and-green resin handle.", "موٹی پشت والا دمشقی ٹریکر، گلابی اور سبز ریزن کے دستے کے ساتھ۔"],
    desc: [
      "A tracker-style blade with a thick spine for chopping and a fine edge near the tip for detail work. The pink-and-green handle is stabilised resin, so it does not swell when wet and is easy to spot if you drop it in the grass. Supplied with a leather sheath.",
      "ٹریکر طرز کا بلیڈ: کاٹنے کے لیے موٹی پشت اور باریک کام کے لیے نوک کے پاس تیز دھار۔ گلابی اور سبز دستہ اسٹیبلائزڈ ریزن کا ہے، اس لیے گیلا ہونے پر پھولتا نہیں اور گھاس میں گر جائے تو آسانی سے نظر آتا ہے۔ چمڑے کے غلاف کے ساتھ۔",
    ],
    attributes: specs({
      "Blade length": cm("12"),
      "Overall length": cm("25"),
      "Blade steel": DAMASCUS,
      "Hardness (HRC)": hrc("57–59"),
      "Handle material": v("Stabilised resin", "اسٹیبلائزڈ ریزن"),
      Weight: kg("0.3"),
      "Sheath included": LEATHER_SHEATH,
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Bushcraft Knife – 1095 Carbon, Black Handle",
    ur: "بش کرافٹ نائف – 1095 کاربن، سیاہ دستہ",
    price: 7200,
    cat: C.hunting,
    imgs: ["1588202807093-b41294df13af"],
    stock: 18,
    short: ["A Scandi-ground 1095 bushcraft knife for carving, feather sticks and fire starting.", "تراشنے، فیدر اسٹک بنانے اور آگ جلانے کے لیے اسکینڈی گرائنڈ 1095 بش کرافٹ نائف۔"],
    desc: [
      "A 1095 carbon-steel bushcraft knife with a Scandi grind that bites into wood for carving and making feather sticks. The spine is ground square so it throws sparks from a ferro rod. The black handle is textured for a sure grip with wet hands.",
      "1095 کاربن اسٹیل کا بش کرافٹ نائف، جس کا اسکینڈی گرائنڈ لکڑی تراشنے اور فیدر اسٹک بنانے میں آسانی سے کاٹتا ہے۔ پشت چوکور گھسی گئی ہے تاکہ فیرو راڈ سے چنگاری نکالی جا سکے۔ سیاہ دستہ کھردرا ہے تاکہ گیلے ہاتھوں میں بھی گرفت مضبوط رہے۔",
    ],
    attributes: specs({
      "Blade length": cm("11"),
      "Overall length": cm("23"),
      "Blade steel": STEEL_1095,
      "Hardness (HRC)": hrc("57–58"),
      "Handle material": v("Black micarta", "سیاہ مائیکارٹا"),
      Weight: kg("0.19"),
      "Sheath included": LEATHER_SHEATH,
      Origin: WAZIRABAD,
    }),
  },

  /* ---------- Knives › Folding & Pocket ---------- */
  {
    name: "Wood-Handle Folding Knife",
    ur: "لکڑی کے دستے والا فولڈنگ نائف",
    price: 5800,
    cat: C.folding,
    imgs: ["1588597575483-f4e43e191c94", "1588597574944-5e581eeef359"],
    stock: 22,
    featured: true,
    tags: ["bestseller"],
    short: ["A pocket folder with a 7.5 cm stainless blade, wooden scales and a back-lock.", "7.5 سینٹی میٹر اسٹین لیس بلیڈ، لکڑی کے دستے اور بیک لاک والا جیبی فولڈر۔"],
    desc: [
      "An everyday pocket knife with a 7.5 cm stainless blade that locks open with a back-lock. The wooden scales wear in nicely with use. Light enough to carry every day, and supplied with a leather pouch.",
      "روزمرہ کا جیبی چاقو، 7.5 سینٹی میٹر کا اسٹین لیس بلیڈ جو بیک لاک سے کھلا رہتا ہے۔ لکڑی کے دستے استعمال کے ساتھ اور خوبصورت ہوتے جاتے ہیں۔ روز ساتھ رکھنے کے لیے ہلکا، چمڑے کی تھیلی کے ساتھ۔",
    ],
    attributes: specs({
      "Blade length": cm("7.5"),
      "Overall length": cm("17.5"),
      "Blade steel": v("440C stainless steel", "440C اسٹین لیس اسٹیل"),
      "Hardness (HRC)": hrc("56–58"),
      "Handle material": v("Hardwood scales", "سخت لکڑی کے دستے"),
      Weight: kg("0.11"),
      "Sheath included": v("Leather pouch", "چمڑے کی تھیلی"),
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Tanto Folder – Tan G10",
    ur: "ٹانٹو فولڈر – بادامی G10",
    price: 4900,
    cat: C.folding,
    imgs: ["1624482117299-7e03a4bcba7b"],
    stock: 16,
    short: ["A tanto-point folding knife with tan G10 scales and a pocket clip.", "بادامی G10 دستے اور پاکٹ کلپ والا ٹانٹو پوائنٹ فولڈنگ نائف۔"],
    desc: [
      "A tanto-point folder with a strong tip for opening boxes, cutting cord and everyday jobs. The tan G10 scales grip well and do not mind rain. A liner lock holds the blade open and the clip keeps it at the top of your pocket.",
      "مضبوط نوک والا ٹانٹو پوائنٹ فولڈر، ڈبے کھولنے، رسی کاٹنے اور روزمرہ کاموں کے لیے۔ بادامی G10 دستے پر گرفت اچھی رہتی ہے اور بارش سے فرق نہیں پڑتا۔ لائنر لاک بلیڈ کو کھلا رکھتا ہے اور کلپ اسے جیب کے اوپری حصے میں رکھتا ہے۔",
    ],
    attributes: specs({
      "Blade length": cm("8.5"),
      "Overall length": cm("20"),
      "Blade steel": v("D2 tool steel", "D2 ٹول اسٹیل"),
      "Hardness (HRC)": hrc("58–60"),
      "Handle material": v("Tan G10", "بادامی G10"),
      Weight: kg("0.14"),
      "Sheath included": v("No (pocket clip)", "نہیں (پاکٹ کلپ)"),
      Origin: WAZIRABAD,
    }),
  },

  /* ---------- Knives › Khukri & Machetes ---------- */
  {
    name: "Khukri – Hand-Forged 5160 Steel",
    ur: "کُکری – ہاتھ سے ڈھلی 5160 اسٹیل",
    price: 8500,
    cat: C.khukri,
    imgs: ["1645970606162-2ae395c5bfd2"],
    stock: 9,
    short: ["A 25 cm forward-curved khukri for chopping, in a leather-covered sheath.", "کاٹنے کے لیے 25 سینٹی میٹر کی آگے کو خمدار کُکری، چمڑے سے ڈھکے غلاف میں۔"],
    desc: [
      "The forward-curved khukri carries its weight near the tip, so it chops wood and clears brush like a small axe. The 25 cm blade is hand-forged from 5160 spring steel, with a hardened edge and a softer spine. Comes in a leather-covered sheath.",
      "آگے کو خمدار کُکری کا وزن نوک کے قریب ہوتا ہے، اس لیے یہ چھوٹی کلہاڑی کی طرح لکڑی کاٹتی اور جھاڑیاں صاف کرتی ہے۔ 25 سینٹی میٹر کا بلیڈ 5160 اسپرنگ اسٹیل سے ہاتھ سے ڈھالا گیا ہے، سخت دھار اور نسبتاً نرم پشت کے ساتھ۔ چمڑے سے ڈھکے غلاف میں آتی ہے۔",
    ],
    attributes: specs({
      "Blade length": cm("25"),
      "Overall length": cm("38"),
      "Blade steel": SPRING_5160,
      "Hardness (HRC)": hrc("56–58"),
      "Handle material": v("Wooden handle", "لکڑی کا دستہ"),
      Weight: kg("0.55"),
      "Sheath included": v("Yes, leather-covered", "ہاں، چمڑے سے ڈھکا"),
      Origin: WAZIRABAD,
    }),
  },
  {
    name: 'Farm Machete 18"',
    ur: "فارم ماچیٹی 18 انچ",
    price: 3900,
    cat: C.khukri,
    imgs: ["1762512217423-667040830c73"],
    stock: 25,
    short: ["An 18-inch machete for clearing bushes and cutting banana leaves and sugarcane.", "جھاڑیاں صاف کرنے اور کیلے کے پتے اور گنا کاٹنے کے لیے 18 انچ کی ماچیٹی۔"],
    desc: [
      "A long, light machete for farm and garden work: clearing bushes and cutting banana leaves and sugarcane. The carbon-steel blade is easy to sharpen with a file in the field. A canvas sheath is included.",
      "کھیت اور باغ کے کام کے لیے لمبی، ہلکی ماچیٹی: جھاڑیاں صاف کرنے اور کیلے کے پتے اور گنا کاٹنے کے لیے۔ کاربن اسٹیل کے بلیڈ کو کھیت میں ہی ریتی سے آسانی سے تیز کیا جا سکتا ہے۔ کینوس کا غلاف ساتھ ہے۔",
    ],
    attributes: specs({
      "Blade length": cm("46"),
      "Overall length": cm("60"),
      "Blade steel": v("Carbon steel", "کاربن اسٹیل"),
      "Hardness (HRC)": hrc("52–55"),
      "Handle material": v("Hardwood", "سخت لکڑی"),
      Weight: kg("0.5"),
      "Sheath included": v("Yes, canvas", "ہاں، کینوس کا"),
      Origin: WAZIRABAD,
    }),
  },

  /* ---------- Knives › Daggers & Collectibles ---------- */
  {
    name: "Gold-Inlaid Dagger – Bone Handle",
    ur: "سنہری نقش والا خنجر – ہڈی کا دستہ",
    price: 16500,
    cat: C.daggers,
    imgs: ["1787483901706-5c9e6c51dabe"],
    mto: { days: 10, advance: "FIXED", value: 5000 },
    short: ["A dagger with gold-wire inlay on the blade and a cream bone handle, made in about 10 days.", "بلیڈ پر سنہری تار کے نقش اور کریم رنگ کے ہڈی کے دستے والا خنجر، تقریباً 10 دن میں تیار۔"],
    desc: [
      "Each dagger is inlaid by hand with gold-coloured wire in a floral pattern along the blade, then fitted with a cream bone handle. The inlay takes time, so it is made to order in about 10 days. You pay Rs 5,000 in advance per dagger and the rest on delivery.",
      "ہر خنجر کے بلیڈ پر ہاتھ سے سنہری تار سے پھولوں کا نقش جڑا جاتا ہے، پھر کریم رنگ کا ہڈی کا دستہ لگایا جاتا ہے۔ نقش کاری میں وقت لگتا ہے، اس لیے یہ آرڈر پر تقریباً 10 دن میں تیار ہوتا ہے۔ فی خنجر 5,000 روپے ایڈوانس اور باقی رقم ڈیلیوری پر۔",
    ],
    attributes: specs({
      "Blade length": cm("22"),
      "Overall length": cm("35"),
      "Blade steel": v("Carbon steel, gold-wire inlay", "کاربن اسٹیل، سنہری تار کا نقش"),
      "Handle material": v("Bone", "ہڈی"),
      Weight: kg("0.35"),
      "Sheath included": LEATHER_SHEATH,
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Curved Khanjar – Leather Sheath",
    ur: "خمدار خنجر – چمڑے کا غلاف",
    price: 12000,
    cat: C.daggers,
    imgs: ["1784907559499-56b0634e4d59"],
    stock: 6,
    short: ["A curved khanjar with an ornate hilt and a brown leather sheath.", "منقش دستے اور بھورے چمڑے کے غلاف والا خمدار خنجر۔"],
    desc: [
      "A curved khanjar in the traditional style, with an ornate hilt and a brown leather sheath. The double-edged blade is left blunt for display; we sharpen it on request at no extra charge. A classic gift for a collector or a groom.",
      "روایتی طرز کا خمدار خنجر، منقش دستے اور بھورے چمڑے کے غلاف کے ساتھ۔ دو دھاری بلیڈ سجاوٹ کے لیے کند رکھا گیا ہے؛ آپ کہیں تو بغیر اضافی قیمت کے دھار لگا دیتے ہیں۔ کلیکٹر یا دولہا کے لیے روایتی تحفہ۔",
    ],
    attributes: specs({
      "Blade length": cm("24"),
      "Overall length": cm("38"),
      "Blade steel": v("Carbon steel, unsharpened", "کاربن اسٹیل، بغیر دھار"),
      "Handle material": v("Ornate metal hilt", "منقش دھاتی دستہ"),
      Weight: kg("0.45"),
      "Sheath included": v("Yes, brown leather", "ہاں، بھورا چمڑا"),
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Jewelled Ceremonial Dagger",
    ur: "نگینوں والا رسمی خنجر",
    price: 19500,
    cat: C.daggers,
    imgs: ["1757598078847-36ee384d7dd9"],
    stock: 4,
    short: ["A gold-finish dagger set with red stones, for display and gifting.", "سرخ نگینوں سے مزین سنہری فنش خنجر، سجاوٹ اور تحفے کے لیے۔"],
    desc: [
      "A ceremonial dagger with a gold-finish hilt set with red glass stones. It is a display piece with a blunt edge and arrives in a velvet-lined box, ready to give. A popular Eid and wedding gift.",
      "سنہری فنش دستے والا رسمی خنجر، جس پر سرخ شیشے کے نگینے جڑے ہیں۔ یہ کند دھار والا سجاوٹی خنجر ہے اور مخمل والے ڈبے میں آتا ہے، تحفے کے لیے تیار۔ عید اور شادی کا مقبول تحفہ۔",
    ],
    attributes: specs({
      "Blade length": cm("18"),
      "Overall length": cm("30"),
      "Blade steel": BLUNT_STAINLESS,
      "Handle material": v("Gold-finish metal, red glass stones", "سنہری فنش دھات، سرخ شیشے کے نگینے"),
      Weight: kg("0.4"),
      "Sheath included": v("No (velvet box included)", "نہیں (مخمل کا ڈبہ ساتھ ہے)"),
      Origin: WAZIRABAD,
    }),
  },

  /* ---------- Accessories › Sheaths & Scabbards ---------- */
  {
    name: "Hand-Stitched Leather Knife Sheath",
    ur: "ہاتھ سے سلا چمڑے کا چاقو غلاف",
    price: 1800,
    cat: C.sheaths,
    imgs: ["1609259927325-e0812535ed96"],
    variants: [
      { options: { "Fits blade": "Up to 10 cm" }, stock: 15 },
      { options: { "Fits blade": "Up to 15 cm" }, price: 2100, stock: 12 },
      { options: { "Fits blade": "Up to 20 cm" }, price: 2400, stock: 8 },
    ],
    short: ["A cowhide sheath with a belt loop, in three sizes. Knife not included.", "بیلٹ لوپ والا گائے کے چمڑے کا غلاف، تین سائز میں۔ چاقو شامل نہیں۔"],
    desc: [
      "A wet-moulded cowhide sheath, hand-stitched with waxed thread, that holds a fixed-blade knife snugly without a strap. Choose the size by the length of your blade. Shown with one of our hunting knives, which is sold separately.",
      "پانی میں ڈھالا گیا گائے کے چمڑے کا غلاف، موم لگے دھاگے سے ہاتھ سے سلا، جو بغیر پٹے کے فکسڈ بلیڈ چاقو کو مضبوطی سے تھامتا ہے۔ اپنے بلیڈ کی لمبائی کے مطابق سائز چنیں۔ تصویر میں ہمارے ایک شکاری چاقو کے ساتھ دکھایا گیا ہے، جو الگ سے ملتا ہے۔",
    ],
    attributes: specs({ Material: v("Cowhide leather, waxed thread", "گائے کا چمڑا، موم لگا دھاگا"), Origin: WAZIRABAD }),
  },
  {
    name: "Engraved Leather Sheath – Custom Initials",
    ur: "کندہ چمڑے کا غلاف – آپ کے نام کے حروف",
    price: 3200,
    cat: C.sheaths,
    imgs: ["1763063515129-a328692ed071"],
    mto: { days: 7, advance: "FIXED", value: 1000 },
    short: ["A hand-tooled leather sheath with your initials, made in about 7 days.", "آپ کے نام کے حروف کے ساتھ ہاتھ سے نقش کیا گیا چمڑے کا غلاف، تقریباً 7 دن میں تیار۔"],
    desc: [
      "A leather sheath tooled by hand with a border pattern and up to three initials. Tell us your blade's length (or order it with one of our knives) and we cut the leather to fit. Making takes about 7 days: you pay Rs 1,000 per sheath in advance and the rest on delivery.",
      "ہاتھ سے نقش کیا گیا چمڑے کا غلاف، کنارے کے ڈیزائن اور زیادہ سے زیادہ تین حروف کے ساتھ۔ اپنے بلیڈ کی لمبائی بتائیں (یا ہمارے کسی چاقو کے ساتھ آرڈر کریں)، ہم چمڑا اسی ناپ سے کاٹتے ہیں۔ بنانے میں تقریباً 7 دن لگتے ہیں: فی غلاف 1,000 روپے ایڈوانس اور باقی رقم ڈیلیوری پر۔",
    ],
    attributes: specs({ Material: v("Vegetable-tanned leather", "ویجیٹیبل ٹینڈ چمڑا"), Origin: WAZIRABAD }),
  },

  /* ---------- Accessories › Display Stands & Wall Mounts ---------- */
  {
    name: "Sword Display Rack – Floor Standing",
    ur: "تلوار ڈسپلے ریک – فرشی",
    price: 7500,
    cat: C.display,
    imgs: ["1635517006593-cd753762f253"],
    stock: 8,
    short: ["A wooden floor rack that shows several swords upright, like a shop display.", "لکڑی کا فرشی ریک جس پر کئی تلواریں دکان کے ڈسپلے کی طرح سیدھی سجتی ہیں۔"],
    desc: [
      "A wooden floor rack with felt-lined cradles that hold several swords upright, as in a shop display. It arrives flat-packed with screws and an Allen key and takes about 10 minutes to assemble. The swords in the photo are not included.",
      "لکڑی کا فرشی ریک، جس کے فیلٹ لگے خانے کئی تلواروں کو سیدھا تھامتے ہیں، بالکل دکان کے ڈسپلے کی طرح۔ پیچوں اور ایلن کی کے ساتھ کھلی حالت میں آتا ہے اور تقریباً 10 منٹ میں جڑ جاتا ہے۔ تصویر میں دکھائی گئی تلواریں شامل نہیں۔",
    ],
    attributes: specs({ Material: v("Sheesham wood, felt lining", "شیشم کی لکڑی، فیلٹ کی تہہ"), Weight: kg("6"), Origin: WAZIRABAD }),
  },
  {
    name: "Magnetic Knife Wall Strip",
    ur: "مقناطیسی نائف وال اسٹرپ",
    price: 2900,
    cat: C.display,
    imgs: ["1577398628388-516477602b3b"],
    stock: 30,
    short: ["A 45 cm magnetic strip that keeps kitchen knives on the wall and off the counter.", "45 سینٹی میٹر کی مقناطیسی پٹی جو کچن کے چاقو کاؤنٹر سے ہٹا کر دیوار پر رکھتی ہے۔"],
    desc: [
      "Keeps your knives in sight and off the counter: a 45 cm wall strip with strong magnets along its length. It holds five or six kitchen knives and screws to a wall or a tile joint. Screws and wall plugs are included; the knives in the photo are not.",
      "چاقو نظر کے سامنے اور کاؤنٹر سے دور: 45 سینٹی میٹر کی وال اسٹرپ جس کی پوری لمبائی میں طاقتور مقناطیس ہیں۔ اس پر پانچ یا چھ کچن چاقو آ جاتے ہیں اور یہ دیوار یا ٹائل کے جوڑ پر پیچ سے لگتی ہے۔ پیچ اور وال پلگ ساتھ ہیں؛ تصویر والے چاقو شامل نہیں۔",
    ],
    attributes: specs({ Length: cm("45"), Material: v("Steel with magnets", "مقناطیس والا اسٹیل"), Origin: WAZIRABAD }),
  },
  {
    name: "Wooden Knife Block",
    ur: "لکڑی کا نائف بلاک",
    price: 4500,
    cat: C.display,
    imgs: ["1661045063563-2cb5cf28e7d8"],
    stock: 15,
    short: ["A solid wood block with angled slots for a full set of kitchen knives.", "کچن نائف کے پورے سیٹ کے لیے ترچھے خانوں والا ٹھوس لکڑی کا بلاک۔"],
    desc: [
      "A solid wood block with angled slots for a full set of kitchen knives, so the edges never touch the counter or each other. Rubber feet stop it from sliding. Knives are sold separately.",
      "ٹھوس لکڑی کا بلاک جس کے ترچھے خانوں میں کچن نائف کا پورا سیٹ آتا ہے، تاکہ دھاریں کاؤنٹر یا ایک دوسرے سے نہ ٹکرائیں۔ ربڑ کے پائے اسے پھسلنے نہیں دیتے۔ چاقو الگ سے ملتے ہیں۔",
    ],
    attributes: specs({ Material: v("Solid hardwood", "ٹھوس سخت لکڑی"), Weight: kg("1.2"), Origin: WAZIRABAD }),
  },

  /* ---------- Accessories › Care & Sharpening ---------- */
  {
    name: "Knife Sharpening Service",
    ur: "چاقو تیز کرنے کی سروس",
    price: 800,
    cat: C.care,
    imgs: ["1757597738186-07ed394d3b32"],
    mto: { days: 7, advance: "FULL" },
    short: ["Send us your knives: re-ground by hand and back in about 7 days.", "اپنے چاقو بھیجیں: ہاتھ سے دوبارہ تیز ہو کر تقریباً 7 دن میں واپس۔"],
    desc: [
      "Our smiths re-grind and hone dull or chipped kitchen and outdoor knives on the wheel, then finish them on stones. The price is per knife: order one for each blade and courier them to our Wazirabad workshop, or hand them in at the shop. Paid in full in advance.",
      "ہمارے کاریگر کند یا دندانے دار کچن اور آؤٹ ڈور چاقوؤں کو پہیے پر دوبارہ گھس کر پتھر پر فنش کرتے ہیں۔ قیمت فی چاقو ہے: ہر بلیڈ کے لیے ایک آرڈر کریں اور انہیں کوریئر سے ہماری وزیرآباد ورکشاپ بھیجیں یا دکان پر دے جائیں۔ مکمل ادائیگی پیشگی۔",
    ],
    attributes: specs({ Turnaround: v("About 7 days", "تقریباً 7 دن"), Origin: WAZIRABAD }),
  },
  {
    name: "Sword Polish & Restoration",
    ur: "تلوار کی پالش اور مرمت",
    price: 4500,
    cat: C.care,
    imgs: ["1783669829183-46849d7387e2"],
    mto: { days: 14, advance: "FULL" },
    short: ["Rust removal, a re-polish and a new edge for an old sword, in about 14 days.", "پرانی تلوار کا زنگ اتارنا، دوبارہ پالش اور نئی دھار، تقریباً 14 دن میں۔"],
    desc: [
      "Bring an inherited or rusty sword back to life: we remove rust and pitting, re-polish the blade, tighten the hilt and put on a new edge if you want one. Restoration takes about 14 days. The price covers one sword up to 90 cm and is paid in full in advance; if a piece needs more work, we tell you on WhatsApp before we start.",
      "وراثت میں ملی یا زنگ آلود تلوار کو نئی زندگی دیں: ہم زنگ اور گڑھے صاف کرتے ہیں، بلیڈ دوبارہ پالش کرتے ہیں، دستہ مضبوط کرتے ہیں اور آپ چاہیں تو نئی دھار لگاتے ہیں۔ مرمت میں تقریباً 14 دن لگتے ہیں۔ قیمت 90 سینٹی میٹر تک کی ایک تلوار کی ہے اور مکمل پیشگی ادا ہوتی ہے؛ اگر کسی تلوار پر زیادہ کام درکار ہو تو شروع کرنے سے پہلے واٹس ایپ پر بتا دیتے ہیں۔",
    ],
    attributes: specs({ Turnaround: v("About 14 days", "تقریباً 14 دن"), Origin: WAZIRABAD }),
  },

  /* ---------- Accessories › Gift Boxes & Engraving ---------- */
  {
    name: "Damascus Cleaver – Presentation Box",
    ur: "دمشقی کلیور – پریزنٹیشن باکس",
    price: 14800,
    cat: C.gifts,
    imgs: ["1778050511612-3aed10df030d"],
    tags: ["new"],
    variants: [
      { options: { Engraving: "None" }, stock: 5 },
      { options: { Engraving: "Name" }, price: 16300, stock: 5 },
      { options: { Engraving: "Name + date" }, price: 16800, stock: 5 },
    ],
    short: ["A Damascus cleaver in a red-lined presentation box, with optional engraving.", "سرخ استر والے پریزنٹیشن باکس میں دمشقی کلیور، اختیاری کندہ کاری کے ساتھ۔"],
    desc: [
      "A heavy Damascus cleaver for meat and bones, presented in a hinged box with a red lining. Add a name, or a name and a date, laser-engraved on the blade; engraved pieces still leave the workshop within 2 days. A memorable gift for a keen cook or for Eid ul Adha.",
      "گوشت اور ہڈی کے لیے بھاری دمشقی کلیور، سرخ استر والے قبضے دار ڈبے میں۔ بلیڈ پر لیزر سے نام، یا نام اور تاریخ کندہ کروائیں؛ کندہ شدہ نمونے بھی 2 دن میں ورکشاپ سے روانہ ہو جاتے ہیں۔ کسی شوقین باورچی کے لیے یا عید الاضحیٰ پر یادگار تحفہ۔",
    ],
    attributes: specs({
      "Blade length": cm("18"),
      "Overall length": cm("31"),
      "Blade steel": DAMASCUS,
      "Hardness (HRC)": hrc("56–58"),
      "Handle material": v("Wooden handle", "لکڑی کا دستہ"),
      Weight: kg("0.6"),
      "Sheath included": GIFT_BOX,
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Engraved Hunting Knife – Staghorn Handle",
    ur: "کندہ شکاری چاقو – بارہ سنگھے کا دستہ",
    price: 13500,
    cat: C.gifts,
    imgs: ["1787483901722-3aa99536ff58"],
    stock: 5,
    short: ["A hand-engraved fixed blade with a staghorn handle, gift-boxed.", "ہاتھ سے کندہ فکسڈ بلیڈ، بارہ سنگھے کے سینگ کا دستہ، گفٹ باکس میں۔"],
    desc: [
      "A fixed-blade knife with scrollwork engraved by hand along the blade and a natural staghorn handle, so no two are alike. It comes in a gift box with a leather sheath. A name can be added on the other side of the blade at no extra charge.",
      "بلیڈ پر ہاتھ سے بیل بوٹوں کی کندہ کاری اور قدرتی بارہ سنگھے کے سینگ کا دستہ، اس لیے ہر چاقو منفرد ہے۔ گفٹ باکس اور چمڑے کے غلاف کے ساتھ آتا ہے۔ بلیڈ کی دوسری طرف بغیر اضافی قیمت کے نام لکھوایا جا سکتا ہے۔",
    ],
    attributes: specs({
      "Blade length": cm("12"),
      "Overall length": cm("24"),
      "Blade steel": v("Carbon steel, hand-engraved", "کاربن اسٹیل، ہاتھ سے کندہ"),
      "Hardness (HRC)": hrc("56–58"),
      "Handle material": v("Staghorn", "بارہ سنگھے کا سینگ"),
      Weight: kg("0.25"),
      "Sheath included": LEATHER_SHEATH,
      Origin: WAZIRABAD,
    }),
  },
  {
    name: "Damascus Chef Knife Pair – Gift Box",
    ur: "دمشقی شیف نائف جوڑی – گفٹ باکس",
    price: 23500,
    compare: 26000,
    cat: C.gifts,
    imgs: ["1778233770164-2c318e80aac8"],
    featured: true,
    stock: 6,
    short: ["Two Damascus chef knives in a black gift box, ready to give.", "سیاہ گفٹ باکس میں دو دمشقی شیف نائف، تحفے کے لیے تیار۔"],
    desc: [
      "A pair of Damascus chef knives, 20 cm and 15 cm, so one person can cook while another helps. They arrive in a black gift box with a care card. For a free name engraved on both blades, message us on WhatsApp after you order.",
      "دمشقی شیف نائف کی جوڑی، 20 اور 15 سینٹی میٹر، تاکہ ایک پکائے اور دوسرا ہاتھ بٹائے۔ دیکھ بھال کے کارڈ کے ساتھ سیاہ گفٹ باکس میں آتی ہے۔ دونوں بلیڈ پر مفت نام کندہ کروانے کے لیے آرڈر کے بعد واٹس ایپ پر پیغام بھیجیں۔",
    ],
    attributes: specs({
      "Blade length": v("20 cm + 15 cm", "20 + 15 سینٹی میٹر"),
      "Blade steel": DAMASCUS,
      "Hardness (HRC)": hrc("58–60"),
      "Handle material": v("Wooden handles", "لکڑی کے دستے"),
      Weight: v("0.45 kg (pair)", "0.45 کلو (جوڑی)"),
      "Sheath included": GIFT_BOX,
      Origin: WAZIRABAD,
    }),
  },
];

/**
 * The category tree: three top-level categories, then the sword types, knife types and accessory groups. Every
 * category has an EN + UR intro (category page and meta description) and its own photo; a leaf whose only truthful
 * photo is a product's shows that product.
 */
export const FORGE_CATALOGUE: EcommerceSeed = {
  categories: [
    ["Swords|تلواریں", "swords", { img: "1796580802698-3c7d261051b0", desc: ["Hand-forged katanas, talwars, shamshirs and longswords, from battle-ready blades to wall pieces.", "ہاتھ سے ڈھلی کٹانا، تلوار، شمشیر اور لانگ سورڈ، مضبوط استعمال کے بلیڈ سے دیواری سجاوٹ تک۔"] }],
    ["Knives|چاقو", "knives", { img: "1793551279506-32db8b15c035", desc: ["Damascus kitchen knives, hunting and pocket knives, khukris and collectible daggers.", "دمشقی کچن نائف، شکاری اور جیبی چاقو، کُکری اور نوادراتی خنجر۔"] }],
    ["Accessories|لوازمات", "accessories", { img: "1590879401556-5410721f77ef", desc: ["Sheaths, display stands, sharpening and gift boxes to look after your blades and show them off.", "غلاف، ڈسپلے اسٹینڈ، دھار کی سروس اور گفٹ باکس، اپنے بلیڈ کی حفاظت اور نمائش کے لیے۔"] }],
    ["Katana|کٹانا", "katana", { parent: C.swords, img: "1689493720756-af73e2b3ddbd", desc: ["Japanese long swords in clay-tempered 1095 or folded Damascus, with ray-skin handles and lacquered saya.", "مٹی سے ٹیمپر 1095 یا فولڈڈ دمشقی اسٹیل کی جاپانی لمبی تلواریں، رے اسکن دستوں اور لاکھ والی نیام کے ساتھ۔"] }],
    ["Wakizashi & Tanto|واکیزاشی اور ٹانٹو", "wakizashi-tanto", { parent: C.swords, img: "1779167326651-474a62cecc82", desc: ["Short Japanese blades: tanto and matched katana and wakizashi pairs.", "جاپانی چھوٹے بلیڈ: ٹانٹو اور کٹانا و واکیزاشی کی جوڑیاں۔"] }],
    ["Talwar (Mughal & Indo-Persian)|تلوار (مغل اور ہند ایرانی)", "talwar", { parent: C.swords, img: "1787483901624-3c35879b7145", desc: ["Curved swords in the Mughal and Indo-Persian tradition, for collectors, display and weddings.", "مغل اور ہند ایرانی روایت کی خمدار تلواریں، کلیکشن، سجاوٹ اور شادیوں کے لیے۔"] }],
    ["Shamshir & Scimitar|شمشیر اور خمدار تلواریں", "shamshir-scimitar", { parent: C.swords, img: "1787483901771-ea5cca3fe3b4", desc: ["Deeply curved Persian shamshirs and scimitars with calligraphy and engraved blades.", "خطاطی اور کندہ بلیڈ والی گہری خمدار ایرانی شمشیریں۔"] }],
    ["Medieval & Longswords|قرونِ وسطیٰ اور لانگ سورڈ", "medieval-longswords", { parent: C.swords, img: "1578531859022-fb66af8e9d51", desc: ["Double-edged European swords in 5160 spring steel: arming swords and hand-and-a-half longswords.", "5160 اسپرنگ اسٹیل کی دو دھاری یورپی تلواریں: آرمنگ سورڈ اور لانگ سورڈ۔"] }],
    ["Decorative & Wall Swords|آرائشی اور دیواری تلواریں", "decorative-swords", { parent: C.swords, img: "1797322274418-ffd6fef86828", desc: ["Blunt display swords, wall plaques and ceremonial pieces for homes, offices and awards.", "گھروں، دفاتر اور ایوارڈز کے لیے کند دھار ڈسپلے تلواریں، وال پلاک اور رسمی نمونے۔"] }],
    ["Damascus Kitchen|دمشقی کچن نائف", "damascus-kitchen", { parent: C.knives, img: "1778050438966-027fb9e43941", desc: ["Layered Damascus chef knives, santokus and sets, sharpened by hand.", "ہاتھ سے تیز کیے گئے تہہ دار دمشقی شیف نائف، سانتوکو اور سیٹ۔"] }],
    ["Hunting & Outdoor|شکاری اور آؤٹ ڈور", "hunting-outdoor", { parent: C.knives, img: "1613504113118-f2a45ece270e", desc: ["Fixed-blade hunting, tracker and bushcraft knives with leather sheaths.", "چمڑے کے غلاف کے ساتھ فکسڈ بلیڈ شکاری، ٹریکر اور بش کرافٹ چاقو۔"] }],
    ["Folding & Pocket|فولڈنگ اور جیبی چاقو", "folding-pocket", { parent: C.knives, img: "1784897181943-702fb046b999", desc: ["Everyday folding knives that lock open, with wood or G10 handles.", "روزمرہ کے فولڈنگ چاقو جو کھل کر لاک ہوتے ہیں، لکڑی یا G10 دستوں کے ساتھ۔"] }],
    ["Khukri & Machetes|کُکری اور ماچیٹی", "khukri-machetes", { parent: C.knives, img: "1602510904648-cef1a47d92d4", desc: ["Forward-curved khukris and long machetes for chopping, clearing and farm work.", "کاٹنے، صفائی اور کھیت کے کام کے لیے آگے کو خمدار کُکری اور لمبی ماچیٹی۔"] }],
    ["Daggers & Collectibles|خنجر اور نوادرات", "daggers-collectibles", { parent: C.knives, img: "1702287721762-a0b2dc0f0e70", desc: ["Khanjars and inlaid or jewelled daggers for collectors and gifts.", "کلیکٹرز اور تحائف کے لیے خنجر، نقش دار اور نگینوں والے خنجر۔"] }],
    ["Sheaths & Scabbards|غلاف اور نیام", "sheaths-scabbards", { parent: C.accessories, img: "1617568598257-a2edf4c13287", desc: ["Hand-stitched and tooled leather sheaths, cut to fit your blade.", "ہاتھ سے سلے اور نقش دار چمڑے کے غلاف، آپ کے بلیڈ کے ناپ پر۔"] }],
    ["Display Stands & Wall Mounts|ڈسپلے اسٹینڈ اور وال ماؤنٹ", "display-stands", { parent: C.accessories, img: "1780761423578-378dea8c11af", desc: ["Sword racks, knife blocks and magnetic wall strips to show and store blades safely.", "بلیڈ کو محفوظ رکھنے اور سجانے کے لیے تلوار ریک، نائف بلاک اور مقناطیسی وال اسٹرپ۔"] }],
    ["Care & Sharpening|دیکھ بھال اور دھار", "care-sharpening", { parent: C.accessories, img: "1509460364839-ef5b594e0ee8", desc: ["Sharpening and restoration by our smiths, for kitchen knives and old swords.", "ہمارے کاریگروں سے کچن نائف اور پرانی تلواروں کی دھار اور مرمت۔"] }],
    ["Gift Boxes & Engraving|گفٹ باکس اور کندہ کاری", "gift-boxes-engraving", { parent: C.accessories, img: "1778049692415-736a34626d9a", desc: ["Boxed knives and engraved blades for Eid, weddings and corporate gifts.", "عید، شادیوں اور کارپوریٹ تحائف کے لیے ڈبوں میں چاقو اور کندہ بلیڈ۔"] }],
  ],
  pool: [],
  products,
};

/** Section and gallery photos (no product's main photo; forge, workshop and showroom scenes). */
export const FORGE_POOL = [
  "1766940973188-598a6bd59ad6",
  "1775403909624-1d598d64648f",
  "1716469801932-3b1b5494615c",
  "1777621285361-c99fc0b82adc",
  "1747238748512-a4d0f8fc49f3",
  "1747069700316-ad53a2821247",
  "1783668945884-c6a01d9d10b2",
  "1797322273823-b70555044e51",
  "1797322274710-4aa706c639f8",
  "1761050913286-3ed6a6cb74a9",
  "1560848935-ac4acb7444dc",
];

export const FORGE_REVIEWS: Review[] = [
  ["Ordered the custom katana with a red wrap. They sent the sketch on WhatsApp and photos during polishing, and it arrived on day 20 exactly as drawn.", "سرخ لپیٹ والی کسٹم کٹانا آرڈر کی۔ انہوں نے واٹس ایپ پر خاکہ اور پالش کے دوران تصاویر بھیجیں، اور 20ویں دن بالکل خاکے جیسی کٹانا پہنچ گئی۔", "m"],
  ["The Damascus chef knife is the sharpest thing in our kitchen. I paid cash on delivery and it came double-boxed.", "دمشقی شیف نائف ہمارے کچن کی سب سے تیز چیز ہے۔ میں نے کیش آن ڈیلیوری ادائیگی کی اور یہ دوہرے ڈبے میں آیا۔", "f"],
  ["Bought the wedding talwar for my brother's baraat with his name engraved. Everyone asked where it was from.", "بھائی کی بارات کے لیے اس کے نام کے ساتھ کندہ شادی کی تلوار خریدی۔ سب پوچھ رہے تھے کہاں سے لی ہے۔", "f"],
  ["The khukri chops like a small axe and the sheath stitching is solid. It took four days to reach Quetta.", "کُکری چھوٹی کلہاڑی کی طرح کاٹتی ہے اور غلاف کی سلائی مضبوط ہے۔ کوئٹہ پہنچنے میں چار دن لگے۔", "m"],
  ["Sent my grandfather's old talwar for restoration. The rust is gone, the blade shines again and they kept me updated throughout.", "دادا کی پرانی تلوار مرمت کے لیے بھیجی۔ زنگ ختم ہو گیا، بلیڈ پھر سے چمک رہا ہے اور وہ پورا وقت مجھے بتاتے رہے۔", "m"],
  ["The gift-boxed knife pair was perfect for my parents' anniversary. The packaging felt truly premium.", "گفٹ باکس والی نائف جوڑی والدین کی شادی کی سالگرہ کے لیے بہترین رہی۔ پیکنگ واقعی اعلیٰ معیار کی تھی۔", "f"],
];

/**
 * Product reviews of the DEMO store (APPROVED; shown on the product pages, in the rating summary and its JSON-LD).
 * Mixed ratings (3–5) with specific, critical details, each in the language its writer used, about 1 in 3 not linked
 * to a delivered order (no "Verified purchase" badge). Demo hosts are noindex, so this sample markup is never indexed.
 */
export const FORGE_PRODUCT_REVIEWS: ProductReviewSeed[] = [
  { product: "Clay-Tempered Katana – 1095 Carbon Steel", name: "Hamza Qureshi", rating: 5, title: "A real temper line", body: "The hamon is a real clay-temper line, not an acid etch: you can see it change when you tilt the blade under light. No rattle in the guard, and it reached Rawalpindi in three days in a wooden box.", verified: true, daysAgo: 41 },
  { product: "Clay-Tempered Katana – 1095 Carbon Steel", name: "عمران ملک", rating: 4, title: "اچھی دھار، میان تھوڑی ڈھیلی", body: "بلیڈ کی دھار اور توازن بہت اچھا ہے۔ میان شروع میں تھوڑی ڈھیلی تھی، دکان والوں نے واٹس ایپ پر بتایا کہ اندر لکڑی کی پتلی پٹی لگا لیں، اب ٹھیک ہے۔", verified: false, daysAgo: 74 },
  { product: "Damascus Hunting Knife – Walnut Handle", name: "Bilal Ahmed", rating: 5, title: "Holds its edge", body: "Took it on two trips to Kaghan for camp cooking and cleaning fish. It still shaves arm hair, and the walnut handle grips well even when wet.", verified: true, daysAgo: 18 },
  { product: "Damascus Hunting Knife – Walnut Handle", name: "Saad Rehman", rating: 4, title: "Great knife, stiff sheath", body: "The Damascus pattern is even on both sides and the blade came very sharp. The leather sheath was stiff for the first week, so the knife took some effort to pull out. It has softened with use.", verified: true, daysAgo: 56 },
  { product: "Damascus Hunting Knife – Walnut Handle", name: "فیصل اعوان", rating: 5, body: "تحفے کے لیے لیا تھا۔ پیکنگ بہت اچھی تھی اور چاقو تصویر سے بھی زیادہ خوبصورت نکلا۔", verified: false, daysAgo: 102 },
  { product: "Wedding Talwar – Beaded White Scabbard", name: "سارہ خان", rating: 5, title: "بارات میں سب نے پوچھا", body: "بھائی کی بارات کے لیے لی۔ موتیوں والی سفید میان بہت نفیس ہے اور شیروانی کے ساتھ بالکل میچ ہوئی۔ ایک ہفتے میں لاہور پہنچ گئی۔", verified: true, daysAgo: 29 },
  { product: "Wedding Talwar – Beaded White Scabbard", name: "Usman Tariq", rating: 4, title: "Beautiful, a little heavy", body: "Looks stunning and the beadwork is neat. It is heavier than I expected for a ceremonial piece, so the groom should practise holding it before the day. Delivery was on time.", verified: false, daysAgo: 88 },
  { product: "Khukri – Hand-Forged 5160 Steel", name: "Asad Khan", rating: 4, title: "Chops like an axe", body: "Cleared bushes on our farm near Mardan with it. The 5160 steel takes a beating without chipping. My only complaint: the sheath stitching near the tip was a little loose.", verified: true, daysAgo: 33 },
  { product: "Khukri – Hand-Forged 5160 Steel", name: "Zubair Hussain", rating: 3, title: "Strong blade, rough finish", body: "The blade is strong and sharp, but the handle had a few file marks and the finish is rough in places. For the price I expected more polish. It works fine outdoors.", verified: false, daysAgo: 61 },
  { product: "Damascus Kitchen Set – 5 pcs, Olive Wood", name: "Ayesha Siddiqui", rating: 5, title: "Our everyday knives now", body: "Bought the set after our old knives went dull. The chef knife glides through onions and the olive wood handles look lovely on the counter. I oil them every two weeks as the care card says.", verified: true, daysAgo: 12 },
  { product: "Damascus Kitchen Set – 5 pcs, Olive Wood", name: "Mehwish Raza", rating: 4, title: "Very sharp, needs care", body: "Very sharp with a beautiful pattern. I left the paring knife wet once and it got a small spot, so dry them straight away. Their support explained how to remove it.", verified: true, daysAgo: 47 },
  { product: "Hand-Stitched Leather Knife Sheath", name: "نعمان چوہدری", rating: 4, body: "مضبوط چمڑا اور صاف سلائی۔ میرے چار انچ کے چاقو پر بالکل فٹ آیا، بس بیلٹ لوپ تھوڑا تنگ ہے۔", verified: true, daysAgo: 25 },
  { product: "Knife Sharpening Service", name: "Kamran Javed", rating: 5, title: "Like new again", body: "Sent six kitchen knives by courier. They came back in six days, razor sharp and each one wrapped separately. Worth it.", verified: true, daysAgo: 9 },
  { product: "Knife Sharpening Service", name: "Hina Shah", rating: 3, title: "Sharp, but it took longer", body: "The knives came back sharp, but it took almost two weeks instead of the seven days mentioned because of a courier delay. They kept me updated on WhatsApp.", verified: false, daysAgo: 66 },
  { product: "Damascus Chef Knife Pair – Gift Box", name: "رابعہ نوید", rating: 5, title: "بہترین تحفہ", body: "امی ابو کی شادی کی سالگرہ پر دیا۔ گفٹ باکس بہت خوبصورت تھا اور دونوں چاقو بہت تیز ہیں۔", verified: true, daysAgo: 37 },
];

/**
 * Payment settings of the blades-01 DEMO store (merged by prisma/seed.ts). Its COD-off swords and made-to-order
 * advances need a prepaid method, or the demo checkout could not take those orders. The account is a visible
 * placeholder that says "demo store, do not send money": never seed a real-looking bank account, wallet number or
 * payment URL, because any such value could belong to a real person.
 */
export const forgeDemoPayments = () => ({
  bank: {
    enabled: true,
    accounts: [{ bank: "Demo Bank (sample account)", accountTitle: "Damascus Forge (demo store)", accountNumber: "DEMO-0000-0000", iban: "" }],
    instructions: "This is a demo store: please do not send money. Orders placed here are samples and are never shipped.",
    instructionsUr: "یہ ڈیمو اسٹور ہے: براہ کرم کوئی رقم نہ بھیجیں۔ یہاں دیے گئے آرڈر صرف نمونہ ہیں اور کبھی روانہ نہیں کیے جاتے۔",
  },
});

/**
 * The store's FAQ. Payment follows the checkout (quote.ts + the tenant's payment settings): cash on delivery on
 * eligible items, otherwise the prepaid options the store has switched on (the demo: a placeholder bank account,
 * forgeDemoPayments). The answer names no method the store may not offer.
 */
export const forgeFaq = (): Faq[] => [
  [
    "How can I pay?",
    "ادائیگی کیسے کر سکتا ہوں؟",
    "Cash on delivery is available on most knives and accessories. Swords over Rs 30,000 and made-to-order pieces are paid in advance, in full or in part, with one of the prepaid options listed at checkout, such as bank transfer. Every product page shows what you pay now and what you pay on delivery.",
    "زیادہ تر چاقوؤں اور لوازمات پر کیش آن ڈیلیوری دستیاب ہے۔ 30,000 روپے سے مہنگی تلواروں اور آرڈر پر بننے والی اشیاء کی ادائیگی پیشگی ہوتی ہے، پوری یا جزوی، چیک آؤٹ پر دیے گئے کسی پیشگی ادائیگی کے طریقے سے، مثلاً بینک ٹرانسفر۔ ہر پروڈکٹ کے صفحے پر لکھا ہوتا ہے کہ ابھی کتنا ادا کرنا ہے اور ڈیلیوری پر کتنا۔",
  ],
  [
    "How does made to order work?",
    "آرڈر پر تیاری کیسے ہوتی ہے؟",
    "Made-to-order pieces are forged after you order, in 7 to 28 days; the product page shows the time and the advance. The advance is a share of the price (30–50%), a fixed amount per piece, or the full price for services. We confirm the design with you on WhatsApp before we start, and you pay the balance on delivery.",
    "آرڈر پر بننے والی اشیاء آپ کے آرڈر کے بعد 7 سے 28 دن میں ڈھالی جاتی ہیں؛ پروڈکٹ کے صفحے پر وقت اور ایڈوانس درج ہوتا ہے۔ ایڈوانس قیمت کا ایک حصہ (30 سے 50 فیصد)، فی عدد ایک مقررہ رقم، یا سروسز کے لیے پوری قیمت ہوتا ہے۔ کام شروع کرنے سے پہلے ہم واٹس ایپ پر ڈیزائن کی تصدیق کرتے ہیں، اور باقی رقم آپ ڈیلیوری پر ادا کرتے ہیں۔",
  ],
  [
    "How long does delivery take?",
    "ڈیلیوری میں کتنا وقت لگتا ہے؟",
    "In-stock items leave our workshop within 1–2 working days and reach most cities in 2–4 working days. Made-to-order pieces ship as soon as they are ready; the product page shows the expected dispatch date. Every blade is packed in a rigid box with an edge guard.",
    `اسٹاک میں موجود اشیاء ہماری ورکشاپ سے 1 سے 2 ورکنگ دن میں روانہ ہوتی ہیں اور زیادہ تر شہروں میں 2 سے 4 ورکنگ دن میں پہنچ جاتی ہیں۔ آرڈر پر بننے والی اشیاء تیار ہوتے ہی روانہ کی جاتی ہیں؛ متوقع روانگی کی تاریخ پروڈکٹ کے صفحے پر درج ہے۔ ہر بلیڈ دھار کے کور کے ساتھ مضبوط ڈبے میں پیک ہوتا ہے۔`,
  ],
  [
    "Can I return or exchange an item?",
    "کیا میں کوئی چیز واپس یا تبدیل کر سکتا ہوں؟",
    "Unused items in their original packing can be returned within 7 days of delivery; see our returns policy. Custom, engraved and made-to-order pieces are made for you, so they cannot be returned unless they arrive damaged or different from what we agreed.",
    "غیر استعمال شدہ اشیاء اصل پیکنگ میں ڈیلیوری کے 7 دن کے اندر واپس کی جا سکتی ہیں؛ تفصیل ہماری واپسی کی پالیسی میں ہے۔ کسٹم، کندہ اور آرڈر پر بنی اشیاء خاص آپ کے لیے بنتی ہیں، اس لیے یہ واپس نہیں ہوتیں، سوائے اس کے کہ خراب حالت میں پہنچیں یا طے شدہ ڈیزائن سے مختلف ہوں۔",
  ],
  [
    "How do I look after my blade?",
    "اپنے بلیڈ کی دیکھ بھال کیسے کروں؟",
    "Wipe the blade dry after use, keep it out of a leather sheath when damp, and apply a thin coat of oil every few weeks. Never put Damascus or carbon-steel knives in a dishwasher. Store swords horizontally, away from damp walls.",
    "استعمال کے بعد بلیڈ صاف کر کے خشک کریں، نمی ہو تو اسے چمڑے کے غلاف میں نہ رکھیں، اور ہر چند ہفتے بعد تیل کی پتلی تہہ لگائیں۔ دمشقی یا کاربن اسٹیل کے چاقو کبھی ڈش واشر میں نہ ڈالیں۔ تلواریں افقی رکھیں اور نم دیواروں سے دور رکھیں۔",
  ],
  [
    "Who can buy from you?",
    "آپ سے کون خریداری کر سکتا ہے؟",
    "You must be 18 or older to order. Our blades are sold for cooking, collecting, display, sport and outdoor work, and you are responsible for carrying and using them lawfully. Please read our product disclaimer at /policies/disclaimer before you order.",
    "آرڈر کے لیے آپ کی عمر 18 سال یا زیادہ ہونی چاہیے۔ ہمارے بلیڈ کھانا پکانے، کلیکشن، سجاوٹ، کھیل اور آؤٹ ڈور کام کے لیے فروخت ہوتے ہیں، اور انہیں قانون کے مطابق رکھنا اور استعمال کرنا آپ کی ذمہ داری ہے۔ آرڈر سے پہلے ہمارا پروڈکٹ ڈسکلیمر /policies/disclaimer پر ضرور پڑھیں۔",
  ],
];
