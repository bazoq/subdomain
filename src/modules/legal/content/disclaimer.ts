import { contactSection, p, sec, ul, type PolicyDef } from "./dsl";

export const disclaimer: PolicyDef = {
  slug: "disclaimer",
  summary: {
    en: "Product use, safety and liability disclaimer of {storeName}: {minAge}+ buyers only, lawful and safe use, care instructions, buyer responsibility and no liability for misuse.",
    ur: "{storeName} کا مصنوعات کے استعمال، حفاظت اور ذمہ داری سے متعلق اعلانِ دستبرداری: صرف {minAge} سال یا زائد عمر کے خریدار، قانونی اور محفوظ استعمال، دیکھ بھال، خریدار کی ذمہ داری۔",
  },
  intro: [
    p(
      "This Product Use, Safety & Liability Disclaimer (the “Disclaimer”) forms part of the [Terms & Conditions](/policies/terms) of {legalName}[[ (trading as {tradingName})]] (“we”, “us”, “our”) and applies to every product sold through {domain}.",
      "یہ مصنوعات کے استعمال، حفاظت اور ذمہ داری سے متعلق اعلانِ دستبرداری {legalName}[[ (تجارتی نام: {tradingName})]] (آگے ”ہم“) کی [شرائط و ضوابط](/policies/terms) کا حصہ ہے اور {domain} کے ذریعے فروخت ہونے والی ہر چیز پر لاگو ہوتا ہے۔",
    ),
    p(
      "**Please read it carefully before you order. It limits our liability and makes you responsible for how you handle, store, carry and use the products. By placing an order you confirm that you have read, understood and accepted it.**",
      "**براہِ کرم آرڈر دینے سے پہلے اسے غور سے پڑھیں۔ یہ ہماری ذمہ داری کو محدود کرتا ہے اور مصنوعات کو سنبھالنے، رکھنے، ساتھ لے جانے اور استعمال کرنے کی ذمہ داری آپ پر ڈالتا ہے۔ آرڈر دے کر آپ تصدیق کرتے ہیں کہ آپ نے اسے پڑھ اور سمجھ لیا ہے اور قبول کرتے ہیں۔**",
    ),
  ],
  sections: [
    sec("intended-use", ["Intended use of our products", "مصنوعات کا مقصدِ استعمال"], [
      p(
        "Our products include swords, knives, daggers, axes and other blades, together with sheaths, stands, sharpening tools and related accessories. They are sold only for lawful purposes such as:",
        "ہماری مصنوعات میں تلواریں، چاقو، خنجر، کلہاڑیاں اور دیگر بلیڈ، نیز نیام، اسٹینڈ، تیز کرنے کے اوزار اور متعلقہ لوازمات شامل ہیں۔ یہ صرف قانونی مقاصد کے لیے فروخت کی جاتی ہیں، جیسے:",
        "blades",
      ),
      ul(
        [
          ["collection, display and decoration;", "شوقیہ جمع کرنا، نمائش اور آرائش؛"],
          ["culinary and kitchen use;", "کھانا پکانے اور باورچی خانے میں استعمال؛"],
          ["outdoor, camping, hunting and survival use where lawful;", "جہاں قانوناً جائز ہو، بیرونی سرگرمیوں، کیمپنگ، شکار اور سروائیول کے لیے استعمال؛"],
          ["sporting, martial-arts and cultural practice where lawful;", "جہاں قانوناً جائز ہو، کھیل، مارشل آرٹس اور ثقافتی سرگرمیوں میں استعمال؛"],
          ["professional and trade use.", "پیشہ ورانہ اور کاروباری استعمال۔"],
        ],
        "blades",
      ),
      p(
        "They are not sold as weapons and must never be used to threaten, intimidate or harm any person or animal. Items described as decorative or display pieces are not designed for cutting, combat or impact.",
        "یہ اسلحے کے طور پر فروخت نہیں کی جاتیں اور انہیں کبھی بھی کسی انسان یا جانور کو دھمکانے، خوفزدہ کرنے یا نقصان پہنچانے کے لیے استعمال نہیں کیا جانا چاہیے۔ جن اشیاء کو آرائشی یا نمائشی بتایا گیا ہو وہ کاٹنے، لڑائی یا ضرب لگانے کے لیے نہیں بنائی گئیں۔",
        "blades",
      ),
      p(
        "Our products are sold for their ordinary, intended use as described on the product page and on any label or instructions supplied with them. Any other use is at your own risk.",
        "ہماری مصنوعات اسی عام اور مقررہ استعمال کے لیے فروخت کی جاتی ہیں جو پروڈکٹ کے صفحے، لیبل یا ساتھ دی گئی ہدایات میں بیان کیا گیا ہو۔ کوئی بھی دوسرا استعمال آپ کی اپنی ذمہ داری پر ہے۔",
        "general",
      ),
    ]),
    sec("age", ["Buyers must be {minAge} or older", "خریدار کی عمر {minAge} سال یا زائد ہونا لازم ہے"], [
      p(
        "You must be at least {minAge} years old to buy or receive our products. By ordering you confirm that you are. We may ask for proof of age, such as a CNIC, before dispatch or at delivery, and may cancel the order if it is not provided. You must not buy a product for, give it to, or leave it within reach of, anyone under {minAge}.",
        "ہماری مصنوعات خریدنے یا وصول کرنے کے لیے آپ کی عمر کم از کم {minAge} سال ہونا ضروری ہے۔ آرڈر دے کر آپ اس کی تصدیق کرتے ہیں۔ ہم ترسیل سے پہلے یا ڈیلیوری کے وقت عمر کا ثبوت، مثلاً شناختی کارڈ، طلب کر سکتے ہیں اور ثبوت نہ ملنے پر آرڈر منسوخ کر سکتے ہیں۔ آپ کوئی چیز {minAge} سال سے کم عمر کسی فرد کے لیے نہیں خریدیں گے، نہ اسے دیں گے اور نہ اس کی پہنچ میں چھوڑیں گے۔",
      ),
    ]),
    sec("your-responsibility", ["You are solely responsible", "مکمل ذمہ داری آپ کی ہے"], [
      p("From the moment the parcel is handed over, you alone are responsible for:", "پارسل کی حوالگی کے لمحے سے صرف اور صرف آپ ذمہ دار ہیں:"),
      ul([
        ["handling and using the product safely, carefully and only for its intended purpose;", "چیز کو محفوظ طریقے سے، احتیاط کے ساتھ اور صرف اس کے مقررہ مقصد کے لیے سنبھالنے اور استعمال کرنے کے؛"],
        [
          "storing it securely, sheathed and locked away where possible, out of the reach of children and of anyone who should not have access to it;",
          "اسے محفوظ طریقے سے، نیام میں اور جہاں ممکن ہو تالے میں، بچوں اور ہر اس فرد کی پہنچ سے دور رکھنے کے جسے اس تک رسائی نہیں ہونی چاہیے؛",
          "blades",
        ],
        ["storing it safely, out of the reach of children;", "اسے محفوظ جگہ پر، بچوں کی پہنچ سے دور رکھنے کے؛", "general"],
        [
          "transporting it lawfully and safely: sheathed, packed and out of sight, and never carrying it in a public place, vehicle, gathering or premises where that is prohibited;",
          "اسے قانونی اور محفوظ طریقے سے لے جانے کے: نیام میں، پیک شدہ اور نظروں سے اوجھل، اور کسی ایسی عوامی جگہ، گاڑی، اجتماع یا عمارت میں ہرگز ساتھ نہ لے جانے کے جہاں اس کی ممانعت ہو؛",
          "blades",
        ],
        [
          "knowing and complying with all federal, provincial and local laws that apply to you, including any licence, permit, age, carrying, transport, display, import or export rule for swords, knives and other edged articles;",
          "اپنے اوپر لاگو ہونے والے تمام وفاقی، صوبائی اور مقامی قوانین سے واقف ہونے اور ان کی پابندی کرنے کے، بشمول تلواروں، چاقوؤں اور دیگر دھار دار اشیاء سے متعلق لائسنس، اجازت نامے، عمر، ساتھ رکھنے، نقل و حمل، نمائش، درآمد یا برآمد کے ہر ضابطے کے؛",
          "blades",
        ],
        ["knowing and complying with all laws that apply to you and to your use of the product;", "اپنے اوپر اور چیز کے استعمال پر لاگو ہونے والے تمام قوانین سے واقف ہونے اور ان کی پابندی کرنے کے؛", "general"],
        ["supervising anyone you allow to handle or use the product;", "ہر اس فرد کی نگرانی کے جسے آپ چیز سنبھالنے یا استعمال کرنے کی اجازت دیں؛"],
        ["reading and following the care and safety instructions below and on the product page.", "نیچے اور پروڈکٹ کے صفحے پر دی گئی دیکھ بھال اور حفاظت کی ہدایات پڑھنے اور ان پر عمل کرنے کے۔"],
      ]),
    ]),
    sec("laws", ["Compliance with the law", "قانون کی پابندی"], [
      p(
        "Laws on owning, carrying, transporting, displaying, importing and exporting swords, knives and other edged articles differ between provinces, districts and countries, and can change. Selling you a product does not mean that it is lawful for you to own, carry or use it in any particular place or way. We do not give legal advice: if you are unsure, ask the relevant authority or a lawyer before you order.",
        "تلواروں، چاقوؤں اور دیگر دھار دار اشیاء کی ملکیت، انہیں ساتھ رکھنے، لے جانے، نمائش، درآمد اور برآمد سے متعلق قوانین صوبوں، اضلاع اور ممالک میں مختلف ہیں اور بدل سکتے ہیں۔ آپ کو کوئی چیز فروخت کرنے کا مطلب یہ نہیں کہ اسے کسی خاص جگہ یا طریقے سے رکھنا، ساتھ لے جانا یا استعمال کرنا آپ کے لیے قانوناً جائز ہے۔ ہم قانونی مشورہ نہیں دیتے: شک کی صورت میں آرڈر دینے سے پہلے متعلقہ ادارے یا کسی وکیل سے رجوع کریں۔",
        "blades",
      ),
      p(
        "It is your responsibility to make sure that buying, owning and using the product is lawful for you. We do not give legal advice.",
        "یہ یقینی بنانا آپ کی ذمہ داری ہے کہ چیز کی خریداری، ملکیت اور استعمال آپ کے لیے قانوناً جائز ہے۔ ہم قانونی مشورہ نہیں دیتے۔",
        "general",
      ),
    ]),
    sec("inherent-risks", ["Inherent risks of sharp products", "تیز دھار اشیاء کے فطری خطرات"], [
      p(
        "Blades are sharp, pointed and heavy, and can cause serious injury or death even when used with care. Accidents can happen during unpacking, handling, cutting, sharpening, cleaning, display and storage. You accept these risks when you buy and use the products.",
        "بلیڈ تیز، نوکیلے اور بھاری ہوتے ہیں اور احتیاط کے باوجود سنگین چوٹ یا موت کا سبب بن سکتے ہیں۔ پیکنگ کھولنے، سنبھالنے، کاٹنے، تیز کرنے، صفائی، نمائش اور رکھنے کے دوران حادثات ہو سکتے ہیں۔ مصنوعات خرید کر اور استعمال کر کے آپ یہ خطرات قبول کرتے ہیں۔",
      ),
    ], "blades"),
    sec("no-liability", ["No liability for misuse, injury or legal consequences", "غلط استعمال، چوٹ یا قانونی نتائج کی کوئی ذمہ داری نہیں"], [
      p(
        "To the fullest extent permitted by the laws of Pakistan, {legalName}, its owners, partners, directors, employees, makers, agents and couriers are **not liable** for any injury, death, illness, loss, or damage to property, or for any claim, fine, penalty, arrest, seizure, prosecution or other legal proceedings or consequences, arising out of or in connection with:",
        "پاکستان کے قوانین کی دی ہوئی اجازت کی آخری حد تک، {legalName}، اس کے مالکان، شراکت دار، ڈائریکٹرز، ملازمین، کاریگر، نمائندے اور کوریئرز کسی ایسی چوٹ، موت، بیماری، نقصان یا املاک کے نقصان، یا کسی دعوے، جرمانے، سزا، گرفتاری، ضبطی، مقدمے یا دیگر قانونی کارروائی یا نتیجے کے **ذمہ دار نہیں** ہیں جو ان سے پیدا ہو یا ان سے متعلق ہو:",
      ),
      ul([
        ["misuse, mishandling, careless or improper use of a product;", "کسی چیز کا غلط استعمال، لاپروائی سے برتنا، بے احتیاطی یا نامناسب استعمال؛"],
        ["use contrary to the product’s purpose, description or instructions;", "چیز کے مقصد، تفصیل یا ہدایات کے برخلاف استعمال؛"],
        ["modification, re-sharpening, alteration or repair by anyone other than us;", "ہمارے علاوہ کسی اور کی جانب سے تبدیلی، دوبارہ تیز کرنا، ترمیم یا مرمت؛"],
        ["unsafe storage, or access to a product by children or anyone under {minAge};", "غیر محفوظ طریقے سے رکھنا، یا بچوں یا {minAge} سال سے کم عمر کسی فرد کی چیز تک رسائی؛"],
        [
          "unlawful possession, carrying, transport, display or use of a product, or any breach of any law, licence or permit requirement;",
          "کسی چیز کو غیر قانونی طور پر رکھنا، ساتھ لے جانا، منتقل کرنا، نمائش یا استعمال، یا کسی قانون، لائسنس یا اجازت نامے کی شرط کی خلاف ورزی؛",
        ],
        ["use of a product as a weapon or to cause harm, fear or damage;", "کسی چیز کو اسلحے کے طور پر یا نقصان، خوف یا ضرر پہنچانے کے لیے استعمال کرنا؛"],
        ["the normal risks that come with sharp-edged products.", "تیز دھار مصنوعات سے وابستہ عام خطرات۔", "blades"],
      ]),
      p("**You buy, possess and use our products entirely at your own risk.**", "**آپ ہماری مصنوعات مکمل طور پر اپنی ذمہ داری پر خریدتے، رکھتے اور استعمال کرتے ہیں۔**"),
    ]),
    sec("refusal", ["Our right to refuse a sale", "فروخت سے انکار کا ہمارا حق"], [
      p(
        "We may refuse, cancel or limit any order at our sole discretion, including where we reasonably believe that the buyer or recipient is under {minAge}, that a product may be used unlawfully or to harm anyone, that the order details are false, or that the sale would break any law. If we cancel a paid order, we refund the amount paid for it.",
        "ہم اپنی مکمل صوابدید پر کسی بھی آرڈر کو مسترد، منسوخ یا محدود کر سکتے ہیں، خاص طور پر جب ہمیں معقول طور پر یقین ہو کہ خریدار یا وصول کنندہ کی عمر {minAge} سال سے کم ہے، کوئی چیز غیر قانونی طور پر یا کسی کو نقصان پہنچانے کے لیے استعمال ہو سکتی ہے، آرڈر کی تفصیلات غلط ہیں، یا فروخت کسی قانون کی خلاف ورزی ہوگی۔ ادا شدہ آرڈر منسوخ کرنے کی صورت میں ہم اس کی ادا شدہ رقم واپس کر دیتے ہیں۔",
      ),
    ]),
    sec("warranty", ["Warranty", "وارنٹی"], [
      p(
        "We promise that each product matches its description and is free from manufacturing defects when delivered; defects are handled under our [Returns Policy](/policies/returns). There is **no warranty** against damage caused by misuse, mishandling, accidents, dropping, prying or throwing (unless the product is designed for it), improper sharpening, modification, rust or stains from moisture or lack of care, or normal wear. Natural variations in hand-forged steel, Damascus patterns, wood, bone and horn are not defects.",
        "ہم وعدہ کرتے ہیں کہ ہر چیز اپنی تفصیل کے مطابق ہوگی اور ڈیلیوری کے وقت تیاری کے نقص سے پاک ہوگی؛ نقص کی صورت میں ہماری [واپسی کی پالیسی](/policies/returns) لاگو ہوگی۔ غلط استعمال، لاپروائی، حادثے، گرنے، اکھاڑنے یا پھینکنے (سوائے اس کے کہ چیز اسی کام کے لیے بنی ہو)، غلط طریقے سے تیز کرنے، تبدیلی، نمی یا دیکھ بھال نہ ہونے سے لگنے والے زنگ یا داغ، یا عام فرسودگی سے ہونے والے نقصان پر **کوئی وارنٹی نہیں**۔ ہاتھ سے بنے اسٹیل، دمشقی نقش، لکڑی، ہڈی اور سینگ میں قدرتی فرق نقص نہیں ہیں۔",
        "blades",
      ),
      p(
        "We promise that each product matches its description and is free from manufacturing defects when delivered; defects are handled under our [Returns Policy](/policies/returns). There is **no warranty** against damage caused by misuse, mishandling, accidents, modification, lack of care or normal wear and tear.",
        "ہم وعدہ کرتے ہیں کہ ہر چیز اپنی تفصیل کے مطابق ہوگی اور ڈیلیوری کے وقت تیاری کے نقص سے پاک ہوگی؛ نقص کی صورت میں ہماری [واپسی کی پالیسی](/policies/returns) لاگو ہوگی۔ غلط استعمال، لاپروائی، حادثے، تبدیلی، دیکھ بھال نہ ہونے یا عام فرسودگی سے ہونے والے نقصان پر **کوئی وارنٹی نہیں**۔",
        "general",
      ),
    ]),
    sec("care", ["Care and safety instructions", "دیکھ بھال اور حفاظت کی ہدایات"], [
      ul(
        [
          ["Keep every blade sheathed or covered when it is not in use.", "ہر بلیڈ کو استعمال نہ ہونے کی صورت میں نیام میں یا ڈھانپ کر رکھیں۔"],
          ["Never test sharpness with your fingers; always cut away from your body and keep your other hand clear of the edge.", "دھار کو کبھی انگلیوں سے نہ آزمائیں؛ ہمیشہ اپنے جسم سے مخالف سمت میں کاٹیں اور دوسرا ہاتھ دھار سے دور رکھیں۔"],
          ["Do not try to catch a falling blade; step back and let it fall.", "گرتے ہوئے بلیڈ کو پکڑنے کی کوشش نہ کریں؛ پیچھے ہٹ جائیں اور اسے گرنے دیں۔"],
          ["Store blades dry, in a locked place out of the reach of children.", "بلیڈ خشک حالت میں، کسی بند جگہ پر بچوں کی پہنچ سے دور رکھیں۔"],
          [
            "Wipe carbon and Damascus steel dry after use and apply a thin coat of oil to prevent rust; do not store a blade in a leather sheath for long periods, because leather holds moisture.",
            "کاربن اور دمشقی اسٹیل کو استعمال کے بعد خشک کر کے تیل کی ہلکی تہہ لگائیں تاکہ زنگ نہ لگے؛ بلیڈ کو طویل عرصے تک چمڑے کی نیام میں نہ رکھیں کیونکہ چمڑا نمی جذب کرتا ہے۔",
          ],
          ["Wash kitchen knives by hand and dry them at once; do not put them in a dishwasher.", "کچن کے چاقو ہاتھ سے دھو کر فوراً خشک کریں؛ انہیں ڈش واشر میں نہ ڈالیں۔"],
          ["Do not use a blade as a pry bar, screwdriver or hammer, or throw it unless it is designed for throwing.", "بلیڈ کو لیور، پیچ کس یا ہتھوڑے کے طور پر استعمال نہ کریں، اور جب تک وہ پھینکنے کے لیے نہ بنا ہو اسے نہ پھینکیں۔"],
          ["Check the handle, guard and fittings before each use, and stop using a product that is loose or damaged.", "ہر استعمال سے پہلے دستہ، گارڈ اور جوڑ چیک کریں، اور ڈھیلی یا خراب چیز کا استعمال بند کر دیں۔"],
          ["Carry and transport blades sheathed, packed and out of sight, and only where the law allows.", "بلیڈ کو نیام میں، پیک شدہ اور نظروں سے اوجھل حالت میں، اور صرف وہیں لے جائیں جہاں قانون اجازت دیتا ہو۔"],
        ],
        "blades",
      ),
      p(
        "Follow the instructions on the product page and any label or leaflet supplied with the product. Keep products out of the reach of children and stop using a product that is damaged.",
        "پروڈکٹ کے صفحے اور چیز کے ساتھ دیے گئے لیبل یا ہدایت نامے پر عمل کریں۔ مصنوعات بچوں کی پہنچ سے دور رکھیں اور خراب چیز کا استعمال بند کر دیں۔",
        "general",
      ),
    ]),
    sec("indemnity", ["Indemnity", "تلافی کی ذمہ داری"], [
      p(
        "You agree to indemnify and hold harmless {legalName}, its owners, partners, directors, employees, makers, agents and couriers from and against all claims, demands, losses, damages, liabilities, fines, penalties, costs and expenses (including reasonable legal fees) arising out of or in connection with your purchase, possession, storage, carrying, transport, use or misuse of any product, your breach of this Disclaimer or of our Terms & Conditions, or your violation of any law or of the rights of any other person.",
        "آپ اس بات پر متفق ہیں کہ {legalName}، اس کے مالکان، شراکت داروں، ڈائریکٹرز، ملازمین، کاریگروں، نمائندوں اور کوریئرز کو ہر اس دعوے، مطالبے، نقصان، خسارے، ذمہ داری، جرمانے، سزا، لاگت اور خرچ (بشمول مناسب قانونی فیس) سے محفوظ رکھیں گے اور اس کی تلافی کریں گے جو کسی بھی چیز کی آپ کی خریداری، ملکیت، رکھنے، ساتھ لے جانے، نقل و حمل، استعمال یا غلط استعمال، اس اعلانِ دستبرداری یا ہماری شرائط و ضوابط کی آپ کی خلاف ورزی، یا کسی قانون یا کسی دوسرے شخص کے حقوق کی آپ کی خلاف ورزی سے پیدا ہو یا اس سے متعلق ہو۔",
      ),
    ]),
    sec("statutory-rights", ["Your statutory rights", "آپ کے قانونی حقوق"], [
      p(
        "Nothing in this Disclaimer excludes or limits any liability that cannot be excluded or limited under the applicable laws of Pakistan. If any part of it is found unenforceable, the rest remains in full force. This Disclaimer is effective from {effectiveDate}.",
        "اس اعلانِ دستبرداری کی کوئی بات کسی ایسی ذمہ داری کو ختم یا محدود نہیں کرتی جسے پاکستان کے نافذ العمل قوانین کے تحت ختم یا محدود نہیں کیا جا سکتا۔ اگر اس کا کوئی حصہ ناقابلِ نفاذ قرار پائے تو باقی حصہ پوری طرح نافذ رہے گا۔ یہ اعلانِ دستبرداری {effectiveDate} سے مؤثر ہے۔",
      ),
    ]),
    contactSection([
      "If you have any question about the safe use of a product, ask us before you order:",
      "کسی چیز کے محفوظ استعمال کے بارے میں کوئی سوال ہو تو آرڈر دینے سے پہلے ہم سے پوچھ لیں:",
    ]),
  ],
};
