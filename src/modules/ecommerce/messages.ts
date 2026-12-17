/**
 * Localised (EN + UR) messages returned by the ecommerce server actions.
 * Pure data: safe to import from "use server" modules and from client components.
 * Use `m(key, lang, vars)`; `{name}`-style placeholders are substituted.
 */
import { ls, t, type Lang, type LocalizedString } from "@/lib/i18n";

export const checkoutMessages = {
  fixFields: ls("Please fix the highlighted fields.", "براہ کرم نشان زد خانے درست کریں۔"),
  unableToPlace: ls("Unable to place order.", "آرڈر نہیں دیا جا سکا۔"),
  tooManyAttempts: ls("Too many attempts. Please wait a few minutes and try again.", "بہت زیادہ کوششیں۔ چند منٹ انتظار کر کے دوبارہ کوشش کریں۔"),
  orderingPaused: ls("Online ordering is currently paused. Please contact us on WhatsApp to order.", "آن لائن آرڈرنگ فی الحال معطل ہے۔ آرڈر کے لیے واٹس ایپ پر رابطہ کریں۔"),
  invalidPhone: ls("Enter a valid Pakistani mobile number, e.g. 0300-1234567", "درست پاکستانی موبائل نمبر درج کریں، مثلاً 0300-1234567"),
  ageRequired: ls("You must confirm you are 18 or older.", "آپ کو تصدیق کرنی ہوگی کہ آپ کی عمر 18 سال یا زیادہ ہے۔"),
  itemUnavailable: ls("One of the items in your cart is no longer available. Please review your cart.", "آپ کے کارٹ کی کوئی چیز اب دستیاب نہیں۔ براہ کرم اپنا کارٹ دیکھیں۔"),
  optionUnavailable: ls('The selected option for "{name}" is no longer available.', '"{name}" کا منتخب آپشن اب دستیاب نہیں۔'),
  chooseOption: ls('Please choose an option for "{name}".', '"{name}" کے لیے آپشن منتخب کریں۔'),
  onlyLeft: ls('Only {n} left in stock for "{name}".', '"{name}" کا اسٹاک صرف {n} باقی ہے۔'),
  outOfStock: ls('"{name}" is out of stock.', '"{name}" اسٹاک میں نہیں ہے۔'),
  justSoldOut: ls('"{name}" just went out of stock. Please update your cart.', '"{name}" ابھی ابھی ختم ہو گیا۔ براہ کرم اپنا کارٹ اپ ڈیٹ کریں۔'),
  minOrder: ls("Minimum order amount is {amount}.", "کم از کم آرڈر {amount} ہے۔"),
  rxRequired: ls("A prescription is required for one or more items.", "ایک یا زیادہ اشیاء کے لیے نسخہ درکار ہے۔"),
  rxInvalid: ls("The uploaded prescription could not be verified. Please upload it again.", "اپ لوڈ کیا گیا نسخہ تصدیق نہیں ہو سکا۔ دوبارہ اپ لوڈ کریں۔"),
  couponInvalid: ls("This coupon code is not valid.", "یہ کوپن کوڈ درست نہیں۔"),
  couponExpired: ls("This coupon has expired.", "اس کوپن کی مدت ختم ہو گئی ہے۔"),
  couponUsedUp: ls("This coupon has reached its usage limit.", "یہ کوپن اپنی حد تک استعمال ہو چکا ہے۔"),
  couponMin: ls("This coupon requires a minimum order of {amount}.", "اس کوپن کے لیے کم از کم {amount} کا آرڈر درکار ہے۔"),
  couponNoEffect: ls("This coupon does not apply to your order.", "یہ کوپن آپ کے آرڈر پر لاگو نہیں ہوتا۔"),
  enterCoupon: ls("Enter a coupon code.", "کوپن کوڈ درج کریں۔"),
  couponApplied: ls("Coupon {code} applied.", "کوپن {code} لگ گیا۔"),
  duplicateInFlight: ls("Your order is already being placed. Please wait a moment.", "آپ کا آرڈر پہلے ہی دیا جا رہا ہے۔ ایک لمحہ انتظار کریں۔"),
  alreadySubmitted: ls("An order from this checkout was already placed. Use Track order with your phone number to see it.", "اس چیک آؤٹ سے آرڈر پہلے ہی دیا جا چکا ہے۔ اپنا فون نمبر استعمال کر کے آرڈر ٹریک کریں۔"),
  enterOrderNumber: ls("Enter a valid order number.", "درست آرڈر نمبر درج کریں۔"),
  enterPhoneUsed: ls("Enter the mobile number used at checkout.", "چیک آؤٹ پر استعمال شدہ موبائل نمبر درج کریں۔"),
  orderNotFound: ls("No order found with these details.", "ان تفصیلات سے کوئی آرڈر نہیں ملا۔"),
  tooManyRequests: ls("Too many attempts. Please try again later.", "بہت زیادہ کوششیں۔ بعد میں دوبارہ کوشش کریں۔"),
  notAvailable: ls("This feature is not available on this store.", "یہ سہولت اس اسٹور پر دستیاب نہیں۔"),
  storeUnavailable: ls("This store is currently unavailable. Please try again later.", "یہ اسٹور فی الحال دستیاب نہیں۔ براہ کرم بعد میں دوبارہ کوشش کریں۔"),
  // field messages for the checkout / prescription zod schemas (schemas.ts keeps English defaults for other callers)
  cartEmpty: ls("Your cart is empty.", "آپ کا کارٹ خالی ہے۔"),
  nameRequired: ls("Please enter your full name.", "براہ کرم اپنا پورا نام درج کریں۔"),
  phoneRequired: ls("Please enter a valid mobile number.", "براہ کرم درست موبائل نمبر درج کریں۔"),
  emailInvalid: ls("Invalid email address.", "ای میل ایڈریس درست نہیں۔"),
  addressRequired: ls("Please enter your complete address.", "براہ کرم اپنا مکمل پتہ درج کریں۔"),
  cityRequired: ls("Please select your city.", "براہ کرم اپنا شہر منتخب کریں۔"),
  tooLong: ls("This is too long.", "یہ بہت لمبا ہے۔"),
  rxUploadRequired: ls("Please attach your prescription.", "براہ کرم اپنا نسخہ منسلک کریں۔"),
  // order size caps (security 1-A) and friendly fallbacks (1-H)
  tooManyLines: ls("Too many different items in one order (up to {n}). For bigger orders please contact us on WhatsApp.", "ایک آرڈر میں زیادہ سے زیادہ {n} مختلف اشیاء۔ بڑے آرڈر کے لیے واٹس ایپ پر رابطہ کریں۔"),
  tooManyUnits: ls("Up to {n} items per order. For bigger orders please contact us on WhatsApp.", "ایک آرڈر میں زیادہ سے زیادہ {n} اشیاء۔ بڑے آرڈر کے لیے واٹس ایپ پر رابطہ کریں۔"),
  qtyTooHigh: ls("Up to {n} of each item per order.", "ہر چیز زیادہ سے زیادہ {n} عدد فی آرڈر۔"),
  invalidRequest: ls("Something in your order could not be read. Please refresh the page and try again.", "آپ کے آرڈر کی کچھ معلومات پڑھی نہیں جا سکیں۔ براہ کرم صفحہ ریفریش کر کے دوبارہ کوشش کریں۔"),
  tooManyOpenOrders: ls("You already have orders waiting for confirmation. Please wait for our call, or contact us on WhatsApp.", "آپ کے آرڈر پہلے ہی تصدیق کے منتظر ہیں۔ براہ کرم ہماری کال کا انتظار کریں یا واٹس ایپ پر رابطہ کریں۔"),
  // payments
  consentRequired: ls("Please accept the store policies to place your order.", "آرڈر دینے کے لیے براہ کرم اسٹور کی پالیسیاں قبول کریں۔"),
  paymentMethodRequired: ls("Please choose how you want to pay.", "براہ کرم ادائیگی کا طریقہ منتخب کریں۔"),
  paymentMethodUnavailable: ls("This payment method is not available for your order. Please choose another one.", "یہ ادائیگی کا طریقہ آپ کے آرڈر کے لیے دستیاب نہیں۔ براہ کرم کوئی اور طریقہ منتخب کریں۔"),
  noPaymentMethod: ls("This order can't be paid online right now. Please contact us on WhatsApp to order.", "یہ آرڈر فی الحال آن لائن ادا نہیں ہو سکتا۔ آرڈر کے لیے واٹس ایپ پر رابطہ کریں۔"),
  pricesChanged: ls("Your order total has changed. Please check the new amounts and place your order again.", "آپ کے آرڈر کی رقم بدل گئی ہے۔ براہ کرم نئی رقم دیکھ کر دوبارہ آرڈر دیں۔"),
  referenceSaved: ls("Thank you! We will verify your payment and confirm your order.", "شکریہ! ہم آپ کی ادائیگی کی تصدیق کر کے آرڈر کنفرم کریں گے۔"),
  referenceInvalid: ls("Enter the transaction ID / reference from your payment receipt.", "ادائیگی کی رسید سے ٹرانزیکشن آئی ڈی / ریفرنس درج کریں۔"),
  paymentNotPending: ls("This payment is already being processed. Please contact us if you need help.", "یہ ادائیگی پہلے ہی زیرِ کارروائی ہے۔ مدد کے لیے ہم سے رابطہ کریں۔"),
  proofInvalid: ls("The uploaded screenshot could not be verified. Please upload it again.", "اپ لوڈ کیا گیا اسکرین شاٹ تصدیق نہیں ہو سکا۔ دوبارہ اپ لوڈ کریں۔"),
  linkExpired: ls("This order link is not valid. Use Track order with your phone number.", "یہ آرڈر لنک درست نہیں۔ اپنے فون نمبر سے آرڈر ٹریک کریں۔"),
} as const;

