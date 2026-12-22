import { theme, type Blueprint } from "@/templates/catalog/index";

/** 15 restaurant-type templates: pizza 10 · bakery 5 */
export const restaurantBlueprints: Blueprint[] = [
  /* ───────── PIZZA (10) ───────── */
  {
    id: "pizza-01",
    category: "pizza",
    name: "Slice House",
    tagline: "Classic red & cream pizzeria",
    description: "Warm Italian-American pizzeria feel: red accents, cream background, checkered details and a deals-first home page.",
    style: ["classic", "warm", "family"],
    theme: theme({ primary: "#c62828", primaryFg: "#fff", secondary: "#1f1a17", accent: "#f2b134", accentFg: "#1f1a17", bg: "#fffaf3", fg: "#1f1a17", muted: "#f8efe2", mutedFg: "#7a6a5a", border: "#eadfce", heading: "Lobster", body: "Nunito", radius: "lg", dark: "#1f1a17" }),
    brief: {
      header: "Cream header, red script logo, nav, 'Order now' red pill; open-now badge next to phone.",
      hero: "Big pizza photo on right, headline in Lobster, deals badge floating; checkered red strip under hero.",
      signature: "Deals as red ticket-style cards with dashed edges; featured menu grid with 'Add' buttons.",
      layout: "Warm cream, red CTAs, rounded cards, dark footer with hours.",
    },
    overrides: {
      // The pack copy promised "30-min delivery" / "in 30 minutes" / "30–45 minutes", while the zone cards on the same
      // page say 35–45 min and checkout estimates ~65–75 min (prep 30 + delivery). No fixed minutes in the copy: the
      // zone chips and the checkout estimate carry the real times.
      hero: {
        subtitle: {
          en: "Hand-tossed dough, premium cheese and fresh toppings. Order online for delivery or pickup.",
          ur: "ہاتھ سے بنا آٹا، پریمیم چیز اور تازہ ٹاپنگز۔ ڈیلیوری یا پک اپ کے لیے آن لائن آرڈر کریں۔",
        },
        badges: [
          { text: { en: "Live order tracking", ur: "لائیو آرڈر ٹریکنگ" }, icon: "Bike" },
          { text: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, icon: "Banknote" },
        ],
      },
      // real pizzeria copy instead of the generic "Tell your story…" placeholder
      about: {
        body: {
          en: "We started with one oven and a simple promise: dough made fresh every morning, real mozzarella and generous toppings. Every pizza is baked to order and delivered hot to your door.",
          ur: "ہم نے ایک اوون اور ایک سادہ وعدے سے آغاز کیا: ہر صبح تازہ آٹا، اصلی موزریلا اور بھرپور ٹاپنگز۔ ہر پیزا آرڈر پر تیار ہوتا ہے اور گرم گرم آپ کے دروازے تک پہنچتا ہے۔",
        },
        // pizzeria highlights instead of the generic "Friendly customer support / Fair pricing"
        highlights: [
          { text: { en: "Dough made fresh every morning", ur: "ہر صبح تازہ آٹا" }, icon: "Wheat" },
          { text: { en: "Real mozzarella, generous toppings", ur: "اصلی موزریلا، بھرپور ٹاپنگز" }, icon: "Pizza" },
          { text: { en: "Baked to order, delivered hot", ur: "آرڈر پر تیار، گرم گرم ڈیلیوری" }, icon: "Flame" },
        ],
        cta: { label: { en: "See our menu", ur: "ہمارا مینیو دیکھیں" }, href: "/menu" },
      },
      deliveryAreas: {
        text: {
          en: "Delivery fee, minimum order and delivery time depend on your area.",
          ur: "ڈیلیوری فیس، کم از کم آرڈر اور ڈیلیوری کا وقت آپ کے علاقے کے مطابق ہیں۔",
        },
      },
      cta: {
        text: {
          en: "Order online or WhatsApp us your order. Hot pizza at your door, cash on delivery.",
          ur: "آن لائن آرڈر کریں یا واٹس ایپ پر بھیجیں۔ گرم گرم پیزا آپ کے دروازے پر، کیش آن ڈیلیوری کے ساتھ۔",
        },
      },
      // food footer: add Menu, and "/#about" so the About link also works from /menu and /contact
      footer: {
        about: { en: "Hand-tossed pizzas, deals and fast delivery, with cash on delivery.", ur: "ہاتھ سے بنے پیزا، ڈیلز اور تیز ڈیلیوری، کیش آن ڈیلیوری کے ساتھ۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Menu", ur: "مینیو" }, href: "/menu" },
              { label: { en: "Deals", ur: "ڈیلز" }, href: "/#deals" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Slice House", city: "Lahore" },
  },
  {
    id: "pizza-02",
    category: "pizza",
    name: "Brick Oven",
    tagline: "Artisan wood-fired, dark & rustic",
    description: "Dark charcoal and ember tones with wood textures, serif type and photography-led sections for artisan wood-fired pizzerias.",
    style: ["dark", "artisan", "rustic"],
    theme: theme({ primary: "#e07a1f", primaryFg: "#1a1512", secondary: "#f3e9dc", secondaryFg: "#1a1512", accent: "#b91c1c", accentFg: "#fff", bg: "#1a1512", fg: "#f3e9dc", muted: "#241d18", mutedFg: "#b3a595", card: "#221b16", border: "#3a2f27", heading: "Playfair Display", body: "Lato", radius: "sm", dark: "#110d0b" }),
    brief: {
      header: "Transparent over hero, serif logo, ember-orange CTA; solid dark on scroll.",
      hero: "Full-screen oven-fire photo with dark gradient, serif headline, 'Order online' + 'View menu'.",
      signature: "Featured menu as large image cards with price on ember badge; about section with 'wood-fired since' timeline.",
      layout: "Dark rustic, ember accents, serif headings, subtle grain.",
    },
    overrides: {
      // brand line over the oven photo: the pack's "Hot & fresh" eyebrow repeated the "Hot & fast delivery" badge below
      // it and said nothing about the brick oven (section defaults are seeded: live after a re-seed)
      hero: {
        eyebrow: { en: "Wood-fired brick oven", ur: "لکڑی کی آگ، اینٹوں کا تندور" },
      },
      // wood-fired story instead of the generic "Tell your story…" placeholder
      about: {
        title: { en: "Wood-fired since day one", ur: "پہلے دن سے لکڑی کے تندور میں" },
        body: {
          en: "Our brick oven burns seasoned wood at over 400°C, so every pizza bakes in about 90 seconds with a blistered, smoky crust. The dough rests for 48 hours, the sauce is made from fresh tomatoes and the mozzarella is real.",
          ur: "ہمارا اینٹوں کا تندور خشک لکڑی سے 400 ڈگری سے زیادہ پر جلتا ہے، اس لیے ہر پیزا تقریباً 90 سیکنڈ میں تیار ہوتا ہے اور اس کا کنارہ کرارا اور دھوئیں کی خوشبو والا ہوتا ہے۔ آٹا 48 گھنٹے رکھا جاتا ہے، ساس تازہ ٹماٹروں سے بنتی ہے اور موزریلا اصلی ہوتا ہے۔",
        },
      },
      // food footer: add Menu and Deals, and "/#about" so the About link also works from /menu and /contact
      footer: {
        about: { en: "Wood-fired pizzas from a real brick oven, delivered hot with cash on delivery.", ur: "اینٹوں کے اصلی تندور کے لکڑی سے پکے پیزا، گرم گرم ڈیلیوری اور کیش آن ڈیلیوری کے ساتھ۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Menu", ur: "مینیو" }, href: "/menu" },
              { label: { en: "Deals", ur: "ڈیلز" }, href: "/#deals" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Brick Oven Pizzeria", city: "Islamabad" },
  },
  {
    id: "pizza-03",
    category: "pizza",
    name: "PizzaGo",
    tagline: "Fast-delivery app style",
    description: "Bright orange delivery-app layout with sticky order bar, 30-minute promise and zone-based delivery emphasis.",
    style: ["app-like", "fast", "bright"],
    // WCAG AA: white on the former #ff6b00 was 2.9:1 (header nav, buttons, hero copy) and #16a34a 3.3:1 (badges);
    // #c84300 is 4.9:1 on white / 4.55:1 on the muted band, #15803d 5.0:1, mutedFg #5f6673 5.3:1 on muted.
    theme: theme({ primary: "#c84300", primaryFg: "#fff", secondary: "#1f2937", accent: "#15803d", accentFg: "#fff", bg: "#ffffff", fg: "#1f2937", muted: "#fff4ea", mutedFg: "#5f6673", heading: "Poppins", body: "Poppins", radius: "xl", dark: "#1f2937" }),
    brief: {
      header: "Orange header with location chip 'Deliver to: Gulberg', logo, cart pill.",
      hero: "Search/quick-order card over an orange gradient, ETA badge '30 min', deal chips.",
      signature: "Delivery areas as a chip cloud with fees; process as 3 app-style steps.",
      layout: "Mobile-first, card UI, orange CTAs, sticky cart bar always visible.",
    },
    overrides: {
      // the pizza pack promises "30-min delivery" / "in 30 minutes" (CTA "30–45 minutes"), but checkout estimates prep
      // (30) + the zone ride time (35–45) = ~65–75 min. Delivery-app copy without a minute promise; the zone chips
      // and checkout give the real times. (Section defaults are seeded: live after a re-seed.)
      hero: {
        subtitle: {
          en: "Hand-tossed dough, premium cheese and fresh toppings, packed hot in insulated bags. Order online for delivery or pickup in a few taps.",
          ur: "ہاتھ سے بنا آٹا، پریمیم چیز اور تازہ ٹاپنگز، گرمی محفوظ رکھنے والے بیگ میں پیک۔ چند ٹیپ میں ڈیلیوری یا پک اپ کے لیے آن لائن آرڈر کریں۔",
        },
        badges: [
          { text: { en: "Live order tracking", ur: "لائیو آرڈر ٹریکنگ" }, icon: "Bike" },
          { text: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, icon: "Banknote" },
        ],
      },
      deliveryAreas: {
        text: {
          en: "Fee, minimum order and ride time for each area are below. Every pizza is baked to order, so checkout adds the kitchen time.",
          ur: "ہر علاقے کی ڈیلیوری فیس، کم از کم آرڈر اور راستے کا وقت نیچے دیا گیا ہے۔ ہر پیزا آرڈر پر تازہ بیک ہوتا ہے، اس لیے چیک آؤٹ پر تیاری کا وقت بھی شامل ہوتا ہے۔",
        },
      },
      cta: {
        text: {
          en: "Order online or WhatsApp us your order, and pay cash when it arrives.",
          ur: "آن لائن آرڈر کریں یا واٹس ایپ پر بھیجیں، اور پیزا پہنچنے پر نقد ادائیگی کریں۔",
        },
      },
      // delivery-app story instead of the generic "Tell your story…" placeholder
      about: {
        title: { en: "Hot pizza at your door, fast", ur: "گرم پیزا، تیزی سے آپ کے دروازے پر" },
        body: {
          en: "We started with one oven and a few riders, and one promise: your pizza reaches you hot. Dough is made fresh every morning, every order is packed in insulated bags, and our riders know every street in our delivery zones.",
          ur: "ہم نے ایک تندور اور چند رائیڈرز سے آغاز کیا، اور ایک وعدہ کیا: آپ کا پیزا گرم ہی پہنچے گا۔ آٹا ہر صبح تازہ بنتا ہے، ہر آرڈر گرمی محفوظ رکھنے والے بیگ میں پیک ہوتا ہے، اور ہمارے رائیڈرز ڈیلیوری ایریا کی ہر گلی جانتے ہیں۔",
        },
      },
      // food footer: add Menu and Deals, and "/#about" so the About link also works from /menu and /contact
      footer: {
        about: { en: "Hot pizza delivered fast, with live order tracking and cash on delivery.", ur: "گرم پیزا کی تیز ڈیلیوری، لائیو آرڈر ٹریکنگ اور کیش آن ڈیلیوری کے ساتھ۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Menu", ur: "مینیو" }, href: "/menu" },
              { label: { en: "Deals", ur: "ڈیلز" }, href: "/#deals" },
              { label: { en: "Delivery areas", ur: "ڈیلیوری ایریاز" }, href: "/#delivery" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "PizzaGo", city: "Karachi" },
  },
  {
    id: "pizza-04",
    category: "pizza",
    name: "Napoli Verde",
    tagline: "Fresh Italian green & white",
    description: "Basil green, tomato red and white with a Neapolitan menu aesthetic for authentic Italian pizza restaurants.",
    style: ["italian", "fresh", "elegant"],
    theme: theme({ primary: "#2e7d32", primaryFg: "#fff", secondary: "#1b5e20", accent: "#d32f2f", accentFg: "#fff", bg: "#ffffff", fg: "#1f2a1f", muted: "#f1f8f1", mutedFg: "#5f6f5f", heading: "Cormorant Garamond", body: "Montserrat", radius: "md", dark: "#1b5e20" }),
    brief: {
      header: "White header, tricolour hairline (green/white/red) at top, serif logo, nav.",
      hero: "Ingredient photo left, serif headline right, 'Menu' and 'Reserve a table' buttons.",
      signature: "Menu preview styled as a printed menu (dotted leaders between name and price); gallery as film strip.",
      layout: "Elegant serif, tricolour accents, white space.",
    },
    defaultSettings: { restaurant: { acceptingOrders: true, delivery: true, pickup: true, dineIn: true, reservations: true, minDeliveryOrder: 800, defaultDeliveryFee: 150, prepTimeMins: 35, soundAlerts: true } },
    overrides: {
      // The pack copy promised "30-min delivery" / "in 30 minutes" / "30–45 minutes", while the zones on the same page
      // say 35–45 min and checkout estimates ~70–80 min (prep 35 + delivery). No fixed minutes in the copy: the zone
      // list and the checkout estimate carry the real times. The badges speak for a sit-down Neapolitan pizzeria.
      hero: {
        subtitle: {
          en: "Slow-rested dough, ripe-tomato sauce, fresh basil and real mozzarella. Dine in, reserve a table or order online for delivery and pickup.",
          ur: "دیر تک رکھا گیا آٹا، پکے ٹماٹروں کی ساس، تازہ نیازبو اور اصلی موزریلا۔ یہاں کھانا کھائیں، ٹیبل بک کریں یا ڈیلیوری اور پک اپ کے لیے آن لائن آرڈر کریں۔",
        },
        badges: [
          { text: { en: "Dine-in & table booking", ur: "ڈائن اِن اور ٹیبل بکنگ" }, icon: "UtensilsCrossed" },
          { text: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, icon: "Banknote" },
        ],
      },
      // Neapolitan story instead of the generic "Tell your story…" placeholder
      about: {
        title: { en: "Neapolitan at heart", ur: "دل سے نیپلز کا ذائقہ" },
        body: {
          en: "Our dough rests for 48 hours, the sauce is made from ripe tomatoes and fresh basil, and every pizza is finished with real mozzarella and a drizzle of olive oil. Dine in with the family, reserve a table for an occasion, or order for delivery.",
          ur: "ہمارا آٹا 48 گھنٹے رکھا جاتا ہے، ساس پکے ٹماٹروں اور تازہ نیازبو سے بنتی ہے، اور ہر پیزا اصلی موزریلا اور زیتون کے تیل کے ساتھ تیار ہوتا ہے۔ فیملی کے ساتھ یہاں کھانا کھائیں، کسی خاص موقع کے لیے ٹیبل بک کریں، یا گھر پر ڈیلیوری منگوائیں۔",
        },
        // the pack's "Fresh dough every day" sat right under "Our dough rests for 48 hours"
        highlights: [
          { text: { en: "Dough rested for 48 hours", ur: "48 گھنٹے رکھا گیا آٹا" }, icon: "Wheat" },
          { text: { en: "100% halal ingredients", ur: "100% حلال اجزاء" }, icon: "BadgeCheck" },
          { text: { en: "Hot delivery across the city", ur: "شہر بھر میں گرم ڈیلیوری" }, icon: "Truck" },
        ],
      },
      deliveryAreas: {
        text: {
          en: "Each area has its own delivery fee, minimum order and delivery time.",
          ur: "ہر علاقے کی اپنی ڈیلیوری فیس، کم از کم آرڈر اور ڈیلیوری کا وقت ہے۔",
        },
      },
      cta: {
        text: {
          en: "Order online or send your order on WhatsApp, or reserve a table and dine with us.",
          ur: "آن لائن آرڈر کریں یا واٹس ایپ پر اپنا آرڈر بھیجیں، یا ٹیبل بک کریں اور ہمارے ہاں کھانا کھائیں۔",
        },
      },
      // food footer: add Menu, Deals and Reserve, and "/#about" so the About link also works from inner pages
      footer: {
        about: { en: "Italian-style pizza with fresh ingredients, dine-in, table reservations and home delivery.", ur: "تازہ اجزاء سے بنا اطالوی طرز کا پیزا، ڈائن اِن، ٹیبل بکنگ اور ہوم ڈیلیوری۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Menu", ur: "مینیو" }, href: "/menu" },
              { label: { en: "Deals", ur: "ڈیلز" }, href: "/#deals" },
              { label: { en: "Reserve a table", ur: "ٹیبل بک کریں" }, href: "/reserve" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Napoli Verde", city: "Lahore" },
  },
  {
    id: "pizza-05",
    category: "pizza",
    name: "Midnight Slice",
    tagline: "Late-night neon pizza",
    description: "Black and neon pink/purple for late-night pizza joints and student deals with a bold marquee ticker.",
    style: ["neon", "night", "youth"],
    // secondary: neon violet instead of near-white, so the inner-page gradient hero runs pink → violet (it faded
    // to a washed-out white corner) and an image-less CTA banner stays on-theme
    theme: theme({ primary: "#ff2d95", primaryFg: "#0b0b0f", secondary: "#7c3aed", secondaryFg: "#ffffff", accent: "#7c3aed", accentFg: "#fff", bg: "#0b0b0f", fg: "#f5f5f5", muted: "#15151d", mutedFg: "#a1a1aa", card: "#12121a", border: "#26262f", heading: "Bangers", body: "Inter", radius: "md", dark: "#050507" }),
    brief: {
      header: "Black header, neon pink logo, 'Open till 3AM' badge.",
      hero: "Neon-outlined pizza image, comic-style headline, marquee ticker of deals.",
      signature: "Deals as neon-bordered cards; hours block highlights late night.",
      layout: "Dark neon, bold type, ticker motion.",
      motion: "Marquee ticker; neon glow hover.",
    },
    overrides: {
      hero: {
        // not "Open till 3 AM": a fixed closing time in default copy can contradict the tenant's real hours;
        // the live Open/Closed pill in the header and the hours block carry the times
        eyebrow: { en: "Late-night cravings", ur: "رات کی بھوک کا حل" },
        title: { en: "Late night? Pizza night.", ur: "رات دیر تک؟ پیزا نائٹ!" },
      },
      // the pack default promised "Free delivery on orders above Rs 2,000", but checkout always charges the zone
      // fee (there is no free-delivery threshold), so the cards right below contradicted it
      deliveryAreas: {
        text: {
          en: "Hot and fast, even late at night. Delivery fee, minimum order and delivery time for each area:",
          ur: "رات گئے بھی گرم اور تیز ڈیلیوری۔ ہر علاقے کی ڈیلیوری فیس، کم از کم آرڈر اور وقت:",
        },
      },
      // real late-night pizzeria copy instead of the generic "Tell your story…" placeholder
      about: {
        title: { en: "Made for the night owls", ur: "رات جاگنے والوں کے لیے" },
        body: {
          en: "We started as a small late-night kitchen for students and night-shift workers. Every pizza is made to order with fresh dough and real mozzarella, and our riders bring it hot to your door.",
          ur: "ہم نے طلبہ اور رات کی شفٹ والوں کے لیے ایک چھوٹے سے کچن سے آغاز کیا۔ ہر پیزا آرڈر پر تازہ آٹے اور اصلی موزریلا سے بنتا ہے، اور ہمارے رائیڈر اسے گرم گرم آپ کے دروازے تک پہنچاتے ہیں۔",
        },
      },
      // food footer: add Menu and Deals, and "/#about" so the About link also works from /menu and /contact
      footer: {
        about: { en: "Late-night pizza, student deals and fast delivery, with cash on delivery.", ur: "رات گئے پیزا، اسٹوڈنٹ ڈیلز اور تیز ڈیلیوری، کیش آن ڈیلیوری کے ساتھ۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Menu", ur: "مینیو" }, href: "/menu" },
              { label: { en: "Deals", ur: "ڈیلز" }, href: "/#deals" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Midnight Slice", city: "Lahore" },
  },
  {
    id: "pizza-06",
    category: "pizza",
    name: "Family Feast",
    tagline: "Big deals, family combos",
    description: "Friendly blue and yellow layout centred on family combos, party deals and bulk orders for occasions.",
    style: ["family", "deals", "friendly"],
    theme: theme({ primary: "#1d4ed8", primaryFg: "#fff", secondary: "#1e3a8a", accent: "#fbbf24", accentFg: "#1e3a8a", bg: "#ffffff", fg: "#1e293b", muted: "#eff6ff", mutedFg: "#56657b", heading: "Fredoka", body: "Nunito", radius: "xl", dark: "#1e3a8a" }),
    // mutedFg was #64748b: 4.37:1 on the #eff6ff muted bands (hero subtitle, about, FAQ answers), under WCAG AA; now 5.45:1
    brief: {
      header: "Blue header, rounded yellow order button, phone with icon.",
      hero: "Combo image collage, headline 'Feed the whole family', big price badge.",
      signature: "Deals as large horizontal cards with 'Serves 4-6' chips; party orders CTA in banner style.",
      layout: "Rounded, friendly, blue/yellow.",
    },
    overrides: {
      // brief headline instead of the generic "Pizza the way you love it"
      hero: {
        eyebrow: { en: "Family combos", ur: "فیملی کومبوز" },
        title: { en: "Feed the whole family", ur: "پوری فیملی کا پیٹ بھریں" },
      },
      // brief: deals carry "Serves 4-6" chips (the badge renders with a people icon); the saving moves into the description
      deals: {
        items: [
          { title: { en: "Family Feast", ur: "فیملی فیسٹ" }, description: { en: "2 Large pizzas + 1.5L drink + garlic bread. Save Rs 600.", ur: "2 لارج پیزا + 1.5 لٹر ڈرنک + گارلک بریڈ۔ 600 روپے کی بچت۔" }, price: 2999, badge: { en: "Serves 4-6", ur: "4 سے 6 افراد" }, image: "" },
          { title: { en: "Party Box", ur: "پارٹی باکس" }, description: { en: "4 Large pizzas + 2 garlic breads + two 1.5L drinks.", ur: "4 لارج پیزا + 2 گارلک بریڈ + دو 1.5 لٹر ڈرنکس۔" }, price: 5999, badge: { en: "Serves 8-10", ur: "8 سے 10 افراد" }, image: "" },
          { title: { en: "Student Deal", ur: "اسٹوڈنٹ ڈیل" }, description: { en: "1 Medium pizza + 2 regular drinks.", ur: "1 میڈیم پیزا + 2 ریگولر ڈرنکس۔" }, price: 1299, badge: { en: "Serves 2", ur: "2 افراد" }, image: "" },
        ],
      },
      // real family-pizzeria copy instead of the generic "Tell your story…" placeholder
      about: {
        title: { en: "Big tables, bigger pizzas", ur: "بڑے دسترخوان، بڑے پیزے" },
        body: {
          en: "We started as a small family kitchen that loved feeding a crowd. Every pizza is made to order with fresh dough and real mozzarella, and our combos are sized for families, office lunches and parties.",
          ur: "ہم نے ایک چھوٹے سے فیملی کچن سے آغاز کیا جسے سب کو کھلانا پسند تھا۔ ہر پیزا آرڈر پر تازہ آٹے اور اصلی موزریلا سے بنتا ہے، اور ہمارے کومبوز فیملی، دفتر کے لنچ اور پارٹیوں کے حساب سے بنائے گئے ہیں۔",
        },
      },
      // brief: "party orders CTA in banner style" (the default banner was the generic "Ready to get started?")
      cta: {
        title: { en: "Planning a party?", ur: "پارٹی کا پروگرام ہے؟" },
        text: {
          en: "Birthdays, office lunches and family gatherings: tell us the headcount and we will put together a bulk deal.",
          ur: "سالگرہ، دفتر کا لنچ یا فیملی دعوت: مہمانوں کی تعداد بتائیں، ہم آپ کے لیے بلک ڈیل تیار کر دیں گے۔",
        },
        cta: { label: { en: "WhatsApp for party orders", ur: "پارٹی آرڈر کے لیے واٹس ایپ کریں" }, href: "whatsapp" },
      },
      // food footer: add Menu and Deals, and "/#about" so the About link also works from /menu and /contact
      footer: {
        about: { en: "Family combos, party deals and bulk orders, delivered hot with cash on delivery.", ur: "فیملی کومبوز، پارٹی ڈیلز اور بلک آرڈرز، کیش آن ڈیلیوری کے ساتھ گرم گرم۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Menu", ur: "مینیو" }, href: "/menu" },
              { label: { en: "Deals", ur: "ڈیلز" }, href: "/#deals" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Family Feast Pizza", city: "Faisalabad" },
  },
  {
    id: "pizza-07",
    category: "pizza",
    name: "Crust & Co.",
    tagline: "Minimal monochrome, premium",
    description: "Black-and-white minimal layout with one accent colour, big typography and a curated menu for premium pizza bars.",
    style: ["minimal", "monochrome", "premium"],
    // accent deepened from #e63946 (white on it and it on white 4.2:1, 3.8:1 on the grey bands): the small red deal
    // badges, tag chips, "Free delivery" and the white-on-red CTA button now pass WCAG AA (4.97:1 on white, 4.56:1 on
    // #f5f5f5, white on it 4.97:1) while staying the same crimson
    theme: theme({ primary: "#111111", primaryFg: "#fff", secondary: "#111111", accent: "#d62839", accentFg: "#fff", bg: "#ffffff", fg: "#111111", muted: "#f5f5f5", mutedFg: "#6b6b6b", heading: "Syne", body: "Inter", radius: "none", dark: "#111111" }),
    brief: {
      header: "White header, black wordmark, tiny nav, black 'Order' button.",
      hero: "Massive typographic headline (Syne), small image, one red accent word.",
      signature: "Menu preview as a stark list with prices right-aligned; gallery as 3 large squares.",
      layout: "Square corners, black/white, red accent sparingly.",
    },
    overrides: {
      // the pizza pack promises "30-min delivery" / "in 30 minutes", but prep (30) + the seeded zones (35-45) make the
      // checkout estimate ~65-75 min; premium-bar copy that keeps the facts of the About story instead
      hero: {
        subtitle: {
          en: "Dough rested for 48 hours, fresh mozzarella and a short menu done properly. Order online for delivery or pickup.",
          ur: "48 گھنٹے تیار کیا گیا آٹا، تازہ موزریلا اور مختصر مگر عمدہ مینیو۔ ڈیلیوری یا پک اپ کے لیے آن لائن آرڈر کریں۔",
        },
        badges: [
          { text: { en: "Stone-oven baked", ur: "پتھر کے تنور میں بیک" }, icon: "Flame" },
          { text: { en: "Cash on delivery", ur: "کیش آن ڈیلیوری" }, icon: "Banknote" },
        ],
      },
      // premium pizza-bar copy instead of the generic "Tell your story…" placeholder
      about: {
        title: { en: "Fewer toppings, better pizza", ur: "کم ٹاپنگز، بہتر پیزا" },
        body: {
          en: "Crust & Co. is a small pizza bar with a short menu. Our dough rests for 48 hours, the sauce is made from ripe tomatoes every morning, and every pizza leaves a stone-floor oven in minutes.",
          ur: "کرسٹ اینڈ کو ایک چھوٹا پیزا بار ہے جس کا مینیو مختصر ہے۔ ہمارا آٹا 48 گھنٹے تیار ہوتا ہے، ساس ہر صبح پکے ٹماٹروں سے بنتی ہے، اور ہر پیزا چند منٹ میں پتھر کے تنور سے نکلتا ہے۔",
        },
      },
      // food footer: add Menu and Deals, and "/#about" so the About link also works from /menu and /contact
      footer: {
        about: { en: "A short menu of honest pizza, delivered hot with cash on delivery.", ur: "اصلی ذائقے والے پیزا کا مختصر مینیو، کیش آن ڈیلیوری کے ساتھ گرم گرم۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Menu", ur: "مینیو" }, href: "/menu" },
              { label: { en: "Deals", ur: "ڈیلز" }, href: "/#deals" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Crust & Co.", city: "Karachi" },
  },
  {
    id: "pizza-08",
    category: "pizza",
    name: "Desi Tandoor Pizza",
    tagline: "Desi flavours, spicy & vibrant",
    description: "Saffron, chilli-red and green with truck-art inspired accents for tikka/tandoori pizza brands.",
    style: ["desi", "vibrant", "spicy"],
    // primary deepened from #e65100 (3.7:1 with white): nav links, "Add" buttons, prices and eyebrows on the muted
    // bands now pass WCAG AA (white 5.0:1, on bg 4.9:1, on muted 4.6:1) while staying a saffron orange
    theme: theme({ primary: "#c24700", primaryFg: "#fff", secondary: "#1b5e20", accent: "#fdd835", accentFg: "#1f1f1f", bg: "#fffdf7", fg: "#1f1f1f", muted: "#fff3e0", mutedFg: "#7a5c3a", heading: "Righteous", body: "Poppins", radius: "lg", dark: "#3e1a00" }),
    brief: {
      header: "Saffron header with pattern border (CSS repeating gradient), bold logo, green order button.",
      hero: "Spicy tikka pizza photo, headline with chilli icon, 'Spice level' chips.",
      signature: "Deals as truck-art style cards with bright borders; testimonials with Urdu-friendly type.",
      layout: "Vibrant colours, pattern borders, rounded cards.",
    },
    overrides: {
      hero: {
        eyebrow: { en: "Tikka · Tandoori · Malai Boti", ur: "تکہ · تندوری · ملائی بوٹی" },
        title: { en: "Desi flavours on a pizza", ur: "پیزا پر دیسی ذائقے" },
        // brief: a spicy chicken tikka pizza, not the pool's pepperoni-and-ham shot (off-brand for a desi, halal menu)
        image: "https://images.unsplash.com/photo-1594007654729-407eedc4be65?w=1600&q=80&auto=format&fit=crop",
      },
      // real desi-pizzeria copy instead of the generic "Tell your story…" placeholder
      about: {
        title: { en: "Tandoor heat, desi masala", ur: "تندور کی حرارت، دیسی مصالحہ" },
        body: {
          en: "We grew up on tikka, seekh kabab and malai boti, so we put them on a pizza. Our chicken is marinated overnight in desi spices, every base is baked hot, and the spice level is always your call, from mild to full chilli.",
          ur: "ہم تکہ، سیخ کباب اور ملائی بوٹی کھا کر بڑے ہوئے، اس لیے ہم نے انہیں پیزا پر رکھ دیا۔ ہمارا چکن رات بھر دیسی مصالحوں میں میرینیٹ ہوتا ہے، ہر بیس گرم گرم بیک ہوتی ہے، اور مصالحے کا لیول ہمیشہ آپ کی مرضی کا: ہلکے سے لے کر پوری مرچ تک۔",
        },
      },
      // food footer: add Menu and Deals, and "/#about" so the About link also works from /menu and /contact
      footer: {
        about: { en: "Tikka, tandoori and malai boti pizzas with desi masala, delivered hot with cash on delivery.", ur: "دیسی مصالحے والے تکہ، تندوری اور ملائی بوٹی پیزے، کیش آن ڈیلیوری کے ساتھ گرم گرم۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Menu", ur: "مینیو" }, href: "/menu" },
              { label: { en: "Deals", ur: "ڈیلز" }, href: "/#deals" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Desi Tandoor Pizza", city: "Rawalpindi" },
  },
  {
    id: "pizza-09",
    category: "pizza",
    name: "Slice Republic",
    tagline: "Modern chain look, multi-branch",
    description: "Clean corporate chain look with red and charcoal, branch locator block and consistent grid for multi-outlet brands.",
    style: ["chain", "modern", "consistent"],
    // accentFg charcoal: white on the #f77f00 orange is 2.6:1 (deal badges, "Bestseller" tags, the CTA button); charcoal is 5.1:1
    theme: theme({ primary: "#d62828", primaryFg: "#fff", secondary: "#2b2d42", accent: "#f77f00", accentFg: "#2b2d42", bg: "#ffffff", fg: "#2b2d42", muted: "#f4f4f6", mutedFg: "#6b6e85", heading: "Montserrat", body: "Montserrat", radius: "md", dark: "#2b2d42" }),
    brief: {
      header: "White header with red top bar (phone, hours), logo, nav, order button.",
      hero: "Slider hero with 2 slides, branch/hours strip beneath.",
      signature: "Delivery areas block as branch cards; features as 4 icon tiles.",
      layout: "Corporate grid, red/charcoal, consistent card sizes.",
    },
    overrides: {
      // multi-branch chain copy instead of the generic "Tell your story…" placeholder
      about: {
        title: { en: "One recipe, every branch", ur: "ایک ترکیب، ہر برانچ" },
        body: {
          en: "Slice Republic started as a single kitchen and grew into branches across the city. Every branch uses the same fresh dough, sauce and cheese, so your favourite pizza tastes the same wherever you order, and it reaches you hot from the branch closest to you.",
          ur: "سلائس ریپبلک ایک کچن سے شروع ہوا اور اب شہر بھر میں اس کی برانچز ہیں۔ ہر برانچ میں وہی تازہ آٹا، ساس اور چیز استعمال ہوتی ہے، اس لیے آپ کا پسندیدہ پیزا ہر جگہ ایک جیسا ذائقہ رکھتا ہے اور آپ کے قریب ترین برانچ سے گرم گرم پہنچتا ہے۔",
        },
      },
      // food footer: add Menu and Deals, and "/#about" so the About link also works from /menu and /contact
      footer: {
        about: { en: "Pizza, deals and fast delivery from branches across the city, with cash on delivery.", ur: "شہر بھر کی برانچز سے پیزا، ڈیلز اور تیز ڈیلیوری، کیش آن ڈیلیوری کے ساتھ۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Menu", ur: "مینیو" }, href: "/menu" },
              { label: { en: "Deals", ur: "ڈیلز" }, href: "/#deals" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    // English home meta description (else the generic "…Contact details, opening hours and more."). It lives in
    // Settings › SEO, not the "Home page SEO" section: that section is one plain string, so Urdu pages showed the
    // English text, whereas Settings › SEO is used on English pages only and Urdu pages get the localized default.
    defaultSettings: { seo: { description: "Order pizza online: hot deals, fast delivery from the branch nearest you, and cash on delivery." } },
    demo: { name: "Slice Republic", city: "Islamabad" },
  },
  {
    id: "pizza-10",
    category: "pizza",
    name: "Cheesy Cartoon",
    tagline: "Playful cartoon kids-friendly",
    description: "Cartoonish yellow and red, rounded everything, mascot-friendly layout for family pizza places and kids' parties.",
    style: ["cartoon", "playful", "kids"],
    // warm border: the default slate #e2e8f0 drew cool blue-grey outlines on the cream cards, inputs and dividers
    theme: theme({ primary: "#f4b400", primaryFg: "#1f1f1f", secondary: "#d32f2f", accent: "#d32f2f", accentFg: "#fff", bg: "#fffef5", fg: "#1f1f1f", muted: "#fff7d6", mutedFg: "#7a6a2a", border: "#f0dc97", heading: "Luckiest Guy", body: "Nunito", radius: "xl", dark: "#3b1b1b" }),
    brief: {
      header: "Yellow bubbly header, chunky logo, red pill nav.",
      hero: "Cartoon-style hero with wobbly shapes (CSS border-radius blobs), big fun headline.",
      signature: "Deals as 'coupon' cards with scissors icon; process as bubbles.",
      layout: "Fully rounded, bright, fun; kids' party CTA.",
    },
    // radius "xl", not "full": 9999px turned every .t-card (menu cards, testimonials, contact form, checkout, map) into a
    // circle/ellipse that clipped its content; buttons and chips stay pills through the template's own rounded-full.
    overrides: {
      cta: { title: { en: "Kids' party at our place?", ur: "بچوں کی پارٹی ہمارے ہاں؟" }, text: { en: "Pizza-making parties for birthdays. Book a slot, we handle the mess.", ur: "سالگرہ کے لیے پیزا بنانے کی پارٹیاں۔ وقت بک کریں، صفائی ہم پر چھوڑ دیں۔" }, cta: { label: { en: "Book a party", ur: "پارٹی بک کریں" }, href: "/contact" } },
      // family-pizzeria copy instead of the generic "Tell your story…" placeholder
      about: {
        title: { en: "Cheesy fun for the whole family", ur: "پوری فیملی کے لیے چیزی مزہ" },
        body: {
          en: "We started as a small family pizzeria with one oven and a lot of cheese. Today kids come for the stretchy slices and the pizza-making parties, and parents come back for fresh dough, halal toppings and prices that suit a family night out.",
          ur: "ہم نے ایک اوون اور ڈھیر ساری چیز کے ساتھ ایک چھوٹی فیملی پیزیریا سے آغاز کیا۔ آج بچے لمبی کھنچنے والی چیز اور پیزا بنانے کی پارٹیوں کے لیے آتے ہیں، اور والدین تازہ آٹے، حلال ٹاپنگز اور فیملی کے بجٹ کے مطابق قیمتوں کے لیے بار بار آتے ہیں۔",
        },
      },
      // food footer: add Menu and Deals, and "/#about" so the About link also works from /menu and /contact
      footer: {
        about: { en: "Cheesy pizzas, family deals and kids' pizza parties in town, with cash on delivery.", ur: "چیزی پیزے، فیملی ڈیلز اور بچوں کی پیزا پارٹیاں، کیش آن ڈیلیوری کے ساتھ۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Menu", ur: "مینیو" }, href: "/menu" },
              { label: { en: "Deals", ur: "ڈیلز" }, href: "/#deals" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    // English home meta description (else the generic "…Contact details, opening hours and more."); Urdu pages keep the
    // localized default (see pizza-09)
    defaultSettings: { seo: { description: "Cheesy pizzas, family deals and kids' pizza parties. Order online for delivery or pickup, cash on delivery." } },
    demo: { name: "Cheesy Cartoon Pizza", city: "Lahore" },
  },

  /* ───────── BAKERY (5) ───────── */
  {
    id: "bakery-01",
    category: "bakery",
    name: "Sugar & Flour",
    tagline: "Pastel patisserie, elegant",
    description: "Blush pastel patisserie look with script accents, cake-first imagery and custom cake ordering.",
    style: ["pastel", "elegant", "patisserie"],
    theme: theme({ primary: "#c2185b", primaryFg: "#fff", secondary: "#4a1a2c", accent: "#f8bbd0", accentFg: "#4a1a2c", bg: "#fff8fa", fg: "#3d1f2b", muted: "#fdeef3", mutedFg: "#7d5d69", border: "#f6d5e0", heading: "Pacifico", body: "Quicksand", radius: "xl", dark: "#4a1a2c" }),
    brief: {
      header: "Soft pink header, script logo, rounded nav, 'Order cake' button.",
      hero: "Cake photo in circular frame, script eyebrow, headline, two CTAs.",
      signature: "Custom cake section as a pastel card with occasion icons; featured menu as round-image cards.",
      layout: "Pastel, rounded, script accents, scalloped section edges (CSS radial).",
    },
    overrides: {
      // the generic "Proudly serving customers across Pakistan." says nothing about a patisserie
      footer: {
        about: {
          en: "A family patisserie: celebration cakes, cupcakes and fresh bakes, made by hand every morning.",
          ur: "ایک خاندانی پیٹیسری: تقریبات کے کیک، کپ کیک اور تازہ بیکری، ہر صبح ہاتھ سے تیار۔",
        },
      },
      // the pack's "Average delivery time 30–45 minutes" sat right above zone pills reading 35/40/45 min (and a
      // checkout estimate of prep + delivery); each pill already shows its own time, so the text names no number
      deliveryAreas: {
        text: {
          en: "Delivery fee and minimum order depend on your area. Each area's delivery time is listed alongside.",
          ur: "ڈیلیوری فیس اور کم از کم آرڈر آپ کے علاقے کے مطابق ہیں۔ ہر علاقے کا ڈیلیوری وقت ساتھ درج ہے۔",
        },
      },
    },
    demo: { name: "Sugar & Flour", city: "Lahore" },
  },
  {
    id: "bakery-02",
    category: "bakery",
    name: "Daily Crust",
    tagline: "Rustic artisan bread bakery",
    description: "Wheat and walnut tones, kraft-paper textures and serif type for sourdough, bread and savoury bakeries.",
    style: ["rustic", "artisan", "bread"],
    // mutedFg was #7d6a55: 4.25:1 on the kraft muted bands (hero subtitle, delivery, process), below WCAG AA;
    // #6b5845 is 5.6:1 there and 6.2:1 on the page background
    theme: theme({ primary: "#8b5e34", primaryFg: "#fff", secondary: "#3e2a1a", accent: "#d9a441", accentFg: "#3e2a1a", bg: "#f9f4ec", fg: "#3e2a1a", muted: "#f1e8da", mutedFg: "#6b5845", border: "#e6d9c5", heading: "Lora", body: "Source Sans 3", radius: "sm", dark: "#3e2a1a" }),
    brief: {
      header: "Kraft-toned header, serif logo with wheat icon, nav.",
      hero: "Bread photo left, headline right, 'Baked at 6am daily' badge, opening hours chip.",
      signature: "Featured menu as a chalkboard-style list; hours block prominent.",
      layout: "Warm kraft paper, serif, subtle texture.",
    },
    // the chalkboard (the brief's signature, breads and savouries) follows the hero; the pack order put the
    // birthday-cake slip first, so a bread bakery opened on a cake
    order: ["hero", "featuredMenu", "customCake", "process", "about", "gallery", "deliveryAreas", "hours", "testimonials", "faq", "cta", "footer", "seo"],
    overrides: {
      // bread-first artisan copy (the pack's "Cakes, breads and sweet moments" is cake-led) and the brief's
      // "Baked at 6am daily" badge
      hero: {
        eyebrow: { en: "Artisan bread & bakes", ur: "آرٹیزن بریڈ اور بیکری" },
        title: { en: "Real bread, baked before sunrise", ur: "اصلی بریڈ، سورج نکلنے سے پہلے تیار" },
        subtitle: {
          en: "Sourdough, whole-wheat loaves, buttery croissants and cakes, made from scratch every morning. Order online for pickup or delivery.",
          ur: "سار ڈو، گندم کی ڈبل روٹی، مکھن والے کروسان اور کیک، ہر صبح شروع سے تیار۔ پک اپ یا ڈیلیوری کے لیے آن لائن آرڈر کریں۔",
        },
        badges: [{ text: { en: "Baked at 6am daily", ur: "روزانہ صبح 6 بجے تازہ بیک" }, icon: "Sunrise" }, { text: { en: "Halal certified", ur: "حلال سرٹیفائیڈ" }, icon: "BadgeCheck" }],
      },
      // step 1 of the pack ("Pick your treats", cake icon) is cake-led; this bakery leads with bread
      process: {
        steps: [
          { title: { en: "Pick your bread & bakes", ur: "اپنی بریڈ اور بیکری آئٹمز چنیں" }, text: { en: "Browse loaves, savouries, pastries and cakes, then choose the size.", ur: "ڈبل روٹی، نمکین، پیسٹری اور کیک دیکھیں، پھر سائز چنیں۔" }, icon: "Wheat" },
          { title: { en: "Choose delivery or pickup", ur: "ڈیلیوری یا پک اپ چنیں" }, text: { en: "Enter your area for delivery fee and time.", ur: "ڈیلیوری فیس اور وقت کے لیے اپنا علاقہ درج کریں۔" }, icon: "MapPin" },
          { title: { en: "Pay in cash", ur: "نقد ادائیگی" }, text: { en: "To the rider on delivery, or at the counter for pickup. Track your order live.", ur: "ڈیلیوری پر رائیڈر کو، یا پک اپ پر کاؤنٹر پر۔ اپنا آرڈر لائیو ٹریک کریں۔" }, icon: "Banknote" },
        ],
      },
      // an artisan bread story instead of the generic family-bakery copy
      about: {
        title: { en: "Slow-fermented, shaped by hand", ur: "آہستہ خمیر، ہاتھ سے تیار" },
        body: {
          en: "Our dough rests overnight and goes into the oven before sunrise. We bake sourdough, whole-wheat and milk bread in small batches with flour, water, salt and time, plus croissants, patties and cakes for the rest of the day.",
          ur: "ہمارا آٹا رات بھر خمیر ہوتا ہے اور سورج نکلنے سے پہلے اوون میں جاتا ہے۔ ہم آٹے، پانی، نمک اور وقت سے سار ڈو، گندم اور ملک بریڈ تھوڑی تھوڑی مقدار میں بیک کرتے ہیں، اور دن بھر کے لیے کروسان، پیٹیز اور کیک بھی۔",
        },
      },
      // "Craving something sweet?" reads as a cake shop on a bread bakery
      cta: {
        title: { en: "Fresh loaves, still warm", ur: "تازہ روٹی، ابھی تک گرم" },
        text: { en: "Order online for pickup or delivery, or WhatsApp us for bulk bread and custom cakes (24 hours' notice).", ur: "پک اپ یا ڈیلیوری کے لیے آن لائن آرڈر کریں، یا بلک بریڈ اور کسٹم کیک کے لیے واٹس ایپ کریں (24 گھنٹے پہلے)۔" },
        // ?type=pickup: /menu and the checkout start on Pickup, as the label says (plain /menu opens on Delivery)
        cta: { label: { en: "Order for pickup", ur: "پک اپ آرڈر کریں" }, href: "/menu?type=pickup" },
      },
      // the pack's "Average delivery time 30–45 minutes" undercuts the checkout estimate (prep 30 + zone 35–45 min);
      // the rows list each area's own time, and pickup (the header CTA) has no minimum order
      deliveryAreas: {
        text: {
          en: "Delivery fee, minimum order and delivery time for each area are listed here. Collecting from the counter? Pickup has no minimum order.",
          ur: "ہر علاقے کی ڈیلیوری فیس، کم از کم آرڈر اور ڈیلیوری کا وقت یہاں درج ہے۔ کاؤنٹر سے خود لینا چاہتے ہیں؟ پک اپ پر کم از کم آرڈر کی کوئی شرط نہیں۔",
        },
      },
      footer: {
        about: { en: "An artisan bakery: sourdough, loaves, pastries and cakes baked from scratch every morning.", ur: "ایک آرٹیزن بیکری: سار ڈو، ڈبل روٹی، پیسٹری اور کیک، ہر صبح شروع سے تیار۔" },
      },
    },
    demo: { name: "Daily Crust Bakery", city: "Islamabad" },
  },
  {
    id: "bakery-03",
    category: "bakery",
    name: "Cake Studio",
    tagline: "Bold modern custom cakes",
    description: "Bold black, white and hot pink with big photography for designer cakes, cupcakes and custom orders.",
    style: ["bold", "modern", "designer"],
    // #ff1f8f with white text was 3.6:1 (fails WCAG AA); #e0007a keeps the hot pink at 4.7:1
    theme: theme({ primary: "#e0007a", primaryFg: "#fff", secondary: "#111111", accent: "#111111", accentFg: "#fff", bg: "#ffffff", fg: "#111111", muted: "#fff0f7", mutedFg: "#6b6b6b", heading: "Outfit", body: "Outfit", radius: "lg", dark: "#111111" }),
    brief: {
      header: "White header, bold black logo, pink 'Order custom cake'.",
      hero: "Large cake photo grid (3 images), bold headline, pink CTA.",
      signature: "Custom cake form emphasised as the main CTA; gallery masonry of cakes.",
      layout: "Bold contrast, pink accents, photography-first.",
    },
    overrides: {
      // the pack hero ("Baked fresh daily", "Cakes, breads…", "pick up your daily bread") is written for a bread bakery
      hero: {
        eyebrow: { en: "Hand-decorated cakes", ur: "ہاتھ سے سجے کیک" },
        title: { en: "Cakes that steal the show", ur: "ایسے کیک جو محفل لوٹ لیں" },
        subtitle: { en: "Designer cakes, cupcakes and dessert boxes made to order for birthdays, weddings and every celebration. Order online or send us your idea.", ur: "سالگرہ، شادی اور ہر خوشی کے لیے آرڈر پر تیار ڈیزائنر کیک، کپ کیکس اور ڈیزرٹ باکس۔ آن لائن آرڈر کریں یا اپنا آئیڈیا بھیجیں۔" },
      },
      // step 1 of the pack mentions "breads and pastries"
      process: {
        steps: [
          { title: { en: "Pick your cake", ur: "اپنا کیک چنیں" }, text: { en: "Browse cakes and cupcakes, then choose the size, flavour and message.", ur: "کیک اور کپ کیکس دیکھیں، پھر سائز، ذائقہ اور پیغام چنیں۔" }, icon: "Cake" },
          { title: { en: "Choose delivery or pickup", ur: "ڈیلیوری یا پک اپ چنیں" }, text: { en: "Enter your area for delivery fee and time.", ur: "ڈیلیوری فیس اور وقت کے لیے اپنا علاقہ درج کریں۔" }, icon: "MapPin" },
          { title: { en: "Pay in cash", ur: "نقد ادائیگی" }, text: { en: "To the rider on delivery, or at the counter for pickup. Track your order live.", ur: "ڈیلیوری پر رائیڈر کو، یا پک اپ پر کاؤنٹر پر۔ اپنا آرڈر لائیو ٹریک کریں۔" }, icon: "Banknote" },
        ],
      },
      // the pack's "family bakery / ovens on before sunrise / breads" story does not fit a designer-cake studio
      about: {
        title: { en: "A cake studio built on detail", ur: "باریکی پر بنا ایک کیک اسٹوڈیو" },
        body: {
          en: "Every cake starts with a conversation: your theme, your colours, your flavour. Our decorators sketch the design, bake it fresh with pure butter and real cream, and hand-finish every detail so it looks as good as it tastes.",
          ur: "ہر کیک ایک بات چیت سے شروع ہوتا ہے: آپ کی تھیم، آپ کے رنگ، آپ کا ذائقہ۔ ہمارے ڈیکوریٹرز ڈیزائن بناتے ہیں، خالص مکھن اور اصلی کریم سے تازہ بیک کرتے ہیں، اور ہر تفصیل ہاتھ سے مکمل کرتے ہیں تاکہ کیک دیکھنے میں بھی اتنا ہی اچھا ہو جتنا کھانے میں۔",
        },
        highlights: [
          { text: { en: "Hand-finished designs", ur: "ہاتھ سے مکمل ڈیزائن" }, icon: "Sparkles" },
          { text: { en: "Halal, pure ingredients", ur: "حلال، خالص اجزاء" }, icon: "BadgeCheck" },
          { text: { en: "Custom cakes for every occasion", ur: "ہر موقع کے لیے کسٹم کیک" }, icon: "Cake" },
        ],
      },
      // the signature section got a bread photo from the demo image pool; pin a designer-cake shot. Not 1606890737304:
      // the v9 seed made it the Black Forest menu photo, so it showed twice in a row (this band, then the featured card).
      // A pink drip cake on a pink stand, used nowhere else on the site.
      customCake: { image: "https://images.unsplash.com/photo-1558301211-0d8c8ddee6ec?w=1600&q=80&auto=format&fit=crop" },
      // "Fresh from the oven" is a bread-bakery line; this gallery is a cake portfolio
      gallery: { eyebrow: { en: "Portfolio", ur: "پورٹ فولیو" }, title: { en: "Cakes we have made", ur: "ہمارے بنائے ہوئے کیک" } },
      // the "Craving something sweet?" banner got a mithai-tray photo from the topic matcher; pin a dark cake shot
      // (it reads well under the card's overlay and is not repeated elsewhere on the home page)
      cta: { image: "https://images.unsplash.com/photo-1586985289906-406988974504?w=1600&q=80&auto=format&fit=crop" },
      footer: {
        about: { en: "Designer cakes, cupcakes and custom orders for birthdays, weddings and every celebration.", ur: "سالگرہ، شادی اور ہر خوشی کے لیے ڈیزائنر کیک، کپ کیکس اور کسٹم آرڈرز۔" },
      },
    },
    demo: { name: "Cake Studio", city: "Karachi" },
  },
  {
    id: "bakery-04",
    category: "bakery",
    name: "Mithai & More",
    tagline: "Desi sweets & bakery, festive",
    description: "Festive maroon and gold for mithai shops and bakeries with Eid/wedding gifting and bulk orders.",
    style: ["festive", "desi", "gold"],
    theme: theme({ primary: "#8e0e2a", primaryFg: "#fff", secondary: "#3b0713", accent: "#d4a017", accentFg: "#3b0713", bg: "#fffcf7", fg: "#2d1a1f", muted: "#fbf1e6", mutedFg: "#7d5a62", border: "#f0ddd0", heading: "Marcellus", body: "Lato", radius: "md", dark: "#3b0713" }),
    brief: {
      header: "Maroon header with gold logotype and gold hairline.",
      hero: "Mithai box photo, gold ornament dividers, 'Eid & wedding orders' badge.",
      signature: "Custom cake section repurposed as 'Bulk & gift orders'; gallery in gold frames.",
      layout: "Festive maroon/gold, ornamental dividers.",
    },
    overrides: {
      hero: {
        eyebrow: { en: "Mithai · Cakes · Bakery", ur: "مٹھائی · کیک · بیکری" },
        title: { en: "Sweetness for every celebration", ur: "ہر خوشی کے لیے مٹھاس" },
        // mithai-shop copy instead of the generic "pick up your daily bread"
        subtitle: { en: "Fresh mithai, cakes and bakes made every morning in pure desi ghee. Order online, or book boxes for Eid, weddings and events.", ur: "ہر صبح خالص دیسی گھی میں تازہ مٹھائی، کیک اور بیکری آئٹمز۔ آن لائن آرڈر کریں یا عید، شادی اور تقریبات کے لیے ڈبے بک کروائیں۔" },
        // the brief's "Eid & wedding orders" badge
        badges: [{ text: { en: "Eid & wedding orders", ur: "عید اور شادی کے آرڈرز" }, icon: "Gift" }, { text: { en: "Halal certified", ur: "حلال سرٹیفائیڈ" }, icon: "BadgeCheck" }],
        // /custom-cake is framed as bulk & gift orders here (its heading is the customCake title below), so the pack's
        // "Custom cakes" label did not match the page it opens
        secondaryCta: { label: { en: "Bulk & gift orders", ur: "بلک اور گفٹ آرڈرز" }, href: "/custom-cake" },
      },
      customCake: { form: "bulk", title: { en: "Bulk orders for Eid, weddings & events", ur: "عید، شادیوں اور تقریبات کے لیے بلک آرڈرز" }, text: { en: "Mithai boxes, cake towers and dessert tables for 50 to 5,000 guests. Order 3 days in advance.", ur: "50 سے 5,000 مہمانوں کے لیے مٹھائی کے ڈبے، کیک ٹاورز اور ڈیزرٹ ٹیبلز۔ 3 دن پہلے آرڈر کریں۔" }, cta: { label: { en: "Request bulk order", ur: "بلک آرڈر کی درخواست" }, href: "/custom-cake" } },
      // the pack's first step talks about pizza "sizes and toppings"
      process: {
        steps: [
          { title: { en: "Pick your sweets", ur: "اپنی مٹھائی چنیں" }, text: { en: "Browse mithai, cakes and bakes, and choose the box size or weight.", ur: "مٹھائی، کیک اور بیکری آئٹمز دیکھیں اور ڈبے کا سائز یا وزن چنیں۔" }, icon: "Cookie" },
          { title: { en: "Choose delivery or pickup", ur: "ڈیلیوری یا پک اپ چنیں" }, text: { en: "Enter your area for delivery fee and time.", ur: "ڈیلیوری فیس اور وقت کے لیے اپنا علاقہ درج کریں۔" }, icon: "MapPin" },
          { title: { en: "Pay in cash", ur: "نقد ادائیگی" }, text: { en: "To the rider on delivery, or at the counter for pickup. Track your order live.", ur: "ڈیلیوری پر رائیڈر کو، یا پک اپ پر کاؤنٹر پر۔ اپنا آرڈر لائیو ٹریک کریں۔" }, icon: "Banknote" },
        ],
      },
      // real mithai-shop story instead of the "Tell your story…" placeholder
      about: {
        title: { en: "A family sweet shop you can trust", ur: "ایک خاندانی مٹھائی کی دکان جس پر آپ بھروسہ کر سکیں" },
        body: {
          en: "For three generations our family has made mithai by hand: gulab jamun, barfi, laddu and chum chum, cooked fresh every morning in pure desi ghee. Today we also bake cakes and biscuits, and pack gift boxes for Eid, weddings and offices.",
          ur: "تین نسلوں سے ہمارا خاندان ہاتھ سے مٹھائی بناتا آ رہا ہے: گلاب جامن، برفی، لڈو اور چم چم، ہر صبح خالص دیسی گھی میں تازہ تیار۔ آج ہم کیک اور بسکٹ بھی بناتے ہیں اور عید، شادیوں اور دفاتر کے لیے گفٹ باکس تیار کرتے ہیں۔",
        },
        // the pack's bread-bakery highlights ("Baked fresh every morning" with a croissant icon) next to a mithai story
        highlights: [
          { text: { en: "Made fresh every morning", ur: "ہر صبح تازہ تیار" }, icon: "Sunrise" },
          { text: { en: "Halal, pure desi ghee", ur: "حلال، خالص دیسی گھی" }, icon: "BadgeCheck" },
          { text: { en: "Gift boxes for every occasion", ur: "ہر موقع کے لیے گفٹ باکس" }, icon: "Gift" },
        ],
      },
      // "Fresh from the oven" is a bread-bakery line; mithai is made in the karkhana, not baked
      gallery: { title: { en: "Made fresh every morning", ur: "ہر صبح تازہ تیار" } },
      // the pack's "Hungry? Order now." banner reads as a fast-food line on a sweet shop
      cta: {
        title: { en: "Celebrating something? Make it sweet.", ur: "کوئی خوشی ہے؟ منہ میٹھا کریں۔" },
        text: { en: "Order mithai and cakes online, or WhatsApp us for gift boxes and bulk orders.", ur: "مٹھائی اور کیک آن لائن آرڈر کریں، یا گفٹ باکس اور بلک آرڈرز کے لیے واٹس ایپ کریں۔" },
        cta: { label: { en: "Order now", ur: "ابھی آرڈر کریں" }, href: "/menu" },
      },
      // food footer: add Menu and Bulk orders, and "/#about" so the About link also works from /menu and /contact
      footer: {
        about: { en: "Fresh mithai, cakes and gift boxes for every celebration, delivered across the city.", ur: "ہر خوشی کے لیے تازہ مٹھائی، کیک اور گفٹ باکس، پورے شہر میں ڈیلیوری۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Menu", ur: "مینیو" }, href: "/menu" },
              { label: { en: "Bulk & gift orders", ur: "بلک اور گفٹ آرڈرز" }, href: "/custom-cake" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Mithai & More", city: "Multan" },
  },
  {
    id: "bakery-05",
    category: "bakery",
    name: "Morning Bun",
    tagline: "Cafe-bakery, cozy and minimal",
    description: "Cozy cafe-bakery with sage and cream, coffee pairing, minimal type and pickup-first ordering.",
    style: ["cozy", "cafe", "minimal"],
    theme: theme({ primary: "#4f6f52", primaryFg: "#fff", secondary: "#2f3e30", accent: "#e8c07d", accentFg: "#2f3e30", bg: "#fbfaf6", fg: "#2f3e30", muted: "#f0efe8", mutedFg: "#6f776f", border: "#e3e2d8", heading: "DM Serif Display", body: "DM Sans", radius: "lg", dark: "#2f3e30" }),
    brief: {
      header: "Cream header, serif logo, sage nav, 'Order for pickup'.",
      hero: "Cozy cafe photo, serif headline, 'Order ahead, skip the queue' CTA.",
      signature: "Featured menu as coffee-pairing cards; hours and location block styled as a cafe sign.",
      layout: "Minimal, cozy, sage/cream.",
    },
    defaultSettings: { restaurant: { acceptingOrders: true, delivery: true, pickup: true, dineIn: true, reservations: false, minDeliveryOrder: 600, defaultDeliveryFee: 120, prepTimeMins: 20, soundAlerts: true } },
    // the signature coffee-pairing menu (with its Add buttons) follows the "Order ahead" hero, then how ordering
    // works; custom cakes come after (the pack put them first, ahead of the cafe's own bakes)
    order: ["hero", "featuredMenu", "process", "customCake", "about", "gallery", "deliveryAreas", "hours", "testimonials", "faq", "cta", "footer", "seo"],
    overrides: {
      // cafe copy and the brief's "Order ahead, skip the queue" CTA; a coffee badge instead of "Same-day delivery".
      // The pack headline "Cakes, breads and sweet moments" is cake-shop copy and its subtitle repeated the strip and
      // CTA-banner lines ("fresh bakes every morning", "coffee"): a cafe eyebrow and headline instead.
      // The CTA opens the menu on Pickup (?type=pickup), also for a visitor whose cart was set to Delivery.
      hero: {
        eyebrow: { en: "Cafe & bakery", ur: "کیفے اور بیکری" },
        title: { en: "Baked at dawn, brewed to order", ur: "صبح سویرے بیک، آرڈر پر بنی کافی" },
        subtitle: { en: "Croissants, cakes and savoury bakes with a good cup of coffee. Order ahead online and pick up without the wait.", ur: "کروسان، کیک اور نمکین بیکری کے ساتھ ایک اچھا کپ کافی۔ پہلے سے آن لائن آرڈر کریں اور بغیر انتظار کے لے جائیں۔" },
        primaryCta: { label: { en: "Order ahead, skip the queue", ur: "پہلے سے آرڈر کریں، قطار سے بچیں" }, href: "/menu?type=pickup" },
        badges: [{ text: { en: "Freshly brewed coffee", ur: "تازہ بنی کافی" }, icon: "Coffee" }, { text: { en: "Halal certified", ur: "حلال سرٹیفائیڈ" }, icon: "BadgeCheck" }],
      },
      // the pack's first step talks about pizza "sizes and toppings"; this cafe is pickup-first
      process: {
        steps: [
          { title: { en: "Pick your bakes", ur: "اپنی بیکری آئٹمز چنیں" }, text: { en: "Browse cakes, pastries and breads, and add a coffee if you like.", ur: "کیک، پیسٹری اور بریڈ دیکھیں، اور چاہیں تو ساتھ کافی شامل کریں۔" }, icon: "Croissant" },
          { title: { en: "Choose pickup or delivery", ur: "پک اپ یا ڈیلیوری چنیں" }, text: { en: "Pick a time to collect, or enter your area for delivery.", ur: "لینے کا وقت چنیں، یا ڈیلیوری کے لیے اپنا علاقہ درج کریں۔" }, icon: "ShoppingBag" },
          { title: { en: "Skip the queue", ur: "قطار سے بچیں" }, text: { en: "Your order is packed and waiting. Pay cash at the counter or on delivery.", ur: "آپ کا آرڈر پیک ہو کر تیار ملے گا۔ کاؤنٹر پر یا ڈیلیوری پر نقد ادائیگی کریں۔" }, icon: "Coffee" },
        ],
      },
      // real cafe-bakery story instead of the "Tell your story…" placeholder
      about: {
        title: { en: "A neighbourhood cafe-bakery", ur: "محلے کی کیفے بیکری" },
        body: {
          en: "We open early, bake small batches through the morning and brew every cup to order. Croissants, sourdough, cakes and a good flat white: the kind of place you stop at on the way to work, or stay a while on weekends.",
          ur: "ہم صبح سویرے کھلتے ہیں، صبح بھر تھوڑی تھوڑی مقدار میں تازہ بیک کرتے ہیں اور ہر کپ آرڈر پر بناتے ہیں۔ کروسان، سار ڈو، کیک اور اچھی کافی: ایسی جگہ جہاں کام پر جاتے ہوئے رکیں، یا ویک اینڈ پر کچھ دیر بیٹھیں۔",
        },
        // pinned: the topic fill gave this cafe story a "Happy birthday 40" cake; a cafe counter with a barista instead
        image: "https://images.unsplash.com/photo-1453614512568-c4024d13c247?w=1600&q=80&auto=format&fit=crop",
      },
      // the pack's "Hungry? … Delivery in 30-45 minutes" reads as fast food on a pickup-first cafe
      cta: {
        title: { en: "Coffee and a fresh bake, ready when you arrive", ur: "کافی اور تازہ بیکری، آپ کے پہنچنے پر تیار" },
        text: { en: "Order ahead online and skip the queue, or WhatsApp us your order.", ur: "پہلے سے آن لائن آرڈر کریں اور قطار سے بچیں، یا واٹس ایپ پر آرڈر بھیجیں۔" },
        cta: { label: { en: "Order for pickup", ur: "پک اپ آرڈر کریں" }, href: "/menu?type=pickup" },
        // pinned: the topic fill gave this coffee banner a red-velvet slice; a latte among green plants matches the sage brand
        image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=1600&q=80&auto=format&fit=crop",
      },
      // food footer: add Menu and Custom cakes, and "/#about" so the About link also works from /menu and /contact
      footer: {
        about: { en: "A cozy cafe-bakery: fresh bakes every morning, coffee made to order and pickup without the wait.", ur: "ایک پرسکون کیفے بیکری: ہر صبح تازہ بیکری، آرڈر پر بنی کافی اور بغیر انتظار کے پک اپ۔" },
        columns: [
          {
            title: { en: "Quick links", ur: "فوری لنکس" },
            links: [
              { label: { en: "Home", ur: "ہوم" }, href: "/" },
              { label: { en: "Menu", ur: "مینیو" }, href: "/menu" },
              { label: { en: "Custom cakes", ur: "کسٹم کیک" }, href: "/custom-cake" },
              { label: { en: "About", ur: "ہمارے بارے میں" }, href: "/#about" },
              { label: { en: "Contact", ur: "رابطہ" }, href: "/contact" },
            ],
          },
        ],
      },
    },
    demo: { name: "Morning Bun", city: "Islamabad" },
  },
];
