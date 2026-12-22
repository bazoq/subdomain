/**
 * pizza-08 "Desi Tandoor Pizza" (#908)
 * Desi flavours, spicy & vibrant: saffron header framed by truck-art pattern borders with a
 * green order button and WhatsApp, chilli-badged hero with spice chips, deals as truck-art
 * cards with bright borders and ribbons, and Urdu-friendly testimonials.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Flame, MapPin, MessageCircle, Phone, Pizza, Timer } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, hoursSection } from "@/templates/shared/sections";
import { dealsSection, deliveryAreasSection, featuredMenuSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat } from "@/templates/ui";
import { ls, t, ui } from "@/lib/i18n";
import { cn, formatPKR, whatsappLink } from "@/lib/utils";
import { gridSizes } from "@/lib/responsive-image";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, GalleryBlock, HoursTable, ProcessBlock, SiteFooter, SiteHeader, TestimonialsBlock } from "@/modules/shared/ui";
import { formatPhone, sitePlace } from "@/modules/shared/ui/contact-info";
import { OpenBadge } from "@/modules/restaurant/ui";
import { OrderProvider, CartBar, CartDrawer, CartCountLink, MenuItemCard } from "@/modules/restaurant/ui/islands";
import { toRestaurantCtx } from "@/modules/restaurant/types";
import { rs } from "@/modules/restaurant/strings";
import { getDeliveryZones, getFeaturedItems } from "@/modules/restaurant/queries";

const L = {
  freeDelivery: ls("Free delivery", "مفت ڈیلیوری"),
  spiceLevel: ls("Spice level", "مصالحے کا لیول"),
  desiTaste: ls("Desi taste", "دیسی ذائقہ"),
  spice: [ls("Mild", "ہلکا"), ls("Medium", "درمیانہ"), ls("Full chilli", "پوری مرچ")],
  // the menu has no spice option: the level goes in the item's special instructions or the checkout notes
  spiceHint: ls("Tell us your level in the order notes.", "اپنی پسند کا لیول آرڈر نوٹس میں لکھ دیں۔"),
  // deals are section copy, not menu items: they are ordered over WhatsApp with a prefilled message (as on pizza-01..06)
  dealOrder: ls("Order on WhatsApp", "واٹس ایپ پر آرڈر کریں"),
  dealMsg: ls("Hi {shop}! I would like to order the {deal} ({price}).", "السلام علیکم {shop}! مجھے {deal} ({price}) آرڈر کرنی ہے۔"),
  dealSuffix: ls("deal", "ڈیل"),
  newTab: ls("(opens in a new tab)", "(نئے ٹیب میں کھلے گا)"),
};

/* "Family Feast" → "Family Feast deal"; titles that already say deal / ڈیل are kept as they are. */
function dealPhrase(title: string, lang: TemplatePageProps["ctx"]["lang"]) {
  return /\bdeal\b|ڈیل/i.test(title) ? title : `${title} ${t(L.dealSuffix, lang)}`;
}

/* Header fixes:
 * - brief: green order button. The unlayered `.t-btn-primary` background beat the plain utilities, so "Order Now"
 *   was plain white text on saffron; the green is forced with `!` (also on the drawer CTA).
 * - the active nav link used text-t-primary (saffron) on the saffron bar and vanished, leaving a hole in the nav;
 *   it is now white on a darkened pill with a yellow underline.
 * - the unlayered `.t-btn{display:inline-flex}` beat the shared `hidden md:inline-flex`, so "Order Now" leaked onto
 *   phones, wrapped onto 2 lines and cut the brand to "DESI TAN…"; it is re-hidden below md (the drawer keeps it).
 * - brand, nav links and the CTA never shrink or wrap.
 * - the closed mobile drawer's shadow-2xl bled a grey band onto the right edge of every phone screen. */
