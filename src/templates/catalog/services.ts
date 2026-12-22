import { theme, type Blueprint } from "@/templates/catalog/index";

/** 18 service-type templates: realestate 3 · gym 5 · law 6 · printing 4 */
export const serviceBlueprints: Blueprint[] = [
  /* ───────── REAL ESTATE (3) ───────── */
  {
    id: "realestate-01",
    category: "realestate",
    name: "Estate Prime",
    tagline: "Classic navy & gold property agency",
    description: "Trust-first navy and gold with a property search hero, featured listings grid and area tiles for established agencies.",
    style: ["classic", "trust", "navy"],
    theme: theme({ primary: "#1e3a8a", primaryFg: "#fff", secondary: "#0f172a", accent: "#d4af37", accentFg: "#0f172a", bg: "#ffffff", fg: "#0f172a", muted: "#f1f5f9", mutedFg: "#64748b", heading: "Playfair Display", body: "Inter", radius: "md", dark: "#0f172a" }),
    brief: {
      header: "White header, navy serif logo, nav, gold 'List your property'.",
      hero: "Skyline/house photo with PropertySearch bar card (purpose, type, city, price).",
      signature: "Featured properties grid with purpose badges; areas as photo tiles; agents row.",
      layout: "Classic grid, navy/gold, serif headings.",
    },
    overrides: {
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "For over two decades we have helped families and investors buy, sell and rent with confidence, with every listing verified for clear title and every deal handled through to transfer.",
          ur: "بیس سال سے زیادہ عرصے سے ہم خاندانوں اور سرمایہ کاروں کو اعتماد کے ساتھ پراپرٹی خریدنے، بیچنے اور کرائے پر لینے میں مدد دے رہے ہیں۔ ہر لسٹنگ کی ملکیت کی تصدیق کی جاتی ہے اور ہر سودا ٹرانسفر تک مکمل کروایا جاتا ہے۔",
        },
      },
      // Lahore demo: every tile is scoped to the city (the pack's "Bahria" / "Gulberg" links also listed
      // Islamabad and Karachi homes) and "Johar Town", which had no listings, is replaced by Bedian Road farmhouses
      areas: {
        items: [
          { name: { en: "DHA Lahore", ur: "ڈی ایچ اے لاہور" }, image: "", href: "/properties?city=Lahore&q=DHA", note: { en: "Plots, houses, commercial", ur: "پلاٹ، گھر، کمرشل" } },
          { name: { en: "Bahria Town Lahore", ur: "بحریہ ٹاؤن لاہور" }, image: "", href: "/properties?city=Lahore&q=Bahria", note: { en: "Ready houses & plots", ur: "تیار گھر اور پلاٹ" } },
          { name: { en: "Gulberg", ur: "گلبرگ" }, image: "", href: "/properties?city=Lahore&q=Gulberg", note: { en: "Apartments & offices", ur: "اپارٹمنٹ اور دفاتر" } },
          { name: { en: "Bedian Road", ur: "بیدیاں روڈ" }, image: "", href: "/properties?city=Lahore&q=Bedian", note: { en: "Farmhouses", ur: "فارم ہاؤسز" } },
        ],
      },
      // contact-form subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects), so the
      // "List your property" and "Get free valuation" CTAs, which both open /contact, find a matching subject there; the
      // same list in the template is only the fallback for a tenant who empties it
      contact: {
        subjects: [
          { en: "Buy a property", ur: "پراپرٹی خریدنا" },
          { en: "Rent a property", ur: "پراپرٹی کرائے پر لینا" },
          { en: "Sell / list my property", ur: "اپنی پراپرٹی بیچنا / لسٹ کروانا" },
          { en: "Free valuation", ur: "مفت تخمینہ" },
          { en: "Transfer & documents", ur: "ٹرانسفر اور دستاویزات" },
          { en: "Other", ur: "دیگر" },
        ],
      },
    },
    demo: { name: "Estate Prime", city: "Lahore" },
  },
  {
    id: "realestate-02",
    category: "realestate",
    name: "Urban Nest",
    tagline: "Modern minimal, apartments & rentals",
    description: "Minimal black-and-white with a single accent, map-like feel and card grid for apartments, rentals and city living.",
    style: ["minimal", "modern", "rental"],
    theme: theme({ primary: "#111827", primaryFg: "#fff", secondary: "#111827", accent: "#10b981", accentFg: "#052e16", bg: "#ffffff", fg: "#111827", muted: "#f9fafb", mutedFg: "#6b7280", heading: "Manrope", body: "Manrope", radius: "lg", dark: "#111827" }),
    brief: {
      header: "Minimal header, wordmark, search icon, 'Rent' / 'Buy' toggle in nav.",
      hero: "Search-first hero (large search bar centred), headline small, key stats.",
      signature: "Property cards with large photos and minimal meta; areas as text list with counts.",
      layout: "Minimal, rounded-lg cards, green accent.",
    },
    overrides: {
      // the pack subtitle led with plots and commercial property; this brand is apartments and rentals
      hero: {
        eyebrow: { en: "Apartments · Houses · Offices", ur: "اپارٹمنٹ · گھر · دفاتر" },
        title: { en: "Find a place you'll love to live", ur: "ایسا گھر تلاش کریں جہاں رہنا آپ کو پسند ہو" },
        subtitle: {
          en: "Apartments, family homes and offices to rent or buy, with verified listings and viewings on your schedule.",
          ur: "کرائے یا خریداری کے لیے اپارٹمنٹ، فیملی گھر اور دفاتر، تصدیق شدہ لسٹنگز اور آپ کے وقت کے مطابق وزٹ کے ساتھ۔",
        },
      },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We help city renters, buyers and landlords find the right apartment, house or office, with verified listings, honest rent and price guidance, and viewings arranged around your schedule.",
          ur: "ہم شہر میں کرایہ داروں، خریداروں اور مالکان کو صحیح اپارٹمنٹ، گھر یا دفتر ڈھونڈنے میں مدد دیتے ہیں۔ تصدیق شدہ لسٹنگز، کرائے اور قیمت پر دیانت دار رہنمائی، اور آپ کے وقت کے مطابق وزٹ۔",
        },
        // the pack's highlights (file verified / honest valuations / support until transfer) repeated the "Why work
        // with us" items two sections above; two facts that section does not cover, one row of two
        highlights: [
          { text: { en: "Weekend viewings", ur: "ہفتہ اور اتوار کو بھی وزٹ" }, icon: "CalendarCheck" },
          { text: { en: "Video tours for overseas clients", ur: "بیرونِ ملک کلائنٹس کے لیے ویڈیو ٹور" }, icon: "Video" },
        ],
      },
      // "20 yrs" renders as "yrs 20" in Urdu (RTL); a numeric value plus a localized label reads right in both
      stats: {
        items: [
          { value: "1,500+", label: { en: "Properties sold", ur: "پراپرٹیز فروخت" } },
          { value: "20+", label: { en: "Years in business", ur: "سال سے کاروبار میں" } },
          { value: "300+", label: { en: "Active listings", ur: "فعال لسٹنگز" } },
          { value: "98%", label: { en: "Client satisfaction", ur: "کلائنٹ اطمینان" } },
        ],
      },
      // the demo city is Karachi: the pack's Lahore areas listed nothing local and showed no counts
      areas: {
        items: [
          { name: { en: "DHA Karachi", ur: "ڈی ایچ اے کراچی" }, image: "", href: "/properties?city=Karachi&q=DHA", note: { en: "Apartments & houses", ur: "اپارٹمنٹ اور گھر" } },
          { name: { en: "Clifton", ur: "کلفٹن" }, image: "", href: "/properties?q=Clifton", note: { en: "Sea-side bungalows", ur: "سمندر کے قریب بنگلے" } },
          { name: { en: "Bahria Town Karachi", ur: "بحریہ ٹاؤن کراچی" }, image: "", href: "/properties?q=Bahria%20Town%20Karachi", note: { en: "Plots & ready homes", ur: "پلاٹ اور تیار گھر" } },
        ],
      },
      // rental-first subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects; /contact
      // otherwise showed the generic list). "List your property" and "Get free valuation" both open /contact, so each
      // has a matching subject; the template's own list is only the fallback for a tenant who empties this one
      contact: {
        subjects: [
          { en: "Rent a property", ur: "پراپرٹی کرائے پر لینا" },
          { en: "Buy a property", ur: "پراپرٹی خریدنا" },
          { en: "List my property", ur: "اپنی پراپرٹی لسٹ کروانا" },
          { en: "Free valuation", ur: "مفت تخمینہ" },
          { en: "Other", ur: "دیگر" },
        ],
      },
    },
    demo: { name: "Urban Nest Realty", city: "Karachi" },
  },
  {
    id: "realestate-03",
    category: "realestate",
    name: "Plot Point",
    tagline: "Plots & investment, green & earth",
    description: "Earthy green and sand for plot dealers and investment advisors in Bahria Town, DHA and new housing societies.",
    style: ["investment", "earthy", "plots"],
    // AA contrast: white on the amber accent was 3.2:1 (WhatsApp button, "Featured" badges, CTA button);
    // stone-900 text on the same amber is 5.4:1 and keeps the green/amber look.
    // primary one step deeper than green-700 (#15803d): green text on its own 10% tint (agent specialty chips) was
    // 4.22:1 and on the muted bands 4.51:1; #15763a gives 4.76 / 5.12 (white on the green header 5.0 -> 5.7).
    theme: theme({ primary: "#15763a", primaryFg: "#fff", secondary: "#14532d", accent: "#d97706", accentFg: "#1c1917", bg: "#fbfaf6", fg: "#1c1917", muted: "#f0f4ee", mutedFg: "#5f6b5a", border: "#e2e6dc", heading: "Sora", body: "Inter", radius: "sm", dark: "#14532d" }),
    brief: {
      header: "Green header, logo, nav, WhatsApp button.",
      hero: "Map-style background (CSS grid lines), headline about investment, society chips.",
      signature: "Areas as society cards with 'from Rs' notes; stats emphasised (ROI, plots sold); process for transfer.",
      layout: "Grid motifs, green/amber, data-forward.",
    },
    overrides: {
      hero: { eyebrow: { en: "Plots · Files · Investment", ur: "پلاٹ · فائلیں · سرمایہ کاری" }, title: { en: "Invest in Pakistan's fastest-growing societies", ur: "پاکستان کی تیزی سے ترقی کرتی سوسائٹیوں میں سرمایہ کاری کریں" } },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We help families and overseas Pakistanis invest in plots and files in DHA, Bahria Town and new housing societies, with verified documents, honest market rates and every deal handled through to transfer.",
          ur: "ہم خاندانوں اور بیرونِ ملک پاکستانیوں کو ڈی ایچ اے، بحریہ ٹاؤن اور نئی ہاؤسنگ سوسائٹیوں میں پلاٹ اور فائلوں میں سرمایہ کاری میں مدد دیتے ہیں۔ تصدیق شدہ دستاویزات، ایماندار مارکیٹ ریٹ اور ہر سودا ٹرانسفر تک مکمل۔",
        },
        // pinned: the seeded About photo was the first photo of the "10 Marla House – DHA Phase 2" listing, which
        // the featured cards show a few sections above
        image: "https://images.unsplash.com/photo-1523217582562-09d0def993a6?w=1200&q=80&auto=format&fit=crop",
      },
      // "20 yrs" renders as "yrs 20" in Urdu (RTL) and stays English; numeric values plus localized labels read right in both
      stats: {
        items: [
          { value: "1,200+", label: { en: "Plots & files sold", ur: "پلاٹ اور فائلیں فروخت" } },
          { value: "15+", label: { en: "Years in business", ur: "سال سے کاروبار میں" } },
          { value: "40+", label: { en: "Societies covered", ur: "سوسائٹیز" } },
          { value: "98%", label: { en: "Client satisfaction", ur: "کلائنٹ اطمینان" } },
        ],
      },
      // the demo city is Islamabad (the pack's areas are Lahore societies); notes follow the brief's "from Rs" style
      areas: {
        items: [
          { name: { en: "DHA Islamabad", ur: "ڈی ایچ اے اسلام آباد" }, image: "", href: "/properties?city=Islamabad&q=DHA", note: { en: "Houses from Rs 5.2 crore", ur: "گھر 5.2 کروڑ روپے سے" } },
          { name: { en: "Bahria Enclave", ur: "بحریہ انکلیو" }, image: "", href: "/properties?q=Bahria%20Enclave", note: { en: "Plots from Rs 2.1 crore", ur: "پلاٹ 2.1 کروڑ روپے سے" } },
          { name: { en: "Gulberg Greens", ur: "گلبرگ گرینز" }, image: "", href: "/properties?q=Gulberg%20Greens", note: { en: "Rentals from Rs 95,000/month", ur: "کرایہ 95,000 روپے ماہانہ سے" } },
          // pinned: the seeded tile was a suburban house with a double garage, next to "Offices & commercial"
          { name: { en: "Blue Area", ur: "بلیو ایریا" }, image: "https://images.unsplash.com/photo-1579632652768-6cb9dcf85912?w=800&q=80&auto=format&fit=crop", href: "/properties?q=Blue%20Area", note: { en: "Offices & commercial", ur: "دفاتر اور کمرشل" } },
        ],
      },
      // the brief asks for a transfer process rather than the generic viewing steps
      process: {
        steps: [
          { title: { en: "Pick a plot or file", ur: "پلاٹ یا فائل منتخب کریں" }, text: { en: "Budget, society, size and block.", ur: "بجٹ، سوسائٹی، سائز اور بلاک۔" }, icon: "MapPinned" },
          { title: { en: "Verify the documents", ur: "دستاویزات کی تصدیق" }, text: { en: "We check the allotment, NOC and dues with the society.", ur: "ہم سوسائٹی سے الاٹمنٹ، این او سی اور واجبات چیک کرتے ہیں۔" }, icon: "FileSearch" },
          { title: { en: "Token, payment and transfer", ur: "بیعانہ، ادائیگی اور ٹرانسفر" }, text: { en: "Transfer at the society office, handled by us.", ur: "سوسائٹی دفتر میں ٹرانسفر، ہماری نگرانی میں۔" }, icon: "FileCheck" },
        ],
      },
      // footer: add Properties, Areas and Agents; "/#about" so the About link also works from inner pages
      footer: {
        about: { en: "Plots, files and investment advice in DHA, Bahria Town and new housing societies.", ur: "ڈی ایچ اے، بحریہ ٹاؤن اور نئی ہاؤسنگ سوسائٹیوں میں پلاٹ، فائلیں اور سرمایہ کاری کا مشورہ۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Properties", ur: "پراپرٹیز" }, href: "/properties" },
              { label: { en: "Areas", ur: "علاقے" }, href: "/#areas" },
              { label: { en: "Agents", ur: "ایجنٹس" }, href: "/team" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
      // plot-dealer subjects on the home block and /contact alike (ContactBlock reads contact.data.subjects; the
      // template's own list is only the fallback for a tenant who empties it)
      contact: {
        subjects: [
          { en: "Plot", ur: "پلاٹ" },
          { en: "File", ur: "فائل" },
          { en: "Investment advice", ur: "سرمایہ کاری کا مشورہ" },
          { en: "Sell my plot", ur: "اپنا پلاٹ بیچیں" },
          { en: "Other", ur: "دیگر" },
        ],
      },
    },
    demo: { name: "Plot Point Advisors", city: "Islamabad" },
  },

  /* ───────── GYM (5) ───────── */
  {
    id: "gym-01",
    category: "gym",
    name: "IronPulse",
    tagline: "Dark, aggressive, red",
    description: "Black and red high-intensity look with big condensed type, plans and timetable for strength gyms.",
    style: ["dark", "intense", "red"],
    // primary #dc2626 (was #ef4444): white labels on the red buttons, badges, "Today" chips and the inner-page hero
    // reach AA (4.8:1, was 3.8:1). Small red text on the near-black page uses the template's lighter red ink.
    theme: theme({ primary: "#dc2626", primaryFg: "#fff", secondary: "#7f1d1d", secondaryFg: "#fff", accent: "#fbbf24", accentFg: "#0a0a0a", bg: "#0a0a0a", fg: "#f5f5f5", muted: "#161616", mutedFg: "#a3a3a3", card: "#121212", border: "#262626", heading: "Anton", body: "Inter", radius: "sm", dark: "#000000" }),
    brief: {
      header: "Black header, Anton logo, red 'Join now'.",
      hero: "Dark gym photo, huge headline, red diagonal accent, stats row.",
      signature: "Plans as dark cards with red popular badge; timetable in dark table; transformations gallery.",
      layout: "Dark, sharp, red accents, big type.",
    },
    // The home contact block offered Membership / Personal training / Group classes / Other, while /contact showed the
    // generic category list (General enquiry … Complaint). Stored on the contact section, one list serves both forms.
    overrides: {
      contact: {
        subjects: [
          { en: "Membership", ur: "ممبرشپ" },
          { en: "Personal training", ur: "پرسنل ٹریننگ" },
          { en: "Group classes", ur: "گروپ کلاسز" },
          { en: "Other", ur: "دیگر" },
        ],
      },
    },
    demo: { name: "IronPulse Gym", city: "Lahore" },
  },
  {
    id: "gym-02",
    category: "gym",
    name: "FitFam",
    tagline: "Friendly community, teal & coral",
    description: "Bright teal and coral, rounded and welcoming for family gyms with ladies sections and group classes.",
    style: ["friendly", "community", "bright"],
    // AA contrast: white text on the original teal #0d9488 (3.7:1) and coral #fb7185 (2.7:1) failed on buttons,
    // badges and banners; teal-700 (5.5:1) and a deeper coral (4.6:1) keep the palette and pass.
    theme: theme({ primary: "#0f766e", primaryFg: "#fff", secondary: "#134e4a", accent: "#dc2f4e", accentFg: "#fff", bg: "#ffffff", fg: "#1f2937", muted: "#f0fdfa", mutedFg: "#5b6b6a", heading: "Outfit", body: "Nunito", radius: "xl", dark: "#134e4a" }),
    brief: {
      header: "White header, teal logo, rounded nav, coral 'Free trial'.",
      hero: "Rounded photo collage, friendly headline, 'Ladies timings' badge.",
      signature: "Classes timetable with colour-coded chips; trainers as circle cards; BMI calculator card.",
      layout: "Rounded, bright, friendly.",
    },
    // Copy that agrees with the rest of the page: the gym pack's stats claim "15 trainers" and "40+ weekly classes"
    // next to a 4-trainer team and a 12-class timetable, and its banner offers a "first week free" while the hero
    // and FAQ promise a free first session. Reviews come from members, not customers. The plans subtitle matches
    // /plans ("Upgrade or pause any time") instead of "Cancel anytime", which prepaid quarterly/annual plans contradict.
    overrides: {
      plans: { subtitle: { en: "No hidden fees. Upgrade or pause any time.", ur: "کوئی پوشیدہ فیس نہیں۔ کسی بھی وقت اپ گریڈ یا روکیں۔" } },
      stats: { items: [{ value: "2,000+", label: { en: "Members", ur: "ممبرز" } }, { value: "7", label: { en: "Days open a week", ur: "ہفتے میں کھلے دن" } }, { value: "10+", label: { en: "Weekly classes", ur: "ہفتہ وار کلاسز" } }, { value: "12,000", label: { en: "Sq ft facility", ur: "مربع فٹ کی سہولت" } }] },
      testimonials: { title: { en: "What our members say", ur: "ہمارے ممبرز کیا کہتے ہیں" } },
      cta: { title: { en: "Your first session is free", ur: "پہلا سیشن مفت ہے" } },
    },
    demo: { name: "FitFam Family Gym", city: "Rawalpindi" },
  },
  {
    id: "gym-03",
    category: "gym",
    name: "Zen Studio",
    tagline: "Yoga & pilates, calm sage",
    description: "Calm sage and cream, serif type and soft imagery for yoga, pilates and wellness studios.",
    style: ["calm", "wellness", "serif"],
    // mutedFg #5f675f: the earlier #6f776f measured 4.42:1 on the cream bg and 4.01:1 on the stone band (WCAG AA
    // needs 4.5 for body text: subtitles, stat labels, contact labels, chips). Now 5.6:1 / 5.1:1, same grey-sage.
    theme: theme({ primary: "#4f6f52", primaryFg: "#fff", secondary: "#2f3e30", accent: "#e8c07d", accentFg: "#2f3e30", bg: "#fbfaf6", fg: "#2f3e30", muted: "#f0efe8", mutedFg: "#5f675f", border: "#e3e2d8", heading: "Cormorant Garamond", body: "DM Sans", radius: "lg", dark: "#2f3e30" }),
    brief: {
      header: "Cream header, serif logo, minimal nav.",
      hero: "Soft photo, serif headline, single CTA 'Book a class'.",
      signature: "Classes as a calm weekly list; plans as minimal cards; testimonials as quotes.",
      layout: "Calm, spacious, serif, sage.",
    },
    // Studio copy: the gym pack defaults talk about weights, cardio floors and "more than a gym".
    overrides: {
      hero: {
        eyebrow: { en: "Yoga · Pilates · Meditation", ur: "یوگا · پیلاٹیز · مراقبہ" },
        title: { en: "Move gently. Breathe deeply.", ur: "نرمی سے حرکت کریں۔ گہری سانس لیں۔" },
        subtitle: { en: "Small, calm classes with certified instructors, separate ladies batches and flexible plans. Your first class is free.", ur: "سرٹیفائیڈ انسٹرکٹرز کے ساتھ چھوٹی، پُرسکون کلاسیں، خواتین کے علیحدہ بیچ اور لچکدار پلانز۔ پہلی کلاس مفت۔" },
        badges: [{ text: { en: "Certified instructors", ur: "سرٹیفائیڈ انسٹرکٹرز" }, icon: "BadgeCheck" }, { text: { en: "Ladies batches", ur: "خواتین کے بیچ" }, icon: "Clock" }],
      },
      // Numbers a small studio can stand behind: the demo has 4 teachers and ~10 classes a week, so no
      // "8 instructors / 30+ classes" claims that the team and timetable sections below contradict.
      stats: { items: [{ value: "800+", label: { en: "Members", ur: "ممبرز" } }, { value: "12", label: { en: "Years of practice", ur: "سال کا تجربہ" } }, { value: "10+", label: { en: "Weekly classes", ur: "ہفتہ وار کلاسز" } }, { value: "3", label: { en: "Practice rooms", ur: "پریکٹس رومز" } }] },
      // Studio subjects for both contact forms (home and /contact); the gym category list offers "Membership /
      // Personal training". Same list as the template's home fallback.
      contact: { subjects: [{ en: "Yoga", ur: "یوگا" }, { en: "Pilates", ur: "پیلاٹیز" }, { en: "Meditation", ur: "مراقبہ" }, { en: "Private session", ur: "پرائیویٹ سیشن" }, { en: "Other", ur: "دیگر" }] },
      features: {
        eyebrow: { en: "The studio", ur: "اسٹوڈیو" },
        title: { en: "A quiet space to practise", ur: "مشق کے لیے ایک پُرسکون جگہ" },
        items: [
          { icon: "Flower2", title: { en: "Yoga studio", ur: "یوگا اسٹوڈیو" }, text: { en: "Hatha, vinyasa and restorative classes.", ur: "ہتھا، وِنیاسا اور ریسٹوریٹو کلاسیں۔" } },
          { icon: "Activity", title: { en: "Pilates reformers", ur: "پیلاٹیز ریفارمرز" }, text: { en: "Mat and reformer sessions in small groups.", ur: "چھوٹے گروپس میں میٹ اور ریفارمر سیشنز۔" } },
          { icon: "Wind", title: { en: "Meditation room", ur: "مراقبہ روم" }, text: { en: "Guided breathing and mindfulness.", ur: "رہنمائی کے ساتھ سانس اور ذہن سازی۔" } },
          { icon: "Users", title: { en: "Ladies batches", ur: "خواتین کے بیچ" }, text: { en: "Women-only classes with female instructors.", ur: "خواتین انسٹرکٹرز کے ساتھ صرف خواتین کی کلاسیں۔" } },
        ],
      },
      about: {
        title: { en: "A calm corner of the city", ur: "شہر کا ایک پُرسکون گوشہ" },
        body: { en: "We opened our studio for people who want to move, stretch and breathe without the noise of a big gym. Classes stay small, instructors know you by name and every level is welcome.", ur: "ہم نے یہ اسٹوڈیو ان لوگوں کے لیے کھولا جو بڑے جم کے شور کے بغیر حرکت، اسٹریچ اور سانس کی مشق کرنا چاہتے ہیں۔ کلاسیں چھوٹی رہتی ہیں، انسٹرکٹرز آپ کو نام سے جانتے ہیں اور ہر سطح کے لوگ خوش آمدید ہیں۔" },
        // The gym pack highlights ("personal trainers", "diet plan with every membership") do not fit a studio.
        // Four items fill the centred 2-column list evenly.
        highlights: [
          { text: { en: "Small, calm classes", ur: "چھوٹی، پُرسکون کلاسیں" }, icon: "Users" },
          { text: { en: "Certified instructors", ur: "سرٹیفائیڈ انسٹرکٹرز" }, icon: "BadgeCheck" },
          { text: { en: "Separate ladies batches", ur: "خواتین کے علیحدہ بیچ" }, icon: "Clock" },
          { text: { en: "Every level welcome", ur: "ہر سطح کے لیے خوش آمدید" }, icon: "Leaf" },
        ],
      },
      team: { eyebrow: { en: "Your guides", ur: "آپ کے رہنما" }, title: { en: "Meet your teachers", ur: "اپنے اساتذہ سے ملیں" } },
      testimonials: { title: { en: "What our members say", ur: "ہمارے ممبرز کیا کہتے ہیں" } },
      // Pack footer blurb is "Modern equipment, certified trainers…"; the link columns stay the pack's.
      footer: { about: { en: "Yoga, pilates and meditation in small, calm classes for every level.", ur: "ہر سطح کے لیے چھوٹی، پُرسکون کلاسوں میں یوگا، پیلاٹیز اور مراقبہ۔" } },
      // Pinned studio photo: the CTA copy names no yoga topic, so the seed filled the band from the gym pool (a
      // dumbbell rack) once the yoga photos were taken by the hero, about and service cards.
      cta: { title: { en: "Your first class is on us", ur: "پہلی کلاس ہماری طرف سے" }, text: { en: "No commitment. Bring a mat or use ours.", ur: "کوئی پابندی نہیں۔ اپنا میٹ لائیں یا ہمارا استعمال کریں۔" }, cta: { label: { en: "Book a class", ur: "کلاس بک کریں" }, href: "/join" }, image: "https://images.unsplash.com/photo-1667061481921-b31e615ae740?w=1600&q=80&auto=format&fit=crop" },
    },
    demo: { name: "Zen Studio", city: "Islamabad" },
    businessType: { en: "Yoga & Pilates Studio", ur: "یوگا اور پیلاٹیز اسٹوڈیو" },
    // a studio has teachers, not gym "Trainers": the same label /team uses for the wellness style (teamPageTitle)
    nav: [
      { label: { en: "Home", ur: "ہوم" }, href: "/" },
      { label: { en: "Plans", ur: "پلانز" }, href: "/plans" },
      { label: { en: "Classes", ur: "کلاسز" }, href: "/classes" },
      { label: { en: "Teachers", ur: "اساتذہ" }, href: "/team" },
      { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
    ],
  },
  {
    id: "gym-04",
    category: "gym",
    name: "CrossBox",
    tagline: "CrossFit & HIIT, industrial",
    description: "Industrial concrete grey with safety-yellow accents and stencil type for CrossFit boxes and HIIT studios.",
    style: ["industrial", "yellow", "stencil"],
    theme: theme({ primary: "#facc15", primaryFg: "#111111", secondary: "#111111", accent: "#111111", accentFg: "#fff", bg: "#f4f4f4", fg: "#111111", muted: "#e5e5e5", mutedFg: "#525252", card: "#ffffff", border: "#d4d4d4", heading: "Bebas Neue", body: "Barlow", radius: "none", dark: "#111111" }),
    brief: {
      header: "Black header, yellow stencil logo, uppercase nav.",
      hero: "Concrete texture background (CSS), giant headline, yellow tape stripe.",
      signature: "WOD-style class timetable; plans as ticket cards; stats with big numbers.",
      layout: "Industrial, square corners, yellow/black stripes.",
    },
    // CrossFit-box copy: the gym pack defaults describe a generic gym ("yoga, Zumba", cardio floor) and the
    // about body was the "Tell your story: …" placeholder. Four highlights fill the 2-column list evenly.
    overrides: {
      hero: {
        eyebrow: { en: "CrossFit · HIIT · Strength", ur: "کراس فٹ · ہٹ · طاقت" },
        subtitle: { en: "Coached WODs, barbell strength and HIIT in small groups, with separate ladies batches and flexible plans. Your first drop-in is free.", ur: "کوچ کی نگرانی میں روزانہ ورک آؤٹ، باربل اسٹرینتھ اور ہٹ چھوٹے گروپس میں، خواتین کے علیحدہ بیچ اور لچکدار پلانز۔ پہلا سیشن مفت۔" },
      },
      features: {
        eyebrow: { en: "The box", ur: "ہمارا باکس" },
        title: { en: "Built for hard work", ur: "محنت کے لیے تیار" },
        items: [
          { icon: "Dumbbell", title: { en: "Rig & barbells", ur: "رگ اور باربلز" }, text: { en: "Olympic bars, bumper plates and a full pull-up rig.", ur: "اولمپک بارز، بمپر پلیٹس اور مکمل پُل اپ رگ۔" } },
          { icon: "Timer", title: { en: "Daily WOD", ur: "روزانہ ورک آؤٹ" }, text: { en: "A new coached workout every day, scaled to your level.", ur: "ہر روز نیا ورک آؤٹ، آپ کی سطح کے مطابق۔" } },
          { icon: "Flame", title: { en: "HIIT & conditioning", ur: "ہٹ اور کنڈیشننگ" }, text: { en: "Rowers, assault bikes, sleds and kettlebells.", ur: "روورز، اسالٹ بائیکس، سلیجز اور کیٹل بیلز۔" } },
          { icon: "Apple", title: { en: "Nutrition coaching", ur: "غذائی رہنمائی" }, text: { en: "Diet guidance to match your training.", ur: "آپ کی ٹریننگ کے مطابق ڈائٹ رہنمائی۔" } },
        ],
      },
      about: {
        eyebrow: { en: "About the box", ur: "ہمارے بارے میں" },
        title: { en: "No mirrors. No excuses. Just work.", ur: "نہ آئینے، نہ بہانے، صرف محنت۔" },
        body: { en: "We started CrossBox in a Karachi warehouse with one rig and a handful of members who wanted real coaching. Every class is led by a certified coach, every movement is scaled to your level and every finish line is cheered by the whole box.", ur: "ہم نے کراس باکس کراچی کے ایک گودام میں ایک رگ اور چند ممبرز کے ساتھ شروع کیا جو اصل کوچنگ چاہتے تھے۔ ہر کلاس سرٹیفائیڈ کوچ کرواتا ہے، ہر مشق آپ کی سطح کے مطابق ہوتی ہے اور ہر ورک آؤٹ کے اختتام پر پورا باکس آپ کا حوصلہ بڑھاتا ہے۔" },
        highlights: [
          { text: { en: "Certified CrossFit coaches", ur: "سرٹیفائیڈ کراس فٹ کوچز" }, icon: "BadgeCheck" },
          { text: { en: "Scaled for every level", ur: "ہر سطح کے لیے موزوں" }, icon: "TrendingUp" },
          { text: { en: "Small coached groups", ur: "کوچ کے ساتھ چھوٹے گروپس" }, icon: "Users" },
          { text: { en: "Separate ladies batches", ur: "خواتین کے علیحدہ بیچ" }, icon: "Clock" },
        ],
      },
      cta: { title: { en: "Your first WOD is on us", ur: "پہلا ورک آؤٹ ہماری طرف سے" }, text: { en: "Drop in for a free coached session. No experience needed.", ur: "مفت کوچڈ سیشن کے لیے آئیں۔ کسی تجربے کی ضرورت نہیں۔" }, cta: { label: { en: "Book a free trial", ur: "مفت ٹرائل بک کریں" }, href: "/join" } },
      // The default footer had only Home / About (`#about`, dead on inner pages) / Contact: no plans,
      // classes or trainers, and one link column left an empty gap before the contact column.
      footer: {
        about: { en: "CrossFit, HIIT and barbell strength in Karachi, with coached classes for every level.", ur: "کراچی میں کراس فٹ، ہٹ اور باربل اسٹرینتھ، ہر سطح کے لیے کوچڈ کلاسز کے ساتھ۔" },
        columns: [
          {
            title: { en: "Train", ur: "ٹریننگ" },
            links: [
              { label: { en: "Plans", ur: "پلانز" }, href: "/plans" },
              { label: { en: "Classes", ur: "کلاسز" }, href: "/classes" },
              { label: { en: "Trainers", ur: "ٹرینرز" }, href: "/team" },
              { label: { en: "Free trial", ur: "مفت ٹرائل" }, href: "/join" },
            ],
          },
          {
            title: { en: "The box", ur: "ہمارا باکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "CrossBox", city: "Karachi" },
  },
  {
    id: "gym-05",
    category: "gym",
    name: "Ladies Fit",
    tagline: "Women-only fitness, plum & blush",
    description: "Plum and blush, elegant yet energetic for women-only gyms and ladies fitness centres.",
    style: ["women", "elegant", "plum"],
    theme: theme({ primary: "#9d174d", primaryFg: "#fff", secondary: "#4a044e", accent: "#fbcfe8", accentFg: "#4a044e", bg: "#fff8fa", fg: "#3b1f2b", muted: "#fdeef4", mutedFg: "#7a5c69", border: "#f7d6e3", heading: "Poppins", body: "Poppins", radius: "xl", dark: "#4a044e" }),
    brief: {
      header: "Blush header, plum logo, rounded nav, 'Join today'.",
      hero: "Photo of ladies class, headline, 'Privacy guaranteed' badge.",
      signature: "Plans with 'Ladies only' framing; classes (Zumba, yoga, aerobics); transformations gallery.",
      layout: "Rounded, plum/blush, energetic.",
    },
    // Women-only copy: the gym pack defaults promise "separate ladies timings" (meaningless in a women-only gym),
    // list boxing, and the about body was the "Tell your story: …" placeholder with generic highlights.
    overrides: {
      hero: {
        eyebrow: { en: "Women-only gym", ur: "صرف خواتین کے لیے جم" },
        title: { en: "Your space. Your strength.", ur: "آپ کی جگہ۔ آپ کی طاقت۔" },
        subtitle: { en: "A private, women-only floor with modern equipment, certified trainers, Zumba, yoga and aerobics, and flexible plans. Your first session is free.", ur: "صرف خواتین کے لیے نجی فلور، جدید مشینیں، سرٹیفائیڈ ٹرینرز، زومبا، یوگا اور ایروبکس، اور لچکدار پلانز۔ پہلا سیشن مفت۔" },
        // The hero already says "women-only" three times (eyebrow, subtitle, privacy pill) and "certified trainers"
        // in the subtitle: the badges add facts that are not said yet.
        badges: [
          { text: { en: "Female trainers", ur: "خاتون ٹرینرز" }, icon: "UserCheck" },
          { text: { en: "Morning & evening batches", ur: "صبح اور شام کے بیچ" }, icon: "Clock" },
        ],
      },
      features: {
        items: [
          { icon: "Dumbbell", title: { en: "Strength zone", ur: "اسٹرینتھ زون" }, text: { en: "Light dumbbells, machines and guided strength work.", ur: "ہلکے ڈمبلز، مشینیں اور رہنمائی کے ساتھ اسٹرینتھ ٹریننگ۔" } },
          { icon: "HeartPulse", title: { en: "Cardio floor", ur: "کارڈیو فلور" }, text: { en: "Treadmills, bikes and cross-trainers.", ur: "ٹریڈملز، بائیکس اور کراس ٹرینرز۔" } },
          { icon: "Music", title: { en: "Group classes", ur: "گروپ کلاسز" }, text: { en: "Zumba, yoga, aerobics and HIIT.", ur: "زومبا، یوگا، ایروبکس اور ہٹ۔" } },
          { icon: "Apple", title: { en: "Nutrition plans", ur: "نیوٹریشن پلانز" }, text: { en: "Diet guidance with every plan.", ur: "ہر پلان کے ساتھ ڈائیٹ رہنمائی۔" } },
        ],
      },
      classes: { subtitle: { en: "Zumba, yoga, aerobics and strength, all in a women-only space.", ur: "زومبا، یوگا، ایروبکس اور اسٹرینتھ، سب صرف خواتین کے ماحول میں۔" } },
      about: {
        title: { en: "More than a gym, a sisterhood", ur: "صرف جم نہیں، بہنوں جیسی کمیونٹی" },
        body: { en: "We opened Ladies Fit for women who wanted to train without being watched. The floor, the classes and the changing rooms are for women only, our trainers plan around your goals and your schedule, and every member is welcome at every level.", ur: "ہم نے لیڈیز فٹ ان خواتین کے لیے کھولا جو بغیر جھجک ورزش کرنا چاہتی تھیں۔ فلور، کلاسز اور چینجنگ رومز صرف خواتین کے لیے ہیں، ہمارے ٹرینرز آپ کے مقصد اور وقت کے مطابق پلان بناتے ہیں، اور ہر سطح کی ممبر کو خوش آمدید کہا جاتا ہے۔" },
        highlights: [
          { text: { en: "Women-only floor and classes", ur: "صرف خواتین کا فلور اور کلاسز" }, icon: "ShieldCheck" },
          { text: { en: "Certified trainers", ur: "سرٹیفائیڈ ٹرینرز" }, icon: "BadgeCheck" },
          { text: { en: "Private changing rooms", ur: "نجی چینجنگ رومز" }, icon: "Lock" },
          { text: { en: "Flexible morning and evening slots", ur: "صبح اور شام کے لچکدار اوقات" }, icon: "Clock" },
        ],
        cta: { label: { en: "Book a free trial", ur: "مفت ٹرائل بک کریں" }, href: "/join" },
      },
      // The pack CTA promised a "first week free" while the hero and the trial card under it offer a free session.
      cta: {
        title: { en: "Your first session is free", ur: "آپ کا پہلا سیشن مفت ہے" },
        text: { en: "No commitment. Book online or on WhatsApp and a female coach will show you around.", ur: "کوئی پابندی نہیں۔ آن لائن یا واٹس ایپ پر بک کریں، ایک خاتون کوچ آپ کو جم دکھائیں گی۔" },
      },
      // The home contact form offered the gym's classes (Zumba, yoga, aerobics) while /contact showed the generic
      // category list (General enquiry … Complaint). Stored on the contact section, one list serves both forms.
      contact: {
        subjects: [
          { en: "Membership", ur: "ممبرشپ" },
          { en: "Zumba", ur: "زومبا" },
          { en: "Yoga", ur: "یوگا" },
          { en: "Aerobics", ur: "ایروبکس" },
          { en: "Personal training", ur: "پرسنل ٹریننگ" },
          { en: "Other", ur: "دیگر" },
        ],
      },
      // A gym has members, not "customers".
      testimonials: { title: { en: "What our members say", ur: "ہماری ممبرز کیا کہتی ہیں" } },
      // Women-only labels for the generic stats.
      stats: {
        items: [
          { value: "2,000+", label: { en: "Women members", ur: "خواتین ممبرز" } },
          // Not a trainer head-count: "15 female trainers" contradicted the trainers grid right below it.
          { value: "8+", label: { en: "Years of coaching", ur: "سال کا تجربہ" } },
          { value: "40+", label: { en: "Weekly classes", ur: "ہفتہ وار کلاسز" } },
          { value: "12,000", label: { en: "Sq ft facility", ur: "مربع فٹ کی سہولت" } },
        ],
      },
      // The default footer had only Home / About (`#about`, dead on inner pages) / Contact: no plans,
      // classes or trainers, and one link column left an empty gap before the contact column.
      footer: {
        // No city here: this is the default for every tenant on the template, wherever the gym is.
        about: { en: "A women-only gym: strength, cardio, Zumba, yoga and aerobics in a private space.", ur: "صرف خواتین کا جم: اسٹرینتھ، کارڈیو، زومبا، یوگا اور ایروبکس، نجی ماحول میں۔" },
        columns: [
          {
            title: { en: "Train", ur: "ٹریننگ" },
            links: [
              { label: { en: "Plans", ur: "پلانز" }, href: "/plans" },
              { label: { en: "Classes", ur: "کلاسز" }, href: "/classes" },
              { label: { en: "Trainers", ur: "ٹرینرز" }, href: "/team" },
              { label: { en: "Free trial", ur: "مفت ٹرائل" }, href: "/join" },
            ],
          },
          {
            title: { en: "The gym", ur: "ہمارا جم" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Ladies Fit", city: "Lahore" },
    businessType: { en: "Women's Gym", ur: "خواتین کا جم" },
  },

  /* ───────── LAW (6) ───────── */
  {
    id: "law-01",
    category: "law",
    name: "Lex Chambers",
    tagline: "Classic navy & gold chambers",
    description: "Traditional law-firm look: navy, gold, serif headings, practice areas grid and attorney profiles.",
    style: ["classic", "navy", "serif"],
    // mutedFg is the AA shade theme.ts mutedInk() renders anyway (#64748b was 4.34:1 on the #f1f5f9 muted bands)
    theme: theme({ primary: "#1e3a8a", primaryFg: "#fff", secondary: "#0f172a", accent: "#c9a227", accentFg: "#0f172a", bg: "#ffffff", fg: "#0f172a", muted: "#f1f5f9", mutedFg: "#5f6e84", heading: "Libre Baskerville", body: "Source Sans 3", radius: "none", dark: "#0f172a" }),
    brief: {
      header: "White header, serif logo with scales icon, nav, gold 'Consultation'.",
      hero: "Split hero with courthouse/office photo, serif headline, two CTAs.",
      signature: "Practice areas as icon cards with gold hairlines; attorneys grid; case results stats.",
      layout: "Formal, square corners, navy/gold.",
    },
    overrides: {
      // the pack subtitle "Civil, criminal, family and corporate matters across Pakistan." repeated the hero subtitle
      // one screen above it; say what the cards lead to instead (each detail page has the steps and a booking CTA)
      practiceAreas: {
        subtitle: {
          en: "Open an area to see how we handle your matter, then book a consultation with the right advocate.",
          ur: "کسی شعبے کو کھولیں اور دیکھیں کہ ہم آپ کا معاملہ کیسے سنبھالتے ہیں، پھر متعلقہ وکیل سے مشاورت بک کریں۔",
        },
      },
      // real chambers copy instead of the generic "Tell your story…" / "Friendly customer support" defaults
      about: {
        body: {
          en: "Founded in Lahore, our chambers have represented families, businesses and overseas Pakistanis before the district courts, the High Court and tribunals for over two decades. Every matter is handled personally by a senior advocate, with honest advice on merits, costs and timelines from the first meeting.",
          ur: "لاہور میں قائم ہمارے چیمبرز دو دہائیوں سے زائد عرصے سے ضلعی عدالتوں، ہائی کورٹ اور ٹریبونلز میں خاندانوں، کاروباروں اور بیرونِ ملک پاکستانیوں کی پیروی کر رہے ہیں۔ ہر معاملہ ایک سینئر وکیل خود دیکھتا ہے، اور پہلی ملاقات سے ہی مقدمے کی نوعیت، اخراجات اور وقت کے بارے میں دیانت دارانہ مشورہ دیا جاتا ہے۔",
        },
        highlights: [
          { text: { en: "Senior advocates on every case", ur: "ہر مقدمے پر سینئر وکلاء" }, icon: "Scale" },
          { text: { en: "Written fee agreement upfront", ur: "پہلے سے تحریری فیس معاہدہ" }, icon: "FileText" },
          { text: { en: "Hearing updates by phone & WhatsApp", ur: "فون اور واٹس ایپ پر سماعت کی اپ ڈیٹس" }, icon: "MessageCircle" },
          { text: { en: "Strict client confidentiality", ur: "کلائنٹ کی مکمل رازداری" }, icon: "Lock" },
        ],
        cta: { label: { en: "Book a consultation", ur: "مشاورت بک کریں" }, href: "/consultation" },
      },
      // hero trust badges: the stock "Confidential" reads in Urdu as "خفیہ" (secret/hidden), not "confidential consultations"
      hero: {
        badges: [
          { text: { en: "High Court advocates", ur: "ہائی کورٹ کے وکلاء" }, icon: "Scale" },
          { text: { en: "Confidential consultations", ur: "رازدارانہ مشاورت" }, icon: "Lock" },
        ],
      },
      // a law firm has clients, not customers ("ہمارے گاہک" reads as shop buyers)
      testimonials: {
        eyebrow: { en: "Client reviews", ur: "مؤکلین کی رائے" },
        title: { en: "What our clients say", ur: "ہمارے مؤکل کیا کہتے ہیں" },
      },
      // same CTA wording as the header and hero ("Book consultation" read as a typo next to them)
      cta: { cta: { label: { en: "Book a consultation", ur: "مشاورت بک کریں" }, href: "/consultation" } },
      // the generic "We'd love to hear from you." does not fit a chambers; the pack title is now "Speak to an
      // advocate", so the subtitle must not open with the same words
      contact: {
        subtitle: {
          en: "Tell us about your matter in confidence. We reply within one working day.",
          ur: "اپنے معاملے کے بارے میں رازداری سے بتائیں۔ ہم ایک ورکنگ دن کے اندر جواب دیتے ہیں۔",
        },
      },
      // a "94% success rate" is an unverifiable outcome claim that bar-council advertising rules frown on; state the
      // courts the chambers appear in instead (matches the hero copy and the Supreme Court advocate on the team)
      stats: {
        items: [
          { value: "1,200+", label: { en: "Cases handled", ur: "مقدمات نمٹائے" } },
          { value: "25+", label: { en: "Years of combined experience", ur: "سال کا مجموعی تجربہ" } },
          { value: "3", label: { en: "Court tiers, district to Supreme", ur: "عدالتی درجے، ضلعی سے سپریم کورٹ تک" } },
          { value: "6", label: { en: "Advocates", ur: "وکلاء" } },
        ],
      },
      // the generic "Proudly serving clients across Pakistan." says nothing about a chambers
      footer: {
        about: {
          en: "Advocates and legal consultants in Lahore, representing clients before the district courts, the High Court and tribunals.",
          ur: "لاہور کے وکلاء اور قانونی مشیر: ضلعی عدالتوں، ہائی کورٹ اور ٹریبونلز میں آپ کی پیروی۔",
        },
      },
    },
    demo: { name: "Lex Chambers", city: "Lahore" },
  },
  {
    id: "law-02",
    category: "law",
    name: "Advocate Modern",
    tagline: "Modern minimal, black & white",
    description: "Contemporary minimal firm site with black/white, large type and one accent for boutique corporate law practices.",
    style: ["modern", "minimal", "corporate"],
    theme: theme({ primary: "#111111", primaryFg: "#fff", secondary: "#111111", accent: "#2563eb", accentFg: "#fff", bg: "#ffffff", fg: "#111111", muted: "#f5f5f5", mutedFg: "#6b6b6b", heading: "Syne", body: "Inter", radius: "sm", dark: "#111111" }),
    brief: {
      header: "Minimal header, wordmark, small nav, black CTA.",
      hero: "Typographic hero with large headline and short intro; blue accent line.",
      signature: "Practice areas as numbered list; attorneys as wide cards.",
      layout: "Minimal, generous whitespace, black/white/blue.",
    },
    overrides: {
      // hero trust badges: the stock "Confidential" rendered in Urdu as "خفیہ" (secret/hidden), and a boutique corporate
      // practice should name its corporate work
      hero: {
        badges: [
          { text: { en: "High Court advocates", ur: "ہائی کورٹ کے وکلاء" }, icon: "Scale" },
          { text: { en: "Corporate & SECP matters", ur: "کارپوریٹ اور ایس ای سی پی معاملات" }, icon: "Briefcase" },
          { text: { en: "Confidential consultations", ur: "رازدارانہ مشاورت" }, icon: "Lock" },
        ],
      },
      // real firm copy instead of the generic "Tell your story…" / "Friendly customer support" / "Contact Us" defaults
      about: {
        body: {
          en: "A Karachi practice built for businesses, founders and families who want straight answers. We handle corporate, civil and family matters before the High Court, district courts and tribunals, and every file is run by a named advocate who keeps you updated from the first meeting to the final order.",
          ur: "کراچی میں قائم ہماری فرم ان کاروباروں، بانیوں اور خاندانوں کے لیے ہے جو صاف اور سیدھا جواب چاہتے ہیں۔ ہم ہائی کورٹ، ضلعی عدالتوں اور ٹریبونلز میں کارپوریٹ، دیوانی اور خاندانی مقدمات دیکھتے ہیں، اور ہر فائل ایک نامزد وکیل کے پاس ہوتی ہے جو پہلی ملاقات سے حتمی فیصلے تک آپ کو باخبر رکھتا ہے۔",
        },
        highlights: [
          { text: { en: "A named advocate on every file", ur: "ہر فائل پر ایک نامزد وکیل" }, icon: "Scale" },
          { text: { en: "Written fee agreement upfront", ur: "پہلے سے تحریری فیس معاہدہ" }, icon: "FileText" },
          { text: { en: "Hearing updates by phone & WhatsApp", ur: "فون اور واٹس ایپ پر سماعت کی اپ ڈیٹس" }, icon: "MessageCircle" },
          { text: { en: "Strict client confidentiality", ur: "کلائنٹ کی مکمل رازداری" }, icon: "Lock" },
        ],
        cta: { label: { en: "Book a consultation", ur: "مشاورت بک کریں" }, href: "/consultation" },
      },
      // a law firm has clients, not customers
      testimonials: { title: { en: "What our clients say", ur: "ہمارے کلائنٹس کیا کہتے ہیں" } },
      // the pack line "Civil, criminal, family and corporate matters across Pakistan." repeated the hero subtitle
      // right above it and blurred the Karachi positioning; repeat the About promise and invite a click instead
      practiceAreas: {
        subtitle: {
          en: "Each area is led by a named advocate. Choose one to see what it covers.",
          ur: "ہر شعبے کی سربراہی ایک نامزد وکیل کرتا ہے۔ تفصیل دیکھنے کے لیے کوئی شعبہ منتخب کریں۔",
        },
      },
      // "94% success rate" is an unverifiable outcome claim that bar-council advertising rules frown on (law-01
      // dropped it too); a boutique corporate practice counts the companies it advises, and corporate work is
      // "matters" rather than "cases"
      stats: {
        items: [
          { value: "1,200+", label: { en: "Matters handled", ur: "معاملات نمٹائے" } },
          { value: "25+", label: { en: "Years of combined experience", ur: "سال کا مجموعی تجربہ" } },
          { value: "150+", label: { en: "Companies advised", ur: "کمپنیوں کو قانونی مشاورت" } },
          { value: "6", label: { en: "Advocates", ur: "وکلاء" } },
        ],
      },
      // round-4 follow-up: a brief-specific line (Karachi firm, the About promise) instead of the neutral pack line
      footer: {
        about: {
          en: "A Karachi law firm for businesses, founders and families, with a named advocate on every file.",
          ur: "کاروباروں، بانیوں اور خاندانوں کے لیے کراچی کی قانونی فرم، جہاں ہر فائل پر ایک نامزد وکیل ہوتا ہے۔",
        },
      },
    },
    demo: { name: "Advocate Modern", city: "Karachi" },
  },
  {
    id: "law-03",
    category: "law",
    name: "Family Counsel",
    tagline: "Warm, approachable, family law",
    description: "Warm terracotta and cream, rounded cards and approachable tone for family law, inheritance and property disputes.",
    style: ["warm", "approachable", "family"],
    // primary/mutedFg are a shade deeper than amber-700/stone-500 so small text on the cream `muted` sections
    // (eyebrows, attorney roles, subtitles, footer links) passes WCAG AA (was 4.27 / 4.08, now 4.72 / 4.72)
    theme: theme({ primary: "#a94e08", primaryFg: "#fff", secondary: "#292524", accent: "#fde68a", accentFg: "#292524", bg: "#fffaf5", fg: "#292524", muted: "#f5ebe0", mutedFg: "#6e6762", border: "#eaddcf", heading: "Lora", body: "Nunito Sans", radius: "lg", dark: "#292524" }),
    brief: {
      header: "Cream header, serif logo, nav, terracotta CTA.",
      hero: "Portrait photo, warm headline, 'Confidential first consultation' badge.",
      signature: "Practice areas with plain-language descriptions; FAQ prominent; team warm.",
      layout: "Rounded, warm, readable.",
    },
    overrides: {
      hero: {
        eyebrow: { en: "Family · Inheritance · Property", ur: "خاندانی · وراثت · جائیداد" },
        title: { en: "Legal help, explained in plain language", ur: "قانونی مدد، آسان زبان میں" },
        // family-practice subtitle instead of the pack's generic "civil, criminal, family, property and corporate matters…"
        subtitle: {
          en: "Khula, divorce, child custody, maintenance and inheritance cases handled with care, from the family courts to the High Court.",
          ur: "خلع، طلاق، بچوں کی حوالگی، نان نفقہ اور وراثت کے مقدمات، فیملی عدالتوں سے ہائی کورٹ تک، پوری توجہ کے ساتھ۔",
        },
        // the brief's "Confidential first consultation" badge (law-03 shows the first badge as a pill above the headline)
        badges: [
          { text: { en: "Confidential first consultation", ur: "پہلی مشاورت مکمل رازداری میں" }, icon: "Lock" },
          { text: { en: "High Court advocates", ur: "ہائی کورٹ کے وکلاء" }, icon: "Scale" },
          { text: { en: "Family law specialists", ur: "خاندانی قانون کے ماہر" }, icon: "Heart" },
        ],
      },
      // real family-practice copy instead of the generic "Tell your story…" / "Friendly customer support" / "Contact Us" defaults
      about: {
        // warm, plain title for the brief's tone instead of the pack's corporate "Integrity, diligence and results"
        title: { en: "Calm, clear help with family matters", ur: "خاندانی معاملات میں پُرسکون اور واضح مدد" },
        body: {
          en: "A Multan family-law practice for people facing some of the hardest moments of their lives. We handle khula and divorce, child custody and maintenance, inheritance (wirasat) and property disputes, and we explain every step in plain Urdu or English, with a written fee agreement from the first meeting.",
          ur: "ملتان میں خاندانی قانون کی ایک پریکٹس، ان لوگوں کے لیے جو زندگی کے مشکل ترین مرحلے سے گزر رہے ہیں۔ ہم خلع اور طلاق، بچوں کی حوالگی اور نان نفقہ، وراثت اور جائیداد کے تنازعات دیکھتے ہیں، اور ہر قدم آسان اردو یا انگریزی میں سمجھاتے ہیں، پہلی ملاقات سے تحریری فیس معاہدے کے ساتھ۔",
        },
        highlights: [
          { text: { en: "Confidential first consultation", ur: "پہلی مشاورت مکمل رازداری میں" }, icon: "Lock" },
          { text: { en: "Written fee agreement upfront", ur: "پہلے سے تحریری فیس معاہدہ" }, icon: "FileText" },
          { text: { en: "Sensitive handling of custody cases", ur: "حوالگی کے مقدمات میں ہمدردانہ رویہ" }, icon: "Heart" },
          { text: { en: "Hearing updates by phone & WhatsApp", ur: "فون اور واٹس ایپ پر سماعت کی اپ ڈیٹس" }, icon: "MessageCircle" },
        ],
        cta: { label: { en: "Book a consultation", ur: "مشاورت بک کریں" }, href: "/consultation" },
      },
      // a law firm has clients, not customers
      testimonials: { title: { en: "What our clients say", ur: "ہمارے کلائنٹس کیا کہتے ہیں" } },
      // plain-language promise (the signature) instead of the pack's "Civil, criminal, family and corporate matters…"
      practiceAreas: {
        subtitle: {
          en: "What each area covers, in plain words. Not sure which one fits? Ask us at your first consultation.",
          ur: "ہر شعبے میں کیا شامل ہے، آسان الفاظ میں۔ یقین نہیں کہ آپ کا معاملہ کس میں آتا ہے؟ پہلی مشاورت میں پوچھ لیں۔",
        },
      },
      // family-practice counts instead of the pack's "94% Success rate" (an outcome claim no advocate can promise)
      stats: {
        items: [
          { value: "1,200+", label: { en: "Family cases handled", ur: "خاندانی مقدمات نمٹائے" } },
          { value: "25+", label: { en: "Years of combined experience", ur: "سال کا مجموعی تجربہ" } },
          { value: "300+", label: { en: "Overseas families advised", ur: "بیرونِ ملک مقیم خاندانوں کو مشاورت" } },
          { value: "6", label: { en: "Advocates", ur: "وکلاء" } },
        ],
      },
      // round-4 follow-up: say what this firm is (Multan, family law) instead of the neutral lawPack footer line
      footer: {
        about: {
          en: "Family-law advocates in Multan: khula, custody, maintenance and inheritance, explained in plain language.",
          ur: "ملتان میں خاندانی قانون کے وکلاء: خلع، حوالگی، نان نفقہ اور وراثت، آسان زبان میں۔",
        },
      },
    },
    demo: { name: "Family Counsel Associates", city: "Multan" },
  },
  {
    id: "law-04",
    category: "law",
    name: "Corporate Counsel",
    tagline: "Corporate & tax, slate & teal",
    description: "Slate and teal, data-forward layout for corporate, tax and compliance advisory firms.",
    style: ["corporate", "slate", "teal"],
    // accentFg sky-950: the sky-900 label on the sky accent button was 4.42:1 (CTA band "Book advisory call"), now 6.6:1.
    // mutedFg is the AA shade mutedInk() already renders (#64748b was 4.34:1 on the muted band).
    theme: theme({ primary: "#0f766e", primaryFg: "#fff", secondary: "#1e293b", accent: "#38bdf8", accentFg: "#082f49", bg: "#ffffff", fg: "#1e293b", muted: "#f1f5f9", mutedFg: "#5f6e84", heading: "IBM Plex Sans", body: "IBM Plex Sans", radius: "sm", dark: "#1e293b" }),
    // SEO label: "Corporate Counsel LLP — Corporate & Tax Law Firm, Islamabad" instead of the generic "Law Firm"
    businessType: { en: "Corporate & Tax Law Firm", ur: "کارپوریٹ اور ٹیکس لاء فرم" },
    brief: {
      header: "Slate header, teal logo, nav, 'Book advisory call'.",
      hero: "Split hero with abstract office photo, headline, stats.",
      signature: "Practice areas as table-like cards; process as compliance steps; brands/clients strip via features.",
      layout: "Formal grid, slate/teal.",
    },
    overrides: {
      hero: {
        eyebrow: { en: "Corporate · Tax · Compliance", ur: "کارپوریٹ · ٹیکس · کمپلائنس" },
        title: { en: "Counsel that keeps your business compliant", ur: "قانونی مشاورت جو آپ کے کاروبار کو قواعد کے مطابق رکھے" },
        // corporate-advisory copy instead of the generic litigation subtitle (civil, criminal, family…)
        subtitle: {
          en: "Company formation, SECP filings, FBR tax matters, contracts and employment advice for businesses, founders and overseas investors.",
          ur: "کمپنی رجسٹریشن، ایس ای سی پی فائلنگ، ایف بی آر ٹیکس معاملات، معاہدات اور ملازمت کے قوانین پر کاروباروں، بانیوں اور بیرونِ ملک سرمایہ کاروں کے لیے مشاورت۔",
        },
        // corporate-advisory trust badges instead of the generic litigation ones
        badges: [
          { text: { en: "SECP & FBR specialists", ur: "ایس ای سی پی اور ایف بی آر کے ماہر" }, icon: "BadgeCheck" },
          { text: { en: "Confidential advice", ur: "رازدارانہ مشاورت" }, icon: "Lock" },
        ],
        // same wording as the header, about, CTA band and /consultation title (the pack says "Book a consultation")
        primaryCta: { label: { en: "Book advisory call", ur: "مشاورتی کال بک کریں" }, href: "/consultation" },
      },
      // real corporate-practice copy instead of the generic "Tell your story…" / "Friendly customer support" / "Contact Us" defaults
      about: {
        body: {
          en: "An Islamabad corporate and tax practice for companies, startups and family businesses. We register companies and partnerships, keep SECP and FBR filings on schedule, draft and review commercial contracts, and represent clients in tax notices and appeals, with one partner accountable for every mandate.",
          ur: "اسلام آباد میں کارپوریٹ اور ٹیکس کی ایک پریکٹس، کمپنیوں، اسٹارٹ اپس اور خاندانی کاروباروں کے لیے۔ ہم کمپنیاں اور پارٹنرشپس رجسٹر کرتے ہیں، ایس ای سی پی اور ایف بی آر کی فائلنگ بروقت رکھتے ہیں، تجارتی معاہدے تیار اور جانچتے ہیں، اور ٹیکس نوٹسز اور اپیلوں میں نمائندگی کرتے ہیں، ہر کام کے لیے ایک ذمہ دار پارٹنر کے ساتھ۔",
        },
        highlights: [
          { text: { en: "One accountable partner per mandate", ur: "ہر کام کے لیے ایک ذمہ دار پارٹنر" }, icon: "UserCheck" },
          { text: { en: "Fixed-fee retainers, agreed in writing", ur: "تحریری طور پر طے شدہ مقررہ فیس" }, icon: "FileText" },
          { text: { en: "SECP and FBR deadlines tracked for you", ur: "ایس ای سی پی اور ایف بی آر کی آخری تاریخوں کی نگرانی" }, icon: "CalendarCheck" },
          { text: { en: "Strict client confidentiality", ur: "کلائنٹ کی مکمل رازداری" }, icon: "Lock" },
        ],
        cta: { label: { en: "Book advisory call", ur: "مشاورتی کال بک کریں" }, href: "/consultation" },
      },
      // corporate-advisory subtitle instead of the pack's "Civil, criminal, family and corporate matters…"
      practiceAreas: {
        subtitle: {
          en: "Company, tax and compliance work for businesses, founders and overseas investors.",
          ur: "کاروباروں، بانیوں اور بیرونِ ملک سرمایہ کاروں کے لیے کمپنی، ٹیکس اور کمپلائنس کا کام۔",
        },
      },
      // advisory numbers instead of litigation ones ("Cases handled", "Success rate"); plain values read the same in Urdu
      stats: {
        items: [
          { value: "350+", label: { en: "Companies advised", ur: "کمپنیوں کو مشاورت" } },
          { value: "25+", label: { en: "Years of practice", ur: "سال کا تجربہ" } },
          { value: "1,800+", label: { en: "SECP & FBR filings", ur: "ایس ای سی پی اور ایف بی آر فائلنگز" } },
          { value: "6", label: { en: "Partners & associates", ur: "پارٹنرز اور ایسوسی ایٹس" } },
        ],
      },
      // the brief's "process as compliance steps": four advisory steps instead of consultation → strategy → court
      process: {
        title: { en: "How an advisory mandate works", ur: "مشاورتی کام کیسے ہوتا ہے" },
        steps: [
          { title: { en: "Discovery call", ur: "ابتدائی کال" }, text: { en: "We learn your business, structure and deadlines.", ur: "ہم آپ کا کاروبار، ڈھانچہ اور آخری تاریخیں سمجھتے ہیں۔" }, icon: "PhoneCall" },
          { title: { en: "Compliance review", ur: "کمپلائنس جائزہ" }, text: { en: "A written review of SECP, FBR and contract risks.", ur: "ایس ای سی پی، ایف بی آر اور معاہدوں کے خطرات کا تحریری جائزہ۔" }, icon: "ClipboardCheck" },
          { title: { en: "Filing & drafting", ur: "فائلنگ اور ڈرافٹنگ" }, text: { en: "Returns, resolutions and agreements prepared and filed.", ur: "ریٹرنز، قراردادیں اور معاہدے تیار اور جمع کیے جاتے ہیں۔" }, icon: "FileSignature" },
          { title: { en: "Ongoing counsel", ur: "مسلسل رہنمائی" }, text: { en: "Deadlines tracked and notices answered on retainer.", ur: "ریٹینر پر آخری تاریخوں کی نگرانی اور نوٹسز کے جواب۔" }, icon: "ShieldCheck" },
        ],
      },
      // credentials strip in corporate terms (the pack's "Updates at every hearing" is litigation copy)
      features: {
        title: { en: "Why businesses retain us", ur: "کاروبار ہمیں کیوں منتخب کرتے ہیں" },
        items: [
          { icon: "Lock", title: { en: "Strict confidentiality", ur: "مکمل رازداری" }, text: { en: "Board and deal matters stay private.", ur: "بورڈ اور کاروباری معاملات خفیہ رہتے ہیں۔" } },
          { icon: "Receipt", title: { en: "Fixed-fee retainers", ur: "مقررہ فیس ریٹینر" }, text: { en: "Scope and fees agreed in writing.", ur: "کام اور فیس تحریری طور پر طے۔" } },
          { icon: "CalendarCheck", title: { en: "Deadlines tracked", ur: "آخری تاریخوں کی نگرانی" }, text: { en: "SECP and FBR due dates on our calendar.", ur: "ایس ای سی پی اور ایف بی آر کی تاریخیں ہمارے کیلنڈر پر۔" } },
          { icon: "Languages", title: { en: "Urdu & English", ur: "اردو اور انگریزی" }, text: { en: "Contracts explained in your language.", ur: "معاہدے آپ کی زبان میں سمجھائے جاتے ہیں۔" } },
        ],
      },
      // a law firm has clients, not customers
      testimonials: { title: { en: "What our clients say", ur: "ہمارے کلائنٹس کیا کہتے ہیں" } },
      // advisory CTA band instead of the pack's litigation "Need legal advice today?" + "Book consultation" (same label
      // as the header CTA)
      cta: {
        title: { en: "An SECP or FBR deadline coming up?", ur: "ایس ای سی پی یا ایف بی آر کی آخری تاریخ قریب ہے؟" },
        text: {
          en: "Book an advisory call. A partner reviews your filings and replies within one working day.",
          ur: "مشاورتی کال بک کریں۔ ایک پارٹنر آپ کی فائلنگ کا جائزہ لے کر ایک ورکنگ دن میں جواب دیتا ہے۔",
        },
        cta: { label: { en: "Book advisory call", ur: "مشاورتی کال بک کریں" }, href: "/consultation" },
      },
      // the generic "We'd love to hear from you." does not fit a corporate advisory firm
      contact: {
        subtitle: {
          en: "Tell us about your company and the matter. We reply within one working day, in confidence.",
          ur: "اپنی کمپنی اور معاملے کے بارے میں بتائیں۔ ہم ایک ورکنگ دن کے اندر رازداری کے ساتھ جواب دیتے ہیں۔",
        },
      },
      // law footer: "clients" not "customers", the firm's real pages, and "/#about" so About also works from inner pages
      footer: {
        about: { en: "Corporate, tax and compliance counsel for businesses across Pakistan.", ur: "پاکستان بھر کے کاروباروں کے لیے کارپوریٹ، ٹیکس اور کمپلائنس مشاورت۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Practice areas", ur: "شعبہ جات" }, href: "/services" },
              { label: { en: "Attorneys", ur: "وکلاء" }, href: "/team" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Book advisory call", ur: "مشاورتی کال بک کریں" }, href: "/consultation" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Corporate Counsel LLP", city: "Islamabad" },
  },
  {
    id: "law-05",
    category: "law",
    name: "Justice Dark",
    tagline: "Dark premium litigation",
    description: "Dark charcoal with gold, dramatic photography and serif type for litigation-focused firms.",
    style: ["dark", "premium", "litigation"],
    theme: theme({ primary: "#c9a227", primaryFg: "#111111", secondary: "#f5f5f4", secondaryFg: "#111111", accent: "#e7e5e4", accentFg: "#111111", bg: "#121212", fg: "#f5f5f4", muted: "#1c1c1c", mutedFg: "#a8a29e", card: "#181818", border: "#2c2c2c", heading: "Cinzel", body: "Inter", radius: "none", dark: "#0a0a0a" }),
    brief: {
      header: "Black header, gold Cinzel logo, minimal nav.",
      hero: "Dark courtroom photo, gold headline, single CTA.",
      signature: "Case results stats in gold; attorneys in dark cards; practice areas list with gold numerals.",
      layout: "Dark, square, gold hairlines.",
    },
    overrides: {
      // litigation copy instead of the generic "Tell your story…" / "Friendly customer support" / "Contact Us" defaults
      about: {
        body: {
          en: "A Lahore litigation chambers that has stood in the High Court, sessions and civil courts for over two decades. We take on bail and criminal trials, property and civil suits, writ petitions and appeals, prepare every hearing in depth, and keep clients informed from the first consultation to the final order.",
          ur: "لاہور کے وکلاء کے چیمبرز جو دو دہائیوں سے زیادہ عرصے سے ہائی کورٹ، سیشن اور دیوانی عدالتوں میں پیش ہو رہے ہیں۔ ہم ضمانت اور فوجداری ٹرائل، جائیداد اور دیوانی مقدمات، رٹ پٹیشنز اور اپیلیں لیتے ہیں، ہر سماعت کی مکمل تیاری کرتے ہیں، اور پہلی مشاورت سے آخری فیصلے تک کلائنٹ کو باخبر رکھتے ہیں۔",
        },
        highlights: [
          { text: { en: "Senior trial & appellate counsel", ur: "تجربہ کار ٹرائل اور اپیل کے وکلاء" }, icon: "Scale" },
          { text: { en: "Every hearing prepared in depth", ur: "ہر سماعت کی مکمل تیاری" }, icon: "FileText" },
          { text: { en: "Written fee agreement upfront", ur: "پہلے سے تحریری فیس معاہدہ" }, icon: "BadgeCheck" },
          { text: { en: "Strict client confidentiality", ur: "کلائنٹ کی مکمل رازداری" }, icon: "Lock" },
        ],
        cta: { label: { en: "Book a consultation", ur: "مشاورت بک کریں" }, href: "/consultation" },
      },
      // a law firm has clients, not customers
      testimonials: { title: { en: "What our clients say", ur: "ہمارے کلائنٹس کیا کہتے ہیں" } },
      // case-results row: the pack's "25 yrs" kept the English unit on Urdu pages; numeric values + localized labels
      stats: {
        items: [
          { value: "1,200+", label: { en: "Cases handled", ur: "مقدمات نمٹائے" } },
          { value: "25+", label: { en: "Years of experience", ur: "سال کا تجربہ" } },
          { value: "94%", label: { en: "Success rate", ur: "کامیابی کی شرح" } },
          { value: "6", label: { en: "Advocates", ur: "وکلاء" } },
        ],
      },
      // law footer: "clients" not "customers", the firm's real pages, and "/#about" so About also works from inner pages
      footer: {
        about: { en: "Litigation chambers in Lahore: criminal, civil, property and appellate matters.", ur: "لاہور میں وکلاء کے چیمبرز: فوجداری، دیوانی، جائیداد اور اپیل کے مقدمات۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Practice areas", ur: "شعبہ جات" }, href: "/services" },
              { label: { en: "Attorneys", ur: "وکلاء" }, href: "/team" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Book a consultation", ur: "مشاورت بک کریں" }, href: "/consultation" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Justice Chambers", city: "Lahore" },
  },
  {
    id: "law-06",
    category: "law",
    name: "Solo Advocate",
    tagline: "Personal brand, single lawyer",
    description: "Personal-brand layout for a single advocate: big portrait hero, credentials, practice areas and consultation booking.",
    style: ["personal", "portrait", "clean"],
    theme: theme({ primary: "#7f1d1d", primaryFg: "#fff", secondary: "#1c1917", accent: "#d6d3d1", accentFg: "#1c1917", bg: "#fafaf9", fg: "#1c1917", muted: "#f0efed", mutedFg: "#6b6560", border: "#e5e2df", heading: "EB Garamond", body: "Work Sans", radius: "md", dark: "#1c1917" }),
    brief: {
      header: "Simple header with advocate's name as logo, nav, phone.",
      hero: "Large portrait left, name + credentials right (Advocate High Court), CTAs.",
      signature: "About block as credentials timeline; practice areas compact; testimonials.",
      layout: "Personal, clean, maroon accent.",
    },
    overrides: {
      hero: {
        eyebrow: { en: "Advocate High Court", ur: "ایڈووکیٹ ہائی کورٹ" },
        title: { en: "Personal attention to every case", ur: "ہر مقدمے پر ذاتی توجہ" },
        // one advocate, not "experienced advocates" (the generic law-firm subtitle)
        subtitle: {
          en: "Civil, criminal, family, property and corporate matters in the High Court and district courts, handled personally from the first meeting to the final order.",
          ur: "ہائی کورٹ اور ضلعی عدالتوں میں دیوانی، فوجداری، خاندانی، جائیداد اور کارپوریٹ معاملات، پہلی ملاقات سے آخری فیصلے تک خود دیکھے جاتے ہیں۔",
        },
        // solo-advocate trust badges instead of the generic firm ones
        badges: [
          { text: { en: "Personally handles every case", ur: "ہر مقدمہ خود دیکھتے ہیں" }, icon: "UserCheck" },
          { text: { en: "Confidential advice", ur: "رازدارانہ مشاورت" }, icon: "Lock" },
        ],
      },
      // solo-advocate copy instead of the generic "Tell your story…" / "Friendly customer support" / "Contact Us" defaults;
      // the highlights form the credentials timeline
      about: {
        eyebrow: { en: "The advocate", ur: "ایڈووکیٹ" },
        title: { en: "Credentials and practice", ur: "اسناد اور وکالت" },
        body: {
          // years and degrees match the demo advocate's bio (LLB Punjab University, 15 years, Lahore High Court); the
          // copy said "two decades" / "25 years" and a London bar call, which contradicted the bio on the same page
          en: "An independent advocate in Faisalabad with more than fifteen years at the bar. Every client meets the advocate in person, every hearing is attended personally, and every brief is prepared in full, from bail and civil suits to family, property and writ matters.",
          ur: "فیصل آباد میں پندرہ سال سے زیادہ وکالت کا تجربہ رکھنے والے آزاد ایڈووکیٹ۔ ہر کلائنٹ ایڈووکیٹ سے خود ملتا ہے، ہر سماعت پر خود پیشی ہوتی ہے، اور ضمانت اور دیوانی مقدمات سے لے کر خاندانی، جائیداد اور رٹ کے معاملات تک ہر کیس کی مکمل تیاری کی جاتی ہے۔",
        },
        // the Pakistani path to the High Court: LLB, enrolment with the Bar Council, High Court licence
        highlights: [
          { text: { en: "LLB, University of the Punjab", ur: "ایل ایل بی، جامعہ پنجاب" }, icon: "GraduationCap" },
          { text: { en: "Enrolled with the Punjab Bar Council", ur: "پنجاب بار کونسل میں اندراج" }, icon: "Award" },
          { text: { en: "Advocate, Lahore High Court", ur: "ایڈووکیٹ، لاہور ہائی کورٹ" }, icon: "Scale" },
          { text: { en: "Member, District Bar Faisalabad", ur: "رکن، ڈسٹرکٹ بار فیصل آباد" }, icon: "Landmark" },
          { text: { en: "15 years of trial and appellate practice", ur: "ٹرائل اور اپیل میں 15 سال کا تجربہ" }, icon: "Gavel" },
        ],
        cta: { label: { en: "Book a consultation", ur: "مشاورت بک کریں" }, href: "/consultation" },
      },
      // a solo practice: no "6 Advocates" stat
      stats: {
        items: [
          { value: "1,200+", label: { en: "Cases handled", ur: "مقدمات نمٹائے" } },
          // stat values are plain strings: no English unit ("yrs") that would stay English in Urdu
          { value: "15+", label: { en: "Years at the bar", ur: "سال وکالت کا تجربہ" } },
          { value: "94%", label: { en: "Success rate", ur: "کامیابی کی شرح" } },
          { value: "1:1", label: { en: "Advocate on your case", ur: "آپ کے مقدمے پر خود ایڈووکیٹ" } },
        ],
      },
      team: { eyebrow: { en: "Your counsel", ur: "آپ کے وکیل" }, title: { en: "About the advocate", ur: "ایڈووکیٹ کے بارے میں" } },
      // the firm's "How we work / We listen…" steps, retold for one advocate who handles the case personally
      process: {
        title: { en: "From first meeting to final order", ur: "پہلی ملاقات سے آخری فیصلے تک" },
        steps: [
          { title: { en: "Consultation", ur: "مشاورت" }, text: { en: "The advocate hears your matter in person and reviews your documents.", ur: "ایڈووکیٹ آپ کا معاملہ خود سنتے اور دستاویزات دیکھتے ہیں۔" }, icon: "MessageSquare" },
          { title: { en: "Strategy and fees", ur: "حکمتِ عملی اور فیس" }, text: { en: "A clear plan and a written fee agreement before any filing.", ur: "کسی بھی کارروائی سے پہلے واضح منصوبہ اور تحریری فیس معاہدہ۔" }, icon: "ClipboardList" },
          { title: { en: "Representation", ur: "پیروی" }, text: { en: "Every hearing attended personally, until the final order.", ur: "آخری فیصلے تک ہر سماعت پر خود پیشی۔" }, icon: "Gavel" },
        ],
      },
      // a law practice has clients, not customers
      testimonials: { title: { en: "What clients say", ur: "کلائنٹس کیا کہتے ہیں" } },
      // same wording as the hero and about CTAs ("Book consultation" read as a clipped label next to them)
      cta: { cta: { label: { en: "Book a consultation", ur: "مشاورت بک کریں" }, href: "/consultation" } },
      // one advocate: the pack's "Speak to an advocate" / "کسی وکیل سے بات کریں" ("talk to some lawyer") and the
      // firm's "Why clients trust us" read as a multi-lawyer firm
      contact: { title: { en: "Speak to the advocate", ur: "ایڈووکیٹ سے بات کریں" } },
      features: { title: { en: "Why clients trust the advocate", ur: "کلائنٹس ایڈووکیٹ پر کیوں بھروسہ کرتے ہیں" } },
      // "clients" not "customers", the practice's real pages, and "/#about" so About also works from inner pages
      footer: {
        about: { en: "Independent advocate in Faisalabad: civil, criminal, family, property and corporate matters.", ur: "فیصل آباد میں آزاد ایڈووکیٹ: دیوانی، فوجداری، خاندانی، جائیداد اور کارپوریٹ معاملات۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Practice areas", ur: "شعبہ جات" }, href: "/services" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Book a consultation", ur: "مشاورت بک کریں" }, href: "/consultation" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Adv. Ahmed Raza Chambers", city: "Faisalabad" },
    businessType: { en: "Advocate", ur: "ایڈووکیٹ" },
    // one advocate: the law pack's "Attorneys / وکلاء" nav item is singular here (the footer override already omits it)
    nav: [
      { label: { en: "Home", ur: "ہوم" }, href: "/" },
      { label: { en: "Practice areas", ur: "شعبہ جات" }, href: "/services" },
      { label: { en: "The advocate", ur: "ایڈووکیٹ" }, href: "/team" },
      { label: { en: "Consultation", ur: "مشاورت" }, href: "/consultation" },
      { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
    ],
  },

  /* ───────── PRINTING (4) ───────── */
  {
    id: "printing-01",
    category: "printing",
    name: "PrintPress",
    tagline: "CMYK bold, services-first",
    description: "Bold CMYK-inspired palette with services grid, price-from tags and a quote form for digital and offset printers.",
    style: ["bold", "cmyk", "retail"],
    // WCAG AA: cyan #0891b2 text was 3.7:1 on white (3.4:1 on muted) and white on magenta #ec4899 3.5:1,
    // mutedFg 4.4:1 on the grey bands. Deeper cyan 700 / pink 600 / grey 600 keep the CMYK look and pass 4.5:1.
    theme: theme({ primary: "#0e7490", primaryFg: "#fff", secondary: "#111827", accent: "#db2777", accentFg: "#fff", bg: "#ffffff", fg: "#111827", muted: "#f3f4f6", mutedFg: "#4b5563", heading: "Poppins", body: "Inter", radius: "md", dark: "#111827" }),
    brief: {
      header: "White header with CMYK colour bar on top, logo, nav, 'Get a quote' pink.",
      hero: "Split hero with print samples collage, headline, upload CTA.",
      signature: "Services grid with 'From Rs' tags; process with upload/approve/print icons; portfolio masonry.",
      layout: "Bold colour accents, grid, CMYK motifs.",
    },
    features: ["Services grid with 'From Rs' tags", "Upload / approve / print process icons", "Portfolio masonry", "CMYK colour bar header"],
    overrides: {
      // contact-form subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects; the
      // same list in the template is only the fallback for a tenant who empties it)
      contact: { subjects: [{ en: "Business cards", ur: "بزنس کارڈز" }, { en: "Flyers & brochures", ur: "فلائرز اور بروشرز" }, { en: "Banners & flex", ur: "بینرز اور فلیکس" }, { en: "Packaging", ur: "پیکیجنگ" }, { en: "Wedding cards", ur: "شادی کارڈز" }, { en: "Stickers & labels", ur: "اسٹیکرز اور لیبلز" }, { en: "Other", ur: "دیگر" }] },
      // the pack promised a flat "24-hr turnaround" (hero badge, stats) while the features say "24-48 hours" and the FAQ
      // "1-2 working days" for digital jobs (offset 5-7 days); promise the same 24-48 hours everywhere
      hero: {
        badges: [
          { text: { en: "24-48 hr turnaround", ur: "24 سے 48 گھنٹے میں تیاری" }, icon: "Timer" },
          { text: { en: "Free design check", ur: "ڈیزائن کی مفت جانچ" }, icon: "BadgeCheck" },
        ],
      },
      stats: {
        items: [
          { value: "5,000+", label: { en: "Clients", ur: "کلائنٹس" } },
          { value: "1M+", label: { en: "Cards printed", ur: "کارڈز پرنٹ کیے" } },
          { value: "24-48", label: { en: "Hour turnaround", ur: "گھنٹے میں تیاری" } },
          { value: "15+", label: { en: "Years of experience", ur: "سال کا تجربہ" } },
        ],
      },
    },
    demo: { name: "PrintPress Digital", city: "Lahore" },
  },
  {
    id: "printing-02",
    category: "printing",
    name: "Paper & Ink",
    tagline: "Craft stationery, kraft & black",
    description: "Kraft paper tones, letterpress feel and serif type for wedding cards, stationery and premium packaging printers.",
    style: ["craft", "kraft", "premium"],
    theme: theme({ primary: "#1c1917", primaryFg: "#fff", secondary: "#1c1917", accent: "#b45309", accentFg: "#fff", bg: "#f7f2ea", fg: "#1c1917", muted: "#efe7da", mutedFg: "#6b6259", border: "#e2d8c8", heading: "Playfair Display", body: "Lato", radius: "none", dark: "#1c1917" }),
    brief: {
      header: "Kraft header, serif logo, thin nav.",
      hero: "Stationery flat-lay photo, serif headline, 'Wedding cards' CTA.",
      signature: "Portfolio gallery central; services as letterpress-style cards with embossed borders (CSS).",
      layout: "Paper textures, square corners, serif.",
    },
    overrides: {
      // contact-form subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects; the
      // same list in the template is only the fallback for a tenant who empties it)
      contact: { subjects: [{ en: "Wedding cards", ur: "شادی کارڈز" }, { en: "Invitations", ur: "دعوت نامے" }, { en: "Packaging & boxes", ur: "پیکیجنگ اور ڈبے" }, { en: "Letterheads & stationery", ur: "لیٹر ہیڈ اور اسٹیشنری" }, { en: "Business cards", ur: "بزنس کارڈز" }, { en: "Labels & tags", ur: "لیبل اور ٹیگ" }, { en: "Other", ur: "دیگر" }] },
      // brief: a stationery flat-lay under the plate. The seed's "press" topic gave the hero and the About block the same
      // newspaper-press photo; pin a wedding-invitation flat-lay here and the workshop press in About
      hero: {
        eyebrow: { en: "Wedding cards · Packaging · Stationery", ur: "شادی کارڈ · پیکیجنگ · اسٹیشنری" },
        title: { en: "Printed with craft and care", ur: "مہارت اور خیال سے چھپا ہوا" },
        // the pack subtitle led with business cards, flyers and banners (a digital print shop) and also became the
        // home meta description; speak to this press's wedding/stationery/packaging trade instead
        subtitle: {
          en: "Wedding cards, invitations, stationery and premium packaging, proofed by hand and finished in our own workshop. Send your design and get a quote within the hour.",
          ur: "شادی کارڈ، دعوت نامے، اسٹیشنری اور پریمیم پیکیجنگ — ہاتھ سے پروف شدہ اور ہماری اپنی ورکشاپ میں تیار۔ اپنا ڈیزائن بھیجیں اور ایک گھنٹے میں کوٹ حاصل کریں۔",
        },
        // brief: a "Wedding cards" CTA beside the quote button (the slug the footer's Popular prints also links)
        secondaryCta: { label: { en: "Wedding cards", ur: "شادی کارڈز" }, href: "/services/wedding-cards" },
        // "24-hr turnaround" contradicted the FAQ (wedding cards and packaging take 5–7 days): promise the finishes
        badges: [
          { text: { en: "Foil, emboss & laser-cut", ur: "فوائل، ایمبوس اور لیزر کٹ" }, icon: "Sparkles" },
          { text: { en: "Free design check", ur: "ڈیزائن کی مفت جانچ" }, icon: "BadgeCheck" },
        ],
        image: "https://images.unsplash.com/photo-1633037773384-27d7ac0491e7?w=1600&q=80&auto=format&fit=crop",
      },
      // real press copy instead of the generic "Tell your story…" instruction and stock highlights
      about: {
        title: { en: "A family press, since 2010", ur: "ایک خاندانی پریس، 2010 سے" },
        image: "https://images.unsplash.com/photo-1758183961426-88d64eb5f787?w=1600&q=80&auto=format&fit=crop",
        body: {
          en: "From wedding cards to product boxes, every job is proofed by hand, printed on premium stock and finished in our own workshop. We help you pick the paper, foil and finish, and we never print until you have approved the proof.",
          ur: "شادی کارڈ سے لے کر پروڈکٹ باکس تک، ہر کام کا پروف ہاتھ سے چیک ہوتا ہے، پریمیم کاغذ پر چھپتا ہے اور ہماری اپنی ورکشاپ میں فنش ہوتا ہے۔ ہم کاغذ، فوائل اور فنشنگ چننے میں مدد کرتے ہیں، اور آپ کی منظوری کے بغیر کبھی پرنٹ نہیں کرتے۔",
        },
        highlights: [
          { text: { en: "Proof approved before printing", ur: "پرنٹ سے پہلے پروف کی منظوری" }, icon: "BadgeCheck" },
          { text: { en: "Premium papers & foils", ur: "پریمیم کاغذ اور فوائل" }, icon: "Sparkles" },
          { text: { en: "Delivery across Pakistan", ur: "پاکستان بھر میں ڈیلیوری" }, icon: "Truck" },
        ],
      },
      // the pack list promised "Most jobs ready in 24-48 hours" (the FAQ says 5–7 days for wedding cards and boxes, this
      // press's main trade) and repeated the hero's "Free design check" and finishes: reasons that fit a stationery press
      features: {
        items: [
          { icon: "CalendarCheck", title: { en: "Dates you can plan on", ur: "طے شدہ تاریخ" }, text: { en: "Business cards in 1–2 days; wedding cards and boxes in 5–7. The date is fixed before we print.", ur: "بزنس کارڈ 1 سے 2 دن میں؛ شادی کارڈ اور ڈبے 5 سے 7 دن میں۔ تاریخ پرنٹ سے پہلے طے ہوتی ہے۔" } },
          { icon: "Languages", title: { en: "English & Urdu typesetting", ur: "انگریزی اور اردو کمپوزنگ" }, text: { en: "Our own designers set your cards in English, Urdu or both.", ur: "ہمارے اپنے ڈیزائنر آپ کے کارڈ انگریزی، اردو یا دونوں میں تیار کرتے ہیں۔" } },
          { icon: "Layers", title: { en: "Samples to touch", ur: "نمونے خود دیکھیں" }, text: { en: "Feel the papers, foils and box styles at the studio before you choose.", ur: "انتخاب سے پہلے اسٹوڈیو میں کاغذ، فوائل اور ڈبوں کے نمونے دیکھیں۔" } },
          { icon: "Wallet", title: { en: "Better rates in bulk", ur: "زیادہ مقدار پر بہتر ریٹ" }, text: { en: "Larger runs of cards, labels and boxes cost less per piece.", ur: "کارڈ، لیبل اور ڈبوں کی زیادہ تعداد پر فی پیس قیمت کم۔" } },
        ],
      },
      // "15 yrs" / "24 hr" rendered as "yrs 15" / "hr 24" in Urdu (RTL): numeric values + localized labels
      stats: {
        items: [
          { value: "5,000+", label: { en: "Clients", ur: "کلائنٹس" } },
          { value: "1M+", label: { en: "Cards printed", ur: "کارڈز پرنٹ کیے" } },
          // a 24-hour turnaround contradicted the FAQ's 5–7 days for wedding cards; the press promises a quote and
          // proof within the hour (process, CTA band), so that is the number
          { value: "1", label: { en: "Hour to a quote & proof", ur: "گھنٹے میں کوٹ اور پروف" } },
          { value: "15+", label: { en: "Years of experience", ur: "سال کا تجربہ" } },
        ],
      },
      // the generic footer had a stock blurb and an "#about" link that does nothing off the home page;
      // link the press's real pages and its signature products instead
      footer: {
        about: {
          en: "Letterpress wedding cards, stationery and premium packaging, proofed by hand and delivered across Pakistan.",
          ur: "لیٹر پریس شادی کارڈ، اسٹیشنری اور پریمیم پیکیجنگ، ہاتھ سے پروف شدہ اور پاکستان بھر میں ڈیلیوری۔",
        },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Our services", ur: "ہماری خدمات" }, href: "/services" },
              { label: { en: "Portfolio", ur: "ہمارا کام" }, href: "/gallery" },
              { label: { en: "Get a quote", ur: "کوٹ حاصل کریں" }, href: "/quote" },
              { label: { en: "Contact us", ur: "رابطہ کریں" }, href: "/contact" },
            ],
          },
          {
            title: { en: "Popular prints", ur: "مقبول پرنٹس" },
            links: [
              { label: { en: "Wedding cards", ur: "شادی کارڈز" }, href: "/services/wedding-cards" },
              { label: { en: "Packaging & boxes", ur: "پیکیجنگ اور ڈبے" }, href: "/services/packaging-boxes" },
              { label: { en: "Letterheads & envelopes", ur: "لیٹر ہیڈ اور لفافے" }, href: "/services/letterheads-envelopes" },
              { label: { en: "Business cards", ur: "بزنس کارڈز" }, href: "/services/business-cards" },
            ],
          },
        ],
      },
    },
    features: ["Portfolio-central home page", "Letterpress-style embossed service cards", "Kraft & black craft palette"],
    demo: { name: "Paper & Ink Press", city: "Karachi" },
  },
  {
    id: "printing-03",
    category: "printing",
    name: "QuickPrint 24",
    tagline: "Fast turnaround, orange & black",
    description: "Speed-focused orange and black with countdown-style messaging, price estimator and same-day pickup emphasis.",
    style: ["fast", "orange", "urgent"],
    theme: theme({ primary: "#f97316", primaryFg: "#111111", secondary: "#111111", accent: "#111111", accentFg: "#fff", bg: "#ffffff", fg: "#111111", muted: "#fff7ed", mutedFg: "#6b7280", heading: "Barlow Condensed", body: "Barlow", radius: "sm", dark: "#111111" }),
    brief: {
      header: "Black header, orange condensed logo, 'Order in 24h' badge.",
      hero: "Bold headline with '24' large, quick-quote card (PriceEstimator) beside.",
      signature: "Price estimator on home; services with turnaround chips; process compact.",
      layout: "Urgent, condensed type, orange/black.",
    },
    overrides: {
      // contact-form subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects; the
      // same list in the template is only the fallback for a tenant who empties it)
      contact: { subjects: [{ en: "Business cards", ur: "بزنس کارڈز" }, { en: "Flyers & brochures", ur: "فلائرز اور بروشرز" }, { en: "Banners & standees", ur: "بینرز اور اسٹینڈیز" }, { en: "Stickers & labels", ur: "اسٹیکرز اور لیبلز" }, { en: "Packaging & boxes", ur: "پیکیجنگ اور ڈبے" }, { en: "Wedding cards", ur: "شادی کارڈز" }, { en: "T-shirt printing", ur: "ٹی شرٹ پرنٹنگ" }, { en: "Other", ur: "دیگر" }] },
      // the brief asks for a headline with a big "24" (the template paints numbers in the hero title orange); the
      // pack's "Print anything. Beautifully." does not sell a 24-hour shop
      hero: { title: { en: "Printed right. Ready in 24 hours.", ur: "درست پرنٹ، 24 گھنٹے میں تیار۔" } },
      // the pack says "Most jobs ready in 24-48 hours", which contradicts the shop's 24-hour promise everywhere else
      features: {
        items: [
          { icon: "Sparkles", title: { en: "Premium finishes", ur: "پریمیم فنشنگ" }, text: { en: "Matte, gloss, spot UV, foil, emboss.", ur: "میٹ، گلوس، اسپاٹ یو وی، فوائل، ایمبوس۔" } },
          { icon: "Timer", title: { en: "24-hour turnaround", ur: "24 گھنٹے میں تیاری" }, text: { en: "Most jobs ready within 24 hours.", ur: "زیادہ تر کام 24 گھنٹے میں تیار۔" } },
          { icon: "Wallet", title: { en: "Bulk pricing", ur: "بلک قیمتیں" }, text: { en: "Better rates on higher quantities.", ur: "زیادہ مقدار پر بہتر ریٹ۔" } },
          { icon: "PenTool", title: { en: "In-house design", ur: "اپنا ڈیزائن اسٹوڈیو" }, text: { en: "Free design check on every order.", ur: "ہر آرڈر پر مفت ڈیزائن چیک۔" } },
        ],
      },
      // the pack's about body is the placeholder "Tell your story: …" instruction
      about: {
        title: { en: "Printed fast, printed right", ur: "تیز اور درست پرنٹنگ" },
        body: {
          en: "We run digital and offset presses from early morning to late night, so most business cards, flyers and banners are ready within 24 hours. Send your file on WhatsApp, approve the proof and pick it up the same day or get it couriered anywhere in Pakistan.",
          ur: "ہمارے ڈیجیٹل اور آفسیٹ پریس صبح سے رات گئے تک چلتے ہیں، اس لیے زیادہ تر بزنس کارڈز، فلائرز اور بینرز 24 گھنٹے میں تیار ہو جاتے ہیں۔ اپنی فائل واٹس ایپ پر بھیجیں، پروف منظور کریں اور اسی دن پک اپ کریں یا پاکستان میں کہیں بھی کورئیر منگوائیں۔",
        },
        highlights: [
          { text: { en: "Most jobs ready in 24 hours", ur: "زیادہ تر کام 24 گھنٹے میں تیار" }, icon: "Timer" },
          { text: { en: "Same-day pickup in store", ur: "اسی دن اسٹور سے پک اپ" }, icon: "Store" },
          { text: { en: "Courier across Pakistan", ur: "پاکستان بھر میں کورئیر" }, icon: "Truck" },
        ],
      },
      // "15 yrs" / "24 hr" rendered as "yrs 15" / "hr 24" in Urdu (RTL): numeric values + localized labels
      stats: {
        items: [
          { value: "5,000+", label: { en: "Clients", ur: "کلائنٹس" } },
          { value: "1M+", label: { en: "Prints delivered", ur: "پرنٹس ڈیلیور کیے" } },
          { value: "24", label: { en: "Hour turnaround", ur: "گھنٹوں میں تیاری" } },
          { value: "15+", label: { en: "Years of experience", ur: "سال کا تجربہ" } },
        ],
      },
      // the generic footer had a stock blurb and an "#about" link that does nothing off the home page;
      // link the shop's real pages and its fastest-selling jobs instead
      footer: {
        about: {
          en: "Business cards, flyers, banners and stickers printed fast in Islamabad: most jobs ready within 24 hours, with same-day pickup or courier across Pakistan.",
          ur: "اسلام آباد میں بزنس کارڈز، فلائرز، بینرز اور اسٹیکرز کی تیز پرنٹنگ: زیادہ تر کام 24 گھنٹے میں تیار، اسی دن پک اپ یا پاکستان بھر میں کورئیر۔",
        },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Our services", ur: "ہماری خدمات" }, href: "/services" },
              { label: { en: "Recent work", ur: "حالیہ کام" }, href: "/gallery" },
              { label: { en: "Get a quote", ur: "کوٹ حاصل کریں" }, href: "/quote" },
              { label: { en: "Contact us", ur: "رابطہ کریں" }, href: "/contact" },
            ],
          },
          {
            title: { en: "Printed in 24 hours", ur: "24 گھنٹے میں پرنٹ" },
            links: [
              { label: { en: "Business cards", ur: "بزنس کارڈز" }, href: "/services/business-cards" },
              { label: { en: "Flyers & brochures", ur: "فلائرز اور بروشرز" }, href: "/services/flyers-brochures" },
              { label: { en: "Banners & standees", ur: "بینرز اور اسٹینڈیز" }, href: "/services/banners-standees" },
              { label: { en: "Stickers & labels", ur: "اسٹیکرز اور لیبلز" }, href: "/services/stickers-labels" },
            ],
          },
        ],
      },
    },
    features: ["Price estimator on the home page", "Price and unit chips on services", "Compact process strip"],
    demo: { name: "QuickPrint 24", city: "Islamabad" },
  },
  {
    id: "printing-04",
    category: "printing",
    name: "Signage Studio",
    tagline: "Large-format & signage, dark blue",
    description: "Dark blue and yellow, wide imagery for banners, flex, signboards, vehicle branding and exhibition printing.",
    style: ["signage", "dark-blue", "wide"],
    theme: theme({ primary: "#facc15", primaryFg: "#0f172a", secondary: "#e2e8f0", secondaryFg: "#0f172a", accent: "#38bdf8", accentFg: "#0f172a", bg: "#0f172a", fg: "#e2e8f0", muted: "#1e293b", mutedFg: "#94a3b8", card: "#162036", border: "#2c3a55", heading: "Oswald", body: "Inter", radius: "sm", dark: "#0b1220" }),
    brief: {
      header: "Dark blue header, yellow logo, nav, 'Get a quote'.",
      hero: "Wide banner photo, condensed headline, service chips (Flex, Signboards, Vehicle wraps).",
      signature: "Portfolio as wide landscape tiles; services with size/material notes; brands strip of clients.",
      layout: "Dark, wide, yellow accents.",
    },
    overrides: {
      // contact-form subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects; the
      // same list in the template is only the fallback for a tenant who empties it)
      // (the subtitle replaces the generic "We'd love to hear from you.")
      contact: {
        subtitle: {
          en: "Tell us the size, the site and the deadline. We reply the same day, and site visits in Lahore are free.",
          ur: "سائز، جگہ اور ڈیڈ لائن بتائیں۔ ہم اسی دن جواب دیتے ہیں، اور لاہور میں سائٹ وزٹ مفت ہے۔",
        },
        subjects: [{ en: "Flex banner", ur: "فلیکس بینر" }, { en: "Signboard / ACP", ur: "سائن بورڈ / اے سی پی" }, { en: "Vehicle branding", ur: "وہیکل برانڈنگ" }, { en: "Exhibition & standee", ur: "نمائش اور اسٹینڈی" }, { en: "Acrylic & neon", ur: "ایکریلک اور نیون" }, { en: "Window vinyl", ur: "ونڈو وینائل" }, { en: "Other", ur: "دیگر" }],
      },
      // the pack services subtitle promises "premium papers", the process ends in courier delivery and the
      // "why us" cards list paper finishes (spot UV, foil, emboss): all business-card copy, not large format
      services: { subtitle: { en: "Priced by the square foot, printed wide-format and fitted by our own team.", ur: "مربع فٹ کے حساب سے قیمت، وائیڈ فارمیٹ پرنٹ اور اپنی ٹیم سے فٹنگ۔" } },
      process: {
        steps: [
          { title: { en: "Send size & artwork", ur: "سائز اور ڈیزائن بھیجیں" }, text: { en: "Width × height and your file (PDF, AI or CDR). No file? We design it.", ur: "چوڑائی × اونچائی اور اپنی فائل (PDF، AI یا CDR)۔ فائل نہیں؟ ہم ڈیزائن کر دیں گے۔" }, icon: "Ruler" },
          { title: { en: "Approve quote & proof", ur: "کوٹ اور پروف منظور کریں" }, text: { en: "Price and a scaled mock-up the same day.", ur: "اسی دن قیمت اور اسکیل کیا ہوا نمونہ۔" }, icon: "ClipboardCheck" },
          { title: { en: "We print & install", ur: "ہم پرنٹ اور انسٹال کرتے ہیں" }, text: { en: "Printed, framed and fitted on site by our team.", ur: "پرنٹ، فریم اور ہماری ٹیم سے موقع پر فٹنگ۔" }, icon: "Wrench" },
        ],
      },
      features: {
        title: { en: "Why brands choose us", ur: "برانڈز ہمیں کیوں چنتے ہیں" },
        items: [
          { icon: "Maximize", title: { en: "Up to 16 ft wide", ur: "16 فٹ تک چوڑائی" }, text: { en: "Seamless flex and vinyl in one piece.", ur: "ایک ہی ٹکڑے میں بغیر جوڑ فلیکس اور وینائل۔" } },
          { icon: "SunMedium", title: { en: "Outdoor-grade inks", ur: "آؤٹ ڈور معیار کی سیاہی" }, text: { en: "UV-resistant colour that lasts in the sun.", ur: "دھوپ میں دیرپا، یو وی سے محفوظ رنگ۔" } },
          { icon: "Hammer", title: { en: "Own workshop", ur: "اپنی ورکشاپ" }, text: { en: "ACP, acrylic and neon built in-house.", ur: "اے سی پی، ایکریلک اور نیون اپنی ورکشاپ میں تیار۔" } },
          { icon: "Wrench", title: { en: "Fitted by our team", ur: "اپنی ٹیم سے فٹنگ" }, text: { en: "Site survey, frame and installation.", ur: "سائٹ سروے، فریم اور انسٹالیشن۔" } },
        ],
      },
      // the signature client strip rendered nothing: the pack ships the brands section with no logos. Names only
      // (the strip shows them as text), all fictional local businesses.
      brands: {
        title: { en: "Some of our clients", ur: "ہمارے کچھ کلائنٹس" },
        logos: ["Al-Noor Textiles", "Green Valley School", "Ravi Foods", "City Care Pharmacy", "Mehran Motors", "Crescent Builders", "Saffron Grill", "Metro Tiles"].map((name) => ({ name, image: "" })),
      },
      // the pack subtitle and chips describe a business-card shop, not a large-format signage house
      hero: {
        eyebrow: { en: "Flex · Signboards · Vehicle branding", ur: "فلیکس · سائن بورڈ · وہیکل برانڈنگ" },
        title: { en: "Big prints for big impressions", ur: "بڑے تاثر کے لیے بڑے پرنٹس" },
        subtitle: {
          en: "Flex banners, 3D and ACP signboards, vehicle wraps and exhibition stands, printed large-format and installed across Pakistan. Send your size and artwork and get a quote the same day.",
          ur: "فلیکس بینرز، تھری ڈی اور اے سی پی سائن بورڈز، وہیکل ریپس اور نمائشی اسٹینڈز — بڑے سائز میں پرنٹ اور پاکستان بھر میں انسٹالیشن۔ اپنا سائز اور ڈیزائن بھیجیں اور اسی دن کوٹ حاصل کریں۔",
        },
        // plain text (the schema field is a text input); the template translates these stock phrases
        badges: [
          { text: { en: "Flex banners", ur: "فلیکس بینرز" }, icon: "Flag" },
          { text: { en: "Signboards", ur: "سائن بورڈز" }, icon: "Signpost" },
          { text: { en: "Vehicle wraps", ur: "وہیکل ریپس" }, icon: "Truck" },
          { text: { en: "Free installation", ur: "مفت انسٹالیشن" }, icon: "Wrench" },
        ],
      },
      // the pack CTA promises "a quote within the hour", while the hero, process and contact copy all say a price
      // and scaled proof the same day
      // Pinned photos (CTA and about): the seed gave the hero's unused `images` the two free sign photos, so the CTA
      // band repeated the Window Vinyl card / portfolio photo and the About block the Flex card photo.
      cta: {
        title: { en: "Have a file ready?", ur: "فائل تیار ہے؟" },
        text: { en: "Send it with the size you need and get a price and a scaled proof the same day.", ur: "مطلوبہ سائز کے ساتھ بھیجیں اور اسی دن قیمت اور اسکیل کیا ہوا نمونہ حاصل کریں۔" },
        image: "https://images.unsplash.com/photo-1604066867775-43f48e3957d8?w=1600&q=80&auto=format&fit=crop",
      },
      // the pack's about body is the placeholder "Tell your story: …" instruction
      about: {
        image: "https://images.unsplash.com/photo-1676917824872-83f2fa04898b?w=1200&q=80&auto=format&fit=crop",
        title: { en: "Signs that get noticed", ur: "ایسے سائن جو نظر میں آئیں" },
        body: {
          en: "We print on wide-format flex and vinyl machines up to 16 feet, fabricate ACP, acrylic and neon signboards in our own workshop, and send our team to install them. From a single shop board to a fleet of branded vans, you get one price for print, frame and fitting.",
          ur: "ہم 16 فٹ تک کی وائیڈ فارمیٹ فلیکس اور وینائل مشینوں پر پرنٹ کرتے ہیں، اپنی ورکشاپ میں اے سی پی، ایکریلک اور نیون سائن بورڈ تیار کرتے ہیں اور اپنی ٹیم سے انسٹال کرواتے ہیں۔ ایک دکان کے بورڈ سے لے کر برانڈڈ گاڑیوں کے پورے فلیٹ تک، پرنٹ، فریم اور فٹنگ کی ایک ہی قیمت۔",
        },
        highlights: [
          { text: { en: "Wide-format printing up to 16 ft", ur: "16 فٹ تک وائیڈ فارمیٹ پرنٹنگ" }, icon: "Ruler" },
          { text: { en: "In-house signboard workshop", ur: "اپنی سائن بورڈ ورکشاپ" }, icon: "Hammer" },
          { text: { en: "Installation by our own team", ur: "اپنی ٹیم سے انسٹالیشن" }, icon: "Wrench" },
        ],
      },
      // "24 hr" / "15 yrs" rendered as "hr 24" / "yrs 15" in Urdu (RTL): numeric values + localized labels
      stats: {
        items: [
          { value: "3,000+", label: { en: "Signboards installed", ur: "سائن بورڈ انسٹال کیے" } },
          { value: "500,000+", label: { en: "Sq ft of flex printed", ur: "مربع فٹ فلیکس پرنٹ" } },
          { value: "48", label: { en: "Hour turnaround", ur: "گھنٹوں میں تیاری" } },
          { value: "15+", label: { en: "Years of experience", ur: "سال کا تجربہ" } },
        ],
      },
      // the default footer had only Home / About (#about, dead on inner pages) / Contact
      // (/gallery is "Gallery" like the header nav and the page's own title; it was "Portfolio" here)
      footer: {
        about: { en: "Flex, signboards, vehicle branding and exhibition printing, installed across Pakistan.", ur: "فلیکس، سائن بورڈز، وہیکل برانڈنگ اور نمائشی پرنٹنگ، پاکستان بھر میں انسٹالیشن کے ساتھ۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Services", ur: "خدمات" }, href: "/services" },
              { label: { en: "Gallery", ur: "گیلری" }, href: "/gallery" },
              { label: { en: "Get a quote", ur: "کوٹ حاصل کریں" }, href: "/quote" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    features: ["Wide landscape portfolio tiles", "Size/material notes on services", "Client logo strip"],
    demo: { name: "Signage Studio", city: "Lahore" },
    // home title/meta said "Printing Shop" (the category label) for a large-format signage house
    businessType: { en: "Flex & Signboard Printing", ur: "فلیکس اور سائن بورڈ پرنٹنگ" },
    // the pack nav repeats "Get a quote" right beside the header's yellow "Get a quote" button (and above the
    // drawer's own button)
    nav: [
      { label: { en: "Home", ur: "ہوم" }, href: "/" },
      { label: { en: "Services", ur: "خدمات" }, href: "/services" },
      { label: { en: "Gallery", ur: "گیلری" }, href: "/gallery" },
      { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
    ],
  },
];
