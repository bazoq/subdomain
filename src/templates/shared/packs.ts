import { f } from "@/templates/fields";
import { defineSection, type SectionDefinition, type NavItem } from "@/templates/types";
import { ls, type LocalizedString } from "@/lib/i18n";
import { formatPKR } from "@/lib/utils";
import type { CategoryKey } from "@/lib/categories";
import {
  aboutSection,
  brandsSection,
  contactSection,
  ctaSection,
  faqSection,
  featuresSection,
  footerSection,
  gallerySection,
  heroSection,
  hoursSection,
  ltr,
  processSection,
  promoSection,
  seoSection,
  statsSection,
  teamSection,
  testimonialsSection,
  withDefaults,
} from "@/templates/shared/sections";

/**
 * Category "section packs": the ordered list of sections (with Pakistan-specific default
 * copy) that every template of a category ships. Templates may reorder, drop or override
 * defaults through `buildMeta()` in src/templates/catalog/index.ts.
 */

/** "5 days from Rs 45,000" / "5 دن، 45,000 روپے سے" — rupee amounts always go through formatPKR. */
function fromPrice(en: string, ur: string, amount: number): LocalizedString {
  return ls(`${en} from ${formatPKR(amount)}`, `${ur}، ${formatPKR(amount, { lang: "ur" })} سے`);
}

/* ---------- category-specific sections ---------- */

export const featuredProductsSection = defineSection({
  key: "featuredProducts",
  label: "Featured products",
  fields: [
    f.localized("eyebrow", "Small label"),
    f.localized("title", "Title"),
    f.select("mode", "Which products", [
      { value: "featured", label: "Featured products" },
      { value: "newest", label: "Newest products" },
    ]),
    f.number("count", "How many", { min: 4, max: 16 }),
    f.link("cta", "Button"),
  ],
  defaults: { eyebrow: ls("Shop", "شاپ"), title: ls("Featured products", "نمایاں مصنوعات"), mode: "featured", count: 8, cta: { label: ls("View all products", "تمام مصنوعات"), href: "/shop" } },
});

export const collectionsSection = defineSection({
  key: "collections",
  label: "Collections / categories showcase",
  fields: [
    f.localized("eyebrow", "Small label"),
    f.localized("title", "Title"),
    f.repeater("items", "Collections", [f.localized("title", "Title"), f.localized("subtitle", "Subtitle"), f.image("image", "Image"), f.text("href", "Link (e.g. /shop/c/cookware)")], { max: 8 }),
  ],
  defaults: {
    eyebrow: ls("Browse", "دیکھیں"),
    title: ls("Shop by category", "زمرہ کے لحاظ سے خریداری"),
    items: [
      { title: ls("New arrivals", "نئی آمد"), subtitle: ls("Just landed", "ابھی آئے"), image: "", href: "/shop?sort=newest" },
      { title: ls("Best sellers", "بیسٹ سیلرز"), subtitle: ls("Customer favourites", "گاہکوں کے پسندیدہ"), image: "", href: "/shop?sort=featured" },
      { title: ls("Sale", "سیل"), subtitle: ls("Up to 40% off", `${ltr("40%")} تک رعایت`), image: "", href: "/shop?tags=sale" },
    ],
  },
});

export const bannerSection = defineSection({
  key: "banner",
  label: "Promotional banner (image + text)",
  fields: [
    f.localized("eyebrow", "Small label"),
    f.localized("title", "Title"),
    f.localized("text", "Text", { multiline: true }),
    f.image("image", "Image"),
    f.link("cta", "Button"),
    f.select("align", "Image position", [
      { value: "right", label: "Image right" },
      { value: "left", label: "Image left" },
    ]),
  ],
  defaults: {
    eyebrow: ls("Limited time", "محدود وقت"),
    title: ls("Eid collection is here", "عید کلیکشن آ گیا"),
    text: ls("Fresh styles for the season, delivered anywhere in Pakistan with cash on delivery.", "موسم کے تازہ اسٹائل، پاکستان میں کہیں بھی کیش آن ڈیلیوری۔"),
    image: "",
    cta: { label: ls("Shop the collection", "کلیکشن خریدیں"), href: "/shop" },
    align: "right",
  },
});

export const prescriptionCtaSection = defineSection({
  key: "prescriptionCta",
  label: "Upload prescription banner",
  fields: [f.localized("title", "Title"), f.localized("text", "Text", { multiline: true }), f.link("cta", "Button"), f.repeater("points", "Bullet points", [f.localized("text", "Text")], { max: 4 })],
  defaults: {
    title: ls("Have a prescription?", "نسخہ ہے؟"),
    text: ls("Upload a photo of your doctor's prescription and our licensed pharmacist will prepare your order for home delivery.", "اپنے ڈاکٹر کے نسخے کی تصویر اپ لوڈ کریں، ہمارا لائسنس یافتہ فارماسسٹ آپ کا آرڈر ہوم ڈیلیوری کے لیے تیار کرے گا۔"),
    cta: { label: ls("Upload prescription", "نسخہ اپ لوڈ کریں"), href: "/upload-prescription" },
    points: [{ text: ls("Licensed pharmacist verification", "لائسنس یافتہ فارماسسٹ کی تصدیق") }, { text: ls("Genuine medicines only", "صرف اصلی ادویات") }, { text: ls("Discreet, same-day delivery in city", "شہر میں رازداری کے ساتھ اسی دن ڈیلیوری") }],
  },
});

export const craftSection = defineSection({
  key: "craft",
  label: "Craftsmanship story",
  fields: [
    f.localized("eyebrow", "Small label"),
    f.localized("title", "Title"),
    f.richtext("body", "Text"),
    f.images("images", "Images", { max: 4 }),
    f.repeater("steps", "Process steps", [f.localized("title", "Title"), f.localized("text", "Text")], { max: 5 }),
  ],
  defaults: {
    eyebrow: ls("Handcrafted", "ہاتھ سے بنا"),
    title: ls("Forged the traditional way", "روایتی طریقے سے ڈھالے گئے"),
    body: ls("Each blade is hand-forged, heat-treated and polished by master craftsmen using techniques passed down for generations.", "ہر بلیڈ ماہر کاریگر ہاتھ سے ڈھالتے، گرم کر کے سخت کرتے اور پالش کرتے ہیں — نسل در نسل چلی آئی تکنیک سے۔"),
    images: [],
    steps: [
      { title: ls("Forging", "ڈھلائی"), text: ls("High-carbon or Damascus steel shaped by hand.", "ہائی کاربن یا دمشقی اسٹیل، ہاتھ سے ڈھالا ہوا۔") },
      { title: ls("Heat treatment", "ہیٹ ٹریٹمنٹ"), text: ls("Hardened and tempered for a lasting edge.", "دیرپا دھار کے لیے سخت اور ٹیمپرڈ۔") },
      { title: ls("Handle & finish", "ہینڈل اور فنشنگ"), text: ls("Rosewood, bone or brass fittings, hand-polished.", "شیشم، ہڈی یا پیتل کی فٹنگ، ہاتھ سے پالش۔") },
    ],
  },
});

export const featuredMenuSection = defineSection({
  key: "featuredMenu",
  label: "Featured menu items",
  fields: [f.localized("eyebrow", "Small label"), f.localized("title", "Title"), f.number("count", "How many", { min: 3, max: 12 }), f.link("cta", "Button")],
  defaults: { eyebrow: ls("Menu", "مینیو"), title: ls("Customer favourites", "پسندیدہ آئٹمز"), count: 6, cta: { label: ls("View full menu", "مکمل مینیو"), href: "/menu" } },
});

export const dealsSection = defineSection({
  key: "deals",
  label: "Deals & combos",
  fields: [
    f.localized("eyebrow", "Small label"),
    f.localized("title", "Title"),
    f.repeater("items", "Deals", [f.localized("title", "Title"), f.localized("description", "Description"), f.number("price", "Price (Rs)"), f.localized("badge", "Badge (e.g. Save Rs 300)"), f.image("image", "Image")], { max: 6 }),
  ],
  defaults: {
    eyebrow: ls("Save more", "زیادہ بچت"),
    title: ls("Today's deals", "آج کی ڈیلز"),
    items: [
      { title: ls("Family Feast", "فیملی فیسٹ"), description: ls("2 Large pizzas + 1.5L drink + garlic bread", "2 لارج پیزا + 1.5 لٹر ڈرنک + گارلک بریڈ"), price: 2999, badge: ls("Save Rs 600", "600 روپے کی بچت"), image: "" },
      { title: ls("Student Deal", "اسٹوڈنٹ ڈیل"), description: ls("1 Medium pizza + 2 regular drinks", "1 میڈیم پیزا + 2 ریگولر ڈرنکس"), price: 1299, badge: ls("Most popular", "سب سے مقبول"), image: "" },
      // not "Midnight … 11pm-2am": the default opening hours are 10 AM – 10 PM, so a midnight deal contradicted them
      { title: ls("Late Night Deal", "لیٹ نائٹ ڈیل"), description: ls("1 Large pizza + fries, after 8pm", "1 لارج پیزا + فرائز، رات 8 بجے کے بعد"), price: 1599, badge: ls("Evenings only", "صرف شام کو"), image: "" },
    ],
  },
});

export const deliveryAreasSection = defineSection({
  key: "deliveryAreas",
  label: "Delivery areas",
  description: "Fees and minimums come from Delivery zones. This controls the heading and text.",
  fields: [f.localized("title", "Title"), f.localized("text", "Text", { multiline: true })],
  // no "Free delivery above Rs 2,000": restaurant checkout always charges the zone fee (there is no threshold).
  // No minutes either: "Average delivery time 30–45 minutes" contradicted the zone ETAs beside it and the checkout
  // estimate (prep + zone time, ~65–75 min); each zone and the checkout carry the real times.
  defaults: {
    title: ls("We deliver to", "ہم یہاں ڈیلیور کرتے ہیں"),
    text: ls("Delivery fee, minimum order and delivery time depend on your area.", "ڈیلیوری فیس، کم از کم آرڈر اور ڈیلیوری کا وقت آپ کے علاقے کے مطابق ہیں۔"),
  },
});

export const customCakeSection = defineSection({
  key: "customCake",
  label: "Custom cake orders",
  fields: [
    f.localized("title", "Title"),
    f.localized("text", "Text", { multiline: true }),
    f.image("image", "Image"),
    f.link("cta", "Button"),
    // the request form on /custom-cake: one cake (date, flavour, tiers) or a bulk / event order (guest count, boxes)
    f.select("form", "Request form", [
      { value: "cake", label: "Custom cake (one cake)" },
      { value: "bulk", label: "Bulk / event order (guests, boxes)" },
    ]),
  ],
  defaults: {
    form: "cake",
    title: ls("Custom cakes for every celebration", "ہر تقریب کے لیے کسٹم کیک"),
    // notice period matches the /custom-cake page ("at least 24 hours in advance")
    text: ls("Birthdays, weddings, anniversaries or baby showers, tell us your idea and we will bake it. Order at least 24 hours in advance.", "سالگرہ، شادی، اینیورسری یا بے بی شاور — اپنا آئیڈیا بتائیں، ہم بیک کر دیں گے۔ کم از کم 24 گھنٹے پہلے آرڈر کریں۔"),
    image: "",
    cta: { label: ls("Order a custom cake", "کسٹم کیک آرڈر کریں"), href: "/custom-cake" },
  },
});

