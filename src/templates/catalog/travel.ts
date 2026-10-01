import { theme, type Blueprint } from "@/templates/catalog/index";
import { formatPKR } from "@/lib/utils";

/** destination note "5 days from Rs 45,000" / "5 دن، 45,000 روپے سے" — rupee amounts go through formatPKR */
const fromPrice = (en: string, ur: string, amount: number) => ({ en: `${en} from ${formatPKR(amount)}`, ur: `${ur}، ${formatPKR(amount, { lang: "ur" })} سے` });

/** 10 travel agency templates */
export const travelBlueprints: Blueprint[] = [
  {
    id: "travel-01",
    category: "travel",
    name: "Horizon Travels",
    tagline: "Classic sky-blue agency",
    description: "Trusted sky-blue and sunny orange layout with package search hero, destinations grid and Umrah highlight for full-service agencies.",
    style: ["classic", "trust", "blue"],
    theme: theme({ primary: "#0284c7", primaryFg: "#fff", secondary: "#0c4a6e", accent: "#f97316", accentFg: "#fff", bg: "#ffffff", fg: "#0f172a", muted: "#f0f9ff", mutedFg: "#64748b", heading: "Poppins", body: "Inter", radius: "lg", dark: "#0c4a6e" }),
    brief: {
      header: "White header with blue top bar (IATA, phone), logo, nav, WhatsApp button.",
      hero: "Beach/mountain photo with PackageSearch card (destination + kind), badges.",
      signature: "Destinations as image tiles with 'from Rs' notes; Umrah block with Kaaba image.",
      layout: "Friendly grid, blue/orange, rounded cards.",
    },
    overrides: {
      // contact-form subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects; the
      // same list in the template is only the fallback for a tenant who empties it)
      contact: { subjects: [{ en: "Umrah", ur: "عمرہ" }, { en: "Tour", ur: "ٹور" }, { en: "Visa", ur: "ویزا" }, { en: "Tickets", ur: "ٹکٹ" }, { en: "Other", ur: "دیگر" }] },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We arrange Umrah journeys, northern-areas tours, visas and air tickets for Pakistani families and groups, with honest prices, clear itineraries and a real person to call at every step of the trip.",
          ur: "ہم پاکستانی خاندانوں اور گروپس کے لیے عمرہ، شمالی علاقوں کے ٹور، ویزا اور ایئر ٹکٹ کا انتظام کرتے ہیں، مناسب قیمتوں، واضح سفری پروگرام اور سفر کے ہر مرحلے پر رابطے کے لیے ایک ذمہ دار نمائندے کے ساتھ۔",
        },
      },
      // the pack's Urdu title was a bare "عمرہ پیکجز" for the full English headline
      umrah: { title: { en: "Umrah packages with complete peace of mind", ur: "مکمل اطمینان کے ساتھ عمرہ پیکجز" } },
      // Every tile links to a filter that has packages (the pack's "Turkey" tile opened "No packages match your
      // search") and its "from" price matches the cheapest starter package it leads to.
      destinations: {
        items: [
          { name: { en: "Makkah & Madinah", ur: "مکہ اور مدینہ" }, image: "", href: "/packages?kind=UMRAH", note: fromPrice("Umrah", "عمرہ", 245_000) },
          { name: { en: "Hunza Valley", ur: "وادیٔ ہنزہ" }, image: "", href: "/packages?destination=Hunza", note: fromPrice("5 days", "5 دن", 38_000) },
          { name: { en: "Dubai", ur: "دبئی" }, image: "", href: "/packages?destination=Dubai", note: fromPrice("4 days", "4 دن", 145_000) },
          { name: { en: "Swat & Kalam", ur: "سوات اور کالام" }, image: "", href: "/packages?destination=Swat", note: fromPrice("3 days", "3 دن", 18_500) },
        ],
      },
    },
    demo: { name: "Horizon Travels", city: "Lahore" },
  },
  {
    id: "travel-02",
    category: "travel",
    name: "Noor Umrah",
    tagline: "Umrah & Hajj specialist, emerald & gold",
    description: "Emerald and gold with Islamic geometric accents for Umrah/Hajj-focused agencies; packages by tier and group departures.",
    style: ["umrah", "emerald", "gold"],
    theme: theme({ primary: "#047857", primaryFg: "#fff", secondary: "#064e3b", accent: "#d4af37", accentFg: "#064e3b", bg: "#fffdf8", fg: "#06281f", muted: "#ecfdf5", mutedFg: "#4b6b5c", border: "#d9e8e0", heading: "Amiri", body: "Lato", radius: "sm", dark: "#064e3b" }),
    brief: {
      header: "Emerald header, gold serif logo, nav, 'Umrah packages' CTA.",
      hero: "Haram photo with dark gradient, gold headline, package tier chips (Economy/Standard/Premium), group departure dates strip.",
      signature: "Geometric pattern dividers (CSS); Umrah highlights with icon list; testimonials from pilgrims.",
      layout: "Formal, ornamental, emerald/gold.",
    },
    // destinations / about / gallery were missing from the order, so they were appended after the contact form
    order: ["hero", "umrah", "featuredPackages", "destinations", "process", "features", "services", "stats", "about", "gallery", "testimonials", "faq", "cta", "contact", "footer", "seo"],
    overrides: {
      // contact-form subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects; the
      // same list in the template is only the fallback for a tenant who empties it)
      contact: { subjects: [{ en: "Umrah", ur: "عمرہ" }, { en: "Hajj", ur: "حج" }, { en: "Ziyarat", ur: "زیارات" }, { en: "Other", ur: "دیگر" }] },
      hero: { eyebrow: { en: "Ministry approved · Umrah · Hajj", ur: "وزارت سے منظور شدہ · عمرہ · حج" }, title: { en: "Umrah packages with comfort and care", ur: "آرام اور خیال کے ساتھ عمرہ پیکجز" }, primaryCta: { label: { en: "View Umrah packages", ur: "عمرہ پیکجز دیکھیں" }, href: "/packages?kind=UMRAH" } },
      // the featured grid mixes Umrah with tours (Hunza, Dubai, Skardu), so "Umrah & Hajj packages" was misleading
      featuredPackages: { title: { en: "Umrah packages & tours", ur: "عمرہ پیکجز اور ٹورز" } },
      // the pack's Urdu title was a bare "عمرہ پیکجز" for the full English headline
      umrah: { title: { en: "Umrah packages with complete peace of mind", ur: "مکمل اطمینان کے ساتھ عمرہ پیکجز" } },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We are an Umrah and Hajj specialist serving Pakistani families and groups: Nusuk visas, direct flights, hotels near the Haram, Makkah–Madinah transport and guided ziyarat, with a named contact before, during and after the journey.",
          ur: "ہم عمرہ اور حج کے ماہر ہیں اور پاکستانی خاندانوں اور گروپس کی خدمت کرتے ہیں: نسک ویزا، براہ راست پروازیں، حرم کے قریب ہوٹل، مکہ–مدینہ ٹرانسپورٹ اور رہنمائی کے ساتھ زیارات، سفر سے پہلے، دوران اور بعد میں ایک ذمہ دار نمائندے کے ساتھ۔",
        },
      },
      // Every tile links to a filter that has packages (the pack's "Turkey" tile opened "No packages match your
      // search") and its "from" price matches the cheapest starter package it leads to.
      destinations: {
        items: [
          { name: { en: "Makkah & Madinah", ur: "مکہ اور مدینہ" }, image: "", href: "/packages?kind=UMRAH", note: fromPrice("Umrah", "عمرہ", 245_000) },
          { name: { en: "Hunza Valley", ur: "وادیٔ ہنزہ" }, image: "", href: "/packages?destination=Hunza", note: fromPrice("5 days", "5 دن", 38_000) },
          { name: { en: "Dubai", ur: "دبئی" }, image: "", href: "/packages?destination=Dubai", note: fromPrice("4 days", "4 دن", 145_000) },
          { name: { en: "Swat & Kalam", ur: "سوات اور کالام" }, image: "", href: "/packages?destination=Swat", note: fromPrice("3 days", "3 دن", 18_500) },
        ],
      },
    },
    demo: { name: "Noor Umrah Services", city: "Karachi" },
  },
  {
    id: "travel-03",
    category: "travel",
    name: "North Trails",
    tagline: "Adventure tours, mountains, green",
    description: "Forest green and glacier white with big landscape imagery for Hunza, Skardu and northern-areas tour operators.",
    style: ["adventure", "mountain", "photo"],
    theme: theme({ primary: "#166534", primaryFg: "#fff", secondary: "#052e16", accent: "#f59e0b", accentFg: "#052e16", bg: "#fafaf7", fg: "#1c1917", muted: "#f0f4ee", mutedFg: "#5f6b5a", border: "#e2e6dc", heading: "Bricolage Grotesque", body: "Inter", radius: "md", dark: "#052e16" }),
    brief: {
      header: "Transparent header over hero, white nav, solid on scroll.",
      hero: "Full-screen mountain video-like image, huge headline, departure dates chip.",
      signature: "Packages as tall image cards with day count badge; destinations strip horizontal scroll.",
      layout: "Photo-led, green CTAs, wide sections.",
    },
    overrides: {
      // contact-form subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects; the
      // same list in the template is only the fallback for a tenant who empties it)
      contact: { subjects: [{ en: "Hunza", ur: "ہنزہ" }, { en: "Skardu", ur: "سکردو" }, { en: "Swat", ur: "سوات" }, { en: "Naran", ur: "ناران" }, { en: "Custom tour", ur: "اپنی مرضی کا ٹور" }, { en: "Other", ur: "دیگر" }] },
      hero: { eyebrow: { en: "Hunza · Skardu · Swat · Naran", ur: "ہنزہ · سکردو · سوات · ناران" }, title: { en: "Discover the north with expert guides", ur: "ماہر گائیڈز کے ساتھ شمالی علاقوں کی سیر کریں" } },
      // Every tile links to a filter that has packages (the "Naran & Kaghan" tile opened "No packages match your
      // search") and its "from" price matches the cheapest starter package it leads to (they said 45k/65k/22k
      // while the packages cost 38k/62k/18.5k).
      destinations: {
        items: [
          { name: { en: "Hunza Valley", ur: "وادیٔ ہنزہ" }, image: "", href: "/packages?destination=Hunza", note: fromPrice("5 days", "5 دن", 38_000) },
          { name: { en: "Skardu & Deosai", ur: "سکردو اور دیوسائی" }, image: "", href: "/packages?destination=Skardu", note: fromPrice("7 days", "7 دن", 62_000) },
          { name: { en: "Swat & Kalam", ur: "سوات اور کالام" }, image: "", href: "/packages?destination=Swat", note: fromPrice("3 days", "3 دن", 18_500) },
          { name: { en: "Gilgit-Baltistan", ur: "گلگت بلتستان" }, image: "", href: "/packages?destination=Gilgit", note: fromPrice("Hunza & Skardu", "ہنزہ اور سکردو", 38_000) },
        ],
      },
      // the pack's Urdu title was a bare "عمرہ پیکجز" for the full English headline
      umrah: { title: { en: "Umrah packages with complete peace of mind", ur: "مکمل اطمینان کے ساتھ عمرہ پیکجز" } },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We are a team of northern-areas guides and drivers from Islamabad. Since our first Hunza trip we have taken families, friends and corporate groups to Hunza, Skardu, Swat and Naran with safe coasters and jeeps, checked hotels and a guide who knows every road.",
          ur: "ہم اسلام آباد کے شمالی علاقوں کے گائیڈز اور ڈرائیورز کی ٹیم ہیں۔ اپنے پہلے ہنزہ ٹور سے اب تک ہم خاندانوں، دوستوں اور کارپوریٹ گروپس کو محفوظ کوسٹرز اور جیپوں، جانچے ہوئے ہوٹلوں اور ہر راستے سے واقف گائیڈ کے ساتھ ہنزہ، سکردو، سوات اور ناران لے جا چکے ہیں۔",
        },
      },
      // tour footer: a Tours column (the lone Quick links column left a wide gap) and "/#about" so the About
      // link also works from inner pages (it was "#about")
      footer: {
        columns: [
          {
            title: { en: "Tours", ur: "ٹورز" },
            links: [
              { label: { en: "All packages", ur: "تمام پیکجز" }, href: "/packages" },
              { label: { en: "Gilgit-Baltistan tours", ur: "گلگت بلتستان ٹورز" }, href: "/packages?destination=Gilgit" },
              { label: { en: "Umrah packages", ur: "عمرہ پیکجز" }, href: "/packages?kind=UMRAH" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Services", ur: "خدمات" }, href: "/services" },
              { label: { en: "Gallery", ur: "گیلری" }, href: "/gallery" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "North Trails", city: "Islamabad" },
  },
  {
    id: "travel-04",
    category: "travel",
    name: "JetSet",
    tagline: "Modern ticketing & visa, purple",
    description: "Sleek purple and white with ticket-style cards for air ticketing, visa consultancy and short international trips.",
    style: ["modern", "ticketing", "purple"],
    theme: theme({ primary: "#7c3aed", primaryFg: "#fff", secondary: "#2e1065", accent: "#f472b6", accentFg: "#2e1065", bg: "#ffffff", fg: "#1e1b4b", muted: "#f5f3ff", mutedFg: "#6b7280", heading: "Urbanist", body: "Inter", radius: "xl", dark: "#2e1065" }),
    brief: {
      header: "White header, purple logo, pill nav, 'Get a quote'.",
      hero: "Gradient hero with ticket-shaped search card (perforated edges via CSS), airline logos strip.",
      signature: "Services as ticket-stub cards; packages carousel.",
      layout: "Rounded-xl, gradients, ticket motifs.",
    },
    overrides: {
      // contact-form subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects; the
      // same list in the template is only the fallback for a tenant who empties it)
      contact: { subjects: [{ en: "Air ticket", ur: "ایئر ٹکٹ" }, { en: "Visa", ur: "ویزا" }, { en: "Umrah / Hajj package", ur: "عمرہ / حج پیکج" }, { en: "Tour booking", ur: "ٹور بکنگ" }, { en: "Hotel booking", ur: "ہوٹل بکنگ" }, { en: "Other", ur: "دیگر" }] },
      // the pack's Urdu title was a bare "عمرہ پیکجز" for the full English headline
      umrah: { title: { en: "Umrah packages with complete peace of mind", ur: "مکمل اطمینان کے ساتھ عمرہ پیکجز" } },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We are a Lahore ticketing and visa desk. We book domestic and international flights on every major airline, file visit visas with a clear document checklist, and put together Umrah and short holiday packages, with one person answering your calls and WhatsApp from booking to boarding.",
          ur: "ہم لاہور کا ٹکٹنگ اور ویزا ڈیسک ہیں۔ ہم ہر بڑی ایئر لائن پر اندرون و بیرونِ ملک پروازیں بک کرتے ہیں، واضح دستاویزی چیک لسٹ کے ساتھ وزٹ ویزا جمع کرواتے ہیں، اور عمرہ اور مختصر چھٹیوں کے پیکجز ترتیب دیتے ہیں، بکنگ سے بورڈنگ تک ایک ہی نمائندہ آپ کی کالز اور واٹس ایپ کا جواب دیتا ہے۔",
        },
      },
      // Every tile links to a filter that has packages (the pack's "Turkey" tile opened "No packages match your
      // search") and its "from" price matches the cheapest starter package it leads to (185k/45k/120k before).
      destinations: {
        items: [
          { name: { en: "Makkah & Madinah", ur: "مکہ اور مدینہ" }, image: "", href: "/packages?kind=UMRAH", note: fromPrice("Umrah", "عمرہ", 245_000) },
          { name: { en: "Dubai", ur: "دبئی" }, image: "", href: "/packages?destination=Dubai", note: fromPrice("4 days", "4 دن", 145_000) },
          { name: { en: "Hunza Valley", ur: "وادیٔ ہنزہ" }, image: "", href: "/packages?destination=Hunza", note: fromPrice("5 days", "5 دن", 38_000) },
          { name: { en: "Swat & Kalam", ur: "سوات اور کالام" }, image: "", href: "/packages?destination=Swat", note: fromPrice("3 days", "3 دن", 18_500) },
        ],
      },
      // a Travel column (the lone Quick links column left a wide gap next to it) and "/#about" so the About link
      // also works from inner pages (it was "#about")
      footer: {
        columns: [
          {
            title: { en: "Travel", ur: "سفر" },
            links: [
              { label: { en: "All packages", ur: "تمام پیکجز" }, href: "/packages" },
              { label: { en: "Umrah packages", ur: "عمرہ پیکجز" }, href: "/packages?kind=UMRAH" },
              { label: { en: "Visa & tickets", ur: "ویزا اور ٹکٹ" }, href: "/services" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Gallery", ur: "گیلری" }, href: "/gallery" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "JetSet Travel & Tours", city: "Lahore" },
  },
  {
    id: "travel-05",
    category: "travel",
    name: "Safar Luxury",
    tagline: "Luxury honeymoon & Europe, black & gold",
    description: "Black and gold luxury look with serif type for honeymoon, Maldives/Turkey/Europe and premium tailor-made tours.",
    style: ["luxury", "dark", "serif"],
    theme: theme({ primary: "#c9a227", primaryFg: "#111111", secondary: "#f5f5f4", secondaryFg: "#111111", accent: "#ffffff", accentFg: "#111111", bg: "#111111", fg: "#f5f5f4", muted: "#1a1a1a", mutedFg: "#a8a29e", card: "#171717", border: "#2a2a2a", heading: "Cormorant Garamond", body: "Jost", radius: "none", dark: "#000000" }),
    brief: {
      header: "Black header, gold serif logo, spaced uppercase nav.",
      hero: "Full-bleed luxury resort photo, serif headline, 'Plan my trip' CTA.",
      signature: "Packages as large editorial cards; destinations as gold-framed images.",
      layout: "Dark luxury, square corners, gold rules.",
    },
    overrides: {
      // contact-form subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects; the
      // same list in the template is only the fallback for a tenant who empties it)
      contact: { subjects: [{ en: "Honeymoon", ur: "ہنی مون" }, { en: "Maldives", ur: "مالدیپ" }, { en: "Turkey", ur: "ترکی" }, { en: "Europe", ur: "یورپ" }, { en: "Tailor-made", ur: "حسبِ خواہش ٹور" }, { en: "Other", ur: "دیگر" }] },
      // the pack's Urdu title was a bare "عمرہ پیکجز" for the full English headline
      umrah: { title: { en: "Umrah packages with complete peace of mind", ur: "مکمل اطمینان کے ساتھ عمرہ پیکجز" } },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We are a Karachi travel house for couples and families who want a trip done properly. From five-star Umrah and Dubai city breaks to honeymoons in the north, we hand-pick hotels, arrange private transfers and plan every day of the itinerary, with one travel consultant looking after you from the first call to your return flight.",
          ur: "ہم کراچی کا ایک ٹریول ہاؤس ہیں، اُن جوڑوں اور خاندانوں کے لیے جو اپنا سفر عمدہ انداز میں چاہتے ہیں۔ فائیو اسٹار عمرہ اور دبئی سٹی بریک سے لے کر شمالی علاقوں میں ہنی مون تک، ہم ہوٹل خود منتخب کرتے ہیں، پرائیویٹ ٹرانسفر کا انتظام کرتے ہیں اور سفر کے ہر دن کی منصوبہ بندی کرتے ہیں، اور پہلی کال سے واپسی کی پرواز تک ایک ہی ٹریول کنسلٹنٹ آپ کا خیال رکھتا ہے۔",
        },
      },
      // Every tile links to a filter that has packages (the pack's "Turkey" tile opened "No packages match your
      // search") and its "from" price matches the cheapest starter package it leads to (185k/45k/120k/250k before).
      destinations: {
        items: [
          { name: { en: "Makkah & Madinah", ur: "مکہ اور مدینہ" }, image: "", href: "/packages?kind=UMRAH", note: fromPrice("Umrah", "عمرہ", 245_000) },
          { name: { en: "Dubai", ur: "دبئی" }, image: "", href: "/packages?destination=Dubai", note: fromPrice("4 days", "4 دن", 145_000) },
          { name: { en: "Skardu & Deosai", ur: "سکردو اور دیوسائی" }, image: "", href: "/packages?destination=Skardu", note: fromPrice("7 days", "7 دن", 62_000) },
          { name: { en: "Hunza Valley", ur: "وادیٔ ہنزہ" }, image: "", href: "/packages?destination=Hunza", note: fromPrice("5 days", "5 دن", 38_000) },
        ],
      },
      // luxury-travel footer: a Journeys column (the lone Quick links column left a wide gap) and "/#about"
      // so the About link also works from inner pages (it was "#about")
      footer: {
        about: { en: "Premium Umrah, honeymoon and tailor-made holidays, planned end to end from Karachi.", ur: "پریمیم عمرہ، ہنی مون اور حسبِ خواہش چھٹیاں، کراچی سے مکمل منصوبہ بندی کے ساتھ۔" },
        columns: [
          {
            title: { en: "Journeys", ur: "سفر" },
            links: [
              { label: { en: "All packages", ur: "تمام پیکجز" }, href: "/packages" },
              { label: { en: "Umrah packages", ur: "عمرہ پیکجز" }, href: "/packages?kind=UMRAH" },
              { label: { en: "Dubai getaways", ur: "دبئی کے سفر" }, href: "/packages?destination=Dubai" },
              { label: { en: "Northern tours", ur: "شمالی علاقوں کے ٹور" }, href: "/packages?destination=Gilgit" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Services", ur: "خدمات" }, href: "/services" },
              { label: { en: "Gallery", ur: "گیلری" }, href: "/gallery" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Safar Luxury Travel", city: "Karachi" },
  },
  {
    id: "travel-06",
    category: "travel",
    name: "Family Trips",
    tagline: "Friendly family holidays, teal & coral",
    description: "Teal and coral, rounded and cheerful for family vacations, school trips and group tours.",
    style: ["friendly", "family", "colourful"],
    // white on teal #0d9488 was 3.7:1 and white on coral #fb7185 2.7:1 (nav, buttons, Umrah band): a slightly deeper
    // teal (4.6:1) and dark ink on the coral (5.5:1) keep the palette readable
    theme: theme({ primary: "#0e8378", primaryFg: "#fff", secondary: "#134e4a", accent: "#fb7185", accentFg: "#1f2937", bg: "#fffdf9", fg: "#1f2937", muted: "#e6f7f5", mutedFg: "#5b6b6a", heading: "Baloo 2", body: "Nunito", radius: "xl", dark: "#134e4a" }),
    brief: {
      header: "Teal rounded header, playful logo, coral CTA.",
      hero: "Illustrated-feel hero with rounded photo blobs, headline, badges 'Kids travel free under 5'.",
      signature: "Destinations as circular tiles; process as bubbles; testimonials with family photos.",
      layout: "Rounded, pastel bands, friendly.",
    },
    overrides: {
      // contact-form subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects; the
      // same list in the template is only the fallback for a tenant who empties it)
      contact: { subjects: [{ en: "Family holiday", ur: "فیملی چھٹیاں" }, { en: "School trip", ur: "اسکول ٹرپ" }, { en: "Group tour", ur: "گروپ ٹور" }, { en: "Umrah", ur: "عمرہ" }, { en: "Other", ur: "دیگر" }] },
      // family-holiday hero (the pack hero was the generic "Umrah, tours and tickets"); the brief's kids badge
      hero: {
        eyebrow: { en: "Holidays for the whole family", ur: "پوری فیملی کے لیے چھٹیاں" },
        title: { en: "Happy family trips, planned end to end", ur: "خوشگوار فیملی ٹرپس، شروع سے آخر تک پلان شدہ" },
        subtitle: {
          en: "Northern-areas tours, Umrah with elders and kids, school trips and group holidays, with family rooms, safe transport and one person on WhatsApp for the whole trip.",
          ur: "شمالی علاقوں کے ٹور، بزرگوں اور بچوں کے ساتھ عمرہ، اسکول ٹرپس اور گروپ چھٹیاں، فیملی رومز، محفوظ ٹرانسپورٹ اور پورے سفر میں واٹس ایپ پر ایک ہی نمائندہ۔",
        },
        badges: [
          { text: { en: "Kids under 5 travel free", ur: "5 سال سے کم عمر بچوں کا سفر مفت" }, icon: "Baby" },
          { text: { en: "Family rooms & safe transport", ur: "فیملی کمرے اور محفوظ ٹرانسپورٹ" }, icon: "ShieldCheck" },
        ],
      },
      // the pack's Urdu title was a bare "عمرہ پیکجز" for the full English headline
      umrah: { title: { en: "Umrah packages with complete peace of mind", ur: "مکمل اطمینان کے ساتھ عمرہ پیکجز" } },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We are a Rawalpindi travel agency for families. We plan northern-areas tours, Umrah with elders and children, school trips and group holidays, with family rooms, private transport and a planner who stays on WhatsApp from the first call until you are back home.",
          ur: "ہم راولپنڈی کی فیملی ٹریول ایجنسی ہیں۔ ہم شمالی علاقوں کے ٹور، بزرگوں اور بچوں کے ساتھ عمرہ، اسکول ٹرپس اور گروپ چھٹیاں ترتیب دیتے ہیں، فیملی رومز اور پرائیویٹ ٹرانسپورٹ کے ساتھ، اور ہمارا نمائندہ پہلی کال سے آپ کی گھر واپسی تک واٹس ایپ پر رابطے میں رہتا ہے۔",
        },
      },
      // Every tile links to a filter that has packages (the pack's "Turkey" tile opened "No packages match your
      // search") and its "from" price matches the cheapest starter package it leads to (185k/45k/120k before).
      destinations: {
        items: [
          { name: { en: "Makkah & Madinah", ur: "مکہ اور مدینہ" }, image: "", href: "/packages?kind=UMRAH", note: fromPrice("Umrah", "عمرہ", 245_000) },
          { name: { en: "Hunza Valley", ur: "وادیٔ ہنزہ" }, image: "", href: "/packages?destination=Hunza", note: fromPrice("5 days", "5 دن", 38_000) },
          { name: { en: "Dubai", ur: "دبئی" }, image: "", href: "/packages?destination=Dubai", note: fromPrice("4 days", "4 دن", 145_000) },
          { name: { en: "Swat & Kalam", ur: "سوات اور کالام" }, image: "", href: "/packages?destination=Swat", note: fromPrice("3 days", "3 دن", 18_500) },
        ],
      },
      // a Trips column (the lone Quick links column left a wide gap next to it) and "/#about" so the About link
      // also works from inner pages (it was "#about")
      footer: {
        columns: [
          {
            title: { en: "Trips", ur: "ٹرپس" },
            links: [
              { label: { en: "All packages", ur: "تمام پیکجز" }, href: "/packages" },
              { label: { en: "Northern tours", ur: "شمالی علاقوں کے ٹور" }, href: "/packages?kind=TOUR" },
              { label: { en: "Umrah packages", ur: "عمرہ پیکجز" }, href: "/packages?kind=UMRAH" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Gallery", ur: "گیلری" }, href: "/gallery" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Family Trips Pakistan", city: "Rawalpindi" },
  },
  {
    id: "travel-07",
    category: "travel",
    name: "Desert Rose",
    tagline: "Dubai & Gulf getaways, sand & sunset",
    description: "Sand, terracotta and sunset gradients for Dubai/Baku/Gulf packages and desert-safari style trips.",
    style: ["warm", "gulf", "gradient"],
    theme: theme({ primary: "#c2410c", primaryFg: "#fff", secondary: "#431407", accent: "#fbbf24", accentFg: "#431407", bg: "#fffaf3", fg: "#2a1a10", muted: "#fdf1e3", mutedFg: "#7c6248", border: "#f3e2cf", heading: "Marcellus", body: "Lato", radius: "lg", dark: "#431407" }),
    brief: {
      header: "Sand header, terracotta logo, nav.",
      hero: "Sunset gradient hero with skyline silhouette, headline, package tabs.",
      signature: "Packages as postcard cards; destinations strip with sunset overlays.",
      layout: "Warm gradients, rounded-lg, postcard motifs.",
    },
    overrides: {
      // contact-form subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects; the
      // same list in the template is only the fallback for a tenant who empties it)
      contact: { subjects: [{ en: "Dubai", ur: "دبئی" }, { en: "Baku", ur: "باکو" }, { en: "Istanbul", ur: "استنبول" }, { en: "Desert safari", ur: "ڈیزرٹ سفاری" }, { en: "Umrah", ur: "عمرہ" }, { en: "Other", ur: "دیگر" }] },
      // the pack subtitle ("Umrah packages, northern-areas tours…") did not name the Gulf getaways this brand sells
      hero: {
        eyebrow: { en: "Dubai · Baku · Istanbul", ur: "دبئی · باکو · استنبول" },
        title: { en: "Sunsets, skylines and unforgettable getaways", ur: "غروبِ آفتاب، بلند و بالا عمارتیں اور ناقابلِ فراموش سفر" },
        subtitle: {
          en: "Dubai, Baku and Istanbul breaks, Umrah journeys and northern tours, with visas, flights and hotels arranged by one Lahore team at honest prices.",
          ur: "دبئی، باکو اور استنبول کے سفر، عمرہ اور شمالی علاقوں کے ٹور، ویزا، پروازوں اور ہوٹلوں سمیت، لاہور کی ایک ہی ٹیم کی جانب سے مناسب قیمتوں پر۔",
        },
      },
      // the pack's Urdu title was a bare "عمرہ پیکجز" for the full English headline
      umrah: { title: { en: "Umrah packages with complete peace of mind", ur: "مکمل اطمینان کے ساتھ عمرہ پیکجز" } },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We are a Lahore travel agency for Gulf and nearby getaways. We plan Dubai city breaks and desert safaris, Baku and Istanbul holidays, Umrah journeys and short northern tours, with visas, flights and hotels handled in one place and one person answering your calls and WhatsApp from booking to your return.",
          ur: "ہم لاہور کی ٹریول ایجنسی ہیں جو خلیجی اور قریبی سیاحتی سفر ترتیب دیتی ہے۔ ہم دبئی سٹی بریک اور ڈیزرٹ سفاری، باکو اور استنبول کی چھٹیاں، عمرہ کے سفر اور شمالی علاقوں کے مختصر ٹور پلان کرتے ہیں، ویزا، پروازیں اور ہوٹل ایک ہی جگہ سے، اور بکنگ سے واپسی تک ایک ہی نمائندہ آپ کی کالز اور واٹس ایپ کا جواب دیتا ہے۔",
        },
      },
      // The brand's own destinations (hero eyebrow "Dubai · Baku · Istanbul") plus Umrah. Every tile links to a filter
      // that returns packages and its "from" price is the cheapest starter package it leads to (checked on the demo:
      // Dubai 145k/4 days, Baku 172k/5 days, Istanbul 265k/7 days, Umrah 245k).
      destinations: {
        items: [
          { name: { en: "Dubai", ur: "دبئی" }, image: "", href: "/packages?destination=Dubai", note: fromPrice("4 days", "4 دن", 145_000) },
          { name: { en: "Baku", ur: "باکو" }, image: "", href: "/packages?destination=Baku", note: fromPrice("5 days", "5 دن", 172_000) },
          { name: { en: "Istanbul", ur: "استنبول" }, image: "", href: "/packages?destination=Istanbul", note: fromPrice("7 days", "7 دن", 265_000) },
          { name: { en: "Makkah & Madinah", ur: "مکہ اور مدینہ" }, image: "", href: "/packages?kind=UMRAH", note: fromPrice("Umrah", "عمرہ", 245_000) },
        ],
      },
      // a Getaways column (the lone Quick links column left a wide gap next to it) and "/#about" so the About link
      // also works from inner pages (it was "#about")
      footer: {
        columns: [
          {
            title: { en: "Getaways", ur: "سیر و سیاحت" },
            links: [
              { label: { en: "All packages", ur: "تمام پیکجز" }, href: "/packages" },
              { label: { en: "Dubai packages", ur: "دبئی پیکجز" }, href: "/packages?destination=Dubai" },
              { label: { en: "Umrah packages", ur: "عمرہ پیکجز" }, href: "/packages?kind=UMRAH" },
              { label: { en: "Visa & tickets", ur: "ویزا اور ٹکٹ" }, href: "/services" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Gallery", ur: "گیلری" }, href: "/gallery" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Desert Rose Tours", city: "Lahore" },
  },
  {
    id: "travel-08",
    category: "travel",
    name: "Visa Desk",
    tagline: "Visa consultancy first, navy & mint",
    description: "Navy and mint with a document-checklist feel for visa consultants who also sell tickets and packages.",
    style: ["visa", "clean", "navy"],
    theme: theme({ primary: "#1e3a8a", primaryFg: "#fff", secondary: "#0f172a", accent: "#34d399", accentFg: "#052e16", bg: "#ffffff", fg: "#0f172a", muted: "#f1f5f9", mutedFg: "#64748b", heading: "DM Sans", body: "DM Sans", radius: "md", dark: "#0f172a" }),
    brief: {
      header: "White header, navy logo with stamp icon, nav, 'Check visa requirements'.",
      hero: "Two-column: headline + country select CTA card (links to /services), passport photo.",
      signature: "Services block prominent (visa types as checklist cards with 'Documents required'); process with stamps.",
      layout: "Clean, navy/mint, document motifs.",
    },
    // destinations, umrah and gallery were missing from the order, so they rendered after the contact form
    // (applies on next seed / new tenant: sortOrder is stored per tenant)
    order: ["hero", "services", "process", "featuredPackages", "destinations", "umrah", "features", "stats", "about", "gallery", "testimonials", "faq", "cta", "contact", "footer", "seo"],
    overrides: {
      // contact-form subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects; the
      // same list in the template is only the fallback for a tenant who empties it)
      contact: { subjects: [{ en: "Visit visa", ur: "وزٹ ویزا" }, { en: "Study visa", ur: "اسٹڈی ویزا" }, { en: "Work visa", ur: "ورک ویزا" }, { en: "Tickets", ur: "ٹکٹ" }, { en: "Package", ur: "پیکج" }, { en: "Other", ur: "دیگر" }] },
      hero: { eyebrow: { en: "Visit · Study · Work visas", ur: "وزٹ · اسٹڈی · ورک ویزا" }, title: { en: "Visa guidance you can trust", ur: "ویزا رہنمائی جس پر آپ بھروسہ کر سکیں" }, primaryCta: { label: { en: "Explore visa services", ur: "ویزا سروسز دیکھیں" }, href: "/services" } },
      // the pack's Urdu title was a bare "عمرہ پیکجز" for the full English headline
      umrah: { title: { en: "Umrah packages with complete peace of mind", ur: "مکمل اطمینان کے ساتھ عمرہ پیکجز" } },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We are an Islamabad visa consultancy. We check your documents against each embassy's checklist before anything is filed, book the matching air tickets and hotels, and put together Umrah and holiday packages, with one consultant answering your calls and WhatsApp from the first question to the visa stamp.",
          ur: "ہم اسلام آباد کی ویزا کنسلٹنسی ہیں۔ درخواست جمع کرانے سے پہلے ہم آپ کی دستاویزات ہر سفارت خانے کی چیک لسٹ سے ملاتے ہیں، ساتھ ہی ایئر ٹکٹ اور ہوٹل بک کرتے ہیں اور عمرہ اور چھٹیوں کے پیکجز ترتیب دیتے ہیں، پہلے سوال سے ویزا اسٹیمپ تک ایک ہی کنسلٹنٹ آپ کی کالز اور واٹس ایپ کا جواب دیتا ہے۔",
        },
      },
      // Every tile links to a filter that has packages (the pack's "Turkey" tile opened "No packages match your
      // search") and its "from" price matches the cheapest starter package it leads to (185k/45k/120k before).
      destinations: {
        items: [
          { name: { en: "Makkah & Madinah", ur: "مکہ اور مدینہ" }, image: "", href: "/packages?kind=UMRAH", note: fromPrice("Umrah", "عمرہ", 245_000) },
          { name: { en: "Dubai", ur: "دبئی" }, image: "", href: "/packages?destination=Dubai", note: fromPrice("4 days", "4 دن", 145_000) },
          { name: { en: "Hunza Valley", ur: "وادیٔ ہنزہ" }, image: "", href: "/packages?destination=Hunza", note: fromPrice("5 days", "5 دن", 38_000) },
          { name: { en: "Swat & Kalam", ur: "سوات اور کالام" }, image: "", href: "/packages?destination=Swat", note: fromPrice("3 days", "3 دن", 18_500) },
        ],
      },
      // a Visa & travel column (the lone Quick links column left a wide gap next to it) and "/#about" so the About
      // link also works from inner pages (it was "#about")
      footer: {
        columns: [
          {
            title: { en: "Visa & travel", ur: "ویزا اور سفر" },
            links: [
              { label: { en: "Visa services", ur: "ویزا سروسز" }, href: "/services" },
              { label: { en: "All packages", ur: "تمام پیکجز" }, href: "/packages" },
              { label: { en: "Umrah packages", ur: "عمرہ پیکجز" }, href: "/packages?kind=UMRAH" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Gallery", ur: "گیلری" }, href: "/gallery" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Visa Desk Consultants", city: "Islamabad" },
  },
  {
    id: "travel-09",
    category: "travel",
    name: "Wanderly",
    tagline: "Instagram-style travel, magazine grid",
    description: "Magazine-style masonry with big photos and minimal type for young travellers, group trips and content-driven agencies.",
    style: ["magazine", "minimal", "photo"],
    theme: theme({ primary: "#111827", primaryFg: "#fff", secondary: "#111827", accent: "#f43f5e", accentFg: "#fff", bg: "#ffffff", fg: "#111827", muted: "#f9fafb", mutedFg: "#6b7280", heading: "Syne", body: "Inter", radius: "sm", dark: "#111827" }),
    brief: {
      header: "Minimal header, wordmark, tiny nav, Instagram icon.",
      hero: "Masonry hero of 5 photos with headline overlay card.",
      signature: "Gallery block is central; packages as photo cards with minimal captions.",
      layout: "Magazine grid, black/white with rose accent.",
    },
    overrides: {
      // contact-form subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects; the
      // same list in the template is only the fallback for a tenant who empties it)
      contact: { subjects: [{ en: "Group trip", ur: "گروپ ٹرپ" }, { en: "Custom trip", ur: "کسٹم ٹرپ" }, { en: "Collab", ur: "کولیب / اشتراک" }, { en: "Other", ur: "دیگر" }] },
      // the pack's Urdu title was a bare "عمرہ پیکجز" for the full English headline
      umrah: { title: { en: "Umrah packages with complete peace of mind", ur: "مکمل اطمینان کے ساتھ عمرہ پیکجز" } },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We are a Lahore travel crew for young travellers and friends' groups. We run northern road trips to Hunza, Skardu and Swat, short Dubai breaks and group Umrah, with small groups, honest prices and a trip lead who shares every day on WhatsApp and Instagram.",
          ur: "ہم لاہور کی ٹریول ٹیم ہیں جو نوجوان مسافروں اور دوستوں کے گروپس کے لیے سفر ترتیب دیتی ہے۔ ہم ہنزہ، اسکردو اور سوات کے روڈ ٹرپس، دبئی کے مختصر سفر اور گروپ عمرہ کرواتے ہیں، چھوٹے گروپس اور مناسب قیمتوں کے ساتھ، اور ہمارا ٹرپ لیڈر ہر دن کی اپڈیٹ واٹس ایپ اور انسٹاگرام پر شیئر کرتا ہے۔",
        },
      },
      // Every tile links to a filter that has packages (the pack's "Turkey" tile opened "No packages match your
      // search") and its "from" price matches the cheapest starter package it leads to (45k/120k/250k before).
      destinations: {
        items: [
          { name: { en: "Hunza Valley", ur: "وادیٔ ہنزہ" }, image: "", href: "/packages?destination=Hunza", note: fromPrice("5 days", "5 دن", 38_000) },
          { name: { en: "Skardu & Deosai", ur: "اسکردو اور دیوسائی" }, image: "", href: "/packages?destination=Skardu", note: fromPrice("7 days", "7 دن", 62_000) },
          { name: { en: "Swat & Kalam", ur: "سوات اور کالام" }, image: "", href: "/packages?destination=Swat", note: fromPrice("3 days", "3 دن", 18_500) },
          { name: { en: "Dubai", ur: "دبئی" }, image: "", href: "/packages?destination=Dubai", note: fromPrice("4 days", "4 دن", 145_000) },
        ],
      },
      // a Trips column (the lone Quick links column left a wide gap next to it) and "/#about" so the About link
      // also works from inner pages (it was "#about")
      footer: {
        columns: [
          {
            title: { en: "Trips", ur: "ٹرپس" },
            links: [
              { label: { en: "All packages", ur: "تمام پیکجز" }, href: "/packages" },
              { label: { en: "Northern tours", ur: "شمالی علاقوں کے ٹور" }, href: "/packages?kind=TOUR" },
              { label: { en: "Umrah packages", ur: "عمرہ پیکجز" }, href: "/packages?kind=UMRAH" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Gallery", ur: "گیلری" }, href: "/gallery" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Wanderly", city: "Lahore" },
  },
  {
    id: "travel-10",
    category: "travel",
    name: "Corporate Travel Co.",
    tagline: "Business travel, grey & blue, formal",
    description: "Formal grey and blue for corporate travel management: ticketing, hotels, group bookings and MICE.",
    style: ["corporate", "formal", "grey"],
    // radius "none": the brief asks for sharp corners (cards, photos and buttons were 4px next to square hero/Umrah panels).
    // WCAG AA: accent #0ea5e9 carried white text at 2.77:1 ("Featured" badges, CTA button) -> #0369a1 (5.93:1); mutedFg
    // #6b7280 was 4.39:1 on the grey bands (#f3f4f6) -> #5b6472 (5.44:1, 5.98:1 on white).
    theme: theme({ primary: "#2563eb", primaryFg: "#fff", secondary: "#1f2937", accent: "#0369a1", accentFg: "#fff", bg: "#ffffff", fg: "#1f2937", muted: "#f3f4f6", mutedFg: "#5b6472", heading: "IBM Plex Sans", body: "IBM Plex Sans", radius: "none", dark: "#1f2937" }),
    brief: {
      header: "Grey header, blue logo, nav, 'Request corporate account'.",
      hero: "Split hero, headline, stats row, client logos (brands section).",
      signature: "Services as formal table-like cards; brands strip; contact CTA for corporate accounts.",
      layout: "Formal grid, restrained colour, sharp corners.",
    },
    overrides: {
      // contact-form subjects for the home block and /contact alike (ContactBlock reads contact.data.subjects; the
      // same list in the template is only the fallback for a tenant who empties it)
      contact: { subjects: [{ en: "Corporate account", ur: "کارپوریٹ اکاؤنٹ" }, { en: "Group booking", ur: "گروپ بکنگ" }, { en: "MICE / events", ur: "کانفرنس / ایونٹس" }, { en: "Ticketing", ur: "ٹکٹنگ" }, { en: "Hotels", ur: "ہوٹل" }, { en: "Other", ur: "دیگر" }] },
      hero: {
        eyebrow: { en: "Corporate travel management", ur: "کارپوریٹ ٹریول مینجمنٹ" },
        title: { en: "Travel logistics for growing companies", ur: "بڑھتی ہوئی کمپنیوں کے لیے سفری انتظامات" },
        // the pack subtitle ("Trusted by thousands of Pakistani families…") spoke to families, not companies
        subtitle: {
          en: "Flights, hotels, visas and group travel for your team, handled by one account manager and billed on a single monthly invoice.",
          ur: "آپ کی ٹیم کے لیے پروازیں، ہوٹل، ویزا اور گروپ سفر، ایک ہی اکاؤنٹ مینیجر کے ذریعے اور ایک ماہانہ انوائس پر۔",
        },
        primaryCta: { label: { en: "Open a corporate account", ur: "کارپوریٹ اکاؤنٹ کھولیں" }, href: "/contact" },
      },
      // the pack's Urdu title was a bare "عمرہ پیکجز" for the full English headline
      umrah: { title: { en: "Umrah packages with complete peace of mind", ur: "مکمل اطمینان کے ساتھ عمرہ پیکجز" } },
      // real starter copy instead of the generic "Tell your story…" instruction
      about: {
        body: {
          en: "We are a Karachi corporate travel desk. Companies use us for staff flights on every major airline, business visas with a clear document checklist, hotel bookings, group travel for conferences and Umrah for their teams, with one account manager, one monthly invoice and support around the clock.",
          ur: "ہم کراچی کا کارپوریٹ ٹریول ڈیسک ہیں۔ کمپنیاں ہمارے ذریعے ہر بڑی ایئر لائن پر عملے کی پروازیں، واضح دستاویزی چیک لسٹ کے ساتھ بزنس ویزا، ہوٹل بکنگ، کانفرنسوں کے لیے گروپ سفر اور اپنی ٹیموں کے لیے عمرہ کا انتظام کرتی ہیں، ایک اکاؤنٹ مینیجر، ایک ماہانہ انوائس اور چوبیس گھنٹے سپورٹ کے ساتھ۔",
        },
      },
      // Every tile links to a filter that has packages (the pack's "Turkey" tile opened "No packages match your
      // search") and its "from" price matches the cheapest starter package it leads to (185k/45k/120k/250k before).
      destinations: {
        items: [
          { name: { en: "Dubai", ur: "دبئی" }, image: "", href: "/packages?destination=Dubai", note: fromPrice("4 days", "4 دن", 145_000) },
          { name: { en: "Makkah & Madinah", ur: "مکہ اور مدینہ" }, image: "", href: "/packages?kind=UMRAH", note: fromPrice("Umrah", "عمرہ", 245_000) },
          { name: { en: "Hunza Valley", ur: "وادیٔ ہنزہ" }, image: "", href: "/packages?destination=Hunza", note: fromPrice("5 days", "5 دن", 38_000) },
          { name: { en: "Swat & Kalam", ur: "سوات اور کالام" }, image: "", href: "/packages?destination=Swat", note: fromPrice("3 days", "3 دن", 18_500) },
        ],
      },
      // brief: "contact CTA for corporate accounts" (the pack banner was a generic "Planning a trip?" WhatsApp nudge)
      cta: {
        title: { en: "Travel for your whole team?", ur: "پوری ٹیم کے سفر کا انتظام؟" },
        text: {
          en: "Open a corporate account: one contact person, monthly invoicing and priority fares for your staff.",
          ur: "کارپوریٹ اکاؤنٹ کھولیں: ایک رابطہ کار، ماہانہ انوائس اور آپ کے عملے کے لیے ترجیحی کرایے۔",
        },
        cta: { label: { en: "Request corporate account", ur: "کارپوریٹ اکاؤنٹ کی درخواست" }, href: "/contact" },
      },
      // a Corporate travel column (the lone Quick links column left a wide gap next to it) and "/#about" so the About
      // link also works from inner pages (it was "#about")
      footer: {
        columns: [
          {
            title: { en: "Corporate travel", ur: "کارپوریٹ سفر" },
            links: [
              { label: { en: "Travel services", ur: "سفری خدمات" }, href: "/services" },
              { label: { en: "All packages", ur: "تمام پیکجز" }, href: "/packages" },
              { label: { en: "Umrah packages", ur: "عمرہ پیکجز" }, href: "/packages?kind=UMRAH" },
              { label: { en: "Corporate account", ur: "کارپوریٹ اکاؤنٹ" }, href: "/contact" },
            ],
          },
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Gallery", ur: "گیلری" }, href: "/gallery" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Corporate Travel Co.", city: "Karachi" },
  },
];
