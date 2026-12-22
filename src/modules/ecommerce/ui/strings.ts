import { ls, t, type Lang } from "@/lib/i18n";

/** Module-specific UI strings (the platform-wide ones live in `ui` from `@/lib/i18n`). */
export const sui = {
  shopTitle: ls("Shop", "شاپ"),
  shopSubtitle: ls("Browse our full range and order with cash on delivery.", "ہماری مکمل رینج دیکھیں اور کیش آن ڈیلیوری پر آرڈر کریں۔"),
  results: ls("products", "مصنوعات"),
  noProducts: ls("No products found.", "کوئی مصنوعات نہیں ملیں۔"),
  productOne: ls("product", "پروڈکٹ"),
  noMatches: ls("Nothing matches these filters. Clear a filter or try a different search.", "ان فلٹرز سے کچھ نہیں ملا۔ کوئی فلٹر ہٹائیں یا کچھ اور تلاش کریں۔"),
  clearFilters: ls("Clear filters", "فلٹرز صاف کریں"),
  searchPlaceholder: ls("Search products…", "مصنوعات تلاش کریں…"),
  sortBy: ls("Sort", "ترتیب"),
  sortFeatured: ls("Featured", "نمایاں"),
  sortNewest: ls("Newest", "تازہ ترین"),
  sortPriceAsc: ls("Price: low to high", "قیمت: کم سے زیادہ"),
  sortPriceDesc: ls("Price: high to low", "قیمت: زیادہ سے کم"),
  category: ls("Category", "زمرہ"),
  allCategories: ls("All categories", "تمام زمرے"),
  from: ls("From", "شروع"),
  off: ls("OFF", "رعایت"),
  lowStock: ls("Only {n} left", "صرف {n} باقی"),
  quickAdd: ls("Add", "شامل کریں"),
  added: ls("Added to cart", "کارٹ میں شامل ہو گیا"),
  viewCart: ls("View cart", "کارٹ دیکھیں"),
  orderOnWhatsApp: ls("Order on WhatsApp", "واٹس ایپ پر آرڈر کریں"),
  selectOption: ls("Select {name}", "{name} منتخب کریں"),
  unavailableCombo: ls("This combination is not available.", "یہ انتخاب دستیاب نہیں ہے۔"),
  description: ls("Description", "تفصیل"),
  specifications: ls("Specifications", "خصوصیات"),
  details: ls("Details", "تفصیلات"),
  medicalInfo: ls("Medicine information", "دوا کی معلومات"),
  genericName: ls("Generic name", "جنرک نام"),
  manufacturer: ls("Manufacturer", "مینوفیکچرر"),
  dosageForm: ls("Dosage form", "خوراک کی شکل"),
  strength: ls("Strength", "طاقت"),
  prescriptionNote: ls(
    "This medicine requires a valid doctor's prescription. You will be asked to upload it at checkout.",
    "اس دوا کے لیے ڈاکٹر کا درست نسخہ درکار ہے۔ چیک آؤٹ پر آپ سے اسے اپ لوڈ کرنے کو کہا جائے گا۔",
  ),
  relatedProducts: ls("You may also like", "آپ کو یہ بھی پسند آ سکتا ہے"),
  sku: ls("SKU", "ایس کے یو"),
  cartTitle: ls("Your cart", "آپ کا کارٹ"),
  itemsInCart: ls("{n} items", "{n} اشیاء"),
  oneItemInCart: ls("1 item", "1 چیز"),
  shippingAtCheckout: ls("Shipping is calculated at checkout.", "ترسیل کا خرچ چیک آؤٹ پر شمار ہوگا۔"),
  proceedToCheckout: ls("Proceed to checkout", "چیک آؤٹ کریں"),
  clearCart: ls("Clear cart", "کارٹ خالی کریں"),
  checkoutTitle: ls("Checkout", "چیک آؤٹ"),
  deliveryDetails: ls("Delivery details", "ترسیل کی تفصیلات"),
  orderSummary: ls("Order summary", "آرڈر کا خلاصہ"),
  selectCity: ls("Select your city", "اپنا شہر منتخب کریں"),
  otherCity: ls("Other city", "دوسرا شہر"),
  enterCity: ls("Enter your city", "اپنا شہر لکھیں"),
  enterCityError: ls("Please enter your city", "براہ کرم اپنا شہر لکھیں"),
  shippingSelectCity: ls("Select city", "شہر منتخب کریں"),
  giftMessage: ls("Gift message (optional)", "تحفے کا پیغام (اختیاری)"),
  giftMessageHelp: ls("We will print this on a card with the gift.", "ہم اسے تحفے کے ساتھ کارڈ پر پرنٹ کریں گے۔"),
  ageConfirm: ls("I confirm that I am 18 years of age or older.", "میں تصدیق کرتا/کرتی ہوں کہ میری عمر 18 سال یا زیادہ ہے۔"),
  prescriptionUpload: ls("Upload prescription", "نسخہ اپ لوڈ کریں"),
  prescriptionHelp: ls("One or more items in your cart require a prescription. Upload a clear photo or PDF.", "آپ کے کارٹ میں موجود کچھ اشیاء کے لیے نسخہ درکار ہے۔ واضح تصویر یا PDF اپ لوڈ کریں۔"),
  codOnly: ls("Payment: cash on delivery only. Pay the rider when your order arrives.", "ادائیگی: صرف کیش آن ڈیلیوری۔ آرڈر پہنچنے پر رائیڈر کو ادائیگی کریں۔"),
  free: ls("Free", "مفت"),
  estimatedDelivery: ls("Estimated delivery", "متوقع ترسیل"),
  days: ls("days", "دن"),
  day: ls("day", "دن"),
  sameDay: ls("Same day", "اسی دن"),
  sameOrNextDay: ls("Same or next day", "اسی دن یا اگلے دن"),
  minOrderNotice: ls("Minimum order is {amount}.", "کم از کم آرڈر {amount} ہے۔"),
  freeShippingHint: ls("Free shipping on orders above {amount}.", "{amount} سے زیادہ کے آرڈر پر مفت ترسیل۔"),
  couponApplied: ls("Coupon applied", "کوپن لگ گیا"),
  removeCoupon: ls("Remove", "ہٹائیں"),
  placingOrder: ls("Placing order…", "آرڈر دیا جا رہا ہے…"),
  orderingPaused: ls("Online ordering is currently paused. Please contact us on WhatsApp to place an order.", "آن لائن آرڈرنگ فی الحال معطل ہے۔ آرڈر کے لیے واٹس ایپ پر رابطہ کریں۔"),
  orderReceived: ls("Thank you! Your order has been received.", "شکریہ! آپ کا آرڈر موصول ہو گیا ہے۔"),
  orderReceivedSub: ls("We will call or WhatsApp you shortly to confirm. Please keep your phone reachable.", "ہم جلد ہی تصدیق کے لیے کال یا واٹس ایپ کریں گے۔ اپنا فون قابلِ رسائی رکھیں۔"),
  yourOrderNumber: ls("Your order number", "آپ کا آرڈر نمبر"),
  trackTitle: ls("Track your order", "اپنا آرڈر ٹریک کریں"),
  trackHelp: ls("Enter your order number and the mobile number used at checkout.", "اپنا آرڈر نمبر اور چیک آؤٹ پر استعمال شدہ موبائل نمبر درج کریں۔"),
  orderNotFound: ls("No order found with these details.", "ان تفصیلات سے کوئی آرڈر نہیں ملا۔"),
  verifyPhone: ls("Verify your mobile number to view this order.", "یہ آرڈر دیکھنے کے لیے اپنا موبائل نمبر تصدیق کریں۔"),
  orderStatus: ls("Order status", "آرڈر کی حالت"),
  placedOn: ls("Placed on", "تاریخ"),
  deliverTo: ls("Deliver to", "ترسیل کا پتہ"),
  items: ls("Items", "اشیاء"),
  statusPending: ls("Pending", "زیر التواء"),
  statusConfirmed: ls("Confirmed", "تصدیق شدہ"),
  statusProcessing: ls("Processing", "تیاری"),
  statusShipped: ls("Shipped", "روانہ"),
  statusDelivered: ls("Delivered", "پہنچ گیا"),
  statusCancelled: ls("Cancelled", "منسوخ"),
  statusReturned: ls("Returned", "واپس"),
  needHelp: ls("Need help with this order?", "اس آرڈر میں مدد چاہیے؟"),
  featuredTitle: ls("Featured products", "نمایاں مصنوعات"),
  viewAll: ls("View all products", "تمام مصنوعات دیکھیں"),
  uploadRxTitle: ls("Upload your prescription", "اپنا نسخہ اپ لوڈ کریں"),
  uploadRxSub: ls("Send us your doctor's prescription and we will prepare your medicines and call you to confirm.", "اپنے ڈاکٹر کا نسخہ بھیجیں، ہم آپ کی ادویات تیار کر کے تصدیق کے لیے کال کریں گے۔"),
  uploadRxDone: ls("Prescription received. Our pharmacist will contact you shortly.", "نسخہ موصول ہو گیا۔ ہمارا فارماسسٹ جلد رابطہ کرے گا۔"),
  rxFile: ls("Prescription file (photo or PDF)", "نسخے کی فائل (تصویر یا PDF)"),
  rxNotes: ls("Notes (medicines needed, quantity…)", "نوٹس (مطلوبہ ادویات، مقدار…)"),
  page: ls("Page", "صفحہ"),
  of: ls("of", "از"),
  previous: ls("Previous", "پچھلا"),
  next: ls("Next", "اگلا"),
  backToShop: ls("Back to shop", "شاپ پر واپس"),
  each: ls("each", "فی عدد"),
  qty: ls("Qty", "تعداد"),
  addNamed: ls("Add {name} to cart", "{name} کارٹ میں شامل کریں"),
  decreaseQty: ls("Decrease quantity", "تعداد کم کریں"),
  increaseQty: ls("Increase quantity", "تعداد بڑھائیں"),
  prevImage: ls("Previous image", "پچھلی تصویر"),
  nextImage: ls("Next image", "اگلی تصویر"),
  productImages: ls("Product images", "مصنوعات کی تصاویر"),
  imageN: ls("Image {n}", "تصویر {n}"),
  imageOf: ls("Image {n} of {total}", "تصویر {n} از {total}"),
  zoomImage: ls("Enlarge image", "تصویر بڑی کریں"),
  closeImage: ls("Close", "بند کریں"),
  zoomIn: ls("Tap or click the photo to zoom in", "قریب سے دیکھنے کے لیے تصویر پر ٹیپ یا کلک کریں"),
  share: ls("Share:", "شیئر کریں:"),
  shareWhatsApp: ls("Share on WhatsApp", "واٹس ایپ پر شیئر کریں"),
  whatsapp: ls("WhatsApp", "واٹس ایپ"),
  copyLink: ls("Copy link", "لنک کاپی کریں"),
  linkCopied: ls("Link copied", "لنک کاپی ہو گیا"),
  copyFailed: ls("Couldn't copy. Select the link:", "کاپی نہیں ہو سکا۔ لنک منتخب کریں:"),
  shareMore: ls("More…", "مزید…"),
  categoriesNav: ls("Categories", "زمرے"),
  addressPlaceholder: ls("House / flat, street, area, nearest landmark", "مکان / فلیٹ، گلی، علاقہ، قریبی نشانی"),
  // neutral: a made-up example ("EID10") never matched the tenant's real promo code
  couponPlaceholder: ls("Coupon code", "کوپن کوڈ"),
  orderConfirmation: ls("Order confirmation", "آرڈر کی تصدیق"),
  placedFromWebsite: ls("Order placed from website", "ویب سائٹ سے آرڈر دیا گیا"),
  attachRx: ls("Please attach your prescription.", "براہ کرم اپنا نسخہ منسلک کریں۔"),
  // stock and made to order (stock-state.ts)
  inStock: ls("In stock", "دستیاب"),
  soldOut: ls("Sold out", "فروخت ہو چکا"),
  madeToOrder: ls("Made to order", "آرڈر پر تیار"),
  madeToOrderShips: ls("Made to order · ships in ~{n} days", "آرڈر پر تیار · تقریباً {n} دن میں روانگی"),
  codAvailable: ls("COD available", "کیش آن ڈیلیوری دستیاب"),
  saveAmount: ls("Save {amount}", "{amount} کی بچت"),
  soldOutAsk: ls("Ask on WhatsApp", "واٹس ایپ پر پوچھیں"),
  shopSubtitleMixed: ls("Browse our full range. Cash on delivery on eligible items.", "ہماری مکمل رینج دیکھیں۔ اہل اشیاء پر کیش آن ڈیلیوری۔"),
  // product page: payment & delivery box (payment-preview.ts)
  paymentDelivery: ls("Payment & delivery", "ادائیگی اور ڈیلیوری"),
  payAdvanceSplit: ls("Pay {now} advance now, {later} on delivery", "ابھی {now} ایڈوانس، باقی {later} ڈیلیوری پر"),
  payFullAdvance: ls("Full payment in advance: {now}", "مکمل ادائیگی پیشگی: {now}"),
  payOnDeliveryAll: ls("Pay {amount} in cash on delivery, or pay online", "{amount} ڈیلیوری پر نقد، یا آن لائن ادائیگی"),
  codYes: ls("Cash on delivery available", "کیش آن ڈیلیوری دستیاب"),
  codNoProduct: ls("Cash on delivery is not available for this item", "اس چیز پر کیش آن ڈیلیوری دستیاب نہیں"),
  codNoAdvance: ls("An advance is needed, so the order can't be paid fully in cash on delivery", "ایڈوانس درکار ہے، اس لیے پورا آرڈر کیش آن ڈیلیوری پر ادا نہیں ہو سکتا"),
  codNoMax: ls("Cash on delivery is available for orders up to {amount}", "کیش آن ڈیلیوری {amount} تک کے آرڈرز کے لیے دستیاب ہے"),
  codNoStore: ls("Pay by bank transfer, wallet or payment link", "بینک ٹرانسفر، والیٹ یا پیمنٹ لنک سے ادائیگی"),
  prepayMethods: ls("Advance by bank transfer, JazzCash / EasyPaisa or a payment link", "ایڈوانس بینک ٹرانسفر، جاز کیش / ایزی پیسہ یا پیمنٹ لنک سے"),
  leadTime: ls("Made in about {n} days", "تقریباً {n} دن میں تیار"),
  dispatchBy: ls("expected dispatch by {date}", "متوقع روانگی {date} تک"),
  readyDispatch: ls("Ready to ship · dispatched in 1–2 working days", "تیار · 1 سے 2 ورکنگ دن میں روانگی"),
  deliveryRange: ls("Delivery in {a}–{b} days in most cities", "زیادہ تر شہروں میں {a} سے {b} دن میں ڈیلیوری"),
  deliveryRangeLead: ls("Delivered in about {a}–{b} days from your order", "آرڈر سے تقریباً {a} سے {b} دن میں ڈیلیوری"),
  careTitle: ls("Care", "دیکھ بھال"),
  careBlade: ls(
    "Wipe the blade dry after use and oil it lightly every few weeks. Never put it in a dishwasher. Keep it out of a leather sheath when damp.",
    "استعمال کے بعد بلیڈ صاف کر کے خشک کریں اور ہر چند ہفتے بعد ہلکا سا تیل لگائیں۔ کبھی ڈش واشر میں نہ ڈالیں۔ نمی ہو تو چمڑے کے غلاف میں نہ رکھیں۔",
  ),
  adultsOnly: ls("Sold to adults ({n}+) only. You are responsible for carrying and using blades lawfully.", "صرف بالغ ({n}+) افراد کو فروخت۔ بلیڈ کو قانون کے مطابق رکھنا اور استعمال کرنا آپ کی ذمہ داری ہے۔"),
  readDisclaimer: ls("Read the product disclaimer", "پروڈکٹ ڈسکلیمر پڑھیں"),
  // shop filters (listing-filters.ts)
  filters: ls("Filters", "فلٹرز"),
  filterMto: ls("Made to order", "آرڈر پر تیار"),
  filterInStock: ls("In stock", "دستیاب"),
  filterSteel: ls("Steel", "اسٹیل"),
  anySteel: ls("Any steel", "کوئی بھی اسٹیل"),
  priceRange: ls("Price", "قیمت"),
  anyPrice: ls("Any price", "کوئی بھی قیمت"),
  subcategories: ls("Sub-categories", "ذیلی زمرے"),
  allIn: ls("All {name}", "تمام {name}"),
  // cart: a line the store no longer sells (deactivated / paused category)
  noLongerAvailable: ls("No longer available", "اب دستیاب نہیں"),
  removeUnavailable: ls("Remove the items that are no longer available to place your order.", "آرڈر دینے کے لیے وہ اشیاء ہٹائیں جو اب دستیاب نہیں۔"),
  remove: ls("Remove", "ہٹائیں"),
} as const;