export const featuredJobsSection = defineSection({
  key: "featuredJobs",
  label: "Latest jobs",
  fields: [f.localized("eyebrow", "Small label"), f.localized("title", "Title"), f.number("count", "How many", { min: 3, max: 12 }), f.link("cta", "Button")],
  defaults: { eyebrow: ls("Jobs", "نوکریاں"), title: ls("Latest openings", "تازہ ترین آسامیاں"), count: 6, cta: { label: ls("Browse all jobs", "تمام نوکریاں"), href: "/jobs" } },
});

export const industriesSection = defineSection({
  key: "industries",
  label: "Industries / sectors",
  fields: [f.localized("eyebrow", "Small label"), f.localized("title", "Title"), f.repeater("items", "Industries", [f.icon("icon", "Icon"), f.localized("title", "Title"), f.text("href", "Link")], { max: 12 })],
  defaults: {
    eyebrow: ls("Sectors", "شعبے"),
    title: ls("Industries we recruit for", "ہم کن صنعتوں کے لیے بھرتی کرتے ہیں"),
    items: [
      { icon: "HardHat", title: ls("Construction", "کنسٹرکشن"), href: "/jobs?q=construction" },
      { icon: "Stethoscope", title: ls("Healthcare", "ہیلتھ کیئر"), href: "/jobs?q=nurse" },
      { icon: "Utensils", title: ls("Hospitality", "ہاسپیٹیلیٹی"), href: "/jobs?q=hotel" },
      { icon: "Truck", title: ls("Drivers & logistics", "ڈرائیورز اور لاجسٹکس"), href: "/jobs?q=driver" },
      { icon: "Cpu", title: ls("IT & engineering", "آئی ٹی اور انجینئرنگ"), href: "/jobs?q=engineer" },
      { icon: "ShieldCheck", title: ls("Security", "سیکیورٹی"), href: "/jobs?q=security" },
    ],
  },
});

export const employersCtaSection = defineSection({
  key: "employersCta",
  label: "For employers",
  // The band on the home page, plus the /employers page copy: its title and form heading (blank: neutral "Hire through
  // us" / "Send your requirement"), its intro (blank: the band text, unless that is still this pack default), its
  // hiring steps (none: neutral employer-side steps) and the request-form examples.
  fields: [
    f.localized("title", "Title"),
    f.localized("text", "Text", { multiline: true }),
    f.link("cta", "Button"),
    f.image("image", "Image"),
    f.localized("pageTitle", "Employers page: title", { help: "Heading of the /employers page. Leave blank for “Hire through us”." }),
    f.localized("pageIntro", "Employers page: intro", { multiline: true, help: "Shown under the /employers title. Leave blank to use the text above." }),
    f.repeater("steps", "Employers page: hiring steps", [f.icon("icon", "Icon"), f.localized("title", "Step"), f.localized("text", "Text")], { max: 6, help: "Leave empty for the standard four steps." }),
    f.localized("formTitle", "Employers page: form heading", { help: "Heading above the request form. Leave blank for “Send your requirement”." }),
    f.localized("positionsExample", "Request form: positions example", { help: "Placeholder of the positions field, e.g. “e.g. Drivers, Electricians”." }),
    f.localized("locationExample", "Request form: location example", { help: "Placeholder of the location field, e.g. “e.g. Lahore, Dubai or remote”." }),
  ],
  defaults: {
    title: ls("Hiring? We find you the right people, fast.", "بھرتی کرنی ہے؟ ہم آپ کو صحیح لوگ جلد فراہم کرتے ہیں۔"),
    text: ls("Pre-screened candidates, medical and document processing, and full visa support for Gulf and local employers.", "پہلے سے جانچے گئے امیدوار، میڈیکل اور دستاویزات کی پروسیسنگ، اور خلیجی و مقامی آجروں کے لیے مکمل ویزا سپورٹ۔"),
    cta: { label: ls("Request staff", "عملہ درکار ہے"), href: "/employers" },
    image: "",
    pageTitle: ls(""),
    pageIntro: ls(""),
    steps: [] as { icon: string; title: LocalizedString; text: LocalizedString }[],
    formTitle: ls(""),
    positionsExample: ls(""),
    locationExample: ls(""),
  },
});

export const featuredPackagesSection = defineSection({
  key: "featuredPackages",
  label: "Featured packages",
  fields: [f.localized("eyebrow", "Small label"), f.localized("title", "Title"), f.number("count", "How many", { min: 3, max: 12 }), f.link("cta", "Button")],
  defaults: { eyebrow: ls("Handpicked trips", "چنیدہ سفر"), title: ls("Popular packages", "مقبول پیکجز"), count: 6, cta: { label: ls("View all packages", "تمام پیکجز"), href: "/packages" } },
});

export const destinationsSection = defineSection({
  key: "destinations",
  label: "Destinations",
  fields: [f.localized("eyebrow", "Small label"), f.localized("title", "Title"), f.repeater("items", "Destinations", [f.localized("name", "Name"), f.image("image", "Image"), f.text("href", "Link"), f.localized("note", "Note (e.g. from Rs 45,000)")], { max: 8 })],
  defaults: {
    eyebrow: ls("Explore", "دریافت کریں"),
    title: ls("Top destinations", "مقبول مقامات"),
    items: [
      // links and "from" prices match the starter packages (Umrah Economy, Hunza 5 days, Dubai 4 days, Baku 5 days)
      { name: ls("Makkah & Madinah", "مکہ اور مدینہ"), image: "", href: "/packages?kind=UMRAH", note: fromPrice("Umrah", "عمرہ", 245_000) },
      { name: ls("Hunza & Skardu", "ہنزہ اور سکردو"), image: "", href: "/packages?destination=Gilgit", note: fromPrice("5 days", "5 دن", 38_000) },
      { name: ls("Dubai", "دبئی"), image: "", href: "/packages?destination=Dubai", note: fromPrice("4 days", "4 دن", 145_000) },
      { name: ls("Baku, Azerbaijan", "باکو، آذربائیجان"), image: "", href: "/packages?destination=Baku", note: fromPrice("5 days", "5 دن", 172_000) },
    ],
  },
});

export const umrahSection = defineSection({
  key: "umrah",
  label: "Umrah / Hajj highlight",
  fields: [f.localized("title", "Title"), f.localized("text", "Text", { multiline: true }), f.image("image", "Image"), f.link("cta", "Button"), f.repeater("points", "Highlights", [f.localized("text", "Text")], { max: 5 })],
  defaults: {
    title: ls("Umrah packages with complete peace of mind", "مکمل اطمینان کے ساتھ عمرہ پیکجز"),
    text: ls("Hotels near Haram, direct flights, Ziyarat tours and 24/7 support in Saudi Arabia. Group and family departures every week.", "حرم کے قریب ہوٹل، براہ راست پروازیں، زیارات اور سعودی عرب میں 24/7 سپورٹ۔ ہر ہفتے گروپ اور فیملی روانگیاں۔"),
    image: "",
    cta: { label: ls("See Umrah packages", "عمرہ پیکجز دیکھیں"), href: "/packages?kind=UMRAH" },
    points: [{ text: ls("Ministry-approved agency", "وزارت سے منظور شدہ ایجنسی") }, { text: ls("Hotels within walking distance of Haram", "حرم سے پیدل فاصلے پر ہوٹل") }, { text: ls("Visa, flights and transport included", "ویزا، پروازیں اور ٹرانسپورٹ شامل") }],
  },
});

export const featuredPropertiesSection = defineSection({
  key: "featuredProperties",
  label: "Featured properties",
  fields: [f.localized("eyebrow", "Small label"), f.localized("title", "Title"), f.number("count", "How many", { min: 3, max: 12 }), f.link("cta", "Button")],
  defaults: { eyebrow: ls("Listings", "لسٹنگز"), title: ls("Featured properties", "نمایاں پراپرٹیز"), count: 6, cta: { label: ls("View all properties", "تمام پراپرٹیز"), href: "/properties" } },
});

export const areasSection = defineSection({
  key: "areas",
  label: "Popular areas",
  fields: [f.localized("eyebrow", "Small label"), f.localized("title", "Title"), f.repeater("items", "Areas", [f.localized("name", "Area"), f.image("image", "Image"), f.text("href", "Link"), f.localized("note", "Note")], { max: 8 })],
  // `name` is localized (Urdu area names on Urdu pages); rows saved when it was plain text coerce to { en } on read
  defaults: {
    eyebrow: ls("Locations", "مقامات"),
    title: ls("Browse by area", "علاقے کے لحاظ سے دیکھیں"),
    items: [
      { name: ls("DHA Lahore", "ڈی ایچ اے لاہور"), image: "", href: "/properties?city=Lahore&q=DHA", note: ls("Plots, houses, commercial", "پلاٹ، گھر، کمرشل") },
      { name: ls("Bahria Town", "بحریہ ٹاؤن"), image: "", href: "/properties?q=Bahria", note: ls("Ready houses & plots", "تیار گھر اور پلاٹ") },
      { name: ls("Gulberg", "گلبرگ"), image: "", href: "/properties?q=Gulberg", note: ls("Apartments & offices", "اپارٹمنٹ اور دفاتر") },
      { name: ls("Johar Town", "جوہر ٹاؤن"), image: "", href: "/properties?q=Johar", note: ls("Family homes", "فیملی گھر") },
    ],
  },
});

export const plansSection = defineSection({
  key: "plans",
  label: "Membership plans heading",
  description: "Plans are managed under Membership plans. This controls the heading.",
  fields: [f.localized("eyebrow", "Small label"), f.localized("title", "Title"), f.localized("subtitle", "Subtitle")],
  // not "Cancel anytime": that contradicts prepaid quarterly/annual plans. /plans shows this subtitle under its h1 too.
  defaults: { eyebrow: ls("Pricing", "قیمتیں"), title: ls("Membership plans", "ممبرشپ پلانز"), subtitle: ls("No hidden fees. Upgrade or pause any time.", "کوئی پوشیدہ فیس نہیں۔ کسی بھی وقت اپ گریڈ یا روکیں۔") },
});

export const classesSection = defineSection({
  key: "classes",
  label: "Class timetable heading",
  fields: [f.localized("eyebrow", "Small label"), f.localized("title", "Title"), f.localized("subtitle", "Subtitle")],
  defaults: { eyebrow: ls("Schedule", "شیڈول"), title: ls("Weekly classes", "ہفتہ وار کلاسز"), subtitle: ls("Separate ladies timings available.", "خواتین کے علیحدہ اوقات دستیاب۔") },
});

export const practiceAreasSection = defineSection({
  key: "practiceAreas",
  label: "Practice areas heading",
  description: "Areas are managed under Practice areas. This controls the heading.",
  fields: [f.localized("eyebrow", "Small label"), f.localized("title", "Title"), f.localized("subtitle", "Subtitle")],
  defaults: { eyebrow: ls("Expertise", "مہارت"), title: ls("Practice areas", "شعبہ جات"), subtitle: ls("Civil, criminal, family and corporate matters across Pakistan.", "پاکستان بھر میں دیوانی، فوجداری، خاندانی اور کارپوریٹ معاملات۔") },
});