const HEADER_CLS = cn(
  "bg-t-primary text-t-primary-fg [&_.t-btn-primary]:bg-t-secondary! [&_.t-btn-primary]:text-t-secondary-fg! [&_.t-btn-primary]:border-transparent!",
  // phones: the full uppercase brand + cart + menu button were 3px wider than 390 in Urdu, so the brand drops to text-lg there
  "[&_a>span.font-heading]:uppercase [&_a>span.font-heading]:tracking-wide max-sm:[&_a>span.font-heading]:text-lg",
  // active link: white text on a darkened pill with a yellow underline (yellow text on saffron was 2.7:1, and the
  // shared white/10 tint lowered white text below AA)
  "[&>div>nav_a[aria-current=page]]:bg-black/15 [&>div>nav_a[aria-current=page]]:decoration-t-accent [&>div>nav_a]:whitespace-nowrap",
  // phones: the header language toggle made brand + toggle + cart + menu button 12px wider than 390 (sideways
  // scroll on every page); the brand may wrap onto 2 lines below sm and never shrinks from sm up
  "sm:[&>div>a:first-child]:shrink-0 max-sm:[&_a>span.font-heading]:whitespace-normal max-sm:[&_a>span.font-heading]:leading-none",
  "max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap",
  "[&_#mobile-nav[aria-hidden=true]_[role=dialog]]:shadow-none",
);

/* Uppercase + letter-spacing pull Nastaliq apart; Urdu keeps normal case and tracking. */
const RTL_TRACK = "rtl:normal-case rtl:tracking-normal";

/* Centred wrapping rows, so an odd number of cards does not leave an empty column hugging one side. */
const ROW = "flex flex-wrap justify-center";
const THIRD = "w-full sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]";

/* Testimonials: masonry columns split 5 reviews 2/2/1, leaving one short column (the RTL end side looked empty).
 * The shared grid variant is shown as the same centred rows (3 + 2 centred, gap-5); the shared card self-stretches,
 * so the cards in a row stay equal height. */
const TESTIMONIAL_ROWS =
  "[&_.grid]:flex [&_.grid]:flex-wrap [&_.grid]:justify-center [&_.grid>*]:w-full sm:[&_.grid>*]:w-[calc((100%-1.25rem)/2)] lg:[&_.grid>*]:w-[calc((100%-2.5rem)/3)]";

/* Rendered photo widths, so phones get a right-sized Unsplash file (the 1600px hero and 800px deal photos were
 * 5–20x the pixels of their boxes). Hero: full container width below sm, then the `max-w-lg` (512px) frame.
 * Deals: 1 / 2 / 3 columns, gap-7, inside a border-4 card. */
const HERO_SIZES = "(min-width: 544px) 512px, calc(100vw - 32px)";
const DEAL_SIZES = gridSizes({ base: 1, md: 2, lg: 3, gap: 28, gapSm: 28, inset: 8 });

