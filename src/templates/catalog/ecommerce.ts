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
    theme: theme({ primary: "#b45309", primaryFg: "#fff", secondary: "#292524", accent: "#e7c9a9", accentFg: "#292524", bg: "#fffaf5", fg: "#292524", muted: "#f5ebe0", mutedFg: "#78716c", card: "#ffffff", border: "#eaddcf", heading: "Fraunces", body: "Inter", radius: "lg", dark: "#292524" }),
    brief: {
      header: "Centered logo, thin nav below on desktop, cart icon right; top announcement strip in terracotta.",
      hero: "Split hero: oversized serif headline left, tall product image with rounded corners right, small trust badges row.",
      signature: "Collections shown as 3 overlapping polaroid-style cards; featured products in a 4-column grid with soft cream cards.",
      layout: "Generous whitespace, serif headings, cream background, terracotta buttons, footer on dark brown.",
    },
    overrides: {
      hero: { eyebrow: { en: "Since 2012 · Lahore", ur: "2012 سے · لاہور" } },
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
    theme: theme({ primary: "#dc2626", primaryFg: "#fff", secondary: "#111827", accent: "#facc15", accentFg: "#111827", bg: "#ffffff", fg: "#111827", muted: "#f3f4f6", mutedFg: "#6b7280", heading: "Poppins", body: "Poppins", radius: "sm", dark: "#111827" }),
    brief: {
      header: "Two-tier header: top bar with phone/WhatsApp, main bar with logo, big search field, cart; category mega-strip below.",
      hero: "Full-width slider with 2 promo slides (uses hero.slides) and side deal tiles.",
      signature: "Yellow 'promo' ribbon with coupon code; product cards with red price tag and 'Add' button visible always.",
      layout: "Compact, retail energy, thick section dividers, dark footer with payment/COD badges.",
    },
    overrides: {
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
    theme: theme({ primary: "#3f6b4f", primaryFg: "#fff", secondary: "#1f2937", accent: "#d9e4dd", accentFg: "#1f2937", bg: "#ffffff", fg: "#1f2937", muted: "#f4f6f4", mutedFg: "#6b7280", border: "#e5e9e6", heading: "DM Sans", body: "DM Sans", radius: "none", dark: "#1f2937" }),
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
    theme: theme({ primary: "#0d9488", primaryFg: "#fff", secondary: "#134e4a", accent: "#fb923c", accentFg: "#1f2937", bg: "#fffdf7", fg: "#1f2937", muted: "#e6f7f5", mutedFg: "#5b6b6a", border: "#d7efeb", heading: "Baloo 2", body: "Nunito", radius: "xl", dark: "#134e4a" }),
    brief: {
      header: "Rounded pill nav, teal background, white logo, orange cart pill with count.",
      hero: "Illustrated-feel hero with big rounded image blob and floating badge chips; bouncy headline font.",
      signature: "Collections as colourful rounded tiles (teal/mango/cream); testimonials as speech bubbles.",
      layout: "Extra-rounded cards, pastel section backgrounds alternating, friendly footer with WhatsApp CTA.",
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
    brief: {
      header: "Minimal header: tiny uppercase nav, centered logotype in serif, icons right; hides on scroll down, shows on up.",
      hero: "Full-screen image slider with vertical text 'New Collection', headline bottom-left, thin outline CTA.",
      signature: "Lookbook masonry from gallery; collections as two tall side-by-side panels with hover zoom.",
      layout: "Black/white with gold accent, square corners, uppercase letter-spaced labels, editorial spacing.",
    },
    overrides: {
      hero: { eyebrow: { en: "Unstitched · Pret · Bridal", ur: "ان اسٹچڈ · پریٹ · برائیڈل" } },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "Born in a small Lahore studio, we design lawn, pret and bridal wear in limited runs, with fabrics chosen by hand and finishing checked piece by piece.",
          ur: "لاہور کے ایک چھوٹے سے اسٹوڈیو میں شروع ہونے والا ہمارا برانڈ لان، پریٹ اور برائیڈل ملبوسات محدود تعداد میں ڈیزائن کرتا ہے، کپڑا ہاتھ سے چنا جاتا ہے اور ہر پیس کی فنشنگ الگ سے جانچی جاتی ہے۔",
        },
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
    // washing out the breadcrumb and title
    theme: theme({ primary: "#c6ff00", primaryFg: "#0a0a0a", secondary: "#8fbf00", secondaryFg: "#0a0a0a", accent: "#ff3d81", accentFg: "#fff", bg: "#0a0a0a", fg: "#f5f5f5", muted: "#171717", mutedFg: "#a3a3a3", card: "#141414", border: "#262626", heading: "Bebas Neue", body: "Space Grotesk", radius: "sm", dark: "#000000" }),
    brief: {
      header: "Black sticky header, huge condensed logo, nav in lime on hover, cart count in pink.",
      hero: "Giant headline (Bebas) over a grainy photo, scrolling marquee strip 'FREE DELIVERY ABOVE RS 3000 —'.",
      signature: "Product cards with lime price tags and hover 'QUICK ADD'; promo strip as a diagonal ticker.",
      layout: "Dark mode throughout, hard edges, lime/pink accents, grid lines.",
      motion: "Marquee ticker (.t-marquee), hover scale on cards.",
    },
    overrides: {
      // streetwear copy instead of the pack's "Lawn, pret and unstitched" line; badges feed the hero marquee
      // (the template translates these stock phrases for Urdu)
      hero: {
        subtitle: {
          en: "Oversized tees, hoodies and cargos cut for the street. Free exchanges and cash on delivery across Pakistan.",
          ur: "اسٹریٹ اسٹائل کے لیے اوور سائز ٹی شرٹس، ہوڈیز اور کارگوز۔ پورے پاکستان میں مفت تبدیلی اور کیش آن ڈیلیوری۔",
        },
        badges: [
          { text: "Free delivery above Rs 3000", icon: "Truck" },
          { text: "Cash on delivery", icon: "Banknote" },
          { text: "New drops every Friday", icon: "Sparkles" },
        ],
      },
      // real category links: /shop ignores ?tags=, so the pack's "Sale" tile showed the whole catalogue
      collections: {
        items: [
          { title: { en: "New drops", ur: "نئے ڈراپس" }, subtitle: { en: "Just landed", ur: "ابھی آئے" }, image: "", href: "/shop?sort=newest" },
          { title: { en: "Menswear", ur: "مردانہ" }, subtitle: { en: "Kurtas, tees & more", ur: "کرتے، ٹی شرٹس اور مزید" }, image: "", href: "/shop/c/mens" },
          { title: { en: "Womenswear", ur: "خواتین" }, subtitle: { en: "Lawn & everyday fits", ur: "لان اور روزمرہ ملبوسات" }, image: "", href: "/shop/c/womens-lawn" },
        ],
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
    theme: theme({ primary: "#be185d", primaryFg: "#fff", secondary: "#4a044e", accent: "#fbcfe8", accentFg: "#4a044e", bg: "#fff8fa", fg: "#3b1f2b", muted: "#fdeef4", mutedFg: "#8a6b78", border: "#f7d6e3", heading: "Playfair Display", body: "Lato", radius: "xl", dark: "#4a044e" }),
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
          { title: { en: "Kids", ur: "بچے" }, subtitle: { en: "Little ones' wardrobe", ur: "ننھے منوں کے کپڑے" }, image: "", href: "/shop/c/kids" },
        ],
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
    theme: theme({ primary: "#1e3a8a", primaryFg: "#fff", secondary: "#0f172a", accent: "#d97706", accentFg: "#fff", bg: "#fbfaf7", fg: "#1f2937", muted: "#f1efe9", mutedFg: "#6b7280", border: "#e5e1d8", heading: "Marcellus", body: "Work Sans", radius: "sm", dark: "#0f172a" }),
    brief: {
      header: "Indigo header band with mustard underline on active nav; logo left, search center.",
      hero: "Asymmetric grid hero: headline card on cream, two stacked product images, a small pattern block.",
      signature: "Section eyebrows sit inside small mustard chips; collections as a 4-tile bento grid.",
      layout: "Bento grids, subtle geometric pattern backgrounds (CSS), indigo footer.",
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
    theme: theme({ primary: "#f97316", primaryFg: "#0b0b0b", secondary: "#0b0b0b", accent: "#111827", accentFg: "#fff", bg: "#ffffff", fg: "#0b0b0b", muted: "#f4f4f5", mutedFg: "#71717a", heading: "Oswald", body: "Inter", radius: "md", dark: "#0b0b0b" }),
    brief: {
      header: "White header with thick black bottom border, condensed uppercase nav, orange cart button.",
      hero: "Product-centric hero: huge shoe image floating over an orange circle, headline stacked left.",
      signature: "Size chips shown on product cards on hover; 'New drops' horizontal scroll row.",
      layout: "High contrast, black section headers, orange CTAs, sneaker grid.",
    },
    overrides: {
      // real shoe categories instead of the pack's "Sale / up to 40% off" tile (/shop ignores ?tags=, and no demo
      // product is tagged sale) and "Best sellers" (just the featured sort)
      collections: {
        items: [
          { title: { en: "Men", ur: "مرد" }, subtitle: { en: "Formal, chappal & loafers", ur: "فارمل، چپل اور لوفرز" }, image: "", href: "/shop/c/men" },
          { title: { en: "Women", ur: "خواتین" }, subtitle: { en: "Khussa, heels & sneakers", ur: "کھسہ، ہیلز اور اسنیکرز" }, image: "", href: "/shop/c/women" },
          { title: { en: "Sports", ur: "اسپورٹس" }, subtitle: { en: "Running, cricket & football", ur: "رننگ، کرکٹ اور فٹبال" }, image: "", href: "/shop/c/sports" },
        ],
      },
      // shoe copy instead of the pack's clothing banner ("Eid collection is here… fresh styles")
      banner: {
        eyebrow: { en: "Easy size exchange", ur: "آسان سائز تبدیلی" },
        title: { en: "Wrong size? We swap it", ur: "سائز غلط؟ ہم بدل دیں گے" },
        text: {
          en: "Order your usual size. If it does not fit, we exchange it within 7 days, with cash on delivery anywhere in Pakistan.",
          ur: "اپنا عام سائز آرڈر کریں۔ اگر فٹ نہ آئے تو ہم 7 دن کے اندر بدل دیتے ہیں، پاکستان بھر میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        cta: { label: { en: "Shop new drops", ur: "نئے جوتے دیکھیں" }, href: "/shop?sort=newest" },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We started as a small sneaker stall in Karachi and now ship comfortable, genuine footwear for men, women and kids across Pakistan, every pair checked for size and finish before it is packed.",
          ur: "ہم نے کراچی میں جوتوں کے ایک چھوٹے سے اسٹال سے آغاز کیا، آج ہم پاکستان بھر میں مردوں، خواتین اور بچوں کے لیے آرام دہ اور اصلی جوتے بھیجتے ہیں، اور ہر جوڑا پیک کرنے سے پہلے سائز اور فنشنگ کے لیے جانچا جاتا ہے۔",
        },
      },
      // store footer: a Shop column, and "/#about" so the About link also works from inner pages
      footer: {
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
    theme: theme({ primary: "#7c4a1e", primaryFg: "#fff", secondary: "#3f2a14", accent: "#d4a373", accentFg: "#3f2a14", bg: "#fdf8f1", fg: "#2f2415", muted: "#f3e9dc", mutedFg: "#7a6752", border: "#e8dccb", heading: "Libre Baskerville", body: "Nunito Sans", radius: "md", dark: "#3f2a14" }),
    brief: {
      header: "Cream header, serif logotype, nav with small leather-brown underline.",
      hero: "Image-left, text-right hero with stitched-border card effect (dashed border), craft badges.",
      signature: "'Made by hand' about block with 3 process images; testimonials in leather-brown cards.",
      layout: "Warm paper background, serif headings, stitched dashed dividers.",
    },
    overrides: {
      hero: {
        eyebrow: { en: "Handmade in Charsadda & Multan", ur: "چارسدہ اور ملتان میں ہاتھ سے تیار" },
        title: { en: "Handmade leather, honest prices", ur: "ہاتھ سے بنا چمڑا، مناسب قیمتیں" },
        subtitle: {
          en: "Khussa, Peshawari chappal and leather shoes stitched by hand. Easy size exchange, cash on delivery.",
          ur: "ہاتھ سے سلے کھسے، پشاوری چپل اور چمڑے کے جوتے۔ آسان سائز تبدیلی، کیش آن ڈیلیوری۔",
        },
      },
      // real shoe categories instead of the pack's "Sale / up to 40% off" tile (/shop ignores ?tags=, and no demo
      // product is tagged sale) and "Best sellers" (just the featured sort)
      collections: {
        items: [
          { title: { en: "Men", ur: "مرد" }, subtitle: { en: "Peshawari chappal, formal & loafers", ur: "پشاوری چپل، فارمل اور لوفرز" }, image: "", href: "/shop/c/men" },
          { title: { en: "Women", ur: "خواتین" }, subtitle: { en: "Embroidered khussa & flats", ur: "کڑھائی والے کھسے اور فلیٹس" }, image: "", href: "/shop/c/women" },
          { title: { en: "Sports", ur: "اسپورٹس" }, subtitle: { en: "Running, cricket & football", ur: "رننگ، کرکٹ اور فٹبال" }, image: "", href: "/shop/c/sports" },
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
      },
      // the signature "made by hand" block: real starter copy instead of the generic "Tell your story…" instruction
      about: {
        eyebrow: { en: "Made by hand", ur: "ہاتھ کا کام" },
        title: { en: "Cut, stitched and finished by hand", ur: "ہاتھ سے کٹائی، سلائی اور فنشنگ" },
        body: {
          en: "Every pair starts as a hide in our Peshawar workshop. Our karigars cut the leather, stitch the upper and hand-finish the sole, the way their fathers taught them, then check the size before it is packed.",
          ur: "ہر جوڑا ہماری پشاور کی ورکشاپ میں چمڑے کی کھال سے شروع ہوتا ہے۔ ہمارے کاریگر چمڑا کاٹتے ہیں، اوپری حصہ سیتے ہیں اور تلا ہاتھ سے تیار کرتے ہیں، جیسے ان کے بزرگوں نے سکھایا، پھر پیک کرنے سے پہلے سائز جانچتے ہیں۔",
        },
      },
      // store footer: a Shop column, and "/#about" so the About link also works from inner pages
      footer: {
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
    theme: theme({ primary: "#2563eb", primaryFg: "#fff", secondary: "#0f172a", accent: "#22d3ee", accentFg: "#0f172a", bg: "#ffffff", fg: "#0f172a", muted: "#eff6ff", mutedFg: "#64748b", heading: "Sora", body: "Sora", radius: "lg", dark: "#0f172a" }),
    brief: {
      header: "Blue gradient header, white nav, glowing cart pill.",
      hero: "Diagonal split (clip-path) hero: blue panel with headline, photo panel right; speed-line decoration.",
      signature: "Feature tiles with big numbers (stats) and gradient borders; product cards with 'Fast delivery' chip.",
      layout: "Angled section edges via clip-path, rounded cards, blue/cyan gradients.",
      motion: "Fade-up on sections, hover lift.",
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
    features: ["Gold-framed collection portraits", "Oversized 2-column lookbook", "Serif micro-label typography"],
    demo: { name: "Maison Heel", city: "Lahore" },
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
    overrides: { collections: { title: { en: "Shop by occasion", ur: "موقع کے مطابق خریداری" }, items: [{ title: { en: "Birthday", ur: "سالگرہ" }, subtitle: { en: "Cakes, balloons, boxes", ur: "کیک، غبارے، گفٹ باکس" }, image: "", href: "/shop?q=birthday" }, { title: { en: "Eid", ur: "عید" }, subtitle: { en: "Eidi boxes & sweets", ur: "عیدی باکس اور مٹھائیاں" }, image: "", href: "/shop?q=eid" }, { title: { en: "Wedding", ur: "شادی" }, subtitle: { en: "Nikkah & valima gifts", ur: "نکاح اور ولیمہ کے تحائف" }, image: "", href: "/shop?q=wedding" }, { title: { en: "Anniversary", ur: "سالگرۂ شادی" }, subtitle: { en: "Flowers & personalised", ur: "پھول اور پرسنلائزڈ تحائف" }, image: "", href: "/shop?q=anniversary" }] }, banner: { eyebrow: { en: "Eid gifting", ur: "عید کے تحائف" }, title: { en: "Eidi boxes are here", ur: "عیدی باکس آ گئے" }, text: { en: "Hand-packed Eid hampers, sweets and Eidi envelopes, delivered the same day in the city with cash on delivery.", ur: "ہاتھ سے سجے عید ہیمپر، مٹھائیاں اور عیدی لفافے، شہر میں اسی دن ڈیلیوری اور کیش آن ڈیلیوری کے ساتھ۔" }, cta: { label: { en: "Shop Eid gifts", ur: "عید کے تحائف دیکھیں" }, href: "/shop?q=eid" } }, about: { body: { en: "We make gifting easy: hand-picked boxes, fresh flowers and personalised keepsakes, wrapped with care and delivered with your own message.", ur: "ہم تحفہ دینا آسان بناتے ہیں: چنے ہوئے گفٹ باکس، تازہ پھول اور پرسنلائزڈ تحائف، محبت سے پیک کیے اور آپ کے اپنے پیغام کے ساتھ پہنچائے گئے۔" } } },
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
    overrides: { banner: { eyebrow: { en: "Corporate", ur: "کارپوریٹ" }, title: { en: "Bulk & corporate gifting", ur: "بلک اور کارپوریٹ گفٹنگ" }, text: { en: "Branded hampers for clients and teams. Minimum 25 units, custom packaging available.", ur: "کلائنٹس اور ٹیموں کے لیے برانڈڈ ہیمپرز۔ کم از کم 25 یونٹس، کسٹم پیکیجنگ دستیاب۔" }, cta: { label: { en: "Request a quote", ur: "کوٹ حاصل کریں" }, href: "/contact" } }, about: { body: { en: "Every hamper is hand-packed in our studio with premium dry fruits, chocolates and keepsakes, finished with gold ribbon and your personal message. From family Eidi to branded corporate gifts, we deliver on time with cash on delivery.", ur: "ہر ہیمپر ہمارے اسٹوڈیو میں اعلیٰ ڈرائی فروٹ، چاکلیٹ اور یادگار تحائف کے ساتھ ہاتھ سے تیار کیا جاتا ہے، سنہری ربن اور آپ کے ذاتی پیغام کے ساتھ۔ گھر والوں کی عیدی سے لے کر برانڈڈ کارپوریٹ تحائف تک، ہم کیش آن ڈیلیوری کے ساتھ وقت پر پہنچاتے ہیں۔" } } },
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
    theme: theme({ primary: "#7c3aed", primaryFg: "#fff", secondary: "#2e1065", accent: "#fbbf24", accentFg: "#2e1065", bg: "#fdfcff", fg: "#2e1065", muted: "#f3efff", mutedFg: "#7c6f99", border: "#e9e2fb", heading: "Fredoka", body: "Karla", radius: "lg", dark: "#2e1065" }),
    brief: {
      header: "Slim lilac header, rounded logo mark, minimal nav, cart with heart icon.",
      hero: "Centered hero with big rounded headline, product mosaic (6 small images) below.",
      signature: "'Personalise it' step strip; product cards with dashed hover border.",
      layout: "Tidy 4-col grids, pastel lilac bands, hand-drawn underline on headings (CSS).",
    },
    overrides: {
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
      },
      // store footer: a Shop column, and "/#about" so the About link also works from inner pages
      footer: {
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
    features: ["'Personalise it' step strip", "Dashed hover border on product cards", "Compact occasions icon grid"],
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
      hero: "Full-bleed floral image with dark gradient, serif headline, gold CTA and 'Order by 4pm for same-day' note.",
      signature: "Featured products as large image-first cards with hover overlay price; promo as gold ribbon.",
      layout: "Dark botanical theme, gold accents, serif headings, generous imagery.",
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
    description: "Charcoal and ember palette, steel textures and a craftsmanship story for Damascus knife makers and export sellers.",
    style: ["dark", "craft", "premium"],
    theme: theme({ primary: "#f59e0b", primaryFg: "#1a1a1a", secondary: "#e5e5e5", secondaryFg: "#1a1a1a", accent: "#b91c1c", accentFg: "#fff", bg: "#141414", fg: "#ececec", muted: "#1f1f1f", mutedFg: "#a3a3a3", card: "#1b1b1b", border: "#2e2e2e", heading: "Cinzel", body: "Inter", radius: "sm", dark: "#0a0a0a" }),
    brief: {
      header: "Black header, engraved-style serif logo, amber nav underline, cart.",
      hero: "Hero with dark forge photo, ember glow gradient, headline in Cinzel, 'Worldwide shipping' badge.",
      signature: "Craft section as horizontal timeline with numbered steps; product cards show steel type chip (Damascus / 1095).",
      layout: "Dark, metallic borders, amber accents, specs tables prominent.",
    },
    features: ["Forge-lit dark theme", "Craft timeline with numbered steps", "Steel-type chip on product cards"],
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
    features: ["Centred masthead logo", "Products presented as catalogued exhibits", "Two-column craft essay with images"],
    demo: { name: "Steelcraft Heritage", city: "Wazirabad" },
  },
  {
    id: "blades-03",
    category: "blades",
    name: "Edge Outdoors",
    tagline: "Rugged outdoor & hunting knives",
    description: "Olive and blaze-orange, rugged type and gear-store layout for hunting, camping and tactical knives.",
    style: ["rugged", "outdoor", "bold"],
    theme: theme({ primary: "#ea580c", primaryFg: "#fff", secondary: "#1f2a1c", accent: "#84cc16", accentFg: "#1f2a1c", bg: "#f7f7f2", fg: "#1f2a1c", muted: "#e9ebe2", mutedFg: "#5f6b58", border: "#d9ddd0", heading: "Barlow Condensed", body: "Barlow", radius: "sm", dark: "#1f2a1c" }),
    brief: {
      header: "Olive header, condensed uppercase nav, orange 'Shop' button.",
      hero: "Outdoor photo hero with topographic-line overlay (CSS), headline in condensed caps, spec badges.",
      signature: "Product cards with blade length / steel / weight micro-specs row; features as icon list in olive.",
      layout: "Gear-store grid, sharp corners, orange CTAs, dark olive footer.",
    },
    overrides: {
      // outdoor-knife store in Sialkot (the pack eyebrow said "Hand-forged in Wazirabad")
      hero: { eyebrow: { en: "Field-tested in Sialkot", ur: "سیالکوٹ میں آزمودہ" } },
      // outdoor copy instead of the pack's clothing banner ("Eid collection is here… fresh styles")
      banner: {
        eyebrow: { en: "Trail season", ur: "ٹریکنگ کا موسم" },
        title: { en: "Gear up for the hills", ur: "پہاڑوں کے لیے تیار ہو جائیں" },
        text: {
          en: "Hunting knives, camp axes and leather sheaths built for Swat, Hunza and the Kaghan trails, with cash on delivery anywhere in Pakistan.",
          ur: "سوات، ہنزہ اور کاغان کے راستوں کے لیے شکاری چاقو، کیمپنگ کلہاڑیاں اور چمڑے کے غلاف، پاکستان بھر میں کیش آن ڈیلیوری کے ساتھ۔",
        },
        cta: { label: { en: "Shop outdoor gear", ur: "آؤٹ ڈور سامان دیکھیں" }, href: "/shop" },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "Edge Outdoors started in a Sialkot workshop making knives for local hunters and trekkers. Every blade is sharpened, balanced and field-tested before it ships, and we stand behind it with honest after-sales support.",
          ur: "ایج آؤٹ ڈورز نے سیالکوٹ کی ایک ورکشاپ میں مقامی شکاریوں اور ٹریکرز کے لیے چاقو بنانے سے آغاز کیا۔ ہر بلیڈ بھیجنے سے پہلے تیز، متوازن اور میدان میں آزمایا جاتا ہے، اور ہم فروخت کے بعد بھی ایمانداری سے ساتھ دیتے ہیں۔",
        },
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
    features: ["Blade length / steel / weight micro-specs on cards", "Olive icon feature list", "Rugged full-bleed hero"],
    demo: { name: "Edge Outdoors", city: "Sialkot" },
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
    features: ["Comparison-style features grid", "3 vertical craft cards", "Clean knife-on-white hero with chips"],
    demo: { name: "Kitchen Steel", city: "Wazirabad" },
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
      featuredProducts: { eyebrow: { en: "Top picks", ur: "بہترین انتخاب" }, title: { en: "Top picks this season", ur: "اس سیزن کے بہترین انتخاب" } },
      // sports copy instead of the fashion default ("Eid collection is here")
      banner: {
        eyebrow: { en: "Cricket season", ur: "کرکٹ سیزن" },
        title: { en: "Kit up for the new season", ur: "نئے سیزن کے لیے مکمل کٹ" },
        text: { en: "English willow bats, hard balls, pads and gloves, tested by club players and delivered anywhere in Pakistan with cash on delivery.", ur: "انگلش ولو بیٹ، ہارڈ بال، پیڈز اور گلوز، کلب کھلاڑیوں کے آزمودہ، پورے پاکستان میں کیش آن ڈیلیوری کے ساتھ۔" },
        cta: { label: { en: "Shop cricket gear", ur: "کرکٹ کا سامان خریدیں" }, href: "/shop" },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We started in Sialkot, the home of Pakistan's sports makers, supplying bats and balls to local clubs. Today we stock cricket, football and fitness gear from local workshops and trusted global brands, all checked before dispatch.",
          ur: "ہم نے سیالکوٹ سے آغاز کیا، جو پاکستان کے کھیلوں کے سامان کا گھر ہے، اور مقامی کلبوں کو بیٹ اور گیندیں فراہم کیں۔ آج ہمارے پاس مقامی ورکشاپس اور معتبر عالمی برانڈز کا کرکٹ، فٹبال اور فٹنس کا سامان موجود ہے، ہر چیز بھیجنے سے پہلے جانچی جاتی ہے۔",
        },
      },
      // brands strip is the template's signature: names render as text until the owner uploads logos
      brands: { title: { en: "Brands we stock", ur: "ہمارے برانڈز" }, logos: [{ name: "CA Sports" }, { name: "MB Malik" }, { name: "Ihsan" }, { name: "Gray-Nicolls" }, { name: "Kookaburra" }, { name: "Adidas" }, { name: "Puma" }, { name: "Yonex" }] },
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
    theme: theme({ primary: "#ef4444", primaryFg: "#fff", secondary: "#f5f5f5", secondaryFg: "#0a0a0a", accent: "#fbbf24", accentFg: "#0a0a0a", bg: "#0f0f0f", fg: "#f5f5f5", muted: "#1a1a1a", mutedFg: "#a3a3a3", card: "#161616", border: "#2a2a2a", heading: "Anton", body: "Inter", radius: "sm", dark: "#000000" }),
    brief: {
      header: "Black header, Anton logo, red underline nav.",
      hero: "Dark gym photo, red diagonal stripe, huge headline, stats row under hero.",
      signature: "Product cards with weight/size chips; features as red-numbered list.",
      layout: "Dark, aggressive, red accents, big type.",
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
    theme: theme({ primary: "#0284c7", primaryFg: "#fff", secondary: "#0c4a6e", accent: "#fb923c", accentFg: "#0c4a6e", bg: "#ffffff", fg: "#0c4a6e", muted: "#f0f9ff", mutedFg: "#5b7a8c", heading: "Baloo 2", body: "Nunito", radius: "xl", dark: "#0c4a6e" }),
    brief: {
      header: "Blue rounded header, playful logo, orange cart pill.",
      hero: "Rounded blob image, bouncy headline, three colourful badges.",
      signature: "Collections as circular icons; testimonials as speech bubbles.",
      layout: "Rounded, bright, alternating pastel bands.",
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
    theme: theme({ primary: "#166534", primaryFg: "#fff", secondary: "#1c1917", accent: "#d97706", accentFg: "#fff", bg: "#fbfaf6", fg: "#1c1917", muted: "#f0eee6", mutedFg: "#6b675e", border: "#e2dfd3", heading: "Bricolage Grotesque", body: "Inter", radius: "md", dark: "#1c1917" }),
    brief: {
      header: "Sand header, green logo, nav with mountain icon accent.",
      hero: "Mountain photo hero with gradient, headline, 'Gear checklist' CTA.",
      signature: "Collections as wide landscape tiles; features with trail icons.",
      layout: "Earthy, wide imagery, green CTAs.",
    },
    features: ["Wide landscape collection tiles", "Trail-icon features", "Outdoor hero with altitude badge"],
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
    overrides: { banner: { eyebrow: { en: "Teams & academies", ur: "ٹیمیں اور اکیڈمیاں" }, title: { en: "Custom team kits & printing", ur: "کسٹم ٹیم کٹس اور پرنٹنگ" }, text: { en: "Jerseys, numbers and logos for your club or school team. Bulk discounts from 15 pieces.", ur: "آپ کے کلب یا اسکول ٹیم کے لیے جرسیاں، نمبر اور لوگو۔ 15 پیس سے بلک ڈسکاؤنٹ۔" }, cta: { label: { en: "Request a quote", ur: "کوٹ حاصل کریں" }, href: "/contact" } } },
    features: ["Custom team-kits lead banner", "Brands strip", "Clean court-line grid layout"],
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
      banner: { eyebrow: { en: "Upgrade offer", ur: "اپ گریڈ آفر" }, title: { en: "Trade in your old phone", ur: "پرانا فون دیں، نیا لیں" }, text: { en: "Get the best exchange value on your old mobile or laptop against a new PTA-approved device, with official warranty.", ur: "نئے PTA منظور شدہ ڈیوائس کے بدلے اپنے پرانے موبائل یا لیپ ٹاپ کی بہترین قیمت پائیں، آفیشل وارنٹی کے ساتھ۔" }, cta: { label: { en: "Shop new arrivals", ur: "نئی آمد دیکھیں" }, href: "/shop?sort=newest" } },
      about: { body: { en: "Genuine mobiles, laptops and accessories with official brand warranty. Every device is checked before dispatch and delivered with cash on delivery across Pakistan.", ur: "آفیشل برانڈ وارنٹی کے ساتھ اصلی موبائل، لیپ ٹاپ اور ایکسیسریز۔ ہر ڈیوائس بھیجنے سے پہلے چیک کی جاتی ہے اور پورے پاکستان میں کیش آن ڈیلیوری کے ساتھ پہنچائی جاتی ہے۔" } },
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
    theme: theme({ primary: "#8b5cf6", primaryFg: "#fff", secondary: "#e2e8f0", secondaryFg: "#0b0b12", accent: "#22d3ee", accentFg: "#0b0b12", bg: "#0b0b12", fg: "#e2e8f0", muted: "#151527", mutedFg: "#94a3b8", card: "#12122a", border: "#262646", heading: "Orbitron", body: "Inter", radius: "md", dark: "#06060c" }),
    brief: {
      header: "Dark header with neon gradient bottom border, Orbitron logo.",
      hero: "Dark hero with glowing gradient orbs, product image, neon CTA.",
      signature: "Glow-border product cards; specs as monospace chips.",
      layout: "Dark neon, gradient borders, grid.",
      motion: "Subtle glow pulse on CTA.",
    },
    overrides: {
      banner: { eyebrow: { en: "Build your rig", ur: "اپنا سیٹ اپ بنائیں" }, title: { en: "Gaming gear, tested and ready", ur: "گیمنگ گیئر، چیک شدہ اور تیار" }, text: { en: "Controllers, headsets, keyboards and gaming laptops with official warranty. Tell us your budget and we will suggest the right setup.", ur: "آفیشل وارنٹی کے ساتھ کنٹرولرز، ہیڈسیٹس، کی بورڈز اور گیمنگ لیپ ٹاپس۔ اپنا بجٹ بتائیں، ہم صحیح سیٹ اپ تجویز کریں گے۔" }, cta: { label: { en: "Shop gaming gear", ur: "گیمنگ گیئر دیکھیں" }, href: "/shop" } },
      about: { body: { en: "Gamers ourselves, we stock genuine consoles, laptops and accessories with official warranty. Every item is tested before dispatch and delivered with cash on delivery across Pakistan.", ur: "ہم خود گیمرز ہیں، اس لیے آفیشل وارنٹی کے ساتھ اصلی کنسولز، لیپ ٹاپس اور ایکسیسریز رکھتے ہیں۔ ہر آئٹم بھیجنے سے پہلے ٹیسٹ کیا جاتا ہے اور پورے پاکستان میں کیش آن ڈیلیوری کے ساتھ پہنچایا جاتا ہے۔" } },
    },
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
    theme: theme({ primary: "#0f766e", primaryFg: "#fff", secondary: "#134e4a", accent: "#f97316", accentFg: "#fff", bg: "#fbfbf9", fg: "#1f2937", muted: "#f0f4f2", mutedFg: "#5f6f6a", heading: "Figtree", body: "Figtree", radius: "lg", dark: "#134e4a" }),
    brief: {
      header: "Cream header, teal logo, phone number prominent, cart.",
      hero: "Split hero with appliance image and 'Installation included' badges; trust row (warranty, COD, service).",
      signature: "Banner as 'Solar & inverter solutions' lead capture; features with service icons.",
      layout: "Warm neutral, teal CTAs, orange highlights.",
    },
    overrides: {
      banner: { eyebrow: { en: "Solar", ur: "سولر" }, title: { en: "Solar & inverter packages", ur: "سولر اور انورٹر پیکجز" }, text: { en: "Beat load-shedding with net-metering-ready solar systems. Free site survey anywhere in the city.", ur: "نیٹ میٹرنگ کے لیے تیار سولر سسٹمز کے ساتھ لوڈ شیڈنگ کو شکست دیں۔ شہر میں کہیں بھی مفت سائٹ سروے۔" }, cta: { label: { en: "Get a free survey", ur: "مفت سروے حاصل کریں" }, href: "/contact" } },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: { body: { en: "A family-run appliance store for fridges, ACs, washing machines, inverters and solar systems. We sell genuine stock with official warranty, install at your home and stay a phone call away for after-sales service.", ur: "فریج، اے سی، واشنگ مشین، انورٹر اور سولر سسٹمز کا ایک خاندانی اسٹور۔ ہم آفیشل وارنٹی کے ساتھ اصلی سامان فروخت کرتے ہیں، گھر پر انسٹالیشن کرتے ہیں اور آفٹر سیلز سروس کے لیے بس ایک فون کال کی دوری پر ہیں۔" } },
    },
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
      },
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
    theme: theme({ primary: "#16a34a", primaryFg: "#fff", secondary: "#14532d", accent: "#fbbf24", accentFg: "#14532d", bg: "#f9fdf9", fg: "#14532d", muted: "#ecfdf5", mutedFg: "#4d7c5e", border: "#d1fae5", heading: "Nunito", body: "Nunito", radius: "xl", dark: "#14532d" }),
    brief: {
      header: "Green rounded header, white logo, WhatsApp order button.",
      hero: "Rounded image, friendly headline, 'Order by WhatsApp' and 'Upload prescription' CTAs.",
      signature: "Wellness categories as pastel rounded tiles; prescription CTA as a card with icon steps.",
      layout: "Rounded, pastel green, warm and accessible.",
    },
    overrides: {
      // brief: hero CTAs are "Order by WhatsApp" + "Upload prescription" (was "Shop now" + "Upload prescription")
      hero: {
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
      // four points fill the 2x2 icon grid (the pack default has three, leaving an empty cell)
      prescriptionCta: {
        points: [
          { text: { en: "Licensed pharmacist verification", ur: "لائسنس یافتہ فارماسسٹ کی تصدیق" } },
          { text: { en: "Genuine medicines only", ur: "صرف اصلی ادویات" } },
          { text: { en: "Discreet, same-day delivery in city", ur: "شہر میں رازداری کے ساتھ اسی دن ڈیلیوری" } },
          { text: { en: "Dosage questions answered on WhatsApp", ur: "خوراک سے متعلق سوالات کے جواب واٹس ایپ پر" } },
        ],
      },
      // pharmacy copy instead of the generic "Eid collection is here" fashion banner
      banner: {
        eyebrow: { en: "Family wellness", ur: "خاندانی صحت" },
        title: { en: "Vitamins and daily care for the whole family", ur: "پورے خاندان کے لیے وٹامنز اور روزمرہ نگہداشت" },
        text: { en: "Multivitamins, calcium, baby care and BP monitors: genuine stock, fair prices and cash on delivery across the city.", ur: "ملٹی وٹامنز، کیلشیم، بچوں کی نگہداشت اور بی پی مانیٹر: اصلی اسٹاک، مناسب قیمتیں اور پورے شہر میں کیش آن ڈیلیوری۔" },
        cta: { label: { en: "Shop vitamins", ur: "وٹامنز دیکھیں" }, href: "/shop/c/vitamins" },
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
    description: "App-like layout with sticky search, quick reorder emphasis, delivery ETA and a bold red-white palette.",
    style: ["app-like", "fast", "bold"],
    theme: theme({ primary: "#dc2626", primaryFg: "#fff", secondary: "#111827", accent: "#0ea5e9", accentFg: "#fff", bg: "#ffffff", fg: "#111827", muted: "#f9fafb", mutedFg: "#6b7280", heading: "Urbanist", body: "Inter", radius: "lg", dark: "#111827" }),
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
          { text: "60-min delivery", icon: "Timer" },
          { text: "Cash on Delivery", icon: "BadgeCheck" },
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
      // pharmacy copy instead of the generic "Eid collection is here" fashion banner
      banner: {
        eyebrow: { en: "Express delivery", ur: "فوری ڈیلیوری" },
        title: { en: "Out of medicine at night? We deliver in 60 minutes", ur: "رات کو دوا ختم ہو گئی؟ ہم 60 منٹ میں پہنچاتے ہیں" },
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
    },
    features: ["App-style category chip scroll row", "Floating 'Upload prescription' card", "Delivery-time step features"],
    demo: { name: "MediDash", city: "Karachi" },
  },
];