export const servicesSection = defineSection({
  key: "services",
  label: "Services heading",
  description: "Services are managed under Services. This controls the heading.",
  fields: [f.localized("eyebrow", "Small label"), f.localized("title", "Title"), f.localized("subtitle", "Subtitle"), f.number("count", "How many to show", { min: 3, max: 12 })],
  defaults: { eyebrow: ls("Services", "خدمات"), title: ls("What we offer", "ہم کیا پیش کرتے ہیں"), subtitle: ls(""), count: 6 },
});

export const portfolioSection = defineSection({
  key: "portfolio",
  label: "Portfolio / work samples",
  description: "Images come from Gallery (album: portfolio).",
  fields: [f.localized("eyebrow", "Small label"), f.localized("title", "Title"), f.text("album", "Album")],
  defaults: { eyebrow: ls("Portfolio", "پورٹ فولیو"), title: ls("Recent work", "حالیہ کام"), album: "portfolio" },
});

export const transformationsSection = defineSection({
  key: "transformations",
  label: "Transformations gallery",
  description: "Images come from Gallery (album: transformations).",
  fields: [f.localized("eyebrow", "Small label"), f.localized("title", "Title"), f.text("album", "Album")],
  defaults: { eyebrow: ls("Results", "نتائج"), title: ls("Real transformations", "حقیقی تبدیلیاں"), album: "transformations" },
});

/**
 * Contact section that also stores the contact-form subjects (travel, printing, real-estate, gym, law and recruiting
 * templates offer niche ones: "Visit visa", "Signboards", "Pilates", "Corporate advisory" …). Every pack with a contact
 * section uses it (the storefront and restaurant packs have none). ContactBlock's `sectionSubjects` reads `data.subjects`, so the home contact block and
 * the shared /contact page offer the same list. Each item is `{ en, ur }`, the LocalizedString shape that reader takes
 * (a repeater of `{ label }` would not match it). Empty means the template's / category's standard list. Saved rows
 * without the key get the catalog default through the defaults merge, so no re-seed is needed.
 */
export const contactWithSubjectsSection = defineSection({
  ...contactSection,
  fields: [
    ...contactSection.fields,
    f.repeater("subjects", "Contact form subjects", [f.text("en", "Subject (English)", { maxLength: 60 }), f.text("ur", "Subject (اردو)", { maxLength: 60 })], {
      max: 10,
      itemLabel: "Subject",
      help: "The choices in the contact form's subject list, on the home page and on /contact. Leave empty for the standard list.",
    }),
  ],
  defaults: { ...contactSection.defaults, subjects: [] },
});

/* ---------- packs ---------- */

type Pack = { sections: SectionDefinition[]; nav: NavItem[] };

const nav = (items: [string, string, string?][]): NavItem[] => items.map(([en, href, ur]) => ({ label: ls(en, ur), href }));

const shopNav = nav([["Home", "/", "ہوم"], ["Shop", "/shop", "شاپ"], ["About", "/#about", "ہمارے بارے میں"], ["Contact", "/contact", "رابطہ"]]);

/** Footer with category-specific quick links ([en, href, ur]); "About" always points at `/#about` so it works off the home page. */
function footerWith(links: [string, string, string][], about?: LocalizedString) {
  return withDefaults(footerSection, {
    ...(about ? { about } : {}),
    columns: [{ title: ls("Quick links", "فوری لنکس"), links: links.map(([en, href, ur]) => ({ label: ls(en, ur), href })) }],
  });
}

/** About block with real starter copy; highlights are [en, ur, icon]. */
function aboutWith(o: { eyebrow?: LocalizedString; title: LocalizedString; body: LocalizedString; highlights: [string, string, string][] }) {
  return withDefaults(aboutSection, {
    ...(o.eyebrow ? { eyebrow: o.eyebrow } : {}),
    title: o.title,
    body: o.body,
    highlights: o.highlights.map(([en, ur, icon]) => ({ text: ls(en, ur), icon })),
  });
}

const HOME: [string, string, string] = ["Home", "/", "ہوم"];
const ABOUT: [string, string, string] = ["About", "/#about", "ہمارے بارے میں"];
const CONTACT: [string, string, string] = ["Contact", "/contact", "رابطہ"];

/** `footer` is the footer tagline: the section default ("across Pakistan") undersells a worldwide or same-day-in-the-city store. */
type EcomCopy = { about: Parameters<typeof aboutWith>[0]; banner: Partial<typeof bannerSection.defaults>; footer: LocalizedString };

/** Per-category About, promotional banner and footer copy (the section defaults are generic / clothing-specific). */
const ECOM_COPY: Record<string, EcomCopy> = {
  kitchen: {
    about: {
      title: ls("Stocking Pakistani kitchens for years", "برسوں سے پاکستانی کچن کی خدمت"),
      body: ls(
        "We started with a small cookware counter and grew into a one-stop kitchen store. Every pot, pan and appliance we sell is one we would use at home, from trusted local and international brands, at fair prices.",
        "ہم نے ایک چھوٹے کک ویئر کاؤنٹر سے آغاز کیا اور آج کچن کا مکمل اسٹور ہیں۔ ہم جو بھی برتن اور اپلائنس بیچتے ہیں وہ ایسا ہے جو ہم خود گھر میں استعمال کریں — معتبر مقامی اور بین الاقوامی برانڈز، مناسب قیمتوں پر۔",
      ),
      highlights: [["Genuine brands with warranty", "وارنٹی کے ساتھ اصل برانڈز", "ShieldCheck"], ["Cash on delivery nationwide", "ملک بھر میں کیش آن ڈیلیوری", "Truck"], ["Easy 7-day exchange", "7 دن میں آسان تبدیلی", "RefreshCw"]],
    },
    banner: { eyebrow: ls("Limited time", "محدود وقت"), title: ls("Upgrade your kitchen", "اپنے کچن کو اپ گریڈ کریں"), text: ls("Cookware sets, crockery and appliances at special prices, delivered anywhere in Pakistan with cash on delivery.", "کک ویئر سیٹس، کراکری اور اپلائنسز خصوصی قیمتوں پر، پاکستان میں کہیں بھی کیش آن ڈیلیوری۔"), cta: { label: ls("Shop kitchen deals", "کچن ڈیلز دیکھیں"), href: "/shop" } },
    footer: ls("Cookware, crockery and appliances, delivered across Pakistan with cash on delivery.", "کک ویئر، کراکری اور اپلائنسز — پاکستان بھر میں کیش آن ڈیلیوری۔"),
  },
  clothing: {
    about: {
      title: ls("Designed in Pakistan, made to be worn", "پاکستان میں ڈیزائن، پہننے کے لیے تیار"),
      body: ls(
        "Our collections are designed in-house and stitched by skilled local artisans. From everyday lawn to festive pret, we focus on comfortable fabrics, honest prices and fits that work for real people.",
        "ہمارے کلیکشن ہماری اپنی ٹیم ڈیزائن کرتی ہے اور ماہر مقامی کاریگر سلائی کرتے ہیں۔ روزمرہ لان سے تہوار کے پریٹ تک، ہماری توجہ آرام دہ کپڑے، مناسب قیمتوں اور درست فٹنگ پر ہے۔",
      ),
      highlights: [["Premium fabrics", "اعلیٰ معیار کا کپڑا", "Sparkles"], ["Free size exchange", "سائز کی مفت تبدیلی", "RefreshCw"], ["Cash on delivery nationwide", "ملک بھر میں کیش آن ڈیلیوری", "Truck"]],
    },
    banner: {},
    footer: ls("Designed in Pakistan. Cash on delivery and free size exchange nationwide.", "پاکستان میں ڈیزائن۔ ملک بھر میں کیش آن ڈیلیوری اور سائز کی مفت تبدیلی۔"),
  },
  shoes: {
    about: {
      title: ls("Comfort in every step", "ہر قدم میں آرام"),
      body: ls(
        "We make and source footwear for Pakistani weather and roads: cushioned soles, durable stitching and sizes for the whole family. If the size is not right, exchange it free.",
        "ہم پاکستانی موسم اور سڑکوں کے لیے جوتے بناتے اور منتخب کرتے ہیں: نرم تلوے، مضبوط سلائی اور پورے خاندان کے سائز۔ اگر سائز درست نہ ہو تو مفت تبدیل کریں۔",
      ),
      highlights: [["Cushioned, durable soles", "نرم اور پائیدار تلوے", "Footprints"], ["Free size exchange", "سائز کی مفت تبدیلی", "RefreshCw"], ["Cash on delivery nationwide", "ملک بھر میں کیش آن ڈیلیوری", "Truck"]],
    },
    banner: { eyebrow: ls("New season", "نیا سیزن"), title: ls("Fresh pairs just landed", "نئے جوتے آ گئے"), text: ls("Sneakers, formal shoes and sandals for the season, with free size exchange and cash on delivery across Pakistan.", "سیزن کے اسنیکرز، فارمل جوتے اور سینڈل — سائز کی مفت تبدیلی اور پاکستان بھر میں کیش آن ڈیلیوری۔"), cta: { label: ls("Shop new arrivals", "نئی آمد دیکھیں"), href: "/shop?sort=newest" } },
    footer: ls("Comfortable footwear for the whole family, delivered across Pakistan.", "پورے خاندان کے لیے آرام دہ جوتے — پاکستان بھر میں ڈیلیوری۔"),
  },
  gifts: {
    about: {
      title: ls("Thoughtful gifts, delivered with care", "سوچ سمجھ کر چنے تحائف، احتیاط سے پہنچائے گئے"),
      body: ls(
        "We hand-pack every gift box, flower bouquet and personalised keepsake ourselves, add your message, and deliver it on time, the same day within the city.",
        "ہر گفٹ باکس، پھولوں کا گلدستہ اور پرسنلائزڈ تحفہ ہم خود پیک کرتے ہیں، آپ کا پیغام شامل کرتے ہیں اور وقت پر پہنچاتے ہیں — شہر میں اسی دن۔",
      ),
      highlights: [["Hand-packed with your message", "آپ کے پیغام کے ساتھ ہاتھ سے پیک", "Gift"], ["Same-day delivery in the city", "شہر میں اسی دن ڈیلیوری", "Truck"], ["Personalisation available", "پرسنلائزیشن دستیاب", "Sparkles"]],
    },
    banner: { eyebrow: ls("Occasions", "مواقع"), title: ls("A gift for every occasion", "ہر موقع کے لیے تحفہ"), text: ls("Birthdays, Eid, weddings and anniversaries: curated boxes and flowers delivered the same day in the city.", "سالگرہ، عید، شادی اور اینیورسری: منتخب گفٹ باکس اور پھول، شہر میں اسی دن ڈیلیوری۔"), cta: { label: ls("Find a gift", "تحفہ تلاش کریں"), href: "/shop" } },
    footer: ls("Hand-packed gifts and flowers, delivered the same day in the city.", "ہاتھ سے پیک تحائف اور پھول — شہر میں اسی دن ڈیلیوری۔"),
  },
  blades: {
    about: {
      title: ls("Three generations of bladesmiths", "بلیڈ سازوں کی تین نسلیں"),
      body: ls(
        "Our workshop in Wazirabad has forged knives and swords for three generations. Every blade is shaped, heat-treated and finished by hand, then checked for balance and edge before it leaves.",
        "وزیرآباد میں ہماری ورکشاپ تین نسلوں سے چھریاں اور تلواریں ڈھال رہی ہے۔ ہر بلیڈ ہاتھ سے بنایا، سخت کیا اور فنش کیا جاتا ہے، پھر روانگی سے پہلے توازن اور دھار کی جانچ ہوتی ہے۔",
      ),
      highlights: [["Hand-forged in Wazirabad", "وزیرآباد میں ہاتھ سے ڈھالے گئے", "Hammer"], ["Genuine Damascus & high-carbon steel", "اصلی دمشقی اور ہائی کاربن اسٹیل", "ShieldCheck"], ["Worldwide shipping", "دنیا بھر میں شپنگ", "Globe"]],
    },
    banner: { eyebrow: ls("Collector's pick", "کلیکٹر کا انتخاب"), title: ls("New Damascus pieces in stock", "نئے دمشقی بلیڈ دستیاب"), text: ls("Limited hand-forged knives and swords, each one unique, shipped securely across Pakistan and worldwide.", "محدود تعداد میں ہاتھ سے بنی چھریاں اور تلواریں، ہر ایک منفرد، پاکستان اور دنیا بھر میں محفوظ شپنگ۔"), cta: { label: ls("See the collection", "کلیکشن دیکھیں"), href: "/shop" } },
    footer: ls("Hand-forged in Wazirabad. Shipping across Pakistan and worldwide.", "وزیرآباد میں ہاتھ سے ڈھالے گئے۔ پاکستان اور دنیا بھر میں شپنگ۔"),
  },
  sports: {
    about: {
      title: ls("Gear from the home of sports goods", "کھیلوں کے سامان کے گھر سے"),
      body: ls(
        "We work directly with makers in Sialkot and stock trusted global brands, so you get match-quality cricket, football and fitness gear at honest prices, delivered to your door.",
        "ہم سیالکوٹ کے کاریگروں سے براہِ راست کام کرتے ہیں اور معتبر عالمی برانڈز رکھتے ہیں، تاکہ آپ کو میچ کوالٹی کرکٹ، فٹبال اور فٹنس کا سامان مناسب قیمت پر گھر بیٹھے ملے۔",
      ),
      highlights: [["Direct from Sialkot makers", "سیالکوٹ کے کاریگروں سے براہِ راست", "Trophy"], ["Genuine brands", "اصل برانڈز", "ShieldCheck"], ["Cash on delivery nationwide", "ملک بھر میں کیش آن ڈیلیوری", "Truck"]],
    },
    banner: { eyebrow: ls("Season sale", "سیزن سیل"), title: ls("Get match-ready", "میچ کے لیے تیار ہو جائیں"), text: ls("Bats, balls, kits and fitness gear at season prices, delivered anywhere in Pakistan with cash on delivery.", "بیٹ، گیندیں، کٹس اور فٹنس کا سامان سیزن کی قیمتوں پر، پاکستان میں کہیں بھی کیش آن ڈیلیوری۔"), cta: { label: ls("Shop gear", "سامان خریدیں"), href: "/shop" } },
    footer: ls("Match-quality gear from Sialkot makers and global brands, delivered across Pakistan.", "سیالکوٹ کے کاریگروں اور عالمی برانڈز کا میچ کوالٹی سامان — پاکستان بھر میں ڈیلیوری۔"),
  },
  electronics: {
    about: {
      title: ls("Genuine tech, honest advice", "اصل ٹیکنالوجی، ایماندار مشورہ"),
      body: ls(
        "We sell only PTA-approved phones and genuine laptops and appliances with official warranty. Our team helps you pick the right model for your budget and supports you after the sale.",
        "ہم صرف پی ٹی اے سے منظور شدہ فون اور آفیشل وارنٹی والے اصل لیپ ٹاپ اور اپلائنسز بیچتے ہیں۔ ہماری ٹیم آپ کے بجٹ کے مطابق درست ماڈل چننے میں مدد کرتی ہے اور خریداری کے بعد بھی ساتھ رہتی ہے۔",
      ),
      highlights: [["Official warranty", "آفیشل وارنٹی", "ShieldCheck"], ["PTA-approved phones", "پی ٹی اے منظور شدہ فون", "BadgeCheck"], ["After-sales support", "خریداری کے بعد سپورٹ", "Headset"]],
    },
    banner: { eyebrow: ls("Limited time", "محدود وقت"), title: ls("New phones and laptops are in", "نئے فون اور لیپ ٹاپ آ گئے"), text: ls("The latest models with official warranty and easy installments, delivered nationwide with cash on delivery.", "آفیشل وارنٹی اور آسان اقساط کے ساتھ جدید ماڈلز، ملک بھر میں کیش آن ڈیلیوری۔"), cta: { label: ls("Shop new arrivals", "نئی آمد دیکھیں"), href: "/shop?sort=newest" } },
    footer: ls("Genuine tech with official warranty, delivered across Pakistan.", "آفیشل وارنٹی کے ساتھ اصل ٹیکنالوجی — پاکستان بھر میں ڈیلیوری۔"),
  },
  medical: {
    about: {
      title: ls("A licensed pharmacy you can trust", "لائسنس یافتہ فارمیسی جس پر آپ بھروسہ کر سکیں"),
      body: ls(
        "Our licensed pharmacists check every prescription and every batch. We source only from authorised distributors and deliver medicines discreetly to your door.",
        "ہمارے لائسنس یافتہ فارماسسٹ ہر نسخہ اور ہر بیچ چیک کرتے ہیں۔ ہم صرف مجاز ڈسٹری بیوٹرز سے ادویات لیتے ہیں اور رازداری سے آپ کے دروازے تک پہنچاتے ہیں۔",
      ),
      highlights: [["Genuine medicines only", "صرف اصلی ادویات", "ShieldCheck"], ["Pharmacist on call", "فارماسسٹ سے مشورہ", "Stethoscope"], ["Discreet home delivery", "رازداری سے ہوم ڈیلیوری", "Truck"]],
    },
    banner: { eyebrow: ls("Health & wellness", "صحت اور تندرستی"), title: ls("Monthly medicines, delivered on time", "ماہانہ ادویات، وقت پر"), text: ls("Order your regular medicines, vitamins and baby care in one go and get them delivered to your door.", "اپنی باقاعدہ ادویات، وٹامنز اور بے بی کیئر ایک ساتھ آرڈر کریں اور گھر پر وصول کریں۔"), cta: { label: ls("Shop wellness", "ویلنس مصنوعات دیکھیں"), href: "/shop" } },
    footer: ls("A licensed pharmacy delivering genuine medicines to your door.", "لائسنس یافتہ فارمیسی — اصلی ادویات آپ کے دروازے تک۔"),
  },
};

