/**
 * pizza-06 "Family Feast" (#906)
 * Friendly family deals in blue & yellow: navy header with a rounded yellow order button,
 * a combo photo collage hero with a big "from" price badge, deals as wide horizontal combo
 * cards with serving chips, list-style menu preview and a party-orders CTA banner.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, MapPin, MessageCircle, PartyPopper, Phone, Pizza, Tag, Timer, Users } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { ctaSection, heroSection, hoursSection } from "@/templates/shared/sections";
import { dealsSection, deliveryAreasSection, featuredMenuSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat, whatsappNumber } from "@/templates/ui";
import { ls, t, ui } from "@/lib/i18n";
import { cn, formatPKR, whatsappLink } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, GalleryBlock, HoursTable, ProcessBlock, SiteFooter, SiteHeader, TestimonialsBlock } from "@/modules/shared/ui";
import { formatPhone, sitePlace } from "@/modules/shared/ui/contact-info";
import { OpenBadge } from "@/modules/restaurant/ui";
import { OrderProvider, CartBar, CartDrawer, CartCountLink, MenuItemCard } from "@/modules/restaurant/ui/islands";
import { toRestaurantCtx } from "@/modules/restaurant/types";
import { rs } from "@/modules/restaurant/strings";
import { getDeliveryZones, getFeaturedItems } from "@/modules/restaurant/queries";

const L = {
  freeDelivery: ls("Free delivery", "مفت ڈیلیوری"),
  dealsFrom: ls("Deals from", "ڈیلز شروع"),
  bulkOrders: ls("Party & bulk orders", "پارٹی اور بلک آرڈرز"),
  partyNote: ls(
    "Birthdays, office lunches and big family dinners: message us a day ahead and we will put a deal together.",
    "سالگرہ، دفتر کا لنچ یا بڑی فیملی دعوت؟ ایک دن پہلے میسج کریں، ہم آپ کے لیے ڈیل تیار کر دیں گے۔",
  ),
  // prefilled WhatsApp messages: deals are not menu items, so the deal button opens a chat that names it
  dealMsg: ls("Hi! I would like to order the {deal} ({price}).", "السلام علیکم! مجھے {deal} ({price}) آرڈر کرنی ہے۔"),
  // says where it goes: the header "Order now" opens /menu, this one a WhatsApp chat in a new tab
  dealOrder: ls("Order on WhatsApp", "واٹس ایپ پر آرڈر کریں"),
  newTab: ls("(opens in a new tab)", "(نئے ٹیب میں کھلے گا)"),
  dealSuffix: ls("deal", "ڈیل"),
  partyMsg: ls("Hi! I would like to plan a party / bulk order.", "السلام علیکم! مجھے پارٹی / بلک آرڈر کے بارے میں بات کرنی ہے۔"),
};

/* A serving badge ("Serves 4-6" / "4 سے 6 افراد") gets the people icon from the brief; any other badge a tag. */
const isServes = (label: string) => /serves|افراد/i.test(label);

/* True when the home page renders the CTA banner (the brief's party-orders CTA): on, with a title or text. */
const hasCtaBanner = (ctx: TemplatePageProps["ctx"]) => {
  const c = section(ctx, ctaSection);
  return !!c && !!(t(c.title, ctx.lang) || t(c.text, ctx.lang));
};

/* "Family Feast" → "Family Feast deal", but "Student Deal" stays as is (the message read "the Student Deal deal"). */
const dealPhrase = (title: string, lang: TemplatePageProps["ctx"]["lang"]) =>
  /\bdeal\b|ڈیل/i.test(title) ? title : `${title} ${t(L.dealSuffix, lang)}`;

/* Header:
 * - brief: rounded *yellow* order button (header and drawer CTA). `.t-btn` is layered now, so plain utilities win.
 * - the active nav link is yellow on the navy bar (the shared dark bar adds the underline).
 * - brand, nav links and the CTA never shrink or wrap ("ہمارے بارے میں" and the Urdu CTA wrapped at lg).
 * The old `max-md:…:hidden!` (CTA leaking onto phones) and closed-drawer `shadow-none` workarounds are gone: the
 * shared header hides the CTA below md and only shadows the open drawer. */
const HEADER_CLS = cn(
  "[&_.t-btn-primary]:rounded-full [&_.t-btn-primary]:bg-t-accent [&_.t-btn-primary]:text-t-accent-fg [&_nav_a]:rounded-full",
  "[&>div>nav_a[aria-current=page]]:text-t-accent [&>div>nav_a]:whitespace-nowrap [&>div>a:first-child]:shrink-0",
  "[&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap",
);

