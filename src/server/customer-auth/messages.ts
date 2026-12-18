/**
 * Localised (EN + UR) messages returned by the customer-account server actions. Pure data: safe for "use server"
 * modules, client components and tests. `cm(key, lang, vars)` substitutes `{name}` placeholders.
 *
 * Enumeration safety: sign-in failures share `loginFailed`, every password-reset request gets `resetRequested`, every
 * failed registration over an existing account / e-mail gets `registerUnavailable`, and every failed order claim gets
 * `claimNotFound` — whether or not an account, e-mail or order exists.
 */
import { ls, t, type Lang, type LocalizedString } from "@/lib/i18n";
import { CUSTOMER_LOCK_MINUTES, CUSTOMER_MAX_FAILS, RESET_TOKEN_MINUTES } from "./constants";

export const accountMessages = {
  fixFields: ls("Please fix the highlighted fields.", "براہ کرم نشان زد خانے درست کریں۔"),
  tooMany: ls("Too many attempts. Please wait a few minutes and try again.", "بہت زیادہ کوششیں۔ چند منٹ انتظار کر کے دوبارہ کوشش کریں۔"),
  unavailable: ls("Customer accounts are not available on this website.", "اس ویب سائٹ پر کسٹمر اکاؤنٹ دستیاب نہیں۔"),
  storeUnavailable: ls("This store is currently unavailable.", "یہ اسٹور فی الحال دستیاب نہیں۔"),
  somethingWrong: ls("Something went wrong. Please try again.", "کچھ غلط ہو گیا۔ دوبارہ کوشش کریں۔"),
  signInFirst: ls("Please sign in again.", "براہ کرم دوبارہ سائن ان کریں۔"),

  // fields
  nameRequired: ls("Enter your name.", "اپنا نام درج کریں۔"),
  nameTooLong: ls("Name is too long (max 80 characters).", "نام بہت لمبا ہے (زیادہ سے زیادہ 80 حروف)۔"),
  phoneInvalid: ls("Enter a valid Pakistani mobile number, e.g. 0300-1234567", "درست پاکستانی موبائل نمبر درج کریں، مثلاً 0300-1234567"),
  emailInvalid: ls("Enter a valid email address.", "درست ای میل ایڈریس درج کریں۔"),
  identifierRequired: ls("Enter your mobile number or email.", "اپنا موبائل نمبر یا ای میل درج کریں۔"),
  identifierInvalid: ls("Enter a valid Pakistani mobile number or email address.", "درست پاکستانی موبائل نمبر یا ای میل ایڈریس درج کریں۔"),
  passwordRequired: ls("Enter your password.", "اپنا پاس ورڈ درج کریں۔"),
  passwordShort: ls("Password must be at least 10 characters.", "پاس ورڈ کم از کم 10 حروف کا ہونا چاہیے۔"),
  passwordLong: ls("Password must be at most 200 characters.", "پاس ورڈ زیادہ سے زیادہ 200 حروف کا ہو سکتا ہے۔"),
  passwordMix: ls("Password must contain letters and numbers.", "پاس ورڈ میں حروف اور ہندسے دونوں ہونے چاہییں۔"),
  passwordCommon: ls("That password is too easy to guess. Choose something less common.", "یہ پاس ورڈ آسانی سے اندازہ لگایا جا سکتا ہے۔ کوئی کم عام پاس ورڈ چنیں۔"),
  passwordPersonal: ls("Password must not contain your mobile number.", "پاس ورڈ میں آپ کا موبائل نمبر نہیں ہونا چاہیے۔"),
  confirmMismatch: ls("The two passwords do not match.", "دونوں پاس ورڈ ایک جیسے نہیں۔"),
  termsRequired: ls("Please accept the Terms & Conditions to create an account.", "اکاؤنٹ بنانے کے لیے شرائط و ضوابط قبول کریں۔"),
  currentPasswordWrong: ls("Your current password is not correct.", "آپ کا موجودہ پاس ورڈ درست نہیں۔"),
  addressTooLong: ls("Address is too long (max 300 characters).", "پتہ بہت لمبا ہے (زیادہ سے زیادہ 300 حروف)۔"),
  cityTooLong: ls("City is too long (max 60 characters).", "شہر کا نام بہت لمبا ہے (زیادہ سے زیادہ 60 حروف)۔"),
  orderNumberInvalid: ls("Enter the order number, e.g. ORD-1024.", "آرڈر نمبر درج کریں، مثلاً ORD-1024۔"),

  // outcomes
  loginFailed: ls(
    `Mobile number / email or password is incorrect. After ${CUSTOMER_MAX_FAILS} wrong attempts, sign-in is paused for ${CUSTOMER_LOCK_MINUTES} minutes.`,
    `موبائل نمبر / ای میل یا پاس ورڈ درست نہیں۔ ${CUSTOMER_MAX_FAILS} غلط کوششوں کے بعد سائن ان ${CUSTOMER_LOCK_MINUTES} منٹ کے لیے روک دیا جاتا ہے۔`,
  ),
  registerUnavailable: ls(
    "We couldn't create an account with these details. If you already have an account, sign in or reset your password.",
    "ان تفصیلات کے ساتھ اکاؤنٹ نہیں بن سکا۔ اگر آپ کا اکاؤنٹ پہلے سے موجود ہے تو سائن ان کریں یا پاس ورڈ ری سیٹ کریں۔",
  ),
  registered: ls("Your account is ready.", "آپ کا اکاؤنٹ تیار ہے۔"),
  resetRequested: ls(
    `If an account matches and has an email address, we have sent it a link to choose a new password. The link works once and expires in ${RESET_TOKEN_MINUTES} minutes. No email? Contact the store on WhatsApp and they can set a temporary password for you.`,
    `اگر کوئی اکاؤنٹ ان تفصیلات سے ملتا ہے اور اس میں ای میل موجود ہے تو ہم نے نیا پاس ورڈ چننے کا لنک بھیج دیا ہے۔ یہ لنک ایک بار کام کرتا ہے اور ${RESET_TOKEN_MINUTES} منٹ میں ختم ہو جاتا ہے۔ ای میل نہیں؟ واٹس ایپ پر اسٹور سے رابطہ کریں، وہ آپ کے لیے عارضی پاس ورڈ سیٹ کر سکتے ہیں۔`,
  ),
  resetInvalid: ls("This reset link is invalid, already used or expired. Please request a new one.", "یہ ری سیٹ لنک غلط، پہلے سے استعمال شدہ یا ختم ہو چکا ہے۔ نیا لنک منگوائیں۔"),
  passwordChanged: ls("Your password has been changed.", "آپ کا پاس ورڈ تبدیل ہو گیا ہے۔"),
  profileSaved: ls("Your details have been saved.", "آپ کی تفصیلات محفوظ ہو گئیں۔"),
  emailTaken: ls("This email can't be used for your account. Use another email or leave it empty.", "یہ ای میل آپ کے اکاؤنٹ کے لیے استعمال نہیں ہو سکتی۔ کوئی اور ای میل لکھیں یا خانہ خالی چھوڑ دیں۔"),
  claimNotFound: ls(
    "We couldn't add that order. Check the order number and the mobile number used for the order.",
    "یہ آرڈر شامل نہیں ہو سکا۔ آرڈر نمبر اور آرڈر میں دیا گیا موبائل نمبر چیک کریں۔",
  ),
  claimAdded: ls("Order {label} has been added to your account.", "آرڈر {label} آپ کے اکاؤنٹ میں شامل ہو گیا۔"),
  claimAlready: ls("Order {label} is already in your account.", "آرڈر {label} پہلے سے آپ کے اکاؤنٹ میں ہے۔"),
  reorderNone: ls("None of these items can be ordered right now.", "ان میں سے کوئی چیز اس وقت آرڈر نہیں ہو سکتی۔"),
  reorderPartialOne: ls(
    "1 item is no longer available and was skipped; the other items have been added to your cart.",
    "1 چیز اب دستیاب نہیں تھی، اسے چھوڑ دیا گیا؛ باقی اشیاء آپ کے کارٹ میں شامل ہو گئیں۔",
  ),
  reorderPartial: ls(
    "{n} items are no longer available and were skipped; the other items have been added to your cart.",
    "{n} اشیاء اب دستیاب نہیں تھیں، انہیں چھوڑ دیا گیا؛ باقی اشیاء آپ کے کارٹ میں شامل ہو گئیں۔",
  ),
  reorderDone: ls("The items have been added to your cart.", "اشیاء آپ کے کارٹ میں شامل ہو گئیں۔"),
};

export type AccountMessageKey = keyof typeof accountMessages;

export function cm(key: AccountMessageKey, lang: Lang, vars: Record<string, string | number> = {}): string {
  return t(accountMessages[key] as LocalizedString, lang).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}
