import { theme, type Blueprint } from "@/templates/catalog/index";

/** 30 ecommerce templates: kitchen 4 · clothing 4 · shoes 4 · gifts 4 · blades 4 · sports 5 · electronics 3 · medical 3 */
export const ecommerceBlueprints: Blueprint[] = [
  /* ───────── KITCHEN (4) ───────── */
  {
    id: "kitchen-01",
    category: "kitchen",
    name: "Copper & Clay",
    tagline: "Warm, editorial kitchenware store",
    description: "A magazine-style store with terracotta accents, big product photography and an ingredient-fresh feel for cookware and crockery brands.",
    style: ["warm", "editorial", "minimal"],
    // primary and mutedFg are a shade deeper than the original #b45309 / #78716c: those failed WCAG AA for small
    // text on the cream `muted` bands (4.27 and 4.08); these give 4.77 and 5.01 there
    theme: theme({ primary: "#a64f0a", primaryFg: "#fff", secondary: "#292524", accent: "#e7c9a9", accentFg: "#292524", bg: "#fffaf5", fg: "#292524", muted: "#f5ebe0", mutedFg: "#6b635c", card: "#ffffff", border: "#eaddcf", heading: "Fraunces", body: "Inter", radius: "lg", dark: "#292524" }),
    brief: {
      header: "Centered logo, thin nav below on desktop, cart icon right; top announcement strip in terracotta.",
      hero: "Split hero: oversized serif headline left, tall product image with rounded corners right, small trust badges row.",
      signature: "Collections shown as 3 overlapping polaroid-style cards; featured products in a 4-column grid with soft cream cards.",
      layout: "Generous whitespace, serif headings, cream background, terracotta buttons, footer on dark brown.",
    },
    overrides: {
      hero: { eyebrow: { en: "Since 2012 · Lahore", ur: "2012 سے · لاہور" } },
      // The polaroids are New arrivals / Best sellers / Sale, not categories: the default "Shop by category" misled.
      // "Up to 40% off" promised more than the store's discounts (9–18 %). Empty images: the seed fills them.
      collections: {
        title: { en: "Shop our collections", ur: "ہمارے کلیکشنز دیکھیں" },
        items: [
          { title: { en: "New arrivals", ur: "نئی آمد" }, subtitle: { en: "Just landed", ur: "ابھی آئے" }, image: "", href: "/shop?sort=newest" },
          { title: { en: "Best sellers", ur: "بیسٹ سیلرز" }, subtitle: { en: "Customer favourites", ur: "گاہکوں کے پسندیدہ" }, image: "", href: "/shop?sort=featured" },
          { title: { en: "Sale", ur: "سیل" }, subtitle: { en: "Limited-time price drops", ur: "محدود وقت کے لیے کم قیمتیں" }, image: "", href: "/shop?tags=sale" },
        ],
      },
      // kitchen-store help instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Setting up a new kitchen?", ur: "نیا کچن سیٹ کر رہے ہیں؟" },
        text: {
          en: "Send us your budget and what you already have on WhatsApp, and we will suggest the right cookware and crockery.",
          ur: "اپنا بجٹ اور پہلے سے موجود سامان واٹس ایپ پر بتائیں، ہم آپ کو مناسب برتن اور کراکری تجویز کر دیں گے۔",
        },
        cta: { label: { en: "Ask on WhatsApp", ur: "واٹس ایپ پر پوچھیں" }, href: "whatsapp" },
      },
      // kitchen copy instead of the pack's clothing banner ("Eid collection is here… fresh styles")
      banner: {
        eyebrow: { en: "Wedding season", ur: "شادیوں کا موسم" },
        title: { en: "Complete jahez kitchen sets", ur: "مکمل جہیز کچن سیٹ" },
        text: {
          en: "Cookware, dinner sets and appliances bundled for the new home, with cash on delivery anywhere in Pakistan.",
          ur: "نئے گھر کے لیے برتن، ڈنر سیٹ اور اپلائنسز ایک ساتھ، پاکستان بھر میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        cta: { label: { en: "Shop the sets", ur: "سیٹ دیکھیں" }, href: "/shop" },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We started as a small crockery shop in Lahore and now bring trusted cookware, tableware and kitchen appliances to homes across Pakistan, each piece checked before it is packed.",
          ur: "ہم نے لاہور میں کراکری کی ایک چھوٹی سی دکان سے آغاز کیا، آج ہم پاکستان بھر کے گھروں تک قابلِ بھروسہ برتن، ٹیبل ویئر اور کچن اپلائنسز پہنچاتے ہیں، اور ہر چیز پیک کرنے سے پہلے جانچی جاتی ہے۔",
        },
        // the pack's third highlight, "Cash on delivery nationwide", repeated the hero badge and the Why-us card on
        // the same page; two highlights also fill one row instead of 2 + 1 next to the photo
        highlights: [
          { text: { en: "Genuine brands with warranty", ur: "وارنٹی کے ساتھ اصل برانڈز" }, icon: "ShieldCheck" },
          { text: { en: "Easy 7-day exchange", ur: "7 دن میں آسان تبدیلی" }, icon: "RefreshCw" },
        ],
      },
      // store footer: a Shop column, and "/#about" so the About link also works from inner pages
      footer: {
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New arrivals", ur: "نئی آمد" }, href: "/shop?sort=newest" },
              { label: { en: "Best sellers", ur: "سب سے زیادہ فروخت" }, href: "/shop?sort=featured" },
              { label: { en: "Sale", ur: "سیل" }, href: "/shop?tags=sale" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Editorial split hero with trust badges", "Overlapping polaroid-style collection cards", "Cream product cards in a 4-column grid"],
    demo: { name: "Copper & Clay Kitchen", city: "Lahore" },
  },
  {
    id: "kitchen-02",
    category: "kitchen",
    name: "ChefLine",
    tagline: "Bold, high-energy appliance store",
    description: "Punchy retail layout with red call-to-actions, a yellow coupon ribbon and a dense product grid built for appliances and gadgets.",
    style: ["bold", "retail", "dense"],
    // mutedFg #5f6673 (was #6b7280): grey text on the #f3f4f6 bands (category strip, breadcrumbs, FAQ answers,
    // PDP tag chips) was 4.39:1, now 5.25:1 (WCAG AA); 5.8:1 on white
    theme: theme({ primary: "#dc2626", primaryFg: "#fff", secondary: "#111827", accent: "#facc15", accentFg: "#111827", bg: "#ffffff", fg: "#111827", muted: "#f3f4f6", mutedFg: "#5f6673", heading: "Poppins", body: "Poppins", radius: "sm", dark: "#111827" }),
    brief: {
      header: "Two-tier header: top bar with phone/WhatsApp, main bar with logo, big search field, cart; category mega-strip below.",
      hero: "Full-width slider with 2 promo slides (uses hero.slides) and side deal tiles.",
      signature: "Yellow 'promo' ribbon with coupon code; product cards with red price tag and 'Add' button visible always.",
      layout: "Compact, retail energy, thick section dividers, dark footer with payment/COD badges.",
    },
    overrides: {
      // the items are New arrivals / Best sellers / Sale: the hero shows them (two deal tiles, extra slides) and the
      // home grid lists the store's departments under its own "Shop by category" heading; this heading only shows when
      // the store has no categories and no hero, where the items are listed instead
      collections: {
        eyebrow: { en: "Quick picks", ur: "فوری انتخاب" },
        title: { en: "New, popular and on sale", ur: "نئی، مقبول اور رعایتی اشیاء" },
      },
      // appliance-buying help instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Not sure which appliance to pick?", ur: "کون سا اپلائنس لیں، فیصلہ مشکل ہے؟" },
        text: {
          en: "Send us your budget and family size on WhatsApp and we will suggest the right kettle, blender or cooker, usually within minutes.",
          ur: "اپنا بجٹ اور گھر کے افراد کی تعداد واٹس ایپ پر بھیجیں، ہم عموماً چند منٹوں میں مناسب کیتلی، بلینڈر یا ککر تجویز کر دیں گے۔",
        },
        cta: { label: { en: "Ask on WhatsApp", ur: "واٹس ایپ پر پوچھیں" }, href: "whatsapp" },
      },
      // appliance copy instead of the pack's clothing banner ("Eid collection is here… fresh styles")
      banner: {
        eyebrow: { en: "Limited time", ur: "محدود وقت" },
        title: { en: "Appliance deals of the week", ur: "اس ہفتے اپلائنسز پر خاص رعایت" },
        text: {
          en: "Kettles, blenders and pressure cookers at special prices, delivered anywhere in Pakistan with cash on delivery.",
          ur: "کیتلی، بلینڈر اور پریشر ککر خاص قیمتوں پر، پاکستان بھر میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        cta: { label: { en: "Shop appliances", ur: "اپلائنسز دیکھیں" }, href: "/shop/c/appliances" },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "ChefLine started as an appliance counter in Karachi and now delivers cookware, kitchen tools and appliances from trusted brands across Pakistan, every order checked before dispatch.",
          ur: "شیف لائن نے کراچی میں اپلائنسز کے ایک کاؤنٹر سے آغاز کیا، آج ہم معتبر برانڈز کے برتن، کچن ٹولز اور اپلائنسز پاکستان بھر میں پہنچاتے ہیں، اور ہر آرڈر روانگی سے پہلے جانچا جاتا ہے۔",
        },
      },
      // store footer: a Shop column (the lone Quick links column left a wide gap) and "/#about" so the About
      // link also works from /shop and /contact
      footer: {
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New arrivals", ur: "نئی آمد" }, href: "/shop?sort=newest" },
              { label: { en: "Best sellers", ur: "سب سے زیادہ فروخت" }, href: "/shop?sort=featured" },
              { label: { en: "All products", ur: "تمام مصنوعات" }, href: "/shop" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Retail header with category bar and mobile drawer", "Yellow promo ribbon with coupon code", "Always-visible Add buttons with red price tags"],
    demo: { name: "ChefLine Appliances", city: "Karachi" },
  },
  {
    id: "kitchen-03",
    category: "kitchen",
    name: "Nordic Table",
    tagline: "Scandinavian minimal, airy",
    description: "Ultra-clean layout with sage green accents, thin lines and lots of white space for premium crockery and tableware.",
    style: ["minimal", "premium", "airy"],
    theme: {
      ...theme({ primary: "#3f6b4f", primaryFg: "#fff", secondary: "#1f2937", accent: "#d9e4dd", accentFg: "#1f2937", bg: "#ffffff", fg: "#1f2937", muted: "#f4f6f4", mutedFg: "#6b7280", border: "#e5e9e6", heading: "DM Sans", body: "DM Sans", radius: "none", dark: "#1f2937" }),
      // The light headlines (300, per the brief) and the 500 nav / button / product-name labels need their weights in
      // the font request: with the default 400;600;700;800 both rendered as 400. DM Sans is variable, so every
      // weight is the same font file (no extra download).
      fonts: { heading: "DM Sans", body: "DM Sans", headingWeights: [300, 400, 500, 600, 700, 800] },
    },
    brief: {
      header: "Sticky transparent header turning white on scroll; left logo, center nav, right icons.",
      hero: "Full-bleed image with a small left-aligned caption card; headline in light weight, one CTA.",
      signature: "Products in a 3-column masonry with hover image swap; collections as text-only list with arrows.",
      layout: "Square corners, hairline borders, sage buttons, lots of breathing room, monochrome footer.",
    },
    overrides: {
      // real kitchen categories instead of "Best sellers" (only a sort) and "Sale" (/shop?tags=sale shows everything)
      collections: {
        items: [
          { title: { en: "Cookware", ur: "برتن" }, subtitle: { en: "Pans, karahis & cookers", ur: "پین، کڑاہی اور ککر" }, image: "", href: "/shop/c/cookware" },
          { title: { en: "Kitchen tools", ur: "کچن ٹولز" }, subtitle: { en: "Knives, boards & utensils", ur: "چاقو، بورڈ اور اوزار" }, image: "", href: "/shop/c/tools" },
          { title: { en: "Appliances", ur: "آلات" }, subtitle: { en: "Kettles, blenders & fryers", ur: "کیتلی، بلینڈر اور فرائر" }, image: "", href: "/shop/c/appliances" },
          { title: { en: "New arrivals", ur: "نئی آمد" }, subtitle: { en: "Just landed", ur: "ابھی آئے" }, image: "", href: "/shop?sort=newest" },
        ],
      },
      // tableware copy instead of the pack's clothing banner ("Eid collection is here… fresh styles")
      banner: {
        eyebrow: { en: "New season", ur: "نیا سیزن" },
        title: { en: "Set a calmer table", ur: "پُرسکون دسترخوان سجائیں" },
        text: {
          en: "Simple cookware and serving pieces in quiet colours, delivered anywhere in Pakistan with cash on delivery.",
          ur: "سادہ رنگوں میں برتن اور سرونگ کا سامان، پاکستان بھر میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        cta: { label: { en: "Shop cookware", ur: "برتن دیکھیں" }, href: "/shop/c/cookware" },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "Nordic Table began in Islamabad with a small shelf of everyday pieces we loved using ourselves. We still choose every pan, knife and kettle for how it cooks and how long it lasts.",
          ur: "نورڈک ٹیبل کا آغاز اسلام آباد میں روزمرہ استعمال کی چند پسندیدہ چیزوں سے ہوا۔ آج بھی ہم ہر پین، چاقو اور کیتلی اس کی کارکردگی اور پائیداری دیکھ کر چنتے ہیں۔",
        },
      },
      // a small curated store: the pack's "500+ Products" contradicted a shop of about a dozen pieces
      stats: {
        items: [
          { value: "6,000+", label: { en: "Kitchens set up", ur: "کچن سجائے" } },
          { value: "15,000+", label: { en: "Orders delivered", ur: "آرڈرز پہنچائے" } },
          { value: "120+", label: { en: "Cities served", ur: "شہروں میں ڈیلیوری" } },
          { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } },
        ],
      },
      // a quiet, on-brand closing line instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Not sure which pan to start with?", ur: "کون سا پین لیں، فیصلہ نہیں ہو پا رہا؟" },
        text: {
          en: "Tell us what you cook most and for how many, and we will suggest a few pieces on WhatsApp.",
          ur: "ہمیں بتائیں آپ زیادہ تر کیا اور کتنے لوگوں کے لیے پکاتے ہیں، ہم واٹس ایپ پر چند مناسب چیزیں تجویز کر دیں گے۔",
        },
        cta: { label: { en: "Ask on WhatsApp", ur: "واٹس ایپ پر پوچھیں" }, href: "whatsapp" },
      },
      // a Shop column (the lone Quick links column left a wide gap) and "/#about" so About works from /shop too
      footer: {
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "Cookware", ur: "برتن" }, href: "/shop/c/cookware" },
              { label: { en: "Kitchen tools", ur: "کچن ٹولز" }, href: "/shop/c/tools" },
              { label: { en: "Appliances", ur: "آلات" }, href: "/shop/c/appliances" },
              { label: { en: "All products", ur: "تمام مصنوعات" }, href: "/shop" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Transparent-to-solid header on scroll", "3-column masonry with hover image swap", "Text-only collections list with arrows"],
    demo: { name: "Nordic Table", city: "Islamabad" },
  },
  {
    id: "kitchen-04",
    category: "kitchen",
    name: "Desi Rasoi",
    tagline: "Playful, colourful, family-friendly",
    description: "Bright teal and mango colours, rounded shapes and friendly copy for everyday kitchen items, tiffins and crockery sets.",
    style: ["playful", "colourful", "friendly"],
    // primary #0d8073 (was #0d9488): white text on the teal header, buttons and tiles was 3.7:1, now 4.8:1 (WCAG AA)
    theme: theme({ primary: "#0d8073", primaryFg: "#fff", secondary: "#134e4a", accent: "#fb923c", accentFg: "#1f2937", bg: "#fffdf7", fg: "#1f2937", muted: "#e6f7f5", mutedFg: "#5b6b6a", border: "#d7efeb", heading: "Baloo 2", body: "Nunito", radius: "xl", dark: "#134e4a" }),
    brief: {
      header: "Rounded pill nav, teal background, white logo, orange cart pill with count.",
      hero: "Illustrated-feel hero with big rounded image blob and floating badge chips; bouncy headline font.",
      signature: "Collections as colourful rounded tiles (teal/mango/cream); testimonials as speech bubbles.",
      layout: "Extra-rounded cards, pastel section backgrounds alternating, friendly footer with WhatsApp CTA.",
    },
    overrides: {
      // real kitchen categories (4 colourful tiles) instead of "Best sellers" (only a sort) and "Sale" (/shop?tags=sale shows everything).
      // "Kitchen tools" names its photo (a board and knife): the seed's topic pool gave it a cookware shot of pans.
      collections: {
        items: [
          { title: { en: "Cookware", ur: "برتن" }, subtitle: { en: "Pans, karahis & pressure cookers", ur: "پین، کڑاہی اور پریشر ککر" }, image: "", href: "/shop/c/cookware" },
          { title: { en: "Kitchen tools", ur: "کچن ٹولز" }, subtitle: { en: "Knives, boards & spoons", ur: "چھریاں، بورڈ اور چمچ" }, image: "https://images.unsplash.com/photo-1624811533744-f85d5325d49c?w=1200&q=80&auto=format&fit=crop", href: "/shop/c/tools" },
          { title: { en: "Appliances", ur: "آلات" }, subtitle: { en: "Kettles, blenders & more", ur: "کیتلی، بلینڈر اور بہت کچھ" }, image: "", href: "/shop/c/appliances" },
          { title: { en: "New arrivals", ur: "نئی آمد" }, subtitle: { en: "Just landed", ur: "ابھی آئے" }, image: "", href: "/shop?sort=newest" },
        ],
      },
      // kitchen copy instead of the pack's clothing banner ("Eid collection is here… fresh styles")
      banner: {
        eyebrow: { en: "Eid special", ur: "عید اسپیشل" },
        title: { en: "Get the kitchen ready for Eid", ur: "عید کے لیے کچن تیار کریں" },
        text: {
          en: "Karahis, pressure cookers and serving sets for the whole family, delivered anywhere in Pakistan with cash on delivery.",
          ur: "پورے گھرانے کے لیے کڑاہیاں، پریشر ککر اور سرونگ سیٹ، پاکستان بھر میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        cta: { label: { en: "Shop cookware", ur: "برتن دیکھیں" }, href: "/shop/c/cookware" },
      },
      // store-specific closing CTA instead of the generic "Ready to get started?"; it asks about whole sets (jahez / new
      // home), so it no longer repeats the size question of the WhatsApp strip right below it
      cta: {
        title: { en: "Setting up a jahez or new kitchen?", ur: "جہیز یا نئے گھر کا کچن سجانا ہے؟" },
        text: {
          en: "Send us your list on WhatsApp and we will put together a complete set within your budget, packed safely and paid on delivery.",
          ur: "واٹس ایپ پر اپنی فہرست بھیجیں، ہم آپ کے بجٹ میں پورا سیٹ تیار کریں گے، محفوظ پیکنگ اور ڈیلیوری پر ادائیگی کے ساتھ۔",
        },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "Desi Rasoi started in Faisalabad as a family shop for everyday kitchen things. We still pick every pot, tiffin and crockery set the way we would for our own home: sturdy, easy to clean and fairly priced.",
          ur: "دیسی رسوئی کا آغاز فیصل آباد میں روزمرہ کچن کے سامان کی ایک خاندانی دکان سے ہوا۔ آج بھی ہم ہر دیگچی، ٹفن اور کراکری سیٹ ویسے ہی چنتے ہیں جیسے اپنے گھر کے لیے: مضبوط، صاف کرنے میں آسان اور مناسب قیمت۔",
        },
      },
      // a Shop column (the lone Quick links column left a wide gap and had no Shop link) and "/#about" so About works from /shop too
      footer: {
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "Cookware", ur: "برتن" }, href: "/shop/c/cookware" },
              { label: { en: "Kitchen tools", ur: "کچن ٹولز" }, href: "/shop/c/tools" },
              { label: { en: "Appliances", ur: "آلات" }, href: "/shop/c/appliances" },
              { label: { en: "All products", ur: "تمام مصنوعات" }, href: "/shop" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Colourful rounded collection tiles", "Speech-bubble testimonials", "Playful stat cards on a dark band"],
    demo: { name: "Desi Rasoi Store", city: "Faisalabad" },
  },

  /* ───────── CLOTHING (4) ───────── */
  {
    id: "clothing-01",
    category: "clothing",
    name: "Zarnish",
    tagline: "Luxury lawn & pret, editorial fashion",
    description: "High-fashion layout with full-height imagery, serif type and a lookbook grid. Built for lawn, pret and bridal brands.",
    style: ["luxury", "editorial", "fashion"],
    theme: theme({ primary: "#1c1917", primaryFg: "#fff", secondary: "#7c2d12", accent: "#c8a97e", accentFg: "#1c1917", bg: "#ffffff", fg: "#1c1917", muted: "#f7f5f2", mutedFg: "#6b6560", border: "#e8e4df", heading: "Cormorant Garamond", body: "Inter", radius: "none", dark: "#1c1917" }),
    // SEO niche: "… — Lawn, Pret & Bridal Wear, Lahore" in the default home title instead of the category's "Clothing Brand"
    businessType: { en: "Lawn, Pret & Bridal Wear", ur: "لان، پریٹ اور برائیڈل ملبوسات" },
    brief: {
      header: "Minimal header: tiny uppercase nav, centered logotype in serif, icons right; hides on scroll down, shows on up.",
      hero: "Full-screen image slider with vertical text 'New Collection', headline bottom-left, thin outline CTA.",
      signature: "Lookbook masonry from gallery; collections as two tall side-by-side panels with hover zoom.",
      layout: "Black/white with gold accent, square corners, uppercase letter-spaced labels, editorial spacing.",
    },
    overrides: {
      hero: { eyebrow: { en: "Unstitched · Pret · Bridal", ur: "ان اسٹچڈ · پریٹ · برائیڈل" } },
      // two tall panels + a wide Sale banner. Formal & Bridal (the brand's core range) replaces "Best sellers", which only
      // re-sorted /shop and is still in the footer; Sale drops the pack's "Up to 40% off", which the store does not run
      // (its discounts are 12–15%). Images stay empty so the demo filler picks bridal/womenswear photos.
      collections: {
        items: [
          { title: { en: "New arrivals", ur: "نئی آمد" }, subtitle: { en: "Just landed", ur: "ابھی آئے" }, image: "", href: "/shop?sort=newest" },
          { title: { en: "Formal & Bridal", ur: "فارمل اور برائیڈل" }, subtitle: { en: "The wedding edit", ur: "شادیوں کی کلیکشن" }, image: "", href: "/shop/c/formal" },
          { title: { en: "Sale", ur: "سیل" }, subtitle: { en: "Selected styles", ur: "منتخب ڈیزائن" }, image: "", href: "/shop?tags=sale" },
        ],
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "Born in a small Lahore studio, we design lawn, pret and bridal wear in limited runs, with fabrics chosen by hand and finishing checked piece by piece.",
          ur: "لاہور کے ایک چھوٹے سے اسٹوڈیو میں شروع ہونے والا ہمارا برانڈ لان، پریٹ اور برائیڈل ملبوسات محدود تعداد میں ڈیزائن کرتا ہے، کپڑا ہاتھ سے چنا جاتا ہے اور ہر پیس کی فنشنگ الگ سے جانچی جاتی ہے۔",
        },
      },
      // bridal/formal styling closer instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Planning a bridal or formal look?", ur: "برائیڈل یا فارمل لباس کا سوچ رہی ہیں؟" },
        text: {
          en: "Share your event date, colours and measurements on WhatsApp and our stylist will suggest pieces and stitching options.",
          ur: "اپنی تقریب کی تاریخ، پسندیدہ رنگ اور ناپ واٹس ایپ پر بھیجیں، ہماری اسٹائلسٹ آپ کو موزوں ڈیزائن اور سلائی کے آپشن بتائیں گی۔",
        },
        cta: { label: { en: "Talk to a stylist", ur: "اسٹائلسٹ سے بات کریں" }, href: "whatsapp" },
      },
      // store footer: a Shop column, and "/#about" so the About link also works from inner pages
      footer: {
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New arrivals", ur: "نئی آمد" }, href: "/shop?sort=newest" },
              { label: { en: "Formal & Bridal", ur: "فارمل اور برائیڈل" }, href: "/shop/c/formal" },
              { label: { en: "Best sellers", ur: "سب سے زیادہ فروخت" }, href: "/shop?sort=featured" },
              { label: { en: "Sale", ur: "سیل" }, href: "/shop?tags=sale" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Full-screen scroll-snap hero slider", "Lookbook masonry from the gallery", "Tall side-by-side collection panels with hover zoom"],
    demo: { name: "Zarnish Couture", city: "Lahore" },
  },
  {
    id: "clothing-02",
    category: "clothing",
    name: "StreetForm",
    tagline: "Streetwear for the youth",
    description: "Dark, energetic streetwear store with neon lime accents, marquee text and bold uppercase type for menswear and casual brands.",
    style: ["dark", "streetwear", "bold"],
    // secondary is a deeper lime (was white): inner-page gradient heroes (contact, faq) faded from lime to white,
    // washing out the breadcrumb and title. accentFg is near-black (was white): white on the pink accent is only
    // 3.3:1, too low for the small bold labels it carries (CTA button, sale badges, cart count); black is 6.3:1.
    // radius "none": the brief asks for hard edges, and a theme radius kept shop/PDP/checkout cards, inputs, badges
    // and the hero/banner buttons slightly rounded next to the square home cards
    theme: theme({ primary: "#c6ff00", primaryFg: "#0a0a0a", secondary: "#8fbf00", secondaryFg: "#0a0a0a", accent: "#ff3d81", accentFg: "#0a0a0a", bg: "#0a0a0a", fg: "#f5f5f5", muted: "#171717", mutedFg: "#a3a3a3", card: "#141414", border: "#262626", heading: "Bebas Neue", body: "Space Grotesk", radius: "none", dark: "#000000" }),
    brief: {
      header: "Black sticky header, huge condensed logo, nav in lime on hover, cart count in pink.",
      hero: "Giant headline (Bebas) over a grainy photo, scrolling marquee strip 'FREE DELIVERY ABOVE RS 3000 —'.",
      signature: "Product cards with lime price tags and hover 'QUICK ADD'; promo strip as a diagonal ticker.",
      layout: "Dark mode throughout, hard edges, lime/pink accents, grid lines.",
      motion: "Marquee ticker (.t-marquee), hover scale on cards.",
    },
    overrides: {
      // streetwear copy instead of the pack's "Lawn, pret and unstitched" line; badges feed the hero marquee
      // (rendered with badgeLabel: tenant Urdu first, stock-phrase translation for legacy plain-string rows)
      hero: {
        subtitle: {
          en: "Oversized tees, hoodies and cargos cut for the street. Free exchanges and cash on delivery across Pakistan.",
          ur: "اسٹریٹ اسٹائل کے لیے اوور سائز ٹی شرٹس، ہوڈیز اور کارگوز۔ پورے پاکستان میں مفت تبدیلی اور کیش آن ڈیلیوری۔",
        },
        badges: [
          { text: { en: "Free delivery above Rs 3000", ur: "3000 روپے سے زائد پر مفت ڈیلیوری" }, icon: "Truck" },
          { text: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, icon: "Banknote" },
          { text: { en: "New drops every Friday", ur: "ہر جمعہ نئے ڈراپس" }, icon: "Sparkles" },
        ],
        // the generic "Learn more" said nothing about where it goes (the About section)
        secondaryCta: { label: { en: "Our story", ur: "ہماری کہانی" }, href: "/#about" },
      },
      // the drop / category tiles a streetwear shop leads with (instead of the pack's "Sale" tile; the sale filter
      // only lists the 2 discounted pieces). Streetwear subtitles: "Kurtas…" / "Lawn…" contradicted the hoodie and
      // cargo catalogue on the tiles.
      collections: {
        items: [
          { title: { en: "New drops", ur: "نئے ڈراپس" }, subtitle: { en: "Just landed", ur: "ابھی آئے" }, image: "", href: "/shop?sort=newest" },
          { title: { en: "Menswear", ur: "مردانہ" }, subtitle: { en: "Hoodies, tees & cargos", ur: "ہوڈیز، ٹی شرٹس اور کارگوز" }, image: "", href: "/shop/c/mens" },
          { title: { en: "Womenswear", ur: "خواتین" }, subtitle: { en: "Oversized fits & joggers", ur: "اوور سائز فٹس اور جوگرز" }, image: "", href: "/shop/c/womens-lawn" },
        ],
      },
      // drop-store numbers instead of the pack's "500+ Products" (the demo shop has about a dozen items)
      stats: {
        items: [
          { value: "10,000+", label: { en: "Fits shipped", ur: "آرڈرز بھیجے" } },
          { value: "52", label: { en: "Friday drops a year", ur: "سالانہ جمعہ ڈراپس" } },
          { value: "120+", label: { en: "Cities served", ur: "شہروں میں ڈیلیوری" } },
          { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } },
        ],
      },
      // on-brand closing banner instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Don't miss the next drop", ur: "اگلا ڈراپ مس نہ کریں" },
        text: {
          en: "New pieces land every Friday in small runs. Message us on WhatsApp to hear first.",
          ur: "ہر جمعہ نئے پیس محدود تعداد میں آتے ہیں۔ سب سے پہلے جاننے کے لیے واٹس ایپ پر پیغام بھیجیں۔",
        },
        cta: { label: { en: "WhatsApp us", ur: "واٹس ایپ کریں" }, href: "whatsapp" },
      },
      // streetwear drop instead of the section default "Eid collection is here… fresh styles" (lawn/pret copy)
      banner: {
        eyebrow: { en: "Friday drop", ur: "جمعہ کا ڈراپ" },
        title: { en: "Heavyweight hoodies just dropped", ur: "ہیوی ویٹ ہوڈیز آ گئیں" },
        text: {
          en: "Heavyweight hoodies, oversized tees and cargos in small runs. When a drop sells out, it is gone.",
          ur: "ہیوی ویٹ ہوڈیز، اوور سائز ٹی شرٹس اور کارگوز کے محدود ڈراپس۔ ایک بار ختم ہو جائیں تو دوبارہ نہیں آتے۔",
        },
        cta: { label: { en: "Shop the drop", ur: "ڈراپ دیکھیں" }, href: "/shop?sort=newest" },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "Started by two friends in a Karachi garage, we drop small runs of streetwear every Friday: heavy cotton, clean prints and fits made for Pakistani summers.",
          ur: "کراچی کے ایک گیراج میں دو دوستوں نے شروع کیا، ہم ہر جمعہ اسٹریٹ ویئر کے محدود ڈراپس لاتے ہیں: موٹا کاٹن، صاف پرنٹس اور پاکستانی گرمیوں کے لیے بنائی گئی فٹنگ۔",
        },
      },
      // store footer: a Shop column, and "/#about" so the About link also works from inner pages
      footer: {
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New drops", ur: "نئے ڈراپس" }, href: "/shop?sort=newest" },
              { label: { en: "Menswear", ur: "مردانہ" }, href: "/shop/c/mens" },
              { label: { en: "Womenswear", ur: "خواتین" }, href: "/shop/c/womens-lawn" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Diagonal promo ticker", "Lime price tags with keyboard-accessible QUICK ADD", "Grid-paper collection cards"],
    demo: { name: "StreetForm", city: "Karachi" },
  },
  {
    id: "clothing-03",
    category: "clothing",
    name: "Gulaab",
    tagline: "Soft, feminine, boutique",
    description: "Blush pinks, rounded cards and script accents for women's boutiques, kurtis and modest fashion.",
    style: ["feminine", "soft", "boutique"],
    // mutedFg is the AA shade theme.ts renders (mutedInk() turned #8a6b78 into #836672: 4.2 → 4.55:1 on the muted band)
    theme: theme({ primary: "#be185d", primaryFg: "#fff", secondary: "#4a044e", accent: "#fbcfe8", accentFg: "#4a044e", bg: "#fff8fa", fg: "#3b1f2b", muted: "#fdeef4", mutedFg: "#836672", border: "#f7d6e3", heading: "Playfair Display", body: "Lato", radius: "xl", dark: "#4a044e" }),
    brief: {
      header: "White header with blush border, script-style tagline under logo, pill nav.",
      hero: "Two-column: image collage (3 images with rotations) right, headline + script eyebrow left.",
      signature: "Collections as circular category bubbles; testimonial carousel with big quotation marks.",
      layout: "Rounded-xl cards, soft shadows, pastel section bands, floral divider line.",
    },
    overrides: {
      // real category links: /shop ignores ?tags=, so the pack's "Sale / Up to 40% off" bubble showed the whole
      // catalogue, and "Best sellers" was just the featured sort
      collections: {
        items: [
          { title: { en: "New arrivals", ur: "نئی آمد" }, subtitle: { en: "Just landed", ur: "ابھی آئے" }, image: "", href: "/shop?sort=newest" },
          { title: { en: "Lawn & kurtis", ur: "لان اور کرتیاں" }, subtitle: { en: "Everyday & festive", ur: "روزمرہ اور تہوار" }, image: "", href: "/shop/c/womens-lawn" },
          // the women's demo catalogue has a "Formal & Bridal" category (/shop/c/formal) that no bubble reached;
          // 4 bubbles sit 2 × 2 on phones (the template sizes them for pairs) and in one row from sm
          { title: { en: "Formal & bridal", ur: "فارمل اور برائیڈل" }, subtitle: { en: "Weddings & events", ur: "شادی اور تقریبات" }, image: "", href: "/shop/c/formal" },
          // short subtitle: "Little ones' wardrobe" wrapped to two lines under the 7rem phone bubble
          { title: { en: "Kids", ur: "بچے" }, subtitle: { en: "For little ones", ur: "ننھے منوں کے کپڑے" }, image: "", href: "/shop/c/kids" },
        ],
      },
      // the Eid banner leads to the women's range instead of the whole (mixed men's/kids) catalogue
      banner: { cta: { label: { en: "Shop the collection", ur: "کلیکشن خریدیں" }, href: "/shop/c/womens-lawn" } },
      // boutique closing banner instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Not sure about your size?", ur: "سائز کے بارے میں یقین نہیں؟" },
        text: {
          en: "Send us a WhatsApp with your measurements and we'll help you pick the right fit, before you order.",
          ur: "اپنا ناپ واٹس ایپ پر بھیجیں، آرڈر سے پہلے ہم صحیح سائز چننے میں آپ کی مدد کریں گے۔",
        },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "Gulaab began as a small boutique in Multan, sewing kurtis for friends and family. Today we design soft lawn, chiffon and modest wear in small batches, every piece checked by hand before it leaves our studio.",
          ur: "گلاب نے ملتان میں ایک چھوٹے سے بوتیک کے طور پر آغاز کیا، جہاں دوستوں اور گھر والوں کے لیے کرتیاں سی جاتی تھیں۔ آج ہم نرم لان، شیفون اور باوقار ملبوسات کم تعداد میں ڈیزائن کرتے ہیں، اور ہر پیس اسٹوڈیو سے نکلنے سے پہلے ہاتھ سے جانچا جاتا ہے۔",
        },
      },
      // the short description also feeds the script tagline strip under the logo; store footer gets a Shop
      // column (the lone Quick links column left a wide gap) and "/#about" so About works from inner pages
      footer: {
        about: { en: "Soft lawn, kurtis and modest wear, stitched with love in Multan.", ur: "نرم لان، کرتیاں اور باوقار ملبوسات، ملتان میں محبت سے تیار۔" },
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New arrivals", ur: "نئی آمد" }, href: "/shop?sort=newest" },
              { label: { en: "Lawn & kurtis", ur: "لان اور کرتیاں" }, href: "/shop/c/womens-lawn" },
              { label: { en: "Formal & bridal", ur: "فارمل اور برائیڈل" }, href: "/shop/c/formal" },
              { label: { en: "Kids", ur: "بچے" }, href: "/shop/c/kids" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Circular category bubbles", "Testimonial carousel with big quotation marks", "Soft rounded product cards"],
    demo: { name: "Gulaab Boutique", city: "Multan" },
  },
  {
    id: "clothing-04",
    category: "clothing",
    name: "Khaadi Lane",
    tagline: "Modern heritage, block-print inspired",
    description: "Indigo and mustard palette with pattern accents, grid-based layout that suits unstitched fabric, kurtas and heritage brands.",
    style: ["heritage", "modern", "pattern"],
    // accentFg is ink, not white: white 11px chip text on mustard was only 3.2:1 (ink is 5.6:1)
    // mutedFg #666c7a (was #6b7280): the value theme.ts's mutedInk() already renders for AA on the cream muted band
    theme: theme({ primary: "#1e3a8a", primaryFg: "#fff", secondary: "#0f172a", accent: "#d97706", accentFg: "#0f172a", bg: "#fbfaf7", fg: "#1f2937", muted: "#f1efe9", mutedFg: "#666c7a", border: "#e5e1d8", heading: "Marcellus", body: "Work Sans", radius: "sm", dark: "#0f172a" }),
    brief: {
      header: "Indigo header band with mustard underline on active nav; logo left, search center.",
      hero: "Asymmetric grid hero: headline card on cream, two stacked product images, a small pattern block.",
      signature: "Section eyebrows sit inside small mustard chips; collections as a 4-tile bento grid.",
      layout: "Bento grids, subtle geometric pattern backgrounds (CSS), indigo footer.",
    },
    overrides: {
      hero: {
        // the generic "Learn more" said nothing about where it goes (the About section)
        secondaryCta: { label: { en: "Our story", ur: "ہماری کہانی" }, href: "/#about" },
        // sentence case like every other label on the page (the defaults read "Cash on Delivery")
        badges: [
          { text: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, icon: "BadgeCheck" },
          { text: { en: "Delivery across Pakistan", ur: "پورے پاکستان میں ڈیلیوری" }, icon: "Truck" },
        ],
      },
      // four real tiles for the 4-tile bento: /shop ignores ?tags=, so the pack's "Sale / Up to 40% off" tile
      // showed the whole catalogue, and "Best sellers" was just the featured sort
      collections: {
        items: [
          { title: { en: "New arrivals", ur: "نئی آمد" }, subtitle: { en: "Fresh block prints", ur: "تازہ بلاک پرنٹس" }, image: "", href: "/shop?sort=newest" },
          { title: { en: "Women's lawn", ur: "خواتین کی لان" }, subtitle: { en: "Unstitched & pret", ur: "ان سلا اور ریڈی ٹو ویئر" }, image: "", href: "/shop/c/womens-lawn" },
          { title: { en: "Men's kurta", ur: "مردانہ کرتا" }, subtitle: { en: "Kurta & shalwar", ur: "کرتا اور شلوار" }, image: "", href: "/shop/c/mens" },
          { title: { en: "Kids", ur: "بچے" }, subtitle: { en: "Festive & everyday", ur: "تہوار اور روزمرہ" }, image: "", href: "/shop/c/kids" },
        ],
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "Khaadi Lane started in a Lahore workshop where block printers still carve every stamp by hand. We turn those prints into lawn, kurtas and unstitched suits in small runs, and check every piece before it is packed.",
          ur: "کھادی لین کا آغاز لاہور کی ایک ورکشاپ سے ہوا جہاں بلاک پرنٹر آج بھی ہر ٹھپہ ہاتھ سے تراشتے ہیں۔ ہم انہی پرنٹس سے لان، کرتے اور ان سلے سوٹ کم تعداد میں تیار کرتے ہیں، اور ہر پیس پیک کرنے سے پہلے جانچتے ہیں۔",
        },
        // the workshop story instead of the pack's "Premium fabrics / Cash on delivery nationwide", which repeated the
        // Why-us cards on the same page; four items fill the 2-column list evenly (3 left a lone item)
        highlights: [
          { icon: "Stamp", text: { en: "Stamps carved by hand", ur: "ہاتھ سے تراشے گئے ٹھپے" } },
          { icon: "Layers", text: { en: "Printed in small runs", ur: "کم تعداد میں چھپائی" } },
          { icon: "MapPin", text: { en: "Made in Lahore", ur: "لاہور میں تیار" } },
          { icon: "RefreshCw", text: { en: "7-day size exchange", ur: "7 دن میں سائز کی تبدیلی" } },
        ],
      },
      // the lookbook shows styled model shots, not customer photos ("As seen on our customers")
      gallery: { title: { en: "Styled for Eid, weddings and every day", ur: "عید، شادی اور روزمرہ کے لیے انداز" } },
      // unstitched/stitched help instead of the generic "Ready to get started?" closing banner
      cta: {
        title: { en: "Unstitched or ready to wear?", ur: "ان سلا یا سلا ہوا؟" },
        text: {
          en: "Send us the print you like and your size on WhatsApp. We will confirm stitching, fit and delivery to your city.",
          ur: "پسندیدہ پرنٹ اور اپنا سائز واٹس ایپ پر بھیجیں۔ ہم سلائی، فٹنگ اور آپ کے شہر تک ڈیلیوری کی تصدیق کر دیں گے۔",
        },
        cta: { label: { en: "Ask on WhatsApp", ur: "واٹس ایپ پر پوچھیں" }, href: "whatsapp" },
      },
      // store footer: a Shop column (the lone Quick links column left a wide gap) and "/#about" so About works
      // from inner pages
      footer: {
        about: { en: "Hand block-printed lawn, kurtas and unstitched suits from Lahore.", ur: "لاہور سے ہاتھ کے بلاک پرنٹ والی لان، کرتے اور ان سلے سوٹ۔" },
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New arrivals", ur: "نئی آمد" }, href: "/shop?sort=newest" },
              { label: { en: "Women's lawn", ur: "خواتین کی لان" }, href: "/shop/c/womens-lawn" },
              { label: { en: "Men's kurta", ur: "مردانہ کرتا" }, href: "/shop/c/mens" },
              { label: { en: "Kids", ur: "بچے" }, href: "/shop/c/kids" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Mustard eyebrow chips (block-print inspired)", "4-tile bento collections grid", "Indigo header with inline search"],
    demo: { name: "Khaadi Lane", city: "Lahore" },
  },

  /* ───────── SHOES (4) ───────── */
  {
    id: "shoes-01",
    category: "shoes",
    name: "Sole Studio",
    tagline: "Sneaker culture, bold and clean",
    description: "Sneaker-store energy: big product silhouettes, size chips, black-and-orange palette and a punchy layout.",
    style: ["bold", "sneaker", "modern"],
    // mutedFg #5f5f67 (was #71717a): grey text on the #f4f4f5 bands (hero subtitle and badges, About text, FAQ
    // answers, breadcrumbs, "Sale" tags) was 4.40:1; now 5.8:1 there and 6.3:1 on white
    theme: theme({ primary: "#f97316", primaryFg: "#0b0b0b", secondary: "#0b0b0b", accent: "#111827", accentFg: "#fff", bg: "#ffffff", fg: "#0b0b0b", muted: "#f4f4f5", mutedFg: "#5f5f67", heading: "Oswald", body: "Inter", radius: "md", dark: "#0b0b0b" }),
    brief: {
      header: "White header with thick black bottom border, condensed uppercase nav, orange cart button.",
      hero: "Product-centric hero: huge shoe image floating over an orange circle, headline stacked left.",
      signature: "Size chips shown on product cards on hover; 'New drops' horizontal scroll row.",
      layout: "High contrast, black section headers, orange CTAs, sneaker grid.",
    },
    overrides: {
      // Section photos are pinned. The generic shoe pool is only 6 photos and the seed's gallery takes all 6, so the
      // filler repeated them: the hero sneaker was also the Men tile and a lookbook tile, and the red running shoe
      // (a product card) was the Sports tile, the banner and a lookbook tile. Pinned photos are never reused, so
      // the hero, tiles, banner, About and CTA are now 7 photos shown nowhere else on the home page.
      // hero: a sneaker pair on a plain grey backdrop, which sits cleanly inside the orange ring
      hero: { image: "https://images.unsplash.com/photo-1709258228137-19a8c193be39?w=1200&q=80&auto=format&fit=crop" },
      // real shoe categories instead of the pack's "Sale / up to 40% off" tile (/shop ignores ?tags=, and no demo
      // product is tagged sale) and "Best sellers" (just the featured sort); each tile shows what its subtitle names
      collections: {
        items: [
          { title: { en: "Men", ur: "مرد" }, subtitle: { en: "Formal, chappal & loafers", ur: "فارمل، چپل اور لوفرز" }, image: "https://images.unsplash.com/photo-1449505278894-297fdb3edbc1?w=800&q=80&auto=format&fit=crop", href: "/shop/c/men" },
          { title: { en: "Women", ur: "خواتین" }, subtitle: { en: "Khussa, heels & sneakers", ur: "کھسہ، ہیلز اور اسنیکرز" }, image: "https://images.unsplash.com/photo-1777980157986-6dcf6ab07790?w=800&q=80&auto=format&fit=crop", href: "/shop/c/women" },
          { title: { en: "Sports", ur: "اسپورٹس" }, subtitle: { en: "Running, cricket & football", ur: "رننگ، کرکٹ اور فٹبال" }, image: "https://images.unsplash.com/photo-1571008887538-b36bb32f4571?w=800&q=80&auto=format&fit=crop", href: "/shop/c/sports" },
        ],
      },
      // shoe copy instead of the pack's clothing banner ("Eid collection is here… fresh styles"); the photo shows
      // a pair being worn (fit), not a product card's shot
      banner: {
        image: "https://images.unsplash.com/photo-1676041669566-fead69bd7007?w=1200&q=80&auto=format&fit=crop",
        eyebrow: { en: "Easy size exchange", ur: "آسان سائز تبدیلی" },
        title: { en: "Wrong size? We swap it", ur: "سائز غلط؟ ہم بدل دیں گے" },
        text: {
          en: "Order your usual size. If it does not fit, we exchange it within 7 days, with cash on delivery anywhere in Pakistan.",
          ur: "اپنا عام سائز آرڈر کریں۔ اگر فٹ نہ آئے تو ہم 7 دن کے اندر بدل دیتے ہیں، پاکستان بھر میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        cta: { label: { en: "Shop new drops", ur: "نئے جوتے دیکھیں" }, href: "/shop?sort=newest" },
      },
      // the brief's "New drops" row: newest arrivals, matching the footer and banner "New drops" links
      featuredProducts: {
        eyebrow: { en: "Just landed", ur: "ابھی آئے ہیں" },
        title: { en: "New drops", ur: "نئی آمد" },
        mode: "newest",
      },
      // shoe-specific closing CTA instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Not sure about your size?", ur: "اپنے سائز کا یقین نہیں؟" },
        text: {
          en: "Send us your foot length on WhatsApp and we will tell you the right size before you order.",
          ur: "واٹس ایپ پر اپنے پاؤں کی لمبائی بھیجیں، ہم آرڈر سے پہلے آپ کو صحیح سائز بتا دیں گے۔",
        },
        cta: { label: { en: "Ask on WhatsApp", ur: "واٹس ایپ پر پوچھیں" }, href: "whatsapp" },
        image: "https://images.unsplash.com/photo-1469395446868-fb6a048d5ca3?w=1600&q=80&auto=format&fit=crop",
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        image: "https://images.unsplash.com/photo-1585944672394-4c58a015c1fb?w=1200&q=80&auto=format&fit=crop",
        body: {
          en: "We started as a small sneaker stall in Karachi and now ship comfortable, genuine footwear for men, women and kids across Pakistan, every pair checked for size and finish before it is packed.",
          ur: "ہم نے کراچی میں جوتوں کے ایک چھوٹے سے اسٹال سے آغاز کیا، آج ہم پاکستان بھر میں مردوں، خواتین اور بچوں کے لیے آرام دہ اور اصلی جوتے بھیجتے ہیں، اور ہر جوڑا پیک کرنے سے پہلے سائز اور فنشنگ کے لیے جانچا جاتا ہے۔",
        },
      },
      // the lookbook shows pairs, not people: "As seen on our customers" promised customer photos. The English now
      // says what the Urdu default already said ("our customers' choice"); eyebrow and album keep the pack defaults.
      gallery: { title: { en: "Customer favourites", ur: "ہمارے گاہکوں کی پسند" } },
      // store footer: a Shop column, and "/#about" so the About link also works from inner pages
      footer: {
        about: {
          en: "Sneakers, formal shoes, khussa and chappal, delivered across Pakistan with easy size exchange.",
          ur: "اسنیکرز، فارمل جوتے، کھسہ اور چپل، پاکستان بھر میں ڈیلیوری اور آسان سائز تبدیلی کے ساتھ۔",
        },
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New drops", ur: "نئی آمد" }, href: "/shop?sort=newest" },
              { label: { en: "Men", ur: "مرد" }, href: "/shop/c/men" },
              { label: { en: "Women", ur: "خواتین" }, href: "/shop/c/women" },
              { label: { en: "Sports", ur: "اسپورٹس" }, href: "/shop/c/sports" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Size chips revealed on product cards", "'New drops' horizontal scroll row", "Black-on-white sneaker hero"],
    demo: { name: "Sole Studio", city: "Karachi" },
  },
  {
    id: "shoes-02",
    category: "shoes",
    name: "Kolhapuri Co.",
    tagline: "Handmade leather, artisan warmth",
    description: "Earthy leather tones and craft storytelling for khussa, chappal and handmade leather footwear brands.",
    style: ["artisan", "earthy", "story"],
    // mutedFg #73604c: the earlier #7a6752 was 4.497:1 on the muted paper (#f3e9dc) behind the banner copy, FAQ
    // answers and breadcrumbs, a hair under AA; this is 5.0:1 there and 5.7:1 on the page background
    theme: theme({ primary: "#7c4a1e", primaryFg: "#fff", secondary: "#3f2a14", accent: "#d4a373", accentFg: "#3f2a14", bg: "#fdf8f1", fg: "#2f2415", muted: "#f3e9dc", mutedFg: "#73604c", border: "#e8dccb", heading: "Libre Baskerville", body: "Nunito Sans", radius: "md", dark: "#3f2a14" }),
    brief: {
      header: "Cream header, serif logotype, nav with small leather-brown underline.",
      hero: "Image-left, text-right hero with stitched-border card effect (dashed border), craft badges.",
      signature: "'Made by hand' about block with 3 process images; testimonials in leather-brown cards.",
      layout: "Warm paper background, serif headings, stitched dashed dividers.",
    },
    // Pinned photos (kept by the seed, never reused): the shoes-02 pool is 11 photos and every khussa / chappal shot
    // is also a product photo, so the fill gave the hero a branded cork sandal, a men's oxford to the Women tile and
    // a monk strap to Sports. The hero, tiles, banner, About and CTA now use photos that match their copy and are
    // not the main photo of any product card (product second images only).
    overrides: {
      hero: {
        // a kolhapuri pair, portrait like the hero's 4:5 frame
        image: "https://images.unsplash.com/photo-1777979925976-723230e37453?w=1200&q=80&auto=format&fit=crop",
        eyebrow: { en: "Handmade in Charsadda & Multan", ur: "چارسدہ اور ملتان میں ہاتھ سے تیار" },
        title: { en: "Handmade leather, honest prices", ur: "ہاتھ سے بنا چمڑا، مناسب قیمتیں" },
        subtitle: {
          en: "Khussa, Peshawari chappal and leather shoes stitched by hand. Easy size exchange, cash on delivery.",
          ur: "ہاتھ سے سلے کھسے، پشاوری چپل اور چمڑے کے جوتے۔ آسان سائز تبدیلی، کیش آن ڈیلیوری۔",
        },
        // the brief's "craft badges" instead of the generic Cash on Delivery / Nationwide Delivery pair
        badges: [
          { text: { en: "Hand-stitched", ur: "ہاتھ کی سلائی" }, icon: "Scissors" },
          { text: { en: "Genuine leather", ur: "اصلی چمڑا" }, icon: "BadgeCheck" },
          { text: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, icon: "Banknote" },
        ],
      },
      // real shoe categories instead of the pack's "Sale / up to 40% off" tile (/shop ignores ?tags=, and no demo
      // product is tagged sale) and "Best sellers" (just the featured sort)
      collections: {
        items: [
          { title: { en: "Men", ur: "مرد" }, subtitle: { en: "Peshawari chappal, formal & loafers", ur: "پشاوری چپل، فارمل اور لوفرز" }, image: "https://images.unsplash.com/photo-1449505278894-297fdb3edbc1?w=800&q=80&auto=format&fit=crop", href: "/shop/c/men" },
          { title: { en: "Women", ur: "خواتین" }, subtitle: { en: "Embroidered khussa & flats", ur: "کڑھائی والے کھسے اور فلیٹس" }, image: "https://images.unsplash.com/photo-1777980157986-6dcf6ab07790?w=800&q=80&auto=format&fit=crop", href: "/shop/c/women" },
          { title: { en: "Sports", ur: "اسپورٹس" }, subtitle: { en: "Running, cricket & football", ur: "رننگ، کرکٹ اور فٹبال" }, image: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&q=80&auto=format&fit=crop", href: "/shop/c/sports" },
        ],
      },
      // leather copy instead of the pack's clothing banner ("Eid collection is here… fresh styles")
      banner: {
        eyebrow: { en: "Easy size exchange", ur: "آسان سائز تبدیلی" },
        title: { en: "Leather that fits, or we swap it", ur: "چمڑا جو فٹ آئے، ورنہ ہم بدل دیں" },
        text: {
          en: "Order your usual size. Handmade leather softens with wear, and if the pair does not fit we exchange it within 7 days.",
          ur: "اپنا عام سائز آرڈر کریں۔ ہاتھ سے بنا چمڑا پہننے کے ساتھ نرم ہو جاتا ہے، اور اگر جوڑا فٹ نہ آئے تو ہم 7 دن کے اندر بدل دیتے ہیں۔",
        },
        cta: { label: { en: "Shop new arrivals", ur: "نئی آمد دیکھیں" }, href: "/shop?sort=newest" },
        // leather shoes being worn (fit), not a product card's shot
        image: "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?w=1200&q=80&auto=format&fit=crop",
      },
      // the signature "made by hand" block: real starter copy instead of the generic "Tell your story…" instruction.
      // The workshops are the hero's Charsadda & Multan (the copy said "our Peshawar workshop" under a hero that
      // says the pairs are made in Charsadda and Multan); four craft highlights fill the 2-column list evenly.
      about: {
        eyebrow: { en: "Made by hand", ur: "ہاتھ کا کام" },
        title: { en: "Cut, stitched and finished by hand", ur: "ہاتھ سے کٹائی، سلائی اور فنشنگ" },
        body: {
          en: "Every pair starts as a hide in our Charsadda and Multan workshops. Our karigars cut the leather, stitch the upper and hand-finish the sole, the way their fathers taught them, then check the size before it is packed.",
          ur: "ہر جوڑا چارسدہ اور ملتان کی ہماری ورکشاپس میں چمڑے کی کھال سے شروع ہوتا ہے۔ ہمارے کاریگر چمڑا کاٹتے ہیں، اوپری حصہ سیتے ہیں اور تلا ہاتھ سے تیار کرتے ہیں، جیسے ان کے بزرگوں نے سکھایا، پھر پیک کرنے سے پہلے سائز جانچتے ہیں۔",
        },
        image: "https://images.unsplash.com/photo-1777980158663-eb1a4fdd230b?w=1200&q=80&auto=format&fit=crop",
        highlights: [
          { icon: "Scissors", text: { en: "Leather cut by hand", ur: "ہاتھ سے کٹا چمڑا" } },
          { icon: "Footprints", text: { en: "Soft, stitched soles", ur: "نرم، سلے ہوئے تلے" } },
          { icon: "Ruler", text: { en: "Size checked before packing", ur: "پیکنگ سے پہلے سائز کی جانچ" } },
          { icon: "RefreshCw", text: { en: "7-day size exchange", ur: "7 دن میں سائز تبدیلی" } },
        ],
      },
      // the pack's "As seen on our customers" does not fit product photos of the store's own pairs
      gallery: { title: { en: "Our handmade pairs", ur: "ہمارے ہاتھ سے بنے جوڑے" } },
      // workshop numbers instead of the generic "500+ Products" (the demo sells 10 handmade pairs)
      stats: {
        items: [
          { value: "10,000+", label: { en: "Pairs delivered", ur: "جوڑے پہنچائے" } },
          { value: "25", label: { en: "Karigars", ur: "کاریگر" } },
          { value: "30+", label: { en: "Years of craft", ur: "سال کا تجربہ" } },
          { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } },
        ],
      },
      // workshop closing banner instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Need a different size or colour?", ur: "کوئی اور سائز یا رنگ چاہیے؟" },
        text: {
          en: "Send us your foot size and the colour you like on WhatsApp. Our karigars can make your pair to order.",
          ur: "اپنا سائز اور پسندیدہ رنگ واٹس ایپ پر بھیجیں۔ ہمارے کاریگر آپ کا جوڑا آرڈر پر تیار کر سکتے ہیں۔",
        },
        // worn leather boots under the leather tint (the seeded photo was the Chukka card's main shot)
        image: "https://images.unsplash.com/photo-1605812860427-4024433a70fd?w=1600&q=80&auto=format&fit=crop",
      },
      // store footer: a Shop column, "/#about" so the About link also works from inner pages, and the brand's own
      // line instead of the generic "Comfortable footwear for the whole family"
      footer: {
        about: {
          en: "Khussa, Peshawari chappal and leather shoes, cut and stitched by hand. Cash on delivery across Pakistan.",
          ur: "ہاتھ سے کٹے اور سلے کھسے، پشاوری چپل اور چمڑے کے جوتے۔ پورے پاکستان میں کیش آن ڈیلیوری۔",
        },
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New arrivals", ur: "نئی آمد" }, href: "/shop?sort=newest" },
              { label: { en: "Men", ur: "مرد" }, href: "/shop/c/men" },
              { label: { en: "Women", ur: "خواتین" }, href: "/shop/c/women" },
              { label: { en: "Sports", ur: "اسپورٹس" }, href: "/shop/c/sports" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["'Made by hand' process block with 3 images", "Leather-brown testimonial cards", "Artisan highlights list"],
    demo: { name: "Kolhapuri Co.", city: "Peshawar" },
  },
  {
    id: "shoes-03",
    category: "shoes",
    name: "Stride",
    tagline: "Sporty, fast, performance",
    description: "Electric blue and white, diagonal cuts and motion lines for running, training and school shoes.",
    style: ["sporty", "dynamic", "clean"],
    // mutedFg #5b6b80: slate #64748b was 4.37:1 on the #eff6ff bands (About text, FAQ answers, breadcrumbs); now 5.0:1
    theme: theme({ primary: "#2563eb", primaryFg: "#fff", secondary: "#0f172a", accent: "#22d3ee", accentFg: "#0f172a", bg: "#ffffff", fg: "#0f172a", muted: "#eff6ff", mutedFg: "#5b6b80", heading: "Sora", body: "Sora", radius: "lg", dark: "#0f172a" }),
    brief: {
      header: "Blue gradient header, white nav, glowing cart pill.",
      hero: "Diagonal split (clip-path) hero: blue panel with headline, photo panel right; speed-line decoration.",
      signature: "Feature tiles with big numbers (stats) and gradient borders; product cards with 'Fast delivery' chip.",
      layout: "Angled section edges via clip-path, rounded cards, blue/cyan gradients.",
      motion: "Fade-up on sections, hover lift.",
    },
    overrides: {
      // real shoe categories instead of the pack's "Sale / up to 40% off" tile (/shop ignores ?tags=, and no demo
      // product is tagged sale); running first for this sporty store
      collections: {
        items: [
          { title: { en: "Running & sports", ur: "رننگ اور اسپورٹس" }, subtitle: { en: "Trainers, spikes & boots", ur: "ٹرینرز، اسپائکس اور بوٹس" }, image: "", href: "/shop/c/sports" },
          { title: { en: "Men", ur: "مرد" }, subtitle: { en: "Everyday & formal", ur: "روزمرہ اور فارمل" }, image: "", href: "/shop/c/men" },
          { title: { en: "Women", ur: "خواتین" }, subtitle: { en: "Comfort & khussa", ur: "آرام دہ جوتے اور کھسہ" }, image: "", href: "/shop/c/women" },
        ],
      },
      // performance copy instead of the pack's clothing banner ("Eid collection is here… fresh styles")
      banner: {
        eyebrow: { en: "Built to move", ur: "دوڑنے کے لیے بنے" },
        title: { en: "Lighter, faster, made for match day", ur: "ہلکے، تیز، میچ کے دن کے لیے" },
        text: {
          en: "Breathable running shoes, cricket spikes and football boots. Order your size, and if it does not fit we exchange it within 7 days.",
          ur: "ہوادار رننگ شوز، کرکٹ اسپائکس اور فٹبال بوٹس۔ اپنا سائز آرڈر کریں، فٹ نہ آئے تو ہم 7 دن کے اندر بدل دیتے ہیں۔",
        },
        cta: { label: { en: "Shop sports shoes", ur: "اسپورٹس شوز دیکھیں" }, href: "/shop/c/sports" },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        title: { en: "Footwear that keeps up with you", ur: "ایسے جوتے جو آپ کا ساتھ دیں" },
        body: {
          en: "We started in Sialkot, the city that makes sports gear for the world, with one goal: shoes that are light, grip well and last a full season. Every pair is checked for size and stitching before it ships, with cash on delivery across Pakistan.",
          ur: "ہم نے سیالکوٹ سے آغاز کیا، وہ شہر جو دنیا کے لیے کھیلوں کا سامان بناتا ہے، ایک مقصد کے ساتھ: ایسے جوتے جو ہلکے ہوں، اچھی گرفت دیں اور پورا سیزن چلیں۔ ہر جوڑا بھیجنے سے پہلے سائز اور سلائی کے لیے چیک کیا جاتا ہے، پورے پاکستان میں کیش آن ڈیلیوری کے ساتھ۔",
        },
      },
      // a shoe-store reason to message (size help) instead of the generic "Ready to get started?"; button stays WhatsApp
      cta: {
        title: { en: "Not sure about your size?", ur: "سائز کے بارے میں یقین نہیں؟" },
        text: {
          en: "Send us your usual size or foot length on WhatsApp and we will tell you which pair fits. A wrong size is exchanged free within 7 days.",
          ur: "اپنا عام سائز یا پاؤں کی لمبائی واٹس ایپ پر بھیجیں، ہم بتا دیں گے کون سا جوڑا فٹ آئے گا۔ غلط سائز 7 دن میں مفت تبدیل ہوتا ہے۔",
        },
      },
      // the lookbook shows studio and lifestyle shots, not customer photos ("As seen on our customers")
      gallery: { title: { en: "Built for every stride", ur: "ہر قدم کے لیے تیار" } },
      // "500+ Products" did not fit a store with a dozen styles: pairs delivered instead
      stats: {
        items: [
          { value: "10,000+", label: { en: "Happy customers", ur: "خوش گاہک" } },
          { value: "25,000+", label: { en: "Pairs delivered", ur: "جوڑے پہنچائے" } },
          { value: "120+", label: { en: "Cities served", ur: "شہروں میں ڈیلیوری" } },
          { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } },
        ],
      },
      // store footer: sporty tagline instead of the pack's "whole family" line, a Shop column, and "/#about" so the
      // About link also works from inner pages
      footer: {
        about: {
          en: "Running, training and everyday shoes from Sialkot, delivered across Pakistan with cash on delivery.",
          ur: "سیالکوٹ سے رننگ، ٹریننگ اور روزمرہ کے جوتے، پورے پاکستان میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New arrivals", ur: "نئی آمد" }, href: "/shop?sort=newest" },
              { label: { en: "Sports", ur: "اسپورٹس" }, href: "/shop/c/sports" },
              { label: { en: "Men", ur: "مرد" }, href: "/shop/c/men" },
              { label: { en: "Women", ur: "خواتین" }, href: "/shop/c/women" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Gradient speed-line hero", "Big-number stat tiles with gradient borders", "'Fast delivery' chips on product cards"],
    demo: { name: "Stride Footwear", city: "Sialkot" },
  },
  {
    id: "shoes-04",
    category: "shoes",
    name: "Maison Heel",
    tagline: "Elegant women's heels and bridal",
    description: "Champagne and black, serif elegance and large detail shots for heels, bridal and formal footwear.",
    style: ["elegant", "luxury", "feminine"],
    theme: theme({ primary: "#111111", primaryFg: "#fff", secondary: "#111111", accent: "#c9a96e", accentFg: "#111111", bg: "#fcfbf9", fg: "#111111", muted: "#f3f0ea", mutedFg: "#6f6a62", border: "#e9e4dc", heading: "Playfair Display", body: "Jost", radius: "none", dark: "#111111" }),
    brief: {
      header: "Centered serif logo, gold hairline under header, uppercase micro-nav.",
      hero: "Three-panel hero (image | text | image) with champagne background; single black CTA.",
      signature: "Collections as gold-framed portraits; lookbook in 2-column oversized grid.",
      layout: "Square corners, gold hairlines, black footer with champagne text.",
    },
    overrides: {
      // heels & bridal copy instead of the generic shoe hero ("for men, women and kids")
      hero: {
        eyebrow: { en: "Heels · Bridal · Formal", ur: "ہیلز · برائیڈل · فارمل" },
        title: { en: "Heels for every celebration", ur: "ہر تقریب کے لیے ہیلز" },
        subtitle: {
          en: "Hand-finished heels, embroidered khussa and bridal footwear, made in Lahore. Free size exchange and cash on delivery across Pakistan.",
          ur: "ہاتھ سے تیار ہیلز، کڑھائی والے کھسے اور برائیڈل جوتے، لاہور میں بنے۔ سائز کی مفت تبدیلی اور پورے پاکستان میں کیش آن ڈیلیوری۔",
        },
        primaryCta: { label: { en: "Shop the collection", ur: "کلیکشن دیکھیں" }, href: "/shop/c/women" },
        badges: [
          { text: { en: "Free size exchange", ur: "سائز کی مفت تبدیلی" }, icon: "Repeat" },
          { text: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, icon: "Banknote" },
        ],
      },
      // real categories and searches that return products: /shop ignores the pack's "?tags=sale", and a
      // "?q=khussa" tile led to "No products found" (the store has no khussa product until the owner adds one).
      // Pinned portraits: the seed fills empty tiles in pool order, which put a red khussa on "Heels & pumps".
      // The "New arrivals" shot is landscape with the stilettos at the right: the centred 3:4 crop cut one heel off,
      // so its URL asks Unsplash for a 3:4 crop on the shoes (focal point fp-x 0.7).
      collections: {
        eyebrow: { en: "Find your pair", ur: "اپنا جوڑا چنیں" },
        title: { en: "Shop the collections", ur: "کلیکشنز دیکھیں" },
        items: [
          { title: { en: "Heels & pumps", ur: "ہیلز اور پمپس" }, subtitle: { en: "Pumps, stilettos & boots", ur: "پمپس، اسٹیلیٹوز اور بوٹس" }, image: "https://images.unsplash.com/photo-1591884807537-0bce39888fe0?w=800&q=80&auto=format&fit=crop", href: "/shop/c/women" },
          { title: { en: "Sandals", ur: "سینڈل" }, subtitle: { en: "Flat, platform & strappy", ur: "فلیٹ، پلیٹ فارم اور اسٹریپ" }, image: "https://images.unsplash.com/photo-1777979925976-723230e37453?w=800&q=80&auto=format&fit=crop", href: "/shop?q=sandals" },
          { title: { en: "New arrivals", ur: "نئی آمد" }, subtitle: { en: "Just landed", ur: "ابھی آئے" }, image: "https://images.unsplash.com/photo-1551489186-ccb95a1ea6a3?w=800&h=1067&q=80&auto=format&fit=crop&crop=focalpoint&fp-x=0.7&fp-y=0.5", href: "/shop?sort=newest" },
        ],
      },
      // bridal season banner instead of the pack's clothing copy ("Eid collection is here… fresh styles"); the copy
      // asks for the size on WhatsApp, so the button opens WhatsApp (a "?q=khussa" search found no products)
      banner: {
        eyebrow: { en: "Bridal season", ur: "شادیوں کا موسم" },
        title: { en: "Made for your mehndi, barat and walima", ur: "مہندی، بارات اور ولیمے کے لیے" },
        text: {
          en: "Gold and ivory heels and embroidered khussa to match your bridal outfit. Send us your size on WhatsApp and we will help you pick the perfect pair.",
          ur: "آپ کے برائیڈل جوڑے سے میل کھاتی سنہری اور آئیوری ہیلز اور کڑھائی والے کھسے۔ اپنا سائز واٹس ایپ پر بھیجیں، ہم بہترین جوڑا چننے میں مدد کریں گے۔",
        },
        cta: { label: { en: "Ask on WhatsApp", ur: "واٹس ایپ پر پوچھیں" }, href: "whatsapp" },
      },
      // a lookbook title for this store instead of the pack's clothing line ("As seen on our customers")
      gallery: { title: { en: "Styled for every occasion", ur: "ہر موقع کے لیے انداز" } },
      // a sizing-help closing band instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Not sure of your size?", ur: "اپنے سائز کا یقین نہیں؟" },
        text: {
          en: "Send us your foot length on WhatsApp and we will suggest the right size before you order. Size exchanges are free.",
          ur: "واٹس ایپ پر اپنے پاؤں کی لمبائی بھیجیں، ہم آرڈر سے پہلے صحیح سائز بتا دیں گے۔ سائز کی تبدیلی مفت ہے۔",
        },
        cta: { label: { en: "Ask on WhatsApp", ur: "واٹس ایپ پر پوچھیں" }, href: "whatsapp" },
      },
      // real starter copy instead of the generic "Tell your story…" instruction. It must not name the demo brand:
      // these are the section defaults every new store on this template starts with.
      about: {
        title: { en: "Crafted in Lahore, made to be worn all night", ur: "لاہور میں تیار، پوری رات پہننے کے لیے" },
        body: {
          en: "We began as a small studio for bridal footwear. Every pair is cut, stitched and finished by hand, with cushioned insoles so you can dance through the wedding. We check the size and finish before it ships, with cash on delivery across Pakistan.",
          ur: "ہمارا آغاز برائیڈل جوتوں کے ایک چھوٹے اسٹوڈیو سے ہوا۔ ہر جوڑا ہاتھ سے کاٹا، سلا اور تیار کیا جاتا ہے، نرم انسول کے ساتھ تاکہ آپ پوری تقریب آرام سے گزار سکیں۔ بھیجنے سے پہلے سائز اور فنشنگ چیک کی جاتی ہے، پورے پاکستان میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        // the pack's "Cushioned, durable soles" is sneaker copy; heels are about the insole
        highlights: [
          { text: { en: "Cushioned insoles", ur: "نرم انسول" }, icon: "Footprints" },
          { text: { en: "Free size exchange", ur: "سائز کی مفت تبدیلی" }, icon: "RefreshCw" },
          { text: { en: "Cash on delivery nationwide", ur: "ملک بھر میں کیش آن ڈیلیوری" }, icon: "Truck" },
        ],
      },
      // a boutique does not stock "500+ products": the size run is the useful number here. 36–40 is the run every
      // demo style has (only two go up to 41), so "in every style" stays true on the product pages.
      stats: {
        items: [
          { value: "10,000+", label: { en: "Happy customers", ur: "خوش گاہک" } },
          { value: "36–40", label: { en: "Sizes in every style", ur: "ہر ڈیزائن میں سائز" } },
          { value: "120+", label: { en: "Cities served", ur: "شہروں میں ڈیلیوری" } },
          { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } },
        ],
      },
      // store footer: heels & bridal tagline (the pack's says "footwear for the whole family"), a Shop column, and
      // "/#about" so the About link also works from inner pages
      footer: {
        about: {
          en: "Heels, bridal khussa and formal footwear, hand-finished in Lahore and delivered across Pakistan.",
          ur: "ہیلز، برائیڈل کھسے اور فارمل جوتے، لاہور میں ہاتھ سے تیار اور پورے پاکستان میں ڈیلیوری۔",
        },
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New arrivals", ur: "نئی آمد" }, href: "/shop?sort=newest" },
              { label: { en: "Heels & pumps", ur: "ہیلز اور پمپس" }, href: "/shop/c/women" },
              { label: { en: "Sandals", ur: "سینڈل" }, href: "/shop?q=sandals" },
              { label: { en: "All shoes", ur: "تمام جوتے" }, href: "/shop" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Gold-framed collection portraits", "Oversized 2-column lookbook", "Serif micro-label typography"],
    demo: { name: "Maison Heel", city: "Lahore" },
    // the default home title / description names the niche ("Heels & Bridal Footwear, Lahore"), not the category's
    // plain "Shoe Store"; read from code, so it needs no reseed
    businessType: { en: "Heels & Bridal Footwear", ur: "ہیلز اور برائیڈل جوتے" },
  },

  /* ───────── GIFTS (4) ───────── */
  {
    id: "gifts-01",
    category: "gifts",
    name: "Wrapped",
    tagline: "Cheerful gift boxes and flowers",
    description: "Confetti-bright palette, rounded shapes and occasion tiles (Birthday, Eid, Wedding, Anniversary) for gift shops and florists.",
    style: ["cheerful", "colourful", "rounded"],
    theme: theme({ primary: "#e11d48", primaryFg: "#fff", secondary: "#4c0519", accent: "#fde68a", accentFg: "#4c0519", bg: "#fffafb", fg: "#3f1d2b", muted: "#fff1f2", mutedFg: "#8b5a68", border: "#fecdd3", heading: "Quicksand", body: "Nunito", radius: "xl", dark: "#4c0519" }),
    brief: {
      header: "White header, rounded nav pills, red 'Same-day delivery' chip.",
      hero: "Hero with confetti dots background (CSS radial gradients), gift box image right, occasion quick links under headline.",
      signature: "Occasions grid (collections) as pastel tiles with emoji-style icons; 'Add a gift message' callout.",
      layout: "Playful pastels, extra-rounded cards, ribbon-like section dividers.",
    },
    overrides: { collections: { title: { en: "Shop by occasion", ur: "موقع کے مطابق خریداری" }, items: [{ title: { en: "Birthday", ur: "سالگرہ" }, subtitle: { en: "Cakes, balloons, boxes", ur: "کیک، غبارے، گفٹ باکس" }, image: "", href: "/shop?q=birthday" }, { title: { en: "Eid", ur: "عید" }, subtitle: { en: "Eidi boxes & sweets", ur: "عیدی باکس اور مٹھائیاں" }, image: "", href: "/shop?q=eid" }, { title: { en: "Wedding", ur: "شادی" }, subtitle: { en: "Nikkah & valima gifts", ur: "نکاح اور ولیمہ کے تحائف" }, image: "", href: "/shop?q=wedding" }, { title: { en: "Anniversary", ur: "شادی کی سالگرہ" }, subtitle: { en: "Flowers & personalised", ur: "پھول اور پرسنلائزڈ تحائف" }, image: "", href: "/shop?q=anniversary" }] }, banner: { eyebrow: { en: "Eid gifting", ur: "عید کے تحائف" }, title: { en: "Eidi boxes are here", ur: "عیدی باکس آ گئے" }, text: { en: "Hand-packed Eid hampers, sweets and Eidi envelopes, delivered the same day in the city with cash on delivery.", ur: "ہاتھ سے سجے عید ہیمپر، مٹھائیاں اور عیدی لفافے، شہر میں اسی دن ڈیلیوری اور کیش آن ڈیلیوری کے ساتھ۔" }, cta: { label: { en: "Shop Eid gifts", ur: "عید کے تحائف دیکھیں" }, href: "/shop?q=eid" } }, about: { body: { en: "We make gifting easy: hand-picked boxes, fresh flowers and personalised keepsakes, wrapped with care and delivered with your own message.", ur: "ہم تحفہ دینا آسان بناتے ہیں: چنے ہوئے گفٹ باکس، تازہ پھول اور پرسنلائزڈ تحائف، محبت سے پیک کیے اور آپ کے اپنے پیغام کے ساتھ پہنچائے گئے۔" } },
      // same-day city gifting promises instead of the pack's nationwide-store copy ("Delivered … across Pakistan", "120+ cities served")
      features: { items: [{ icon: "Truck", title: { en: "Same-day delivery", ur: "اسی دن ڈیلیوری" }, text: { en: "Order before 3 pm and we deliver across the city today.", ur: "دوپہر 3 بجے سے پہلے آرڈر کریں، ہم آج ہی شہر بھر میں پہنچا دیں گے۔" } }, { icon: "Gift", title: { en: "Wrapped with care", ur: "محبت سے پیکنگ" }, text: { en: "Every gift is hand-wrapped and checked before it leaves.", ur: "ہر تحفہ ہاتھ سے پیک اور روانگی سے پہلے چیک کیا جاتا ہے۔" } }, { icon: "MessageSquareHeart", title: { en: "Free message card", ur: "مفت پیغام کارڈ" }, text: { en: "Write your words at checkout; we print them on a card.", ur: "چیک آؤٹ پر اپنا پیغام لکھیں، ہم اسے کارڈ پر پرنٹ کریں گے۔" } }, { icon: "Banknote", title: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, text: { en: "Pay when the gift arrives. No card needed.", ur: "تحفہ پہنچنے پر ادائیگی کریں۔ کارڈ کی ضرورت نہیں۔" } }] },
      // gift-shop copy instead of the pack's clothing gallery eyebrow + title ("Lookbook" / "As seen on our customers")
      gallery: { eyebrow: { en: "Gallery", ur: "گیلری" }, title: { en: "Gifts we have wrapped", ur: "ہمارے سجائے ہوئے تحائف" } },
      // a gift-specific closing band instead of the generic "Ready to get started?"
      cta: { title: { en: "Need a gift for today?", ur: "آج ہی تحفہ چاہیے؟" }, text: { en: "Tell us the occasion and your budget on WhatsApp and we will suggest a gift and deliver it the same day.", ur: "واٹس ایپ پر موقع اور بجٹ بتائیں، ہم تحفہ تجویز کر کے اسی دن پہنچا دیں گے۔" } },
      // the hero's second button orders on WhatsApp (gift buyers ask before they buy) instead of a generic "Learn more"
      hero: { secondaryCta: { label: { en: "Order on WhatsApp", ur: "واٹس ایپ پر آرڈر" }, href: "whatsapp" } },
      // same-day city gifting, not the generic "Proudly serving customers across Pakistan"
      footer: { about: { en: "Gift boxes, fresh flowers and personalised keepsakes, hand-wrapped and delivered the same day across the city.", ur: "گفٹ باکس، تازہ پھول اور پرسنلائزڈ تحائف، ہاتھ سے پیک اور شہر بھر میں اسی دن ڈیلیوری۔" } },
      stats: { items: [{ value: "10,000+", label: { en: "Gifts delivered", ur: "تحائف پہنچائے" } }, { value: "300+", label: { en: "Gift ideas", ur: "تحفوں کے آئیڈیاز" } }, { value: "100%", label: { en: "Hand-wrapped", ur: "ہاتھ سے پیک" } }, { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } }] },
    },
    features: ["Pastel occasions grid with icons", "'Add a gift message' callout", "Cheerful rounded product cards"],
    demo: { name: "Wrapped Gifts", city: "Islamabad" },
  },
  {
    id: "gifts-02",
    category: "gifts",
    name: "Noor Hampers",
    tagline: "Premium hampers, Eid & corporate",
    description: "Deep emerald and gold for luxury hampers, Eid gifting and corporate orders with a bulk-order enquiry emphasis.",
    style: ["luxury", "emerald", "corporate"],
    theme: theme({ primary: "#065f46", primaryFg: "#fff", secondary: "#022c22", accent: "#d4af37", accentFg: "#022c22", bg: "#ffffff", fg: "#062a22", muted: "#eef6f2", mutedFg: "#5f7a70", border: "#d9e8e0", heading: "Cinzel", body: "Lato", radius: "sm", dark: "#022c22" }),
    brief: {
      header: "Emerald header with gold logotype, nav right, 'Corporate orders' outlined button.",
      hero: "Dark emerald hero with gold serif headline, hamper image in gold-bordered frame, trust badges.",
      signature: "Banner section pitched as 'Corporate & bulk gifting' with a lead CTA; gold divider ornaments.",
      layout: "Formal, symmetric, gold hairlines, emerald footer.",
    },
    overrides: { banner: { eyebrow: { en: "For businesses", ur: "کاروبار کے لیے" }, title: { en: "Bulk & corporate gifting", ur: "بلک اور کارپوریٹ گفٹنگ" }, text: { en: "Branded hampers for clients and teams. Minimum 25 units, custom packaging available.", ur: "کلائنٹس اور ٹیموں کے لیے برانڈڈ ہیمپرز۔ کم از کم 25 یونٹس، کسٹم پیکیجنگ دستیاب۔" }, cta: { label: { en: "Request a quote", ur: "کوٹیشن حاصل کریں" }, href: "/contact" } }, about: { body: { en: "Every hamper is hand-packed in our studio with premium dry fruits, chocolates and keepsakes, finished with gold ribbon and your personal message. From family Eidi to branded corporate gifts, we deliver on time with cash on delivery.", ur: "ہر ہیمپر ہمارے اسٹوڈیو میں اعلیٰ ڈرائی فروٹ، چاکلیٹ اور یادگار تحائف کے ساتھ ہاتھ سے تیار کیا جاتا ہے، سنہری ربن اور آپ کے ذاتی پیغام کے ساتھ۔ گھر والوں کی عیدی سے لے کر برانڈڈ کارپوریٹ تحائف تک، ہم کیش آن ڈیلیوری کے ساتھ وقت پر پہنچاتے ہیں۔" } },
      // hamper-led hero instead of the pack's generic gift-shop copy ("Gifts that say it for you … same day in the city"),
      // which also contradicted the "Nationwide Delivery" badge; CTAs, badges and image keep the pack defaults
      hero: {
        eyebrow: { en: "Eid · Weddings · Corporate", ur: "عید · شادی · کارپوریٹ" },
        title: { en: "Premium hampers for every celebration", ur: "ہر خوشی کے لیے شاندار ہیمپرز" },
        subtitle: {
          en: "Hand-packed with dry fruits, chocolates and your personal card. Same-day delivery in the city, nationwide with cash on delivery.",
          ur: "ڈرائی فروٹ، چاکلیٹ اور آپ کے ذاتی کارڈ کے ساتھ ہاتھ سے تیار۔ شہر میں اسی دن ڈیلیوری، پورے پاکستان میں کیش آن ڈیلیوری۔",
        },
      },
      // hamper-studio numbers instead of the pack's "500+ Products"
      stats: {
        items: [
          { value: "10,000+", label: { en: "Hampers delivered", ur: "ہیمپرز پہنچائے" } },
          { value: "300+", label: { en: "Corporate clients", ur: "کارپوریٹ کلائنٹس" } },
          { value: "120+", label: { en: "Cities served", ur: "شہروں میں ڈیلیوری" } },
          { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } },
        ],
      },
      // four hamper-led tiles (one formal row of four) instead of the pack's New / Best sellers / "Sale up to 40%" trio
      collections: {
        eyebrow: { en: "Browse", ur: "دیکھیں" },
        title: { en: "Shop by occasion", ur: "موقع کے مطابق خریداری" },
        items: [
          { title: { en: "Eid hampers", ur: "عید ہیمپرز" }, subtitle: { en: "Eidi for family & friends", ur: "گھر والوں اور دوستوں کی عیدی" }, image: "", href: "/shop?tags=eid" },
          { title: { en: "Corporate gifts", ur: "کارپوریٹ تحائف" }, subtitle: { en: "Branded, from 25 units", ur: "برانڈڈ، 25 یونٹس سے" }, image: "", href: "/shop?tags=corporate" },
          { title: { en: "Gift boxes", ur: "گفٹ باکس" }, subtitle: { en: "Chocolates & dry fruits", ur: "چاکلیٹ اور ڈرائی فروٹ" }, image: "", href: "/shop/c/boxes" },
          { title: { en: "Flowers", ur: "پھول" }, subtitle: { en: "Bouquets & arrangements", ur: "گلدستے اور سجاوٹ" }, image: "", href: "/shop/c/flowers" },
        ],
      },
      // the pack's "As seen on our customers" is clothing copy
      // "Lookbook" is fashion vocabulary
      gallery: { eyebrow: { en: "Gallery", ur: "گیلری" }, title: { en: "Hampers we have delivered", ur: "ہمارے تیار کردہ ہیمپرز" } },
      cta: {
        title: { en: "Planning Eid or corporate gifts?", ur: "عید یا کارپوریٹ تحائف کا ارادہ ہے؟" },
        text: { en: "Send us your budget and quantity on WhatsApp and we will suggest hampers within the hour.", ur: "اپنا بجٹ اور تعداد واٹس ایپ پر بھیجیں، ہم ایک گھنٹے میں ہیمپرز تجویز کریں گے۔" },
      },
      // store footer: a Shop column, and "/#about" so the About link also works from inner pages
      footer: {
        about: { en: "Hand-packed hampers for Eid, weddings and corporate gifting, delivered across Pakistan.", ur: "عید، شادی اور کارپوریٹ گفٹنگ کے لیے ہاتھ سے تیار ہیمپرز، پورے پاکستان میں ڈیلیوری۔" },
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "Eid hampers", ur: "عید ہیمپرز" }, href: "/shop?tags=eid" },
              { label: { en: "Corporate gifts", ur: "کارپوریٹ تحائف" }, href: "/shop?tags=corporate" },
              { label: { en: "Flowers", ur: "پھول" }, href: "/shop/c/flowers" },
              { label: { en: "All gifts", ur: "تمام تحائف" }, href: "/shop" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Corporate & bulk gifting lead banner", "Gold divider ornaments", "Dark header with gold accents"],
    demo: { name: "Noor Hampers", city: "Karachi" },
  },
  {
    id: "gifts-03",
    category: "gifts",
    name: "Little Things",
    tagline: "Minimal, cute stationery & keepsakes",
    description: "Soft lilac, tidy grid and hand-drawn feel for personalised mugs, frames, stationery and small keepsakes.",
    style: ["minimal", "cute", "pastel"],
    // mutedFg #6b5e8a: AA contrast on both the page bg and the lilac bands (#7c6f99 was 4.0:1 on #f3efff)
    theme: theme({ primary: "#7c3aed", primaryFg: "#fff", secondary: "#2e1065", accent: "#fbbf24", accentFg: "#2e1065", bg: "#fdfcff", fg: "#2e1065", muted: "#f3efff", mutedFg: "#6b5e8a", border: "#e9e2fb", heading: "Fredoka", body: "Karla", radius: "lg", dark: "#2e1065" }),
    brief: {
      header: "Slim lilac header, rounded logo mark, minimal nav, cart with heart icon.",
      hero: "Centered hero with big rounded headline, product mosaic (6 small images) below.",
      signature: "'Personalise it' step strip; product cards with dashed hover border.",
      layout: "Tidy 4-col grids, pastel lilac bands, hand-drawn underline on headings (CSS).",
    },
    overrides: {
      // keepsake-led hero instead of the pack's generic gift-shop copy, which promised only "same day in the city"
      // beside the "Nationwide Delivery" badge; CTAs, badges and image keep the pack defaults (shallow merge)
      hero: {
        eyebrow: { en: "Personalised gifts", ur: "پرسنلائزڈ تحائف" },
        title: { en: "Little gifts with a lot of love", ur: "چھوٹے تحفے، ڈھیر ساری محبت" },
        subtitle: {
          en: "Name mugs, photo frames, engraved necklaces and tiny keepsakes, personalised by hand and gift-wrapped. Same-day delivery in the city, nationwide with cash on delivery.",
          ur: "نام والے مگ، فوٹو فریم، کندہ ہار اور چھوٹی یادگاریں، ہاتھ سے پرسنلائز اور گفٹ پیک۔ شہر میں اسی دن ڈیلیوری، پورے پاکستان میں کیش آن ڈیلیوری۔",
        },
        // a first-time visitor's question is how personalising works: point the second button at the 4-step strip
        // instead of the generic "Learn more" → About
        secondaryCta: { label: { en: "How it works", ur: "یہ کیسے کام کرتا ہے" }, href: "/#features" },
      },
      // four tidy tiles for the 4-col grid, linked to the real gift categories (the pack's "Sale" tile used ?tags=, which the shop ignores)
      collections: {
        eyebrow: { en: "Browse", ur: "دیکھیں" },
        title: { en: "Little things for every moment", ur: "ہر لمحے کے لیے چھوٹی چیزیں" },
        items: [
          { title: { en: "Personalised", ur: "پرسنلائزڈ" }, subtitle: { en: "Mugs, frames & necklaces", ur: "مگ، فریم اور ہار" }, image: "", href: "/shop/c/personalised" },
          { title: { en: "Gift boxes", ur: "گفٹ باکس" }, subtitle: { en: "Ready to give", ur: "دینے کے لیے تیار" }, image: "", href: "/shop/c/boxes" },
          { title: { en: "Flowers", ur: "پھول" }, subtitle: { en: "Bouquets & baskets", ur: "گلدستے اور ٹوکریاں" }, image: "", href: "/shop/c/flowers" },
          { title: { en: "New arrivals", ur: "نئی آمد" }, subtitle: { en: "Just landed", ur: "ابھی آئے" }, image: "", href: "/shop?sort=newest" },
        ],
      },
      // the signature "Personalise it" step strip (the default copy was a generic "Why us" list)
      features: {
        eyebrow: { en: "Personalise it", ur: "اپنا بنائیں" },
        title: { en: "Made just for them in 4 easy steps", ur: "4 آسان مراحل میں خاص ان کے لیے" },
        subtitle: { en: "", ur: "" },
        items: [
          { icon: "ShoppingBag", title: { en: "Pick a gift", ur: "تحفہ چنیں" }, text: { en: "Choose a mug, frame, necklace or keepsake.", ur: "مگ، فریم، ہار یا کوئی یادگار چنیں۔" } },
          { icon: "PenLine", title: { en: "Add your touch", ur: "اپنا انداز شامل کریں" }, text: { en: "Send us the name, date or photo on WhatsApp.", ur: "نام، تاریخ یا تصویر واٹس ایپ پر بھیجیں۔" } },
          { icon: "Gift", title: { en: "We make & wrap it", ur: "ہم تیار کر کے پیک کرتے ہیں" }, text: { en: "Printed or engraved, checked and gift-wrapped.", ur: "پرنٹ یا کندہ، چیک کر کے گفٹ پیک کیا جاتا ہے۔" } },
          { icon: "Truck", title: { en: "Delivered to them", ur: "ان تک ڈیلیوری" }, text: { en: "Nationwide delivery with cash on delivery.", ur: "ملک بھر میں ڈیلیوری، کیش آن ڈیلیوری کے ساتھ۔" } },
        ],
      },
      // gift copy instead of the pack's clothing banner ("Fresh styles for the season…")
      banner: {
        eyebrow: { en: "Eid gifting", ur: "عید کے تحائف" },
        title: { en: "Little Eid surprises", ur: "عید کے چھوٹے سرپرائز" },
        text: { en: "Eidi envelopes, mini hampers and personalised keepsakes, gift-wrapped and delivered anywhere in Pakistan with cash on delivery.", ur: "عیدی لفافے، چھوٹے ہیمپر اور پرسنلائزڈ تحائف، گفٹ پیک کر کے پاکستان بھر میں کیش آن ڈیلیوری کے ساتھ۔" },
        cta: { label: { en: "Shop Eid gifts", ur: "عید کے تحائف دیکھیں" }, href: "/shop?q=eid" },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We believe the smallest gifts say the most. Every mug, frame and keepsake is personalised by hand in our studio, checked twice and wrapped with a little note, so it arrives ready to make someone smile.",
          ur: "ہمارا ماننا ہے کہ چھوٹے تحفے سب سے زیادہ بات کہتے ہیں۔ ہر مگ، فریم اور یادگار ہمارے اسٹوڈیو میں ہاتھ سے پرسنلائز کی جاتی ہے، دو بار چیک ہوتی ہے اور ایک چھوٹے نوٹ کے ساتھ پیک کی جاتی ہے، تاکہ کسی کے چہرے پر مسکراہٹ لانے کے لیے تیار پہنچے۔",
        },
        // the pack's "Same-day delivery in the city" contradicted the nationwide step and banner; the preview matches the CTA card
        highlights: [
          { text: { en: "Hand-packed with your message", ur: "آپ کے پیغام کے ساتھ ہاتھ سے پیک" }, icon: "Gift" },
          { text: { en: "Free preview before we make it", ur: "تیاری سے پہلے مفت نمونہ" }, icon: "Sparkles" },
          { text: { en: "Delivered across Pakistan", ur: "پورے پاکستان میں ڈیلیوری" }, icon: "Truck" },
        ],
      },
      // the pack's "Lookbook / As seen on our customers" is fashion copy
      gallery: { eyebrow: { en: "Gallery", ur: "گیلری" }, title: { en: "Little things we have wrapped", ur: "ہمارے پیک کیے ہوئے تحائف" } },
      // personalisation closing banner instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Have a name, date or photo in mind?", ur: "کوئی نام، تاریخ یا تصویر ذہن میں ہے؟" },
        text: {
          en: "Send it to us on WhatsApp and we'll share a preview of your personalised gift before we make it.",
          ur: "واٹس ایپ پر بھیجیں، تیار کرنے سے پہلے ہم آپ کے پرسنلائزڈ تحفے کا نمونہ دکھائیں گے۔",
        },
      },
      // store footer: a Shop column, and "/#about" so the About link also works from inner pages
      footer: {
        // keepsake tagline instead of the pack's "Hand-packed gifts and flowers, delivered the same day in the city."
        about: { en: "Personalised mugs, frames and little keepsakes, gift-wrapped by hand and delivered across Pakistan.", ur: "پرسنلائزڈ مگ، فریم اور چھوٹی یادگاریں، ہاتھ سے گفٹ پیک اور پورے پاکستان میں ڈیلیوری۔" },
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "Personalised", ur: "پرسنلائزڈ" }, href: "/shop/c/personalised" },
              { label: { en: "Gift boxes", ur: "گفٹ باکس" }, href: "/shop/c/boxes" },
              { label: { en: "Flowers", ur: "پھول" }, href: "/shop/c/flowers" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["'Personalise it' step strip", "Dashed hover border on product cards", "Tidy 4-col grids with pastel lilac bands"],
    demo: { name: "Little Things", city: "Rawalpindi" },
  },
  {
    id: "gifts-04",
    category: "gifts",
    name: "Bloom & Box",
    tagline: "Florist-first with dark botanical mood",
    description: "Deep green botanical mood with photography-first sections for florists offering bouquets, gift boxes and same-day delivery.",
    style: ["botanical", "dark", "photographic"],
    theme: theme({ primary: "#e9c46a", primaryFg: "#1b2a24", secondary: "#f1f5f2", secondaryFg: "#1b2a24", accent: "#f4a261", accentFg: "#1b2a24", bg: "#0f1f19", fg: "#f1f5f2", muted: "#16302a", mutedFg: "#a7b8b1", card: "#14291f", border: "#254338", heading: "Cormorant Garamond", body: "Manrope", radius: "md", dark: "#0a1512" }),
    brief: {
      header: "Transparent header over hero, thin gold nav; solid dark on scroll.",
      hero: "Full-bleed floral image with dark gradient, serif headline, gold CTA and 'Order by 3pm for same-day' note.",
      signature: "Featured products as large image-first cards with hover overlay price; promo as gold ribbon.",
      layout: "Dark botanical theme, gold accents, serif headings, generous imagery.",
    },
    overrides: {
      // The same-day note under the hero CTAs is the Clock badge (the template shows it as a gold note row), so the
      // owner can change the cut-off or remove it. 3pm, like the demo's FAQ and product delivery copy.
      hero: {
        badges: [
          { text: { en: "Order by 3pm for same-day delivery", ur: "اسی دن ڈیلیوری کے لیے دوپہر 3 بجے تک آرڈر کریں" }, icon: "Clock" },
          { text: { en: "Cash on Delivery", ur: "کیش آن ڈیلیوری" }, icon: "BadgeCheck" },
          { text: { en: "Nationwide Delivery", ur: "ملک بھر میں ڈیلیوری" }, icon: "Truck" },
        ],
      },
      // florist-first tiles linked to the real gift categories (the pack's "Sale" tile used ?tags=, which the shop ignores)
      collections: {
        eyebrow: { en: "Browse", ur: "دیکھیں" },
        title: { en: "Flowers & gifts for every moment", ur: "ہر لمحے کے لیے پھول اور تحائف" },
        items: [
          { title: { en: "Flowers", ur: "پھول" }, subtitle: { en: "Bouquets & arrangements", ur: "گلدستے اور سجاوٹ" }, image: "", href: "/shop/c/flowers" },
          { title: { en: "Gift boxes", ur: "گفٹ باکس" }, subtitle: { en: "Hampers ready to give", ur: "دینے کے لیے تیار ہیمپر" }, image: "", href: "/shop/c/boxes" },
          { title: { en: "Personalised", ur: "پرسنلائزڈ" }, subtitle: { en: "Names, photos & dates", ur: "نام، تصاویر اور تاریخیں" }, image: "", href: "/shop/c/personalised" },
          { title: { en: "New arrivals", ur: "نئی آمد" }, subtitle: { en: "Just landed", ur: "ابھی آئے" }, image: "", href: "/shop?sort=newest" },
        ],
      },
      // florist copy instead of the pack's clothing banner ("Fresh styles for the season…")
      banner: {
        eyebrow: { en: "Eid gifting", ur: "عید کے تحائف" },
        title: { en: "Eid flowers & hampers", ur: "عید کے پھول اور ہیمپر" },
        text: { en: "Fresh bouquets and premium Eid hampers, hand-wrapped and delivered the same day in the city, or anywhere in Pakistan with cash on delivery.", ur: "تازہ گلدستے اور پریمیم عید ہیمپر، ہاتھ سے پیک کیے ہوئے، شہر میں اسی دن اور پاکستان بھر میں کیش آن ڈیلیوری کے ساتھ۔" },
        cta: { label: { en: "Shop Eid gifts", ur: "عید کے تحائف دیکھیں" }, href: "/shop?q=eid" },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We are florists first. Every bouquet is arranged by hand from fresh stems each morning, paired with chocolates, cakes or keepsakes when you want a little more, and delivered the same day so it arrives looking its best.",
          ur: "ہم سب سے پہلے پھولوں کے کاریگر ہیں۔ ہر گلدستہ ہر صبح تازہ پھولوں سے ہاتھ سے بنایا جاتا ہے، چاہیں تو چاکلیٹ، کیک یا یادگار تحفے کے ساتھ، اور اسی دن ڈیلیور کیا جاتا ہے تاکہ بہترین حالت میں پہنچے۔",
        },
        // florist highlights instead of the generic "Quality you can trust / Friendly support / Fair pricing"
        title: { en: "Florists first, gift makers second", ur: "پہلے پھول، پھر تحائف" },
        highlights: [
          { text: { en: "Fresh stems every morning", ur: "ہر صبح تازہ پھول" }, icon: "Flower2" },
          { text: { en: "Hand-wrapped with a free card", ur: "ہاتھ سے پیکنگ اور مفت کارڈ" }, icon: "Gift" },
          { text: { en: "Same-day delivery in the city", ur: "شہر میں اسی دن ڈیلیوری" }, icon: "Clock" },
        ],
      },
      // florist gallery copy instead of the apparel "Lookbook / As seen on our customers"
      gallery: {
        eyebrow: { en: "From our studio", ur: "ہمارے اسٹوڈیو سے" },
        title: { en: "Freshly arranged this week", ur: "اس ہفتے کے تازہ گلدستے" },
      },
      // florist closing banner instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Sending flowers today?", ur: "آج ہی پھول بھیجنے ہیں؟" },
        text: {
          en: "WhatsApp us the message and address before 3pm and we will deliver it the same day in the city.",
          ur: "دوپہر 3 بجے سے پہلے پیغام اور پتہ واٹس ایپ کریں، ہم شہر میں اسی دن ڈیلیور کر دیں گے۔",
        },
      },
      // store footer: a Shop column, and "/#about" so the About link also works from inner pages
      footer: {
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "Flowers", ur: "پھول" }, href: "/shop/c/flowers" },
              { label: { en: "Gift boxes", ur: "گفٹ باکس" }, href: "/shop/c/boxes" },
              { label: { en: "Personalised", ur: "پرسنلائزڈ" }, href: "/shop/c/personalised" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Dark botanical mood with fixed header", "Image-first product cards with reveal price row", "Gold promo ribbon"],
    demo: { name: "Bloom & Box", city: "Lahore" },
  },

  /* ───────── SWORDS & KNIVES (4) ───────── */
  {
    id: "blades-01",
    category: "blades",
    name: "Damascus Forge",
    tagline: "Dark, forge-lit craftsmanship",
    description: "Warm black and antique gold, large photography and a craftsmanship story for sword and knife makers and export sellers.",
    style: ["dark", "craft", "premium"],
    // warm near-black with ivory text and antique gold (the first palette's amber-500 on neutral grey read as a warning colour)
    theme: theme({ primary: "#d6a54a", primaryFg: "#15120c", secondary: "#f4efe6", secondaryFg: "#15120c", accent: "#b3261e", accentFg: "#fff", bg: "#0f0e0c", fg: "#e9e4db", muted: "#161412", mutedFg: "#a59d90", card: "#1a1815", border: "#2b2722", heading: "Cinzel", body: "Inter", radius: "sm", dark: "#090807", darkFg: "#f4efe6" }),
    brief: {
      header: "Black header, engraved-style serif logo in gold, hairline gold nav underline, cart.",
      hero: "Copy on the left beside a full-strength dark blade photo; one headline in Cinzel, buttons to Swords and Knives, a short proof row; slim trust strip below.",
      signature: "Three department photo cards listing their sub-categories; clean product cards (photo, name, key facts, rating, price, one button); one product row per department.",
      layout: "Dark, quiet hairlines, gold accents; shopping first, the brand story after.",
    },
    // blades-01 production program (workstream F; redesign 12-20): a real sword / knife store. Home order and the own
    // sections (commission, three product rows) are in src/templates/blades/01/; section photos are pinned here, the
    // department cards show the categories' own photos (images left blank on purpose).
    overrides: {
      hero: {
        eyebrow: { en: "Hand-forged in Wazirabad", ur: "وزیرآباد میں ہاتھ سے ڈھلے" },
        title: { en: "Swords and knives, forged by hand", ur: "ہاتھ سے ڈھلی تلواریں اور چاقو" },
        subtitle: {
          en: "Katanas, talwars and Damascus knives from the master smiths of Wazirabad, delivered to your door anywhere in Pakistan.",
          ur: "وزیرآباد کے ماہر کاریگروں کی کٹانا، تلواریں اور دمشقی چاقو، پاکستان بھر میں آپ کے دروازے تک۔",
        },
        primaryCta: { label: { en: "Shop swords", ur: "تلواریں دیکھیں" }, href: "/shop/c/swords" },
        secondaryCta: { label: { en: "Shop knives", ur: "چاقو دیکھیں" }, href: "/shop/c/knives" },
        // a short proof row under the buttons (the same figures as the stats band); the trust strip below carries the
        // store's promises. No "worldwide shipping": delivery zones are Pakistan only.
        badges: [
          { icon: "Star", text: { en: "Rated 4.9 by our buyers", ur: "خریداروں کی ریٹنگ 4.9" } },
          { icon: "Package", text: { en: "10,000+ blades delivered", ur: "10,000 سے زائد بلیڈ ڈیلیور" } },
          { icon: "Hammer", text: { en: "Three generations of smiths", ur: "کاریگروں کی تین نسلیں" } },
        ],
        // a katana on its stand against black: the photo is shown at full strength beside the copy
        image: "https://images.unsplash.com/photo-1671015522549-e7aa41ded44f?w=1600&q=80&auto=format&fit=crop",
      },
      // trust bar (rendered as a slim strip under the hero)
      features: {
        eyebrow: { en: "", ur: "" },
        title: { en: "Why buy from the forge", ur: "بھٹی سے کیوں خریدیں" },
        subtitle: { en: "", ur: "" },
        items: [
          { icon: "Hammer", title: { en: "Hand-forged", ur: "ہاتھ سے ڈھلے" }, text: { en: "Shaped and finished by hand in Wazirabad", ur: "وزیرآباد میں ہاتھ سے تیار اور فنش" } },
          { icon: "Banknote", title: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, text: { en: "On eligible knives and accessories", ur: "اہل چاقوؤں اور لوازمات پر" } },
          { icon: "Hourglass", title: { en: "Made to order", ur: "آرڈر پر تیار" }, text: { en: "Custom pieces in 7–28 days", ur: "کسٹم اشیاء 7 سے 28 دن میں" } },
          { icon: "ShieldCheck", title: { en: "Secure payment", ur: "محفوظ ادائیگی" }, text: { en: "Prepaid options are shown at checkout", ur: "پیشگی ادائیگی کے طریقے چیک آؤٹ پر دکھائے جاتے ہیں" } },
          { icon: "Truck", title: { en: "Nationwide delivery", ur: "ملک بھر میں ڈیلیوری" }, text: { en: "2–4 working days, in rigid boxes", ur: "2 سے 4 ورکنگ دن، مضبوط ڈبوں میں" } },
        ],
      },
      // the three departments; each card lists its sub-categories from the live category tree
      collections: {
        eyebrow: { en: "Shop by category", ur: "زمرہ کے لحاظ سے" },
        title: { en: "What are you looking for?", ur: "آپ کیا ڈھونڈ رہے ہیں؟" },
        items: [
          { title: { en: "Swords", ur: "تلواریں" }, subtitle: { en: "Katanas, talwars, shamshirs and longswords", ur: "کٹانا، تلوار، شمشیر اور لانگ سورڈ" }, image: "", href: "/shop/c/swords" },
          { title: { en: "Knives", ur: "چاقو" }, subtitle: { en: "Damascus kitchen, hunting and pocket knives", ur: "دمشقی کچن، شکاری اور جیبی چاقو" }, image: "", href: "/shop/c/knives" },
          { title: { en: "Accessories", ur: "لوازمات" }, subtitle: { en: "Sheaths, stands, sharpening and gift boxes", ur: "غلاف، اسٹینڈ، دھار اور گفٹ باکس" }, image: "", href: "/shop/c/accessories" },
        ],
      },
      featuredProducts: {
        eyebrow: { en: "Bestsellers", ur: "بیسٹ سیلرز" },
        title: { en: "Most loved by our buyers", ur: "خریداروں کی سب سے پسندیدہ" },
        cta: { label: { en: "View all products", ur: "تمام مصنوعات" }, href: "/shop" },
      },
      craft: {
        eyebrow: { en: "From fire to finish", ur: "آگ سے فنشنگ تک" },
        title: { en: "How a blade is made", ur: "بلیڈ کیسے بنتا ہے" },
        body: {
          en: "Every blade starts as a bar of steel in our coal forge. It is drawn out under the hammer, hardened, ground and polished by hand, then fitted and checked by the smith who made it.",
          ur: "ہر بلیڈ ہماری کوئلے کی بھٹی میں اسٹیل کی ایک سلاخ سے شروع ہوتا ہے۔ اسے ہتھوڑے سے پھیلایا، سخت کیا، ہاتھ سے گھسا اور پالش کیا جاتا ہے، پھر اسے بنانے والا کاریگر ہی فٹنگ کر کے جانچتا ہے۔",
        },
        images: [
          "https://images.unsplash.com/photo-1766940973188-598a6bd59ad6?w=1000&q=80&auto=format&fit=crop",
          "https://images.unsplash.com/photo-1777621285361-c99fc0b82adc?w=1000&q=80&auto=format&fit=crop",
          "https://images.unsplash.com/photo-1758069982992-43c569adac63?w=1000&q=80&auto=format&fit=crop",
        ],
        steps: [
          { title: { en: "Forging", ur: "ڈھلائی" }, text: { en: "Steel is heated in the coal forge and drawn out under the hammer.", ur: "اسٹیل کوئلے کی بھٹی میں گرم کر کے ہتھوڑے سے پھیلایا جاتا ہے۔" } },
          { title: { en: "Folding", ur: "تہیں" }, text: { en: "Damascus billets are folded and forge-welded into about 200 layers.", ur: "دمشقی اسٹیل کو فولڈ کر کے تقریباً 200 تہوں میں جوڑا جاتا ہے۔" } },
          { title: { en: "Hardening", ur: "سختی" }, text: { en: "Quenched and tempered (clay-tempered for katanas) for a hard edge and a tough spine.", ur: "ٹھنڈا کر کے ٹیمپر کیا جاتا ہے (کٹانا مٹی سے)، تاکہ دھار سخت اور پشت مضبوط رہے۔" } },
          { title: { en: "Grinding", ur: "گھسائی" }, text: { en: "Bevels are ground by hand and polished through finer and finer stones.", ur: "دھار ہاتھ سے گھسی جاتی ہے اور باریک سے باریک پتھروں پر پالش ہوتی ہے۔" } },
          { title: { en: "Fitting", ur: "فٹنگ" }, text: { en: "Handle, guard and sheath are fitted and every blade is checked before boxing.", ur: "دستہ، گارڈ اور غلاف لگا کر ہر بلیڈ ڈبے میں رکھنے سے پہلے جانچا جاتا ہے۔" } },
        ],
      },
      // gift boxes & engraving band (band photo: two boxed nakiri knives, not a product's main photo)
      banner: {
        eyebrow: { en: "Gifts", ur: "تحائف" },
        title: { en: "Engraved gifts for Eid and weddings", ur: "عید اور شادیوں کے لیے کندہ تحائف" },
        text: {
          en: "Boxed Damascus knives and blades engraved with a name or a date. Engraved pieces still leave the workshop within 2 days.",
          ur: "ڈبوں میں دمشقی چاقو اور نام یا تاریخ کے ساتھ کندہ بلیڈ۔ کندہ اشیاء بھی 2 دن میں ورکشاپ سے روانہ ہو جاتی ہیں۔",
        },
        cta: { label: { en: "Shop gift boxes", ur: "گفٹ باکس دیکھیں" }, href: "/shop/c/gift-boxes-engraving" },
        image: "https://images.unsplash.com/photo-1778049869184-bb8f17ac62c3?w=1200&q=80&auto=format&fit=crop",
        align: "right",
      },
      about: {
        eyebrow: { en: "Our forge", ur: "ہماری بھٹی" },
        title: { en: "Three generations of bladesmiths", ur: "بلیڈ سازوں کی تین نسلیں" },
        body: {
          en: "Our workshop in Wazirabad has forged knives and swords for three generations. Every blade is shaped, heat-treated and finished by hand, then checked for balance and edge before it leaves. Visit the showroom, or talk to the smiths on WhatsApp.",
          ur: "وزیرآباد میں ہماری ورکشاپ تین نسلوں سے چاقو اور تلواریں ڈھال رہی ہے۔ ہر بلیڈ ہاتھ سے بنایا، سخت کیا اور فنش کیا جاتا ہے، پھر روانگی سے پہلے توازن اور دھار جانچی جاتی ہے۔ شوروم آئیں، یا واٹس ایپ پر کاریگروں سے بات کریں۔",
        },
        // a hammer on glowing steel (the first photo, a shop display case, also showed firearms)
        image: "https://images.unsplash.com/photo-1716469801932-3b1b5494615c?w=1200&q=80&auto=format&fit=crop",
        highlights: [
          { text: { en: "Hand-forged in Wazirabad", ur: "وزیرآباد میں ہاتھ سے ڈھلے" }, icon: "Hammer" },
          { text: { en: "Honest specs on every blade", ur: "ہر بلیڈ کی درست تفصیل" }, icon: "Ruler" },
          { text: { en: "WhatsApp help 7 days a week", ur: "ہفتے کے 7 دن واٹس ایپ پر مدد" }, icon: "MessageCircle" },
        ],
        cta: { label: { en: "Visit the showroom", ur: "شوروم آئیں" }, href: "/contact" },
      },
      // The generic "500+ Products" contradicted a hand-forged catalogue; the forge's own figures echo the about copy
      // ("three generations"), and the Urdu labels say what is counted ("ریٹنگ" alone did not).
      stats: {
        items: [
          { value: "3", label: { en: "Generations at the forge", ur: "نسلوں سے بھٹی پر" } },
          { value: "10,000+", label: { en: "Blades delivered", ur: "بلیڈ ڈیلیور کیے" } },
          { value: "120+", label: { en: "Cities served", ur: "شہروں تک ترسیل" } },
          { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } },
        ],
      },
      testimonials: {
        eyebrow: { en: "Reviews", ur: "جائزے" },
        title: { en: "From our customers", ur: "ہمارے گاہکوں کی رائے" },
      },
      faq: {
        eyebrow: { en: "Before you order", ur: "آرڈر سے پہلے" },
        title: { en: "Payment, delivery and care", ur: "ادائیگی، ڈیلیوری اور دیکھ بھال" },
      },
      cta: {
        title: { en: "Have a blade in mind?", ur: "کوئی بلیڈ ذہن میں ہے؟" },
        text: {
          en: "Send us a photo or a sketch on WhatsApp. The smiths reply within the hour during workshop hours.",
          ur: "واٹس ایپ پر تصویر یا خاکہ بھیجیں۔ ورکشاپ کے اوقات میں کاریگر ایک گھنٹے میں جواب دیتے ہیں۔",
        },
        cta: { label: { en: "WhatsApp the forge", ur: "واٹس ایپ کریں" }, href: "whatsapp" },
        image: "https://images.unsplash.com/photo-1747238748512-a4d0f8fc49f3?w=1600&q=80&auto=format&fit=crop",
      },
      footer: {
        about: { en: "Hand-forged swords and knives from Wazirabad, delivered across Pakistan.", ur: "وزیرآباد کی ہاتھ سے ڈھلی تلواریں اور چاقو، پورے پاکستان میں ڈیلیوری۔" },
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "Swords", ur: "تلواریں" }, href: "/shop/c/swords" },
              { label: { en: "Knives", ur: "چاقو" }, href: "/shop/c/knives" },
              { label: { en: "Accessories", ur: "لوازمات" }, href: "/shop/c/accessories" },
              { label: { en: "Made to order", ur: "آرڈر پر تیار" }, href: "/shop?mto=1" },
            ],
          },
          {
            title: { en: "The forge", ur: "بھٹی" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Dark theme with antique gold", "Department cards with sub-categories", "One product row per department", "Ratings and key facts on product cards"],
    demo: { name: "Damascus Forge Wazirabad", city: "Wazirabad" },
  },
  {
    id: "blades-02",
    category: "blades",
    name: "Steelcraft Heritage",
    tagline: "Museum-like, light, collectors",
    description: "Light parchment background, serif typography and gallery-style product presentation for swords, collectibles and replicas.",
    style: ["light", "heritage", "gallery"],
    theme: theme({ primary: "#7f1d1d", primaryFg: "#fff", secondary: "#1c1917", accent: "#a16207", accentFg: "#fff", bg: "#faf7f2", fg: "#1c1917", muted: "#f0ebe1", mutedFg: "#6d665b", border: "#e2dacb", heading: "EB Garamond", body: "Source Sans 3", radius: "none", dark: "#1c1917" }),
    brief: {
      header: "Parchment header, centered serif logo with small crest icon, nav below.",
      hero: "Museum plaque style: centered headline, sword image on neutral plinth, two CTAs.",
      signature: "Products presented as 'exhibits' with catalogue numbers; craft section as two-column essay with images.",
      layout: "Square corners, thin rules, catalogue feel, maroon accents.",
    },
    // A collectors' sword house: the blades pack copy ("Blades with a soul", sort-view tiles, generic e-commerce
    // features) was word for word the same as blades-01's forge workshop and did not speak to collectors.
    overrides: {
      hero: {
        title: { en: "Swords with a story", ur: "تاریخ سنبھالے تلواریں" },
        subtitle: {
          en: "Katanas, Mughal talwars and Damascus collectibles, hand-forged in Wazirabad and catalogued piece by piece. Shipped securely across Pakistan and worldwide.",
          ur: "کٹانا، مغل طرز تلواریں اور دمشقی نوادرات، وزیرآباد میں ہاتھ سے ڈھالے گئے اور ایک ایک کر کے فہرست میں درج۔ پاکستان اور دنیا بھر میں محفوظ شپنگ۔",
        },
        // the second CTA points at the craft essay, the template's signature section
        secondaryCta: { label: { en: "Read about the craft", ur: "ہنر کے بارے میں پڑھیں" }, href: "/#craft" },
        // brief: "sword image on neutral plinth". Pinned katana on a display stand (the demo filler gave a dark
        // blacksmith-at-the-forge photo, which now sits in the craft essay)
        image: "https://images.unsplash.com/photo-1671015522549-e7aa41ded44f?w=1600&q=80&auto=format&fit=crop",
        badges: [
          { text: { en: "Worldwide shipping", ur: "دنیا بھر میں شپنگ" }, icon: "Globe" },
          { text: { en: "Cash on delivery in Pakistan", ur: "پاکستان میں کیش آن ڈیلیوری" }, icon: "Banknote" },
        ],
      },
      // the store's real categories (slugs damascus / swords / outdoor) as catalogue galleries, not sort views
      collections: {
        eyebrow: { en: "The galleries", ur: "گیلریاں" },
        title: { en: "Browse by gallery", ur: "گیلری کے لحاظ سے دیکھیں" },
        items: [
          // pinned katana hilts: the filler repeated the "Handmade Katana" card photo shown just below in Featured exhibits
          { title: { en: "Swords & katanas", ur: "تلواریں اور کٹانا" }, subtitle: { en: "Talwars, katanas & scimitars", ur: "تلوار، کٹانا اور شمشیر" }, image: "https://images.unsplash.com/photo-1779167326651-474a62cecc82?w=1200&q=80&auto=format&fit=crop", href: "/shop/c/swords" },
          { title: { en: "Damascus knives", ur: "دمشقی چاقو" }, subtitle: { en: "Pattern-welded steel", ur: "تہہ دار دمشقی اسٹیل" }, image: "", href: "/shop/c/damascus" },
          { title: { en: "Hunting & outdoor", ur: "شکاری اور آؤٹ ڈور" }, subtitle: { en: "Bowie, hunting & camp blades", ur: "بووی، شکاری اور کیمپنگ بلیڈ" }, image: "", href: "/shop/c/outdoor" },
        ],
      },
      featuredProducts: {
        eyebrow: { en: "The collection", ur: "کلیکشن" },
        title: { en: "Featured exhibits", ur: "نمایاں نمونے" },
        cta: { label: { en: "View the full catalogue", ur: "پورا کیٹلاگ دیکھیں" }, href: "/shop" },
      },
      banner: {
        eyebrow: { en: "Collector's pick", ur: "کلیکٹر کا انتخاب" },
        title: { en: "Swords for the display wall", ur: "دیوار پر سجانے کے لیے تلواریں" },
        text: {
          en: "Mughal talwars, katanas and scimitar replicas, each finished by hand and shipped in a protective box, with cash on delivery across Pakistan.",
          ur: "مغل طرز تلواریں، کٹانا اور شمشیر کی نقول، ہر ایک ہاتھ سے فنش کی گئی اور حفاظتی ڈبے میں روانہ، پاکستان بھر میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        cta: { label: { en: "See the swords", ur: "تلواریں دیکھیں" }, href: "/shop/c/swords" },
        // pinned talwar hilt (the hero now has the katana-on-stand photo this banner used to get)
        image: "https://images.unsplash.com/photo-1542403764-c26462c4697e?w=1200&q=80&auto=format&fit=crop",
      },
      // forge photos for the craft essay: the filler gave product card photos (the wall-sword-set and scimitar cards
      // repeated right above it in Featured exhibits). Workshop first: it is the wide lead plate of the 3-photo grid.
      craft: {
        images: [
          "https://images.unsplash.com/photo-1775403909624-1d598d64648f?w=1200&q=80&auto=format&fit=crop",
          "https://images.unsplash.com/photo-1716469801932-3b1b5494615c?w=1200&q=80&auto=format&fit=crop",
          "https://images.unsplash.com/photo-1766940973188-598a6bd59ad6?w=1200&q=80&auto=format&fit=crop",
        ],
      },
      // what a collector asks before buying a blade online, instead of the generic "Fast delivery / Guaranteed quality"
      features: {
        eyebrow: { en: "For collectors", ur: "کلیکٹرز کے لیے" },
        title: { en: "Why collectors buy from us", ur: "کلیکٹرز ہم سے کیوں خریدتے ہیں" },
        items: [
          { icon: "ShieldCheck", title: { en: "Honestly described", ur: "سچی تفصیل" }, text: { en: "Every piece is listed with its steel, length and finish.", ur: "ہر نمونے کا اسٹیل، لمبائی اور فنش صاف لکھا ہوتا ہے۔" } },
          { icon: "PackageCheck", title: { en: "Packed for the journey", ur: "سفر کے لیے محفوظ پیکنگ" }, text: { en: "Boxed so the edge and scabbard arrive safe.", ur: "ڈبے میں پیک تاکہ دھار اور نیام محفوظ پہنچیں۔" } },
          { icon: "Globe", title: { en: "Worldwide shipping", ur: "دنیا بھر میں شپنگ" }, text: { en: "Delivered across Pakistan and to collectors abroad.", ur: "پاکستان بھر اور بیرون ملک کلیکٹرز تک ڈیلیوری۔" } },
          { icon: "Banknote", title: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, text: { en: "Pay when it arrives, anywhere in Pakistan.", ur: "پاکستان میں کہیں بھی، سامان ملنے پر ادائیگی کریں۔" } },
        ],
      },
      // numbers a small heritage workshop can stand behind (the default "500+ Products" on a 12-piece catalogue was not)
      stats: {
        items: [
          { value: "3", label: { en: "Generations at the forge", ur: "نسلوں سے بھٹی پر" } },
          { value: "2,000+", label: { en: "Pieces delivered", ur: "نمونے پہنچائے" } },
          { value: "20+", label: { en: "Countries shipped to", ur: "ممالک تک شپنگ" } },
          { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } },
        ],
      },
      // a collector's enquiry instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Looking for a particular piece?", ur: "کسی خاص نمونے کی تلاش ہے؟" },
        text: {
          en: "WhatsApp us a photo or a description and we will tell you what is in stock, or what we can forge to order.",
          ur: "ہمیں تصویر یا تفصیل واٹس ایپ کریں، ہم بتائیں گے کہ کیا دستیاب ہے یا آرڈر پر کیا ڈھالا جا سکتا ہے۔",
        },
      },
      // store footer: the galleries, and "/#about" so the About link also works from inner pages
      footer: {
        columns: [
          {
            title: { en: "Galleries", ur: "گیلریاں" },
            links: [
              { label: { en: "Swords & katanas", ur: "تلواریں اور کٹانا" }, href: "/shop/c/swords" },
              { label: { en: "Damascus knives", ur: "دمشقی چاقو" }, href: "/shop/c/damascus" },
              { label: { en: "New arrivals", ur: "نئی آمد" }, href: "/shop?sort=newest" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Centred masthead logo", "Products presented as catalogued exhibits", "Two-column craft essay with images"],
    demo: { name: "Steelcraft Heritage", city: "Wazirabad" },
    businessType: { en: "Swords & Collectible Blades", ur: "تلواریں اور نوادراتی بلیڈ" },
  },
  {
    id: "blades-03",
    category: "blades",
    name: "Edge Outdoors",
    tagline: "Rugged outdoor & hunting knives",
    description: "Olive and blaze-orange, rugged type and gear-store layout for hunting, camping and tactical knives.",
    style: ["rugged", "outdoor", "bold"],
    theme: theme({ primary: "#b93d0b", primaryFg: "#fff", secondary: "#1f2a1c", accent: "#84cc16", accentFg: "#1f2a1c", bg: "#f7f7f2", fg: "#1f2a1c", muted: "#e9ebe2", mutedFg: "#5f6b58", border: "#d9ddd0", heading: "Barlow Condensed", body: "Barlow", radius: "sm", dark: "#1f2a1c" }),
    brief: {
      header: "Olive header, condensed uppercase nav, orange 'Shop' button.",
      hero: "Outdoor photo hero with topographic-line overlay (CSS), headline in condensed caps, spec badges.",
      signature: "Product cards with blade length / steel / weight micro-specs row; features as icon list in olive.",
      layout: "Gear-store grid, sharp corners, orange CTAs, dark olive footer.",
    },
    overrides: {
      // outdoor-knife store in Sialkot (the pack eyebrow said "Hand-forged in Wazirabad")
      // spec-style badges from the brief ("spec badges") instead of the generic COD / nationwide pair
      hero: {
        eyebrow: { en: "Field-tested in Sialkot", ur: "سیالکوٹ میں آزمودہ" },
        // brief: "outdoor photo hero". Pinned trekkers below snow peaks: the demo filler gave a dark forge-sparks
        // shot, and its category pool also holds swords and chef knives (sports-04 already uses the tent-camp photo)
        image: "https://images.unsplash.com/photo-1551632811-561732d1e306?w=1600&q=80&auto=format&fit=crop",
        // outdoor headline instead of the pack's "swords and collectibles… Worldwide shipping" line
        title: { en: "Built for the wild", ur: "جنگل اور پہاڑوں کے لیے تیار" },
        subtitle: {
          en: "Hunting, camping and bushcraft knives with full-tang steel and leather sheaths. Cash on delivery across Pakistan.",
          ur: "فل ٹینگ اسٹیل اور چمڑے کے غلاف والے شکاری، کیمپنگ اور بش کرافٹ چاقو۔ پاکستان بھر میں کیش آن ڈیلیوری۔",
        },
        badges: [
          { text: { en: "Full-tang builds", ur: "فل ٹینگ ساخت" }, icon: "Layers" },
          { text: { en: "Leather sheath included", ur: "چمڑے کا غلاف شامل" }, icon: "Shield" },
          { text: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, icon: "Banknote" },
        ],
      },
      // "Shop by category" showed sort views (New arrivals / Best sellers / Sale) with kitchen-knife and katana photos;
      // the gear-store grid now opens the store's real categories (seed slugs outdoor / folding / damascus). The
      // "hunt / outdoor / tactical / field" words also steer the demo seed to hunting-knife photos.
      collections: {
        eyebrow: { en: "Gear room", ur: "گیئر روم" },
        title: { en: "Shop by category", ur: "زمرہ کے لحاظ سے خریداری" },
        items: [
          { title: { en: "Hunting & outdoor", ur: "شکاری اور آؤٹ ڈور" }, subtitle: { en: "Fixed blades for the field", ur: "میدان کے لیے فکسڈ بلیڈ" }, image: "", href: "/shop/c/outdoor" },
          { title: { en: "Folding & tactical", ur: "فولڈنگ اور ٹیکٹیکل" }, subtitle: { en: "Pocket knives that lock firm", ur: "مضبوط لاک والے جیبی چاقو" }, image: "", href: "/shop/c/folding" },
          { title: { en: "Damascus field knives", ur: "دمشقی فیلڈ چاقو" }, subtitle: { en: "Skinners and hunters in pattern steel", ur: "دمشقی اسٹیل کے اسکنر اور ہنٹر" }, image: "", href: "/shop/c/damascus" },
        ],
      },
      // the blades pack's "Forged the traditional way… master craftsmen… rosewood, bone or brass fittings" is the
      // heritage-forge story; this store sells field knives, so the stencil-numbered steps follow a field test
      craft: {
        eyebrow: { en: "Field notes", ur: "میدان کی ڈائری" },
        title: { en: "From steel to sheath", ur: "اسٹیل سے غلاف تک" },
        body: {
          en: "No knife leaves our Sialkot workshop until it has been sharpened, balanced and carried on a trail.",
          ur: "ہماری سیالکوٹ ورکشاپ سے کوئی چاقو اس وقت تک نہیں نکلتا جب تک وہ تیز، متوازن اور کسی ٹریک پر آزمایا نہ جا چکا ہو۔",
        },
        // pinned "steel" then "trail" portraits (the template shows two side by side): the demo filler gave a katana
        // in the grass and a sword shop rack
        images: [
          "https://images.unsplash.com/photo-1716469801932-3b1b5494615c?w=1200&q=80&auto=format&fit=crop",
          "https://images.unsplash.com/photo-1586022045497-31fcf76fa6cc?w=1200&q=80&auto=format&fit=crop",
        ],
        steps: [
          { title: { en: "Steel & grind", ur: "اسٹیل اور گرائنڈ" }, text: { en: "D2, 1095 carbon or Damascus steel, ground full-tang for strength.", ur: "ڈی 2، 1095 کاربن یا دمشقی اسٹیل، مضبوطی کے لیے فل ٹینگ گرائنڈ۔" } },
          { title: { en: "Edge & balance", ur: "دھار اور توازن" }, text: { en: "Hand-sharpened and balanced at the guard for a safe grip.", ur: "ہاتھ سے تیز کیا گیا، محفوظ گرفت کے لیے گارڈ پر متوازن۔" } },
          { title: { en: "Sheath & field test", ur: "غلاف اور فیلڈ ٹیسٹ" }, text: { en: "Fitted with a stitched leather sheath and tested on wood and rope.", ur: "سلے ہوئے چمڑے کے غلاف کے ساتھ، لکڑی اور رسی پر آزمایا گیا۔" } },
        ],
      },
      // outdoor reasons instead of the generic "Fast delivery / Guaranteed quality" list
      features: {
        eyebrow: { en: "Why Edge", ur: "ایج کیوں" },
        title: { en: "Gear you can trust on the trail", ur: "ٹریک پر بھروسے کے قابل سامان" },
        items: [
          { icon: "ShieldCheck", title: { en: "Field-tested blades", ur: "آزمودہ بلیڈ" }, text: { en: "Every knife is sharpened and tested before it ships.", ur: "ہر چاقو بھیجنے سے پہلے تیز اور آزمایا جاتا ہے۔" } },
          { icon: "Truck", title: { en: "Delivered nationwide", ur: "ملک بھر میں ڈیلیوری" }, text: { en: "From Sialkot to Skardu in 2–4 working days.", ur: "سیالکوٹ سے اسکردو تک 2 سے 4 کاروباری دنوں میں۔" } },
          { icon: "Banknote", title: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, text: { en: "Pay when your order arrives. No card needed.", ur: "آرڈر ملنے پر ادائیگی کریں۔ کارڈ کی ضرورت نہیں۔" } },
          { icon: "Headset", title: { en: "Advice on WhatsApp", ur: "واٹس ایپ پر مشورہ" }, text: { en: "Ask us about steel, sheaths and knife care, 7 days a week.", ur: "اسٹیل، غلاف اور چاقو کی دیکھ بھال کے بارے میں ہفتے کے 7 دن پوچھیں۔" } },
        ],
      },
      // numbers an outdoor-knife workshop can stand behind (the section default claimed "500+ Products" on a small range)
      stats: {
        items: [
          { value: "3,000+", label: { en: "Hunters & trekkers served", ur: "شکاری اور ٹریکرز" } },
          { value: "15", label: { en: "Years in Sialkot", ur: "سال سیالکوٹ میں" } },
          { value: "100%", label: { en: "Field-tested blades", ur: "آزمودہ بلیڈ" } },
          { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } },
        ],
      },
      // outdoor copy instead of the pack's clothing banner ("Eid collection is here… fresh styles")
      banner: {
        eyebrow: { en: "Trail season", ur: "ٹریکنگ کا موسم" },
        title: { en: "Gear up for the hills", ur: "پہاڑوں کے لیے تیار ہو جائیں" },
        text: {
          en: "Hunting knives, camp axes and leather sheaths built for Swat, Hunza and the Kaghan trails, with cash on delivery anywhere in Pakistan.",
          ur: "سوات، ہنزہ اور کاغان کے راستوں کے لیے شکاری چاقو، کیمپنگ کلہاڑیاں اور چمڑے کے غلاف، پاکستان بھر میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        cta: { label: { en: "Shop outdoor gear", ur: "آؤٹ ڈور سامان دیکھیں" }, href: "/shop" },
        // pinned Hunza valley for "Swat, Hunza and the Kaghan trails" (the filler gave a chef-knife set with a carving fork)
        image: "https://images.unsplash.com/photo-1514558427911-8e293bebf18c?w=1200&q=80&auto=format&fit=crop",
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "Edge Outdoors started in a Sialkot workshop making knives for local hunters and trekkers. Every blade is sharpened, balanced and field-tested before it ships, and we stand behind it with honest after-sales support.",
          ur: "ایج آؤٹ ڈورز نے سیالکوٹ کی ایک ورکشاپ میں مقامی شکاریوں اور ٹریکرز کے لیے چاقو بنانے سے آغاز کیا۔ ہر بلیڈ بھیجنے سے پہلے تیز، متوازن اور میدان میں آزمایا جاتا ہے، اور ہم فروخت کے بعد بھی ایمانداری سے ساتھ دیتے ہیں۔",
        },
        // the blades pack's "Three generations of bladesmiths / Hand-forged in Wazirabad / Worldwide shipping"
        // contradicted the Sialkot outdoor store and its cash-on-delivery-in-Pakistan promise
        title: { en: "Made for hunters and trekkers", ur: "شکاریوں اور ٹریکرز کے لیے" },
        highlights: [
          { text: { en: "Field-tested in Sialkot", ur: "سیالکوٹ میں آزمودہ" }, icon: "Mountain" },
          { text: { en: "Full-tang high-carbon steel", ur: "فل ٹینگ ہائی کاربن اسٹیل" }, icon: "ShieldCheck" },
          { text: { en: "Cash on delivery nationwide", ur: "ملک بھر میں کیش آن ڈیلیوری" }, icon: "Truck" },
        ],
        // pinned knife-maker in an open-air workshop (the filler gave a kitchen chef knife on marble)
        image: "https://images.unsplash.com/photo-1775403909624-1d598d64648f?w=1200&q=80&auto=format&fit=crop",
      },
      // trip-planning CTA instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Planning a trip up north?", ur: "شمال کے سفر کا ارادہ ہے؟" },
        text: {
          en: "WhatsApp us your trip and budget and we will suggest the right knife, sheath and sharpener.",
          ur: "اپنا سفر اور بجٹ واٹس ایپ کریں، ہم آپ کو صحیح چاقو، غلاف اور شارپنر بتائیں گے۔",
        },
        // pinned mountain lake for the trip-up-north band (the filler repeated a product card photo)
        image: "https://images.unsplash.com/photo-1614703185698-5bb9810638af?w=1600&q=80&auto=format&fit=crop",
      },
      // store footer: a Shop column, and "/#about" so the About link also works from inner pages
      footer: {
        // the blades pack tagline ("Hand-forged in Wazirabad… and worldwide") contradicted the Sialkot store
        about: {
          en: "Field-tested hunting, camping and folding knives from Sialkot, with cash on delivery across Pakistan.",
          ur: "سیالکوٹ سے آزمودہ شکاری، کیمپنگ اور فولڈنگ چاقو، پورے پاکستان میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New arrivals", ur: "نئی آمد" }, href: "/shop?sort=newest" },
              { label: { en: "Best sellers", ur: "سب سے زیادہ فروخت" }, href: "/shop?sort=featured" },
              { label: { en: "Sale", ur: "سیل" }, href: "/shop?tags=sale" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Blade length / steel / weight micro-specs on cards", "Olive icon feature list", "Rugged full-bleed hero"],
    demo: { name: "Edge Outdoors", city: "Sialkot" },
    businessType: { en: "Outdoor & Hunting Knives", ur: "آؤٹ ڈور اور شکاری چاقو" },
  },
  {
    id: "blades-04",
    category: "blades",
    name: "Kitchen Steel",
    tagline: "Chef knives, clean and modern",
    description: "Cool grey and steel blue, minimal product focus for chef knives, cleavers and kitchen cutlery sets.",
    style: ["minimal", "modern", "steel"],
    theme: theme({ primary: "#0f766e", primaryFg: "#fff", secondary: "#0f172a", accent: "#94a3b8", accentFg: "#0f172a", bg: "#ffffff", fg: "#0f172a", muted: "#f1f5f9", mutedFg: "#64748b", heading: "Manrope", body: "Manrope", radius: "md", dark: "#0f172a" }),
    brief: {
      header: "White header, thin nav, teal underline, cart right.",
      hero: "Minimal hero: knife on white, headline left, feature chips (Full tang, Hand sharpened).",
      signature: "Comparison-style features grid; craft section shown as 3 vertical cards.",
      layout: "Clean grid, steel-grey accents, teal buttons.",
    },
    overrides: {
      // kitchen-knife copy (the pack hero promised "swords and collectibles… Worldwide shipping")
      hero: {
        // brief: "knife on white". The chef-knife pool is only 5 photos (all product first images), so the
        // filler gave a dark blacksmith-at-the-forge shot. Pinned: a knife block on a white kitchen counter
        // (a set's second gallery photo, never shown on a home card).
        image: "https://images.unsplash.com/photo-1661045063563-2cb5cf28e7d8?w=1600&q=80&auto=format&fit=crop",
        title: { en: "Chef knives, forged to last", ur: "برسوں ساتھ دینے والی شیف چھریاں" },
        subtitle: {
          en: "Chef knives, cleavers and kitchen sets forged in Wazirabad, sharpened by hand and delivered across Pakistan with cash on delivery.",
          ur: "وزیرآباد میں ڈھالی گئی شیف چھریاں، قصائی چھرے اور کچن سیٹ، ہاتھ سے تیز کیے گئے اور پورے پاکستان میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        // the section default "Learn more" said nothing about where it goes (the About block)
        secondaryCta: { label: { en: "Our story", ur: "ہماری کہانی" }, href: "/#about" },
        // the brief's feature chips ("Full tang, Hand sharpened") under the headline
        badges: [
          { text: { en: "Full tang", ur: "فل ٹینگ" }, icon: "Layers" },
          { text: { en: "Hand sharpened", ur: "ہاتھ سے تیز کی گئی" }, icon: "Sparkles" },
          { text: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, icon: "Banknote" },
        ],
      },
      // "Shop by category": the store's three real categories (slugs damascus / sets / care), not sort views.
      // Titles carry "kitchen" / "chef" so the demo seed's topic matcher picks chef-knife photos, not katanas.
      collections: {
        items: [
          // pinned photos: the filler reused the product cards' first images (the "care" tile showed a knife roll, no board)
          { title: { en: "Damascus kitchen knives", ur: "دمشقی کچن چاقو" }, subtitle: { en: "Chef knives, santokus & cleavers", ur: "شیف چاقو، سانتوکو اور کلیور" }, image: "https://images.unsplash.com/photo-1778070798261-0c887a3468e3?w=1200&q=80&auto=format&fit=crop", href: "/shop/c/damascus" },
          { title: { en: "Chef knife sets", ur: "شیف چاقو سیٹ" }, subtitle: { en: "Gift-ready sets & knife rolls", ur: "تحفے کے لیے سیٹ اور نائف رول" }, image: "https://images.unsplash.com/photo-1778049869184-bb8f17ac62c3?w=1200&q=80&auto=format&fit=crop", href: "/shop/c/sets" },
          { title: { en: "Kitchen boards & care", ur: "کچن بورڈ اور دیکھ بھال" }, subtitle: { en: "Chopping boards & serving paddles", ur: "چاپنگ بورڈ اور سرونگ بورڈ" }, image: "https://images.unsplash.com/photo-1690983322345-a848a22bf2f3?w=1200&q=80&auto=format&fit=crop", href: "/shop/c/care" },
        ],
      },
      // kitchen copy instead of the pack's clothing banner ("Eid collection is here… fresh styles")
      banner: {
        eyebrow: { en: "For real kitchens", ur: "اصل کچن کے لیے" },
        title: { en: "Cleavers and sets that stay sharp", ur: "دیر تک تیز رہنے والے چھرے اور سیٹ" },
        // only what the store sells (Damascus cleaver, slicing knife, 3/5-piece sets); it promised boning knives and
        // sharpening steels, which are not in the catalogue
        text: {
          en: "Heavy Damascus cleavers, long slicing knives and complete chef sets, hand-honed in Wazirabad for home cooks and busy restaurant kitchens.",
          ur: "بھاری دمشقی چھرے، لمبی سلائسنگ چھریاں اور مکمل شیف سیٹ، وزیرآباد میں ہاتھ سے تیز کیے گئے، گھریلو اور ریسٹورنٹ کچن دونوں کے لیے۔",
        },
        // the shop search lands on the cleaver and the set with a cleaver (it opened the whole shop before)
        cta: { label: { en: "Shop cleavers", ur: "چھرے دیکھیں" }, href: "/shop?q=cleaver" },
        // the filler repeated the first product card's marble photo here
        image: "https://images.unsplash.com/photo-1778050035291-b5c7cd519a13?w=1600&q=80&auto=format&fit=crop",
      },
      // craft cards: the 5-photo chef-knife pool ran out, so steps 2 and 3 got a katana rack and an outdoor folding knife
      craft: {
        images: [
          "https://images.unsplash.com/photo-1777621285361-c99fc0b82adc?w=1200&q=80&auto=format&fit=crop",
          "https://images.unsplash.com/photo-1766940973188-598a6bd59ad6?w=1200&q=80&auto=format&fit=crop",
          "https://images.unsplash.com/photo-1690368675879-73bf1fb404d0?w=1200&q=80&auto=format&fit=crop",
        ],
      },
      // kitchen-store numbers instead of the pack's generic "500+ Products / 120+ Cities"
      stats: {
        items: [
          { value: "8,000+", label: { en: "Home & restaurant kitchens", ur: "گھریلو اور ریسٹورنٹ کچن" } },
          { value: "3", label: { en: "Generations of bladesmiths", ur: "نسلوں سے چھری سازی" } },
          { value: "100%", label: { en: "Edges checked by hand", ur: "ہاتھ سے جانچی گئی دھار" } },
          { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } },
        ],
      },
      // closing CTA in the store's voice (pack default: "Ready to get started?")
      cta: {
        title: { en: "Not sure which knife to choose?", ur: "کون سی چھری لیں، فیصلہ مشکل ہے؟" },
        text: {
          en: "Tell us what you cook on WhatsApp and we will suggest the right blade, length and set.",
          ur: "واٹس ایپ پر بتائیں آپ کیا پکاتے ہیں، ہم صحیح بلیڈ، لمبائی اور سیٹ تجویز کریں گے۔",
        },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "Kitchen Steel grew out of a family cutlery workshop in Wazirabad. We make chef knives and cleavers for home cooks and restaurant kitchens, check every edge by hand before it ships, and stand behind every blade with honest after-sales support.",
          ur: "کچن اسٹیل وزیرآباد کی ایک خاندانی چھری سازی ورکشاپ سے شروع ہوا۔ ہم گھریلو باورچیوں اور ریسٹورنٹ کچنز کے لیے شیف چھریاں اور چھرے بناتے ہیں، ہر دھار بھیجنے سے پہلے ہاتھ سے جانچتے ہیں، اور فروخت کے بعد بھی ایمانداری سے ساتھ دیتے ہیں۔",
        },
        // the pack's third highlight was "Worldwide shipping"; this store sells across Pakistan with COD
        highlights: [
          { text: { en: "Hand-forged in Wazirabad", ur: "وزیرآباد میں ہاتھ سے ڈھالے گئے" }, icon: "Hammer" },
          { text: { en: "Genuine Damascus & high-carbon steel", ur: "اصلی دمشقی اور ہائی کاربن اسٹیل" }, icon: "ShieldCheck" },
          { text: { en: "Cash on delivery across Pakistan", ur: "پورے پاکستان میں کیش آن ڈیلیوری" }, icon: "Truck" },
        ],
      },
      // store footer: a Shop column, and "/#about" so the About link also works from inner pages
      footer: {
        // the blades pack tagline ends "…and worldwide"; this store sells across Pakistan with COD
        about: {
          en: "Chef knives and cleavers hand-forged in Wazirabad, with cash on delivery across Pakistan.",
          ur: "وزیرآباد میں ہاتھ سے ڈھالی گئی شیف چھریاں اور چھرے، پورے پاکستان میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New arrivals", ur: "نئی آمد" }, href: "/shop?sort=newest" },
              { label: { en: "Best sellers", ur: "سب سے زیادہ فروخت" }, href: "/shop?sort=featured" },
              { label: { en: "Damascus knives", ur: "دمشقی چاقو" }, href: "/shop/c/damascus" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Comparison-style features grid", "3 vertical craft cards", "Clean knife-on-white hero with chips"],
    demo: { name: "Kitchen Steel", city: "Wazirabad" },
    businessType: { en: "Chef Knives", ur: "شیف چاقو" },
  },

  /* ───────── SPORTS (5) ───────── */
  {
    id: "sports-01",
    category: "sports",
    name: "Pitch Pro",
    tagline: "Cricket-first sports store",
    description: "Green-and-white cricket energy, bat-and-ball hero and category tiles for cricket, football and fitness gear.",
    style: ["sporty", "cricket", "bold"],
    theme: theme({ primary: "#15803d", primaryFg: "#fff", secondary: "#052e16", accent: "#facc15", accentFg: "#052e16", bg: "#ffffff", fg: "#052e16", muted: "#f0fdf4", mutedFg: "#4b5f52", heading: "Rubik", body: "Rubik", radius: "md", dark: "#052e16" }),
    brief: {
      header: "Green header, white bold nav, yellow cart.",
      hero: "Big action photo hero with headline in heavy Rubik, category quick-links (Cricket, Football, Fitness).",
      signature: "Brands strip with logos; 'Top picks' horizontal scroller.",
      layout: "Energetic, green bands, yellow CTAs, angled dividers.",
    },
    overrides: {
      // cricket-first hero (brief: bat-and-ball action photo). The demo image filler has no cricket topic and gave a football.
      // The sports pack subtitle says "and sportswear", which this store does not sell (Cricket / Football / Fitness only).
      hero: {
        image: "https://images.unsplash.com/photo-1593341646782-e0b495cff86d?w=1600&q=80&auto=format&fit=crop",
        subtitle: { en: "Cricket, football and fitness gear from Sialkot's finest makers and global brands.", ur: "سیالکوٹ کے بہترین کاریگروں اور عالمی برانڈز کا کرکٹ، فٹبال اور فٹنس کا سامان۔" },
      },
      // category tiles for cricket, football and fitness (the template description), instead of New arrivals / Best sellers / Sale under a "Shop by category" heading.
      // Tile photos are not any product's main photo (the Hard Ball and Dumbbell cards sit right below in Top picks).
      collections: {
        eyebrow: { en: "Browse", ur: "دیکھیں" },
        title: { en: "Shop by sport", ur: "کھیل کے لحاظ سے خریداری" },
        items: [
          { title: { en: "Cricket", ur: "کرکٹ" }, subtitle: { en: "Bats, balls & pads", ur: "بیٹ، گیندیں اور پیڈز" }, image: "https://images.unsplash.com/photo-1785906359814-d4c467499076?w=900&q=80&auto=format&fit=crop", href: "/shop/c/cricket" },
          { title: { en: "Football", ur: "فٹبال" }, subtitle: { en: "Match balls & kits", ur: "میچ بال اور کٹس" }, image: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=900&q=80&auto=format&fit=crop", href: "/shop/c/football" },
          { title: { en: "Fitness", ur: "فٹنس" }, subtitle: { en: "Home gym gear", ur: "گھریلو جم کا سامان" }, image: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=900&q=80&auto=format&fit=crop", href: "/shop/c/fitness" },
        ],
      },
      featuredProducts: { eyebrow: { en: "Featured gear", ur: "نمایاں سامان" }, title: { en: "Top picks this season", ur: "اس سیزن کے بہترین انتخاب" } },
      // sports copy instead of the fashion default ("Eid collection is here"); pinned photos because the filler matched
      // nothing cricket-specific and showed a cricket batsman on the Football tile and a deadlift on the cricket banner
      banner: {
        eyebrow: { en: "Cricket season", ur: "کرکٹ سیزن" },
        title: { en: "Kit up for the new season", ur: "نئے سیزن کے لیے مکمل کٹ" },
        text: { en: "English willow bats, hard balls, pads and gloves, tested by club players and delivered anywhere in Pakistan with cash on delivery.", ur: "انگلش ولو بیٹ، ہارڈ بال، پیڈز اور گلوز، کلب کھلاڑیوں کے آزمودہ، پورے پاکستان میں کیش آن ڈیلیوری کے ساتھ۔" },
        cta: { label: { en: "Shop cricket gear", ur: "کرکٹ کا سامان خریدیں" }, href: "/shop/c/cricket" },
        // a match-day batsman; the earlier photo was the English Willow Bat's main photo, the first Top picks card
        image: "https://images.unsplash.com/photo-1785906359458-a03460ad7073?w=1600&q=80&auto=format&fit=crop",
      },
      // store-specific closing band instead of the generic "Ready to get started?"; photo pinned (a player choosing a bat)
      cta: {
        title: { en: "Not sure which bat or ball to pick?", ur: "کون سا بیٹ یا گیند لیں، طے نہیں کر پا رہے؟" },
        text: { en: "Tell us your level and budget on WhatsApp. We help you choose the right bat weight, ball or football size before you order.", ur: "واٹس ایپ پر اپنا لیول اور بجٹ بتائیں۔ آرڈر سے پہلے ہم صحیح وزن کا بیٹ، گیند یا فٹبال کا سائز چننے میں مدد کرتے ہیں۔" },
        cta: { label: { en: "Ask on WhatsApp", ur: "واٹس ایپ پر پوچھیں" }, href: "whatsapp" },
        image: "https://images.unsplash.com/photo-1593766821405-f605e0f9535f?w=1600&q=80&auto=format&fit=crop",
      },
      // real starter copy instead of the generic "Tell your story…" instruction. The photo is pinned to a cricket ball
      // (the story is bats and balls); the filler gave the Training Footballs product photo.
      about: {
        image: "https://images.unsplash.com/photo-1602151831496-60a6c9520b52?w=1200&q=80&auto=format&fit=crop",
        body: {
          en: "We started in Sialkot, the home of Pakistan's sports makers, supplying bats and balls to local clubs. Today we stock cricket, football and fitness gear from local workshops and trusted global brands, all checked before dispatch.",
          ur: "ہم نے سیالکوٹ سے آغاز کیا، جو پاکستان کے کھیلوں کے سامان کا گھر ہے، اور مقامی کلبوں کو بیٹ اور گیندیں فراہم کیں۔ آج ہمارے پاس مقامی ورکشاپس اور معتبر عالمی برانڈز کا کرکٹ، فٹبال اور فٹنس کا سامان موجود ہے، ہر چیز بھیجنے سے پہلے جانچی جاتی ہے۔",
        },
      },
      // brands strip is the template's signature: names render as text until the owner uploads logos. Cricket, football
      // and fitness brands only (Forward: the Sialkot football maker; Yonex is badminton, which this store does not sell).
      brands: { title: { en: "Brands we stock", ur: "ہمارے برانڈز" }, logos: [{ name: "CA Sports", image: "" }, { name: "MB Malik", image: "" }, { name: "Ihsan", image: "" }, { name: "Gray-Nicolls", image: "" }, { name: "Kookaburra", image: "" }, { name: "Adidas", image: "" }, { name: "Puma", image: "" }, { name: "Forward", image: "" }] },
      // store footer: a Shop column, and "/#about" so the About link also works from inner pages
      footer: {
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New arrivals", ur: "نئی آمد" }, href: "/shop?sort=newest" },
              { label: { en: "Best sellers", ur: "سب سے زیادہ فروخت" }, href: "/shop?sort=featured" },
              { label: { en: "Sale", ur: "سیل" }, href: "/shop?tags=sale" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Cricket-first hero with category nav", "Brands logo strip", "'Top picks' horizontal scroller"],
    demo: { name: "Pitch Pro Sports", city: "Sialkot" },
  },
  {
    id: "sports-02",
    category: "sports",
    name: "IronWorks",
    tagline: "Fitness equipment, dark & heavy",
    description: "Charcoal and red for gym equipment and fitness stores: dumbbells, racks, supplements.",
    style: ["dark", "fitness", "heavy"],
    // SEO label: the default title read "… Fitness Store — Sports Store, Lahore" (the category label)
    businessType: { en: "Gym & Fitness Equipment", ur: "جم اور فٹنس کا سامان" },
    // primary #dc2626 (was #ef4444): white button / chip / badge labels reach 4.8:1 (3.8:1 before); small red text
    // on the near-black page uses the template's lighter ink (RED_INK in src/templates/sports/02/index.tsx)
    theme: theme({ primary: "#dc2626", primaryFg: "#fff", secondary: "#f5f5f5", secondaryFg: "#0a0a0a", accent: "#fbbf24", accentFg: "#0a0a0a", bg: "#0f0f0f", fg: "#f5f5f5", muted: "#1a1a1a", mutedFg: "#a3a3a3", card: "#161616", border: "#2a2a2a", heading: "Anton", body: "Inter", radius: "sm", dark: "#000000" }),
    brief: {
      header: "Black header, Anton logo, red underline nav.",
      hero: "Dark gym photo, red diagonal stripe, huge headline, stats row under hero.",
      signature: "Product cards with weight/size chips; features as red-numbered list.",
      layout: "Dark, aggressive, red accents, big type.",
    },
    overrides: {
      // fitness-equipment copy instead of the sports pack default ("Gear up for every game / cricket, football… from Sialkot")
      hero: {
        eyebrow: { en: "Train heavy", ur: "بھرپور ٹریننگ" },
        title: { en: "Build your home gym", ur: "اپنا ہوم جم بنائیں" },
        subtitle: {
          en: "Dumbbells, plates, racks, benches and cardio machines for home and commercial gyms, delivered and installed across Pakistan with cash on delivery.",
          ur: "گھریلو اور کمرشل جم کے لیے ڈمبلز، پلیٹس، ریک، بینچ اور کارڈیو مشینیں، پورے پاکستان میں کیش آن ڈیلیوری اور انسٹالیشن کے ساتھ۔",
        },
        // a home-gym corner (rack, bench, dumbbells) pinned: the seed filled the hero with cricket tape balls on grass
        image: "https://images.unsplash.com/photo-1558611848-73f7eb4001a1?w=1600&q=80&auto=format&fit=crop",
      },
      // gym-equipment offer instead of the pack's cricket "Get match-ready" season sale
      banner: {
        eyebrow: { en: "Home gym deal", ur: "ہوم جم ڈیل" },
        title: { en: "Complete home gym packages", ur: "مکمل ہوم جم پیکجز" },
        text: {
          en: "Rack, bench, barbell and plates in one bundle, sized to your room and budget. Free delivery and setup in Lahore.",
          ur: "ریک، بینچ، باربیل اور پلیٹس ایک پیکج میں، آپ کے کمرے اور بجٹ کے مطابق۔ لاہور میں مفت ڈیلیوری اور سیٹ اپ۔",
        },
        cta: { label: { en: "Shop equipment", ur: "سامان دیکھیں" }, href: "/shop" },
        // a power rack with a loaded barbell pinned: the seed fell back to the sports pool and showed a football on grass
        image: "https://images.unsplash.com/photo-1580261450046-d0a30080dc9b?w=1200&q=80&auto=format&fit=crop",
      },
      // gym-equipment store story instead of the pack's "Direct from Sialkot makers" cricket/football copy.
      // It must not name the demo brand: these are the section defaults every new store on this template starts with.
      about: {
        title: { en: "Equipment built for heavy use", ur: "بھاری استعمال کے لیے بنا سامان" },
        body: {
          en: "We started in Lahore supplying plates and dumbbells to local gyms. Today we equip home gyms, commercial gyms and clubs with tested strength and cardio equipment, and our team helps you plan the right setup for your space.",
          ur: "ہمارا آغاز لاہور میں مقامی جموں کو پلیٹس اور ڈمبلز فراہم کرنے سے ہوا۔ آج ہم ہوم جم، کمرشل جم اور کلبوں کو آزمودہ اسٹرینتھ اور کارڈیو سامان فراہم کرتے ہیں، اور ہماری ٹیم آپ کی جگہ کے مطابق صحیح سیٹ اپ پلان کرنے میں مدد کرتی ہے۔",
        },
        highlights: [
          { text: { en: "Commercial-grade steel", ur: "کمرشل گریڈ اسٹیل" }, icon: "ShieldCheck" },
          { text: { en: "Free setup in Lahore", ur: "لاہور میں مفت سیٹ اپ" }, icon: "Wrench" },
          { text: { en: "Cash on delivery nationwide", ur: "ملک بھر میں کیش آن ڈیلیوری" }, icon: "Truck" },
        ],
        // a dark commercial gym floor (dumbbell racks, benches) pinned: the seed gave this store story a football photo
        image: "https://images.unsplash.com/photo-1637666062717-1c6bcfa4a4df?w=1200&q=80&auto=format&fit=crop",
      },
      // the sports pack tagline ("Match-quality gear from Sialkot makers…") does not fit a Lahore gym-equipment store
      footer: {
        about: {
          en: "Strength and cardio equipment for home and commercial gyms, delivered across Pakistan with cash on delivery.",
          ur: "گھریلو اور کمرشل جم کے لیے اسٹرینتھ اور کارڈیو سامان، پورے پاکستان میں کیش آن ڈیلیوری کے ساتھ۔",
        },
      },
      // equipment categories (the demo catalogue's strength / cardio / accessories) instead of New / Best / Sale:
      // the seed filled the pack's "Sale" tile with a cricket-ball photo, so the photos are pinned to gym shots
      collections: {
        eyebrow: { en: "Browse", ur: "دیکھیں" },
        title: { en: "Shop by category", ur: "زمرہ کے لحاظ سے خریداری" },
        items: [
          { title: { en: "Strength", ur: "اسٹرینتھ" }, subtitle: { en: "Dumbbells, plates & bars", ur: "ڈمبلز، پلیٹس اور باربیل" }, image: "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=900&q=80&auto=format&fit=crop", href: "/shop/c/strength" },
          { title: { en: "Cardio", ur: "کارڈیو" }, subtitle: { en: "Bikes, ropes & trainers", ur: "بائیکس، رسیاں اور ٹرینرز" }, image: "https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=900&q=80&auto=format&fit=crop", href: "/shop/c/cardio" },
          { title: { en: "Mats & accessories", ur: "میٹس اور لوازمات" }, subtitle: { en: "Exercise & yoga mats", ur: "ورزش اور یوگا میٹس" }, image: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=900&q=80&auto=format&fit=crop", href: "/shop/c/accessories" },
        ],
      },
      // gym-setup CTA instead of the generic "Ready to get started?" (the seed gave it a cricket photo)
      cta: {
        title: { en: "Not sure which setup fits?", ur: "کون سا سیٹ اپ مناسب ہے؟" },
        text: { en: "Send us your room size and budget on WhatsApp. We will suggest the right equipment within minutes.", ur: "اپنے کمرے کا سائز اور بجٹ واٹس ایپ پر بھیجیں۔ ہم چند منٹ میں صحیح سامان تجویز کریں گے۔" },
        cta: { label: { en: "WhatsApp us", ur: "واٹس ایپ کریں" }, href: "whatsapp" },
        image: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=1600&q=80&auto=format&fit=crop",
      },
      // fitness brands instead of the pack's cricket/football makers
      brands: { title: { en: "Brands we stock", ur: "ہمارے برانڈز" }, logos: [{ name: "Reebok", image: "" }, { name: "Life Fitness", image: "" }, { name: "Technogym", image: "" }, { name: "Kettler", image: "" }, { name: "ProForm", image: "" }, { name: "Everlast", image: "" }] },
      // no fixed home meta description: it named "IronWorks Fitness Store, Lahore", which every new store on this
      // template would inherit. Left empty, site-seo builds it from the store's own name and the gym hero subtitle.
    },
    features: ["Dark heavy-metal hero", "Weight/size chips on product cards", "Red-numbered features list"],
    demo: { name: "IronWorks Fitness Store", city: "Lahore" },
  },
  {
    id: "sports-03",
    category: "sports",
    name: "Active Kids",
    tagline: "Kids sports & school gear, friendly",
    description: "Bright blue and orange, rounded and friendly for kids' sportswear, school sports kits and academies.",
    style: ["friendly", "bright", "kids"],
    // WCAG AA: white on sky #0284c7 was 4.10:1 (nav, primary buttons, blue bubbles, banner) and navy #0c4a6e on the
    // orange accent 4.18:1 (cart pill, promo strip, badges). Primary is the same sky 10% deeper (white 4.89:1, primary
    // text on the pastel band 4.59:1) and the accent text is sky-950 (6.13:1).
    theme: theme({ primary: "#0277b3", primaryFg: "#fff", secondary: "#0c4a6e", accent: "#fb923c", accentFg: "#082f49", bg: "#ffffff", fg: "#0c4a6e", muted: "#f0f9ff", mutedFg: "#5b7a8c", heading: "Baloo 2", body: "Nunito", radius: "xl", dark: "#0c4a6e" }),
    // SEO niche: "Kids' Sports & School Gear" in the default home title and description instead of the category's "Sports Store"
    businessType: { en: "Kids' Sports & School Gear", ur: "بچوں کا اسپورٹس اور اسکول کا سامان" },
    brief: {
      header: "Blue rounded header, playful logo, orange cart pill.",
      hero: "Rounded blob image, bouncy headline, three colourful badges.",
      signature: "Collections as circular icons; testimonials as speech bubbles.",
      layout: "Rounded, bright, alternating pastel bands.",
    },
    overrides: {
      // kids' sports copy instead of the adult "Gear up for every game / Sialkot's finest makers" pack default
      hero: {
        eyebrow: { en: "Play, learn, grow", ur: "کھیلو، سیکھو، بڑھو" },
        title: { en: "Sports gear for little champions", ur: "ننھے چیمپئنز کے لیے کھیلوں کا سامان" },
        subtitle: { en: "School sports kits, kids' sportswear and junior bats, balls and rackets in sizes for ages 4 to 14, delivered with cash on delivery.", ur: "اسکول اسپورٹس کٹس، بچوں کے اسپورٹس ویئر اور جونیئر بیٹ، گیندیں اور ریکٹس، 4 سے 14 سال کی عمر کے سائز میں، کیش آن ڈیلیوری کے ساتھ۔" },
        // the brief's three colourful badges (the default set has two); a size exchange is the parents' main worry
        badges: [
          { text: { en: "Cash on Delivery", ur: "کیش آن ڈیلیوری" }, icon: "BadgeCheck" },
          { text: { en: "Nationwide Delivery", ur: "ملک بھر میں ڈیلیوری" }, icon: "Truck" },
          { text: { en: "Easy Size Exchange", ur: "سائز کی آسان تبدیلی" }, icon: "RefreshCw" },
        ],
      },
      // the store's own categories under "Shop by sport" instead of the generic New arrivals / Best sellers / Sale tiles
      // (whose "Up to 40% off" promised a sale the store does not run); four tiles fill a desktop row and a 2x2 on phones.
      // Images stay empty so the demo filler picks kids' photos, except the Cricket tile (pinned below).
      collections: {
        eyebrow: { en: "Browse", ur: "دیکھیں" },
        title: { en: "Shop by sport", ur: "کھیل کے لحاظ سے خریداری" },
        items: [
          // pinned: the kids' cricket photos go to the hero, banner and about first, so the filler gave this tile footballs
          { title: { en: "Cricket", ur: "کرکٹ" }, subtitle: { en: "Junior bats & tape balls", ur: "جونیئر بیٹ اور ٹیپ بال" }, image: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=800&q=80&auto=format&fit=crop", href: "/shop/c/cricket" },
          { title: { en: "Football & Games", ur: "فٹبال اور کھیل" }, subtitle: { en: "Balls in kids' sizes", ur: "بچوں کے سائز کی گیندیں" }, image: "", href: "/shop/c/games" },
          { title: { en: "School Sports", ur: "اسکول اسپورٹس" }, subtitle: { en: "PE kits, rackets & swim sets", ur: "پی ای کٹس، ریکٹس اور سوئمنگ سیٹ" }, image: "", href: "/shop/c/school" },
          { title: { en: "New arrivals", ur: "نئی آمد" }, subtitle: { en: "Just landed", ur: "ابھی آئے" }, image: "", href: "/shop?sort=newest" },
        ],
      },
      // kids' store numbers instead of the generic "500+ Products / Cities served" (the demo stocks a focused range)
      stats: {
        items: [
          { value: "8,000+", label: { en: "Happy families", ur: "خوش گھرانے" } },
          { value: "60+", label: { en: "Schools & academies", ur: "اسکول اور اکیڈمیاں" } },
          { value: "100+", label: { en: "Cities delivered to", ur: "شہروں میں ڈیلیوری" } },
          { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } },
        ],
      },
      // back-to-school sports copy instead of the fashion default ("Eid collection is here")
      banner: {
        eyebrow: { en: "Back to school", ur: "اسکول کی تیاری" },
        title: { en: "Sports day kits, sorted", ur: "اسپورٹس ڈے کی کٹس، تیار" },
        text: { en: "PE uniforms, trainers, junior cricket and football sets for every class. Order for the whole team and save on bulk.", ur: "ہر کلاس کے لیے پی ای یونیفارم، جوتے، جونیئر کرکٹ اور فٹبال سیٹ۔ پوری ٹیم کے لیے آرڈر کریں اور بلک پر بچت کریں۔" },
        cta: { label: { en: "Shop school sports", ur: "اسکول اسپورٹس دیکھیں" }, href: "/shop" },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "Active Kids started in Islamabad when two parents could not find proper junior sports gear in the right sizes. Today we supply families, schools and academies with kids' kits, shoes and equipment that are safe, sized right and built to last a season of play.",
          ur: "ایکٹو کڈز کا آغاز اسلام آباد میں ہوا جب دو والدین کو صحیح سائز میں بچوں کا معیاری کھیلوں کا سامان نہیں ملا۔ آج ہم گھرانوں، اسکولوں اور اکیڈمیوں کو بچوں کی کٹس، جوتے اور سامان فراہم کرتے ہیں جو محفوظ، صحیح سائز کا اور پورے سیزن چلنے والا ہو۔",
        },
        // kids' title and highlights instead of the adult sports pack ("Gear from the home of sports goods / Direct from Sialkot makers"),
        // which contradicted the Islamabad parents' story above
        title: { en: "Made for small hands and growing feet", ur: "ننھے ہاتھوں اور بڑھتے قدموں کے لیے" },
        highlights: [
          { text: { en: "Sized for ages 4 to 14", ur: "4 سے 14 سال کی عمر کے سائز" }, icon: "Ruler" },
          { text: { en: "School and academy orders", ur: "اسکول اور اکیڈمی کے آرڈر" }, icon: "School" },
          { text: { en: "Easy size exchange", ur: "سائز کی آسان تبدیلی" }, icon: "RefreshCw" },
        ],
      },
      // kids' closing banner instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Not sure which size to pick?", ur: "سائز کے بارے میں یقین نہیں؟" },
        text: {
          en: "Send us your child's age and height on WhatsApp and we'll suggest the right bat, ball or kit size before you order.",
          ur: "بچے کی عمر اور قد واٹس ایپ پر بھیجیں، آرڈر سے پہلے ہم صحیح بیٹ، گیند یا کٹ کا سائز بتا دیں گے۔",
        },
      },
      // logo bubbles render brand names as text until the owner uploads logos (the default list is empty, so the strip never showed)
      brands: { title: { en: "Brands we stock", ur: "ہمارے برانڈز" }, logos: [{ name: "CA Sports", image: "" }, { name: "Nivia", image: "" }, { name: "Yonex", image: "" }, { name: "Adidas Kids", image: "" }, { name: "Puma", image: "" }, { name: "Decathlon", image: "" }] },
      // store footer: a kids' tagline, a Shop column, and "/#about" so the About link also works from inner pages
      footer: {
        about: { en: "Kids' sports gear and school kits from Islamabad, delivered across Pakistan.", ur: "اسلام آباد سے بچوں کا کھیلوں کا سامان اور اسکول کٹس، پورے پاکستان میں ڈیلیوری۔" },
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New arrivals", ur: "نئی آمد" }, href: "/shop?sort=newest" },
              { label: { en: "Best sellers", ur: "سب سے زیادہ فروخت" }, href: "/shop?sort=featured" },
              { label: { en: "All products", ur: "تمام مصنوعات" }, href: "/shop" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Circular icon collections", "Speech-bubble testimonials", "Bright blob-shaped banner"],
    demo: { name: "Active Kids", city: "Islamabad" },
  },
  {
    id: "sports-04",
    category: "sports",
    name: "Summit Gear",
    tagline: "Outdoor, trekking & camping",
    description: "Forest green and sand for trekking, camping and northern-areas outdoor gear stores.",
    style: ["outdoor", "earthy", "adventure"],
    // accentFg is the stone ink, not white: white on the #d97706 amber is 3.2:1 (promo strip, sale badges, banner tag,
    // "WhatsApp us" button, cart count); the ink is 5.5:1
    theme: theme({ primary: "#166534", primaryFg: "#fff", secondary: "#1c1917", accent: "#d97706", accentFg: "#1c1917", bg: "#fbfaf6", fg: "#1c1917", muted: "#f0eee6", mutedFg: "#6b675e", border: "#e2dfd3", heading: "Bricolage Grotesque", body: "Inter", radius: "md", dark: "#1c1917" }),
    brief: {
      header: "Sand header, green logo, nav with mountain icon accent.",
      hero: "Mountain photo hero with gradient, headline, 'Gear checklist' CTA.",
      signature: "Collections as wide landscape tiles; features with trail icons.",
      layout: "Earthy, wide imagery, green CTAs.",
    },
    overrides: {
      // outdoor copy instead of the sports pack default ("Play harder / Gear up for every game")
      hero: {
        // the store sells trekking and camping gear only (no "Play" / "the weekend game" / "sports gear"); cash on
        // delivery is the first tick below, so the subtitle does not repeat it
        eyebrow: { en: "Trek · Camp · Explore", ur: "ٹریک · کیمپ · سیر" },
        title: { en: "Gear up for every trail", ur: "ہر راستے کے لیے تیار ہو جائیں" },
        subtitle: {
          en: "Trekking boots, tents, backpacks and camping gear for trips up north, picked by people who trek themselves.",
          ur: "شمالی علاقوں کے سفر کے لیے ٹریکنگ بوٹس، خیمے، بیگ اور کیمپنگ کا سامان، جسے خود ٹریکنگ کرنے والوں نے چنا ہے۔",
        },
        // the brief's "Gear checklist" CTA; the trekking-season banner offers the free packing checklist
        secondaryCta: { label: { en: "Gear checklist", ur: "سامان کی چیک لسٹ" }, href: "/#banner" },
        // the hero's gear tick-list: trekking promises in sentence case instead of the Title Case "Cash on Delivery /
        // Nationwide Delivery" defaults (a 2 x 2 list fills the column the two generic ticks left half empty)
        badges: [
          { text: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, icon: "Banknote" },
          { text: { en: "Delivery up to Gilgit & Skardu", ur: "گلگت اور اسکردو تک ڈیلیوری" }, icon: "Truck" },
          { text: { en: "Trail-tested gear", ur: "راستوں پر آزمودہ سامان" }, icon: "Mountain" },
          { text: { en: "Free packing checklist", ur: "مفت پیکنگ چیک لسٹ" }, icon: "ClipboardList" },
        ],
      },
      // trekking-season copy instead of the fashion default ("Eid collection is here")
      banner: {
        eyebrow: { en: "Trekking season", ur: "ٹریکنگ کا موسم" },
        title: { en: "Ready for the northern trails", ur: "شمالی راستوں کے لیے تیار" },
        text: {
          en: "Tents, sleeping bags, backpacks and trekking poles for Hunza, Naran and Fairy Meadows trips. Ask us on WhatsApp for a free packing checklist.",
          ur: "ہنزہ، ناران اور فیری میڈوز کے سفر کے لیے خیمے، سلیپنگ بیگ، بیگ اور ٹریکنگ پولز۔ مفت پیکنگ چیک لسٹ کے لیے ہمیں واٹس ایپ کریں۔",
        },
        cta: { label: { en: "Shop trekking gear", ur: "ٹریکنگ کا سامان دیکھیں" }, href: "/shop" },
        // pinned Hunza valley road: the seed gave the banner the dome-tent product photo, shown twice on the home page
        image: "https://images.unsplash.com/photo-1514558427911-8e293bebf18c?w=1200&q=80&auto=format&fit=crop",
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "Summit Gear started in Islamabad as a small shop for trekkers heading north. Today we stock tested tents, sleeping bags, backpacks and trekking boots, and we help every customer pack right for the trip.",
          ur: "سمٹ گیئر کا آغاز اسلام آباد میں شمال جانے والے ٹریکرز کے لیے ایک چھوٹی دکان سے ہوا۔ آج ہم آزمودہ خیمے، سلیپنگ بیگ، بیگ اور ٹریکنگ بوٹس رکھتے ہیں اور ہر گاہک کو سفر کے لیے صحیح تیاری میں مدد دیتے ہیں۔",
        },
        // the sports pack title/highlights ("home of sports goods", "Direct from Sialkot makers") contradicted this Islamabad outdoor store
        title: { en: "Outfitting trekkers since day one", ur: "پہلے دن سے ٹریکرز کا ساتھی" },
        highlights: [
          { text: { en: "Trail-tested gear", ur: "راستوں پر آزمودہ سامان" }, icon: "Mountain" },
          { text: { en: "Genuine brands", ur: "اصل برانڈز" }, icon: "ShieldCheck" },
          { text: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, icon: "Banknote" },
        ],
      },
      // outdoor reasons instead of the generic "Why customers choose us / Fast delivery / Guaranteed quality"
      features: {
        title: { en: "Why trekkers shop with us", ur: "ٹریکرز ہم سے کیوں خریدتے ہیں" },
        items: [
          { icon: "Truck", title: { en: "Delivery up north", ur: "شمال تک ڈیلیوری" }, text: { en: "Courier to Gilgit, Skardu and Hunza, and to every city in Pakistan.", ur: "گلگت، اسکردو اور ہنزہ سمیت پاکستان کے ہر شہر تک کوریئر۔" } },
          { icon: "BadgeCheck", title: { en: "Checked before dispatch", ur: "بھیجنے سے پہلے جانچ" }, text: { en: "Every tent is pitched and every zip tested before it ships.", ur: "ہر خیمہ لگا کر اور ہر زپ آزما کر بھیجا جاتا ہے۔" } },
          { icon: "Banknote", title: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, text: { en: "Pay when your order arrives. No card needed.", ur: "آرڈر ملنے پر ادائیگی کریں۔ کارڈ کی ضرورت نہیں۔" } },
          { icon: "Headset", title: { en: "Advice from trekkers", ur: "ٹریکرز کا مشورہ" }, text: { en: "Our team treks the north and answers on WhatsApp, 7 days a week.", ur: "ہماری ٹیم خود شمال میں ٹریک کرتی ہے اور ہفتے کے 7 دن واٹس ایپ پر جواب دیتی ہے۔" } },
        ],
      },
      // real store categories instead of New arrivals / Best sellers / "Sale — up to 40% off" (the demo's deepest discount is 14%)
      // Pinned tile photos: the seed gave Camping a lone hiker, Trekking the dome tent's hover photo (a night sky at
      // the tile's wide crop) and Accessories a lake. Now: a lit tent and headlamp at night, trekkers on a mountain
      // trail, and a flat lay of trek gear.
      collections: {
        items: [
          { title: { en: "Camping", ur: "کیمپنگ" }, subtitle: { en: "Tents, sleeping bags & stoves", ur: "خیمے، سلیپنگ بیگ اور چولہے" }, image: "https://images.unsplash.com/photo-1515444744559-7be63e1600de?w=1200&q=80&auto=format&fit=crop", href: "/shop/c/camping" },
          { title: { en: "Trekking", ur: "ٹریکنگ" }, subtitle: { en: "Boots, backpacks & poles", ur: "جوتے، بیگ اور پولز" }, image: "https://images.unsplash.com/photo-1551632811-561732d1e306?w=1200&q=80&auto=format&fit=crop", href: "/shop/c/trekking" },
          { title: { en: "Accessories", ur: "لوازمات" }, subtitle: { en: "Headlamps, bottles & first aid", ur: "ہیڈ لیمپ، بوتلیں اور فرسٹ ایڈ" }, image: "https://images.unsplash.com/photo-1485809052957-5113b0ff51af?w=1200&q=80&auto=format&fit=crop", href: "/shop/c/accessories" },
        ],
      },
      // closing band about trip planning instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Planning a trip up north?", ur: "شمال کے سفر کا ارادہ ہے؟" },
        text: { en: "Tell us your route and dates on WhatsApp and we will suggest the right tent, bag and layers.", ur: "اپنا راستہ اور تاریخیں واٹس ایپ پر بتائیں، ہم صحیح خیمہ، بیگ اور کپڑے تجویز کریں گے۔" },
        // pinned northern-valley camp: the sports photo pool gave this trip-planning band a cricket ball on grass
        image: "https://images.unsplash.com/photo-1624087267589-41ea77e28b1a?w=1600&q=80&auto=format&fit=crop",
      },
      // outdoor-store figures instead of the generic "500+ Products / Cities served"
      stats: {
        items: [
          { value: "8,000+", label: { en: "Trekkers outfitted", ur: "ٹریکرز کو سامان دیا" } },
          { value: "25+", label: { en: "Outdoor brands", ur: "آؤٹ ڈور برانڈز" } },
          { value: "120+", label: { en: "Cities delivered to", ur: "شہروں میں ڈیلیوری" } },
          { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } },
        ],
      },
      // the default brand list is empty, so the marquee never rendered; names show as text until logos are uploaded
      brands: { title: { en: "Brands we stock", ur: "ہمارے برانڈز" }, logos: [{ name: "Quechua", image: "" }, { name: "Coleman", image: "" }, { name: "Columbia", image: "" }, { name: "Deuter", image: "" }, { name: "Salomon", image: "" }, { name: "Naturehike", image: "" }] },
      // store footer: a Shop column (one link column left a wide empty gap), and "/#about" so About works on inner pages
      footer: {
        // the sports pack tagline ("Match-quality gear from Sialkot makers") contradicted this Islamabad trekking store
        about: {
          en: "Trekking, camping and outdoor gear from Islamabad, delivered across Pakistan with cash on delivery.",
          ur: "اسلام آباد سے ٹریکنگ، کیمپنگ اور آؤٹ ڈور سامان، پورے پاکستان میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New arrivals", ur: "نئی آمد" }, href: "/shop?sort=newest" },
              { label: { en: "Best sellers", ur: "سب سے زیادہ فروخت" }, href: "/shop?sort=featured" },
              { label: { en: "All products", ur: "تمام مصنوعات" }, href: "/shop" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    // SEO niche: "Outdoor & Trekking Store" in the default home title and description instead of the category's "Sports Store"
    businessType: { en: "Outdoor & Trekking Store", ur: "آؤٹ ڈور اور ٹریکنگ اسٹور" },
    features: ["Wide landscape collection tiles", "Trail-icon features", "Outdoor hero with gear tick-list"],
    demo: { name: "Summit Gear", city: "Islamabad" },
  },
  {
    id: "sports-05",
    category: "sports",
    name: "Court Club",
    tagline: "Racket sports & team kits, clean",
    description: "Navy and neon yellow, clean grid for badminton, tennis, padel and team-kit customization stores.",
    style: ["clean", "modern", "team"],
    theme: theme({ primary: "#1e3a8a", primaryFg: "#fff", secondary: "#0f172a", accent: "#d9f99d", accentFg: "#0f172a", bg: "#ffffff", fg: "#0f172a", muted: "#f1f5f9", mutedFg: "#64748b", heading: "Archivo", body: "Archivo", radius: "lg", dark: "#0f172a" }),
    brief: {
      header: "White header, navy nav, neon 'Team kits' button.",
      hero: "Split hero with neon accent shape behind image; headline + two CTAs.",
      signature: "Banner pitched as 'Custom team kits' with lead CTA; brands strip.",
      layout: "Clean, navy/neon, rounded-lg cards.",
    },
    overrides: {
      // racket-sports and team-kit copy instead of the generic sports pack ("Gear up for every game … Sialkot")
      hero: {
        eyebrow: { en: "Rackets · Courts · Teams", ur: "ریکٹ · کورٹ · ٹیمیں" },
        title: { en: "Gear up for every match", ur: "ہر میچ کے لیے تیار ہو جائیں" },
        subtitle: {
          en: "Badminton, tennis and padel rackets, court shoes and custom team kits, delivered across Pakistan with cash on delivery.",
          ur: "بیڈمنٹن، ٹینس اور پیڈل ریکٹس، کورٹ شوز اور کسٹم ٹیم کٹس، پورے پاکستان میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        secondaryCta: { label: { en: "Custom team kits", ur: "کسٹم ٹیم کٹس" }, href: "/#banner" },
        // racket-store promises in sentence case instead of the Title Case "Cash on Delivery / Nationwide Delivery"
        // defaults (the subtitle right above already says nationwide cash on delivery)
        badges: [
          { text: { en: "Same-day stringing", ur: "اسی دن اسٹرنگنگ" }, icon: "Wrench" },
          { text: { en: "Bulk team kits", ur: "بلک ٹیم کٹس" }, icon: "Shirt" },
          { text: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, icon: "Banknote" },
        ],
      },
      // the store's own categories instead of the generic New arrivals / Best sellers / Sale tiles (clothing photos)
      collections: {
        items: [
          { title: { en: "Badminton", ur: "بیڈمنٹن" }, subtitle: { en: "Rackets, shuttles & grips", ur: "ریکٹس، شٹل کاکس اور گرپس" }, image: "", href: "/shop/c/badminton" },
          // pinned tennis racket and ball (not a product photo): the topic fill gave this tile a badminton racket and shuttles
          { title: { en: "Tennis & padel", ur: "ٹینس اور پیڈل" }, subtitle: { en: "Rackets, balls & bags", ur: "ریکٹس، بالز اور بیگز" }, image: "https://images.unsplash.com/photo-1617883861744-13b534e3b928?w=1200&q=80&auto=format&fit=crop", href: "/shop/c/tennis" },
          // pinned player in a numbered team kit (face-aware 4:3 crop): the fill gave a plain white T-shirt, which did
          // not read as "team kits" (its two-photo pool is also the banner and product photos)
          { title: { en: "Team kits", ur: "ٹیم کٹس" }, subtitle: { en: "Jerseys, shorts & socks", ur: "جرسیاں، شارٹس اور موزے" }, image: "https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=1200&h=900&q=80&auto=format&fit=crop&crop=faces", href: "/shop/c/team-kits" },
        ],
      },
      // racket-store numbers instead of the pack's "10,000+ Happy customers / 500+ Products" (the demo shop has a dozen items)
      stats: {
        items: [
          { value: "5,000+", label: { en: "Rackets strung", ur: "ریکٹس کی اسٹرنگنگ" } },
          { value: "300+", label: { en: "Teams kitted out", ur: "ٹیموں کی کٹس" } },
          { value: "120+", label: { en: "Cities served", ur: "شہروں میں ڈیلیوری" } },
          { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } },
        ],
      },
      // closing band pitched at teams (the generic "Ready to get started?" said nothing about the store)
      cta: { title: { en: "Kitting out a team?", ur: "ٹیم کے لیے کٹس چاہییں؟" }, text: { en: "Send your club name, colours and numbers on WhatsApp for a free mock-up and quote.", ur: "کلب کا نام، رنگ اور نمبر واٹس ایپ پر بھیجیں، مفت ڈیزائن اور کوٹ حاصل کریں۔" } },
      banner: { eyebrow: { en: "Teams & academies", ur: "ٹیمیں اور اکیڈمیاں" }, title: { en: "Custom team kits & printing", ur: "کسٹم ٹیم کٹس اور پرنٹنگ" }, text: { en: "Jerseys, numbers and logos for your club or school team. Bulk discounts from 15 pieces.", ur: "آپ کے کلب یا اسکول ٹیم کے لیے جرسیاں، نمبر اور لوگو۔ 15 پیس سے بلک ڈسکاؤنٹ۔" }, cta: { label: { en: "Request a quote", ur: "کوٹ حاصل کریں" }, href: "/contact" } },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "Court Club started in Karachi as a racket-stringing counter for club players. Today we stock badminton, tennis and padel gear from trusted brands, and we print jerseys for school, college and corporate teams.",
          ur: "کورٹ کلب کا آغاز کراچی میں کلب کھلاڑیوں کے لیے ریکٹ اسٹرنگنگ کاؤنٹر سے ہوا۔ آج ہم قابلِ اعتماد برانڈز کا بیڈمنٹن، ٹینس اور پیڈل کا سامان رکھتے ہیں اور اسکول، کالج اور کارپوریٹ ٹیموں کے لیے جرسیاں پرنٹ کرتے ہیں۔",
        },
        // racket-store title and highlights instead of the sports pack's "home of sports goods" / "Direct from Sialkot makers"
        title: { en: "From the stringing counter to the court", ur: "اسٹرنگنگ کاؤنٹر سے کورٹ تک" },
        highlights: [
          { text: { en: "Same-day racket stringing", ur: "اسی دن ریکٹ اسٹرنگنگ" }, icon: "Wrench" },
          { text: { en: "Genuine brands", ur: "اصل برانڈز" }, icon: "ShieldCheck" },
          { text: { en: "Cash on delivery nationwide", ur: "ملک بھر میں کیش آن ڈیلیوری" }, icon: "Truck" },
        ],
      },
      // the default brand list is empty, so the brands strip from the brief never rendered; names show as text until logos are uploaded
      brands: { title: { en: "Brands we stock", ur: "ہمارے برانڈز" }, logos: [{ name: "Yonex", image: "" }, { name: "Li-Ning", image: "" }, { name: "Victor", image: "" }, { name: "Wilson", image: "" }, { name: "Head", image: "" }, { name: "Babolat", image: "" }] },
      // store footer: a Shop column (one link column left a wide empty gap), and "/#about" so About works on inner pages.
      // The brand line is the racket store's own, not the sports pack's "gear from Sialkot makers".
      footer: {
        about: {
          en: "Badminton, tennis and padel gear, same-day racket stringing and custom team kits, delivered across Pakistan.",
          ur: "بیڈمنٹن، ٹینس اور پیڈل کا سامان، اسی دن ریکٹ اسٹرنگنگ اور کسٹم ٹیم کٹس، پورے پاکستان میں ڈیلیوری۔",
        },
        columns: [
          {
            title: { en: "Shop", ur: "شاپ" },
            links: [
              { label: { en: "New arrivals", ur: "نئی آمد" }, href: "/shop?sort=newest" },
              { label: { en: "Best sellers", ur: "سب سے زیادہ فروخت" }, href: "/shop?sort=featured" },
              { label: { en: "All products", ur: "تمام مصنوعات" }, href: "/shop" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Team kits", ur: "ٹیم کٹس" }, href: "/#banner" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    // SEO niche: "Racket Sports Store" in the default home title and description instead of the category's "Sports Store"
    businessType: { en: "Racket Sports Store", ur: "ریکٹ اسپورٹس اسٹور" },
    features: ["Custom team-kits lead banner", "Brands strip", "Split hero with neon accent shape"],
    demo: { name: "Court Club", city: "Karachi" },
  },

  /* ───────── ELECTRONICS (3) ───────── */
  {
    id: "electronics-01",
    category: "electronics",
    name: "Voltify",
    tagline: "Modern tech store, blue & clean",
    description: "Clean tech-retail layout with blue accents, spec highlights and brand strip for mobiles, laptops and accessories.",
    style: ["modern", "tech", "clean"],
    theme: theme({ primary: "#2563eb", primaryFg: "#fff", secondary: "#0f172a", accent: "#f59e0b", accentFg: "#0f172a", bg: "#ffffff", fg: "#0f172a", muted: "#f1f5f9", mutedFg: "#64748b", heading: "Plus Jakarta Sans", body: "Inter", radius: "lg", dark: "#0f172a" }),
    brief: {
      header: "Two-tier: top bar with 'Official warranty · COD nationwide', main bar with logo, search, cart; category chips row.",
      hero: "Product slider hero with spec bullets and price-from tag; side tiles for 'Mobiles' and 'Laptops'.",
      signature: "Product cards show 2-3 key specs; brands strip; warranty features block.",
      layout: "Retail grid, blue CTAs, light grey bands.",
    },
    overrides: {
      // The pack tiles are New arrivals / Best sellers / Sale (not categories: the hero tiles and chips list those), so
      // the heading says so. Pinned photos: the seed's topic filler gave all three tiles, and the trade-in banner, solar
      // panels; "Up to 40% off" promised more than the store's discounts.
      collections: {
        eyebrow: { en: "Quick picks", ur: "فوری انتخاب" },
        title: { en: "New, popular and on sale", ur: "نئی، مقبول اور رعایتی اشیاء" },
        items: [
          { title: { en: "New arrivals", ur: "نئی آمد" }, subtitle: { en: "Just landed", ur: "ابھی آئے" }, image: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=800&q=80&auto=format&fit=crop", href: "/shop?sort=newest" },
          { title: { en: "Best sellers", ur: "بیسٹ سیلرز" }, subtitle: { en: "Customer favourites", ur: "گاہکوں کے پسندیدہ" }, image: "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=800&q=80&auto=format&fit=crop", href: "/shop?sort=featured" },
          { title: { en: "Sale", ur: "سیل" }, subtitle: { en: "Limited-time price drops", ur: "محدود وقت کے لیے کم قیمتیں" }, image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&q=80&auto=format&fit=crop", href: "/shop?tags=sale" },
        ],
      },
      banner: { eyebrow: { en: "Upgrade offer", ur: "اپ گریڈ آفر" }, title: { en: "Trade in your old phone", ur: "پرانا فون دیں، نیا لیں" }, text: { en: "Get the best exchange value on your old mobile or laptop against a new PTA-approved device, with official warranty.", ur: "نئے PTA منظور شدہ ڈیوائس کے بدلے اپنے پرانے موبائل یا لیپ ٹاپ کی بہترین قیمت پائیں، آفیشل وارنٹی کے ساتھ۔" }, cta: { label: { en: "Get a trade-in quote", ur: "ٹریڈ اِن قیمت معلوم کریں" }, href: "whatsapp" }, image: "https://images.unsplash.com/photo-1592890288564-76628a30a657?w=1200&q=80&auto=format&fit=crop" },
      // store-specific closing banner instead of the generic "Ready to get started?"
      cta: { title: { en: "Not sure which one to buy?", ur: "سمجھ نہیں آ رہا کون سا لیں؟" }, text: { en: "Send us your budget on WhatsApp and we will suggest the best phones and laptops in stock.", ur: "واٹس ایپ پر اپنا بجٹ بتائیں، ہم اسٹاک میں موجود بہترین فون اور لیپ ٹاپ تجویز کریں گے۔" }, cta: { label: { en: "Ask on WhatsApp", ur: "واٹس ایپ پر پوچھیں" }, href: "whatsapp" } },
      about: { body: { en: "Genuine mobiles, laptops and accessories with official brand warranty. Every device is checked before dispatch and delivered with cash on delivery across Pakistan.", ur: "آفیشل برانڈ وارنٹی کے ساتھ اصلی موبائل، لیپ ٹاپ اور ایکسیسریز۔ ہر ڈیوائس بھیجنے سے پہلے چیک کی جاتی ہے اور پورے پاکستان میں کیش آن ڈیلیوری کے ساتھ پہنچائی جاتی ہے۔" } },
      // the brief's "warranty features block" instead of the generic delivery/quality/COD/WhatsApp cards
      features: {
        eyebrow: { en: "Buy with confidence", ur: "بے فکر خریداری" },
        title: { en: "Warranty you can count on", ur: "وارنٹی جس پر بھروسہ کریں" },
        items: [
          { icon: "ShieldCheck", title: { en: "Official warranty", ur: "آفیشل وارنٹی" }, text: { en: "Brand warranty on every device, with the invoice in the box.", ur: "ہر ڈیوائس پر برانڈ وارنٹی، ڈبے میں رسید کے ساتھ۔" } },
          { icon: "BadgeCheck", title: { en: "PTA approved", ur: "PTA منظور شدہ" }, text: { en: "Genuine, PTA-approved phones only. No refurbished units.", ur: "صرف اصلی، PTA منظور شدہ فون۔ کوئی ری فربشڈ نہیں۔" } },
          { icon: "RefreshCw", title: { en: "7-day exchange", ur: "7 دن میں تبدیلی" }, text: { en: "Unused items can be exchanged within 7 days.", ur: "غیر استعمال شدہ آئٹم 7 دن میں تبدیل کروائیں۔" } },
          { icon: "Banknote", title: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, text: { en: "Check the sealed box, then pay the rider.", ur: "سیل شدہ ڈبہ چیک کریں، پھر رائیڈر کو ادائیگی کریں۔" } },
        ],
      },
    },
    features: ["Key specs on product cards", "Header search bar", "Warranty features block"],
    demo: { name: "Voltify Electronics", city: "Lahore" },
  },
  {
    id: "electronics-02",
    category: "electronics",
    name: "Nightshift",
    tagline: "Gaming & gadgets, dark neon",
    description: "Dark UI with violet/cyan neon glows for gaming PCs, peripherals and gadgets.",
    style: ["dark", "gaming", "neon"],
    // primary #8452f4 (was #8b5cf6): white button text on it reaches AA (4.67:1, was 4.23:1); small violet text on the
    // dark page uses the lighter --t-primary-ink, which primaryInk() derives from it
    theme: theme({ primary: "#8452f4", primaryFg: "#fff", secondary: "#e2e8f0", secondaryFg: "#0b0b12", accent: "#22d3ee", accentFg: "#0b0b12", bg: "#0b0b12", fg: "#e2e8f0", muted: "#151527", mutedFg: "#94a3b8", card: "#12122a", border: "#262646", heading: "Orbitron", body: "Inter", radius: "md", dark: "#06060c" }),
    brief: {
      header: "Dark header with neon gradient bottom border, Orbitron logo.",
      hero: "Dark hero with glowing gradient orbs, product image, neon CTA.",
      signature: "Glow-border product cards; specs as monospace chips.",
      layout: "Dark neon, gradient borders, grid.",
      motion: "Subtle glow pulse on CTA.",
    },
    overrides: {
      // gaming copy instead of the category hero ("Mobiles, laptops and home appliances")
      hero: {
        eyebrow: { en: "Gaming & gadgets", ur: "گیمنگ اور گیجٹس" },
        // ("سیٹ اپ اپ گریڈ" read as a stutter; "next level" is the idiom gamers use in Urdu too)
        title: { en: "Level up your setup", ur: "اپنا گیمنگ سیٹ اپ اگلے لیول پر لے جائیں" },
        // the store's own range (consoles, PCs, monitors, accessories): it sells no gaming laptops
        subtitle: { en: "Consoles, gaming PCs, monitors, headsets and controllers with official warranty and cash on delivery nationwide.", ur: "کنسولز، گیمنگ پی سیز، مانیٹرز، ہیڈسیٹس اور کنٹرولرز، آفیشل وارنٹی اور ملک بھر میں کیش آن ڈیلیوری کے ساتھ۔" },
        primaryCta: { label: { en: "Shop gaming gear", ur: "گیمنگ گیئر دیکھیں" }, href: "/shop" },
      },
      // spotlight on the ready-built PCs: the banner repeated the hero button ("Shop gaming gear" → /shop) and the
      // closing CTA's "tell us your budget" offer
      banner: { eyebrow: { en: "Build your rig", ur: "اپنا سیٹ اپ بنائیں" }, title: { en: "Ready-built gaming PCs", ur: "تیار گیمنگ پی سیز" }, text: { en: "RTX gaming PCs and high-refresh monitors, assembled, cable-managed and stress-tested before dispatch, with official warranty.", ur: "آر ٹی ایکس گیمنگ پی سیز اور ہائی ریفریش مانیٹرز، بھیجنے سے پہلے اسمبل، کیبل مینجمنٹ اور اسٹریس ٹیسٹ شدہ، آفیشل وارنٹی کے ساتھ۔" }, cta: { label: { en: "Shop gaming PCs", ur: "گیمنگ پی سیز دیکھیں" }, href: "/shop/c/pcs" } },
      about: {
        title: { en: "Built by gamers, for gamers", ur: "گیمرز کا اسٹور، گیمرز کے لیے" },
        body: { en: "Gamers ourselves, we stock genuine consoles, gaming PCs and accessories with official warranty. Every item is tested before dispatch and delivered with cash on delivery across Pakistan.", ur: "ہم خود گیمرز ہیں، اس لیے آفیشل وارنٹی کے ساتھ اصلی کنسولز، گیمنگ پی سیز اور ایکسیسریز رکھتے ہیں۔ ہر آئٹم بھیجنے سے پہلے ٹیسٹ کیا جاتا ہے اور پورے پاکستان میں کیش آن ڈیلیوری کے ساتھ پہنچایا جاتا ہے۔" },
        // gaming highlights instead of the category's "PTA-approved phones"
        highlights: [
          { text: { en: "Official warranty", ur: "آفیشل وارنٹی" }, icon: "ShieldCheck" },
          { text: { en: "Tested before dispatch", ur: "بھیجنے سے پہلے ٹیسٹ" }, icon: "BadgeCheck" },
          { text: { en: "Setup help on WhatsApp", ur: "واٹس ایپ پر سیٹ اپ میں مدد" }, icon: "Headset" },
        ],
      },
      // shop by the store's own categories (consoles / PCs / accessories) rather than new / best sellers / sale,
      // whose demo photos were a phone and an office laptop. The PCs and accessories tiles pin their photos (a PC + monitor
      // rig, an RGB keyboard desk; neither is a product photo): the topic fill gave the PCs tile the PS5 product shot and
      // the accessories tile the RTX PC product shot.
      collections: {
        eyebrow: { en: "Browse", ur: "دیکھیں" },
        title: { en: "Shop by category", ur: "زمرہ کے لحاظ سے خریداری" },
        items: [
          { title: { en: "Consoles & controllers", ur: "کنسولز اور کنٹرولرز" }, subtitle: { en: "PlayStation, Xbox, pads", ur: "پلے اسٹیشن، ایکس باکس، پیڈز" }, image: "", href: "/shop/c/consoles" },
          { title: { en: "Gaming PCs & monitors", ur: "گیمنگ پی سی اور مانیٹر" }, subtitle: { en: "Ready-built rigs, high-refresh screens", ur: "تیار گیمنگ رِگز، ہائی ریفریش اسکرینز" }, image: "https://images.unsplash.com/photo-1696710257827-75e2e5954059?w=1200&q=80&auto=format&fit=crop", href: "/shop/c/pcs" },
          { title: { en: "Gaming accessories", ur: "گیمنگ لوازمات" }, subtitle: { en: "Headsets, keyboards, RGB", ur: "ہیڈسیٹس، کی بورڈز، آر جی بی" }, image: "https://images.unsplash.com/photo-1626218174358-7769486c4b79?w=1200&q=80&auto=format&fit=crop", href: "/shop/c/accessories" },
        ],
      },
      // gaming brands instead of the category strip (Samsung, Haier, Dawlance…); "Brands we stock" (as the sports
      // stores say) instead of the default "Trusted by leading brands", which claims these brands vouch for the shop
      brands: { title: { en: "Brands we stock", ur: "ہمارے برانڈز" }, logos: ["PlayStation", "Xbox", "Nintendo", "ASUS ROG", "MSI", "Logitech G", "Razer", "HyperX"].map((name) => ({ name, image: "" })) },
      cta: { title: { en: "Planning a new gaming setup?", ur: "نیا گیمنگ سیٹ اپ بنانا ہے؟" }, text: { en: "Send us your budget on WhatsApp and we will suggest the right console, PC and accessories in stock.", ur: "واٹس ایپ پر اپنا بجٹ بتائیں، ہم اسٹاک میں موجود صحیح کنسول، پی سی اور ایکسیسریز تجویز کریں گے۔" }, cta: { label: { en: "Ask on WhatsApp", ur: "واٹس ایپ پر پوچھیں" }, href: "whatsapp" },
        // pinned: the fill used the "Streamer Desk Bundle" product photo here
        image: "https://images.unsplash.com/photo-1603481588273-2f908a9a7a1b?w=1600&q=80&auto=format&fit=crop" },
      // gaming copy instead of the category's "Genuine tech with official warranty"
      footer: { about: { en: "Consoles, gaming PCs and accessories with official warranty, tested before dispatch and delivered across Pakistan.", ur: "آفیشل وارنٹی کے ساتھ کنسولز، گیمنگ پی سی اور ایکسیسریز، بھیجنے سے پہلے ٹیسٹ شدہ اور پورے پاکستان میں ڈیلیوری۔" } },
    },
    // SEO niche: "Gaming & Gadgets Store" instead of the category's "Electronics Store"
    businessType: { en: "Gaming & Gadgets Store", ur: "گیمنگ اور گیجٹس اسٹور" },
    features: ["Neon glow-border product cards", "Monospace spec chips", "Dark gaming palette"],
    demo: { name: "Nightshift Gaming", city: "Karachi" },
  },
  {
    id: "electronics-03",
    category: "electronics",
    name: "HomeVolt",
    tagline: "Home appliances, trustworthy & warm",
    description: "Warm neutral palette and trust-first layout for home appliances, solar and inverters with installation support.",
    style: ["trust", "warm", "appliances"],
    // accentFg is a deep orange-brown, not white: white on the #f97316 orange is 2.8:1 (promo strip, -% badges, banner
    // tag and "Get a free survey", the WhatsApp CTA); #431407 is 5.6:1 and keeps the bright orange highlights.
    theme: theme({ primary: "#0f766e", primaryFg: "#fff", secondary: "#134e4a", accent: "#f97316", accentFg: "#431407", bg: "#fbfbf9", fg: "#1f2937", muted: "#f0f4f2", mutedFg: "#5f6f6a", heading: "Figtree", body: "Figtree", radius: "lg", dark: "#134e4a" }),
    brief: {
      header: "Cream header, teal logo, phone number prominent, cart.",
      hero: "Split hero with appliance image and 'Installation included' badges; trust row (warranty, COD, service).",
      signature: "Banner as 'Solar & inverter solutions' lead capture; features with service icons.",
      layout: "Warm neutral, teal CTAs, orange highlights.",
    },
    overrides: {
      // appliance copy instead of the category hero ("Latest tech… Mobiles, laptops"); trust row per the brief
      hero: {
        eyebrow: { en: "Home appliances", ur: "گھریلو اپلائنسز" },
        title: { en: "Appliances you can rely on", ur: "اپلائنسز جن پر آپ بھروسا کر سکیں" },
        subtitle: { en: "ACs, fridges, washing machines, inverters and solar with official warranty, home installation and cash on delivery.", ur: "اے سی، فریج، واشنگ مشین، انورٹر اور سولر، آفیشل وارنٹی، گھر پر انسٹالیشن اور کیش آن ڈیلیوری کے ساتھ۔" },
        primaryCta: { label: { en: "Shop appliances", ur: "اپلائنسز دیکھیں" }, href: "/shop" },
        // the installation/service promise instead of a generic "Learn more" to #about
        secondaryCta: { label: { en: "Installation & service", ur: "انسٹالیشن اور سروس" }, href: "/#features" },
        // pinned appliance showroom photo (catalog-pinned photos are kept by the demo seed)
        image: "https://images.unsplash.com/photo-1783700776216-cf661c778151?w=1600&q=80&auto=format&fit=crop",
        badges: [
          { text: { en: "Official warranty", ur: "آفیشل وارنٹی" }, icon: "ShieldCheck" },
          { text: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, icon: "Banknote" },
          { text: { en: "After-sales service", ur: "آفٹر سیلز سروس" }, icon: "Wrench" },
        ],
      },
      banner: { eyebrow: { en: "Power backup", ur: "بجلی کا بیک اپ" }, title: { en: "Solar & inverter packages", ur: "سولر اور انورٹر پیکجز" }, text: { en: "Beat load-shedding with net-metering-ready solar systems. Free site survey anywhere in the city.", ur: "نیٹ میٹرنگ کے لیے تیار سولر سسٹمز کے ساتھ لوڈ شیڈنگ کو شکست دیں۔ شہر میں کہیں بھی مفت سائٹ سروے۔" }, cta: { label: { en: "Get a free survey", ur: "مفت سروے حاصل کریں" }, href: "/contact" },
        // pinned rooftop-solar home (the seeded rainbow photo has a black window-frame wedge in its corner)
        image: "https://images.unsplash.com/photo-1790212763318-bcbbc1831cdd?w=1200&q=80&auto=format&fit=crop" },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        // pinned kitchen with a steel fridge; the seed reused the Double Door fridge product photo here
        image: "https://images.unsplash.com/photo-1649083048428-3d8ed23a3ce0?w=1200&q=80&auto=format&fit=crop",
        body: { en: "A family-run appliance store for fridges, ACs, washing machines, inverters and solar systems. We sell genuine stock with official warranty, install at your home and stay a phone call away for after-sales service.", ur: "فریج، اے سی، واشنگ مشین، انورٹر اور سولر سسٹمز کا ایک خاندانی اسٹور۔ ہم آفیشل وارنٹی کے ساتھ اصلی سامان فروخت کرتے ہیں، گھر پر انسٹالیشن کرتے ہیں اور آفٹر سیلز سروس کے لیے بس ایک فون کال کی دوری پر ہیں۔" },
        // appliance-store title and highlights instead of the category's "Genuine tech" / "PTA-approved phones"
        title: { en: "Your neighbourhood appliance experts", ur: "آپ کے علاقے کے اپلائنس ماہرین" },
        highlights: [
          { text: { en: "Official warranty", ur: "آفیشل وارنٹی" }, icon: "ShieldCheck" },
          { text: { en: "Home installation", ur: "گھر پر انسٹالیشن" }, icon: "Wrench" },
          { text: { en: "After-sales service", ur: "آفٹر سیلز سروس" }, icon: "Headset" },
        ],
      },
      // category tiles that match the store's real categories instead of New arrivals / Best sellers / Sale
      collections: {
        eyebrow: { en: "Browse", ur: "دیکھیں" },
        title: { en: "Shop by category", ur: "زمرے کے لحاظ سے خریداری" },
        // pinned tile photos: the seed fill gave "Washing & kitchen" a solar-field photo and "Solar" a product photo
        items: [
          { title: { en: "Refrigerators", ur: "فریج" }, subtitle: { en: "Inverter & single door", ur: "انورٹر اور سنگل ڈور" }, image: "https://images.unsplash.com/photo-1639405069836-f82aa6dcb900?w=800&q=80&auto=format&fit=crop", href: "/shop/c/refrigerators" },
          { title: { en: "Washing & kitchen", ur: "واشنگ اور کچن" }, subtitle: { en: "Washers, ovens & more", ur: "واشنگ مشین، اوون اور مزید" }, image: "https://images.unsplash.com/photo-1597418048367-7dd01e4404ee?w=800&q=80&auto=format&fit=crop", href: "/shop/c/home-appliances" },
          { title: { en: "Solar & backup", ur: "سولر اور بیک اپ" }, subtitle: { en: "Panels, inverters, systems", ur: "پینلز، انورٹرز، سسٹمز" }, image: "https://images.unsplash.com/photo-1761472823286-9f6093ed6663?w=800&q=80&auto=format&fit=crop", href: "/shop/c/solar" },
        ],
      },
      // brief: "features with service icons", so service promises instead of the generic delivery/quality/COD/WhatsApp cards
      features: {
        eyebrow: { en: "Our service", ur: "ہماری سروس" },
        title: { en: "More than a sale", ur: "صرف فروخت نہیں، مکمل سروس" },
        items: [
          { icon: "Wrench", title: { en: "Free installation", ur: "مفت انسٹالیشن" }, text: { en: "Our technicians install ACs, fridges and washing machines at your home.", ur: "ہمارے ٹیکنیشن اے سی، فریج اور واشنگ مشین آپ کے گھر پر انسٹال کرتے ہیں۔" } },
          { icon: "ShieldCheck", title: { en: "Official warranty", ur: "آفیشل وارنٹی" }, text: { en: "Brand warranty card and invoice with every appliance.", ur: "ہر اپلائنس کے ساتھ برانڈ وارنٹی کارڈ اور انوائس۔" } },
          { icon: "Sun", title: { en: "Solar site survey", ur: "سولر سائٹ سروے" }, text: { en: "Free survey and load calculation before you buy a system.", ur: "سسٹم خریدنے سے پہلے مفت سروے اور لوڈ کا حساب۔" } },
          { icon: "Headset", title: { en: "After-sales service", ur: "آفٹر سیلز سروس" }, text: { en: "One call for repairs, gas refills and warranty claims.", ur: "مرمت، گیس ریفل اور وارنٹی کلیم کے لیے بس ایک کال۔" } },
        ],
      },
      // appliance & solar brands instead of the category list (Apple, Xiaomi, Infinix, Dell…)
      brands: { title: { en: "Authorised brands we sell", ur: "ہمارے مجاز برانڈز" }, logos: [{ name: "Dawlance", image: "" }, { name: "Haier", image: "" }, { name: "PEL", image: "" }, { name: "Orient", image: "" }, { name: "Gree", image: "" }, { name: "Kenwood", image: "" }, { name: "Inverex", image: "" }, { name: "Longi Solar", image: "" }] },
      // a single-city store: installations and years instead of "120+ cities served"
      stats: { items: [{ value: "8,000+", label: { en: "Happy homes", ur: "مطمئن گھرانے" } }, { value: "2,500+", label: { en: "Installations done", ur: "انسٹالیشنز مکمل" } }, { value: "350+", label: { en: "Solar systems", ur: "سولر سسٹمز" } }, { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } }] },
      cta: { title: { en: "Not sure which model fits your home?", ur: "کون سا ماڈل آپ کے گھر کے لیے موزوں ہے؟" }, text: { en: "Tell us your room size or monthly bill on WhatsApp and we will suggest the right AC, fridge or solar system.", ur: "واٹس ایپ پر اپنے کمرے کا سائز یا ماہانہ بل بتائیں، ہم صحیح اے سی، فریج یا سولر سسٹم تجویز کریں گے۔" }, cta: { label: { en: "Ask on WhatsApp", ur: "واٹس ایپ پر پوچھیں" }, href: "whatsapp" } },
      footer: { about: { en: "Home appliances, solar and inverters with official warranty and home installation.", ur: "آفیشل وارنٹی اور گھر پر انسٹالیشن کے ساتھ گھریلو اپلائنسز، سولر اور انورٹرز۔" } },
      // no fixed English home title ("… Electronics Store, Gujranwala"): the default title then uses `businessType`
      seo: { title: { en: "" } },
    },
    // SEO niche: "Home Appliances & Solar" instead of the category's "Electronics Store"
    businessType: { en: "Home Appliances & Solar", ur: "گھریلو اپلائنسز اور سولر" },
    features: ["Solar & inverter lead-capture banner", "Service-icon features", "Click-to-call CTA"],
    demo: { name: "HomeVolt Appliances", city: "Gujranwala" },
  },

  /* ───────── MEDICAL STORES (3) ───────── */
  {
    id: "medical-01",
    category: "medical",
    name: "CarePlus Pharmacy",
    tagline: "Clean clinical blue, trust-first",
    description: "Clinical white-and-blue layout with prescription upload front and centre, category chips and pharmacist trust badges.",
    style: ["clinical", "clean", "trust"],
    theme: theme({ primary: "#0369a1", primaryFg: "#fff", secondary: "#0c4a6e", accent: "#22c55e", accentFg: "#052e16", bg: "#ffffff", fg: "#0f172a", muted: "#f0f9ff", mutedFg: "#5b7a8c", heading: "Inter", body: "Inter", radius: "md", dark: "#0c4a6e" }),
    brief: {
      header: "White header, blue cross logo mark, search bar, 'Upload prescription' green button, cart.",
      hero: "Two CTAs hero (Shop / Upload prescription), pharmacist photo, trust badges (Licensed, Genuine, Delivery).",
      signature: "Prescription CTA block with 3 steps; categories as icon chips (Medicines, Baby care, Vitamins, Devices).",
      layout: "Clean, high legibility, blue/green.",
    },
    overrides: {
      // brief: licence trust badges (Licensed, Genuine, Delivery). The pack default "Nationwide Delivery" contradicted
      // this demo's city-only delivery (FAQ and product copy say "in the city").
      hero: {
        // names the range the store actually stocks (medicines, vitamins, devices); the pack line promised "baby care",
        // which this catalogue has no category or product for (also the home meta description, built from this line)
        subtitle: {
          en: "Genuine medicines, vitamins and health devices with pharmacist support. Upload your prescription in seconds.",
          ur: "اصلی ادویات، وٹامنز اور صحت کے آلات، فارماسسٹ کی معاونت کے ساتھ۔ اپنا نسخہ سیکنڈوں میں اپ لوڈ کریں۔",
        },
        badges: [
          { text: { en: "Licensed pharmacists", ur: "لائسنس یافتہ فارماسسٹ" }, icon: "BadgeCheck" },
          { text: { en: "Genuine medicines", ur: "اصلی ادویات" }, icon: "ShieldCheck" },
          { text: { en: "Home delivery, COD", ur: "ہوم ڈیلیوری، کیش آن ڈیلیوری" }, icon: "Truck" },
        ],
      },
      // pharmacy category chips (image-less, so the template draws its icon chips) instead of New arrivals / Best sellers / Sale
      collections: {
        title: { en: "Shop by category", ur: "زمرے کے لحاظ سے خریداری" },
        items: [
          { title: { en: "Medicines", ur: "ادویات" }, subtitle: { en: "Tablets, syrups & more", ur: "گولیاں، شربت اور مزید" }, image: "", href: "/shop/c/medicines" },
          { title: { en: "Vitamins & supplements", ur: "وٹامنز اور سپلیمنٹس" }, subtitle: { en: "Daily wellness", ur: "روزمرہ صحت" }, image: "", href: "/shop/c/vitamins" },
          { title: { en: "Devices & care", ur: "آلات اور نگہداشت" }, subtitle: { en: "BP & sugar monitors", ur: "بی پی اور شوگر مانیٹر" }, image: "", href: "/shop/c/devices" },
          { title: { en: "Prescription order", ur: "نسخے پر آرڈر" }, subtitle: { en: "Upload your Rx", ur: "اپنا نسخہ اپ لوڈ کریں" }, image: "", href: "/upload-prescription" },
        ],
      },
      // the block numbers its points 1-2-3, so they read as real steps
      prescriptionCta: {
        points: [
          { text: { en: "Take a clear photo of your doctor's prescription", ur: "ڈاکٹر کے نسخے کی صاف تصویر لیں" } },
          { text: { en: "Upload it here or send it on WhatsApp", ur: "یہاں اپ لوڈ کریں یا واٹس ایپ پر بھیجیں" } },
          { text: { en: "Our pharmacist confirms by phone and we deliver", ur: "ہمارا فارماسسٹ فون پر تصدیق کرے گا اور ہم ڈیلیور کریں گے" } },
        ],
      },
      // pharmacy copy instead of the generic "Eid collection is here" fashion banner
      banner: {
        eyebrow: { en: "Monthly refills", ur: "ماہانہ ریفل" },
        title: { en: "Never run out of your regular medicines", ur: "روزمرہ کی ادویات کبھی ختم نہ ہوں" },
        text: { en: "Diabetes, blood pressure or heart medicines: order your monthly refill in one go and get it delivered to your door.", ur: "شوگر، بلڈ پریشر یا دل کی ادویات: اپنا ماہانہ ریفل ایک ساتھ آرڈر کریں اور گھر بیٹھے منگوائیں۔" },
        cta: { label: { en: "Shop medicines", ur: "ادویات دیکھیں" }, href: "/shop/c/medicines" },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "A neighbourhood pharmacy run by licensed pharmacists. We stock genuine medicines from registered distributors, store them correctly and double-check every prescription before it leaves the counter.",
          ur: "لائسنس یافتہ فارماسسٹ کے زیرِ انتظام محلے کی فارمیسی۔ ہم رجسٹرڈ ڈسٹری بیوٹرز سے اصلی ادویات رکھتے ہیں، انہیں درست طریقے سے محفوظ کرتے ہیں اور ہر نسخہ کاؤنٹر سے جانے سے پہلے دوبارہ جانچتے ہیں۔",
        },
        // four highlights fill a 2x2 grid; the pack's three left "Discreet home delivery" alone on a second row beside the photo
        highlights: [
          { icon: "ShieldCheck", text: { en: "Genuine medicines only", ur: "صرف اصلی ادویات" } },
          { icon: "Stethoscope", text: { en: "Pharmacist on call", ur: "فارماسسٹ سے مشورہ" } },
          { icon: "ClipboardCheck", text: { en: "Prescriptions double-checked", ur: "ہر نسخے کی دوہری جانچ" } },
          { icon: "Truck", text: { en: "Discreet home delivery", ur: "رازداری سے ہوم ڈیلیوری" } },
        ],
      },
      // pharmacy promises instead of the generic "Every item is checked before it ships" retail cards
      features: {
        items: [
          { icon: "Stethoscope", title: { en: "Licensed pharmacists", ur: "لائسنس یافتہ فارماسسٹ" }, text: { en: "Every prescription is checked by a qualified pharmacist.", ur: "ہر نسخہ ایک مستند فارماسسٹ چیک کرتا ہے۔" } },
          { icon: "ShieldCheck", title: { en: "Genuine medicines", ur: "اصلی ادویات" }, text: { en: "Sourced from registered distributors, with batch and expiry checked.", ur: "رجسٹرڈ ڈسٹری بیوٹرز سے، بیچ اور ایکسپائری کی جانچ کے ساتھ۔" } },
          { icon: "Truck", title: { en: "Home delivery", ur: "ہوم ڈیلیوری" }, text: { en: "Discreetly packed and paid in cash when it arrives.", ur: "رازداری سے پیک، وصولی پر نقد ادائیگی۔" } },
          { icon: "MessageCircle", title: { en: "Ask a pharmacist", ur: "فارماسسٹ سے پوچھیں" }, text: { en: "Dosage and substitute questions answered on WhatsApp.", ur: "خوراک اور متبادل دوا کے سوالات کا جواب واٹس ایپ پر۔" } },
        ],
      },
      // pharmacy figures instead of the generic "120+ cities served", which clashed with the neighbourhood-pharmacy copy
      stats: { items: [{ value: "25,000+", label: { en: "Prescriptions filled", ur: "نسخے مکمل کیے" } }, { value: "3,000+", label: { en: "Medicines in stock", ur: "ادویات اسٹاک میں" } }, { value: "15+", label: { en: "Years of trust", ur: "سال کا اعتماد" } }, { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } }] },
      // a pharmacist-led closing band instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Not sure which medicine you need?", ur: "کون سی دوا لینی ہے، یقین نہیں؟" },
        text: { en: "Send your prescription or question on WhatsApp and our pharmacist will reply within minutes during opening hours.", ur: "اپنا نسخہ یا سوال واٹس ایپ پر بھیجیں، اوقاتِ کار میں ہمارا فارماسسٹ منٹوں میں جواب دے گا۔" },
        cta: { label: { en: "WhatsApp a pharmacist", ur: "فارماسسٹ سے واٹس ایپ پر بات کریں" }, href: "whatsapp" },
      },
      footer: { about: { en: "Genuine medicines, vitamins and health devices, checked by licensed pharmacists and delivered to your door.", ur: "اصلی ادویات، وٹامنز اور صحت کے آلات، لائسنس یافتہ فارماسسٹ کی جانچ کے ساتھ آپ کے دروازے تک۔" } },
    },
    features: ["3-step prescription CTA block", "Category icon chips", "Clinical blue trust header"],
    demo: { name: "CarePlus Pharmacy", city: "Lahore" },
  },
  {
    id: "medical-02",
    category: "medical",
    name: "Sehat Store",
    tagline: "Friendly, green wellness",
    description: "Soft green wellness mood with rounded cards, Urdu-friendly type and a family-pharmacy feel.",
    style: ["friendly", "green", "wellness"],
    // primary green-700 (was green-600 #16a34a: white button/header text and green eyebrows were ~3.3:1, below AA)
    theme: theme({ primary: "#15803d", primaryFg: "#fff", secondary: "#14532d", accent: "#fbbf24", accentFg: "#14532d", bg: "#f9fdf9", fg: "#14532d", muted: "#ecfdf5", mutedFg: "#4d7c5e", border: "#d1fae5", heading: "Nunito", body: "Nunito", radius: "xl", dark: "#14532d" }),
    brief: {
      header: "Green rounded header, white logo, WhatsApp order button.",
      hero: "Rounded image, friendly headline, 'Order by WhatsApp' and 'Upload prescription' CTAs.",
      signature: "Wellness categories as pastel rounded tiles; prescription CTA as a card with icon steps.",
      layout: "Rounded, pastel green, warm and accessible.",
    },
    overrides: {
      // brief: hero CTAs are "Order by WhatsApp" + "Upload prescription" (was "Shop now" + "Upload prescription");
      // the pack sub-headline promised "baby care", which the medical catalogue (medicines, vitamins, devices) does not
      // carry, and the home meta description is built from it
      hero: {
        subtitle: {
          en: "Genuine medicines, vitamins and health devices with friendly pharmacist support. Upload your prescription in seconds.",
          ur: "اصلی ادویات، وٹامنز اور صحت کے آلات، فارماسسٹ کی دوستانہ رہنمائی کے ساتھ۔ اپنا نسخہ سیکنڈوں میں اپ لوڈ کریں۔",
        },
        primaryCta: { label: { en: "Order on WhatsApp", ur: "واٹس ایپ پر آرڈر کریں" }, href: "whatsapp" },
        secondaryCta: { label: { en: "Upload prescription", ur: "نسخہ اپ لوڈ کریں" }, href: "/upload-prescription" },
      },
      // wellness categories for the pastel tiles instead of the generic New arrivals / Best sellers / Sale
      collections: {
        title: { en: "Shop by category", ur: "زمرے کے لحاظ سے خریداری" },
        items: [
          { title: { en: "Medicines", ur: "ادویات" }, subtitle: { en: "Tablets, syrups & more", ur: "گولیاں، شربت اور مزید" }, image: "", href: "/shop/c/medicines" },
          { title: { en: "Vitamins & supplements", ur: "وٹامنز اور سپلیمنٹس" }, subtitle: { en: "Daily wellness", ur: "روزمرہ صحت" }, image: "", href: "/shop/c/vitamins" },
          { title: { en: "Devices & care", ur: "آلات اور نگہداشت" }, subtitle: { en: "BP & sugar monitors", ur: "بی پی اور شوگر مانیٹر" }, image: "", href: "/shop/c/devices" },
          { title: { en: "Prescription order", ur: "نسخے پر آرڈر" }, subtitle: { en: "Upload your Rx", ur: "اپنا نسخہ اپ لوڈ کریں" }, image: "", href: "/upload-prescription" },
        ],
      },
      // four points fill the 2x2 icon grid (the pack default has three, leaving an empty cell). The third point said
      // "same-day delivery in city", but the FAQ and the checkout promise 1-2 working days within the city.
      prescriptionCta: {
        points: [
          { text: { en: "Licensed pharmacist verification", ur: "لائسنس یافتہ فارماسسٹ کی تصدیق" } },
          { text: { en: "Genuine medicines only", ur: "صرف اصلی ادویات" } },
          { text: { en: "Discreetly packed, delivered to your door", ur: "رازداری سے پیک، آپ کے دروازے تک ڈیلیوری" } },
          { text: { en: "Dosage questions answered on WhatsApp", ur: "خوراک سے متعلق سوالات کے جواب واٹس ایپ پر" } },
        ],
      },
      // pharmacy copy instead of the generic "Eid collection is here" fashion banner; COD "across Pakistan" like the
      // hero's "Nationwide Delivery" badge, the features and the FAQ (it said "across the city"). Products the
      // catalogue carries (calcium, BP monitor, glucometer), not "baby care".
      banner: {
        eyebrow: { en: "Family wellness", ur: "خاندانی صحت" },
        title: { en: "Vitamins and daily care for the whole family", ur: "پورے خاندان کے لیے وٹامنز اور روزمرہ نگہداشت" },
        text: { en: "Multivitamins, calcium, BP monitors and glucometers: genuine stock, fair prices and cash on delivery across Pakistan.", ur: "ملٹی وٹامنز، کیلشیم، بی پی مانیٹر اور گلوکومیٹر: اصلی اسٹاک، مناسب قیمتیں اور پورے پاکستان میں کیش آن ڈیلیوری۔" },
        cta: { label: { en: "Shop vitamins", ur: "وٹامنز دیکھیں" }, href: "/shop/c/vitamins" },
      },
      // pharmacy promises instead of the generic retail "Guaranteed quality: every item is checked before it ships"
      features: {
        items: [
          { icon: "Truck", title: { en: "Fast delivery", ur: "تیز ڈیلیوری" }, text: { en: "Delivered to your doorstep across Pakistan.", ur: "پاکستان بھر میں آپ کے دروازے تک ڈیلیوری۔" } },
          { icon: "ShieldCheck", title: { en: "Batch & expiry checked", ur: "بیچ اور ایکسپائری کی جانچ" }, text: { en: "Every medicine is checked for its batch number and expiry date before it ships.", ur: "ہر دوا بھیجنے سے پہلے اس کا بیچ نمبر اور ایکسپائری چیک کی جاتی ہے۔" } },
          { icon: "Banknote", title: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, text: { en: "Pay when your order arrives. No card needed.", ur: "آرڈر ملنے پر ادائیگی کریں۔ کارڈ کی ضرورت نہیں۔" } },
          { icon: "Headset", title: { en: "WhatsApp support", ur: "واٹس ایپ سپورٹ" }, text: { en: "Talk to a real pharmacist, 7 days a week.", ur: "ہفتے کے 7 دن حقیقی فارماسسٹ سے بات کریں۔" } },
        ],
      },
      // a pharmacist-led closing band instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Questions about a medicine?", ur: "کسی دوا کے بارے میں سوال ہے؟" },
        text: { en: "Message our pharmacist on WhatsApp about dosage, substitutes or availability. We reply within minutes during opening hours.", ur: "خوراک، متبادل دوا یا دستیابی کے بارے میں ہمارے فارماسسٹ کو واٹس ایپ پر پیغام بھیجیں۔ اوقاتِ کار میں ہم منٹوں میں جواب دیتے ہیں۔" },
        cta: { label: { en: "Ask a pharmacist", ur: "فارماسسٹ سے پوچھیں" }, href: "whatsapp" },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "A family medical store where our pharmacists know their customers by name. We keep genuine medicines from registered distributors, check every prescription and are always a WhatsApp message away.",
          ur: "ایک خاندانی میڈیکل اسٹور جہاں ہمارے فارماسسٹ اپنے گاہکوں کو نام سے جانتے ہیں۔ ہم رجسٹرڈ ڈسٹری بیوٹرز سے اصلی ادویات رکھتے ہیں، ہر نسخہ چیک کرتے ہیں اور بس ایک واٹس ایپ پیغام کی دوری پر ہیں۔",
        },
      },
    },
    features: ["Pastel wellness category tiles", "Prescription card with icon steps", "Rounded green header pills"],
    demo: { name: "Sehat Medical Store", city: "Rawalpindi" },
  },
  {
    id: "medical-03",
    category: "medical",
    name: "MediDash",
    tagline: "Fast delivery app-style",
    // no "quick reorder" claim: the template has no reorder feature (the old copy promised one on the template page)
    description: "App-like layout with sticky search, a 60-minute delivery ETA, a floating prescription-upload card and a bold red-white palette.",
    style: ["app-like", "fast", "bold"],
    // accent #0277b6 (was #0ea5e9): white on the old sky blue was 2.8:1 (promo bar, ETA chip, "Buy now", -% pills,
    // step numbers); this keeps the blue but reaches 4.9:1 with white and 4.7:1 as text on the muted background
    theme: theme({ primary: "#dc2626", primaryFg: "#fff", secondary: "#111827", accent: "#0277b6", accentFg: "#fff", bg: "#ffffff", fg: "#111827", muted: "#f9fafb", mutedFg: "#6b7280", heading: "Urbanist", body: "Inter", radius: "lg", dark: "#111827" }),
    brief: {
      header: "Compact header with big search input and 'Deliver to: city' chip; cart.",
      hero: "App-style hero: search-first card with 'Search medicines by name or generic', ETA badge '60-min delivery'.",
      signature: "Category chips scroll row; 'Upload prescription' floating card; features as delivery-time steps.",
      layout: "Mobile-first, card-based, red CTAs.",
    },
    overrides: {
      // brief: the hero's first badge is the delivery ETA ("60-min delivery"); the template shows badges[0] as the ETA chip
      hero: {
        badges: [
          { text: { en: "60-min delivery", ur: "60 منٹ میں ڈیلیوری" }, icon: "Timer" },
          { text: { en: "Cash on Delivery", ur: "کیش آن ڈیلیوری" }, icon: "BadgeCheck" },
        ],
      },
      // pharmacy categories for the snap-scroll row instead of the generic New arrivals / Best sellers / Sale
      collections: {
        title: { en: "Shop by category", ur: "زمرے کے لحاظ سے خریداری" },
        items: [
          { title: { en: "Medicines", ur: "ادویات" }, subtitle: { en: "Tablets, syrups & more", ur: "گولیاں، شربت اور مزید" }, image: "", href: "/shop/c/medicines" },
          { title: { en: "Vitamins", ur: "وٹامنز" }, subtitle: { en: "Daily supplements", ur: "روزمرہ سپلیمنٹس" }, image: "", href: "/shop/c/vitamins" },
          { title: { en: "Devices & care", ur: "آلات اور نگہداشت" }, subtitle: { en: "BP & sugar monitors", ur: "بی پی اور شوگر مانیٹر" }, image: "", href: "/shop/c/devices" },
          { title: { en: "Prescription order", ur: "نسخے پر آرڈر" }, subtitle: { en: "Upload your Rx", ur: "اپنا نسخہ اپ لوڈ کریں" }, image: "", href: "/upload-prescription" },
        ],
      },
      // the pack's third point promised "same-day delivery", which undersells (and contradicts) the 60-minute ETA
      prescriptionCta: {
        points: [
          { text: { en: "Licensed pharmacist verification", ur: "لائسنس یافتہ فارماسسٹ کی تصدیق" } },
          { text: { en: "Genuine medicines only", ur: "صرف اصلی ادویات" } },
          { text: { en: "Discreet delivery in about 60 minutes", ur: "تقریباً 60 منٹ میں رازداری سے ڈیلیوری" } },
        ],
      },
      // pharmacy copy instead of the generic "Eid collection is here" fashion banner
      banner: {
        eyebrow: { en: "Express delivery", ur: "فوری ڈیلیوری" },
        // not "at night": the demo store's hours end at 10 PM
        title: { en: "Ran out of medicine? We deliver in 60 minutes", ur: "دوا ختم ہو گئی؟ ہم 60 منٹ میں پہنچاتے ہیں" },
        text: { en: "Genuine medicines, baby care and BP monitors delivered fast across the city, with cash on delivery.", ur: "اصلی ادویات، بچوں کی نگہداشت اور بی پی مانیٹر، پورے شہر میں تیز ڈیلیوری اور کیش آن ڈیلیوری کے ساتھ۔" },
        cta: { label: { en: "Order medicines", ur: "ادویات آرڈر کریں" }, href: "/shop/c/medicines" },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "A fast-delivery pharmacy built for busy families. Our licensed pharmacists check every prescription, we stock genuine medicines from registered distributors, and our riders bring your order to your door in about an hour.",
          ur: "مصروف خاندانوں کے لیے ایک تیز ڈیلیوری فارمیسی۔ ہمارے لائسنس یافتہ فارماسسٹ ہر نسخہ چیک کرتے ہیں، ہم رجسٹرڈ ڈسٹری بیوٹرز سے اصلی ادویات رکھتے ہیں، اور ہمارے رائیڈر تقریباً ایک گھنٹے میں آرڈر آپ کے دروازے تک پہنچاتے ہیں۔",
        },
      },
      // brief: features as delivery-time steps (the default was a generic "Why us" list with "across Pakistan" shipping)
      features: {
        eyebrow: { en: "How it works", ur: "طریقہ کار" },
        title: { en: "From search to your door in about 60 minutes", ur: "تلاش سے دروازے تک تقریباً 60 منٹ میں" },
        subtitle: { en: "", ur: "" },
        items: [
          { icon: "Search", title: { en: "Search or upload Rx", ur: "تلاش کریں یا نسخہ بھیجیں" }, text: { en: "Find your medicine by name or generic, or upload a photo of your prescription.", ur: "دوا نام یا فارمولے سے تلاش کریں، یا اپنے نسخے کی تصویر اپ لوڈ کریں۔" } },
          { icon: "ShieldCheck", title: { en: "Pharmacist check", ur: "فارماسسٹ کی تصدیق" }, text: { en: "A licensed pharmacist confirms your order within minutes.", ur: "لائسنس یافتہ فارماسسٹ چند منٹ میں آپ کا آرڈر کنفرم کرتا ہے۔" } },
          { icon: "Package", title: { en: "Packed & sealed", ur: "پیک اور سیل" }, text: { en: "Genuine stock, packed and sealed at the store.", ur: "اصلی اسٹاک، اسٹور پر پیک اور سیل کیا جاتا ہے۔" } },
          { icon: "Bike", title: { en: "At your door", ur: "آپ کے دروازے پر" }, text: { en: "Our rider delivers in about an hour. Pay cash on delivery.", ur: "ہمارا رائیڈر تقریباً ایک گھنٹے میں پہنچاتا ہے۔ ادائیگی کیش آن ڈیلیوری۔" } },
        ],
      },
      // a single-city 60-minute pharmacy: delivery time and stock instead of the default "120+ Cities served"
      stats: {
        items: [
          { value: "10,000+", label: { en: "Orders delivered", ur: "آرڈرز پہنچائے" } },
          { value: "1,500+", label: { en: "Medicines in stock", ur: "دستیاب ادویات" } },
          { value: { en: "60 min", ur: "60 منٹ" }, label: { en: "Average delivery", ur: "اوسط ڈیلیوری وقت" } },
          { value: "4.9", label: { en: "Average rating", ur: "اوسط ریٹنگ" } },
        ],
      },
      // pharmacy closing CTA instead of the generic "Ready to get started?"
      cta: {
        title: { en: "Can't find your medicine?", ur: "آپ کی دوا نہیں مل رہی؟" },
        text: { en: "Send the name or a photo of your prescription on WhatsApp and our pharmacist will confirm stock and price in minutes.", ur: "دوا کا نام یا نسخے کی تصویر واٹس ایپ پر بھیجیں، ہمارا فارماسسٹ چند منٹ میں دستیابی اور قیمت بتا دے گا۔" },
        cta: { label: { en: "Ask a pharmacist", ur: "فارماسسٹ سے پوچھیں" }, href: "whatsapp" },
      },
      // the default "Proudly serving customers across Pakistan" contradicts 60-minute city delivery
      footer: { about: { en: "Genuine medicines, vitamins and health devices delivered to your door in about 60 minutes, with a licensed pharmacist on call.", ur: "اصلی ادویات، وٹامنز اور صحت کے آلات تقریباً 60 منٹ میں آپ کے دروازے تک، لائسنس یافتہ فارماسسٹ کی رہنمائی کے ساتھ۔" } },
    },
    features: ["App-style category chip scroll row", "Floating 'Upload prescription' card", "Delivery-time step features"],
    demo: { name: "MediDash", city: "Karachi" },
  },
];
