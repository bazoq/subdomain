import { theme, type Blueprint } from "@/templates/catalog/index";

/** 10 recruiting agency templates */
export const recruitingBlueprints: Blueprint[] = [
  {
    id: "recruiting-01",
    category: "recruiting",
    name: "TalentBridge",
    tagline: "Corporate navy, job-search first",
    description: "Trust-first corporate layout with a prominent job search hero, stats and industries grid for licensed overseas employment promoters.",
    style: ["corporate", "trust", "navy"],
    // mutedFg: slate #64748b on the #f1f5f9 muted sections was 4.34:1 (job tags, service summaries, about text);
    // #5b6a80 is 5.0:1 there and 5.5:1 on white, the same cool slate a shade deeper
    theme: theme({ primary: "#1e40af", primaryFg: "#fff", secondary: "#0f172a", accent: "#f59e0b", accentFg: "#0f172a", bg: "#ffffff", fg: "#0f172a", muted: "#f1f5f9", mutedFg: "#5b6a80", heading: "Plus Jakarta Sans", body: "Inter", radius: "md", dark: "#0f172a" }),
    brief: {
      header: "White header with navy top strip (licence no., phone), logo, nav, 'Submit CV' button.",
      hero: "Navy gradient hero with JobSearchBar card (keyword + location), stats row beneath.",
      signature: "Industries grid with icon tiles; employers CTA as split banner.",
      layout: "Corporate grid, navy/amber, card-based.",
    },
    overrides: {
      // the pack's secondary hero CTA "Submit your CV" pointed to /jobs, like "Browse jobs" beside it; CVs go to WhatsApp
      // (same as the header CTA and the CTA band "WhatsApp us your CV")
      hero: { secondaryCta: { label: { en: "WhatsApp your CV", ur: "سی وی واٹس ایپ کریں" }, href: "whatsapp" } },
      // real agency copy instead of the generic "Tell your story…" / "Friendly customer support" defaults
      about: {
        body: {
          en: "TalentBridge is a Bureau of Emigration licensed overseas employment promoter based in Lahore. For over fifteen years we have placed drivers, technicians, nurses and office staff with verified employers in Saudi Arabia, the UAE, Qatar and across Pakistan, with every fee explained in writing before you pay.",
          ur: "ٹیلنٹ برج لاہور میں قائم بیورو آف امیگریشن سے لائسنس یافتہ اوورسیز ایمپلائمنٹ پروموٹر ہے۔ پندرہ سال سے زائد عرصے سے ہم ڈرائیورز، ٹیکنیشنز، نرسوں اور دفتری عملے کو سعودی عرب، یو اے ای، قطر اور پاکستان بھر میں تصدیق شدہ آجروں کے پاس تعینات کر رہے ہیں، اور ہر فیس ادائیگی سے پہلے تحریری طور پر بتائی جاتی ہے۔",
        },
        highlights: [
          { text: { en: "Govt. licensed OEP", ur: "حکومت سے لائسنس یافتہ او ای پی" }, icon: "BadgeCheck" },
          { text: { en: "Verified employers only", ur: "صرف تصدیق شدہ آجر" }, icon: "ShieldCheck" },
          { text: { en: "Fees explained in writing", ur: "فیس تحریری طور پر واضح" }, icon: "FileText" },
          { text: { en: "Updates by phone & WhatsApp", ur: "فون اور واٹس ایپ پر اپ ڈیٹس" }, icon: "MessageCircle" },
        ],
        cta: { label: { en: "Browse jobs", ur: "نوکریاں دیکھیں" }, href: "/jobs" },
      },
      // the demo seed gave the employers banner the hero's interview photo (same picture twice on the home page);
      // a crew of workers fits "we supply manpower" and is not used elsewhere on the site.
      // /employers request form: the neutral examples ("e.g. Drivers, Electricians, Accountants", "e.g. Lahore, Dubai or
      // remote") were cut off in the half-width inputs (165px at 1024, 232px at 1440); these fit and match an OEP
      employersCta: {
        image: "https://images.unsplash.com/photo-1694521787193-9293daeddbaa?w=1600&q=80&auto=format&fit=crop",
        positionsExample: { en: "e.g. Drivers, Nurses", ur: "مثلاً ڈرائیور، نرس" },
        locationExample: { en: "e.g. Dubai or Lahore", ur: "مثلاً دبئی یا لاہور" },
      },
      // the reviews are from placed candidates, not shop "customers"
      testimonials: { title: { en: "What our candidates say", ur: "ہمارے امیدوار کیا کہتے ہیں" } },
      // the generic "We'd love to hear from you." said nothing about how a candidate reaches the agency
      contact: {
        subtitle: { en: "Call, WhatsApp or visit our Lahore office. We reply the same day.", ur: "کال یا واٹس ایپ کریں، یا ہمارے لاہور دفتر تشریف لائیں۔ ہم اسی دن جواب دیتے ہیں۔" },
      },
      // the generic footer links pointed to "#about", which does nothing off the home page
      footer: {
        about: { en: "Licensed overseas employment promoter placing Pakistani workers in the Gulf and at home.", ur: "لائسنس یافتہ اوورسیز ایمپلائمنٹ پروموٹر، پاکستانی کارکنوں کو خلیج اور ملک میں ملازمت دلاتے ہیں۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Latest jobs", ur: "تازہ نوکریاں" }, href: "/jobs" },
              { label: { en: "Our services", ur: "ہماری خدمات" }, href: "/services" },
              { label: { en: "For employers", ur: "آجروں کے لیے" }, href: "/employers" },
              { label: { en: "Contact us", ur: "رابطہ کریں" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "TalentBridge Overseas", city: "Lahore" },
  },
  {
    id: "recruiting-02",
    category: "recruiting",
    name: "GulfGate",
    tagline: "Gulf-focused, gold & green",
    description: "Green and gold with Gulf skyline imagery and country tabs for Saudi/UAE/Qatar recruitment agencies.",
    style: ["gulf", "green", "gold"],
    theme: theme({ primary: "#047857", primaryFg: "#fff", secondary: "#064e3b", accent: "#d4af37", accentFg: "#064e3b", bg: "#ffffff", fg: "#052e16", muted: "#ecfdf5", mutedFg: "#4b6b5c", heading: "Cinzel", body: "Lato", radius: "sm", dark: "#064e3b" }),
    brief: {
      header: "Green header, gold logotype, nav, WhatsApp button.",
      hero: "Skyline photo, gold serif headline, country chips (Saudi Arabia, UAE, Qatar, Oman) linking to /jobs?country=.",
      signature: "Featured jobs grouped with country flags/labels; process as gold-numbered steps.",
      layout: "Formal, gold hairlines, green sections.",
    },
    overrides: {
      // /employers copy for this agency (hiring steps, request-form examples)
      employersCta: {
        steps: [
          { icon: "FileText", title: { en: "Send the demand letter", ur: "ڈیمانڈ لیٹر بھیجیں" }, text: { en: "Trades, headcount, salary and contract length.", ur: "شعبے، تعداد، تنخواہ اور معاہدے کی مدت۔" } },
          { icon: "HardHat", title: { en: "Trade tests & selection", ur: "ٹریڈ ٹیسٹ اور انتخاب" }, text: { en: "Candidates are tested in Pakistan; you interview the shortlist.", ur: "امیدواروں کا پاکستان میں ٹیسٹ ہوتا ہے؛ آپ منتخب فہرست کا انٹرویو کرتے ہیں۔" } },
          { icon: "Stethoscope", title: { en: "Medical, visa & protector", ur: "میڈیکل، ویزا اور پروٹیکٹر" }, text: { en: "GAMCA medical, visa stamping and Protector of Emigrants clearance.", ur: "گیمکا میڈیکل، ویزا اسٹیمپنگ اور پروٹیکٹر آف امیگرنٹس کی منظوری۔" } },
          { icon: "Plane", title: { en: "Deployment", ur: "روانگی" }, text: { en: "Tickets and departure, with follow-up after arrival.", ur: "ٹکٹ اور روانگی، اور پہنچنے کے بعد فالو اپ۔" } },
        ],
        positionsExample: { en: "e.g. Drivers, Electricians, Masons", ur: "مثلاً ڈرائیور، الیکٹریشن، مستری" },
        locationExample: { en: "e.g. Riyadh, Dubai or Doha", ur: "مثلاً ریاض، دبئی یا دوحہ" },
        // pinned photos (hero, employers band, about): the seed gave the employers band and About the same
        // handshake photo; this one shows the site crews employers hire
        image: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1200&q=80&auto=format&fit=crop",
      },
      // secondary CTA: the pack's "Submit your CV" went to /jobs like "Browse jobs" beside it (two buttons, one
      // destination); CVs without a vacancy go to WhatsApp, as the CTA band "WhatsApp us your CV" says
      hero: {
        // the brief's Gulf skyline (Dubai), instead of the seeded office-meeting photo
        image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1600&q=80&auto=format&fit=crop",
        eyebrow: { en: "Saudi · UAE · Qatar · Oman", ur: "سعودیہ · یو اے ای · قطر · عمان" },
        title: { en: "Verified Gulf jobs for Pakistani workers", ur: "پاکستانی کارکنوں کے لیے تصدیق شدہ خلیجی نوکریاں" },
        secondaryCta: { label: { en: "WhatsApp your CV", ur: "سی وی واٹس ایپ کریں" }, href: "whatsapp" },
      },
      // reviews come from placed candidates, not "customers"
      testimonials: { eyebrow: { en: "Success stories", ur: "کامیاب کہانیاں" }, title: { en: "What our candidates say", ur: "ہمارے امیدوار کیا کہتے ہیں" } },
      // real Gulf-agency copy instead of the generic "Tell your story…" / "Friendly customer support" defaults
      about: {
        image: "https://images.unsplash.com/photo-1549923746-c502d488b3ea?w=1200&q=80&auto=format&fit=crop",
        body: {
          en: "GulfGate is a Bureau of Emigration licensed overseas employment promoter in Rawalpindi. We recruit drivers, technicians, security guards, nurses and hospitality staff for verified employers in Saudi Arabia, the UAE, Qatar and Oman, and handle GAMCA medical, visa stamping and protector for every candidate we send.",
          ur: "گلف گیٹ راولپنڈی میں بیورو آف امیگریشن سے لائسنس یافتہ اوورسیز ایمپلائمنٹ پروموٹر ہے۔ ہم سعودی عرب، یو اے ای، قطر اور عمان کے تصدیق شدہ آجروں کے لیے ڈرائیورز، ٹیکنیشنز، سیکیورٹی گارڈز، نرسیں اور ہوٹل عملہ بھرتی کرتے ہیں، اور ہر امیدوار کا گامکا میڈیکل، ویزا سٹیمپنگ اور پروٹیکٹر خود کرواتے ہیں۔",
        },
        highlights: [
          { text: { en: "Govt. licensed OEP", ur: "حکومت سے لائسنس یافتہ او ای پی" }, icon: "BadgeCheck" },
          { text: { en: "Verified Gulf employers", ur: "تصدیق شدہ خلیجی آجر" }, icon: "ShieldCheck" },
          { text: { en: "Fees explained in writing", ur: "فیس تحریری طور پر واضح" }, icon: "FileText" },
          { text: { en: "Pre-departure briefing", ur: "روانگی سے پہلے بریفنگ" }, icon: "Plane" },
        ],
        cta: { label: { en: "Browse jobs", ur: "نوکریاں دیکھیں" }, href: "/jobs" },
      },
      // the generic footer links pointed to "#about", which does nothing off the home page
      footer: {
        about: { en: "Licensed overseas employment promoter placing Pakistani workers in Saudi Arabia, the UAE, Qatar and Oman.", ur: "لائسنس یافتہ اوورسیز ایمپلائمنٹ پروموٹر، پاکستانی کارکنوں کو سعودی عرب، یو اے ای، قطر اور عمان میں ملازمت دلاتے ہیں۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Gulf jobs", ur: "خلیجی نوکریاں" }, href: "/jobs" },
              { label: { en: "Our services", ur: "ہماری خدمات" }, href: "/services" },
              { label: { en: "For employers", ur: "آجروں کے لیے" }, href: "/employers" },
              { label: { en: "Contact us", ur: "رابطہ کریں" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "GulfGate Recruitment", city: "Rawalpindi" },
  },
  {
    id: "recruiting-03",
    category: "recruiting",
    name: "HireHub",
    tagline: "Modern startup, violet gradient",
    description: "Startup-style landing with violet gradients, rounded cards and a job-board feel for tech and white-collar recruiting firms.",
    style: ["modern", "startup", "gradient"],
    theme: theme({ primary: "#6d28d9", primaryFg: "#fff", secondary: "#1e1b4b", accent: "#22d3ee", accentFg: "#1e1b4b", bg: "#ffffff", fg: "#1e1b4b", muted: "#f5f3ff", mutedFg: "#6b7280", heading: "Sora", body: "Sora", radius: "xl", dark: "#1e1b4b" }),
    brief: {
      header: "Floating rounded header (glass), gradient logo, pill CTA.",
      hero: "Gradient hero with headline, search bar, floating job cards preview.",
      signature: "Featured jobs as rounded cards with company avatars; stats as gradient tiles.",
      layout: "Rounded-xl, gradients, playful yet professional.",
      motion: "Fade-up sections.",
    },
    overrides: {
      // home meta description: the category blurb ("Job boards, overseas employment, CV submission…") read like a feature list
      seo: { title: { en: "" }, description: { en: "HireHub: tech, finance, sales and support jobs in Karachi, across Pakistan and the Gulf. Free for job seekers. Apply online in minutes.", ur: "ہائر ہب: کراچی، پورے پاکستان اور خلیجی ممالک میں ٹیک، فنانس، سیلز اور سپورٹ کی نوکریاں۔ نوکری کے امیدواروں کے لیے مفت۔ چند منٹ میں آن لائن اپلائی کریں۔" } },
      // the pack's "12 Countries" contradicted "Pakistan and the Gulf", and "10,000+ placed" read like a mass labour
      // exporter; a week to a shortlist is the employer promise this brand makes
      stats: {
        items: [
          { value: "3,500+", label: { en: "Candidates placed", ur: "امیدوار تعینات" } },
          { value: "180+", label: { en: "Hiring partners", ur: "ہائرنگ پارٹنرز" } },
          { value: { en: "7 days", ur: "7 دن" }, label: { en: "To a shortlist", ur: "شارٹ لسٹ کا وقت" } },
          { value: "8+", label: { en: "Years in recruiting", ur: "سال کا تجربہ" } },
        ],
      },
      // a WhatsApp CV route instead of a second button to /jobs (primary CTA and header already go there)
      // eyebrow/subtitle: the pack's "Verified vacancies in Saudi Arabia, UAE, Qatar… transparent processing" reads like
      // an overseas labour promoter, not a Karachi tech and white-collar recruiter
      hero: {
        eyebrow: { en: "Tech & office jobs", ur: "ٹیک اور دفتری نوکریاں" },
        subtitle: {
          en: "Roles in tech, finance, sales and customer support with growing companies in Karachi, across Pakistan and the Gulf. Free for job seekers.",
          ur: "کراچی، پاکستان بھر اور خلیج کی ترقی کرتی کمپنیوں میں ٹیک، فنانس، سیلز اور کسٹمر سپورٹ کی نوکریاں۔ نوکری کے متلاشیوں کے لیے مفت۔",
        },
        secondaryCta: { label: { en: "WhatsApp your CV", ur: "واٹس ایپ پر سی وی بھیجیں" }, href: "whatsapp" },
      },
      // the pack subtitle ("Recruitment, visa processing, medical… pre-departure training") did not match the
      // CV writing / interview coaching / hiring services this brand lists
      services: { subtitle: { en: "CV writing, interview coaching and shortlists for employers, all from one team.", ur: "سی وی رائٹنگ، انٹرویو کوچنگ اور آجروں کے لیے امیدواروں کی فہرست، سب ایک ہی ٹیم سے۔" } },
      // the pack text promised "medical and document processing, and full visa support" (labour export)
      employersCta: {
        text: { en: "Pre-screened shortlists for office, sales, finance and tech roles within a week, with a free replacement in the first 90 days.", ur: "دفتری، سیلز، فنانس اور ٹیک عہدوں کے لیے جانچے گئے امیدواروں کی فہرست ایک ہفتے میں، اور پہلے 90 دن میں مفت متبادل۔" },
        // /employers placeholders: short enough for the half-width inputs (232px at 1440, 285px on phones); the
        // longer "…Sales executives, Software engineers" was cut to "e.g. Accountants, Sales execu"
        positionsExample: { en: "e.g. Accountants, Sales reps", ur: "مثلاً اکاؤنٹنٹ، سیلز ایگزیکٹو" },
        locationExample: { en: "e.g. Karachi or remote", ur: "مثلاً کراچی یا ریموٹ" },
      },
      // white-collar sectors for this brand; every chip links to a search that returns jobs on the demo
      // (the pack's Construction / Hospitality / IT chips opened "No jobs match your search")
      industries: {
        items: [
          { icon: "Headset", title: { en: "Customer support & BPO", ur: "کسٹمر سپورٹ اور بی پی او" }, href: "/jobs?q=customer" },
          { icon: "TrendingUp", title: { en: "Sales & marketing", ur: "سیلز اور مارکیٹنگ" }, href: "/jobs?q=sales" },
          { icon: "Calculator", title: { en: "Accounting & finance", ur: "اکاؤنٹنگ اور فنانس" }, href: "/jobs?q=accountant" },
          { icon: "Stethoscope", title: { en: "Healthcare", ur: "ہیلتھ کیئر" }, href: "/jobs?q=nurse" },
          { icon: "Wrench", title: { en: "Engineering & technical", ur: "انجینئرنگ اور ٹیکنیکل" }, href: "/jobs?q=electrician" },
          { icon: "Plane", title: { en: "Gulf placements", ur: "خلیجی ممالک میں ملازمت" }, href: "/jobs?type=Overseas" },
        ],
      },
      // placement steps for office roles (the pack's "Visa & medical" → "Fly" only fits labour export)
      process: {
        title: { en: "How hiring works", ur: "بھرتی کیسے ہوتی ہے" },
        steps: [
          { title: { en: "Apply", ur: "درخواست دیں" }, text: { en: "Send your CV against any open role.", ur: "کسی بھی آسامی کے لیے اپنا سی وی بھیجیں۔" }, icon: "FileUser" },
          { title: { en: "Screening call", ur: "ابتدائی کال" }, text: { en: "A recruiter calls you within 3 working days.", ur: "3 ورکنگ دن میں ہمارا ریکروٹر آپ کو کال کرتا ہے۔" }, icon: "PhoneCall" },
          { title: { en: "Interview", ur: "انٹرویو" }, text: { en: "Meet the employer, in person or online.", ur: "آجر سے ملاقات، دفتر میں یا آن لائن۔" }, icon: "Handshake" },
          { title: { en: "Offer & joining", ur: "آفر اور جوائننگ" }, text: { en: "We help with the offer, documents and visa for Gulf roles.", ur: "آفر، دستاویزات اور خلیجی ملازمت کے ویزا میں ہم مدد کرتے ہیں۔" }, icon: "BadgeCheck" },
        ],
      },
      // the reviews come from candidates, not "customers"
      testimonials: { title: { en: "What candidates say", ur: "امیدوار کیا کہتے ہیں" } },
      // "Ready to work abroad?" only fits labour export; HireHub places people at home and in the Gulf
      cta: {
        title: { en: "Ready for your next role?", ur: "اگلی نوکری کے لیے تیار ہیں؟" },
        text: { en: "WhatsApp us your CV and the job you want. We reply the same day.", ur: "اپنا سی وی اور مطلوبہ نوکری واٹس ایپ کریں۔ ہم اسی دن جواب دیتے ہیں۔" },
      },
      // real agency copy instead of the generic "Tell your story…" / "Friendly customer support" defaults
      about: {
        body: {
          en: "HireHub is a Karachi recruitment firm for tech and white-collar roles. We match developers, accountants, sales and support professionals with growing companies across Pakistan and the Gulf, screen every candidate before an interview and keep you updated at each step, free of charge for job seekers.",
          ur: "ہائر ہب کراچی کی ایک ریکروٹمنٹ فرم ہے جو ٹیک اور دفتری شعبوں کے لیے بھرتی کرتی ہے۔ ہم ڈویلپرز، اکاؤنٹنٹس، سیلز اور سپورٹ پروفیشنلز کو پاکستان اور خلیج کی ترقی کرتی کمپنیوں سے ملاتے ہیں، انٹرویو سے پہلے ہر امیدوار کی جانچ کرتے ہیں اور ہر مرحلے پر آپ کو باخبر رکھتے ہیں، اور نوکری کے متلاشیوں سے کوئی فیس نہیں لیتے۔",
        },
        highlights: [
          { text: { en: "Pre-screened candidates", ur: "پہلے سے جانچے گئے امیدوار" }, icon: "BadgeCheck" },
          { text: { en: "Verified employers only", ur: "صرف تصدیق شدہ آجر" }, icon: "ShieldCheck" },
          { text: { en: "Free for job seekers", ur: "نوکری کے متلاشیوں کے لیے مفت" }, icon: "Sparkles" },
          { text: { en: "Updates by phone & WhatsApp", ur: "فون اور واٹس ایپ پر اپ ڈیٹس" }, icon: "MessageCircle" },
        ],
        cta: { label: { en: "Browse jobs", ur: "نوکریاں دیکھیں" }, href: "/jobs" },
      },
      // the generic footer links pointed to "#about", which does nothing off the home page
      footer: {
        about: { en: "Recruitment for tech and white-collar roles in Pakistan and the Gulf.", ur: "پاکستان اور خلیج میں ٹیک اور دفتری شعبوں کے لیے بھرتی۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Latest jobs", ur: "تازہ نوکریاں" }, href: "/jobs" },
              { label: { en: "Our services", ur: "ہماری خدمات" }, href: "/services" },
              { label: { en: "For employers", ur: "آجروں کے لیے" }, href: "/employers" },
              { label: { en: "Contact us", ur: "رابطہ کریں" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "HireHub", city: "Karachi" },
  },
  {
    id: "recruiting-04",
    category: "recruiting",
    name: "WorkForce PK",
    tagline: "Blue-collar, bold & simple",
    description: "Bold orange and charcoal, big buttons and simple copy for labour, drivers and skilled-trade recruitment.",
    style: ["bold", "simple", "blue-collar"],
    // primary #c2410c (was #ea580c, 3.6:1 with white text and as text on white): 5.2:1 on white, 4.9:1 on muted
    theme: theme({ primary: "#c2410c", primaryFg: "#fff", secondary: "#1f2937", accent: "#facc15", accentFg: "#1f2937", bg: "#ffffff", fg: "#1f2937", muted: "#fff7ed", mutedFg: "#6b7280", heading: "Oswald", body: "Roboto", radius: "sm", dark: "#1f2937" }),
    brief: {
      header: "Charcoal header, condensed uppercase nav, orange 'Apply now'.",
      hero: "Worker photo, condensed headline, 3 big buttons (Drivers, Labour, Technicians) → /jobs?q=.",
      signature: "Industries as big icon buttons; process with large numbers; WhatsApp CTA huge.",
      layout: "Large touch targets, high contrast, minimal text.",
    },
    overrides: {
      // /employers copy for this agency (hiring steps, request-form examples)
      employersCta: {
        positionsExample: { en: "e.g. Drivers, Welders, Electricians", ur: "مثلاً ڈرائیور، ویلڈر، الیکٹریشن" },
        locationExample: { en: "e.g. Lahore, Karachi or a Gulf city", ur: "مثلاً لاہور، کراچی یا کوئی خلیجی شہر" },
      },
      // one hero badge: the pack's second one, "10,000+ placed", repeated the first stats tile right under the hero
      hero: {
        badges: [{ text: { en: "Govt. licensed (OEP)", ur: "حکومت سے لائسنس یافتہ (OEP)" }, icon: "BadgeCheck" }],
      },
      // blue-collar trades instead of the pack's Healthcare / IT & engineering tiles; every tile opens a
      // search that returns 2–3 jobs on the demo
      industries: {
        eyebrow: { en: "Trades", ur: "شعبے" },
        title: { en: "Trades we recruit for", ur: "ہم کن شعبوں کے لیے بھرتی کرتے ہیں" },
        items: [
          { icon: "HardHat", title: { en: "Construction", ur: "کنسٹرکشن" }, href: "/jobs?q=construction" },
          { icon: "Truck", title: { en: "Drivers & logistics", ur: "ڈرائیورز اور لاجسٹکس" }, href: "/jobs?q=driver" },
          { icon: "Zap", title: { en: "Electricians", ur: "الیکٹریشنز" }, href: "/jobs?q=electrician" },
          { icon: "Flame", title: { en: "Welding & fabrication", ur: "ویلڈنگ اور فیبریکیشن" }, href: "/jobs?q=welder" },
          { icon: "AirVent", title: { en: "AC technicians", ur: "اے سی ٹیکنیشنز" }, href: "/jobs?q=hvac" },
          { icon: "ShieldCheck", title: { en: "Security guards", ur: "سیکیورٹی گارڈز" }, href: "/jobs?q=security" },
        ],
      },
      // agency copy instead of the generic "Tell your story…" / "Friendly customer support" defaults
      about: {
        body: {
          en: "WorkForce PK is a licensed Gujrat agency for drivers, labour and skilled trades. We place heavy and light vehicle drivers, electricians, plumbers, welders, masons and security guards with trusted employers in Saudi Arabia, the UAE, Qatar and across Pakistan. We check every demand letter, guide you through medical, protector and visa, and stay in touch until you start work.",
          ur: "ورک فورس پی کے گجرات کی لائسنس یافتہ ایجنسی ہے جو ڈرائیوروں، مزدوروں اور ہنرمند کاریگروں کے لیے کام کرتی ہے۔ ہم ہیوی اور لائٹ گاڑیوں کے ڈرائیور، الیکٹریشن، پلمبر، ویلڈر، مستری اور سیکیورٹی گارڈز کو سعودی عرب، متحدہ عرب امارات، قطر اور پاکستان بھر کے قابلِ اعتماد آجروں کے پاس بھیجتے ہیں۔ ہم ہر ڈیمانڈ لیٹر کی تصدیق کرتے ہیں، میڈیکل، پروٹیکٹر اور ویزا میں رہنمائی کرتے ہیں اور کام شروع ہونے تک آپ سے رابطے میں رہتے ہیں۔",
        },
        // the licence is the hero badge and the body's first line, so the list adds what a worker asks next: fees
        highlights: [
          { text: { en: "No hidden charges", ur: "کوئی پوشیدہ چارجز نہیں" }, icon: "Wallet" },
          { text: { en: "Verified demand letters", ur: "تصدیق شدہ ڈیمانڈ لیٹر" }, icon: "ShieldCheck" },
          { text: { en: "Medical, protector & visa help", ur: "میڈیکل، پروٹیکٹر اور ویزا میں مدد" }, icon: "FileCheck" },
          { text: { en: "Updates on WhatsApp", ur: "واٹس ایپ پر اپ ڈیٹس" }, icon: "MessageCircle" },
        ],
        cta: { label: { en: "Browse jobs", ur: "نوکریاں دیکھیں" }, href: "/jobs" },
      },
      // reviews come from placed workers and one employer, not "customers"
      testimonials: {
        eyebrow: { en: "Success stories", ur: "کامیابی کی کہانیاں" },
        title: { en: "What workers and employers say", ur: "کارکن اور آجر کیا کہتے ہیں" },
      },
      // the generic "We'd love to hear from you." said nothing about how a worker reaches the agency
      contact: {
        subtitle: { en: "Call, WhatsApp or visit our Gujrat office. We reply the same day.", ur: "کال یا واٹس ایپ کریں، یا ہمارے گجرات دفتر تشریف لائیں۔ ہم اسی دن جواب دیتے ہیں۔" },
      },
      // the generic footer links pointed to "#about", which does nothing off the home page
      footer: {
        about: { en: "Jobs for drivers, labour and skilled trades in Pakistan and the Gulf.", ur: "پاکستان اور خلیج میں ڈرائیوروں، مزدوروں اور ہنرمندوں کے لیے نوکریاں۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Latest jobs", ur: "تازہ نوکریاں" }, href: "/jobs" },
              { label: { en: "Our services", ur: "ہماری خدمات" }, href: "/services" },
              { label: { en: "For employers", ur: "آجروں کے لیے" }, href: "/employers" },
              { label: { en: "Contact us", ur: "رابطہ کریں" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "WorkForce PK", city: "Gujrat" },
  },
  {
    id: "recruiting-05",
    category: "recruiting",
    name: "MedStaff",
    tagline: "Healthcare recruitment, clean teal",
    description: "Clinical teal and white for nurses, doctors and medical staff placement (Gulf and UK).",
    style: ["healthcare", "clean", "teal"],
    // SEO label: "MedStaff International — Healthcare Recruitment Agency" instead of the generic "Recruiting Agency"
    businessType: { en: "Healthcare Recruitment Agency", ur: "ہیلتھ کیئر ریکروٹمنٹ ایجنسی" },
    // WCAG AA: mutedFg was 4.44:1 on the tinted muted bands and accentFg 4.42:1 on the sky accent button
    theme: theme({ primary: "#0f766e", primaryFg: "#fff", secondary: "#134e4a", accent: "#38bdf8", accentFg: "#082f49", bg: "#ffffff", fg: "#0f172a", muted: "#f0fdfa", mutedFg: "#55706c", heading: "Inter", body: "Inter", radius: "lg", dark: "#134e4a" }),
    brief: {
      header: "White header, teal cross-style logo mark, nav, 'Register as nurse' CTA.",
      hero: "Split hero with medical staff photo, headline, licence badges (DataFlow, Prometric, NMC).",
      signature: "Process section covers licensing steps; industries replaced by specialities chips.",
      layout: "Clean clinical, teal CTAs, rounded-lg.",
    },
    overrides: { hero: { eyebrow: { en: "Nurses · Doctors · Technicians", ur: "نرسیں · ڈاکٹرز · ٹیکنیشنز" }, title: { en: "Healthcare careers abroad, handled end to end", ur: "بیرونِ ملک ہیلتھ کیئر کیریئر، شروع سے آخر تک ہماری ذمہ داری" }, subtitle: { en: "Verified hospital vacancies in Saudi Arabia, the UAE, Qatar and the UK. We guide you through DataFlow, Prometric and NMC licensing, free of charge.", ur: "سعودی عرب، یو اے ای، قطر اور برطانیہ کے اسپتالوں میں تصدیق شدہ آسامیاں۔ ڈیٹا فلو، پرومیٹرک اور NMC لائسنسنگ میں مفت رہنمائی۔" }, primaryCta: { label: { en: "Browse jobs", ur: "نوکریاں دیکھیں" }, href: "/jobs" }, secondaryCta: { label: { en: "Nursing jobs", ur: "نرسنگ کی نوکریاں" }, href: "/jobs?q=nurse" }, badges: [{ text: { en: "DataFlow verified", ur: "ڈیٹا فلو تصدیق" }, icon: "ShieldCheck" }, { text: { en: "Prometric prep", ur: "پرومیٹرک کی تیاری" }, icon: "ClipboardCheck" }, { text: { en: "NMC (UK) support", ur: "این ایم سی (یو کے) سپورٹ" }, icon: "BadgeCheck" }] }, industries: { eyebrow: { en: "Clinical roles", ur: "طبی عملہ" }, title: { en: "Specialities we place", ur: "ہم جن شعبوں میں تعینات کرتے ہیں" }, items: [{ icon: "Stethoscope", title: { en: "Registered nurses", ur: "رجسٹرڈ نرسیں" }, href: "/jobs?q=nurse" }, { icon: "HeartPulse", title: { en: "Doctors & specialists", ur: "ڈاکٹرز اور اسپیشلسٹس" }, href: "/jobs?q=medical%20officer" }, { icon: "Microscope", title: { en: "Lab technicians", ur: "لیب ٹیکنیشنز" }, href: "/jobs?q=lab" }, { icon: "Pill", title: { en: "Pharmacists", ur: "فارماسسٹس" }, href: "/jobs?q=pharmacist" }, { icon: "Activity", title: { en: "Physiotherapists", ur: "فزیوتھراپسٹس" }, href: "/jobs?q=physio" }, { icon: "BedDouble", title: { en: "ICU & critical care", ur: "آئی سی یو اور کریٹیکل کیئر" }, href: "/jobs?q=ICU" }] },
      // every chip lands on matching openings: "doctor" and "paramedic" matched no job title/description
      // (doctors are advertised as "Medical Officer"; no paramedic role), so those chips opened an empty search
      // the pack subtitle ("Recruitment, visa processing, medical, documentation and pre-departure training")
      // read as labour export; name who the placement, visa and CV services are for
      services: { subtitle: { en: "Hospital placement, visas and CV support for nurses, doctors and allied health staff.", ur: "نرسوں، ڈاکٹروں اور الائیڈ ہیلتھ اسٹاف کے لیے اسپتالوں میں تعیناتی، ویزا اور سی وی میں مدد۔" } },
      // healthcare stats: "hospital partners" and "healthcare staff placed" instead of generic employer counts
      stats: {
        items: [
          { value: "10,000+", label: { en: "Healthcare staff placed", ur: "ہیلتھ کیئر اسٹاف تعینات" } },
          { value: "250+", label: { en: "Hospital partners", ur: "اسپتال پارٹنرز" } },
          { value: "12", label: { en: "Countries", ur: "ممالک" } },
          { value: "15+", label: { en: "Years of experience", ur: "سال کا تجربہ" } },
        ],
      },
      // the brief's signature: the process covers licensing (DataFlow, Prometric, NMC), not the generic Apply > Interview > Fly
      process: {
        eyebrow: { en: "Licensing", ur: "لائسنسنگ" },
        title: { en: "From application to your first shift", ur: "درخواست سے پہلی ڈیوٹی تک" },
        steps: [
          { title: { en: "Apply & screening", ur: "درخواست اور جانچ" }, text: { en: "Send your CV, degree and PNC/PMDC registration. We match you to verified hospital openings.", ur: "اپنا سی وی، ڈگری اور PNC/PMDC رجسٹریشن بھیجیں۔ ہم آپ کو تصدیق شدہ اسپتالوں کی آسامیوں سے ملاتے ہیں۔" }, icon: "FileUser" },
          { title: { en: "DataFlow verification", ur: "ڈیٹا فلو تصدیق" }, text: { en: "We file your DataFlow primary source verification and track it until the report is issued.", ur: "ہم آپ کی ڈیٹا فلو پرائمری سورس ویریفکیشن جمع کرواتے ہیں اور رپورٹ جاری ہونے تک پیروی کرتے ہیں۔" }, icon: "ShieldCheck" },
          { title: { en: "Licensing exam", ur: "لائسنسنگ امتحان" }, text: { en: "Prometric, DHA, HAAD or NMC CBT/OSCE: prep material, mock tests and exam booking.", ur: "پرومیٹرک، DHA، HAAD یا NMC کا CBT/OSCE: تیاری کا مواد، ماک ٹیسٹ اور امتحان کی بکنگ۔" }, icon: "ClipboardCheck" },
          { title: { en: "Visa & deployment", ur: "ویزا اور روانگی" }, text: { en: "Offer letter, medical, visa, Protector and ticket, then support until your first shift.", ur: "آفر لیٹر، میڈیکل، ویزا، پروٹیکٹر اور ٹکٹ، اور پہلی ڈیوٹی تک ساتھ۔" }, icon: "Plane" },
        ],
      },
      // hospital-facing copy instead of the generic "Pre-screened candidates … Gulf and local employers"
      employersCta: {
        title: { en: "Hospitals: licensed staff, ready to deploy", ur: "اسپتالوں کے لیے: لائسنس یافتہ عملہ، تعیناتی کے لیے تیار" },
        text: { en: "Pre-screened nurses, doctors and allied health staff with DataFlow, Prometric and NMC paperwork handled, for Gulf and UK hospitals.", ur: "خلیج اور برطانیہ کے اسپتالوں کے لیے جانچی ہوئی نرسیں، ڈاکٹرز اور الائیڈ ہیلتھ اسٹاف، ڈیٹا فلو، پرومیٹرک اور NMC کے کاغذات مکمل۔" },
        cta: { label: { en: "Request staff", ur: "عملہ درکار ہے" }, href: "/employers" },
        // a clinical team at work (health pool) for the hospital band: the seed gave it an office handshake,
        // shown right above the About block's doctor handshake
        image: "https://images.unsplash.com/photo-1551601651-2a8555f1a136?w=1600&q=80&auto=format&fit=crop",
        steps: [
          { icon: "ClipboardList", title: { en: "Share the vacancies", ur: "آسامیاں بتائیں" }, text: { en: "Specialty, grade, headcount and the licence you need.", ur: "شعبہ، گریڈ، تعداد اور درکار لائسنس۔" } },
          { icon: "BadgeCheck", title: { en: "Licence & credential checks", ur: "لائسنس اور اسناد کی جانچ" }, text: { en: "PMDC/PNC registration, DataFlow and Prometric or NMC status checked.", ur: "پی ایم ڈی سی/پی این سی رجسٹریشن، ڈیٹا فلو اور پرومیٹرک یا NMC کی جانچ۔" } },
          { icon: "Video", title: { en: "Clinical interviews", ur: "کلینیکل انٹرویو" }, text: { en: "You interview the shortlist online; we arrange the panel.", ur: "آپ منتخب امیدواروں کا آن لائن انٹرویو کرتے ہیں؛ پینل کا انتظام ہم کرتے ہیں۔" } },
          { icon: "Plane", title: { en: "Visa & joining", ur: "ویزا اور جوائننگ" }, text: { en: "Medical, visa and travel handled until the first shift.", ur: "پہلی شفٹ تک میڈیکل، ویزا اور سفر کی ذمہ داری ہماری۔" } },
        ],
        positionsExample: { en: "e.g. Staff nurses, Lab technicians, Pharmacists", ur: "مثلاً اسٹاف نرسیں، لیب ٹیکنیشن، فارماسسٹ" },
        locationExample: { en: "e.g. Lahore, Riyadh or London", ur: "مثلاً لاہور، ریاض یا لندن" },
        // /employers h1 and form heading for a hospital audience (blank keeps the neutral "Hire through us")
        pageTitle: { en: "Hire healthcare staff", ur: "ہیلتھ کیئر اسٹاف بھرتی کریں" },
        formTitle: { en: "Send your staffing requirement", ur: "اپنی اسٹاف کی ضرورت بھیجیں" },
      },
      // reviews come from placed staff and a hospital, not "customers"
      testimonials: {
        eyebrow: { en: "Success stories", ur: "کامیابی کی کہانیاں" },
        title: { en: "What nurses, doctors and hospitals say", ur: "نرسیں، ڈاکٹرز اور اسپتال کیا کہتے ہیں" },
      },
      contact: {
        subtitle: { en: "Call, WhatsApp or visit our Islamabad office. We reply the same day.", ur: "کال یا واٹس ایپ کریں، یا ہمارے اسلام آباد دفتر تشریف لائیں۔ ہم اسی دن جواب دیتے ہیں۔" },
      },
      // clinic-recruiter copy instead of the generic "Tell your story…" / "Friendly customer support" defaults
      about: {
        body: {
          en: "MedStaff International is a licensed Islamabad agency that places Pakistani nurses, doctors, pharmacists and allied health staff with hospitals in Saudi Arabia, the UAE, Qatar and the UK. We verify every hospital offer, prepare you for Prometric and licensing exams, handle DataFlow and NMC paperwork, and stay with you until your first shift.",
          ur: "میڈ اسٹاف انٹرنیشنل اسلام آباد کی لائسنس یافتہ ایجنسی ہے جو پاکستانی نرسوں، ڈاکٹروں، فارماسسٹس اور الائیڈ ہیلتھ اسٹاف کو سعودی عرب، یو اے ای، قطر اور برطانیہ کے اسپتالوں میں تعینات کرتی ہے۔ ہم ہر اسپتال کی پیشکش کی تصدیق کرتے ہیں، پرومیٹرک اور لائسنسنگ امتحانات کی تیاری کرواتے ہیں، ڈیٹا فلو اور NMC کے کاغذات سنبھالتے ہیں اور پہلی ڈیوٹی تک آپ کے ساتھ رہتے ہیں۔",
        },
        highlights: [
          { text: { en: "Govt. licensed (OEP)", ur: "حکومت سے لائسنس یافتہ (OEP)" }, icon: "BadgeCheck" },
          { text: { en: "Verified hospital offers", ur: "تصدیق شدہ اسپتال پیشکشیں" }, icon: "Hospital" },
          { text: { en: "Licensing exam guidance", ur: "لائسنسنگ امتحان میں رہنمائی" }, icon: "GraduationCap" },
          { text: { en: "Updates on WhatsApp", ur: "واٹس ایپ پر اپ ڈیٹس" }, icon: "MessageCircle" },
        ],
        cta: { label: { en: "Browse jobs", ur: "نوکریاں دیکھیں" }, href: "/jobs" },
      },
      // the generic footer links pointed to "#about", which does nothing off the home page
      footer: {
        about: { en: "Healthcare recruitment for nurses, doctors and allied health staff in the Gulf and the UK.", ur: "خلیج اور برطانیہ میں نرسوں، ڈاکٹروں اور الائیڈ ہیلتھ اسٹاف کے لیے بھرتی۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Latest jobs", ur: "تازہ نوکریاں" }, href: "/jobs" },
              { label: { en: "Nursing jobs", ur: "نرسنگ کی نوکریاں" }, href: "/jobs?q=nurse" },
              { label: { en: "Our services", ur: "ہماری خدمات" }, href: "/services" },
              { label: { en: "For hospitals", ur: "اسپتالوں کے لیے" }, href: "/employers" },
              { label: { en: "Contact us", ur: "رابطہ کریں" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "MedStaff International", city: "Islamabad" },
  },
  {
    id: "recruiting-06",
    category: "recruiting",
    name: "Skyline Careers",
    tagline: "Dark premium executive search",
    description: "Dark charcoal with gold, serif headings and a discreet, executive-search tone for senior placements and headhunting.",
    style: ["dark", "executive", "premium"],
    theme: theme({ primary: "#c9a227", primaryFg: "#111111", secondary: "#f5f5f4", secondaryFg: "#111111", accent: "#e7e5e4", accentFg: "#111111", bg: "#121212", fg: "#f5f5f4", muted: "#1c1c1c", mutedFg: "#a8a29e", card: "#181818", border: "#2c2c2c", heading: "Playfair Display", body: "Inter", radius: "none", dark: "#0a0a0a" }),
    // SEO label: "Skyline Careers — Executive Search Firm, Karachi" instead of the category's generic "Recruiting Agency"
    businessType: { en: "Executive Search Firm", ur: "ایگزیکٹو سرچ فرم" },
    brief: {
      header: "Black header, gold serif logo, minimal nav.",
      hero: "Typographic hero, gold rule, single CTA 'Confidential enquiry'.",
      signature: "Featured jobs as understated list rows; team section prominent (consultants).",
      layout: "Dark, square corners, generous margins, gold hairlines.",
    },
    overrides: {
      // executive-search copy and the brief's single "Confidential enquiry" CTA instead of the generic "Browse jobs" hero
      hero: {
        eyebrow: { en: "Executive search · Senior placements", ur: "ایگزیکٹو سرچ · سینئر تعیناتیاں" },
        title: { en: "Senior talent, placed with discretion", ur: "اعلیٰ قابلیت، مکمل رازداری کے ساتھ" },
        subtitle: { en: "We headhunt managers, directors and specialists for leading employers in Pakistan and the Gulf. Every search is handled in confidence.", ur: "ہم پاکستان اور خلیج کے بڑے اداروں کے لیے مینیجرز، ڈائریکٹرز اور ماہرین تلاش کرتے ہیں۔ ہر تلاش مکمل رازداری سے کی جاتی ہے۔" },
        primaryCta: { label: { en: "Confidential enquiry", ur: "خفیہ رابطہ" }, href: "/contact" },
        // the pack badges "Govt. licensed (OEP)" (an overseas employment promoter licence) and "10,000+ placed" are
        // labour-export claims; the count matches the stats below
        badges: [
          { text: { en: "Confidential by default", ur: "ہر تلاش رازدارانہ" }, icon: "ShieldCheck" },
          { text: { en: "850+ senior placements", ur: "⁦850+⁩ سینئر تعیناتیاں" }, icon: "Users" },
        ],
      },
      // executive-search figures instead of the pack's mass-placement "10,000+ candidates placed" / "12 countries"
      // (the copy everywhere says Pakistan and the Gulf)
      stats: {
        items: [
          { value: "850+", label: { en: "Senior placements", ur: "سینئر تعیناتیاں" } },
          { value: "120+", label: { en: "Client companies", ur: "کلائنٹ کمپنیاں" } },
          { value: "92%", label: { en: "Still in role after a year", ur: "ایک سال بعد بھی اسی عہدے پر" } },
          { value: "15+", label: { en: "Years in executive search", ur: "سال کا ایگزیکٹو سرچ تجربہ" } },
        ],
      },
      // senior-hiring sectors instead of the pack's "Drivers & logistics" / "Security"; every link opens a search
      // that returns jobs on the demo (the pack's /jobs?q=driver listed none)
      industries: {
        items: [
          { icon: "Landmark", title: { en: "Finance & banking", ur: "فنانس اور بینکنگ" }, href: "/jobs?q=financial" },
          { icon: "TrendingUp", title: { en: "Sales & commercial", ur: "سیلز اور کمرشل" }, href: "/jobs?q=sales" },
          { icon: "Factory", title: { en: "Manufacturing & engineering", ur: "مینوفیکچرنگ اور انجینئرنگ" }, href: "/jobs?q=engineering" },
          { icon: "Stethoscope", title: { en: "Healthcare", ur: "ہیلتھ کیئر" }, href: "/jobs?q=hospital" },
          { icon: "Building2", title: { en: "Construction & real estate", ur: "کنسٹرکشن اور رئیل اسٹیٹ" }, href: "/jobs?q=construction" },
          { icon: "Hotel", title: { en: "Hospitality", ur: "ہاسپیٹیلیٹی" }, href: "/jobs?q=hotel" },
        ],
      },
      // the pack subtitle ("Recruitment, visa processing, medical, documentation and pre-departure training") is
      // labour export; these are the three services this firm lists
      services: {
        subtitle: {
          en: "Executive search, leadership assessment and salary benchmarking for senior hires.",
          ur: "سینئر بھرتیوں کے لیے ایگزیکٹو سرچ، قیادت کی جانچ اور تنخواہوں کا موازنہ۔",
        },
      },
      // real executive-search copy instead of the generic "Tell your story…" / "Friendly customer support" defaults
      about: {
        // the pack title "A licensed agency you can trust" reads like an overseas labour agency
        title: { en: "Discreet search, trusted by employers", ur: "رازدارانہ تلاش، آجروں کا اعتماد" },
        body: {
          en: "Skyline Careers is a Karachi executive search firm. For fifteen years we have placed senior managers, finance heads, engineers and sales leaders with leading companies in Pakistan and the Gulf, working discreetly with both the employer and the candidate.",
          ur: "اسکائی لائن کیریئرز کراچی کی ایک ایگزیکٹو سرچ فرم ہے۔ پندرہ سال سے ہم سینئر مینیجرز، فنانس سربراہان، انجینئرز اور سیلز لیڈرز کو پاکستان اور خلیج کی نمایاں کمپنیوں میں تعینات کر رہے ہیں، اور آجر اور امیدوار دونوں کے ساتھ مکمل رازداری سے کام کرتے ہیں۔",
        },
        highlights: [
          { text: { en: "Confidential searches", ur: "خفیہ تلاش" }, icon: "Lock" },
          { text: { en: "Senior & specialist roles", ur: "سینئر اور ماہرانہ عہدے" }, icon: "Briefcase" },
          { text: { en: "Pre-screened shortlists", ur: "جانچی ہوئی مختصر فہرست" }, icon: "BadgeCheck" },
          { text: { en: "Pakistan & Gulf employers", ur: "پاکستان اور خلیجی آجر" }, icon: "Globe" },
        ],
        cta: { label: { en: "Confidential enquiry", ur: "خفیہ رابطہ" }, href: "/contact" },
      },
      // executive-search process instead of the pack's labour-export steps ("Visa & medical" → "Fly")
      process: {
        title: { en: "How a search works", ur: "تلاش کیسے ہوتی ہے" },
        steps: [
          { title: { en: "Brief", ur: "ضرورت کا جائزہ" }, text: { en: "We agree the role, salary band and the profile you need.", ur: "ہم عہدہ، تنخواہ کی حد اور مطلوبہ پروفائل طے کرتے ہیں۔" }, icon: "ClipboardList" },
          { title: { en: "Search", ur: "تلاش" }, text: { en: "Our consultants approach proven people, discreetly.", ur: "ہمارے کنسلٹنٹس آزمودہ افراد سے رازداری کے ساتھ رابطہ کرتے ہیں۔" }, icon: "Search" },
          { title: { en: "Shortlist", ur: "مختصر فہرست" }, text: { en: "You meet three to five interviewed, reference-checked candidates.", ur: "آپ تین سے پانچ انٹرویو شدہ اور تصدیق شدہ امیدواروں سے ملتے ہیں۔" }, icon: "ListChecks" },
          { title: { en: "Placement", ur: "تعیناتی" }, text: { en: "We handle the offer and stay in touch through the first months.", ur: "ہم پیشکش کا عمل سنبھالتے ہیں اور ابتدائی مہینوں تک رابطے میں رہتے ہیں۔" }, icon: "Handshake" },
        ],
      },
      // the pack's "Pre-screened candidates, medical and document processing …" is volume manpower copy; a
      // different photo from the About one (the seed gave both the same picture)
      employersCta: {
        title: { en: "Hiring a senior leader?", ur: "کسی سینئر عہدے کے لیے بھرتی؟" },
        text: { en: "Confidential search for managers, directors and specialists, with a reference-checked shortlist in two to three weeks.", ur: "مینیجرز، ڈائریکٹرز اور ماہرین کی رازدارانہ تلاش، اور دو سے تین ہفتوں میں تصدیق شدہ امیدواروں کی مختصر فہرست۔" },
        image: "https://images.unsplash.com/photo-1686771416282-3888ddaf249b?w=1600&q=80&auto=format&fit=crop",
        steps: [
          { icon: "ClipboardList", title: { en: "Brief & mandate", ur: "بریف اور مینڈیٹ" }, text: { en: "The role, reporting line, package and what success looks like.", ur: "عہدہ، رپورٹنگ لائن، پیکج اور کامیابی کا معیار۔" } },
          { icon: "Search", title: { en: "Market mapping", ur: "مارکیٹ میپنگ" }, text: { en: "We map the leaders in your sector, not only active job-seekers.", ur: "ہم آپ کے شعبے کے نمایاں لوگوں کی نشاندہی کرتے ہیں، صرف نوکری ڈھونڈنے والوں کی نہیں۔" } },
          { icon: "ShieldCheck", title: { en: "Confidential approach", ur: "رازدارانہ رابطہ" }, text: { en: "Discreet conversations and reference-checked shortlists.", ur: "محتاط گفتگو اور حوالہ جات سے تصدیق شدہ مختصر فہرست۔" } },
          { icon: "Handshake", title: { en: "Offer & onboarding", ur: "آفر اور آغاز" }, text: { en: "We support the offer, the notice period and the first months.", ur: "آفر، نوٹس پیریڈ اور ابتدائی مہینوں میں ہم ساتھ رہتے ہیں۔" } },
        ],
        // same employer CTA as the header ("Request staff" read like a volume manpower agency)
        cta: { label: { en: "Hire a leader", ur: "سینئر بھرتی کریں" }, href: "/employers" },
        // short enough for the half-width /employers inputs (165px of text at 1024, 232px at 1440): "e.g. CFO, Head of
        // Sales, Plant manager" (298px) was cut to "e.g. CFO, Head of Sales, Plant", "…Lahore or Dubai" (220px) too
        positionsExample: { en: "e.g. CFO, GM Sales", ur: "مثلاً سی ایف او، جی ایم" },
        locationExample: { en: "e.g. Karachi or Dubai", ur: "مثلاً کراچی، لاہور یا دبئی" },
        // /employers h1 + <title> and form heading in the retained-search voice (blank falls back to the neutral
        // "Hire through us" / "Send your requirement")
        pageTitle: { en: "Retain us for a search", ur: "تلاش کی ذمہ داری ہمیں سونپیں" },
        formTitle: { en: "Brief us on the role", ur: "عہدے کی تفصیل ہمیں بتائیں" },
      },
      // the brief's prominent consultants section: the generic "Our people / Meet the team" did not say who they are
      team: {
        eyebrow: { en: "Consultants", ur: "کنسلٹنٹس" },
        title: { en: "Your search consultants", ur: "آپ کے سرچ کنسلٹنٹس" },
      },
      // reviews come from placed candidates and client companies, not shop "customers"
      testimonials: { title: { en: "What candidates and clients say", ur: "امیدوار اور کلائنٹس کیا کہتے ہیں" } },
      // "Ready to work abroad?" only fits labour export
      cta: {
        title: { en: "Considering your next senior role?", ur: "اگلے سینئر عہدے کا سوچ رہے ہیں؟" },
        text: { en: "Share your CV in confidence on WhatsApp. A consultant replies the same day.", ur: "اپنا سی وی رازداری سے واٹس ایپ کریں۔ ہمارا کنسلٹنٹ اسی دن جواب دیتا ہے۔" },
        cta: { label: { en: "WhatsApp in confidence", ur: "رازداری سے واٹس ایپ کریں" }, href: "whatsapp" },
      },
      // the generic footer links pointed to "#about", which does nothing off the home page
      footer: {
        about: { en: "Discreet executive search for senior and specialist roles in Pakistan and the Gulf.", ur: "پاکستان اور خلیج میں سینئر اور ماہرانہ عہدوں کے لیے رازدارانہ ایگزیکٹو سرچ۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Latest jobs", ur: "تازہ نوکریاں" }, href: "/jobs" },
              { label: { en: "Our services", ur: "ہماری خدمات" }, href: "/services" },
              { label: { en: "For employers", ur: "آجروں کے لیے" }, href: "/employers" },
              { label: { en: "Contact us", ur: "رابطہ کریں" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Skyline Careers", city: "Karachi" },
  },
  {
    id: "recruiting-07",
    category: "recruiting",
    name: "Apna Rozgar",
    tagline: "Urdu-friendly, green & white, community",
    description: "Green-and-white Pakistan palette, large Urdu-friendly type and simple sections for local job placement and skills training centres.",
    style: ["local", "green", "accessible"],
    theme: theme({ primary: "#15803d", primaryFg: "#fff", secondary: "#14532d", accent: "#fbbf24", accentFg: "#14532d", bg: "#ffffff", fg: "#1f2937", muted: "#f0fdf4", mutedFg: "#4b5f52", heading: "Nunito", body: "Nunito", radius: "lg", dark: "#14532d" }),
    brief: {
      header: "Green header, crescent-inspired logo mark, big font sizes, language switch prominent.",
      hero: "Simple hero, big headline, two large buttons, phone number visible.",
      signature: "Industries as big colourful tiles; testimonials with photos.",
      layout: "Large type, high contrast, accessible spacing.",
    },
    defaultSettings: { languages: { urduEnabled: true, defaultLang: "ur" } },
    overrides: {
      // the pack's secondary "Submit your CV" opened /jobs, the same page as "Browse jobs" beside it (and the header
      // CTA): CVs without a vacancy go to WhatsApp, as the CTA band "WhatsApp us your CV" already says
      hero: { secondaryCta: { label: { en: "WhatsApp your CV", ur: "واٹس ایپ پر سی وی بھیجیں" }, href: "whatsapp" } },
      // the pack's "12 Countries" contradicted this centre's own copy ("jobs in Pakistan and the Gulf": 6 GCC + Pakistan)
      stats: {
        items: [
          { value: "10,000+", label: { en: "Candidates placed", ur: "امیدوار تعینات" } },
          { value: "250+", label: { en: "Employer partners", ur: "آجر پارٹنرز" } },
          { value: "7", label: { en: "Countries", ur: "ممالک" } },
          { value: "15+", label: { en: "Years of experience", ur: "سال کا تجربہ" } },
        ],
      },
      // /employers request form: the neutral examples ("e.g. Drivers, Electricians, Accountants", "e.g. Lahore, Dubai or
      // remote") were cut off in the half-width inputs (283px of text in 232px at 1440, 165px at 1024); these fit
      // (158/152px EN, 121/145px UR) and match a Sialkot centre for skilled workers
      employersCta: {
        positionsExample: { en: "e.g. Drivers, Welders", ur: "مثلاً ڈرائیور، ویلڈر" },
        locationExample: { en: "e.g. Sialkot or Dubai", ur: "مثلاً سیالکوٹ یا دبئی" },
      },
      // community job-centre copy instead of the generic "Tell your story…" / "Friendly customer support" defaults
      about: {
        body: {
          en: "Apna Rozgar Centre is a licensed job placement and skills centre in Sialkot. We help workers from Sialkot and nearby towns find verified jobs in Pakistan and the Gulf, and guide every candidate through CV, trade test, medical, visa and departure, in Urdu and in person.",
          ur: "اپنا روزگار سینٹر سیالکوٹ کا ایک لائسنس یافتہ روزگار اور ہنر مرکز ہے۔ ہم سیالکوٹ اور آس پاس کے قصبوں کے محنت کشوں کو پاکستان اور خلیجی ممالک میں تصدیق شدہ نوکریاں تلاش کرنے میں مدد دیتے ہیں، اور سی وی، ٹریڈ ٹیسٹ، میڈیکل، ویزا اور روانگی تک ہر مرحلے میں اردو میں اور خود مل کر رہنمائی کرتے ہیں۔",
        },
        highlights: [
          { text: { en: "Government-licensed OEP", ur: "حکومت سے لائسنس یافتہ ادارہ" }, icon: "BadgeCheck" },
          { text: { en: "Free registration for workers", ur: "کارکنوں کے لیے مفت رجسٹریشن" }, icon: "HandCoins" },
          { text: { en: "Help in Urdu, face to face", ur: "اردو میں، آمنے سامنے رہنمائی" }, icon: "Languages" },
          { text: { en: "Skills & trade test training", ur: "ہنر اور ٹریڈ ٹیسٹ کی تربیت" }, icon: "Wrench" },
        ],
        cta: { label: { en: "Visit or call us", ur: "ہم سے ملیں یا کال کریں" }, href: "/contact" },
      },
      // a job centre has candidates and employers, not "customers"
      testimonials: {
        eyebrow: { en: "Success stories", ur: "کامیابی کی کہانیاں" },
        title: { en: "What our candidates and employers say", ur: "ہمارے امیدوار اور آجر کیا کہتے ہیں" },
      },
      // walk-in job centre: the generic "We'd love to hear from you." said nothing about visiting or Urdu help
      contact: {
        subtitle: { en: "Visit our Sialkot office, call or WhatsApp us. We help you in Urdu.", ur: "ہمارے سیالکوٹ دفتر تشریف لائیں، کال یا واٹس ایپ کریں۔ ہم اردو میں رہنمائی کرتے ہیں۔" },
      },
      // the generic footer had no Jobs link and its "#about" link did nothing off the home page
      footer: {
        about: { en: "Licensed job placement and skills centre in Sialkot: verified jobs in Pakistan and the Gulf, with help in Urdu.", ur: "سیالکوٹ کا لائسنس یافتہ روزگار اور ہنر مرکز: پاکستان اور خلیج میں تصدیق شدہ نوکریاں، اردو میں رہنمائی کے ساتھ۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Latest jobs", ur: "تازہ نوکریاں" }, href: "/jobs" },
              { label: { en: "Our services", ur: "ہماری خدمات" }, href: "/services" },
              { label: { en: "For employers", ur: "آجروں کے لیے" }, href: "/employers" },
              { label: { en: "Contact us", ur: "رابطہ کریں" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Apna Rozgar Centre", city: "Sialkot" },
  },
  {
    id: "recruiting-08",
    category: "recruiting",
    name: "Crew Connect",
    tagline: "Hospitality & cruise staffing, coral",
    description: "Coral and navy with lively photography for hotel, restaurant and cruise-ship staffing agencies.",
    style: ["hospitality", "lively", "coral"],
    // accent was sky #0ea5e9: white text on the employers band and the "Submit your CV" link had 2.8:1 contrast;
    // #0270ad keeps the sea-blue feel at 5.3:1.
    // mutedFg: slate #64748b on the blush #fff1f2 sections was 4.33:1 (11px job-card tags, FAQ answers, subtitles);
    // #5b6b82 is 4.94:1 there and 5.4:1 on white
    // primary was #f43f5e: white labels on it were 3.67:1 (every button, the coral stat tiles, the hours "Today" chip,
    // the inner-page hero band). #d73753 is the same coral hue 12% deeper: white on it is 4.6:1, and it is 4.6:1 as
    // text on white, so small coral text no longer needs a darker ink.
    theme: theme({ primary: "#d73753", primaryFg: "#fff", secondary: "#0f172a", accent: "#0270ad", accentFg: "#fff", bg: "#ffffff", fg: "#0f172a", muted: "#fff1f2", mutedFg: "#5b6b82", heading: "Outfit", body: "Outfit", radius: "xl", dark: "#0f172a" }),
    // SEO label: "Crew Connect — Hospitality Staffing Agency, Lahore" instead of the category's generic "Recruiting Agency"
    businessType: { en: "Hospitality Staffing Agency", ur: "ہاسپیٹیلیٹی اسٹافنگ ایجنسی" },
    brief: {
      header: "White header, coral logo, rounded nav, 'Apply' pill.",
      hero: "Collage of hospitality photos, headline, search bar.",
      signature: "Industries as photo tiles (Hotels, Cruise, Restaurants, Airlines); stats in coral.",
      layout: "Rounded, lively, photo-rich.",
    },
    overrides: {
      // /employers copy for this agency (hiring steps, request-form examples)
      employersCta: {
        positionsExample: { en: "e.g. Chefs, Waiters, Housekeeping, Cabin crew", ur: "مثلاً شیف، ویٹر، ہاؤس کیپنگ، کیبن کریو" },
        locationExample: { en: "e.g. Dubai, Doha or cruise ships", ur: "مثلاً دبئی، دوحہ یا کروز شپ" },
        // /employers h1 + <title> and form heading in the agency's voice (blank falls back to the neutral
        // "Hire through us" / "Send your requirement")
        pageTitle: { en: "Hire hospitality staff", ur: "ہاسپیٹیلیٹی اسٹاف بھرتی کریں" },
        formTitle: { en: "Tell us which crew you need", ur: "بتائیں آپ کو کون سا عملہ چاہیے" },
      },
      // home meta description: the category blurb ("Job boards, overseas employment, CV submission…") read like a feature list
      seo: { title: { en: "" }, description: { en: "Crew Connect, Lahore: hotel, restaurant, cruise-ship and airline jobs in Pakistan and the Gulf. Free registration for chefs, waiters and cabin crew.", ur: "کریو کنیکٹ، لاہور: پاکستان اور خلیجی ممالک میں ہوٹل، ریسٹورنٹ، کروز شپ اور ایئر لائن کی نوکریاں۔ شیف، ویٹرز اور کیبن کریو کے لیے مفت رجسٹریشن۔" } },
      // hospitality & cruise staffing copy instead of the generic "Your next job starts here" hero
      hero: {
        eyebrow: { en: "Hotels · Cruise ships · Restaurants · Airlines", ur: "ہوٹل · کروز شپ · ریسٹورنٹ · ایئرلائنز" },
        title: { en: "Hospitality careers in Pakistan, the Gulf and at sea", ur: "پاکستان، خلیج اور سمندر پر ہاسپیٹیلیٹی کیریئر" },
        subtitle: {
          en: "Verified jobs for chefs, waiters, housekeeping, front-desk and cabin crew. Free registration and help with visa, medical and documents.",
          ur: "شیف، ویٹر، ہاؤس کیپنگ، فرنٹ ڈیسک اور کیبن کریو کے لیے تصدیق شدہ نوکریاں۔ مفت رجسٹریشن، اور ویزا، میڈیکل اور دستاویزات میں مدد۔",
        },
        // "Submit your CV" went to /jobs, the same page as the primary "Browse jobs" button: a WhatsApp CV route instead
        secondaryCta: { label: { en: "WhatsApp your CV", ur: "واٹس ایپ پر سی وی بھیجیں" }, href: "whatsapp" },
      },
      // the brief's four hospitality tiles (Hotels, Cruise, Restaurants, Airlines) instead of the 6 generic sectors
      industries: {
        eyebrow: { en: "Sectors", ur: "شعبے" },
        title: { en: "Where our crews work", ur: "ہمارا عملہ کہاں کام کرتا ہے" },
        // every tile opens a filtered board; the demo seed now has an "Airline Cabin Crew" vacancy for "?q=airline"
        items: [
          { icon: "Hotel", title: { en: "Hotels & resorts", ur: "ہوٹل اور ریزورٹس" }, href: "/jobs?q=hotel" },
          { icon: "Ship", title: { en: "Cruise ships", ur: "کروز شپ" }, href: "/jobs?q=cruise" },
          { icon: "UtensilsCrossed", title: { en: "Restaurants & catering", ur: "ریسٹورنٹ اور کیٹرنگ" }, href: "/jobs?q=chef" },
          { icon: "Plane", title: { en: "Airlines & airports", ur: "ایئرلائنز اور ایئرپورٹس" }, href: "/jobs?q=airline" },
        ],
      },
      // reviews come from placed candidates, not "customers"
      testimonials: { title: { en: "What our crews say", ur: "ہمارا عملہ کیا کہتا ہے" } },
      // hospitality-agency copy instead of the generic "Tell your story…" / "Friendly customer support" defaults
      about: {
        body: {
          en: "Crew Connect is a Lahore staffing agency for the hospitality trade. We place chefs, waiters, housekeeping staff, front-desk teams and cabin crew with hotels, restaurants, cruise lines and airlines in Pakistan and the Gulf, and we prepare every candidate for interview and travel.",
          ur: "کریو کنیکٹ لاہور کی ایک ہاسپیٹیلیٹی اسٹافنگ ایجنسی ہے۔ ہم شیف، ویٹرز، ہاؤس کیپنگ، فرنٹ ڈیسک اور کیبن کریو کو پاکستان اور خلیج کے ہوٹلوں، ریسٹورنٹس، کروز لائنز اور ایئرلائنز میں تعینات کرتے ہیں، اور ہر امیدوار کو انٹرویو اور سفر کے لیے تیار کرتے ہیں۔",
        },
        highlights: [
          { text: { en: "Licensed OEP agency", ur: "لائسنس یافتہ او ای پی ایجنسی" }, icon: "ShieldCheck" },
          { text: { en: "Hotel, cruise & airline employers", ur: "ہوٹل، کروز اور ایئرلائن آجر" }, icon: "Ship" },
          { text: { en: "Interview & grooming prep", ur: "انٹرویو اور گرومنگ کی تیاری" }, icon: "BadgeCheck" },
          { text: { en: "Visa, medical & ticketing", ur: "ویزا، میڈیکل اور ٹکٹنگ" }, icon: "Plane" },
        ],
        cta: { label: { en: "Browse jobs", ur: "نوکریاں دیکھیں" }, href: "/jobs" },
      },
      // the generic footer links pointed to "#about", which does nothing off the home page
      footer: {
        about: { en: "Hospitality and cruise-ship staffing for hotels, restaurants and airlines in Pakistan and the Gulf.", ur: "پاکستان اور خلیج کے ہوٹلوں، ریسٹورنٹس اور ایئرلائنز کے لیے ہاسپیٹیلیٹی اور کروز شپ اسٹافنگ۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Latest jobs", ur: "تازہ نوکریاں" }, href: "/jobs" },
              { label: { en: "Our services", ur: "ہماری خدمات" }, href: "/services" },
              { label: { en: "For employers", ur: "آجروں کے لیے" }, href: "/employers" },
              { label: { en: "Contact us", ur: "رابطہ کریں" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Crew Connect", city: "Lahore" },
  },
  {
    id: "recruiting-09",
    category: "recruiting",
    name: "TechTalent",
    tagline: "IT recruiting, monospace accents",
    description: "Dark-blue and electric green with monospace accents for IT and remote-job recruiting agencies.",
    style: ["tech", "dark-blue", "mono"],
    theme: theme({ primary: "#22c55e", primaryFg: "#052e16", secondary: "#e2e8f0", secondaryFg: "#0b1220", accent: "#38bdf8", accentFg: "#0b1220", bg: "#0b1220", fg: "#e2e8f0", muted: "#111a2e", mutedFg: "#94a3b8", card: "#0f172a", border: "#1e293b", heading: "Space Grotesk", body: "Inter", radius: "md", dark: "#060b16" }),
    brief: {
      header: "Dark header, green terminal-style logo '>_', nav.",
      hero: "Code-window styled card with typed headline effect (CSS), search bar.",
      signature: "Jobs as cards with tech-stack chips in monospace; process as pipeline.",
      layout: "Dark tech, green accents, mono labels.",
    },
    overrides: {
      // home meta description: the generic "Recruiting Agency in Islamabad… opening hours and more" said nothing about IT
      // (English only; Urdu pages keep the generated Urdu description)
      seo: { title: { en: "" }, description: { en: "TechTalent, Islamabad: IT and remote-job recruiting for developers, QA, DevOps and IT support staff. Technically screened candidates, free registration.", ur: "ٹیک ٹیلنٹ، اسلام آباد: ڈیولپرز، QA، DevOps اور آئی ٹی سپورٹ اسٹاف کے لیے آئی ٹی اور ریموٹ نوکریاں۔ تکنیکی طور پر جانچے گئے امیدوار، مفت رجسٹریشن۔" } },
      // reviews come from candidates and an employer, not "customers"
      testimonials: {
        eyebrow: { en: "Reviews", ur: "جائزے" },
        title: { en: "What candidates and employers say", ur: "امیدوار اور آجر کیا کہتے ہیں" },
      },
      // IT / remote recruiting copy instead of the generic overseas-placement hero
      hero: {
        eyebrow: { en: "IT & remote recruiting", ur: "آئی ٹی اور ریموٹ بھرتی" },
        title: { en: "Your next tech role starts here", ur: "آپ کی اگلی ٹیک نوکری یہیں سے شروع" },
        subtitle: {
          en: "Developer, QA, DevOps and IT support roles with software houses in Pakistan, remote teams abroad and Gulf employers. Free registration, transparent process.",
          ur: "پاکستان کے سافٹ ویئر ہاؤسز، بیرونِ ملک ریموٹ ٹیموں اور خلیجی آجروں کے ساتھ ڈویلپر، کیو اے، ڈیو اوپس اور آئی ٹی سپورٹ کی نوکریاں۔ مفت رجسٹریشن، شفاف طریقۂ کار۔",
        },
        // tech-agency badges instead of the overseas "Govt. licensed (OEP)" / "10,000+ placed"
        badges: [
          { text: { en: "Technically screened", ur: "تکنیکی جانچ شدہ" }, icon: "BadgeCheck" },
          { text: { en: "Free for candidates", ur: "امیدواروں کے لیے مفت" }, icon: "ShieldCheck" },
        ],
        // the pack's "Submit your CV" went to /jobs like "Browse jobs" beside it (two buttons, one destination);
        // a CV without a vacancy goes to WhatsApp, as the CTA band "WhatsApp us your CV" says
        secondaryCta: { label: { en: "WhatsApp your CV", ur: "سی وی واٹس ایپ کریں" }, href: "whatsapp" },
      },
      // IT specialisms instead of the generic construction / healthcare / security sectors;
      // each link searches the job board (slug match) for the matching roles
      industries: {
        eyebrow: { en: "Stacks", ur: "ٹیکنالوجیز" },
        title: { en: "Roles we recruit for", ur: "جن شعبوں کے لیے ہم بھرتی کرتے ہیں" },
        items: [
          { icon: "CodeXml", title: { en: "Web & backend developers", ur: "ویب اور بیک اینڈ ڈویلپرز" }, href: "/jobs?q=developer" },
          { icon: "Cloud", title: { en: "DevOps & cloud", ur: "ڈیو اوپس اور کلاؤڈ" }, href: "/jobs?q=devops" },
          { icon: "Bug", title: { en: "QA & test automation", ur: "کیو اے اور ٹیسٹ آٹومیشن" }, href: "/jobs?q=qa" },
          { icon: "Palette", title: { en: "UI/UX design", ur: "یو آئی / یو ایکس ڈیزائن" }, href: "/jobs?q=designer" },
          { icon: "Headset", title: { en: "IT support & networks", ur: "آئی ٹی سپورٹ اور نیٹ ورکس" }, href: "/jobs?q=support" },
          { icon: "Globe", title: { en: "Remote jobs", ur: "ریموٹ نوکریاں" }, href: "/jobs?q=remote" },
        ],
      },
      services: {
        title: { en: "Career support", ur: "کیریئر میں مدد" },
        subtitle: { en: "CV and LinkedIn reviews, technical interview prep, and placement with software houses and remote teams.", ur: "سی وی اور لنکڈ اِن کا جائزہ، تکنیکی انٹرویو کی تیاری، اور سافٹ ویئر ہاؤسز و ریموٹ ٹیموں میں تعیناتی۔" },
      },
      // niche IT-agency figures instead of the overseas pack's "10,000+ placed / 12 countries / 15+ years"
      // (the same four numbers as the healthcare recruiter recruiting-05); numeric values so Urdu pages stay Urdu
      stats: {
        items: [
          { value: "1,800+", label: { en: "Engineers placed", ur: "انجینئرز تعینات" } },
          { value: "150+", label: { en: "Hiring partners", ur: "ہائرنگ پارٹنرز" } },
          { value: "9", label: { en: "Client countries", ur: "کلائنٹ ممالک" } },
          { value: "8+", label: { en: "Years in tech recruiting", ur: "سال سے ٹیک بھرتی" } },
        ],
      },
      // a tech hiring pipeline instead of the overseas "Visa & medical" / "Fly" steps
      process: {
        eyebrow: { en: "Pipeline", ur: "طریقہ کار" },
        title: { en: "How hiring works", ur: "بھرتی کیسے ہوتی ہے" },
        steps: [
          { title: { en: "Apply", ur: "درخواست دیں" }, text: { en: "Send your CV with a GitHub or portfolio link.", ur: "اپنا سی وی گِٹ ہب یا پورٹ فولیو لنک کے ساتھ بھیجیں۔" }, icon: "FileUser" },
          { title: { en: "Tech screen", ur: "تکنیکی جانچ" }, text: { en: "A practical interview with one of our engineers.", ur: "ہمارے کسی انجینئر کے ساتھ عملی انٹرویو۔" }, icon: "CodeXml" },
          { title: { en: "Client interviews", ur: "کلائنٹ انٹرویو" }, text: { en: "We brief you and set up the employer rounds.", ur: "ہم آپ کو تیار کرتے ہیں اور آجر کے انٹرویو طے کرتے ہیں۔" }, icon: "Handshake" },
          { title: { en: "Offer & onboarding", ur: "آفر اور آغاز" }, text: { en: "Salary negotiation and support until day one.", ur: "تنخواہ پر بات چیت اور پہلے دن تک ساتھ۔" }, icon: "Rocket" },
        ],
      },
      employersCta: {
        title: { en: "Hiring engineers? Get a pre-screened shortlist.", ur: "انجینئرز درکار ہیں؟ جانچ شدہ امیدواروں کی فہرست لیں۔" },
        text: { en: "Developers, QA, DevOps and IT support engineers who have already passed a practical technical interview, for on-site or remote teams.", ur: "ڈویلپرز، کیو اے، ڈیو اوپس اور آئی ٹی سپورٹ انجینئرز جو پہلے ہی عملی تکنیکی انٹرویو پاس کر چکے ہیں، دفتر یا ریموٹ ٹیموں کے لیے۔" },
        cta: { label: { en: "Hire tech talent", ur: "ٹیک ٹیلنٹ حاصل کریں" }, href: "/employers" },
        steps: [
          { icon: "Code", title: { en: "Share the stack & role", ur: "اسٹیک اور عہدہ بتائیں" }, text: { en: "Languages, seniority, on-site or remote, and the budget.", ur: "زبانیں، سینیارٹی، دفتر یا ریموٹ، اور بجٹ۔" } },
          { icon: "TerminalSquare", title: { en: "Technical screening", ur: "تکنیکی جانچ" }, text: { en: "Every candidate passes a practical technical interview first.", ur: "ہر امیدوار پہلے عملی تکنیکی انٹرویو پاس کرتا ہے۔" } },
          { icon: "Users", title: { en: "Your interviews", ur: "آپ کے انٹرویو" }, text: { en: "You meet a shortlist of three to five engineers.", ur: "آپ تین سے پانچ انجینئرز کی مختصر فہرست سے ملتے ہیں۔" } },
          { icon: "Rocket", title: { en: "Offer & onboarding", ur: "آفر اور آغاز" }, text: { en: "Offer, notice period and a check-in after the first month.", ur: "آفر، نوٹس پیریڈ اور پہلے مہینے کے بعد رابطہ۔" } },
        ],
        positionsExample: { en: "e.g. React developers, DevOps engineers, QA", ur: "مثلاً ری ایکٹ ڈویلپر، ڈیو اوپس انجینئر، کیو اے" },
        locationExample: { en: "e.g. Lahore, Islamabad or remote", ur: "مثلاً لاہور، اسلام آباد یا ریموٹ" },
      },
      cta: {
        title: { en: "Ready for your next tech role?", ur: "اگلی ٹیک نوکری کے لیے تیار ہیں؟" },
        text: { en: "WhatsApp us your CV and GitHub or portfolio link. We reply the same day.", ur: "اپنا سی وی اور گِٹ ہب یا پورٹ فولیو لنک واٹس ایپ کریں۔ ہم اسی دن جواب دیتے ہیں۔" },
        cta: { label: { en: "WhatsApp us", ur: "واٹس ایپ کریں" }, href: "whatsapp" },
      },
      // real agency copy instead of the generic "Tell your story…" / "Friendly customer support" defaults
      about: {
        title: { en: "Recruiters who understand tech", ur: "ریکروٹرز جو ٹیکنالوجی سمجھتے ہیں" },
        body: {
          en: "TechTalent is an Islamabad recruiting agency for IT and remote work. We match developers, testers, DevOps engineers and IT support staff with software houses, startups and international remote teams, and we screen every candidate with a practical technical interview first.",
          ur: "ٹیک ٹیلنٹ اسلام آباد کی آئی ٹی اور ریموٹ کام کی بھرتی ایجنسی ہے۔ ہم ڈویلپرز، ٹیسٹرز، ڈیو اوپس انجینئرز اور آئی ٹی سپورٹ عملے کو سافٹ ویئر ہاؤسز، اسٹارٹ اپس اور بین الاقوامی ریموٹ ٹیموں سے ملاتے ہیں، اور ہر امیدوار کا پہلے عملی تکنیکی انٹرویو لیتے ہیں۔",
        },
        highlights: [
          { text: { en: "Technically screened candidates", ur: "تکنیکی جانچ شدہ امیدوار" }, icon: "BadgeCheck" },
          { text: { en: "Remote & on-site roles", ur: "ریموٹ اور دفتری نوکریاں" }, icon: "Globe" },
          { text: { en: "No fee for candidates", ur: "امیدواروں سے کوئی فیس نہیں" }, icon: "ShieldCheck" },
        ],
        cta: { label: { en: "Talk to a recruiter", ur: "ریکروٹر سے بات کریں" }, href: "/contact" },
      },
      // the generic footer links pointed to "#about", which does nothing off the home page
      footer: {
        about: { en: "IT and remote-job recruiting for developers, testers and IT support staff across Pakistan.", ur: "پاکستان بھر میں ڈویلپرز، ٹیسٹرز اور آئی ٹی سپورٹ عملے کے لیے آئی ٹی اور ریموٹ نوکریوں کی بھرتی۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Latest jobs", ur: "تازہ نوکریاں" }, href: "/jobs" },
              { label: { en: "Our services", ur: "ہماری خدمات" }, href: "/services" },
              { label: { en: "For employers", ur: "آجروں کے لیے" }, href: "/employers" },
              { label: { en: "Contact us", ur: "رابطہ کریں" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "TechTalent", city: "Islamabad" },
  },
  {
    id: "recruiting-10",
    category: "recruiting",
    name: "Bridgeway",
    tagline: "Warm, human, photo-led",
    description: "Warm beige and terracotta with big people photography and rounded cards, emphasising trust and family stories.",
    style: ["warm", "human", "photo"],
    // mutedFg: #78716c was 4.2:1 on the muted beige sections (job tags, section subtitles, About text, contact
    // labels, page-hero intros), under WCAG AA; #6f6762 is 4.8:1 there and 5.3:1 on the page background.
    theme: theme({ primary: "#c2410c", primaryFg: "#fff", secondary: "#292524", accent: "#fde68a", accentFg: "#292524", bg: "#fdfaf6", fg: "#292524", muted: "#f5efe6", mutedFg: "#6f6762", border: "#eadfd1", heading: "Lora", body: "Nunito Sans", radius: "xl", dark: "#292524" }),
    brief: {
      header: "Beige header, serif logo, nav, terracotta CTA.",
      hero: "Large portrait photo with quote overlay, headline, CTAs.",
      signature: "Testimonials as story cards with photos; team section warm.",
      layout: "Warm rounded, serif headings, human tone.",
    },
    overrides: {
      // home meta description: the category blurb ("Job boards, overseas employment, CV submission…") read like a feature list
      seo: { title: { en: "" }, description: { en: "Bridgeway Overseas, Faisalabad: licensed overseas employment promoter placing workers in Saudi Arabia, the UAE, Qatar and Pakistan. Free registration, fees in writing.", ur: "برج وے اوورسیز، فیصل آباد: لائسنس یافتہ اوورسیز ایمپلائمنٹ پروموٹر، سعودی عرب، یو اے ای، قطر اور پاکستان میں ملازمتیں۔ مفت رجسٹریشن، فیس تحریری طور پر۔" } },
      // Pinned photos (the seed fills empty image slots from a 5-photo office pool, so the home page repeated
      // itself: About showed the CV-writing service photo and the CTA band the Overseas-placement handshake).
      // hero: the brief's "large portrait photo" (a warm South Asian portrait, face-cropped to the 6:7 frame)
      // instead of a handshake over a desk. secondaryCta: the pack's "Submit your CV" went to /jobs like
      // "Browse jobs" beside it (two buttons, one destination); CVs go to WhatsApp, as the CTA band says.
      hero: {
        image: "https://images.unsplash.com/photo-1702346339546-b76ae98c0d83?w=1200&h=1400&fit=crop&crop=faces&q=80&auto=format",
        secondaryCta: { label: { en: "WhatsApp your CV", ur: "سی وی واٹس ایپ کریں" }, href: "whatsapp" },
      },
      // "Ready to work abroad?" band: a plane wing above the clouds
      cta: { image: "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=1600&q=80&auto=format&fit=crop" },
      // /employers request form: the neutral examples ("e.g. Drivers, Electricians, Accountants", "e.g. Lahore,
      // Dubai or remote") were cut off in the half-width inputs (165px at 1024, 232px at 1440); these fit (149/144px)
      employersCta: {
        positionsExample: { en: "e.g. Welders, Drivers", ur: "مثلاً ویلڈر، ڈرائیور" },
        locationExample: { en: "e.g. Riyadh or Dubai", ur: "مثلاً ریاض یا دبئی" },
      },
      // the generic "We'd love to hear from you." said nothing about the agency or the families it serves
      contact: {
        subtitle: { en: "Call, WhatsApp or visit our Faisalabad office. Workers and their families are always welcome.", ur: "کال یا واٹس ایپ کریں، یا ہمارے فیصل آباد دفتر تشریف لائیں۔ کارکن اور ان کے گھر والے ہمیشہ خوش آمدید ہیں۔" },
      },
      // the signature section is "family stories", not generic "What our customers say" reviews. The heading
      // covers workers and employers alike, because the demo stories include an employer ("We hire all our site staff…").
      testimonials: {
        eyebrow: { en: "In their words", ur: "ان کی زبانی" },
        title: { en: "Real stories from our workers and employers", ur: "ہمارے کارکنوں اور آجروں کی سچی کہانیاں" },
      },
      // real agency copy instead of the generic "Tell your story…" / "Friendly customer support" defaults.
      // image: pinned (the former hero: an agreement signed over a desk), so it no longer repeats a service photo
      about: {
        image: "https://images.unsplash.com/photo-1686771416282-3888ddaf249b?w=1200&q=80&auto=format&fit=crop",
        body: {
          en: "Bridgeway Overseas is a Bureau of Emigration licensed overseas employment promoter in Faisalabad. For fifteen years we have helped workers from Faisalabad and the surrounding districts find honest jobs in Saudi Arabia, the UAE, Qatar and at home, and we keep their families informed at every step, from the interview to the day they land.",
          ur: "برج وے اوورسیز فیصل آباد میں بیورو آف امیگریشن سے لائسنس یافتہ اوورسیز ایمپلائمنٹ پروموٹر ہے۔ پندرہ سال سے ہم فیصل آباد اور گرد و نواح کے کارکنوں کو سعودی عرب، یو اے ای، قطر اور پاکستان میں ایمان دارانہ روزگار دلانے میں مدد کر رہے ہیں، اور انٹرویو سے لے کر منزل پر پہنچنے تک ان کے گھر والوں کو ہر مرحلے سے باخبر رکھتے ہیں۔",
        },
        highlights: [
          { text: { en: "Govt. licensed OEP", ur: "حکومت سے لائسنس یافتہ او ای پی" }, icon: "BadgeCheck" },
          { text: { en: "Verified employers only", ur: "صرف تصدیق شدہ آجر" }, icon: "ShieldCheck" },
          { text: { en: "Fees explained in writing", ur: "فیس تحریری طور پر واضح" }, icon: "FileText" },
          { text: { en: "Families kept informed", ur: "گھر والوں کو مسلسل اطلاع" }, icon: "HeartHandshake" },
        ],
        cta: { label: { en: "Browse jobs", ur: "نوکریاں دیکھیں" }, href: "/jobs" },
      },
      // the generic footer links pointed to "#about", which does nothing off the home page
      footer: {
        about: { en: "Licensed overseas employment promoter in Faisalabad, placing Pakistani workers in the Gulf and at home.", ur: "فیصل آباد میں لائسنس یافتہ اوورسیز ایمپلائمنٹ پروموٹر، پاکستانی کارکنوں کو خلیج اور ملک میں روزگار دلاتے ہیں۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Latest jobs", ur: "تازہ نوکریاں" }, href: "/jobs" },
              { label: { en: "Our services", ur: "ہماری خدمات" }, href: "/services" },
              { label: { en: "For employers", ur: "آجروں کے لیے" }, href: "/employers" },
              { label: { en: "Contact us", ur: "رابطہ کریں" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Bridgeway Overseas", city: "Faisalabad" },
  },
];