/**
 * Timeline note written when a storefront order is created. Stored in English (the admin reads it); the customer
 * order page shows it through `timelineNote()` in the visitor's language.
 */
export const ORDER_PLACED_NOTE = "Order placed from website";
/** Timeline note when the customer submits a manual payment reference. */
export const PAYMENT_REFERENCE_NOTE = "Payment reference submitted (awaiting verification)";
const TIMELINE_NOTES: Record<string, LocalizedString> = {
  [ORDER_PLACED_NOTE]: ls(ORDER_PLACED_NOTE, "ویب سائٹ سے آرڈر دیا گیا"),
  [PAYMENT_REFERENCE_NOTE]: ls(PAYMENT_REFERENCE_NOTE, "ادائیگی کی تفصیل جمع کرائی گئی (تصدیق باقی)"),
};

export function timelineNote(note: string, lang: Lang): string {
  const known = TIMELINE_NOTES[note.trim()];
  return known ? t(known, lang) : note;
}

/** Localised zod field messages for `fromZod(err, { messages })` (keys are the schema's field paths). */
export function checkoutFieldMessages(lang: Lang): Record<string, string> {
  return {
    items: m("cartEmpty", lang),
    name: m("nameRequired", lang),
    phone: m("phoneRequired", lang),
    email: m("emailInvalid", lang),
    address: m("addressRequired", lang),
    city: m("cityRequired", lang),
    notes: m("tooLong", lang),
    couponCode: m("couponInvalid", lang),
    giftMessage: m("tooLong", lang),
    mediaId: m("rxUploadRequired", lang),
  };
}