/** Text brand names for the brands strip (logos can be uploaded later; names render as text meanwhile). */
const BRANDS_BY_CAT: Record<string, string[]> = {
  electronics: ["Samsung", "Apple", "Xiaomi", "Infinix", "Dell", "HP", "Haier", "Dawlance"],
  sports: ["CA Sports", "MB Malik", "Gray-Nicolls", "Adidas", "Nike", "Puma", "Yonex", "Forward"],
};

export function ecommercePack(category: CategoryKey): Pack {
  const heroByCat: Record<string, Partial<typeof heroSection.defaults>> = {
    kitchen: { eyebrow: ls("Kitchen essentials", "کچن کی ضروریات"), title: ls("Everything your kitchen needs", "آپ کے کچن کی ہر ضرورت"), subtitle: ls("Cookware, crockery, appliances and tools from trusted brands. Cash on delivery across Pakistan.", "معتبر برانڈز کے کک ویئر، کراکری، اپلائنسز اور ٹولز۔ پاکستان بھر میں کیش آن ڈیلیوری۔"), primaryCta: { label: ls("Shop now", "ابھی خریدیں"), href: "/shop" } },
    clothing: { eyebrow: ls("New season", "نیا سیزن"), title: ls("Wear what you love", "پہنیں جو آپ کو پسند ہے"), subtitle: ls("Lawn, pret and unstitched collections designed in Pakistan. Free exchanges, cash on delivery.", "پاکستان میں ڈیزائن کیے گئے لان، پریٹ اور ان اسٹچڈ کلیکشن۔ مفت تبدیلی، کیش آن ڈیلیوری۔"), primaryCta: { label: ls("Shop collection", "کلیکشن خریدیں"), href: "/shop" } },
    shoes: { eyebrow: ls("Step in style", "اسٹائل سے قدم بڑھائیں"), title: ls("Shoes made for Pakistani roads", "پاکستانی سڑکوں کے لیے بنے جوتے"), subtitle: ls("Comfort-first footwear for men, women and kids. Easy size exchange, cash on delivery.", "مردوں، خواتین اور بچوں کے لیے آرام دہ جوتے۔ آسان سائز تبدیلی، کیش آن ڈیلیوری۔"), primaryCta: { label: ls("Shop shoes", "جوتے خریدیں"), href: "/shop" } },
    gifts: { eyebrow: ls("Make it special", "اسے خاص بنائیں"), title: ls("Gifts that say it for you", "تحائف جو آپ کے جذبات بیان کریں"), subtitle: ls("Curated gift boxes, flowers and personalised keepsakes delivered the same day in the city.", "منتخب گفٹ باکس، پھول اور پرسنلائزڈ تحائف — شہر میں اسی دن ڈیلیوری۔"), primaryCta: { label: ls("Find a gift", "تحفہ تلاش کریں"), href: "/shop" } },
    blades: { eyebrow: ls("Hand-forged in Wazirabad", "وزیرآباد میں ہاتھ سے ڈھالے گئے"), title: ls("Blades with a soul", "روح رکھنے والے بلیڈ"), subtitle: ls("Damascus and high-carbon knives, swords and collectibles crafted by master smiths. Worldwide shipping available.", "ماہر کاریگروں کے بنائے دمشقی اور ہائی کاربن چھریاں، تلواریں اور نوادرات۔ دنیا بھر میں شپنگ دستیاب۔"), primaryCta: { label: ls("Explore the collection", "کلیکشن دیکھیں"), href: "/shop" } },
    sports: { eyebrow: ls("Play harder", "کھیل میں آگے"), title: ls("Gear up for every game", "ہر کھیل کے لیے تیار ہو جائیں"), subtitle: ls("Cricket, football, fitness and sportswear from Sialkot's finest makers and global brands.", "سیالکوٹ کے بہترین کاریگروں اور عالمی برانڈز کا کرکٹ، فٹبال، فٹنس اور اسپورٹس ویئر۔"), primaryCta: { label: ls("Shop gear", "سامان خریدیں"), href: "/shop" } },
    electronics: { eyebrow: ls("Official warranty", "آفیشل وارنٹی"), title: ls("Latest tech, honest prices", "جدید ٹیکنالوجی، مناسب قیمتیں"), subtitle: ls("Mobiles, laptops and home appliances with official warranty and cash on delivery nationwide.", "موبائل، لیپ ٹاپ اور گھریلو اپلائنسز، آفیشل وارنٹی اور ملک بھر میں کیش آن ڈیلیوری کے ساتھ۔"), primaryCta: { label: ls("Shop electronics", "الیکٹرانکس خریدیں"), href: "/shop" } },
    medical: { eyebrow: ls("Licensed pharmacy", "لائسنس یافتہ فارمیسی"), title: ls("Medicines delivered to your door", "ادویات آپ کے دروازے تک"), subtitle: ls("Genuine medicines, baby care and wellness products with pharmacist support. Upload your prescription in seconds.", "اصلی ادویات، بے بی کیئر اور صحت کی مصنوعات، فارماسسٹ کی معاونت کے ساتھ۔ اپنا نسخہ سیکنڈوں میں اپ لوڈ کریں۔"), primaryCta: { label: ls("Shop now", "ابھی خریدیں"), href: "/shop" }, secondaryCta: { label: ls("Upload prescription", "نسخہ اپ لوڈ کریں"), href: "/upload-prescription" } },
  };
  const copy = ECOM_COPY[category];
  const sections: SectionDefinition[] = [
    withDefaults(heroSection, heroByCat[category] ?? {}),
    promoSection,
    collectionsSection,
    featuredProductsSection,
    ...(category === "medical" ? [prescriptionCtaSection] : []),
    ...(category === "blades" ? [craftSection] : []),
    withDefaults(bannerSection, copy?.banner ?? {}),
    featuresSection,
    copy ? aboutWith(copy.about) : aboutSection,
    ...(category === "electronics" || category === "sports" ? [withDefaults(brandsSection, { logos: (BRANDS_BY_CAT[category] ?? []).map((name) => ({ name, image: "" })) })] : []),
    // album "general" is where gallery uploads (and the demo seed) land by default; "lookbook" left the section empty
    ...(category === "clothing" || category === "shoes" || category === "gifts" ? [withDefaults(gallerySection, { eyebrow: ls("Lookbook", "لُک بُک"), title: ls("As seen on our customers", "ہمارے گاہکوں کی پسند"), album: "general" })] : []),
    statsSection,
    testimonialsSection,
    faqSection,
    ctaSection,
    footerWith(
      category === "medical" ? [HOME, ["Shop", "/shop", "شاپ"], ["Upload prescription", "/upload-prescription", "نسخہ اپ لوڈ کریں"], ABOUT, CONTACT] : [HOME, ["Shop", "/shop", "شاپ"], ["New arrivals", "/shop?sort=newest", "نئی آمد"], ABOUT, CONTACT],
      copy?.footer,
    ),
    seoSection,
  ];
  return { sections, nav: shopNav };
}