/* ---------- signature: truck-art pattern border ---------- */
function TruckArt({ className, thick }: { className?: string; thick?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(thick ? "h-4" : "h-2.5", "w-full", className)}
      style={{
        backgroundImage: "repeating-linear-gradient(135deg, var(--t-accent) 0 12px, var(--t-primary) 12px 24px, var(--t-secondary) 24px 36px)",
      }}
    />
  );
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const rc = toRestaurantCtx(ctx);
  const lang = ctx.lang;
  const c = ctx.settings.contact;
  const wa = c.whatsapp || c.phone;
  return (
    <OrderProvider host={ctx.host}>
      {/* Righteous ships a single weight: no smeared faux-bold on bold headings */}
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg [font-synthesis:none]">
        <AnnouncementBar ctx={ctx} variant="dark" />
        <TruckArt thick />
        <SiteHeader
          ctx={ctx}
          variant="dark"
          cta={{ label: ui.orderNow, href: "/menu" }}
          className={HEADER_CLS}
          rightSlot={
            <div className="flex items-center gap-2">
              {wa ? (
                <a
                  href={whatsappLink(wa, `${t(ui.orderNow, lang)} — ${ctx.tenant.name}`)}
                  target="_blank"
                  rel="noreferrer"
                  className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--t-radius)] bg-black/15 px-3 py-1.5 text-sm font-bold transition hover:bg-black/25 sm:inline-flex"
                >
                  {/* icon-only at lg (1024), where the Urdu row overflowed by 16px next to the nav */}
                  <MessageCircle className="size-4" aria-hidden="true" /> <span className="lg:max-xl:sr-only">{t(ui.whatsapp, lang)}</span>
                </a>
              ) : null}
              {c.phone ? (
                // only from xl: at md the row (brand, WhatsApp, cart, CTA, menu button) overflowed 768px by ~90px, at lg the nav needs the room
                <a href={`tel:${c.phone}`} dir="ltr" className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-bold xl:inline-flex">
                  <Phone className="size-4" aria-hidden="true" /> {formatPhone(c.phone)}
                </a>
              ) : null}
              {/* icon + count only on phones (the link keeps its aria-label), so the header row fits 320-390px */}
              <CartCountLink
                host={ctx.host}
                label={t(ui.cart, lang)}
                className="shrink-0 whitespace-nowrap rounded-[var(--t-radius)] bg-t-accent px-2.5 py-1.5 text-sm font-bold text-t-accent-fg sm:px-3 max-sm:[&>span:not(.absolute)]:sr-only"
              />
            </div>
          }
        />
        <TruckArt />
        <main id="main" className="flex-1">
          {children}
        </main>
        <TruckArt thick />
        {/* no hours table in the footer: home (hours panel) and /contact already show the full week, so it appeared
         * twice on both pages; /menu keeps today's hours in its open badge */}
        <SiteFooter ctx={ctx} variant="dark" showHours={false} />
        <CartBar ctx={rc} className="pe-24 sm:pe-4" />
        <CartDrawer ctx={rc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </OrderProvider>
  );
}

