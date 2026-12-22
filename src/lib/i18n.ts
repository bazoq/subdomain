/**
 * Every user-facing text field is stored as { en, ur? }. The zod schema is `localizedString` in `@/lib/i18n-schema`:
 * this module is imported by almost every client component, so it must not pull zod into the browser bundle.
 */
export type LocalizedString = { en: string; ur?: string };

export type Lang = "en" | "ur";
export const LANGS: Lang[] = ["en", "ur"];

export function ls(en: string, ur?: string): LocalizedString {
  return ur ? { en, ur } : { en };
}

/** Resolve a localized string for a language, falling back to English. */
export function t(value: LocalizedString | string | null | undefined, lang: Lang = "en"): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (lang === "ur" && value.ur && value.ur.trim()) return value.ur;
  return value.en ?? "";
}

export function dirFor(lang: Lang): "ltr" | "rtl" {
  return lang === "ur" ? "rtl" : "ltr";
}

export function isLang(v: unknown): v is Lang {
  return v === "en" || v === "ur";
}

/**
 * Effective site language for a request: the visitor cookie wins, then the tenant default;
 * Urdu is only honoured when the tenant has enabled it.
 */
export function resolveLang(cookieValue: string | undefined | null, languages: { urduEnabled: boolean; defaultLang?: Lang }): Lang {
  if (!languages.urduEnabled) return "en";
  if (isLang(cookieValue)) return cookieValue;
  return languages.defaultLang ?? "en";
}

/** BCP-47 tag for <html lang> and hreflang. */
export function htmlLang(lang: Lang): "en-PK" | "ur-PK" {
  return lang === "ur" ? "ur-PK" : "en-PK";
}

/** Open Graph locale. */
export function ogLocale(lang: Lang): "en_PK" | "ur_PK" {
  return lang === "ur" ? "ur_PK" : "en_PK";
}

/** Pick the other language (for switchers). */
export function otherLang(lang: Lang): Lang {
  return lang === "ur" ? "en" : "ur";
}