export function restaurantPack(category: "pizza" | "bakery"): Pack {
  // Pizza copy names no minutes ("in 30 minutes", "30-min delivery", "Delivery in 30–45 minutes"): checkout estimates
  // prep time + the zone's ride time (~65–75 min on the seeded zones), and each zone shows its own time.
  const hero =
    category === "pizza"
      ? { eyebrow: ls("Hot & fresh", "گرم اور تازہ"), title: ls("Pizza the way you love it", "پیزا ویسا جیسا آپ کو پسند ہے"), subtitle: ls("Hand-tossed dough, premium cheese and fresh toppings. Order online for delivery or pickup.", "ہاتھ سے بنا آٹا، پریمیم چیز اور تازہ ٹاپنگز۔ ڈیلیوری یا پک اپ کے لیے آن لائن آرڈر کریں۔"), primaryCta: { label: ls("Order now", "ابھی آرڈر کریں"), href: "/menu" }, secondaryCta: { label: ls("View deals", "ڈیلز دیکھیں"), href: "#deals" }, badges: [{ text: ls("Hot & fast delivery", "گرم اور تیز ڈیلیوری"), icon: "Bike" }, { text: ls("Cash on delivery", "کیش آن ڈیلیوری"), icon: "Banknote" }] }
      : { eyebrow: ls("Baked fresh daily", "روزانہ تازہ بیک"), title: ls("Cakes, breads and sweet moments", "کیک، بریڈ اور میٹھے لمحات"), subtitle: ls("Freshly baked every morning. Order cakes for birthdays and weddings, or pick up your daily bread.", "ہر صبح تازہ بیک۔ سالگرہ اور شادی کے کیک آرڈر کریں یا روزانہ کی بریڈ لے جائیں۔"), primaryCta: { label: ls("Order online", "آن لائن آرڈر کریں"), href: "/menu" }, secondaryCta: { label: ls("Custom cakes", "کسٹم کیک"), href: "/custom-cake" }, badges: [{ text: ls("Same-day delivery", "اسی دن ڈیلیوری"), icon: "Timer" }, { text: ls("Halal certified", "حلال سرٹیفائیڈ"), icon: "BadgeCheck" }] };
  const pizza = category === "pizza";
  const sections: SectionDefinition[] = [
    withDefaults(heroSection, hero),
    ...(pizza ? [dealsSection] : [customCakeSection]),
    featuredMenuSection,
    withDefaults(processSection, {
      eyebrow: ls("How to order", "آرڈر کا طریقہ"),
      title: ls("Order in three taps", "تین ٹیپ میں آرڈر"),
      steps: [
        pizza
          ? { title: ls("Pick your items", "اپنے آئٹمز چنیں"), text: ls("Browse the menu and customise sizes and toppings.", "مینیو دیکھیں اور سائز اور ٹاپنگز اپنی پسند سے چنیں۔"), icon: "UtensilsCrossed" }
          : { title: ls("Pick your treats", "اپنی پسند چنیں"), text: ls("Browse cakes, breads and pastries and choose the size and flavour.", "کیک، بریڈ اور پیسٹریز دیکھیں اور سائز اور فلیور چنیں۔"), icon: "Cake" },
        { title: ls("Choose delivery or pickup", "ڈیلیوری یا پک اپ چنیں"), text: ls("Enter your area for delivery fee and time.", "ڈیلیوری فیس اور وقت کے لیے اپنا علاقہ درج کریں۔"), icon: "MapPin" },
        { title: ls("Pay in cash", "نقد ادائیگی"), text: ls("To the rider on delivery, or at the counter for pickup. Track your order live.", "ڈیلیوری پر رائیڈر کو، یا پک اپ پر کاؤنٹر پر۔ اپنا آرڈر لائیو ٹریک کریں۔"), icon: "Banknote" },
      ],
    }),
    pizza
      ? aboutWith({
          eyebrow: ls("Our story", "ہماری کہانی"),
          title: ls("Made with love since day one", "پہلے دن سے محبت کے ساتھ تیار"),
          body: ls(
            "We started with one oven and a simple promise: fresh dough every day, real cheese and generous toppings. Today we serve thousands of families across the city, and the recipe has not changed.",
            "ہم نے ایک اوون اور ایک سادہ وعدے سے آغاز کیا: روزانہ تازہ آٹا، اصلی چیز اور بھرپور ٹاپنگز۔ آج ہم شہر بھر میں ہزاروں خاندانوں کی خدمت کرتے ہیں، اور ترکیب وہی ہے۔",
          ),
          highlights: [["Fresh dough every day", "روزانہ تازہ آٹا", "ChefHat"], ["100% halal ingredients", "100% حلال اجزاء", "BadgeCheck"], ["Hot delivery across the city", "شہر بھر میں گرم ڈیلیوری", "Truck"]],
        })
      : aboutWith({
          eyebrow: ls("Our story", "ہماری کہانی"),
          title: ls("A family bakery you can trust", "ایک خاندانی بیکری جس پر آپ بھروسہ کر سکیں"),
          body: ls(
            "Our ovens are on before sunrise. Breads, cakes and pastries are baked fresh every morning with pure butter and quality ingredients, just as our family has done for years.",
            "ہمارے اوون صبح سے پہلے جل جاتے ہیں۔ بریڈ، کیک اور پیسٹریز ہر صبح خالص مکھن اور معیاری اجزاء سے تازہ بیک ہوتی ہیں، بالکل ویسے ہی جیسے ہمارا خاندان برسوں سے کرتا آیا ہے۔",
          ),
          highlights: [["Baked fresh every morning", "ہر صبح تازہ بیک", "Croissant"], ["Halal, pure ingredients", "حلال، خالص اجزاء", "BadgeCheck"], ["Custom cakes for every occasion", "ہر موقع کے لیے کسٹم کیک", "Cake"]],
        }),
    withDefaults(gallerySection, { eyebrow: ls("Gallery", "گیلری"), title: ls("Fresh from the oven", "اوون سے تازہ") }),
    deliveryAreasSection,
    hoursSection,
    testimonialsSection,
    faqSection,
    pizza
      ? withDefaults(ctaSection, { title: ls("Hungry? Order now.", "بھوک لگی ہے؟ ابھی آرڈر کریں۔"), text: ls("Order online or WhatsApp us your order. Hot, fresh and delivered fast.", "آن لائن آرڈر کریں یا واٹس ایپ پر بھیجیں۔ گرم، تازہ اور تیز ڈیلیوری۔"), cta: { label: ls("Order now", "ابھی آرڈر کریں"), href: "/menu" } })
      : withDefaults(ctaSection, { title: ls("Craving something sweet?", "کچھ میٹھا کھانے کا دل ہے؟"), text: ls("Order online or WhatsApp us. Same-day delivery on bakery items; custom cakes need 24 hours' notice.", "آن لائن آرڈر کریں یا واٹس ایپ کریں۔ بیکری آئٹمز کی اسی دن ڈیلیوری؛ کسٹم کیک کے لیے 24 گھنٹے پہلے آرڈر کریں۔"), cta: { label: ls("Order now", "ابھی آرڈر کریں"), href: "/menu" } }),
    // a city kitchen: not the generic "across Pakistan" footer tagline
    pizza
      ? footerWith([HOME, ["Menu", "/menu", "مینیو"], ["Deals", "/#deals", "ڈیلز"], ABOUT, CONTACT], ls("Hot, fresh pizza for delivery and pickup across the city.", "گرم اور تازہ پیزا — شہر بھر میں ڈیلیوری اور پک اپ۔"))
      : footerWith([HOME, ["Menu", "/menu", "مینیو"], ["Custom cakes", "/custom-cake", "کسٹم کیک"], ABOUT, CONTACT], ls("Baked fresh every morning, for pickup or delivery in the city.", "ہر صبح تازہ بیک — شہر میں پک اپ یا ڈیلیوری۔")),
    seoSection,
  ];
  return {
    sections,
    nav: nav([["Home", "/", "ہوم"], ["Menu", "/menu", "مینیو"], ["About", "/#about", "ہمارے بارے میں"], ["Contact", "/contact", "رابطہ"]]),
  };
}

