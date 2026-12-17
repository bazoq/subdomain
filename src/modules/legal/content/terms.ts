import { contactSection, p, sec, ul, type PolicyDef } from "./dsl";

export const terms: PolicyDef = {
  slug: "terms",
  summary: {
    en: "Terms & Conditions of {storeName}: {minAge}+ buyers only, orders, prices, made-to-order advances, COD and online payment, delivery, liability and governing law.",
    ur: "{storeName} کی شرائط و ضوابط: صرف {minAge} سال یا زائد عمر کے خریدار، آرڈر، قیمتیں، پیشگی ادائیگی، کیش آن ڈیلیوری، ڈیلیوری، ذمہ داری اور نافذ العمل قانون۔",
  },
  intro: [
    p(
      "These Terms & Conditions (the “Terms”) govern your use of the website {domain} (the “Website”) and every order you place with {legalName}[[ (trading as {tradingName})]] (“we”, “us”, “our”).",
      "یہ شرائط و ضوابط ویب سائٹ {domain} کے استعمال اور {legalName}[[ (تجارتی نام: {tradingName})]] (آگے ”ہم“) کے ساتھ دیے گئے ہر آرڈر پر لاگو ہوتی ہیں۔",
    ),
    p(
      "By using the Website or placing an order, you confirm that you have read, understood and accepted these Terms together with our [Privacy Policy](/policies/privacy), [Returns Policy](/policies/returns), [Shipping Policy](/policies/shipping) and [Product Use Disclaimer](/policies/disclaimer), which form part of these Terms. If you do not agree, please do not use the Website or place an order.",
      "ویب سائٹ استعمال کر کے یا آرڈر دے کر آپ تصدیق کرتے ہیں کہ آپ نے یہ شرائط، ہماری [پرائیویسی پالیسی](/policies/privacy)، [واپسی کی پالیسی](/policies/returns)، [شپنگ پالیسی](/policies/shipping) اور [مصنوعات کے استعمال کا اعلانِ دستبرداری](/policies/disclaimer) پڑھ اور سمجھ لیے ہیں اور انہیں قبول کرتے ہیں۔ یہ سب ان شرائط کا حصہ ہیں۔ اگر آپ متفق نہیں ہیں تو براہِ کرم ویب سائٹ استعمال نہ کریں اور آرڈر نہ دیں۔",
    ),
  ],
  sections: [
    sec("eligibility", ["Eligibility and age", "اہلیت اور عمر"], [
      p(
        "You must be at least {minAge} years old and legally capable of entering into a binding contract to place an order. By placing an order you confirm that you meet these requirements and that all information you give us is true, complete and your own.",
        "آرڈر دینے کے لیے آپ کی عمر کم از کم {minAge} سال ہونا اور قانونی طور پر معاہدہ کرنے کا اہل ہونا ضروری ہے۔ آرڈر دے کر آپ تصدیق کرتے ہیں کہ آپ یہ شرائط پوری کرتے ہیں اور آپ کی دی ہوئی تمام معلومات درست، مکمل اور آپ کی اپنی ہیں۔",
      ),
      p(
        "Because our products include swords, knives and other sharp, edged articles, we do not sell them to anyone under {minAge}, we do not accept orders placed on behalf of a minor, and a parcel will not be handed over to a minor.",
        "چونکہ ہماری مصنوعات میں تلواریں، چاقو اور دیگر تیز دھار اشیاء شامل ہیں، اس لیے ہم یہ اشیاء {minAge} سال سے کم عمر کسی فرد کو فروخت نہیں کرتے، کسی نابالغ کی جانب سے دیا گیا آرڈر قبول نہیں کرتے، اور پارسل کسی نابالغ کے حوالے نہیں کیا جاتا۔",
        "blades",
      ),
      p(
        "We may ask for proof of age and identity (for example your CNIC) at any time, including before dispatch or at delivery, and may cancel the order if it is not provided.",
        "ہم کسی بھی وقت، بشمول ترسیل سے پہلے یا ڈیلیوری کے وقت، عمر اور شناخت کا ثبوت (مثلاً شناختی کارڈ) طلب کر سکتے ہیں، اور ثبوت فراہم نہ کرنے کی صورت میں آرڈر منسوخ کر سکتے ہیں۔",
      ),
    ]),
    sec("lawful-use", ["Lawful use", "قانونی استعمال"], [
      p(
        "You agree to use the Website and our products only for lawful purposes and in line with these Terms and all applicable laws of Pakistan. In particular, you must not:",
        "آپ اس بات سے اتفاق کرتے ہیں کہ ویب سائٹ اور ہماری مصنوعات صرف قانونی مقاصد کے لیے اور ان شرائط اور پاکستان کے تمام نافذ العمل قوانین کے مطابق استعمال کریں گے۔ خاص طور پر آپ:",
      ),
      ul([
        [
          "give false, incomplete or another person’s details, or place an order in someone’s name without their authority;",
          "غلط، نامکمل یا کسی دوسرے شخص کی معلومات فراہم نہیں کریں گے، اور نہ ہی کسی کی اجازت کے بغیر اس کے نام پر آرڈر دیں گے؛",
        ],
        ["place fake, fraudulent or speculative orders, or misuse cash on delivery;", "جعلی، دھوکہ دہی پر مبنی یا غیر سنجیدہ آرڈر نہیں دیں گے، اور نہ ہی کیش آن ڈیلیوری کی سہولت کا غلط استعمال کریں گے؛"],
        [
          "interfere with the security or operation of the Website, or try to gain unauthorised access to it or to any account;",
          "ویب سائٹ کی سیکیورٹی یا کارکردگی میں مداخلت نہیں کریں گے، اور نہ ہی ویب سائٹ یا کسی اکاؤنٹ تک غیر مجاز رسائی کی کوشش کریں گے؛",
        ],
        [
          "copy, scrape or reuse the Website’s content for commercial purposes without our written permission;",
          "ہماری تحریری اجازت کے بغیر ویب سائٹ کا مواد تجارتی مقاصد کے لیے نقل، جمع یا دوبارہ استعمال نہیں کریں گے؛",
        ],
        [
          "buy or use any product to commit an offence, or to threaten, intimidate or harm any person or animal.",
          "کوئی بھی چیز کسی جرم کے ارتکاب، یا کسی انسان یا جانور کو دھمکانے، خوفزدہ کرنے یا نقصان پہنچانے کے لیے نہ خریدیں گے اور نہ استعمال کریں گے۔",
        ],
      ]),
    ]),
    sec("orders", ["Orders and our right to refuse or cancel", "آرڈر اور انہیں مسترد یا منسوخ کرنے کا حق"], [
      p(
        "Your order is an offer to buy. A contract is formed only when we confirm your order (by call, SMS, WhatsApp or email) or dispatch it, whichever happens first. An automatic order number or message does not by itself mean that we have accepted the order.",
        "آپ کا آرڈر خریداری کی پیشکش ہے۔ معاہدہ صرف اس وقت طے پاتا ہے جب ہم آپ کے آرڈر کی تصدیق (کال، ایس ایم ایس، واٹس ایپ یا ای میل کے ذریعے) کر دیں یا اسے روانہ کر دیں، جو بھی پہلے ہو۔ خودکار آرڈر نمبر یا پیغام بذاتِ خود اس بات کا ثبوت نہیں کہ آرڈر منظور ہو گیا ہے۔",
      ),
      p(
        "We may refuse or cancel any order, in whole or in part, at our discretion and without giving reasons, including where:",
        "ہم اپنی صوابدید پر، وجہ بتائے بغیر، کسی بھی آرڈر کو مکمل یا جزوی طور پر مسترد یا منسوخ کر سکتے ہیں، خاص طور پر جب:",
      ),
      ul([
        ["the product is out of stock, discontinued or cannot be made;", "چیز اسٹاک میں نہ ہو، بند کر دی گئی ہو یا تیار نہ کی جا سکے؛"],
        ["the price or description shown was wrong;", "دکھائی گئی قیمت یا تفصیل غلط ہو؛"],
        ["we cannot verify your identity, age, address, phone number or payment;", "ہم آپ کی شناخت، عمر، پتے، فون نمبر یا ادائیگی کی تصدیق نہ کر سکیں؛"],
        ["we suspect fraud, misuse, resale to minors or an unlawful purpose;", "ہمیں دھوکہ دہی، غلط استعمال، نابالغوں کو دوبارہ فروخت یا کسی غیر قانونی مقصد کا شبہ ہو؛"],
        ["our couriers do not deliver to your area;", "ہمارے کوریئر آپ کے علاقے میں ڈیلیوری نہ کرتے ہوں؛"],
        ["you have refused deliveries before or have breached these Terms.", "آپ ماضی میں ڈیلیوری لینے سے انکار کر چکے ہوں یا ان شرائط کی خلاف ورزی کر چکے ہوں۔"],
      ]),
      p(
        "If we cancel an order that you have already paid for, in full or in part, we will refund the amount paid for the cancelled items.",
        "اگر ہم کوئی ایسا آرڈر منسوخ کریں جس کی آپ مکمل یا جزوی ادائیگی کر چکے ہوں تو منسوخ شدہ اشیاء کے لیے ادا کی گئی رقم آپ کو واپس کر دی جائے گی۔",
      ),
    ]),
    sec("prices", ["Prices and errors", "قیمتیں اور غلطیاں"], [
      p(
        "All prices are in Pakistani Rupees (PKR) and are shown on the product page. Delivery charges and any advance payment due are shown at checkout before you place the order. We may change prices at any time, but the price confirmed for your order applies to that order.",
        "تمام قیمتیں پاکستانی روپے میں ہیں اور پروڈکٹ کے صفحے پر درج ہیں۔ ڈیلیوری چارجز اور قابلِ ادا پیشگی رقم (اگر ہو) آرڈر دینے سے پہلے چیک آؤٹ پر دکھائی جاتی ہے۔ ہم کسی بھی وقت قیمتیں تبدیل کر سکتے ہیں، لیکن آپ کے آرڈر کے لیے تصدیق شدہ قیمت ہی اس آرڈر پر لاگو ہوگی۔",
      ),
      p(
        "Despite our care, a product may occasionally be listed at a wrong price or with a wrong description because of a typing or technical error. We are not bound by an obviously wrong price. If we find such an error, we will contact you before dispatch: you may confirm the order at the correct price, or cancel it and receive a full refund of any amount you have paid.",
        "پوری احتیاط کے باوجود کبھی کبھار ٹائپنگ یا تکنیکی غلطی کی وجہ سے کوئی چیز غلط قیمت یا غلط تفصیل کے ساتھ درج ہو سکتی ہے۔ ہم واضح طور پر غلط قیمت کے پابند نہیں ہیں۔ ایسی غلطی سامنے آنے پر ہم ترسیل سے پہلے آپ سے رابطہ کریں گے: آپ درست قیمت پر آرڈر کی تصدیق کر سکتے ہیں، یا آرڈر منسوخ کر کے اپنی ادا کی ہوئی پوری رقم واپس لے سکتے ہیں۔",
      ),
    ]),
    sec("products", ["Product descriptions", "مصنوعات کی تفصیل"], [
      p(
        "We describe and photograph our products as accurately as we can. Hand-forged blades, Damascus steel patterns, wood, bone, horn and leather are handwork and natural materials: pattern, colour, finish, size and weight vary from piece to piece and may differ slightly from the photos. Such variations are part of the product’s character and are not defects.",
        "ہم اپنی مصنوعات کی تفصیل اور تصاویر حتی الامکان درست پیش کرتے ہیں۔ ہاتھ سے تیار کردہ بلیڈ، دمشقی (ڈمسکس) اسٹیل کے نقش، لکڑی، ہڈی، سینگ اور چمڑا دستکاری اور قدرتی مواد ہیں: ان کا نقش، رنگ، فنش، سائز اور وزن ہر نمونے میں کچھ مختلف ہوتا ہے اور تصاویر سے معمولی فرق ہو سکتا ہے۔ ایسے فرق اس چیز کی پہچان ہیں، نقص نہیں۔",
        "blades",
      ),
      p(
        "Measurements and weights are approximate. Items described as decorative or display pieces are not designed for cutting, combat or impact and must not be used for them.",
        "پیمائش اور وزن تخمینی ہیں۔ جن اشیاء کو آرائشی یا نمائشی بتایا گیا ہو وہ کاٹنے، لڑائی یا ضرب لگانے کے لیے نہیں بنائی گئیں اور انہیں ان کاموں میں استعمال نہیں کرنا چاہیے۔",
        "blades",
      ),
      p(
        "We describe and photograph our products as accurately as we can. Colours may look different on different screens, and handmade or natural products may vary slightly from the photos. Such small variations are not defects. Measurements and weights are approximate.",
        "ہم اپنی مصنوعات کی تفصیل اور تصاویر حتی الامکان درست پیش کرتے ہیں۔ مختلف اسکرینوں پر رنگ مختلف دکھائی دے سکتے ہیں، اور ہاتھ سے بنی یا قدرتی اشیاء تصاویر سے معمولی مختلف ہو سکتی ہیں۔ ایسے معمولی فرق نقص شمار نہیں ہوتے۔ پیمائش اور وزن تخمینی ہیں۔",
        "general",
      ),
    ]),
    sec("made-to-order", ["Made-to-order products and advance payments", "آرڈر پر تیار ہونے والی مصنوعات اور پیشگی ادائیگی"], [
      p(
        "Some products are made, customised or engraved specially for you (“made-to-order products”). Their production lead time is shown on the product page or confirmed to you, and is an estimate.",
        "کچھ مصنوعات خاص طور پر آپ کے لیے تیار، آپ کی پسند کے مطابق تبدیل یا کندہ کی جاتی ہیں (آرڈر پر تیار ہونے والی مصنوعات)۔ ان کی تیاری کا دورانیہ پروڈکٹ کے صفحے پر درج ہوتا ہے یا آپ کو بتا دیا جاتا ہے، اور یہ ایک اندازہ ہے۔",
      ),
      ul([
        [
          "A made-to-order product needs an advance payment of part or all of its price, as shown at checkout. Production starts only after the advance has been received and verified and the specifications have been confirmed.",
          "آرڈر پر تیار ہونے والی چیز کے لیے اس کی قیمت کا کچھ حصہ یا پوری قیمت پیشگی ادا کرنا ضروری ہے، جیسا کہ چیک آؤٹ پر دکھایا گیا ہو۔ تیاری صرف اس وقت شروع ہوتی ہے جب پیشگی رقم موصول اور تصدیق ہو جائے اور تفصیلات طے ہو جائیں۔",
        ],
        [
          "**Once production has started, the advance is non-refundable** and the order cannot be cancelled or changed, because the product is made to your order and cannot be resold in the normal way.",
          "**تیاری شروع ہونے کے بعد پیشگی رقم ناقابلِ واپسی ہے** اور آرڈر منسوخ یا تبدیل نہیں کیا جا سکتا، کیونکہ چیز آپ کے آرڈر پر بنائی جاتی ہے اور اسے عام طریقے سے دوبارہ فروخت نہیں کیا جا سکتا۔",
        ],
        [
          "If we are unable to make or deliver the product, we will refund the advance in full.",
          "اگر ہم چیز تیار یا ڈیلیور کرنے سے قاصر ہوں تو پیشگی رقم پوری واپس کر دی جائے گی۔",
        ],
        [
          "Any balance is payable before dispatch or on delivery, as stated at checkout. If the balance is not paid within 30 days after we tell you that the product is ready, we may treat the order as cancelled by you, keep the advance and sell the product.",
          "باقی رقم، چیک آؤٹ پر بتائے گئے طریقے کے مطابق، ترسیل سے پہلے یا ڈیلیوری پر قابلِ ادا ہے۔ اگر چیز تیار ہونے کی اطلاع کے 30 دن کے اندر باقی رقم ادا نہ کی جائے تو ہم آرڈر کو آپ کی طرف سے منسوخ تصور کر کے پیشگی رقم رکھ سکتے ہیں اور چیز فروخت کر سکتے ہیں۔",
        ],
        [
          "Lead times may change because of material availability, workload or events beyond our control. We will tell you about any significant delay.",
          "مواد کی دستیابی، کام کے دباؤ یا ہمارے اختیار سے باہر حالات کی وجہ سے تیاری کا دورانیہ بدل سکتا ہے۔ کسی بڑی تاخیر کی صورت میں ہم آپ کو آگاہ کریں گے۔",
        ],
      ]),
    ]),
    sec("payment", ["Payment", "ادائیگی"], [
      p("We accept the payment methods shown at checkout for your order, which may include:", "ہم آپ کے آرڈر کے لیے چیک آؤٹ پر دکھائے گئے ادائیگی کے طریقے قبول کرتے ہیں، جن میں یہ شامل ہو سکتے ہیں:"),
      ul([
        [
          "**Cash on delivery (COD):** you pay the courier in cash when the parcel is handed over. COD may not be available for every product, order value or area, for example for made-to-order products.",
          "**کیش آن ڈیلیوری:** پارسل کی حوالگی کے وقت آپ کوریئر کو نقد ادائیگی کرتے ہیں۔ یہ سہولت ہر چیز، ہر مالیت کے آرڈر یا ہر علاقے کے لیے دستیاب نہیں، مثلاً آرڈر پر تیار ہونے والی مصنوعات کے لیے۔",
        ],
        [
          "**Bank transfer and mobile wallets** (such as JazzCash or Easypaisa): you send the amount to the account shown at checkout and share the transaction reference or receipt. The order is processed once we have verified the payment.",
          "**بینک ٹرانسفر اور موبائل والیٹ** (مثلاً جاز کیش یا ایزی پیسہ): آپ چیک آؤٹ پر دکھائے گئے اکاؤنٹ میں رقم بھیج کر ٹرانزیکشن ریفرنس یا رسید ہمیں فراہم کرتے ہیں۔ ادائیگی کی تصدیق کے بعد آرڈر پر کارروائی کی جاتی ہے۔",
        ],
        [
          "**Online payment** by card or wallet through a secure payment gateway. Card details are handled by the payment provider; we do not receive or store your full card number.",
          "**آن لائن ادائیگی** کارڈ یا والیٹ کے ذریعے، محفوظ پیمنٹ گیٹ وے سے۔ کارڈ کی تفصیلات پیمنٹ فراہم کنندہ کے پاس جاتی ہیں؛ ہم آپ کا مکمل کارڈ نمبر نہ وصول کرتے ہیں نہ محفوظ کرتے ہیں۔",
        ],
      ]),
      p(
        "Some orders require full or partial payment in advance (for example made-to-order products, high-value orders, or customers who have previously refused a cash-on-delivery parcel). You must only use a payment method that you are authorised to use. If a payment is reversed, charged back or found to be fraudulent, we may cancel the order and recover the amount and any related costs.",
        "کچھ آرڈرز کے لیے مکمل یا جزوی پیشگی ادائیگی ضروری ہوتی ہے (مثلاً آرڈر پر تیار ہونے والی مصنوعات، زیادہ مالیت کے آرڈر، یا ایسے گاہک جو پہلے کیش آن ڈیلیوری پارسل لینے سے انکار کر چکے ہوں)۔ آپ صرف وہی طریقۂ ادائیگی استعمال کریں جس کے استعمال کا آپ کو اختیار ہو۔ اگر کوئی ادائیگی واپس لے لی جائے، چارج بیک ہو جائے یا جعلی ثابت ہو تو ہم آرڈر منسوخ کر کے رقم اور متعلقہ اخراجات وصول کر سکتے ہیں۔",
      ),
    ]),
    sec("delivery", ["Delivery", "ڈیلیوری"], [
      p(
        "We deliver within Pakistan through courier partners, as described in our [Shipping Policy](/policies/shipping). Delivery times are estimates and are not guaranteed. You must give a complete, correct address and a phone number on which you can be reached. A person aged {minAge} or over must receive the parcel and may be asked to show identification.",
        "ہم کوریئر کمپنیوں کے ذریعے پاکستان کے اندر ڈیلیوری کرتے ہیں، جیسا کہ ہماری [شپنگ پالیسی](/policies/shipping) میں بیان کیا گیا ہے۔ ڈیلیوری کا وقت تخمینی ہے اور اس کی ضمانت نہیں دی جاتی۔ آپ پر لازم ہے کہ مکمل اور درست پتہ اور ایسا فون نمبر دیں جس پر آپ سے رابطہ ہو سکے۔ پارسل {minAge} سال یا اس سے زیادہ عمر کا فرد وصول کرے گا اور اس سے شناختی دستاویز طلب کی جا سکتی ہے۔",
      ),
    ]),
    sec("risk", ["Risk and ownership", "خطرہ اور ملکیت"], [
      p(
        "Risk of loss of, or damage to, the products passes to you when the parcel is handed over to you, or to any person who accepts it at your delivery address. Until then, we bear that risk. Ownership of the products passes to you when we have received payment in full.",
        "مصنوعات کے گم ہونے یا خراب ہونے کا خطرہ اس وقت آپ کو منتقل ہو جاتا ہے جب پارسل آپ کے، یا آپ کے ڈیلیوری پتے پر اسے وصول کرنے والے کسی بھی فرد کے، حوالے کر دیا جائے۔ اس وقت تک یہ خطرہ ہمارے ذمے ہے۔ مصنوعات کی ملکیت پوری ادائیگی موصول ہونے پر آپ کو منتقل ہوتی ہے۔",
      ),
    ]),
    sec("returns", ["Returns, refunds and cancellations", "واپسی، رقم کی واپسی اور منسوخی"], [
      p(
        "Returns, exchanges, refunds and cancellations are handled under our [Returns Policy](/policies/returns), which forms part of these Terms.",
        "واپسی، تبادلہ، رقم کی واپسی اور منسوخی ہماری [واپسی کی پالیسی](/policies/returns) کے مطابق ہوتی ہے، جو ان شرائط کا حصہ ہے۔",
      ),
    ]),
    sec("intellectual-property", ["Intellectual property", "دانشورانہ املاک"], [
      p(
        "All content on the Website, including the name and logo of {storeName}, product designs, photographs, videos, text and graphics, belongs to us or our licensors and is protected by the applicable intellectual-property laws. You may not copy, reproduce, publish, sell or otherwise use it for any commercial purpose without our prior written permission.",
        "ویب سائٹ کا تمام مواد، بشمول {storeName} کا نام اور لوگو، مصنوعات کے ڈیزائن، تصاویر، ویڈیوز، تحریریں اور گرافکس، ہماری یا ہمارے لائسنس دہندگان کی ملکیت ہے اور دانشورانہ املاک سے متعلق نافذ العمل قوانین کے تحت محفوظ ہے۔ ہماری پیشگی تحریری اجازت کے بغیر آپ اسے نقل، شائع، فروخت یا کسی بھی تجارتی مقصد کے لیے استعمال نہیں کر سکتے۔",
      ),
    ]),
    sec("liability", ["Limitation of liability", "ذمہ داری کی حد"], [
      p("To the fullest extent permitted by the laws of Pakistan:", "پاکستان کے قوانین کی دی ہوئی اجازت کی آخری حد تک:"),
      ul([
        [
          "We are not liable for any injury, death, loss or damage, or for any fine, penalty, prosecution or other legal consequence, arising from the misuse, mishandling, modification, unsafe storage or unlawful possession, carrying or use of any product, as set out in our [Product Use Disclaimer](/policies/disclaimer). You use our products at your own risk.",
          "ہم کسی بھی چیز کے غلط استعمال، لاپروائی سے برتنے، اس میں تبدیلی، غیر محفوظ طریقے سے رکھنے، یا غیر قانونی طور پر رکھنے، ساتھ لے جانے یا استعمال کرنے سے پیدا ہونے والی کسی چوٹ، موت، نقصان یا خسارے، یا کسی جرمانے، سزا، مقدمے یا دیگر قانونی نتیجے کے ذمہ دار نہیں ہیں، جیسا کہ ہمارے [مصنوعات کے استعمال کے اعلانِ دستبرداری](/policies/disclaimer) میں بیان کیا گیا ہے۔ آپ ہماری مصنوعات اپنی ذمہ داری پر استعمال کرتے ہیں۔",
        ],
        [
          "We are not liable for any indirect, incidental, special or consequential loss, or for loss of profit, business, income, data or opportunity.",
          "ہم کسی بالواسطہ، ضمنی، خصوصی یا نتیجتاً ہونے والے نقصان، یا منافع، کاروبار، آمدنی، ڈیٹا یا موقع کے نقصان کے ذمہ دار نہیں ہیں۔",
        ],
        [
          "We are not liable for delays or failures caused by events beyond our reasonable control, such as natural disasters, extreme weather, strikes, road closures, courier failures, power or internet outages, or government action.",
          "ہم اپنے معقول اختیار سے باہر واقعات، مثلاً قدرتی آفات، شدید موسم، ہڑتالوں، راستوں کی بندش، کوریئر کی ناکامی، بجلی یا انٹرنیٹ کی بندش، یا حکومتی اقدامات کی وجہ سے ہونے والی تاخیر یا ناکامی کے ذمہ دار نہیں ہیں۔",
        ],
        [
          "Our total liability arising out of or in connection with any order is limited to the amount you actually paid for that order.",
          "کسی بھی آرڈر سے پیدا ہونے والی یا اس سے متعلق ہماری مجموعی ذمہ داری اس رقم تک محدود ہے جو آپ نے اس آرڈر کے لیے حقیقتاً ادا کی ہو۔",
        ],
      ]),
      p(
        "Nothing in these Terms excludes or limits any liability, or any right you have as a consumer, that cannot be excluded or limited under the applicable laws of Pakistan.",
        "ان شرائط کی کوئی بات کسی ایسی ذمہ داری، یا صارف کی حیثیت سے آپ کے کسی ایسے حق، کو ختم یا محدود نہیں کرتی جسے پاکستان کے نافذ العمل قوانین کے تحت ختم یا محدود نہیں کیا جا سکتا۔",
      ),
    ]),
    sec("indemnity", ["Indemnity", "تلافی کی ذمہ داری"], [
      p(
        "You agree to indemnify and hold harmless {legalName}, its owners, partners, directors, employees, makers, agents and couriers from and against all claims, demands, losses, damages, liabilities, fines, penalties, costs and expenses (including reasonable legal fees) arising out of or in connection with: your breach of these Terms; your purchase, possession, carrying, transport, use or misuse of any product; or your violation of any law or of the rights of any other person.",
        "آپ اس بات پر متفق ہیں کہ {legalName}، اس کے مالکان، شراکت داروں، ڈائریکٹرز، ملازمین، کاریگروں، نمائندوں اور کوریئرز کو ہر اس دعوے، مطالبے، نقصان، خسارے، ذمہ داری، جرمانے، سزا، لاگت اور خرچ (بشمول مناسب قانونی فیس) سے محفوظ رکھیں گے اور اس کی تلافی کریں گے جو ان شرائط کی آپ کی خلاف ورزی؛ کسی بھی چیز کی آپ کی خریداری، ملکیت، ساتھ لے جانے، نقل و حمل، استعمال یا غلط استعمال؛ یا کسی قانون یا کسی دوسرے شخص کے حقوق کی آپ کی خلاف ورزی سے پیدا ہو یا اس سے متعلق ہو۔",
      ),
    ]),
    sec("governing-law", ["Governing law and jurisdiction", "نافذ العمل قانون اور دائرہ اختیار"], [
      p(
        "These Terms and every order are governed by the laws of the Islamic Republic of Pakistan. The competent courts[[ at {jurisdictionCity}]] shall have exclusive jurisdiction over any dispute arising out of or in connection with them.",
        "یہ شرائط اور ہر آرڈر اسلامی جمہوریہ پاکستان کے قوانین کے تابع ہیں۔ ان سے پیدا ہونے والے یا ان سے متعلق کسی بھی تنازع کی سماعت کا خصوصی اختیار [[{jurisdictionCity} کی ]]مجاز عدالتوں کو حاصل ہوگا۔",
      ),
      p(
        "Before starting any legal proceedings, please contact us so that we can try to resolve the matter amicably.",
        "کوئی قانونی کارروائی شروع کرنے سے پہلے براہِ کرم ہم سے رابطہ کریں تاکہ معاملہ خوش اسلوبی سے حل کرنے کی کوشش کی جا سکے۔",
      ),
    ]),
    sec("changes", ["Changes to these Terms", "ان شرائط میں تبدیلی"], [
      p(
        "We may update these Terms from time to time. The version published on this page applies to orders placed after its effective date; orders placed earlier remain under the version in force when they were placed. This version is effective from {effectiveDate}.",
        "ہم وقتاً فوقتاً ان شرائط میں ترمیم کر سکتے ہیں۔ اس صفحے پر شائع شدہ نسخہ اس کی مؤثر تاریخ کے بعد دیے گئے آرڈرز پر لاگو ہوگا؛ پہلے دیے گئے آرڈرز پر وہی نسخہ لاگو رہے گا جو آرڈر کے وقت نافذ تھا۔ یہ نسخہ {effectiveDate} سے مؤثر ہے۔",
      ),
    ]),
    sec("general", ["General", "عمومی"], [
      ul([
        [
          "If any provision of these Terms is found invalid or unenforceable, the remaining provisions stay in full force.",
          "اگر ان شرائط کی کوئی شق غیر مؤثر یا ناقابلِ نفاذ قرار پائے تو باقی شقیں پوری طرح نافذ رہیں گی۔",
        ],
        ["If we do not enforce a provision, we do not give up our right to enforce it later.", "کسی شق پر عمل درآمد نہ کرانے کا مطلب یہ نہیں کہ ہم بعد میں اس پر عمل کرانے کے حق سے دستبردار ہو گئے ہیں۔"],
        [
          "These Terms, together with the policies they refer to, are the entire agreement between you and us about your use of the Website and your orders.",
          "یہ شرائط، اور ان میں حوالہ دی گئی پالیسیاں، ویب سائٹ کے استعمال اور آپ کے آرڈرز کے بارے میں آپ اور ہمارے درمیان مکمل معاہدہ ہیں۔",
        ],
        [
          "These Terms are published in English and Urdu. If the two versions differ, the English version prevails.",
          "یہ شرائط انگریزی اور اردو میں شائع کی گئی ہیں۔ دونوں میں کسی فرق کی صورت میں انگریزی نسخہ معتبر ہوگا۔",
        ],
      ]),
    ]),
    contactSection(["If you have any questions about these Terms, please contact us:", "ان شرائط کے بارے میں کسی بھی سوال کے لیے ہم سے رابطہ کریں:"]),
  ],
};