/**
 * zod issues of `checkoutInputSchema` → friendly localized field errors (security 1-H): never a raw zod text (regex
 * patterns, "expected nonoptional") on a visitor screen. Errors on fields the form does not show (idempotency key,
 * honeypot, totals) become one generic `message` with no field highlighted.
 */
export function checkoutZodErrors(issues: readonly { path: readonly PropertyKey[]; code: string }[], lang: Lang, caps: { lines: number; units: number; qty: number }): { message: string; fieldErrors: Record<string, string> } {
  const known = checkoutFieldMessages(lang);
  const fieldErrors: Record<string, string> = {};
  let generic = false;
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "");
    if (key === "items") {
      if (fieldErrors.items) continue;
      if (issue.path.length === 1) fieldErrors.items = issue.code === "too_big" ? m("tooManyLines", lang, { n: caps.lines }) : issue.code === "custom" ? m("tooManyUnits", lang, { n: caps.units }) : m("cartEmpty", lang);
      else fieldErrors.items = issue.path[2] === "qty" && issue.code === "too_big" ? m("qtyTooHigh", lang, { n: caps.qty }) : m("invalidRequest", lang);
    } else if (key in known && key !== "mediaId") {
      if (!fieldErrors[key]) fieldErrors[key] = known[key];
    } else generic = true;
  }
  const onlyItems = Object.keys(fieldErrors).length === 1 && fieldErrors.items;
  if (onlyItems) return { message: fieldErrors.items, fieldErrors };
  if (!Object.keys(fieldErrors).length && generic) return { message: m("invalidRequest", lang), fieldErrors };
  return { message: m("fixFields", lang), fieldErrors };
}

export type CheckoutMessageKey = keyof typeof checkoutMessages;

export function m(key: CheckoutMessageKey, lang: Lang, vars: Record<string, string | number> = {}): string {
  return fill(t(checkoutMessages[key] as LocalizedString, lang), vars);
}

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}