export function recruitingPack(): Pack {
  return {
    sections: [
      withDefaults(heroSection, { eyebrow: ls("Overseas & local placement", "بیرونِ ملک اور مقامی تعیناتی"), title: ls("Your next job starts here", "آپ کی اگلی نوکری یہاں سے شروع"), subtitle: ls("Verified vacancies in Saudi Arabia, UAE, Qatar and across Pakistan. Free registration, transparent processing.", "سعودی عرب، یو اے ای، قطر اور پاکستان بھر میں تصدیق شدہ آسامیاں۔ مفت رجسٹریشن، شفاف پروسیسنگ۔"), primaryCta: { label: ls("Browse jobs", "نوکریاں دیکھیں"), href: "/jobs" }, secondaryCta: { label: ls("Submit your CV", "اپنا سی وی جمع کریں"), href: "/jobs" }, badges: [{ text: ls("Govt. licensed (OEP)", "حکومت سے لائسنس یافتہ (OEP)"), icon: "BadgeCheck" }, { text: ls("10,000+ placed", `${ltr("10,000+")} تعینات`), icon: "Users" }] }),
      withDefaults(statsSection, { items: [{ value: "10,000+", label: ls("Candidates placed", "امیدوار تعینات") }, { value: "250+", label: ls("Employer partners", "آجر پارٹنرز") }, { value: "12", label: ls("Countries", "ممالک") }, { value: "15+", label: ls("Years of experience", "سال کا تجربہ") }] }),
      featuredJobsSection,
      industriesSection,
      withDefaults(servicesSection, { title: ls("How we help", "ہم کیسے مدد کرتے ہیں"), subtitle: ls("Recruitment, visa processing, medical, documentation and pre-departure training.", "بھرتی، ویزا پروسیسنگ، میڈیکل، دستاویزات اور روانگی سے پہلے تربیت۔") }),
      withDefaults(processSection, { eyebrow: ls("Process", "طریقہ کار"), title: ls("How placement works", "تعیناتی کیسے ہوتی ہے"), steps: [{ title: ls("Apply", "درخواست دیں"), text: ls("Submit your CV against a vacancy.", "کسی آسامی کے لیے اپنا سی وی جمع کریں۔"), icon: "FileUser" }, { title: ls("Interview", "انٹرویو"), text: ls("Shortlisted candidates meet the employer.", "شارٹ لسٹ امیدوار آجر سے ملتے ہیں۔"), icon: "Handshake" }, { title: ls("Visa & medical", "ویزا اور میڈیکل"), text: ls("We handle documentation and processing.", "دستاویزات اور پروسیسنگ ہم سنبھالتے ہیں۔"), icon: "Stamp" }, { title: ls("Fly", "روانگی"), text: ls("Pre-departure briefing and ticketing.", "روانگی سے پہلے بریفنگ اور ٹکٹنگ۔"), icon: "Plane" }] }),
      employersCtaSection,
      aboutWith({
        title: ls("A licensed agency you can trust", "لائسنس یافتہ ایجنسی جس پر آپ بھروسہ کر سکیں"),
        body: ls(
          "We are a Bureau of Emigration licensed overseas employment promoter. For over 15 years we have matched Pakistani workers with verified employers in the Gulf and at home, with transparent fees and full support from interview to departure.",
          "ہم بیورو آف امیگریشن سے لائسنس یافتہ اوورسیز ایمپلائمنٹ پروموٹر ہیں۔ 15 سال سے زائد عرصے سے ہم پاکستانی کارکنوں کو خلیج اور ملک میں تصدیق شدہ آجروں سے ملا رہے ہیں — شفاف فیس اور انٹرویو سے روانگی تک مکمل سپورٹ کے ساتھ۔",
        ),
        highlights: [["Government-licensed (OEP)", "حکومت سے لائسنس یافتہ (OEP)", "BadgeCheck"], ["Verified employers only", "صرف تصدیق شدہ آجر", "ShieldCheck"], ["No hidden charges", "کوئی پوشیدہ چارجز نہیں", "Wallet"]],
      }),
      teamSection,
      withDefaults(testimonialsSection, { title: ls("What our candidates say", "ہمارے امیدوار کیا کہتے ہیں") }),
      faqSection,
      withDefaults(ctaSection, { title: ls("Ready to work abroad?", "بیرونِ ملک کام کے لیے تیار ہیں؟"), text: ls("WhatsApp us your CV and target country. We reply the same day.", "اپنا سی وی اور مطلوبہ ملک واٹس ایپ کریں۔ ہم اسی دن جواب دیتے ہیں۔"), cta: { label: ls("WhatsApp us", "واٹس ایپ کریں"), href: "whatsapp" } }),
      // with subjects: an executive-search or local-staffing template sets its own /contact subjects (empty = the category list)
      contactWithSubjectsSection,
      footerWith([HOME, ["Jobs", "/jobs", "نوکریاں"], ["Services", "/services", "خدمات"], ["Employers", "/employers", "آجر"], ABOUT, CONTACT], ls("Licensed overseas and local recruitment, trusted by candidates and employers across Pakistan.", "لائسنس یافتہ بیرونِ ملک اور مقامی بھرتی، پاکستان بھر کے امیدواروں اور آجروں کا اعتماد۔")),
      seoSection,
    ],
    nav: nav([HOME, ["Jobs", "/jobs", "نوکریاں"], ["Services", "/services", "خدمات"], ["Employers", "/employers", "آجر"], CONTACT]),
  };
}

export function travelPack(): Pack {
  return {
    sections: [
      withDefaults(heroSection, { eyebrow: ls("Travel made simple", "سفر ہوا آسان"), title: ls("Umrah, tours and tickets, all in one place", "عمرہ، ٹور اور ٹکٹ، سب ایک جگہ"), subtitle: ls("Trusted by thousands of Pakistani travellers. Umrah packages, northern-areas tours, visas and flight tickets at honest prices.", "ہزاروں پاکستانی مسافروں کا اعتماد۔ عمرہ پیکجز، شمالی علاقوں کے ٹور، ویزا اور فلائٹ ٹکٹ مناسب قیمتوں پر۔"), primaryCta: { label: ls("Explore packages", "پیکجز دیکھیں"), href: "/packages" }, secondaryCta: { label: ls("Get a quote", "قیمت معلوم کریں"), href: "/contact" }, badges: [{ text: ls("IATA accredited", "آئی اے ٹی اے سے منظور شدہ"), icon: "BadgeCheck" }, { text: ls("24/7 support", "24/7 سپورٹ"), icon: "Headset" }] }),
      featuredPackagesSection,
      destinationsSection,
      umrahSection,
      withDefaults(servicesSection, { title: ls("Visas, tickets and more", "ویزا، ٹکٹ اور بہت کچھ"), subtitle: ls("Visa consultancy, air ticketing, hotel booking and travel insurance.", "ویزا مشاورت، ایئر ٹکٹنگ، ہوٹل بکنگ اور ٹریول انشورنس۔") }),
      withDefaults(featuresSection, { eyebrow: ls("Why us", "ہم کیوں"), title: ls("Why travellers choose us", "مسافر ہمیں کیوں چنتے ہیں"), items: [{ icon: "BadgeCheck", title: ls("Licensed & insured", "لائسنس یافتہ اور انشورڈ"), text: ls("Registered agency with full documentation.", "مکمل دستاویزات کے ساتھ رجسٹرڈ ایجنسی۔") }, { icon: "Wallet", title: ls("Best price guarantee", "بہترین قیمت کی ضمانت"), text: ls("Transparent pricing, no hidden charges.", "شفاف قیمتیں، کوئی پوشیدہ چارجز نہیں۔") }, { icon: "Headset", title: ls("24/7 assistance", "24/7 معاونت"), text: ls("Support before, during and after your trip.", "سفر سے پہلے، دوران اور بعد میں سپورٹ۔") }, { icon: "Users", title: ls("Group departures", "گروپ روانگیاں"), text: ls("Family and group packages every week.", "ہر ہفتے فیملی اور گروپ پیکجز۔") }] }),
      withDefaults(processSection, { title: ls("Book in three steps", "تین مراحل میں بکنگ"), steps: [{ title: ls("Choose a package", "پیکج منتخب کریں"), text: ls("Or tell us your dates and budget.", "یا اپنی تاریخیں اور بجٹ بتائیں۔"), icon: "Map" }, { title: ls("Confirm details", "تفصیلات کی تصدیق"), text: ls("We share the itinerary and final quote.", "ہم سفری پروگرام اور حتمی کوٹ بھیجتے ہیں۔"), icon: "ClipboardCheck" }, { title: ls("Travel", "سفر"), text: ls("Documents, tickets and support delivered.", "دستاویزات، ٹکٹ اور سپورٹ فراہم۔"), icon: "Plane" }] }),
      withDefaults(statsSection, { items: [{ value: "25,000+", label: ls("Happy travellers", "خوش مسافر") }, { value: "1,200+", label: ls("Umrah groups", "عمرہ گروپس") }, { value: "40+", label: ls("Destinations", "مقامات") }, { value: "4.9", label: ls("Google rating", "گوگل ریٹنگ") }] }),
      aboutWith({
        title: ls("Your journey, our responsibility", "آپ کا سفر، ہماری ذمہ داری"),
        body: ls(
          "We are an IATA-accredited, government-registered travel agency. From Umrah groups to northern-areas tours and international holidays, we plan every detail, share clear quotes and stay on WhatsApp with you until you are home.",
          "ہم آئی اے ٹی اے سے منظور شدہ، حکومت سے رجسٹرڈ ٹریول ایجنسی ہیں۔ عمرہ گروپس سے شمالی علاقوں کے ٹورز اور بین الاقوامی چھٹیوں تک، ہم ہر تفصیل کی منصوبہ بندی کرتے ہیں، واضح کوٹ دیتے ہیں اور آپ کی واپسی تک واٹس ایپ پر ساتھ رہتے ہیں۔",
        ),
        highlights: [["IATA-accredited agency", "آئی اے ٹی اے سے منظور شدہ ایجنسی", "BadgeCheck"], ["Clear quotes, no hidden charges", "واضح کوٹ، کوئی پوشیدہ چارجز نہیں", "Wallet"], ["24/7 WhatsApp support on tour", "سفر کے دوران 24/7 واٹس ایپ سپورٹ", "Headset"]],
      }),
      withDefaults(gallerySection, { title: ls("Moments from our tours", "ہمارے ٹورز کے لمحات") }),
      testimonialsSection,
      faqSection,
      withDefaults(ctaSection, { title: ls("Planning a trip?", "سفر کی منصوبہ بندی کر رہے ہیں؟"), text: ls("Tell us where and when. We will send a custom quote within an hour.", "بتائیں کہاں اور کب۔ ہم ایک گھنٹے میں کسٹم کوٹ بھیجیں گے۔"), cta: { label: ls("WhatsApp us", "واٹس ایپ کریں"), href: "whatsapp" } }),
      contactWithSubjectsSection,
      footerWith([HOME, ["Packages", "/packages", "پیکجز"], ["Umrah", "/packages?kind=UMRAH", "عمرہ"], ["Services", "/services", "خدمات"], ABOUT, CONTACT], ls("Umrah, tours, visas and tickets, trusted by travellers across Pakistan.", "عمرہ، ٹورز، ویزا اور ٹکٹ — پاکستان بھر کے مسافروں کا اعتماد۔")),
      seoSection,
    ],
    nav: nav([HOME, ["Packages", "/packages", "پیکجز"], ["Services", "/services", "خدمات"], ["Gallery", "/gallery", "گیلری"], CONTACT]),
  };
}

