/** Storefront review texts (EN + UR). Client-safe. Admin pages are English-only (admin-lang.ts). */
import { ls } from "@/lib/i18n";

export const rui = {
  title: ls("Customer reviews", "صارفین کے تبصرے"),
  basedOn: ls("Based on {n} reviews", "{n} تبصروں کی بنیاد پر"),
  basedOnOne: ls("Based on 1 review", "1 تبصرے کی بنیاد پر"),
  outOf5: ls("{r} out of 5 stars", "5 میں سے {r} ستارے"),
  starsRow: ls("{s} stars", "{s} ستارے"),
  starRow: ls("1 star", "1 ستارہ"),
  /** histogram row label for screen readers: "5 stars: 3 reviews (60%)" */
  rowSr: ls("{s} stars: {n} reviews ({p}%)", "{s} ستارے: {n} تبصرے ({p}٪)"),
  empty: ls("No reviews yet.", "ابھی کوئی تبصرہ نہیں۔"),
  emptyHint: ls("Bought this item? Share your experience to help other buyers.", "یہ چیز خریدی ہے؟ دوسرے خریداروں کی مدد کے لیے اپنا تجربہ لکھیں۔"),
  verified: ls("Verified purchase", "تصدیق شدہ خریداری"),
  verifiedOnly: ls("Verified purchases only", "صرف تصدیق شدہ خریداریاں"),
  showMore: ls("Show more reviews", "مزید تبصرے دیکھیں"),
  noVerified: ls("No reviews from verified purchases yet.", "ابھی تصدیق شدہ خریداری کا کوئی تبصرہ نہیں۔"),
  loadFailed: ls("Reviews could not be loaded. Please try again.", "تبصرے لوڈ نہیں ہو سکے۔ براہ کرم دوبارہ کوشش کریں۔"),
  write: ls("Write a review", "تبصرہ لکھیں"),
  edit: ls("Edit your review", "اپنا تبصرہ تبدیل کریں"),
  signIn: ls("Sign in to write a review", "تبصرہ لکھنے کے لیے سائن ان کریں"),
  signInHint: ls("Reviews come from customer accounts, so every review belongs to a real buyer.", "تبصرے صارف اکاؤنٹس سے آتے ہیں، تاکہ ہر تبصرہ کسی حقیقی خریدار کا ہو۔"),
  formTitle: ls("Your review", "آپ کا تبصرہ"),
  rating: ls("Your rating", "آپ کی ریٹنگ"),
  ratingOption: ls("{s} stars", "{s} ستارے"),
  ratingOptionOne: ls("1 star", "1 ستارہ"),
  name: ls("Name shown with the review", "تبصرے کے ساتھ دکھایا جانے والا نام"),
  reviewTitle: ls("Title (optional)", "عنوان (اختیاری)"),
  reviewTitlePh: ls("e.g. Sharp out of the box", "مثلاً: ڈبے سے ہی تیز"),
  body: ls("Your review", "آپ کا تبصرہ"),
  bodyHelp: ls("What did you like or dislike? How was the finish, the delivery and the packing? At least {n} characters.", "آپ کو کیا پسند آیا یا نہیں؟ فنشنگ، ڈیلیوری اور پیکنگ کیسی رہی؟ کم از کم {n} حروف۔"),
  submit: ls("Submit review", "تبصرہ بھیجیں"),
  update: ls("Update review", "تبصرہ اپ ڈیٹ کریں"),
  cancel: ls("Cancel", "منسوخ"),
  moderationNote: ls("The store checks every review before it is published.", "اسٹور ہر تبصرہ شائع کرنے سے پہلے دیکھتا ہے۔"),
  pendingNote: ls("Your review is waiting for the store's approval.", "آپ کا تبصرہ اسٹور کی منظوری کا منتظر ہے۔"),
  rejectedNote: ls("The store did not publish your review. You can edit it and send it again.", "اسٹور نے آپ کا تبصرہ شائع نہیں کیا۔ آپ اسے تبدیل کر کے دوبارہ بھیج سکتے ہیں۔"),
  approvedNote: ls("Your review is published. Editing it sends it for approval again.", "آپ کا تبصرہ شائع ہو چکا ہے۔ تبدیلی کرنے پر یہ دوبارہ منظوری کے لیے جائے گا۔"),
  loading: ls("Loading…", "لوڈ ہو رہا ہے…"),
  /** rating link under the product title */
  countMany: ls("{n} reviews", "{n} تبصرے"),
  countOne: ls("1 review", "1 تبصرہ"),
  /** account order page (delivered orders) */
  rateItems: ls("How were your items?", "آپ کو اشیاء کیسی لگیں؟"),
  rateItemsHint: ls("Your review helps other buyers. The store approves each review before it is published.", "آپ کا تبصرہ دوسرے خریداروں کی مدد کرتا ہے۔ اسٹور ہر تبصرہ شائع کرنے سے پہلے منظور کرتا ہے۔"),
  reviewThis: ls("Review this product", "اس پروڈکٹ پر تبصرہ کریں"),
} as const;

/** Messages returned by the review actions. */
export const reviewMessages = {
  thanks: ls("Thank you! Your review will appear once the store approves it.", "شکریہ! اسٹور کی منظوری کے بعد آپ کا تبصرہ شائع ہو جائے گا۔"),
  updated: ls("Your review was updated and will appear again once the store approves it.", "آپ کا تبصرہ اپ ڈیٹ ہو گیا ہے اور اسٹور کی منظوری کے بعد دوبارہ شائع ہو گا۔"),
  signIn: ls("Please sign in to your account to write a review.", "تبصرہ لکھنے کے لیے براہ کرم اپنے اکاؤنٹ میں سائن ان کریں۔"),
  off: ls("This store does not accept reviews at the moment.", "یہ اسٹور فی الحال تبصرے قبول نہیں کر رہا۔"),
  rating: ls("Please choose a rating from 1 to 5 stars.", "براہ کرم 1 سے 5 ستاروں میں سے ریٹنگ منتخب کریں۔"),
  name: ls("Please enter your name (2–60 characters).", "براہ کرم اپنا نام درج کریں (2 سے 60 حروف)۔"),
  title: ls("The title can be at most 100 characters.", "عنوان زیادہ سے زیادہ 100 حروف کا ہو سکتا ہے۔"),
  body: ls("Please write at least 20 characters (at most 2,000).", "براہ کرم کم از کم 20 حروف لکھیں (زیادہ سے زیادہ 2,000)۔"),
  tooMany: ls("You have sent several reviews in a short time. Please try again later.", "آپ نے کم وقت میں کئی تبصرے بھیجے ہیں۔ براہ کرم کچھ دیر بعد کوشش کریں۔"),
} as const;