/* `sizes` for the Unsplash srcset (see Img): the collage is the right grid column from lg (max 584px), capped at
 * max-w-xl (576px) below lg, and the container width on small phones; the 3 tiles share that width with 2 gap-3s. */
const HERO_SIZES = "(min-width: 1280px) 584px, (min-width: 1024px) calc(50vw - 56px), (min-width: 608px) 576px, calc(100vw - 32px)";
const TILE_SIZES = "(min-width: 1280px) 187px, (min-width: 1024px) calc((50vw - 80px) / 3), (min-width: 608px) 184px, calc((100vw - 56px) / 3)";
// deal photo: 14rem column from lg, 10rem from sm, full card width on phones (container 32 + card padding/border 36)
const DEAL_SIZES = "(min-width: 1024px) 224px, (min-width: 640px) 160px, calc(100vw - 68px)";

/* Centred wrapping rows, so an odd number of cards does not leave an empty column hugging one side. */
const ROW = "flex flex-wrap justify-center";
// two list cards per row only from lg: at md they squeezed the text and cut descriptions to "creamy fajita…"
const HALF = "w-full lg:w-[calc((100%-1.25rem)/2)]";
const QUARTER = "w-full sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-3.75rem)/4)]";

/* Uppercase + letter-spacing pull Nastaliq apart; Urdu keeps normal case and tracking. */
const RTL_TRACK = "rtl:normal-case rtl:tracking-normal";

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const rc = toRestaurantCtx(ctx);
  const lang = ctx.lang;
  const phone = ctx.settings.contact.phone;
  return (
    <OrderProvider host={ctx.host}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="accent" />
        <SiteHeader
          ctx={ctx}
          variant="dark"
          cta={{ label: ui.orderNow, href: "/menu" }}
          className={HEADER_CLS}
          rightSlot={
            <div className="flex items-center gap-2">
              {phone ? (
                // md while the nav is hidden, then again from xl (at lg the nav needs the room)
                <a
                  href={`tel:${phone}`}
                  dir="ltr"
                  className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-t-dark-fg/10 px-3 py-1.5 text-sm font-bold md:inline-flex lg:hidden xl:inline-flex"
                >
                  <Phone className="size-4 text-t-accent" aria-hidden="true" /> {formatPhone(phone)}
                </a>
              ) : null}
              {/* below 380px the "Cart" word goes (the link keeps its aria-label "Cart, N items"): at 360 the bar was
                  5px wider than the screen in English and scrolled sideways */}
              <CartCountLink
                host={ctx.host}
                label={t(ui.cart, lang)}
                className="shrink-0 whitespace-nowrap rounded-full bg-t-dark-fg/10 px-3 py-1.5 text-sm font-bold hover:bg-t-dark-fg/20 max-[379px]:px-2 max-[379px]:[&>span:not([aria-hidden])]:hidden"
              />
            </div>
          }
        />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="dark" showHours />
        {/* not on checkout, where it covered the order summary and duplicated "Place order" */}
        <CartBar ctx={rc} className="pe-24 sm:pe-4" />
        <CartDrawer ctx={rc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </OrderProvider>
  );
}