export function realestatePack(): Pack {
  return {
    sections: [
      withDefaults(heroSection, { eyebrow: ls("Buy · Sell · Rent", "خرید · فروخت · کرایہ"), title: ls("Find your next home or investment", "اپنا اگلا گھر یا سرمایہ کاری تلاش کریں"), subtitle: ls("Verified plots, houses, apartments and commercial properties in DHA, Bahria Town and across the city.", "ڈی ایچ اے، بحریہ ٹاؤن اور پورے شہر میں تصدیق شدہ پلاٹ، گھر، اپارٹمنٹ اور کمرشل پراپرٹیز۔"), primaryCta: { label: ls("Browse properties", "پراپرٹیز دیکھیں"), href: "/properties" }, secondaryCta: { label: ls("List your property", "اپنی پراپرٹی لسٹ کریں"), href: "/contact" }, badges: [{ text: ls("Verified listings", "تصدیق شدہ لسٹنگز"), icon: "BadgeCheck" }, { text: ls("Registered agency", "رجسٹرڈ ایجنسی"), icon: "Building2" }] }),
      featuredPropertiesSection,
      areasSection,
      withDefaults(servicesSection, { title: ls("What we do", "ہم کیا کرتے ہیں"), subtitle: ls("Buying, selling, renting, property management and investment advice.", "خرید، فروخت، کرایہ، پراپرٹی مینجمنٹ اور سرمایہ کاری کا مشورہ۔") }),
      withDefaults(featuresSection, { title: ls("Why work with us", "ہمارے ساتھ کیوں کام کریں"), items: [{ icon: "ShieldCheck", title: ls("Verified documents", "تصدیق شدہ دستاویزات"), text: ls("Every listing checked for clean title.", "ہر لسٹنگ کی صاف ملکیت کی جانچ۔") }, { icon: "Scale", title: ls("Fair valuations", "منصفانہ تخمینہ"), text: ls("Honest market pricing, no inflated rates.", "ایمانداری سے مارکیٹ قیمت، کوئی بڑھا چڑھا ریٹ نہیں۔") }, { icon: "Handshake", title: ls("End-to-end support", "شروع سے آخر تک سپورٹ"), text: ls("From site visit to transfer.", "سائٹ وزٹ سے ٹرانسفر تک۔") }, { icon: "TrendingUp", title: ls("Investment advice", "سرمایہ کاری کا مشورہ"), text: ls("Data-backed guidance on growing areas.", "ترقی کرتے علاقوں پر ڈیٹا پر مبنی رہنمائی۔") }] }),
      withDefaults(statsSection, { items: [{ value: "1,500+", label: ls("Properties sold", "پراپرٹیز فروخت") }, { value: "20+", label: ls("Years in business", "سال سے کاروبار میں") }, { value: "300+", label: ls("Active listings", "فعال لسٹنگز") }, { value: "98%", label: ls("Client satisfaction", "کلائنٹ اطمینان") }] }),
      withDefaults(processSection, { title: ls("From first call to transfer", "پہلی کال سے ٹرانسفر تک"), steps: [{ title: ls("Tell us your need", "اپنی ضرورت بتائیں"), text: ls("Budget, area and property type.", "بجٹ، علاقہ اور پراپرٹی کی قسم۔"), icon: "MessageSquare" }, { title: ls("Visit shortlisted options", "منتخب پراپرٹیز دیکھیں"), text: ls("We arrange viewings at your convenience.", "آپ کی سہولت کے مطابق وزٹ کا انتظام۔"), icon: "Car" }, { title: ls("Close with confidence", "اعتماد سے ڈیل مکمل کریں"), text: ls("Documentation and transfer handled by us.", "دستاویزات اور ٹرانسفر ہم سنبھالتے ہیں۔"), icon: "FileCheck" }] }),
      aboutWith({
        title: ls("Trusted property advisors", "قابلِ اعتماد پراپرٹی مشیر"),
        body: ls(
          "For over 20 years we have helped families and investors buy, sell and rent with confidence. We verify every file before listing it, give honest market valuations and handle the paperwork through to transfer.",
          "20 سال سے زائد عرصے سے ہم خاندانوں اور سرمایہ کاروں کو اعتماد کے ساتھ خرید، فروخت اور کرایہ داری میں مدد دے رہے ہیں۔ ہم لسٹ کرنے سے پہلے ہر فائل کی تصدیق کرتے ہیں، ایماندار مارکیٹ تخمینہ دیتے ہیں اور ٹرانسفر تک کاغذی کارروائی سنبھالتے ہیں۔",
        ),
        highlights: [["Every file verified", "ہر فائل کی تصدیق", "FileCheck"], ["Honest market valuations", "ایماندار مارکیٹ تخمینہ", "Scale"], ["Support until transfer", "ٹرانسفر تک سپورٹ", "Handshake"]],
      }),
      withDefaults(teamSection, { eyebrow: ls("Our team", "ہماری ٹیم"), title: ls("Meet our agents", "ہمارے ایجنٹس سے ملیں") }),
      testimonialsSection,
      faqSection,
      withDefaults(ctaSection, { title: ls("Want to sell or rent out?", "فروخت یا کرائے پر دینا چاہتے ہیں؟"), text: ls("Get a free valuation and a marketing plan within 24 hours.", "24 گھنٹوں میں مفت تخمینہ اور مارکیٹنگ پلان حاصل کریں۔"), cta: { label: ls("Get free valuation", "مفت تخمینہ حاصل کریں"), href: "/contact" } }),
      // subjects: realestate-01 offers buy/rent/sell/valuation/transfer ("List your property" and "Get free valuation" open /contact)
      contactWithSubjectsSection,
      footerWith([HOME, ["Properties", "/properties", "پراپرٹیز"], ["Services", "/services", "خدمات"], ["Agents", "/team", "ایجنٹس"], ABOUT, CONTACT], ls("Verified property to buy, sell and rent, trusted by clients across Pakistan.", "خرید، فروخت اور کرایہ کے لیے تصدیق شدہ پراپرٹی — پاکستان بھر کے کلائنٹس کا اعتماد۔")),
      seoSection,
    ],
    nav: nav([HOME, ["Properties", "/properties", "پراپرٹیز"], ["Services", "/services", "خدمات"], ["Agents", "/team", "ایجنٹس"], CONTACT]),
  };
}

export function gymPack(): Pack {
  return {
    sections: [
      withDefaults(heroSection, { eyebrow: ls("No excuses", "کوئی بہانہ نہیں"), title: ls("Stronger every day", "ہر دن مزید مضبوط"), subtitle: ls("Modern equipment, certified trainers, separate ladies timings and flexible plans. Your first session is free.", "جدید مشینیں، سرٹیفائیڈ ٹرینرز، خواتین کے علیحدہ اوقات اور لچکدار پلانز۔ پہلا سیشن مفت۔"), primaryCta: { label: ls("Book a free trial", "مفت ٹرائل بک کریں"), href: "/join" }, secondaryCta: { label: ls("See plans", "پلانز دیکھیں"), href: "/plans" }, badges: [{ text: ls("Certified trainers", "سرٹیفائیڈ ٹرینرز"), icon: "BadgeCheck" }, { text: ls("Ladies timings", "خواتین کے اوقات"), icon: "Clock" }] }),
      withDefaults(statsSection, { items: [{ value: "2,000+", label: ls("Members", "ممبرز") }, { value: "4", label: ls("Expert coaches", "ماہر کوچز") }, { value: "12", label: ls("Weekly classes", "ہفتہ وار کلاسز") }, { value: "12,000", label: ls("Sq ft facility", "مربع فٹ کی سہولت") }] }),
      withDefaults(featuresSection, { eyebrow: ls("Facilities", "سہولیات"), title: ls("Everything under one roof", "سب کچھ ایک چھت کے نیچے"), items: [{ icon: "Dumbbell", title: ls("Strength zone", "اسٹرینتھ زون"), text: ls("Free weights, racks and machines.", "فری ویٹس، ریکس اور مشینیں۔") }, { icon: "HeartPulse", title: ls("Cardio floor", "کارڈیو فلور"), text: ls("Treadmills, bikes, rowers.", "ٹریڈملز، بائیکس، روورز۔") }, { icon: "Users", title: ls("Group classes", "گروپ کلاسز"), text: ls("HIIT, yoga, Zumba, boxing.", "HIIT، یوگا، زومبا، باکسنگ۔") }, { icon: "Apple", title: ls("Nutrition plans", "نیوٹریشن پلانز"), text: ls("Diet guidance with every plan.", "ہر پلان کے ساتھ ڈائیٹ رہنمائی۔") }] }),
      plansSection,
      classesSection,
      withDefaults(teamSection, { eyebrow: ls("Coaching", "کوچنگ"), title: ls("Meet the trainers", "ٹرینرز سے ملیں") }),
      transformationsSection,
      aboutWith({
        title: ls("More than a gym, a community", "صرف جم نہیں، ایک کمیونٹی"),
        body: ls(
          "We built this gym for people who want real results without the intimidation. Certified trainers write your plan, track your progress and keep you motivated, with separate ladies timings and a clean, air-conditioned floor.",
          "ہم نے یہ جم ان لوگوں کے لیے بنایا جو بغیر جھجک کے حقیقی نتائج چاہتے ہیں۔ سرٹیفائیڈ ٹرینرز آپ کا پلان بناتے، پیش رفت دیکھتے اور حوصلہ بڑھاتے ہیں — خواتین کے علیحدہ اوقات اور صاف، ایئر کنڈیشنڈ فلور کے ساتھ۔",
        ),
        highlights: [["Certified personal trainers", "سرٹیفائیڈ پرسنل ٹرینرز", "BadgeCheck"], ["Separate ladies timings", "خواتین کے علیحدہ اوقات", "Clock"], ["Diet plan with every membership", "ہر ممبرشپ کے ساتھ ڈائیٹ پلان", "Apple"]],
      }),
      hoursSection,
      withDefaults(testimonialsSection, { title: ls("What our members say", "ہمارے ممبرز کیا کہتے ہیں") }),
      faqSection,
      // the hero and FAQ promise a free first session, not a free week
      withDefaults(ctaSection, { title: ls("Your first session is free", "پہلا سیشن مفت ہے"), text: ls("No commitment. Walk in or book online.", "کوئی پابندی نہیں۔ خود آئیں یا آن لائن بک کریں۔"), cta: { label: ls("Book free trial", "مفت ٹرائل بک کریں"), href: "/join" } }),
      // with subjects: a yoga or CrossFit studio's catalog `contact.subjects` reach /contact too (empty = the template's list)
      contactWithSubjectsSection,
      footerWith([HOME, ["Plans", "/plans", "پلانز"], ["Classes", "/classes", "کلاسز"], ["Free trial", "/join", "مفت ٹرائل"], ABOUT, CONTACT], ls("Modern equipment, certified trainers and a community that keeps you going.", "جدید مشینیں، سرٹیفائیڈ ٹرینرز اور ایک کمیونٹی جو آپ کو آگے بڑھاتی ہے۔")),
      seoSection,
    ],
    nav: nav([HOME, ["Plans", "/plans", "پلانز"], ["Classes", "/classes", "کلاسز"], ["Trainers", "/team", "ٹرینرز"], ["Contact", "/contact", "رابطہ"]]),
  };
}