/** Headings for the `/shop?tags=` collections the packs link to; unknown tags fall back to the capitalised tag. */
const TAG_LABELS: Record<string, ReturnType<typeof ls>> = {
  sale: ls("Sale", "سیل"),
  new: ls("New arrivals", "نئی آمد"),
  bestseller: ls("Bestsellers", "بیسٹ سیلرز"),
  eid: ls("Eid collection", "عید کلیکشن"),
  corporate: ls("Corporate gifts", "کارپوریٹ تحائف"),
  wedding: ls("Wedding", "شادی"),
  birthday: ls("Birthday", "سالگرہ"),
  anniversary: ls("Anniversary", "شادی کی سالگرہ"),
  spicy: ls("Spicy", "تیز مصالحہ"),
  veg: ls("Vegetarian", "سبزی"),
};

/** "eid" → "Eid collection" / "عید کلیکشن"; unknown tags → "Summer sale" style (Latin, as stored). */
export function tagLabel(tag: string, lang: Lang): string {
  const known = TAG_LABELS[tag.trim().toLowerCase()];
  if (known) return t(known, lang);
  const words = tag.replace(/[_-]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Common variant option names / values from the seed and admin ("Size", "Color: Black"); anything else renders as stored. */
const OPTION_LABELS: Record<string, ReturnType<typeof ls>> = {
  size: ls("Size", "سائز"),
  color: ls("Color", "رنگ"),
  colour: ls("Colour", "رنگ"),
  type: ls("Type", "قسم"),
  age: ls("Age", "عمر"),
  engraving: ls("Engraving", "کندہ کاری"),
  material: ls("Material", "میٹیریل"),
  weight: ls("Weight", "وزن"),
  length: ls("Length", "لمبائی"),
  storage: ls("Storage", "اسٹوریج"),
  flavour: ls("Flavour", "ذائقہ"),
  flavor: ls("Flavor", "ذائقہ"),
  pack: ls("Pack", "پیک"),
  // values
  black: ls("Black", "سیاہ"),
  white: ls("White", "سفید"),
  navy: ls("Navy", "نیوی"),
  maroon: ls("Maroon", "میرون"),
  red: ls("Red", "سرخ"),
  blue: ls("Blue", "نیلا"),
  green: ls("Green", "سبز"),
  grey: ls("Grey", "سرمئی"),
  gray: ls("Gray", "سرمئی"),
  brown: ls("Brown", "بھورا"),
  pink: ls("Pink", "گلابی"),
  beige: ls("Beige", "بیج"),
  gold: ls("Gold", "سنہری"),
  silver: ls("Silver", "چاندی"),
  unstitched: ls("Unstitched", "ان سلا"),
  "stitched m": ls("Stitched M", "سلا ہوا M"),
  "stitched l": ls("Stitched L", "سلا ہوا L"),
  "stitched s": ls("Stitched S", "سلا ہوا S"),
  name: ls("Name", "نام"),
  "name + date": ls("Name + Date", "نام + تاریخ"),
  // blade stores (blades-01 catalogue): option names
  handle: ls("Handle", "دستہ"),
  "handle wrap": ls("Handle wrap", "دستے کی لپیٹ"),
  steel: ls("Steel", "اسٹیل"),
  "fits blade": ls("Fits blade", "بلیڈ کا سائز"),
  // … and values
  none: ls("None", "کوئی نہیں"),
  "groom's name": ls("Groom's name", "دولہا کا نام"),
  "black cotton": ls("Black cotton", "سیاہ سوتی"),
  "red silk": ls("Red silk", "سرخ ریشمی"),
  rosewood: ls("Rosewood", "شیشم"),
  walnut: ls("Walnut", "اخروٹ"),
  "stabilised resin": ls("Stabilised resin", "اسٹیبلائزڈ ریزن"),
  "stag horn": ls("Stag horn", "بارہ سنگھے کا سینگ"),
  "1095 clay-tempered": ls("1095 clay-tempered", "مٹی سے ٹیمپر 1095"),
  "folded damascus": ls("Folded Damascus", "فولڈڈ دمشقی"),
};

/** LTR isolate (U+2066 … U+2069) so "4–5" and "7.5" keep their order inside an Urdu line. */
const ltr = (s: string) => `⁦${s}⁩`;
/**
 * Pattern rules for values that carry a number: "Size 3" → "سائز 3", "4-5Y" → "4–5 سال", "5 kg" → "5 کلو". Stored
 * values stay plain strings (variant matching and `asOptions` compare them); only the label is localized.
 */
const OPTION_PATTERNS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^size\s+(\S+)$/i, (m) => `سائز ${ltr(m[1])}`],
  [/^stitched\s+(\S+)$/i, (m) => `سلا ہوا ${ltr(m[1])}`],
  [/^(\d+)\s*[-–]\s*(\d+)\s*(?:y|yr|yrs|years?)$/i, (m) => `${ltr(`${m[1]}–${m[2]}`)} سال`],
  [/^(\d+)\s*(?:y|yr|yrs|years?)$/i, (m) => `${ltr(m[1])} سال`],
  [/^(\d+)\s*[-–]\s*(\d+)\s*(?:m|mo|months?)$/i, (m) => `${ltr(`${m[1]}–${m[2]}`)} ماہ`],
  [/^(\d+(?:\.\d+)?)\s*kgs?$/i, (m) => `${ltr(m[1])} کلو`],
  [/^(\d+(?:\.\d+)?)\s*(?:g|gm|gms|grams?)$/i, (m) => `${ltr(m[1])} گرام`],
  [/^(\d+(?:\.\d+)?)\s*ml$/i, (m) => `${ltr(m[1])} ملی لیٹر`],
  [/^(\d+(?:\.\d+)?)\s*(?:l|ltr|litres?|liters?)$/i, (m) => `${ltr(m[1])} لیٹر`],
  [/^pack\s+of\s+(\d+)$/i, (m) => `${ltr(m[1])} کا پیک`],
  [/^up\s+to\s+(\d+(?:\.\d+)?)\s*cm$/i, (m) => `${ltr(m[1])} سینٹی میٹر تک`],
];