/* ---------- Hero: combo collage + big price badge ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const deals = section(ctx, dealsSection);
  const prices = (deals?.items ?? []).map((it) => it.price).filter((p) => p > 0);
  const lowest = prices.length ? Math.min(...prices) : 0;
  const extra = (h.slides ?? []).slice(0, 2);
  // an emptied badge ({ en: "" }) is truthy: map to labels first and drop the empty ones
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  // The party tile looked like a button but did nothing: it now jumps to the party CTA banner (the brief's party
  // orders CTA, id "cta") when that section is on; otherwise it stays a plain label.
  const partyHref = hasCtaBanner(ctx) ? "#cta" : null;
  const tileCls = "flex aspect-square flex-col items-center justify-center gap-2 rounded-[var(--t-radius)] bg-t-primary p-3 text-center text-t-primary-fg";
  const tileBody = (
    <>
      <Users className="size-8 sm:size-10" aria-hidden="true" />
      <span className="font-heading text-sm leading-tight sm:text-base">{t(L.bulkOrders, lang)}</span>
    </>
  );
  return (
    <section className="relative overflow-hidden bg-t-muted">
      <Container className="grid items-center gap-12 py-14 lg:grid-cols-2 lg:py-20">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className={cn("inline-flex rounded-full bg-t-accent px-4 py-1.5 text-xs font-extrabold uppercase tracking-widest text-t-accent-fg", RTL_TRACK)}>
              {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-5 text-balance text-4xl font-bold leading-[1.05] text-t-primary sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary rounded-full px-7" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn rounded-full bg-t-accent px-7 text-t-accent-fg hover:brightness-95" />
          </div>
          {badges.length ? (
            <ul className="mt-9 flex flex-wrap gap-2">
              {badges.map((b, i) => (
                <li key={i} className="inline-flex items-center gap-2 rounded-full border-2 border-t-primary/20 bg-t-bg px-4 py-2 text-sm font-bold">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {/* isolated so an English "30-min delivery" does not become "min delivery-30" in RTL */}
                  <bdi>{b.label}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {/* capped below lg: at tablet width the full-width collage was ~700px tall and pushed the deals off-screen */}
        <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
          <div className="grid grid-cols-3 gap-3">
            <Img src={h.image} priority sizes={HERO_SIZES} crop={16 / 10} alt="" className="col-span-3 aspect-[16/10] w-full rounded-[var(--t-radius)] object-cover shadow-lg" fallback={<Pizza className="size-16 opacity-25" />} />
            {extra.map((src, i) => (
              <Img key={i} src={src} sizes={TILE_SIZES} crop={1} alt="" className="aspect-square w-full rounded-[var(--t-radius)] object-cover shadow" />
            ))}
            {/* was a bare icon on a blue square; it now says what it stands for */}
            {extra.length ? (
              partyHref ? (
                <a href={partyHref} className={cn(tileCls, "transition hover:brightness-110")}>
                  {tileBody}
                </a>
              ) : (
                <div className={tileCls}>{tileBody}</div>
              )
            ) : null}
          </div>
          {lowest > 0 ? (
            <span className="absolute -bottom-6 -start-3 flex size-28 flex-col items-center justify-center rounded-full bg-t-accent text-center text-t-accent-fg shadow-xl sm:-start-6 sm:size-32">
              <span className={cn("text-[10px] font-extrabold uppercase tracking-widest rtl:text-xs", RTL_TRACK)}>{t(L.dealsFrom, lang)}</span>
              <bdi className="font-heading whitespace-nowrap text-xl font-bold leading-tight sm:text-2xl rtl:text-lg rtl:sm:text-xl">{formatPKR(lowest, { lang })}</bdi>
            </span>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Deals: wide combo cards with serving chips ---------- */
function Deals({ ctx }: TemplatePageProps) {
  const d = section(ctx, dealsSection);
  if (!d || !d.items?.length) return null;
  const lang = ctx.lang;
  const wa = whatsappNumber(ctx);
  return (
    <section id="deals" className="scroll-mt-20 py-14 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} />
        {/* narrower list: at 1440 a wide empty gap opened between the combo text and its price */}
        <ul className="mx-auto max-w-5xl space-y-5">
          {d.items.map((it, i) => {
            const badge = badgeLabel(it.badge, lang);
            const BadgeIcon = isServes(badge) ? Users : Tag;
            const price = formatPKR(it.price, { lang });
            return (
              <li key={i} className="grid gap-5 overflow-hidden rounded-[var(--t-radius)] border-2 border-t-muted bg-t-bg p-4 shadow-sm transition hover:border-t-primary/30 sm:grid-cols-[10rem_1fr] sm:items-center sm:p-5 lg:grid-cols-[14rem_1fr_auto]">
                {/* square crop: exact from sm; on phones the 4:3 box crops it like object-cover would */}
                <Img src={it.image} sizes={DEAL_SIZES} crop={1} alt={t(it.title, lang)} className="aspect-[4/3] w-full rounded-[var(--t-radius)] object-cover sm:aspect-square" fallback={<Pizza className="size-10 opacity-25" />} />
                <div>
                  <h3 className="font-heading text-2xl font-bold text-t-primary sm:text-3xl">{t(it.title, lang)}</h3>
                  <p className="mt-2 text-t-muted-fg">{t(it.description, lang)}</p>
                  {badge ? (
                    <span className={cn("mt-3 inline-flex items-center gap-1.5 rounded-full bg-t-accent px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-t-accent-fg", RTL_TRACK)}>
                      <BadgeIcon className="size-3.5" aria-hidden="true" /> <bdi>{badge}</bdi>
                    </span>
                  ) : null}
                </div>
                {/* below lg a full-width footer row (as a third column it squeezed the combo text to 2-3 words a line at
                    640); from lg the right-hand column. Phones: the price, then a full-width button. "Order on WhatsApp"
                    no longer fits next to the price at 360-390, and a wrapping row left the button hanging at the start. */}
                <div className="flex flex-col items-stretch gap-3 sm:col-span-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-4 sm:border-t-2 sm:border-t-muted sm:pt-4 lg:col-span-1 lg:flex-col lg:flex-nowrap lg:items-end lg:border-0 lg:pt-0">
                  <bdi className="font-heading whitespace-nowrap text-3xl font-bold text-t-fg sm:text-4xl">{price}</bdi>
                  {/* deals are not menu items: /menu was a dead end for them, so the deal is ordered over WhatsApp */}
                  {wa ? (
                    <a
                      href={whatsappLink(wa, t(L.dealMsg, lang).replace("{deal}", dealPhrase(t(it.title, lang), lang)).replace("{price}", price))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="t-btn t-btn-primary shrink-0 whitespace-nowrap rounded-full px-6"
                    >
                      <MessageCircle className="size-4" aria-hidden="true" /> {t(L.dealOrder, lang)}
                      <span className="sr-only"> {t(L.newTab, lang)}</span>
                    </a>
                  ) : (
                    <Link href="/menu" className="t-btn t-btn-primary shrink-0 whitespace-nowrap rounded-full px-6">
                      {t(ui.orderNow, lang)}
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured menu (list cards) ----------
 * The shared FeaturedItems block rendered 3 "full menu" buttons (its own "See full menu" link, a full-width
 * "See full menu" that the unlayered `.t-btn` also showed on desktop, and this section's "View full menu"),
 * ignored the section eyebrow and left half a row empty with an odd item count. Same list cards, one CTA. */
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
        <SectionHeading eyebrow={fm.eyebrow} title={fm.title} lang={lang} />
        <ul className={cn(ROW, "gap-5")}>
          {items.map((item) => (
            <li key={item.id} className={cn(HALF, "flex [&>*]:w-full [&_.t-btn]:rounded-full [&_.t-card]:border-2 [&_.t-card]:border-t-bg")}>
              <MenuItemCard item={item} ctx={rc} layout="list" />
            </li>
          ))}
        </ul>
        <div className="mt-10 text-center">
          <CtaButton
            value={fm.cta}
            ctx={ctx}
            className="t-btn t-btn-outline whitespace-nowrap rounded-full px-6 text-t-primary"
            icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />}
          />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Delivery areas: zone cards with big fees ---------- */
async function DeliveryAreas({ ctx }: TemplatePageProps) {
  const d = section(ctx, deliveryAreasSection);
  if (!d) return null;
  const zones = await getDeliveryZones(ctx.tenant.id);
  const lang = ctx.lang;
  const r = ctx.settings.restaurant;
  return (
    <section id="delivery" className="scroll-mt-20 py-14 sm:py-20">
      <Container>
        <SectionHeading title={d.title} subtitle={d.text} lang={lang} />
        {zones.length ? (
          <ul className={cn(ROW, "gap-5")}>
            {zones.map((z) => (
              <li key={z.id} className={cn(QUARTER, "rounded-[var(--t-radius)] bg-t-muted p-5 text-center")}>
                <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-t-primary text-t-primary-fg">
                  <MapPin className="size-5" aria-hidden="true" />
                </span>
                <h3 className="font-heading mt-3 text-xl font-bold">{t(z.name, ctx.lang)}</h3>
                <p className={cn("font-heading mt-2 text-2xl", z.fee === 0 ? "text-t-primary" : "text-t-fg")}>
                  {z.fee === 0 ? t(L.freeDelivery, lang) : <bdi>{formatPKR(z.fee, { lang })}</bdi>}
                </p>
                <p className="mt-1 text-xs font-semibold text-t-muted-fg">
                  {z.minOrder > 0 ? (
                    <>
                      {t(rs.minOrder, lang)} <bdi>{formatPKR(z.minOrder, { lang })}</bdi>
                    </>
                  ) : null}
                  {z.minOrder > 0 && z.etaMins ? " · " : null}
                  {z.etaMins ? `${z.etaMins} ${t(rs.mins, lang)}` : null}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mx-auto flex max-w-lg flex-wrap justify-center gap-3">
            <span className="rounded-full bg-t-muted px-4 py-2 text-sm font-bold">
              {t(ui.deliveryFee, lang)} <bdi>{formatPKR(r.defaultDeliveryFee, { lang })}</bdi>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-t-accent px-4 py-2 text-sm font-bold text-t-accent-fg">
              <Timer className="size-4" aria-hidden="true" /> {r.prepTimeMins} {t(rs.mins, lang)}
            </span>
          </div>
        )}
      </Container>
    </section>
  );
}

/* ---------- Hours: navy panel card ---------- */
function Hours({ ctx }: TemplatePageProps) {
  const hs = section(ctx, hoursSection);
  if (!hs) return null;
  const lang = ctx.lang;
  const c = ctx.settings.contact;
  const wa = whatsappNumber(ctx);
  const partyBanner = hasCtaBanner(ctx);
  const place = sitePlace(ctx);
  return (
    <section id="hours" className="scroll-mt-20 bg-t-muted py-14 sm:py-20">
      <Container>
        <div className="mx-auto max-w-3xl overflow-hidden rounded-[var(--t-radius)] bg-t-bg shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-t-dark px-6 py-5 text-t-dark-fg">
            <h2 className="font-heading text-2xl font-bold sm:text-3xl">{t(hs.title, lang)}</h2>
            {/* light + compact: the closed notice sits on the navy bar next to the title */}
            <OpenBadge ctx={ctx} showHours={false} light compact />
          </div>
          <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-8">
            <HoursTable ctx={ctx} showStatus={false} />
            {/* self-start: stretched to the 7-row table, the card left a ~140px empty gap above the party button */}
            <div className="flex flex-col gap-3 self-start rounded-[var(--t-radius)] bg-t-muted p-5 text-sm">
              {c.phone ? (
                <a href={`tel:${c.phone}`} dir="ltr" className="font-heading flex items-center gap-2 text-2xl text-t-primary rtl:justify-end">
                  <Phone className="size-5" aria-hidden="true" /> {formatPhone(c.phone)}
                </a>
              ) : null}
              {/* opens the address in Google Maps, like the shared contact page does */}
              {c.address ? (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.fullEn || place.full)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-2 text-t-muted-fg underline-offset-4 hover:text-t-fg hover:underline"
                >
                  <MapPin className="mt-0.5 size-4 shrink-0 text-t-primary" aria-hidden="true" />
                  <bdi>{place.full}</bdi>
                  <span className="sr-only"> {t(L.newTab, lang)}</span>
                </a>
              ) : null}
              {/* party orders: only when the page has no party CTA banner below (the same pitch and WhatsApp button
                  showed twice on the home page) */}
              {partyBanner ? null : (
                <>
                  <p className="mt-2 border-t-2 border-t-bg pt-4 leading-6 text-t-muted-fg rtl:leading-7">{t(L.partyNote, lang)}</p>
                  {wa ? (
                    <a
                      href={whatsappLink(wa, t(L.partyMsg, lang))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 self-start whitespace-nowrap rounded-full bg-t-accent px-4 py-2 font-bold text-t-accent-fg hover:brightness-95"
                    >
                      <PartyPopper className="size-4" aria-hidden="true" /> {t(L.bulkOrders, lang)}
                      <span className="sr-only"> {t(L.newTab, lang)}</span>
                    </a>
                  ) : (
                    <p className="inline-flex items-center gap-2 font-bold">
                      <PartyPopper className="size-4 text-t-accent" aria-hidden="true" /> {t(L.bulkOrders, lang)}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        deals: () => <Deals ctx={ctx} />,
        featuredMenu: () => <FeaturedMenu ctx={ctx} />,
        process: () => (
          <ProcessBlock ctx={ctx} variant="steps" className="[&_ol>li_span:first-child]:bg-t-accent [&_ol>li_span:first-child]:text-t-accent-fg" />
        ),
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="scroll-mt-20 bg-t-muted" />,
        gallery: () => <GalleryBlock ctx={ctx} variant="grid" columns={4} />,
        deliveryAreas: () => <DeliveryAreas ctx={ctx} />,
        hours: () => <Hours ctx={ctx} />,
        // masonry: 5 reviews in a 3-column grid left 2 cards hugging one side; it centres a short last row
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="masonry" columns={3} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        // scroll-mt: the hero party tile links here (#cta), below the sticky header
        cta: () => <CtaBlock ctx={ctx} variant="banner" className="scroll-mt-20 [&_.t-btn]:rounded-full" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
