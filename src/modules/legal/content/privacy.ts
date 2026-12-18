import { contactSection, h3, p, sec, ul, type PolicyDef } from "./dsl";

export const privacy: PolicyDef = {
  slug: "privacy",
  summary: {
    en: "How {storeName} collects, uses, shares and protects your personal information, how cookies and ad pixels are used, and your rights to access, correct or delete it.",
    ur: "{storeName} آپ کی ذاتی معلومات کیسے جمع، استعمال، شیئر اور محفوظ کرتا ہے، کوکیز اور اشتہاری پکسلز کا استعمال، اور معلومات دیکھنے، درست کرانے یا حذف کرانے کے آپ کے حقوق۔",
  },
  intro: [
    p(
      "{legalName}[[ (trading as {tradingName})]] (“we”, “us”, “our”) respects your privacy. This Privacy Policy explains what personal information we collect when you visit {domain} (the “Website”) or place an order with us, how we use and share it, how long we keep it, and the choices and rights you have.",
      "{legalName}[[ (تجارتی نام: {tradingName})]] (آگے ”ہم“) آپ کی رازداری کا احترام کرتا ہے۔ یہ پرائیویسی پالیسی بتاتی ہے کہ جب آپ {domain} (آگے ”ویب سائٹ“) پر آتے ہیں یا ہمیں آرڈر دیتے ہیں تو ہم کون سی ذاتی معلومات جمع کرتے ہیں، انہیں کیسے استعمال اور شیئر کرتے ہیں، کتنی مدت تک رکھتے ہیں، اور آپ کے پاس کیا اختیارات اور حقوق ہیں۔",
    ),
    p(
      "We handle personal information in line with the Prevention of Electronic Crimes Act, 2016 and the other applicable laws of Pakistan. By using the Website you agree to this policy.",
      "ہم ذاتی معلومات کو الیکٹرانک جرائم کی روک تھام کے ایکٹ 2016 (Prevention of Electronic Crimes Act, 2016) اور پاکستان کے دیگر نافذ العمل قوانین کے مطابق برتتے ہیں۔ ویب سائٹ استعمال کر کے آپ اس پالیسی سے اتفاق کرتے ہیں۔",
    ),
  ],
  sections: [
    sec("information-we-collect", ["Information we collect", "ہم کون سی معلومات جمع کرتے ہیں"], [
      h3("Information you give us", "وہ معلومات جو آپ خود دیتے ہیں"),
      ul([
        ["your name, phone number, WhatsApp number and email address;", "آپ کا نام، فون نمبر، واٹس ایپ نمبر اور ای میل ایڈریس؛"],
        ["your delivery address and city;", "آپ کا ڈیلیوری کا پتہ اور شہر؛"],
        ["order details: products, quantities, notes, gift messages and engraving or customisation text;", "آرڈر کی تفصیلات: مصنوعات، تعداد، نوٹس، تحفے کے پیغامات اور کندہ کاری یا تخصیص کا متن؛"],
        ["confirmation that you are {minAge} or older and, where we ask for it, proof of age or identity;", "اس بات کی تصدیق کہ آپ کی عمر {minAge} سال یا زیادہ ہے، اور جہاں ہم طلب کریں وہاں عمر یا شناخت کا ثبوت؛"],
        [
          "payment information such as the payment method, transaction reference and payment receipt or screenshot (we do not receive or store full card numbers);",
          "ادائیگی کی معلومات، مثلاً طریقۂ ادائیگی، ٹرانزیکشن ریفرنس اور رسید یا اسکرین شاٹ (ہم مکمل کارڈ نمبر نہ وصول کرتے ہیں نہ محفوظ کرتے ہیں)؛",
        ],
        ["messages you send us through contact forms, WhatsApp, email or phone;", "رابطہ فارم، واٹس ایپ، ای میل یا فون کے ذریعے بھیجے گئے آپ کے پیغامات؛"],
        [
          "account details if you create an account: your name, mobile number, optional email address, saved delivery address and city, and the orders linked to your account. Your password is stored only in hashed form (it cannot be read back), and each sign-in records the IP address and browser used, to keep your account secure.",
          "اکاؤنٹ بنانے کی صورت میں اکاؤنٹ کی تفصیلات: آپ کا نام، موبائل نمبر، اختیاری ای میل ایڈریس، محفوظ کردہ ڈیلیوری کا پتہ اور شہر، اور آپ کے اکاؤنٹ سے منسلک آرڈرز۔ آپ کا پاس ورڈ صرف ہیش شدہ صورت میں محفوظ کیا جاتا ہے (اسے دوبارہ پڑھا نہیں جا سکتا)، اور آپ کے اکاؤنٹ کی حفاظت کے لیے ہر سائن اِن پر استعمال ہونے والا آئی پی ایڈریس اور براؤزر ریکارڈ کیا جاتا ہے۔",
        ],
      ]),
      h3("Information collected automatically", "خودکار طور پر جمع ہونے والی معلومات"),
      ul([
        ["your IP address, device type, browser and operating system;", "آپ کا آئی پی ایڈریس، ڈیوائس کی قسم، براؤزر اور آپریٹنگ سسٹم؛"],
        ["pages you visit, products you view or add to your cart, and the website that referred you;", "آپ کے دیکھے گئے صفحات، دیکھی گئی یا کارٹ میں ڈالی گئی مصنوعات، اور وہ ویب سائٹ جہاں سے آپ آئے؛"],
        ["the date and time of your visit and your approximate location derived from your IP address;", "آپ کی آمد کی تاریخ اور وقت، اور آئی پی ایڈریس سے اخذ کردہ تقریبی مقام؛"],
        ["information from cookies and similar technologies, described below.", "کوکیز اور اسی طرح کی ٹیکنالوجیز سے حاصل ہونے والی معلومات، جن کی تفصیل نیچے دی گئی ہے۔"],
      ]),
    ]),
    sec("cookies", ["Cookies, analytics and advertising pixels", "کوکیز، اینالیٹکس اور اشتہاری پکسلز"], [
      p(
        "We use cookies that are necessary for the Website to work, for example to keep your cart, remember your language and protect the Website. Where they are enabled on this Website and, where required, with your consent, we also use these analytics and advertising tools:",
        "ہم ایسی کوکیز استعمال کرتے ہیں جو ویب سائٹ کے چلنے کے لیے ضروری ہیں، مثلاً آپ کا کارٹ برقرار رکھنے، زبان کا انتخاب یاد رکھنے اور ویب سائٹ کو محفوظ رکھنے کے لیے۔ جہاں یہ ٹولز اس ویب سائٹ پر فعال ہوں، اور جہاں ضروری ہو آپ کی رضامندی سے، ہم یہ اینالیٹکس اور اشتہاری ٹولز بھی استعمال کرتے ہیں:",
      ),
      ul([
        [
          "**Google** (Google Analytics 4, Google Ads and Google Tag Manager), to measure visits and the performance of our advertising;",
          "**گوگل** (گوگل اینالیٹکس 4، گوگل ایڈز اور گوگل ٹیگ مینیجر)، ویب سائٹ پر آمد اور ہمارے اشتہارات کی کارکردگی جانچنے کے لیے؛",
        ],
        ["**Meta** (Facebook and Instagram) Pixel and Conversions API;", "**میٹا** (فیس بک اور انسٹاگرام) پکسل اور کنورژنز اے پی آئی؛"],
        ["**TikTok** Pixel and Events API.", "**ٹک ٹاک** پکسل اور ایونٹس اے پی آئی۔"],
      ]),
      p(
        "These tools may collect information such as the pages you view, products you add to your cart, purchases and device identifiers, and the platforms may combine it with information they already hold about you under their own privacy policies. When we send order events to these platforms from our server, we share only what is needed to measure the purchase, and contact details are sent in hashed (encoded) form wherever the platform supports it.",
        "یہ ٹولز آپ کے دیکھے گئے صفحات، کارٹ میں ڈالی گئی مصنوعات، خریداری اور ڈیوائس شناخت جیسی معلومات جمع کر سکتے ہیں، اور یہ پلیٹ فارم اپنی پرائیویسی پالیسیوں کے تحت انہیں آپ کے بارے میں اپنے پاس موجود معلومات کے ساتھ ملا سکتے ہیں۔ جب ہم اپنے سرور سے آرڈر کی معلومات ان پلیٹ فارمز کو بھیجتے ہیں تو صرف خریداری کی پیمائش کے لیے ضروری معلومات شیئر کی جاتی ہیں، اور جہاں پلیٹ فارم سہولت دے وہاں رابطے کی تفصیلات ہیش شدہ (رمز شدہ) صورت میں بھیجی جاتی ہیں۔",
      ),
      p(
        "Where this Website asks for your consent, your choice is saved for 6 months in a cookie named sf_consent, so that you are not asked again on every visit; you can change it at any time under “Cookie settings”. If you sign in to a customer account, a session cookie keeps you signed in for up to 30 days and is deleted when you sign out.",
        "جہاں یہ ویب سائٹ آپ کی رضامندی طلب کرتی ہے، وہاں آپ کا انتخاب sf_consent نامی کوکی میں 6 ماہ کے لیے محفوظ کیا جاتا ہے تاکہ ہر بار آپ سے دوبارہ نہ پوچھا جائے؛ آپ اسے کسی بھی وقت ”کوکی سیٹنگز“ میں بدل سکتے ہیں۔ اگر آپ کسٹمر اکاؤنٹ میں سائن ان کرتے ہیں تو ایک سیشن کوکی آپ کو زیادہ سے زیادہ 30 دن تک سائن ان رکھتی ہے اور سائن آؤٹ کرنے پر حذف ہو جاتی ہے۔",
      ),
    ]),
    sec("how-we-use", ["How we use your information", "ہم آپ کی معلومات کیسے استعمال کرتے ہیں"], [
      ul([
        ["to process, confirm, prepare and deliver your orders;", "آپ کے آرڈرز پر کارروائی، ان کی تصدیق، تیاری اور ڈیلیوری کے لیے؛"],
        ["to contact you about your order by call, SMS, WhatsApp or email;", "کال، ایس ایم ایس، واٹس ایپ یا ای میل کے ذریعے آپ کے آرڈر کے بارے میں رابطے کے لیے؛"],
        ["to verify payments, age and identity, and to prevent fraud, misuse and unlawful orders;", "ادائیگی، عمر اور شناخت کی تصدیق، اور دھوکہ دہی، غلط استعمال اور غیر قانونی آرڈرز کی روک تھام کے لیے؛"],
        ["to handle returns, refunds, complaints and customer service;", "واپسی، رقم کی واپسی، شکایات اور کسٹمر سروس کے لیے؛"],
        ["to run, secure and improve the Website, our products and our service;", "ویب سائٹ کو چلانے، محفوظ رکھنے اور اسے، ہماری مصنوعات اور سروس کو بہتر بنانے کے لیے؛"],
        [
          "to send you offers and news, where you have agreed to receive them (you can opt out at any time);",
          "پیشکشیں اور خبریں بھیجنے کے لیے، جہاں آپ نے انہیں وصول کرنے پر رضامندی دی ہو (آپ کسی بھی وقت انکار کر سکتے ہیں)؛",
        ],
        ["to comply with our legal obligations and to enforce our Terms & Conditions.", "اپنی قانونی ذمہ داریاں پوری کرنے اور اپنی شرائط و ضوابط نافذ کرنے کے لیے۔"],
      ]),
    ]),
    sec("sharing", ["Who we share it with", "ہم معلومات کس کے ساتھ شیئر کرتے ہیں"], [
      p("We do not sell your personal information. We share it only as needed with:", "ہم آپ کی ذاتی معلومات فروخت نہیں کرتے۔ ہم انہیں صرف ضرورت کے مطابق ان کے ساتھ شیئر کرتے ہیں:"),
      ul([
        [
          "courier and logistics companies, which receive your name, phone number, delivery address and any amount to collect on delivery;",
          "کوریئر اور لاجسٹکس کمپنیاں، جنہیں آپ کا نام، فون نمبر، ڈیلیوری کا پتہ اور ڈیلیوری پر وصول کی جانے والی رقم دی جاتی ہے؛",
        ],
        ["banks, mobile wallets and payment gateways, to process and verify payments and refunds;", "بینک، موبائل والیٹ اور پیمنٹ گیٹ وے، ادائیگی اور رقم کی واپسی پر کارروائی اور تصدیق کے لیے؛"],
        ["Google, Meta and TikTok, as described above, where those tools are enabled;", "گوگل، میٹا اور ٹک ٹاک، جیسا کہ اوپر بیان کیا گیا، جہاں یہ ٹولز فعال ہوں؛"],
        [
          "service providers who host the Website, store data or send messages and emails for us, under a duty of confidentiality;",
          "وہ سروس فراہم کنندگان جو ہمارے لیے ویب سائٹ کی ہوسٹنگ، ڈیٹا کی اسٹوریج یا پیغامات اور ای میلز بھیجنے کا کام رازداری کی پابندی کے ساتھ کرتے ہیں؛",
        ],
        [
          "courts, law-enforcement, regulatory or other government authorities, when the law requires it or to protect the rights, property or safety of anyone;",
          "عدالتیں، قانون نافذ کرنے والے، ریگولیٹری یا دیگر سرکاری ادارے، جب قانون اس کا تقاضا کرے یا کسی کے حقوق، املاک یا حفاظت کے تحفظ کے لیے؛",
        ],
        ["a buyer or successor of our business, if the business is sold or reorganised.", "ہمارے کاروبار کا خریدار یا جانشین، اگر کاروبار فروخت یا از سرِ نو منظم کیا جائے۔"],
      ]),
    ]),
    sec("retention", ["How long we keep it", "ہم معلومات کتنی مدت تک رکھتے ہیں"], [
      p(
        "We keep order, payment and delivery records for as long as needed to fulfil the order, handle returns and disputes, and meet our legal, tax and accounting obligations. Messages and enquiries are kept for as long as needed to answer and follow them up. Analytics data is kept according to the settings of the analytics platform. If you have a customer account, its details are kept until you ask us to delete the account; sign-in records are deleted when you sign out, or once the session expires (at most 30 days after you last used your account). When information is no longer needed, we delete it or make it anonymous.",
        "ہم آرڈر، ادائیگی اور ڈیلیوری کا ریکارڈ اس وقت تک رکھتے ہیں جب تک آرڈر کی تکمیل، واپسی اور تنازعات کے حل، اور اپنی قانونی، ٹیکس اور حساب کتاب کی ذمہ داریوں کے لیے ضروری ہو۔ پیغامات اور استفسارات اس وقت تک رکھے جاتے ہیں جب تک ان کے جواب اور پیروی کے لیے ضروری ہوں۔ اینالیٹکس ڈیٹا متعلقہ پلیٹ فارم کی ترتیبات کے مطابق رکھا جاتا ہے۔ اگر آپ کا کسٹمر اکاؤنٹ ہے تو اس کی تفصیلات اس وقت تک رکھی جاتی ہیں جب تک آپ اکاؤنٹ حذف کرنے کی درخواست نہ کریں؛ سائن اِن کا ریکارڈ سائن آؤٹ کرنے پر، یا سیشن کی مدت ختم ہونے پر (اکاؤنٹ کے آخری استعمال کے زیادہ سے زیادہ 30 دن بعد) حذف کر دیا جاتا ہے۔ جب معلومات کی ضرورت نہ رہے تو ہم انہیں حذف یا گمنام کر دیتے ہیں۔",
      ),
    ]),
    sec("security", ["Security", "حفاظت"], [
      p(
        "We use reasonable technical and organisational measures to protect your information, including encrypted (HTTPS) connections, restricted staff access and hashed passwords. No method of transmission or storage over the internet is completely secure, so we cannot guarantee absolute security. Please keep your account password private and tell us at once if you think it has been misused.",
        "ہم آپ کی معلومات کی حفاظت کے لیے مناسب تکنیکی اور انتظامی اقدامات کرتے ہیں، جن میں خفیہ کردہ (HTTPS) کنکشن، عملے کی محدود رسائی اور ہیش شدہ پاس ورڈ شامل ہیں۔ انٹرنیٹ پر معلومات کی ترسیل یا اسٹوریج کا کوئی بھی طریقہ مکمل طور پر محفوظ نہیں، اس لیے ہم مکمل حفاظت کی ضمانت نہیں دے سکتے۔ براہِ کرم اپنے اکاؤنٹ کا پاس ورڈ خفیہ رکھیں اور اس کے غلط استعمال کا شبہ ہو تو فوراً ہمیں بتائیں۔",
      ),
    ]),
    sec("your-rights", ["Your rights", "آپ کے حقوق"], [
      p("You may ask us to:", "آپ ہم سے درخواست کر سکتے ہیں کہ:"),
      ul([
        ["**access** the personal information we hold about you;", "آپ کے بارے میں ہمارے پاس موجود ذاتی معلومات تک آپ کو **رسائی** دی جائے؛"],
        ["**correct** information that is wrong or incomplete;", "غلط یا نامکمل معلومات کی **درستی** کی جائے؛"],
        [
          "**delete** your information, unless we must keep it for legal, tax, fraud-prevention or dispute purposes;",
          "آپ کی معلومات **حذف** کی جائیں، سوائے ان کے جنہیں قانونی، ٹیکس، دھوکہ دہی کی روک تھام یا تنازع کے مقاصد کے لیے رکھنا ضروری ہو؛",
        ],
        ["**stop** sending you marketing messages, at any time.", "آپ کو تشہیری پیغامات بھیجنا کسی بھی وقت **بند** کر دیا جائے۔"],
      ]),
      p(
        "To make a request, contact us using the details below. We may need to verify your identity before acting on it, and we will reply within a reasonable time, normally within 30 days.",
        "درخواست کے لیے نیچے دی گئی تفصیلات پر ہم سے رابطہ کریں۔ کارروائی سے پہلے ہمیں آپ کی شناخت کی تصدیق کرنا پڑ سکتی ہے، اور ہم مناسب مدت میں، عموماً 30 دن کے اندر، جواب دیں گے۔",
      ),
    ]),
    sec("consent", ["Consent and cookie choices", "رضامندی اور کوکیز کا انتخاب"], [
      p(
        "Where we ask for your consent, for example for analytics or advertising cookies, you can accept or decline them in the cookie banner. You can change your choice at any time through the cookie settings on this Website, where provided, or by deleting cookies in your browser. Blocking some cookies may affect how the Website works. You can also limit personalised ads in your Google, Meta and TikTok account settings.",
        "جہاں ہم آپ کی رضامندی طلب کرتے ہیں، مثلاً اینالیٹکس یا اشتہاری کوکیز کے لیے، وہاں آپ کوکیز بینر میں انہیں قبول یا مسترد کر سکتے ہیں۔ آپ کسی بھی وقت اس ویب سائٹ کی کوکیز سیٹنگز (جہاں دستیاب ہوں) کے ذریعے یا اپنے براؤزر سے کوکیز حذف کر کے اپنا انتخاب بدل سکتے ہیں۔ کچھ کوکیز بند کرنے سے ویب سائٹ کی کارکردگی متاثر ہو سکتی ہے۔ آپ اپنے گوگل، میٹا اور ٹک ٹاک اکاؤنٹ کی سیٹنگز میں ذاتی نوعیت کے اشتہارات بھی محدود کر سکتے ہیں۔",
      ),
    ]),
    sec("children", ["Children", "بچے"], [
      p(
        "The Website and our products are not intended for anyone under {minAge}. We do not knowingly collect personal information from children. If you believe that a child has given us personal information, please contact us and we will delete it.",
        "ویب سائٹ اور ہماری مصنوعات {minAge} سال سے کم عمر افراد کے لیے نہیں ہیں۔ ہم جان بوجھ کر بچوں سے ذاتی معلومات جمع نہیں کرتے۔ اگر آپ سمجھتے ہیں کہ کسی بچے نے ہمیں ذاتی معلومات دی ہیں تو براہِ کرم ہم سے رابطہ کریں، ہم انہیں حذف کر دیں گے۔",
      ),
    ]),
    sec("third-party-links", ["Other websites", "دیگر ویب سائٹس"], [
      p(
        "The Website may link to other websites and services, such as WhatsApp, social media and payment pages. Their privacy practices are their own responsibility; please read their policies.",
        "ویب سائٹ پر دیگر ویب سائٹس اور سروسز، مثلاً واٹس ایپ، سوشل میڈیا اور ادائیگی کے صفحات، کے لنکس ہو سکتے ہیں۔ ان کی رازداری کے طریقے ان کی اپنی ذمہ داری ہیں؛ براہِ کرم ان کی پالیسیاں پڑھیں۔",
      ),
    ]),
    sec("changes", ["Changes to this policy", "اس پالیسی میں تبدیلی"], [
      p(
        "We may update this Privacy Policy from time to time. The current version is always published on this page and is effective from {effectiveDate}.",
        "ہم وقتاً فوقتاً اس پرائیویسی پالیسی میں ترمیم کر سکتے ہیں۔ تازہ ترین نسخہ ہمیشہ اسی صفحے پر شائع ہوتا ہے اور یہ نسخہ {effectiveDate} سے مؤثر ہے۔",
      ),
    ]),
    contactSection([
      "For questions about your privacy or to make a request about your personal information, contact us:",
      "اپنی رازداری کے بارے میں سوالات یا اپنی ذاتی معلومات سے متعلق درخواست کے لیے ہم سے رابطہ کریں:",
    ]),
  ],
};