export function lawPack(): Pack {
  return {
    sections: [
      withDefaults(heroSection, { eyebrow: ls("Advocates & legal consultants", "وکلاء اور قانونی مشیر"), title: ls("Clear counsel. Strong representation.", "واضح مشورہ۔ مضبوط پیروی۔"), subtitle: ls("Experienced advocates for civil, criminal, family, property and corporate matters in the High Court and district courts.", "ہائی کورٹ اور ضلعی عدالتوں میں دیوانی، فوجداری، خاندانی، جائیداد اور کارپوریٹ معاملات کے تجربہ کار وکلاء۔"), primaryCta: { label: ls("Book a consultation", "مشاورت بک کریں"), href: "/consultation" }, secondaryCta: { label: ls("Our practice areas", "ہمارے شعبہ جات"), href: "/services" }, badges: [{ text: ls("High Court advocates", "ہائی کورٹ کے وکلاء"), icon: "Scale" }, { text: ls("Confidential consultations", "رازدارانہ مشاورت"), icon: "Lock" }] }),
      practiceAreasSection,
      aboutWith({
        eyebrow: ls("The firm", "فرم"),
        title: ls("Integrity, diligence and results", "دیانت، محنت اور نتائج"),
        body: ls(
          "Our advocates appear before the High Court and district courts in civil, criminal, family, property and corporate matters. We explain your options in plain Urdu or English, agree fees in writing and keep you updated after every hearing.",
          "ہمارے وکلاء ہائی کورٹ اور ضلعی عدالتوں میں دیوانی، فوجداری، خاندانی، جائیداد اور کارپوریٹ مقدمات میں پیش ہوتے ہیں۔ ہم آپ کے اختیارات سادہ اردو یا انگریزی میں سمجھاتے ہیں، فیس تحریری طور پر طے کرتے ہیں اور ہر سماعت کے بعد آپ کو آگاہ رکھتے ہیں۔",
        ),
        highlights: [["Strict client confidentiality", "کلائنٹ کی مکمل رازداری", "Lock"], ["Written fee agreements", "تحریری فیس معاہدہ", "Receipt"], ["Updates after every hearing", "ہر سماعت کے بعد اپ ڈیٹ", "Clock"]],
      }),
      withDefaults(statsSection, { items: [{ value: "1,200+", label: ls("Cases handled", "مقدمات نمٹائے") }, { value: "25+", label: ls("Years of combined experience", "سال کا مجموعی تجربہ") }, { value: "94%", label: ls("Success rate", "کامیابی کی شرح") }, { value: "6", label: ls("Advocates", "وکلاء") }] }),
      withDefaults(teamSection, { eyebrow: ls("Counsel", "قانونی ماہرین"), title: ls("Our attorneys", "ہمارے وکلاء") }),
      withDefaults(processSection, { eyebrow: ls("Process", "طریقہ کار"), title: ls("How we handle your matter", "ہم آپ کا معاملہ کیسے سنبھالتے ہیں"), steps: [{ title: ls("Consultation", "مشاورت"), text: ls("We listen and assess your matter.", "ہم آپ کا معاملہ سنتے اور جانچتے ہیں۔"), icon: "MessageSquare" }, { title: ls("Strategy", "حکمتِ عملی"), text: ls("A clear plan with transparent fees.", "واضح منصوبہ اور شفاف فیس۔"), icon: "ClipboardList" }, { title: ls("Representation", "پیروی"), text: ls("Diligent advocacy until resolution.", "فیصلے تک محنت سے پیروی۔"), icon: "Gavel" }] }),
      withDefaults(featuresSection, { eyebrow: ls("Our commitment", "ہمارا عہد"), title: ls("Why clients trust us", "کلائنٹس ہم پر کیوں بھروسہ کرتے ہیں"), items: [{ icon: "Lock", title: ls("Strict confidentiality", "مکمل رازداری"), text: ls("Your matter stays private.", "آپ کا معاملہ خفیہ رہتا ہے۔") }, { icon: "Receipt", title: ls("Transparent fees", "شفاف فیس"), text: ls("Written fee agreements, no surprises.", "تحریری فیس معاہدہ، کوئی سرپرائز نہیں۔") }, { icon: "Clock", title: ls("Responsive", "فوری جواب"), text: ls("Updates at every hearing.", "ہر سماعت پر اپ ڈیٹ۔") }, { icon: "Languages", title: ls("Urdu & English", "اردو اور انگریزی"), text: ls("Documents explained in your language.", "دستاویزات آپ کی زبان میں سمجھائی جاتی ہیں۔") }] }),
      withDefaults(testimonialsSection, { eyebrow: ls("Testimonials", "تاثرات"), title: ls("What our clients say", "ہمارے کلائنٹس کیا کہتے ہیں") }),
      faqSection,
      withDefaults(ctaSection, { title: ls("Need legal advice today?", "آج قانونی مشورہ درکار ہے؟"), text: ls("Book a consultation online or call our office.", "آن لائن مشاورت بک کریں یا ہمارے دفتر کال کریں۔"), cta: { label: ls("Book a consultation", "مشاورت بک کریں"), href: "/consultation" } }),
      // with subjects: a family or corporate firm sets its own /contact subjects (empty = the category list)
      withDefaults(contactWithSubjectsSection, { title: ls("Speak to an advocate", "کسی وکیل سے بات کریں"), subtitle: ls("Tell us briefly about your matter.", "اپنے معاملے کے بارے میں مختصراً بتائیں۔") }),
      // what the firm offers, city- and practice-neutral (the old "Proudly serving clients across Pakistan." said nothing)
      footerWith([HOME, ["Practice areas", "/services", "شعبہ جات"], ["Attorneys", "/team", "وکلاء"], ["Book a consultation", "/consultation", "مشاورت بک کریں"], ABOUT, CONTACT], ls("Experienced advocates, clear advice and fees agreed in writing.", "تجربہ کار وکلاء، واضح مشورہ اور تحریری طور پر طے شدہ فیس۔")),
      seoSection,
    ],
    nav: nav([HOME, ["Practice areas", "/services", "شعبہ جات"], ["Attorneys", "/team", "وکلاء"], ["Consultation", "/consultation", "مشاورت"], ["Contact", "/contact", "رابطہ"]]),
  };
}

export function printingPack(): Pack {
  return {
    sections: [
      withDefaults(heroSection, { eyebrow: ls("Digital & offset printing", "ڈیجیٹل اور آفسیٹ پرنٹنگ"), title: ls("Print anything. Beautifully.", "کچھ بھی پرنٹ کریں۔ خوبصورتی سے۔"), subtitle: ls("Business cards, flyers, banners, packaging and wedding cards with fast turnaround and delivery across Pakistan. Upload your design and get a quote in minutes.", "بزنس کارڈز، فلائرز، بینرز، پیکیجنگ اور شادی کارڈز — تیز تیاری اور پاکستان بھر میں ڈیلیوری۔ اپنا ڈیزائن اپ لوڈ کریں اور منٹوں میں کوٹ حاصل کریں۔"), primaryCta: { label: ls("Get a quote", "کوٹ حاصل کریں"), href: "/quote" }, secondaryCta: { label: ls("See services", "خدمات دیکھیں"), href: "/services" }, badges: [{ text: ls("24-hr turnaround", "24 گھنٹے میں تیاری"), icon: "Timer" }, { text: ls("Free design check", "ڈیزائن کی مفت جانچ"), icon: "BadgeCheck" }] }),
      withDefaults(servicesSection, { title: ls("What we print", "ہم کیا پرنٹ کرتے ہیں"), subtitle: ls("Transparent prices, premium papers and finishes.", "شفاف قیمتیں، پریمیم کاغذ اور فنشنگ۔"), count: 8 }),
      withDefaults(processSection, { eyebrow: ls("How it works", "طریقہ کار"), title: ls("From file to finished print", "فائل سے تیار پرنٹ تک"), steps: [{ title: ls("Upload your design", "اپنا ڈیزائن اپ لوڈ کریں"), text: ls("PDF, AI or PSD. Or let us design it.", "PDF، AI یا PSD۔ یا ہم سے ڈیزائن کروائیں۔"), icon: "Upload" }, { title: ls("Approve the quote", "کوٹ منظور کریں"), text: ls("Price and proof within an hour.", "ایک گھنٹے میں قیمت اور پروف۔"), icon: "ClipboardCheck" }, { title: ls("We print & deliver", "ہم پرنٹ اور ڈیلیور کرتے ہیں"), text: ls("Pickup in store or courier nationwide.", "اسٹور سے پک اپ یا ملک بھر میں کورئیر۔"), icon: "Truck" }] }),
      portfolioSection,
      withDefaults(featuresSection, { title: ls("Why print with us", "ہم سے پرنٹ کیوں کروائیں"), items: [{ icon: "Sparkles", title: ls("Premium finishes", "پریمیم فنشنگ"), text: ls("Matte, gloss, spot UV, foil, emboss.", "میٹ، گلوس، اسپاٹ یو وی، فوائل، ایمبوس۔") }, { icon: "Timer", title: ls("Fast turnaround", "تیز تیاری"), text: ls("Most jobs ready in 24-48 hours.", "زیادہ تر کام 24 سے 48 گھنٹوں میں تیار۔") }, { icon: "Wallet", title: ls("Bulk pricing", "بلک قیمتیں"), text: ls("Better rates on higher quantities.", "زیادہ مقدار پر بہتر ریٹ۔") }, { icon: "PenTool", title: ls("In-house design", "اپنا ڈیزائن اسٹوڈیو"), text: ls("Free design check on every order.", "ہر آرڈر پر مفت ڈیزائن چیک۔") }] }),
      withDefaults(statsSection, { items: [{ value: "5,000+", label: ls("Clients", "کلائنٹس") }, { value: "1M+", label: ls("Cards printed", "کارڈز پرنٹ کیے") }, { value: "24", label: ls("Hour turnaround", "گھنٹے میں تیاری") }, { value: "15+", label: ls("Years of experience", "سال کا تجربہ") }] }),
      aboutWith({
        title: ls("Your neighbourhood print partner", "آپ کے محلے کا پرنٹ پارٹنر"),
        body: ls(
          "From a single digital press to a full offset and large-format studio, we have printed for shops, schools, weddings and corporates for over 15 years. Every file gets a free design check before it goes to press.",
          "ایک ڈیجیٹل پریس سے مکمل آفسیٹ اور لارج فارمیٹ اسٹوڈیو تک، ہم 15 سال سے زائد عرصے سے دکانوں، اسکولوں، شادیوں اور کمپنیوں کے لیے پرنٹنگ کر رہے ہیں۔ ہر فائل پریس میں جانے سے پہلے ڈیزائن کی مفت جانچ سے گزرتی ہے۔",
        ),
        highlights: [["Free design check on every file", "ہر فائل پر ڈیزائن کی مفت جانچ", "BadgeCheck"], ["Offset, digital and large format", "آفسیٹ، ڈیجیٹل اور لارج فارمیٹ", "Printer"], ["Delivery across Pakistan", "پاکستان بھر میں ڈیلیوری", "Truck"]],
      }),
      brandsSection,
      testimonialsSection,
      faqSection,
      withDefaults(ctaSection, { title: ls("Have a file ready?", "فائل تیار ہے؟"), text: ls("Upload it now and get a quote within the hour.", "ابھی اپ لوڈ کریں اور ایک گھنٹے میں کوٹ حاصل کریں۔"), cta: { label: ls("Get a quote", "کوٹ حاصل کریں"), href: "/quote" } }),
      contactWithSubjectsSection,
      footerWith([HOME, ["Services", "/services", "خدمات"], ["Gallery", "/gallery", "گیلری"], ["Get a quote", "/quote", "کوٹ حاصل کریں"], ABOUT, CONTACT], ls("Digital, offset and large-format printing, delivered to customers across Pakistan.", "ڈیجیٹل، آفسیٹ اور لارج فارمیٹ پرنٹنگ — پاکستان بھر میں گاہکوں تک ڈیلیوری۔")),
      seoSection,
    ],
    // "Gallery" matches the /gallery page title (was "Portfolio")
    nav: nav([HOME, ["Services", "/services", "خدمات"], ["Gallery", "/gallery", "گیلری"], ["Get a quote", "/quote", "کوٹ حاصل کریں"], CONTACT]),
  };
}

export function packFor(category: CategoryKey): Pack {
  switch (category) {
    case "pizza":
    case "bakery":
      return restaurantPack(category);
    case "recruiting":
      return recruitingPack();
    case "travel":
      return travelPack();
    case "realestate":
      return realestatePack();
    case "gym":
      return gymPack();
    case "law":
      return lawPack();
    case "printing":
      return printingPack();
    default:
      return ecommercePack(category);
  }
}