/** Common UI strings for storefront chrome (cart, checkout, forms). */
export const ui = {
  addToCart: ls("Add to cart", "کارٹ میں شامل کریں"),
  buyNow: ls("Buy now", "ابھی خریدیں"),
  cart: ls("Cart", "کارٹ"),
  checkout: ls("Checkout", "چیک آؤٹ"),
  placeOrder: ls("Place order", "آرڈر کریں"),
  // sentence case like the rest of the UI (/cart under the checkout button, /checkout subtitle, restaurant payment line)
  cashOnDelivery: ls("Cash on delivery", "کیش آن ڈیلیوری"),
  subtotal: ls("Subtotal", "ذیلی کل"),
  shipping: ls("Shipping", "ترسیل"),
  deliveryFee: ls("Delivery fee", "ڈیلیوری فیس"),
  discount: ls("Discount", "رعایت"),
  total: ls("Total", "کل"),
  quantity: ls("Quantity", "تعداد"),
  remove: ls("Remove", "ہٹائیں"),
  emptyCart: ls("Your cart is empty", "آپ کا کارٹ خالی ہے"),
  continueShopping: ls("Continue shopping", "خریداری جاری رکھیں"),
  name: ls("Full name", "پورا نام"),
  phone: ls("Mobile number", "موبائل نمبر"),
  email: ls("Email (optional)", "ای میل (اختیاری)"),
  address: ls("Complete address", "مکمل پتہ"),
  city: ls("City", "شہر"),
  notes: ls("Order notes (optional)", "آرڈر نوٹس (اختیاری)"),
  message: ls("Message", "پیغام"),
  send: ls("Send", "بھیجیں"),
  submit: ls("Submit", "جمع کریں"),
  search: ls("Search", "تلاش"),
  all: ls("All", "تمام"),
  outOfStock: ls("Out of stock", "اسٹاک ختم"),
  inStock: ls("In stock", "دستیاب"),
  viewDetails: ls("View details", "تفصیلات دیکھیں"),
  readMore: ls("Read more", "مزید پڑھیں"),
  contactUs: ls("Contact us", "رابطہ کریں"),
  whatsapp: ls("WhatsApp", "واٹس ایپ"),
  callNow: ls("Call now", "ابھی کال کریں"),
  orderPlaced: ls("Order placed successfully!", "آرڈر کامیابی سے دے دیا گیا!"),
  // sentence case, like every other title and label (these were the last Title Case strings: order h1/<title>, OrderLookup, /plans)
  orderNumber: ls("Order number", "آرڈر نمبر"),
  trackOrder: ls("Track order", "آرڈر ٹریک کریں"),
  applyCoupon: ls("Apply", "لگائیں"),
  couponCode: ls("Coupon code", "کوپن کوڈ"),
  delivery: ls("Delivery", "ڈیلیوری"),
  pickup: ls("Pickup", "پک اپ"),
  dineIn: ls("Dine-in", "ڈائن ان"),
  menu: ls("Menu", "مینیو"),
  orderNow: ls("Order now", "ابھی آرڈر کریں"),
  applyNow: ls("Apply now", "ابھی درخواست دیں"),
  bookNow: ls("Book now", "ابھی بک کریں"),
  home: ls("Home", "ہوم"),
  about: ls("About", "ہمارے بارے میں"),
  services: ls("Services", "خدمات"),
  shop: ls("Shop", "شاپ"),
  gallery: ls("Gallery", "گیلری"),
  contact: ls("Contact", "رابطہ"),
  blog: ls("Blog", "بلاگ"),
  faq: ls("FAQ", "سوالات"),
  team: ls("Our team", "ہماری ٹیم"),
  testimonials: ls("Testimonials", "تاثرات"),
  poweredBy: ls("Powered by", "تیار کردہ"),
  allRightsReserved: ls("All rights reserved.", "جملہ حقوق محفوظ ہیں۔"),
  jobs: ls("Jobs", "نوکریاں"),
  packages: ls("Packages", "پیکجز"),
  properties: ls("Properties", "پراپرٹیز"),
  plans: ls("Membership plans", "ممبرشپ پلانز"),
  classes: ls("Classes", "کلاسز"),
  trainers: ls("Trainers", "ٹرینرز"),
  practiceAreas: ls("Practice areas", "شعبہ جات"),
  // sentence case, like the law pack's home heading "Our attorneys" and realestate's "Our agents"
  attorneys: ls("Our attorneys", "ہمارے وکلاء"),
  /** Travel wording (travel-01/04 headers; travel heroes say "قیمت معلوم کریں" too). Printing uses `printQuote`. */
  getQuote: ls("Get a quote", "قیمت معلوم کریں"),
  /** Printing wording: the printing nav, hero, /quote title and footer say "کوٹ حاصل کریں". */
  printQuote: ls("Get a quote", "کوٹ حاصل کریں"),
  bookConsultation: ls("Book a consultation", "مشاورت بک کریں"),
  uploadPrescription: ls("Upload prescription", "نسخہ اپ لوڈ کریں"),
  prescriptionRequired: ls("Prescription required", "نسخہ درکار ہے"),
  featured: ls("Featured", "نمایاں"),
  new: ls("New", "نیا"),
  sale: ls("Sale", "سیل"),
  bestseller: ls("Bestseller", "بیسٹ سیلر"),
  reviews: ls("Reviews", "جائزے"),
  openNow: ls("Open now", "ابھی کھلا ہے"),
  closedNow: ls("Closed", "بند ہے"),
  loading: ls("Loading...", "لوڈ ہو رہا ہے..."),
  somethingWrong: ls("Something went wrong. Please try again.", "کچھ غلط ہو گیا۔ دوبارہ کوشش کریں۔"),
  thankYou: ls("Thank you! We will contact you shortly.", "شکریہ! ہم جلد آپ سے رابطہ کریں گے۔"),
  // shell / chrome
  skipToContent: ls("Skip to content", "مرکزی مواد پر جائیں"),
  openMenu: ls("Open menu", "مینیو کھولیں"),
  closeMenu: ls("Close menu", "مینیو بند کریں"),
  mainNavigation: ls("Main navigation", "مرکزی نیویگیشن"),
  switchLanguage: ls("Switch language", "زبان بدلیں"),
  backHome: ls("Back to home", "ہوم پیج پر واپس جائیں"),
  tryAgain: ls("Try again", "دوبارہ کوشش کریں"),
  pageNotFound: ls("Page not found", "صفحہ نہیں ملا"),
  pageNotFoundText: ls("The page you are looking for does not exist or has moved.", "آپ جو صفحہ تلاش کر رہے ہیں وہ موجود نہیں یا منتقل ہو گیا ہے۔"),
  errorTitle: ls("Something went wrong", "کچھ غلط ہو گیا"),
  errorText: ls("We could not load this page. Please try again in a moment.", "یہ صفحہ لوڈ نہیں ہو سکا۔ براہ کرم تھوڑی دیر بعد دوبارہ کوشش کریں۔"),
  siteSuspendedTitle: ls("This website is temporarily unavailable", "یہ ویب سائٹ عارضی طور پر دستیاب نہیں"),
  siteSuspendedText: ls("Please check back soon or contact the business directly.", "براہ کرم بعد میں دوبارہ آئیں یا کاروبار سے براہ راست رابطہ کریں۔"),
  comingSoonTitle: ls("Coming soon", "جلد آ رہا ہے"),
  comingSoonText: ls("This website is being set up. Please check back soon.", "یہ ویب سائٹ تیار کی جا رہی ہے۔ براہ کرم جلد دوبارہ آئیں۔"),
  popularPages: ls("Popular pages", "مقبول صفحات"),
  errorCode: ls("Error reference", "ایرر ریفرنس"),
  previewTitle: ls("Preview — this website is not published yet", "پیش منظر — یہ ویب سائٹ ابھی شائع نہیں ہوئی"),
  previewText: ls("Only signed-in staff can see it. Publish it from the admin panel when you are ready.", "صرف لاگ اِن عملہ اسے دیکھ سکتا ہے۔ تیار ہونے پر ایڈمن پینل سے شائع کریں۔"),
  openAdmin: ls("Open admin panel", "ایڈمن پینل کھولیں"),
  siteNotSetUpTitle: ls("This site is not set up yet", "یہ سائٹ ابھی تیار نہیں"),
  siteNotSetUpText: ls("No website is connected to this address. If you own this domain, ask your administrator to assign a template to it.", "اس ایڈریس سے کوئی ویب سائٹ منسلک نہیں۔ اگر یہ ڈومین آپ کا ہے تو اپنے ایڈمنسٹریٹر سے ٹیمپلیٹ تفویض کرنے کا کہیں۔"),
  visit: ls("Visit", "ملاحظہ کریں"),
  unavailableEyebrow: ls("Temporarily unavailable", "عارضی طور پر دستیاب نہیں"),
  reloadPage: ls("Reload page", "صفحہ دوبارہ لوڈ کریں"),
} as const;

export type UiKey = keyof typeof ui;
