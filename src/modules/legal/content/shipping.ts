import { contactSection, p, sec, ul, zones, type PolicyDef } from "./dsl";

export const shipping: PolicyDef = {
  slug: "shipping",
  summary: {
    en: "Shipping across Pakistan from {storeName}: delivery times by city, charges and free delivery, secure packaging, age check at handover and failed deliveries.",
    ur: "{storeName} کی پاکستان بھر میں ڈیلیوری: شہر کے حساب سے ڈیلیوری کا وقت، چارجز اور مفت ڈیلیوری، محفوظ پیکنگ، حوالگی پر عمر کی جانچ اور ناکام ڈیلیوری۔",
  },
  intro: [
    p(
      "{storeName} delivers orders across Pakistan through trusted courier partners. This policy explains where we deliver, how long it takes, what it costs and what happens at delivery. It forms part of our [Terms & Conditions](/policies/terms).",
      "{storeName} قابلِ اعتماد کوریئر کمپنیوں کے ذریعے پورے پاکستان میں آرڈر ڈیلیور کرتا ہے۔ یہ پالیسی بتاتی ہے کہ ہم کہاں ڈیلیوری کرتے ہیں، اس میں کتنا وقت لگتا ہے، اس کا خرچ کتنا ہے اور ڈیلیوری کے وقت کیا ہوتا ہے۔ یہ ہماری [شرائط و ضوابط](/policies/terms) کا حصہ ہے۔",
    ),
  ],
  sections: [
    sec("coverage", ["Where we deliver", "ہم کہاں ڈیلیوری کرتے ہیں"], [
      p(
        "We deliver to addresses within Pakistan only. Some remote areas are not served by our couriers or take longer; if we cannot deliver to your area we will tell you and cancel the order with a full refund of any amount paid.",
        "ہم صرف پاکستان کے اندر کے پتوں پر ڈیلیوری کرتے ہیں۔ کچھ دور دراز علاقوں میں ہمارے کوریئر سروس نہیں دیتے یا وہاں زیادہ وقت لگتا ہے؛ اگر ہم آپ کے علاقے میں ڈیلیوری نہ کر سکیں تو آپ کو بتا کر آرڈر منسوخ کر دیں گے اور ادا شدہ پوری رقم واپس کر دیں گے۔",
      ),
      p(
        "We do not ship blades outside Pakistan. Many countries restrict the import of swords and knives, and anyone who takes a product abroad is solely responsible for the laws and customs rules of every country concerned.",
        "ہم بلیڈ پاکستان سے باہر نہیں بھیجتے۔ بہت سے ممالک میں تلواروں اور چاقوؤں کی درآمد پر پابندیاں ہیں، اور جو شخص کوئی چیز بیرونِ ملک لے جائے وہ متعلقہ تمام ممالک کے قوانین اور کسٹمز قواعد کا خود ذمہ دار ہے۔",
        "blades",
      ),
    ]),
    sec("delivery-times", ["Processing and delivery times", "تیاری اور ڈیلیوری کا وقت"], [
      p(
        "Ready-stock orders are usually dispatched within 1–2 working days after the order is confirmed (and, for prepaid orders, after the payment has been verified). Delivery after dispatch takes:",
        "تیار اسٹاک کے آرڈر عام طور پر آرڈر کی تصدیق (اور پیشگی ادائیگی والے آرڈرز میں ادائیگی کی تصدیق) کے 1 سے 2 کاروباری دنوں میں روانہ کر دیے جاتے ہیں۔ روانگی کے بعد ڈیلیوری میں یہ وقت لگتا ہے:",
      ),
      zones(),
      p(
        "Your city’s delivery charge and estimated delivery time are also shown at checkout before you place the order.",
        "آپ کے شہر کے ڈیلیوری چارجز اور ڈیلیوری کا متوقع وقت آرڈر دینے سے پہلے چیک آؤٹ پر بھی دکھایا جاتا ہے۔",
      ),
      p(
        "**Made-to-order products:** total time = the production lead time shown on the product page (or confirmed to you) + the delivery time above. Production starts after the advance payment is verified.",
        "**آرڈر پر تیار ہونے والی مصنوعات:** کل وقت = پروڈکٹ کے صفحے پر درج (یا آپ کو بتایا گیا) تیاری کا دورانیہ + اوپر دیا گیا ڈیلیوری کا وقت۔ تیاری پیشگی ادائیگی کی تصدیق کے بعد شروع ہوتی ہے۔",
      ),
      p(
        "All times are estimates in working days (excluding Sundays and public holidays) and are not guaranteed. Delays can be caused by couriers, weather, strikes, road closures, public holidays or other events beyond our control.",
        "تمام اوقات کاروباری دنوں (اتوار اور سرکاری تعطیلات کے علاوہ) میں تخمینی ہیں اور ان کی ضمانت نہیں دی جاتی۔ کوریئر، موسم، ہڑتالوں، راستوں کی بندش، سرکاری تعطیلات یا ہمارے اختیار سے باہر دیگر حالات کی وجہ سے تاخیر ہو سکتی ہے۔",
      ),
    ]),
    sec("charges", ["Delivery charges", "ڈیلیوری چارجز"], [
      p(
        "Delivery charges depend on your city and are calculated at checkout before you confirm the order.",
        "ڈیلیوری چارجز آپ کے شہر کے حساب سے ہوتے ہیں اور آرڈر کی تصدیق سے پہلے چیک آؤٹ پر شمار کیے جاتے ہیں۔",
      ),
      p("Where no city rate applies, the standard delivery charge is {shippingFee}.", "جہاں شہر کا الگ ریٹ نہ ہو وہاں معیاری ڈیلیوری چارج {shippingFee} ہے۔"),
      p("Orders of {freeShippingAbove} or more qualify for free delivery.", "{freeShippingAbove} یا اس سے زیادہ کے آرڈرز پر ڈیلیوری مفت ہے۔"),
    ]),
    sec("packaging", ["Packaging of sharp items", "تیز دھار اشیاء کی پیکنگ"], [
      p(
        "Every edged product is sheathed or fitted with a rigid edge guard, wrapped, and packed in sturdy outer packaging that does not show what is inside, so that nobody handling the parcel can be cut. Please open parcels carefully, keeping fingers away from the edge.",
        "ہر دھار والی چیز کو نیام میں یا مضبوط گارڈ کے ساتھ لپیٹ کر ایسی مضبوط بیرونی پیکنگ میں بند کیا جاتا ہے جس سے اندر کی چیز ظاہر نہ ہو، تاکہ پارسل سنبھالنے والا کوئی فرد زخمی نہ ہو۔ براہِ کرم پارسل احتیاط سے کھولیں اور انگلیاں دھار سے دور رکھیں۔",
      ),
    ], "blades"),
    sec("packaging", ["Packaging", "پیکنگ"], [
      p(
        "Products are packed securely to protect them in transit. Please check the packaging at delivery as described in our [Returns Policy](/policies/returns).",
        "مصنوعات کو ترسیل کے دوران حفاظت کے لیے مضبوطی سے پیک کیا جاتا ہے۔ براہِ کرم ڈیلیوری کے وقت پیکنگ کی جانچ ہماری [واپسی کی پالیسی](/policies/returns) کے مطابق کریں۔",
      ),
    ], "general"),
    sec("age-check", ["Age and ID check at handover", "حوالگی کے وقت عمر اور شناخت کی جانچ"], [
      p(
        "Our products are sold only to persons aged {minAge} or over. The courier may ask the person receiving the parcel to show a CNIC or other proof of age, and will not hand it over to anyone who appears to be under {minAge} or who cannot show ID when asked. In that case the delivery counts as failed.",
        "ہماری مصنوعات صرف {minAge} سال یا اس سے زیادہ عمر کے افراد کو فروخت کی جاتی ہیں۔ کوریئر پارسل وصول کرنے والے سے شناختی کارڈ یا عمر کا کوئی اور ثبوت طلب کر سکتا ہے، اور ایسے کسی فرد کو پارسل نہیں دے گا جو {minAge} سال سے کم عمر معلوم ہو یا طلب کرنے پر شناخت نہ دکھا سکے۔ ایسی صورت میں ڈیلیوری ناکام شمار ہوگی۔",
      ),
    ]),
    sec("failed-delivery", ["Failed delivery", "ناکام ڈیلیوری"], [
      p(
        "If the courier cannot deliver because the address is incomplete or wrong, your phone is unreachable, nobody aged {minAge} or over is available, or the parcel is refused, the courier will usually try again or contact you. If delivery still fails, the parcel is returned to us and we may:",
        "اگر پتہ نامکمل یا غلط ہونے، فون نمبر پر رابطہ نہ ہونے، {minAge} سال یا زائد عمر کا کوئی فرد موجود نہ ہونے، یا پارسل لینے سے انکار کی وجہ سے کوریئر ڈیلیوری نہ کر سکے تو عام طور پر کوریئر دوبارہ کوشش کرتا ہے یا آپ سے رابطہ کرتا ہے۔ اگر پھر بھی ڈیلیوری نہ ہو سکے تو پارسل ہمیں واپس آ جاتا ہے اور ہم:",
      ),
      ul([
        ["contact you to arrange redelivery, with the new delivery charges paid in advance; or", "آپ سے رابطہ کر کے دوبارہ ڈیلیوری کا انتظام کر سکتے ہیں، جس کے نئے ڈیلیوری چارجز پیشگی ادا کرنا ہوں گے؛ یا"],
        [
          "cancel the order and refund any amount paid, minus the delivery and return charges (advances for made-to-order products follow our Terms & Conditions).",
          "آرڈر منسوخ کر کے ادا شدہ رقم، ڈیلیوری اور واپسی کے اخراجات منہا کر کے، واپس کر سکتے ہیں (آرڈر پر تیار ہونے والی مصنوعات کی پیشگی رقم ہماری شرائط و ضوابط کے مطابق ہوگی)۔",
        ],
      ]),
      p(
        "Repeatedly refused cash-on-delivery parcels are covered by our [Returns Policy](/policies/returns).",
        "بار بار کیش آن ڈیلیوری پارسل لینے سے انکار کی صورت میں ہماری [واپسی کی پالیسی](/policies/returns) لاگو ہوتی ہے۔",
      ),
    ]),
    sec("tracking", ["Tracking your order", "آرڈر کی ٹریکنگ"], [
      p(
        "When your order is dispatched we share the courier name and tracking number by SMS, WhatsApp or email. You can also check your order status on our website with your order number.",
        "آرڈر روانہ ہونے پر ہم ایس ایم ایس، واٹس ایپ یا ای میل کے ذریعے کوریئر کا نام اور ٹریکنگ نمبر بھیج دیتے ہیں۔ آپ اپنے آرڈر نمبر کے ذریعے ہماری ویب سائٹ پر بھی آرڈر کی صورتحال دیکھ سکتے ہیں۔",
      ),
      p("For any delivery question, message us on WhatsApp at {whatsapp}.", "ڈیلیوری سے متعلق کسی بھی سوال کے لیے ہمیں واٹس ایپ {whatsapp} پر پیغام بھیجیں۔"),
    ]),
    sec("risk", ["Risk of loss", "نقصان کا خطرہ"], [
      p(
        "We bear the risk of loss or damage until the parcel is handed over. Risk passes to you when the parcel is handed to you, or to any person who accepts it at your delivery address. Damage in transit must be reported within 48 hours as explained in our [Returns Policy](/policies/returns).",
        "پارسل کی حوالگی تک گم ہونے یا خراب ہونے کا خطرہ ہمارے ذمے ہے۔ یہ خطرہ اس وقت آپ کو منتقل ہو جاتا ہے جب پارسل آپ کے، یا آپ کے ڈیلیوری پتے پر اسے وصول کرنے والے کسی بھی فرد کے، حوالے کر دیا جائے۔ ترسیل کے دوران ہونے والے نقصان کی اطلاع 48 گھنٹے کے اندر دینا ضروری ہے، جیسا کہ ہماری [واپسی کی پالیسی](/policies/returns) میں بیان کیا گیا ہے۔",
      ),
    ]),
    contactSection(["For delivery questions, contact us:", "ڈیلیوری سے متعلق سوالات کے لیے ہم سے رابطہ کریں:"]),
  ],
};