export function optionLabel(value: string, lang: Lang): string {
  if (lang === "en") return value;
  const v = value.trim();
  const known = OPTION_LABELS[v.toLowerCase()];
  if (known) return t(known, lang);
  for (const [re, render] of OPTION_PATTERNS) {
    const m = v.match(re);
    if (m) return render(m);
  }
  return value;
}

/** Urdu names for the well-known cities (shipping zones store them in English); other cities render as stored. */
const CITY_UR: Record<string, string> = {
  karachi: "کراچی",
  lahore: "لاہور",
  islamabad: "اسلام آباد",
  rawalpindi: "راولپنڈی",
  faisalabad: "فیصل آباد",
  multan: "ملتان",
  peshawar: "پشاور",
  quetta: "کوئٹہ",
  gujranwala: "گوجرانوالہ",
  sialkot: "سیالکوٹ",
  hyderabad: "حیدرآباد",
  sukkur: "سکھر",
  bahawalpur: "بہاولپور",
  sargodha: "سرگودھا",
  abbottabad: "ایبٹ آباد",
  mardan: "مردان",
  sahiwal: "ساہیوال",
  okara: "اوکاڑہ",
  gujrat: "گجرات",
  jhelum: "جہلم",
  sheikhupura: "شیخوپورہ",
  "rahim yar khan": "رحیم یار خان",
  "dera ghazi khan": "ڈیرہ غازی خان",
  "dera ismail khan": "ڈیرہ اسماعیل خان",
  wazirabad: "وزیر آباد",
  kasur: "قصور",
  mirpur: "میرپور",
  muzaffarabad: "مظفرآباد",
  gilgit: "گلگت",
  skardu: "سکردو",
  swat: "سوات",
  larkana: "لاڑکانہ",
  nawabshah: "نواب شاہ",
  chiniot: "چنیوٹ",
  attock: "اٹک",
  mansehra: "مانسہرہ",
  "mandi bahauddin": "منڈی بہاؤالدین",
  // common shipping-zone names (zones are named in English by the store; checkout + shipping policy show them via cityLabel)
  "rest of pakistan": "باقی پاکستان",
  "all pakistan": "پورا پاکستان",
  "all over pakistan": "پورا پاکستان",
  "nationwide": "پورا پاکستان",
  "pakistan": "پاکستان",
  "major cities": "بڑے شہر",
  "other cities": "دیگر شہر",
  "local delivery": "مقامی ڈیلیوری",
  punjab: "پنجاب",
  sindh: "سندھ",
  "khyber pakhtunkhwa": "خیبر پختونخوا",
  kpk: "خیبر پختونخوا",
  kp: "خیبر پختونخوا",
  balochistan: "بلوچستان",
  "islamabad capital territory": "اسلام آباد",
  ict: "اسلام آباد",
  ajk: "آزاد کشمیر",
  "azad kashmir": "آزاد کشمیر",
  "azad jammu and kashmir": "آزاد جموں و کشمیر",
  "gilgit-baltistan": "گلگت بلتستان",
  "gilgit baltistan": "گلگت بلتستان",
  gb: "گلگت بلتستان",
};

