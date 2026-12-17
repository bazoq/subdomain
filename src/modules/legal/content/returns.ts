import { contactSection, ol, p, sec, ul, type PolicyDef } from "./dsl";

export const returns: PolicyDef = {
  slug: "returns",
  summary: {
    en: "Returns, refunds and exchanges at {storeName}: {returnDays}-day returns on unused items, damaged or wrong item claims within 48 hours, refund methods and timelines.",
    ur: "{storeName} پر واپسی، رقم کی واپسی اور تبادلہ: غیر استعمال شدہ اشیاء کی {returnDays} دن میں واپسی، خراب یا غلط چیز کی 48 گھنٹے میں اطلاع، رقم کی واپسی کا طریقہ اور مدت۔",
  },
  intro: [
    p(
      "We want you to be happy with your purchase from {storeName}. This policy explains how inspections, returns, exchanges and refunds work. It forms part of our [Terms & Conditions](/policies/terms) and does not affect any rights you have under the applicable consumer protection laws of Pakistan.",
      "ہم چاہتے ہیں کہ آپ {storeName} سے اپنی خریداری سے مطمئن ہوں۔ یہ پالیسی بتاتی ہے کہ چیز کی جانچ، واپسی، تبادلہ اور رقم کی واپسی کیسے ہوتی ہے۔ یہ ہماری [شرائط و ضوابط](/policies/terms) کا حصہ ہے اور پاکستان کے نافذ العمل صارفین کے تحفظ کے قوانین کے تحت آپ کے کسی حق کو متاثر نہیں کرتی۔",
    ),
  ],
  sections: [
    sec("inspection", ["Inspect your parcel at delivery", "ڈیلیوری کے وقت پارسل کی جانچ"], [
      p(
        "Please check the outer packaging before you accept the parcel. If it is visibly damaged, opened, wet or tampered with, refuse it or ask the rider to record the damage, and take photos. Then open the parcel as soon as possible and check that the item is correct and undamaged.",
        "پارسل وصول کرنے سے پہلے اس کی بیرونی پیکنگ ضرور دیکھیں۔ اگر پیکنگ واضح طور پر خراب، کھلی ہوئی، گیلی یا چھیڑی ہوئی ہو تو پارسل لینے سے انکار کریں یا رائیڈر سے نقصان درج کروائیں، اور تصاویر لے لیں۔ پھر جلد از جلد پارسل کھول کر دیکھیں کہ چیز درست اور صحیح حالت میں ہے۔",
      ),
      p(
        "**Open the packaging carefully: the product inside is sharp.** Cut the tape away from the blade, keep fingers clear of the edge and do not pull the blade out of its sheath or guard towards your hand.",
        "**پیکنگ احتیاط سے کھولیں: اندر موجود چیز تیز دھار ہے۔** ٹیپ بلیڈ سے دور کی جانب سے کاٹیں، انگلیاں دھار سے دور رکھیں اور بلیڈ کو نیام یا گارڈ سے اپنے ہاتھ کی طرف نہ کھینچیں۔",
        "blades",
      ),
    ]),
    sec("return-window", ["Returns within {returnDays} days", "{returnDays} دن کے اندر واپسی"], [
      p("You may return an item within {returnDays} days of delivery if:", "آپ ڈیلیوری کے {returnDays} دن کے اندر چیز واپس کر سکتے ہیں، بشرطیکہ:"),
      ul([
        ["it is unused, unwashed and in the same condition in which you received it;", "وہ غیر استعمال شدہ ہو، دھوئی نہ گئی ہو اور اسی حالت میں ہو جس میں آپ کو ملی تھی؛"],
        ["it has not been sharpened, honed, tested on any material or altered in any way;", "اسے تیز، سان یا کسی چیز پر آزمایا نہ گیا ہو اور اس میں کسی قسم کی تبدیلی نہ کی گئی ہو؛", "blades"],
        [
          "it is in its original packaging with all tags, sheaths, boxes, certificates, accessories and free gifts;",
          "وہ اپنی اصل پیکنگ میں ہو اور اس کے ساتھ تمام ٹیگ، نیام، ڈبے، سرٹیفکیٹ، لوازمات اور مفت تحائف موجود ہوں؛",
        ],
        ["you can show proof of purchase, such as your order number.", "آپ خریداری کا ثبوت، مثلاً آرڈر نمبر، پیش کر سکیں۔"],
      ]),
      p(
        "For a change-of-mind return, the cost of sending the item back is yours unless we agree otherwise, and the original delivery charge is not refunded.",
        "پسند بدلنے کی بنا پر واپسی میں چیز واپس بھیجنے کا خرچ آپ کے ذمے ہوگا، الا یہ کہ ہم کچھ اور طے کریں، اور ابتدائی ڈیلیوری چارجز واپس نہیں کیے جاتے۔",
      ),
    ]),
    sec("non-returnable", ["Items that cannot be returned", "ناقابلِ واپسی اشیاء"], [
      p(
        "Unless they arrive damaged, defective or wrong, the following items cannot be returned or exchanged:",
        "اگر یہ اشیاء خراب، نقص والی یا غلط نہ پہنچیں تو انہیں واپس یا تبدیل نہیں کیا جا سکتا:",
      ),
      ul([
        [
          "blades, knives and swords that have been sharpened, honed or used, or that show any sign of use or cutting;",
          "وہ بلیڈ، چاقو اور تلواریں جنہیں تیز کیا گیا ہو، سان پر لگایا گیا ہو یا استعمال کیا گیا ہو، یا جن پر استعمال یا کاٹنے کا کوئی نشان ہو؛",
          "blades",
        ],
        ["products with custom engraving, names or personalisation;", "وہ مصنوعات جن پر خصوصی کندہ کاری، نام یا ذاتی تخصیص کی گئی ہو؛"],
        ["made-to-order products made to your specifications;", "آپ کی بتائی گئی تفصیلات کے مطابق آرڈر پر تیار کی گئی مصنوعات؛"],
        [
          "hygiene and safety items once their seal or packaging has been opened, such as blade oils, sharpening compounds, cut-resistant gloves and protective gear;",
          "حفظانِ صحت اور حفاظت سے متعلق اشیاء جن کی سیل یا پیکنگ کھل چکی ہو، مثلاً بلیڈ کا تیل، تیز کرنے کے مرکبات، کٹ سے بچاؤ کے دستانے اور حفاظتی سامان؛",
          "blades",
        ],
        ["hygiene and personal-care items once their seal or packaging has been opened;", "حفظانِ صحت اور ذاتی نگہداشت کی اشیاء جن کی سیل یا پیکنگ کھل چکی ہو؛", "general"],
        ["items marked as final sale or non-returnable on the product page.", "وہ اشیاء جنہیں پروڈکٹ کے صفحے پر حتمی فروخت یا ناقابلِ واپسی لکھا گیا ہو۔"],
      ]),
    ]),
    sec("damaged-or-wrong", ["Damaged, defective or wrong items", "خراب، نقص والی یا غلط اشیاء"], [
      p(
        "If your item arrives damaged or defective, is not what you ordered, or something is missing, contact us **within 48 hours of delivery**[[ on WhatsApp at {whatsapp}]][[ or by email at {email}]] with:",
        "اگر آپ کی چیز خراب یا نقص والی پہنچے، آپ کے آرڈر کے مطابق نہ ہو، یا کوئی چیز کم ہو تو **ڈیلیوری کے 48 گھنٹے کے اندر**[[ واٹس ایپ {whatsapp} پر]][[ یا ای میل {email} پر]] ہم سے رابطہ کریں اور یہ فراہم کریں:",
      ),
      ul([
        ["your order number;", "اپنا آرڈر نمبر؛"],
        [
          "clear photos (and a short video if possible) of the item, the packaging and the courier label.",
          "چیز، پیکنگ اور کوریئر لیبل کی واضح تصاویر (اور اگر ممکن ہو تو مختصر ویڈیو)۔",
        ],
      ]),
      p(
        "Do not use, sharpen or alter the item. Once we have verified the claim, we will replace or repair the item or refund it, at no extra cost to you, including the return shipping. Couriers require prompt notice of transit damage, so claims made after 48 hours may not be accepted.",
        "چیز کو استعمال، تیز یا تبدیل نہ کریں۔ دعوے کی تصدیق کے بعد ہم آپ پر کوئی اضافی خرچ ڈالے بغیر، بشمول واپسی کی ترسیل، چیز تبدیل یا مرمت کریں گے یا رقم واپس کریں گے۔ کوریئر کمپنیاں ترسیل کے دوران نقصان کی فوری اطلاع کا تقاضا کرتی ہیں، اس لیے 48 گھنٹے کے بعد کیے گئے دعوے قبول نہ کیے جانے کا امکان ہے۔",
      ),
    ]),
    sec("how-to-return", ["How to return an item", "چیز واپس کرنے کا طریقہ"], [
      ol([
        [
          "Contact us with your order number and the reason before you send anything back.",
          "کچھ بھی واپس بھیجنے سے پہلے اپنے آرڈر نمبر اور وجہ کے ساتھ ہم سے رابطہ کریں۔",
        ],
        ["We confirm whether the return is accepted and send you the return address and instructions.", "ہم بتائیں گے کہ واپسی منظور ہے یا نہیں، اور آپ کو واپسی کا پتہ اور ہدایات بھیجیں گے۔"],
        [
          "Pack the item securely in its original packaging. Every blade must be in its sheath or wrapped with a rigid edge guard so that nobody handling the parcel can be cut.",
          "چیز کو اس کی اصل پیکنگ میں محفوظ طریقے سے پیک کریں۔ ہر بلیڈ نیام میں ہو یا مضبوط گارڈ میں لپٹا ہو تاکہ پارسل سنبھالنے والا کوئی فرد زخمی نہ ہو۔",
          "blades",
        ],
        ["Pack the item securely in its original packaging.", "چیز کو اس کی اصل پیکنگ میں محفوظ طریقے سے پیک کریں۔", "general"],
        [
          "Send it by a traceable courier, or as we arrange, and keep the receipt and tracking number.",
          "اسے ایسے کوریئر سے بھیجیں جس کی ٹریکنگ ہو سکے، یا جیسے ہم انتظام کریں، اور رسید اور ٹریکنگ نمبر سنبھال کر رکھیں۔",
        ],
        ["We inspect the item within a few working days of receiving it and tell you the result.", "ہم چیز موصول ہونے کے چند کاروباری دنوں میں اس کا معائنہ کر کے آپ کو نتیجہ بتائیں گے۔"],
      ]),
      p(
        "Items sent back without our prior agreement, or that do not pass inspection, may be returned to you at your cost.",
        "ہماری پیشگی منظوری کے بغیر واپس بھیجی گئی یا معائنے میں پوری نہ اترنے والی اشیاء آپ کے خرچ پر آپ کو واپس بھیجی جا سکتی ہیں۔",
      ),
    ]),
    sec("exchanges", ["Exchanges", "تبادلہ"], [
      p(
        "Subject to stock, you may exchange an eligible item for another size, variant or product within the return window. If the new item costs more you pay the difference; if it costs less we refund the difference.",
        "اسٹاک کی دستیابی کی شرط پر، آپ واپسی کی مدت کے اندر قابلِ واپسی چیز کو کسی دوسرے سائز، ورژن یا پروڈکٹ سے تبدیل کر سکتے ہیں۔ نئی چیز مہنگی ہو تو فرق آپ ادا کریں گے، اور سستی ہو تو فرق آپ کو واپس کیا جائے گا۔",
      ),
    ]),
    sec("refunds", ["Refunds: method and timeline", "رقم کی واپسی: طریقہ اور مدت"], [
      p(
        "Once a returned item has passed inspection, or a claim has been verified, we approve the refund and send it within 7 working days:",
        "واپس کی گئی چیز کے معائنے میں کامیاب ہونے، یا دعوے کی تصدیق کے بعد، ہم رقم کی واپسی منظور کر کے 7 کاروباری دنوں کے اندر بھیج دیتے ہیں:",
      ),
      ul([
        [
          "**bank transfer or mobile wallet payments:** to the account the payment came from, or to another bank account or wallet in your name that you give us;",
          "**بینک ٹرانسفر یا موبائل والیٹ سے ادائیگی:** اسی اکاؤنٹ میں جس سے ادائیگی ہوئی تھی، یا آپ کے نام کے کسی دوسرے بینک اکاؤنٹ یا والیٹ میں جو آپ بتائیں؛",
        ],
        [
          "**card or online gateway payments:** back to the original card or account through the payment gateway (your bank may take additional time to show it);",
          "**کارڈ یا آن لائن گیٹ وے سے ادائیگی:** پیمنٹ گیٹ وے کے ذریعے اسی کارڈ یا اکاؤنٹ میں (آپ کے بینک کو رقم ظاہر کرنے میں مزید وقت لگ سکتا ہے)؛",
        ],
        ["**cash on delivery:** by bank transfer or mobile wallet to an account in your name.", "**کیش آن ڈیلیوری:** آپ کے نام کے بینک اکاؤنٹ یا موبائل والیٹ میں ٹرانسفر کے ذریعے۔"],
      ]),
      p(
        "Delivery charges are refunded only when the item was damaged, defective or wrong. Advances for made-to-order products follow the rules in our [Terms & Conditions](/policies/terms): they are non-refundable once production has started, unless we cannot make or deliver the product.",
        "ڈیلیوری چارجز صرف اسی صورت میں واپس کیے جاتے ہیں جب چیز خراب، نقص والی یا غلط ہو۔ آرڈر پر تیار ہونے والی مصنوعات کی پیشگی رقم ہماری [شرائط و ضوابط](/policies/terms) کے مطابق ہے: تیاری شروع ہونے کے بعد یہ ناقابلِ واپسی ہے، سوائے اس کے کہ ہم چیز تیار یا ڈیلیور نہ کر سکیں۔",
      ),
    ]),
    sec("cod-refusal", ["Refusing a cash-on-delivery parcel", "کیش آن ڈیلیوری پارسل لینے سے انکار"], [
      p(
        "Refusing a cash-on-delivery parcel without a valid reason (for example when it is not damaged or wrong) costs us delivery and return charges. If you refuse, or repeatedly fail to accept, a cash-on-delivery parcel:",
        "کسی معقول وجہ کے بغیر (مثلاً جب چیز خراب یا غلط نہ ہو) کیش آن ڈیلیوری پارسل لینے سے انکار ہمیں ڈیلیوری اور واپسی کے اخراجات میں ڈالتا ہے۔ اگر آپ کیش آن ڈیلیوری پارسل لینے سے انکار کریں، یا بار بار وصول نہ کریں تو:",
      ),
      ul([
        [
          "we may stop accepting cash-on-delivery orders from your phone number or address and require advance payment for future orders;",
          "ہم آپ کے فون نمبر یا پتے سے کیش آن ڈیلیوری آرڈر قبول کرنا بند کر کے آئندہ آرڈرز کے لیے پیشگی ادائیگی کا تقاضا کر سکتے ہیں؛",
        ],
        [
          "we may ask you to pay the delivery and return charges of the refused parcel before we accept a new order;",
          "نیا آرڈر قبول کرنے سے پہلے ہم آپ سے انکار شدہ پارسل کے ڈیلیوری اور واپسی کے اخراجات ادا کرنے کا کہہ سکتے ہیں؛",
        ],
        ["any advance already paid for a made-to-order product is not refunded.", "آرڈر پر تیار ہونے والی چیز کے لیے ادا کی گئی پیشگی رقم واپس نہیں کی جائے گی۔"],
      ]),
    ]),
    sec("cancellations", ["Cancelling an order", "آرڈر کی منسوخی"], [
      p(
        "You can cancel a ready-stock order free of charge before it is dispatched by contacting us. After dispatch, the return rules above apply. Made-to-order products cannot be cancelled once production has started.",
        "تیار اسٹاک کا آرڈر روانگی سے پہلے ہم سے رابطہ کر کے بغیر کسی چارج کے منسوخ کیا جا سکتا ہے۔ روانگی کے بعد اوپر دیے گئے واپسی کے اصول لاگو ہوں گے۔ آرڈر پر تیار ہونے والی مصنوعات تیاری شروع ہونے کے بعد منسوخ نہیں کی جا سکتیں۔",
      ),
    ]),
    contactSection(["For returns, exchanges and refunds, contact us:", "واپسی، تبادلے اور رقم کی واپسی کے لیے ہم سے رابطہ کریں:"]),
  ],
};
