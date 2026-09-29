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
    theme: theme({ primary: "#1e40af", primaryFg: "#fff", secondary: "#0f172a", accent: "#f59e0b", accentFg: "#0f172a", bg: "#ffffff", fg: "#0f172a", muted: "#f1f5f9", mutedFg: "#64748b", heading: "Plus Jakarta Sans", body: "Inter", radius: "md", dark: "#0f172a" }),
    brief: {
      header: "White header with navy top strip (licence no., phone), logo, nav, 'Submit CV' button.",
      hero: "Navy gradient hero with JobSearchBar card (keyword + location), stats row beneath.",
      signature: "Industries grid with icon tiles; employers CTA as split banner.",
      layout: "Corporate grid, navy/amber, card-based.",
    },
    overrides: {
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
      hero: { eyebrow: { en: "Saudi · UAE · Qatar · Oman", ur: "سعودیہ · یو اے ای · قطر · عمان" }, title: { en: "Verified Gulf jobs for Pakistani workers", ur: "پاکستانی کارکنوں کے لیے تصدیق شدہ خلیجی نوکریاں" } },
      // real Gulf-agency copy instead of the generic "Tell your story…" / "Friendly customer support" defaults
      about: {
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
    theme: theme({ primary: "#ea580c", primaryFg: "#fff", secondary: "#1f2937", accent: "#facc15", accentFg: "#1f2937", bg: "#ffffff", fg: "#1f2937", muted: "#fff7ed", mutedFg: "#6b7280", heading: "Oswald", body: "Roboto", radius: "sm", dark: "#1f2937" }),
    brief: {
      header: "Charcoal header, condensed uppercase nav, orange 'Apply now'.",
      hero: "Worker photo, condensed headline, 3 big buttons (Drivers, Labour, Technicians) → /jobs?q=.",
      signature: "Industries as big icon buttons; process with large numbers; WhatsApp CTA huge.",
      layout: "Large touch targets, high contrast, minimal text.",
    },
    overrides: {
      // agency copy instead of the generic "Tell your story…" / "Friendly customer support" defaults
      about: {
        body: {
          en: "WorkForce PK is a licensed Gujrat agency for drivers, labour and skilled trades. We place heavy and light vehicle drivers, electricians, plumbers, welders, masons and security guards with trusted employers in Saudi Arabia, the UAE, Qatar and across Pakistan. We check every demand letter, guide you through medical, protector and visa, and stay in touch until you start work.",
          ur: "ورک فورس پی کے گجرات کی لائسنس یافتہ ایجنسی ہے جو ڈرائیوروں، مزدوروں اور ہنرمند کاریگروں کے لیے کام کرتی ہے۔ ہم ہیوی اور لائٹ گاڑیوں کے ڈرائیور، الیکٹریشن، پلمبر، ویلڈر، مستری اور سیکیورٹی گارڈز کو سعودی عرب، متحدہ عرب امارات، قطر اور پاکستان بھر کے قابلِ اعتماد آجروں کے پاس بھیجتے ہیں۔ ہم ہر ڈیمانڈ لیٹر کی تصدیق کرتے ہیں، میڈیکل، پروٹیکٹر اور ویزا میں رہنمائی کرتے ہیں اور کام شروع ہونے تک آپ سے رابطے میں رہتے ہیں۔",
        },
        highlights: [
          { text: { en: "Govt. licensed (OEP)", ur: "حکومت سے لائسنس یافتہ (OEP)" }, icon: "BadgeCheck" },
          { text: { en: "Verified demand letters", ur: "تصدیق شدہ ڈیمانڈ لیٹر" }, icon: "ShieldCheck" },
          { text: { en: "Medical, protector & visa help", ur: "میڈیکل، پروٹیکٹر اور ویزا میں مدد" }, icon: "FileCheck" },
          { text: { en: "Updates on WhatsApp", ur: "واٹس ایپ پر اپ ڈیٹس" }, icon: "MessageCircle" },
        ],
        cta: { label: { en: "Browse jobs", ur: "نوکریاں دیکھیں" }, href: "/jobs" },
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
    theme: theme({ primary: "#0f766e", primaryFg: "#fff", secondary: "#134e4a", accent: "#38bdf8", accentFg: "#0c4a6e", bg: "#ffffff", fg: "#0f172a", muted: "#f0fdfa", mutedFg: "#5f7a76", heading: "Inter", body: "Inter", radius: "lg", dark: "#134e4a" }),
    brief: {
      header: "White header, teal cross-style logo mark, nav, 'Register as nurse' CTA.",
      hero: "Split hero with medical staff photo, headline, licence badges (DataFlow, Prometric, NMC).",
      signature: "Process section covers licensing steps; industries replaced by specialities chips.",
      layout: "Clean clinical, teal CTAs, rounded-lg.",
    },
    overrides: { hero: { eyebrow: { en: "Nurses · Doctors · Technicians", ur: "نرسیں · ڈاکٹرز · ٹیکنیشنز" }, title: { en: "Healthcare careers abroad, handled end to end", ur: "بیرونِ ملک ہیلتھ کیئر کیریئر، شروع سے آخر تک ہماری ذمہ داری" }, subtitle: { en: "Verified hospital vacancies in Saudi Arabia, the UAE, Qatar and the UK. We guide you through DataFlow, Prometric and NMC licensing, free of charge.", ur: "سعودی عرب، یو اے ای، قطر اور برطانیہ کے اسپتالوں میں تصدیق شدہ آسامیاں۔ ڈیٹا فلو، پرومیٹرک اور NMC لائسنسنگ میں مفت رہنمائی۔" }, primaryCta: { label: { en: "Browse jobs", ur: "نوکریاں دیکھیں" }, href: "/jobs" }, secondaryCta: { label: { en: "Nursing jobs", ur: "نرسنگ کی نوکریاں" }, href: "/jobs?q=nurse" }, badges: [{ text: { en: "DataFlow verified", ur: "ڈیٹا فلو تصدیق" }, icon: "ShieldCheck" }, { text: { en: "Prometric prep", ur: "پرومیٹرک کی تیاری" }, icon: "ClipboardCheck" }, { text: { en: "NMC (UK) support", ur: "این ایم سی (یو کے) سپورٹ" }, icon: "BadgeCheck" }] }, industries: { eyebrow: { en: "Specialities", ur: "شعبے" }, title: { en: "Specialities we place", ur: "ہم جن شعبوں میں تعینات کرتے ہیں" }, items: [{ icon: "Stethoscope", title: { en: "Registered nurses", ur: "رجسٹرڈ نرسیں" }, href: "/jobs?q=nurse" }, { icon: "HeartPulse", title: { en: "Doctors & specialists", ur: "ڈاکٹرز اور اسپیشلسٹس" }, href: "/jobs?q=doctor" }, { icon: "Microscope", title: { en: "Lab technicians", ur: "لیب ٹیکنیشنز" }, href: "/jobs?q=lab" }, { icon: "Pill", title: { en: "Pharmacists", ur: "فارماسسٹس" }, href: "/jobs?q=pharmacist" }, { icon: "Activity", title: { en: "Physiotherapists", ur: "فزیوتھراپسٹس" }, href: "/jobs?q=physio" }, { icon: "Syringe", title: { en: "Paramedics", ur: "پیرامیڈیکس" }, href: "/jobs?q=paramedic" }] },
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
      },
      // real executive-search copy instead of the generic "Tell your story…" / "Friendly customer support" defaults
      about: {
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
    // #0270ad keeps the sea-blue feel at 5.3:1
    theme: theme({ primary: "#f43f5e", primaryFg: "#fff", secondary: "#0f172a", accent: "#0270ad", accentFg: "#fff", bg: "#ffffff", fg: "#0f172a", muted: "#fff1f2", mutedFg: "#64748b", heading: "Outfit", body: "Outfit", radius: "xl", dark: "#0f172a" }),
    brief: {
      header: "White header, coral logo, rounded nav, 'Apply' pill.",
      hero: "Collage of hospitality photos, headline, search bar.",
      signature: "Industries as photo tiles (Hotels, Cruise, Restaurants, Airlines); stats in coral.",
      layout: "Rounded, lively, photo-rich.",
    },
    overrides: {
      // hospitality & cruise staffing copy instead of the generic "Your next job starts here" hero
      hero: {
        eyebrow: { en: "Hotels · Cruise ships · Restaurants · Airlines", ur: "ہوٹل · کروز شپ · ریسٹورنٹ · ایئرلائنز" },
        title: { en: "Hospitality careers in Pakistan, the Gulf and at sea", ur: "پاکستان، خلیج اور سمندر پر ہاسپیٹیلیٹی کیریئر" },
        subtitle: {
          en: "Verified jobs for chefs, waiters, housekeeping, front-desk and cabin crew. Free registration and help with visa, medical and documents.",
          ur: "شیف، ویٹر، ہاؤس کیپنگ، فرنٹ ڈیسک اور کیبن کریو کے لیے تصدیق شدہ نوکریاں۔ مفت رجسٹریشن، اور ویزا، میڈیکل اور دستاویزات میں مدد۔",
        },
      },
      // the brief's four hospitality tiles (Hotels, Cruise, Restaurants, Airlines) instead of the 6 generic sectors
      industries: {
        eyebrow: { en: "Sectors", ur: "شعبے" },
        title: { en: "Where our crews work", ur: "ہمارا عملہ کہاں کام کرتا ہے" },
        items: [
          { icon: "Hotel", title: { en: "Hotels & resorts", ur: "ہوٹل اور ریزورٹس" }, href: "/jobs?q=hotel" },
          { icon: "Ship", title: { en: "Cruise ships", ur: "کروز شپ" }, href: "/jobs?q=cruise" },
          { icon: "UtensilsCrossed", title: { en: "Restaurants & catering", ur: "ریسٹورنٹ اور کیٹرنگ" }, href: "/jobs?q=chef" },
          { icon: "Plane", title: { en: "Airlines & airports", ur: "ایئرلائنز اور ایئرپورٹس" }, href: "/jobs?q=airline" },
        ],
      },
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
      // IT / remote recruiting copy instead of the generic overseas-placement hero
      hero: {
        eyebrow: { en: "IT & remote recruiting", ur: "آئی ٹی اور ریموٹ بھرتی" },
        title: { en: "Your next tech role starts here", ur: "آپ کی اگلی ٹیک نوکری یہیں سے شروع" },
        subtitle: {
          en: "Developer, QA, DevOps and IT support roles with software houses in Pakistan, remote teams abroad and Gulf employers. Free registration, transparent process.",
          ur: "پاکستان کے سافٹ ویئر ہاؤسز، بیرونِ ملک ریموٹ ٹیموں اور خلیجی آجروں کے ساتھ ڈویلپر، کیو اے، ڈیو اوپس اور آئی ٹی سپورٹ کی نوکریاں۔ مفت رجسٹریشن، شفاف طریقۂ کار۔",
        },
      },
      // real agency copy instead of the generic "Tell your story…" / "Friendly customer support" defaults
      about: {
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
    theme: theme({ primary: "#c2410c", primaryFg: "#fff", secondary: "#292524", accent: "#fde68a", accentFg: "#292524", bg: "#fdfaf6", fg: "#292524", muted: "#f5efe6", mutedFg: "#78716c", border: "#eadfd1", heading: "Lora", body: "Nunito Sans", radius: "xl", dark: "#292524" }),
    brief: {
      header: "Beige header, serif logo, nav, terracotta CTA.",
      hero: "Large portrait photo with quote overlay, headline, CTAs.",
      signature: "Testimonials as story cards with photos; team section warm.",
      layout: "Warm rounded, serif headings, human tone.",
    },
    overrides: {
      // the signature section is "family stories", not generic "What our customers say" reviews
      testimonials: {
        eyebrow: { en: "Stories", ur: "کہانیاں" },
        title: { en: "Stories from the families we placed", ur: "ان خاندانوں کی کہانیاں جن کے پیاروں کو ہم نے روزگار دلایا" },
      },
      // real agency copy instead of the generic "Tell your story…" / "Friendly customer support" defaults
      about: {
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