/** Cart / order line variant ("Stitched M", "Red / XL"): each part through `optionLabel`, as the cart line shows it. */
export function variantLabel(name: string, lang: Lang): string {
  return lang === "en" ? name : name.split(" / ").map((v) => optionLabel(v, lang)).join(" / ");
}

export function cityLabel(city: string, lang: Lang): string {
  if (lang === "en") return city;
  return CITY_UR[city.trim().toLowerCase().replace(/\s+/g, " ")] ?? city;
}

/**
 * Shipping-zone delivery estimate (`etaDays`, free text such as "2-3"): "0" reads "Same day", "0-1" "Same or next day",
 * "1" "1 day", anything else "<value> days". A value that already ends in "day(s)" / "دن" is shown as typed.
 */
export function etaDaysLabel(etaDays: string, lang: Lang): string {
  const raw = etaDays.trim();
  const v = raw.replace(/\s*[-–—]\s*/g, "-");
  if (v === "0") return t(sui.sameDay, lang);
  if (v === "0-1") return t(sui.sameOrNextDay, lang);
  if (/(days?|دن)$/i.test(v)) return raw;
  return `${raw} ${t(v === "1" ? sui.day : sui.days, lang)}`;
}

export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}

export const STATUS_LABEL: Record<string, keyof typeof sui> = {
  PENDING: "statusPending",
  CONFIRMED: "statusConfirmed",
  PROCESSING: "statusProcessing",
  SHIPPED: "statusShipped",
  DELIVERED: "statusDelivered",
  CANCELLED: "statusCancelled",
  RETURNED: "statusReturned",
};