/* ---------- Hero: tandoori heat ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // an emptied badge ({ en: "" }) is truthy: map to labels first and drop the empty ones
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="relative overflow-hidden bg-t-muted">
      <div aria-hidden="true" className="pointer-events-none absolute -end-16 -top-16 size-72 rounded-full bg-t-accent/40 blur-3xl" />
      <Container className="relative grid items-center gap-12 py-14 lg:grid-cols-2 lg:py-20">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className={cn("inline-flex items-center gap-2 rounded-full bg-t-secondary px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-t-secondary-fg", RTL_TRACK)}>
              <Flame className="size-3.5" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* the chilli sits inline at the start of the first line instead of alone on a line above a wrapped title */}
          <h1 className="font-heading mt-5 text-4xl uppercase leading-[1.05] text-t-primary sm:text-5xl lg:text-6xl">
            <Flame className="me-2 inline-block size-9 align-[-0.12em] text-t-accent sm:size-11" aria-hidden="true" />
            {t(h.title, lang)}
          </h1>
          {/* text-pretty: the Urdu subtitle left "کریں۔" alone on its last line at 1440 */}
          <p className="mt-5 max-w-xl text-pretty text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          {/* brief: "Spice level" chips, as a real mild → full-chilli scale (the about copy promises "from mild to full
           * chilli"). Before, the label sat over the delivery/COD trust badges, so "Cash on delivery" read as 2 chillies. */}
          <div className="mt-7">
            <span id="spice-level" className={cn("text-xs font-bold uppercase tracking-[0.2em] text-t-secondary rtl:text-sm", RTL_TRACK)}>
              {t(L.spiceLevel, lang)}
            </span>
            <ul aria-labelledby="spice-level" className="mt-3 flex flex-wrap gap-2">
              {L.spice.map((level, i) => (
                <li key={i} className="inline-flex items-center gap-2 rounded-[var(--t-radius)] border-2 border-t-accent bg-t-bg px-3 py-1.5 text-sm font-bold">
                  {t(level, lang)}
                  <span className="flex gap-0.5 text-t-primary" aria-hidden="true">
                    {Array.from({ length: i + 1 }).map((_, k) => (
                      <Flame key={k} className="size-3.5" />
                    ))}
                  </span>
                </li>
              ))}
            </ul>
            {/* the chips are a scale, not buttons: say where the choice is made, so nobody taps them and waits */}
            <p className="mt-2 text-sm text-t-muted-fg">{t(L.spiceHint, lang)}</p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn bg-t-secondary px-7 text-t-secondary-fg hover:brightness-110" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-primary px-7" />
          </div>
          {/* hero badges (hot & fast delivery, cash on delivery) as a quiet trust row under the CTAs */}
          {badges.length ? (
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-t-muted-fg">
              {badges.map((b, i) => (
                <li key={i} className="inline-flex items-center gap-1.5">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {/* isolated: an English "30-min delivery" otherwise renders as "min delivery-30" in RTL */}
                  <bdi>{b.label}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="relative mx-auto w-full max-w-lg">
          <TruckArt thick className="rounded-t-[var(--t-radius)]" />
          <Img
            src={h.image}
            priority
            sizes={HERO_SIZES}
            crop={4 / 3}
            alt=""
            className="aspect-[4/3] w-full border-x-4 border-t-accent object-cover"
            fallback={<Pizza className="size-16 opacity-25" />}
          />
          <TruckArt thick className="rounded-b-[var(--t-radius)]" />
          <span className="absolute -bottom-5 start-4 inline-flex items-center gap-2 rounded-full bg-t-primary px-4 py-2 text-sm font-bold text-t-primary-fg shadow-lg">
            <Flame className="size-4 text-t-accent" aria-hidden="true" /> {t(L.desiTaste, lang)}
          </span>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Deals: truck-art cards ---------- */
function Deals({ ctx }: TemplatePageProps) {
  const d = section(ctx, dealsSection);
  if (!d || !d.items?.length) return null;
  const lang = ctx.lang;
  const wa = ctx.settings.contact.whatsapp || ctx.settings.contact.phone;
  return (
    <section id="deals" className="scroll-mt-20 py-14 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} className="[&_h2]:uppercase" />
        <ul className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {d.items.map((it, i) => (
            <li key={i} className="overflow-hidden rounded-[var(--t-radius)] border-4 border-t-accent bg-t-bg shadow-md transition hover:-translate-y-1">
              <TruckArt />
              <div className="relative">
                {it.image ? <Img src={it.image} alt={t(it.title, lang)} sizes={DEAL_SIZES} crop={16 / 9} className="aspect-[16/9] w-full object-cover" /> : null}
                {badgeLabel(it.badge, lang) ? (
                  <span className={cn("absolute -start-1 top-4 rounded-e-full bg-t-secondary px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-t-secondary-fg shadow", RTL_TRACK)}>
                    <bdi>{badgeLabel(it.badge, lang)}</bdi>
                  </span>
                ) : null}
              </div>
              <div className="p-5 text-center">
                <h3 className="font-heading text-2xl uppercase text-t-primary">{t(it.title, lang)}</h3>
                <p className="mt-2 text-sm text-t-muted-fg rtl:leading-loose">{t(it.description, lang)}</p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-3">
                  <bdi className="font-heading whitespace-nowrap text-3xl">{formatPKR(it.price, { lang })}</bdi>
                  {/* deals are not menu items, so /menu was a dead end for them (no "Family Feast" to add there): the
                      deal is ordered over WhatsApp with a prefilled message; no WhatsApp/phone set → the menu. The
                      accessible name says which deal, since every card has the same button. */}
                  {wa ? (
                    <a
                      href={whatsappLink(wa, t(L.dealMsg, lang).replace("{shop}", ctx.tenant.name).replace("{deal}", dealPhrase(t(it.title, lang), lang)).replace("{price}", formatPKR(it.price, { lang })))}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${t(L.dealOrder, lang)}: ${t(it.title, lang)} ${t(L.newTab, lang)}`}
                      className="t-btn gap-2 whitespace-nowrap bg-t-secondary px-5 text-sm text-t-secondary-fg hover:brightness-110"
                    >
                      <MessageCircle className="size-4" aria-hidden="true" /> {t(L.dealOrder, lang)}
                    </a>
                  ) : (
                    <Link href="/menu" aria-label={`${t(ui.orderNow, lang)}: ${t(it.title, lang)}`} className="t-btn whitespace-nowrap bg-t-secondary px-5 text-sm text-t-secondary-fg hover:brightness-110">
                      {t(ui.orderNow, lang)}
                    </Link>
                  )}
                </div>
              </div>
              <TruckArt />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured menu ----------
 * The shared FeaturedItems block rendered 3 "full menu" buttons (a header link, a full-width mobile button that the
 * unlayered `.t-btn` also showed on desktop, and the section CTA), ignored the eyebrow, and 2 items left an empty
 * third column. The same MenuItemCard is rendered here in centred rows with one CTA. */
async function FeaturedMenu({ ctx }: TemplatePageProps) {
  const fm = section(ctx, featuredMenuSection);
  if (!fm) return null;
  const items = await getFeaturedItems(ctx.tenant.id, fm.count || 6);
  if (!items.length) return null;
  const lang = ctx.lang;
  const rc = toRestaurantCtx(ctx);
  return (
    <section id="menu" className="scroll-mt-20 bg-t-muted py-14 sm:py-20">
      <Container>
        <SectionHeading eyebrow={fm.eyebrow} title={fm.title} lang={lang} className="[&_h2]:uppercase" />
        <ul className={cn(ROW, "gap-6")}>
          {items.map((item) => (
            <li key={item.id} className={cn(THIRD, "flex [&>*]:w-full [&_h3]:uppercase rtl:[&_h3]:normal-case")}>
              <MenuItemCard item={item} ctx={rc} className="border-2! border-t-accent!" />
            </li>
          ))}
        </ul>
        <div className="mt-10 text-center">
          <CtaButton
            value={fm.cta}
            ctx={ctx}
            className="t-btn whitespace-nowrap bg-t-secondary px-6 text-t-secondary-fg hover:brightness-110"
            icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />}
          />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Delivery areas: pattern-bordered chips ---------- */
async function DeliveryAreas({ ctx }: TemplatePageProps) {
  const d = section(ctx, deliveryAreasSection);
  if (!d) return null;
  const r = ctx.settings.restaurant;
  // checkout offers delivery only with delivery switched on and at least one active zone (placeFoodOrder needs one):
  // without them the old fallback line ("Delivery fee Rs 100 · 30 min") advertised a delivery nobody could order
  if (!r.delivery) return null;
  const zones = await getDeliveryZones(ctx.tenant.id);
  if (!zones.length) return null;
  const lang = ctx.lang;
  // a zone without its own minimum uses the shop-wide one (same rule as the checkout and placeFoodOrder)
  const minFor = (zoneMin: number) => (zoneMin > 0 ? zoneMin : r.minDeliveryOrder);
  return (
    /* Band colours alternate in the default order (gallery bg → delivery muted → hours bg → testimonials muted): before,
     * gallery + delivery and hours + testimonials shared a colour, each pair reading as one band with a ~170px blank gap. */
    <section id="delivery" className="scroll-mt-20 bg-t-muted py-14 sm:py-20">
      <Container>
        <SectionHeading title={d.title} subtitle={d.text} lang={lang} className="[&_h2]:uppercase" />
        <ul className="mx-auto flex max-w-4xl flex-wrap justify-center gap-4">
          {zones.map((z) => (
            // full width on phones: otherwise chips of random widths (a short "DHA", a wrapped "Johar Town") zig-zag down the page
            // Equal-width cards, 2 per row from sm (a lone last card stays centred), each with a fixed 2-line
            // structure: name + fee, then min order + ETA. Before, content-sized chips stacked 2/1/1 at 1440 and
            // wrapped at random points on phones ("Rs 500" alone on a second line under some zones only).
            <li key={z.id} className="w-full overflow-hidden rounded-[var(--t-radius)] border-2 border-t-secondary bg-t-bg sm:w-[calc((100%-1rem)/2)]">
              <TruckArt />
              <div className="px-4 py-3 text-sm">
                <div className="flex items-center gap-2">
                  <MapPin className="size-4 shrink-0 text-t-primary" aria-hidden="true" />
                  <span className="min-w-0 flex-1 font-bold uppercase">{t(z.name, ctx.lang)}</span>
                  <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold", z.fee === 0 ? "bg-t-secondary text-t-secondary-fg" : "bg-t-accent text-t-accent-fg")}>
                    {z.fee === 0 ? t(L.freeDelivery, lang) : <bdi>{formatPKR(z.fee, { lang })}</bdi>}
                  </span>
                </div>
                {minFor(z.minOrder) > 0 || z.etaMins ? (
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 ps-6 text-xs text-t-muted-fg">
                    {minFor(z.minOrder) > 0 ? (
                      <span>
                        {t(rs.minOrder, lang)} <bdi>{formatPKR(minFor(z.minOrder), { lang })}</bdi>
                      </span>
                    ) : null}
                    {z.etaMins ? (
                      <span className="inline-flex items-center gap-1">
                        <Timer className="size-3" aria-hidden="true" /> {z.etaMins} {t(rs.mins, lang)}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Hours: pattern-framed panel ---------- */
function Hours({ ctx }: TemplatePageProps) {
  const hs = section(ctx, hoursSection);
  if (!hs) return null;
  const lang = ctx.lang;
  const c = ctx.settings.contact;
  return (
    <section id="hours" className="scroll-mt-20 py-14 sm:py-20">
      <Container>
        <div className="mx-auto max-w-3xl overflow-hidden rounded-[var(--t-radius)] border border-t-accent/40 bg-t-bg shadow-md">
          <TruckArt thick />
          <div className="grid gap-8 p-6 sm:grid-cols-2 sm:p-9">
            <div>
              <h2 className={cn("font-heading text-3xl uppercase text-t-primary", RTL_TRACK)}>{t(hs.title, lang)}</h2>
              <OpenBadge ctx={ctx} className="mt-4" />
              {c.phone ? (
                <a href={`tel:${c.phone}`} dir="ltr" className="font-heading mt-5 inline-flex items-center gap-2 text-2xl text-t-secondary">
                  <Phone className="size-5" aria-hidden="true" /> {formatPhone(c.phone)}
                </a>
              ) : null}
              {c.address ? (
                <p className="mt-3 flex items-start gap-2 text-sm text-t-muted-fg">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-t-primary" aria-hidden="true" />
                  <bdi>{sitePlace(ctx).full}</bdi>
                </p>
              ) : null}
            </div>
            <HoursTable ctx={ctx} showStatus={false} />
          </div>
          <TruckArt thick />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  const urdu = ctx.lang === "ur";
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        deals: () => <Deals ctx={ctx} />,
        featuredMenu: () => <FeaturedMenu ctx={ctx} />,
        process: () => (
          <ProcessBlock ctx={ctx} variant="steps" className="[&_h2]:uppercase [&_ol>li_span:first-child]:bg-t-accent [&_ol>li_span:first-child]:text-t-accent-fg" />
        ),
        about: () => <AboutBlock ctx={ctx} variant="split" className="scroll-mt-20 bg-t-muted [&_h2]:uppercase [&_img]:border-4 [&_img]:border-t-accent" />,
        // 4 columns: the 8 demo photos fill 2 rows instead of leaving a half-empty third row
        gallery: () => <GalleryBlock ctx={ctx} variant="grid" columns={4} className="[&_button]:border-4 [&_button]:border-t-accent [&_h2]:uppercase" />,
        deliveryAreas: () => <DeliveryAreas ctx={ctx} />,
        hours: () => <Hours ctx={ctx} />,
        testimonials: () => (
          <TestimonialsBlock
            ctx={ctx}
            variant="grid"
            columns={3}
            className={cn("bg-t-muted [&_h2]:uppercase [&_p]:leading-loose", TESTIMONIAL_ROWS, urdu && "[&_p]:font-urdu [&_p]:text-lg")}
          />
        ),
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className={cn("[&_h2]:uppercase", urdu && "[&_p]:font-urdu [&_p]:leading-loose")} />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" className="[&_h2]:uppercase" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
