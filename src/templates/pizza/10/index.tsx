/**
 * pizza-10 "Cheesy Cartoon" (#910)
 * Playful cartoon kids-friendly: bubbly yellow header with red pill nav, wobbly CSS blob
 * shapes in the hero, deals as dashed "coupon" cards with a scissors cut line, process as
 * bouncing bubbles and a confetti party-booking CTA.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, MapPin, MessageCircle, PartyPopper, Phone, Pizza, Scissors, Smile, Timer } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { ctaSection, heroSection, hoursSection, processSection } from "@/templates/shared/sections";
import { dealsSection, deliveryAreasSection, featuredMenuSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat, whatsappNumber } from "@/templates/ui";
import { ls, t, ui, type Lang } from "@/lib/i18n";
import { cn, formatPKR, whatsappLink } from "@/lib/utils";
import { gridSizes } from "@/lib/responsive-image";
import { AboutBlock, AnnouncementBar, FaqBlock, GalleryBlock, HoursTable, SiteFooter, SiteHeader, TestimonialsBlock } from "@/modules/shared/ui";
import { formatPhone, sitePlace } from "@/modules/shared/ui/contact-info";
import { OpenBadge } from "@/modules/restaurant/ui";
import { OrderProvider, CartBar, CartDrawer, CartCountLink, MenuItemCard } from "@/modules/restaurant/ui/islands";
import { toRestaurantCtx } from "@/modules/restaurant/types";
import { rs } from "@/modules/restaurant/strings";
import { getDeliveryZones, getFeaturedItems } from "@/modules/restaurant/queries";

const L = {
  freeDelivery: ls("Free delivery", "مفت ڈیلیوری"),
  coupon: ls("Cut out the deal", "ڈیل کاٹ لیں"),
  funTime: ls("Fun time", "مزے کا وقت"),
  // deals are section copy, not menu items: they are ordered over WhatsApp with a prefilled message (pizza-02/04/06)
  dealOrder: ls("Order on WhatsApp", "واٹس ایپ پر آرڈر کریں"),
  dealMsg: ls("Hi {shop}! I would like to order the {deal} ({price}).", "السلام علیکم {shop}! مجھے {deal} ({price}) آرڈر کرنی ہے۔"),
  dealSuffix: ls("deal", "ڈیل"),
  newTab: ls("(opens in a new tab)", "(نئے ٹیب میں کھلے گا)"),
};

/* "Family Feast" → "Family Feast deal"; titles that already say deal / ڈیل are kept as they are. */
function dealPhrase(title: string, lang: Lang) {
  return /\bdeal\b|ڈیل/i.test(title) ? title : `${title} ${t(L.dealSuffix, lang)}`;
}

/* wobbly blob shapes (inline styles: the radii are too irregular for utilities) */
const BLOB_A: React.CSSProperties = { borderRadius: "62% 38% 55% 45% / 52% 58% 42% 48%" };
const BLOB_B: React.CSSProperties = { borderRadius: "44% 56% 38% 62% / 46% 40% 60% 54%" };

/* Header fixes:
 * - the header is opaque yellow;
 * - the unlayered `.t-btn-primary` beat the `[&_.t-btn-primary]:bg-t-accent` override, so the desktop "Order Now" was a
 *   yellow button on the yellow header (it read as plain text); the red pill is forced with `!`.
 * - the unlayered `.t-btn{display:inline-flex}` beat `hidden md:inline-flex`, so "Order Now" leaked onto phones, wrapped
 *   onto 2 lines and cut the brand to "Cheesy C…"; it is re-hidden below md (the drawer keeps its own CTA).
 * - the red pill nav only targets the desktop nav (`>div>nav`), no longer every link inside the mobile drawer.
 * - phones (<sm): the brand is text-lg and may wrap onto 2 tight lines instead of being shrink-0; a shrink-0 brand
 *   pushed the hamburger ~17px off-screen at 320-390px (horizontal scroll, half-hidden menu button). */
const HEADER_CLS = cn(
  "border-b-0 bg-t-primary text-t-fg",
  "[&_.t-btn-primary]:bg-t-accent! [&_.t-btn-primary]:text-t-accent-fg!",
  "max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap",
  "sm:[&>div>a:first-child]:shrink-0 [&_a>span.font-heading]:text-lg sm:[&_a>span.font-heading]:text-2xl xl:[&_a>span.font-heading]:text-3xl",
  // the brand span is `truncate` (overflow hidden): `leading-none` clipped ~2px of Luckiest Guy and cut the dots and
  // tails of the Urdu Nastaliq name ("چیزی" read as "جیزی"); English gets 1.15, Urdu keeps the RTL heading leading (2)
  "max-sm:[&>div>a:first-child>span]:whitespace-normal! max-sm:ltr:[&>div>a:first-child>span]:leading-[1.15]",
  "[&>div>nav]:gap-1.5 [&>div>nav_a]:whitespace-nowrap [&>div>nav_a]:rounded-full [&>div>nav_a]:bg-t-accent [&>div>nav_a]:text-t-accent-fg",
  "[&>div>nav_a:hover]:bg-t-accent [&>div>nav_a:hover]:brightness-110",
  "[&_#mobile-nav[aria-hidden=true]_[role=dialog]]:shadow-none",
);

/* Yellow (primary) text on light surfaces → red accent: eyebrows (unlayered .t-eyebrow, hence `!`), prices and
 * highlights inside <main>, and the active link in the mobile drawer. The dark footer keeps its yellow. */
const LIGHT_TEXT = cn(
  "[&_.t-eyebrow]:text-t-accent! [&>main_.text-t-primary]:text-t-accent",
  "[&_#mobile-nav_nav_a.text-t-primary]:text-t-accent [&>header>div>nav_a.text-t-primary]:ring-2 [&>header>div>nav_a.text-t-primary]:ring-t-bg",
);

/* Footer column titles: Luckiest Guy is already all-caps; the extra letter-spacing and bold smeared it. */
const FOOTER_CLS = "[&_h3.font-heading]:text-lg [&_h3.font-heading]:font-normal [&_h3.font-heading]:tracking-normal";

/* Uppercase + letter-spacing pull Nastaliq apart; Urdu keeps normal case and tracking. */
const RTL_TRACK = "rtl:normal-case rtl:tracking-normal";

/* Luckiest Guy has no lowercase, so "Rs 2,999" rendered as "RS 2,999"; the currency is set in the body face.
 * Urdu pages use the shared Urdu money format ("2,999 روپے", as on the menu cards and cart), the word in the body face. */
function DealPrice({ value, lang }: { value: number; lang: Lang }) {
  const unit = "font-body text-lg font-extrabold";
  if (lang === "ur") {
    const u = /^(-?\S+) (.+)$/.exec(formatPKR(value, { lang }));
    if (!u) return <>{formatPKR(value, { lang })}</>;
    return (
      <>
        {u[1]}
        <span className={cn(unit, "ms-2")}>{u[2]}</span>
      </>
    );
  }
  const m = /^(-?)Rs (.+)$/.exec(formatPKR(value));
  if (!m) return <>{formatPKR(value)}</>;
  return (
    <>
      <span className={cn(unit, "me-1.5 align-[0.4em]")}>Rs</span>
      {m[1]}
      {m[2]}
    </>
  );
}

/* Centred wrapping rows, so 2/4/5 cards do not leave an empty column hugging one side of the grid. */
const THIRD_6 = "w-full sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]";
const THIRD_8 = "w-full md:w-[calc((100%-2rem)/2)] lg:w-[calc((100%-4rem)/3)]";

/* Responsive image widths (without them every phone loaded the 1600px hero and the 800px deal photos):
 * - hero blob: max-w-md (448px) box, full container width below 480px;
 * - deal coupon photo: one THIRD_8 cell (gap-8) minus the coupon's p-6 and border-4 on both sides (56px). */
const HERO_SIZES = "(min-width: 480px) 448px, calc(100vw - 32px)";
const DEAL_SIZES = gridSizes({ base: 1, md: 2, lg: 3, gap: 32, gapSm: 32, inset: 56 });

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const rc = toRestaurantCtx(ctx);
  const lang = ctx.lang;
  const phone = ctx.settings.contact.phone;
  return (
    <OrderProvider host={ctx.host}>
      {/* Luckiest Guy ships one weight: no faux bold. Buttons stay pills although cards use the softer theme radius.
       * The yellow primary is unreadable as text on the cream page (eyebrows, prices, "today" row, active drawer link),
       * so text that would be yellow on a light surface uses the red accent instead. */}
      <div className={cn("flex min-h-screen flex-col bg-t-bg text-t-fg [font-synthesis:none] [&_.t-btn]:rounded-full!", LIGHT_TEXT)}>
        <AnnouncementBar ctx={ctx} variant="accent" />
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={{ label: ui.orderNow, href: "/menu" }}
          className={HEADER_CLS}
          rightSlot={
            <div className="flex shrink-0 items-center gap-2">
              {/* the phone only fits beside the pill nav from xl up */}
              {phone ? (
                <a href={`tel:${phone}`} dir="ltr" className="hidden items-center gap-1.5 whitespace-nowrap rounded-full bg-t-bg px-3 py-1.5 text-sm font-bold xl:inline-flex">
                  <Phone className="size-4 text-t-accent" aria-hidden="true" /> {formatPhone(phone)}
                </a>
              ) : null}
              {/* icon-only on phones (the label stays as aria-label); the count bubble is red, a yellow one vanished on the yellow header;
               the Urdu label is nudged down: Nastaliq sits high in its line box and floated above the bag icon */}
              <CartCountLink
                host={ctx.host}
                label={t(ui.cart, lang)}
                className="whitespace-nowrap rounded-full bg-t-bg px-2.5 py-1.5 text-sm font-bold sm:px-3 max-sm:[&>span:not(.absolute)]:sr-only rtl:[&>span:not(.absolute)]:translate-y-[3px] [&>span.absolute]:bg-t-accent [&>span.absolute]:text-t-accent-fg"
              />
            </div>
          }
        />
        {/* bubbly bottom edge of the header */}
        <div aria-hidden="true" className="relative z-10 -mt-px h-5 w-full bg-t-primary" style={{ borderBottomLeftRadius: "50% 100%", borderBottomRightRadius: "50% 100%" }} />
        {/* main slides under the bubbly edge, so a yellow page hero (/contact) meets the header without a cream crescent */}
        {/* the muted PageHero (/contact) is pulled up the same way, else a cream crescent shows under the curve's corners */}
        <main id="main" className="-mt-5 flex-1 pt-5 [&>section.bg-t-muted:first-child]:-mt-5 [&>section.from-t-primary:first-child]:-mt-5">{children}</main>
        <div aria-hidden="true" className="h-5 w-full bg-t-dark" style={{ borderTopLeftRadius: "50% 100%", borderTopRightRadius: "50% 100%" }} />
        <SiteFooter ctx={ctx} variant="dark" showHours className={FOOTER_CLS} />
        {/* clears the WhatsApp float on phones without wrapping "View order" / the total onto 2 lines; below 380px the
         * middle "View order" label is dropped (the whole bar is the button) */}
        <CartBar ctx={rc} className="pe-20 sm:pe-4 [&>button]:gap-2 [&>button]:px-4 [&>button>span]:whitespace-nowrap max-[379px]:[&>button>span:nth-child(2)]:hidden" />
        <CartDrawer ctx={rc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </OrderProvider>
  );
}

/* ---------- Hero: cartoon blobs ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // an emptied badge ({ en: "" }) is truthy: map to labels first and drop the empty ones
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="relative overflow-hidden pb-14 pt-10 sm:pt-14">
      {/* /25, not /40: the muted subtitle runs over this blob on phones and at 40% fell to ~4.2:1 (below WCAG AA) */}
      <div aria-hidden="true" className="pointer-events-none absolute -start-16 top-10 size-64 bg-t-primary/25" style={BLOB_A} />
      <div aria-hidden="true" className="pointer-events-none absolute -end-10 bottom-4 size-72 bg-t-accent/25" style={BLOB_B} />
      <Container className="relative grid items-center gap-12 lg:grid-cols-2">
        <div className="t-fade-up text-center lg:text-start">
          {t(h.eyebrow, lang) ? (
            <span className={cn("inline-flex items-center gap-2 rounded-full bg-t-accent px-4 py-1.5 text-xs font-extrabold uppercase tracking-widest text-t-accent-fg", RTL_TRACK)}>
              <Smile className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-5 text-balance text-4xl leading-[1.05] text-t-accent sm:text-5xl lg:text-6xl rtl:leading-[1.6]">{t(h.title, lang)}</h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-8 text-t-muted-fg lg:mx-0">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-accent px-7 text-base" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-primary px-7 text-base" />
          </div>
          {badges.length ? (
            <ul className="mt-9 flex flex-wrap justify-center gap-2 lg:justify-start">
              {badges.map((b, i) => (
                <li key={i} className="inline-flex items-center gap-2 rounded-full bg-t-muted px-4 py-2 text-sm font-bold">
                  <span className="text-t-accent [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {/* isolated: an English "30-min delivery" otherwise renders as "min delivery-30" in RTL */}
                  <bdi>{b.label}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="relative mx-auto w-full max-w-md">
          <div aria-hidden="true" className="absolute inset-0 -rotate-6 bg-t-primary" style={BLOB_B} />
          <Img src={h.image} priority sizes={HERO_SIZES} crop={1} alt="" className="relative aspect-square w-full object-cover shadow-xl" style={BLOB_A} fallback={<Pizza className="size-20 text-t-accent/50" />} />
          {/* decorative sticker: screen readers skip it */}
          <span aria-hidden="true" className={cn("absolute -bottom-2 start-2 flex size-24 flex-col items-center justify-center bg-t-accent text-center text-xs font-extrabold uppercase tracking-wider text-t-accent-fg shadow-lg", RTL_TRACK)} style={BLOB_B}>
            <PartyPopper className="mb-1 size-6" /> {t(L.funTime, lang)}
          </span>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Deals: coupon cards ---------- */
function Deals({ ctx }: TemplatePageProps) {
  const d = section(ctx, dealsSection);
  if (!d || !d.items?.length) return null;
  const lang = ctx.lang;
  const wa = whatsappNumber(ctx);
  return (
    <section id="deals" className="scroll-mt-24 bg-t-muted py-14 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={L.coupon} lang={lang} />
        <ul className="flex flex-wrap justify-center gap-8">
          {d.items.map((it, i) => (
            <li key={i} className={cn(THIRD_8, "relative rounded-[2rem] border-4 border-dashed border-t-accent bg-t-bg p-6 text-center shadow-sm")}>
              <Scissors className="absolute -top-4 start-5 size-7 rotate-90 bg-t-bg px-1 text-t-accent" aria-hidden="true" />
              <span aria-hidden="true" className="absolute -start-3.5 top-1/2 size-6 -translate-y-1/2 rounded-full bg-t-muted" />
              <span aria-hidden="true" className="absolute -end-3.5 top-1/2 size-6 -translate-y-1/2 rounded-full bg-t-muted" />
              {it.image ? <Img src={it.image} alt="" sizes={DEAL_SIZES} crop={3 / 2} className="mx-auto mb-4 aspect-[3/2] w-full rounded-[1.5rem] object-cover" /> : null}
              {badgeLabel(it.badge, lang) ? <bdi className={cn("inline-block rounded-full bg-t-primary px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-t-primary-fg", RTL_TRACK)}>{badgeLabel(it.badge, lang)}</bdi> : null}
              <h3 className="font-heading mt-3 text-2xl text-t-accent">{t(it.title, lang)}</h3>
              <p className="mt-2 text-sm leading-6 text-t-muted-fg rtl:leading-8">{t(it.description, lang)}</p>
              <span aria-hidden="true" className="my-4 block border-t-2 border-dashed border-t-border" />
              <bdi className="font-heading block text-4xl">
                <DealPrice value={it.price} lang={lang} />
              </bdi>
              {/* deals are not menu items, so "Order now" → /menu was a dead end: the deal is ordered over WhatsApp with a
                  prefilled message naming it and its price (no WhatsApp/phone set → the menu) */}
              {wa ? (
                <a
                  href={whatsappLink(wa, t(L.dealMsg, lang).replace("{shop}", ctx.tenant.name).replace("{deal}", dealPhrase(t(it.title, lang), lang)).replace("{price}", formatPKR(it.price, { lang })))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="t-btn t-btn-accent mt-5 gap-2 px-6"
                >
                  <MessageCircle className="size-4 shrink-0" aria-hidden="true" /> {t(L.dealOrder, lang)}
                  <span className="sr-only"> {t(L.newTab, lang)}</span>
                </a>
              ) : (
                <Link href="/menu" className="t-btn t-btn-accent mt-5 px-6">
                  {t(ui.orderNow, lang)}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured menu ----------
 * The shared FeaturedItems block rendered its own "See full menu" twice (a header button, plus a full-width one that the
 * unlayered `.t-btn` also showed on desktop) on top of this section's CTA, ignored the eyebrow, and left 2 items beside
 * an empty third column. The same MenuItemCard is rendered here in centred rows with the section heading and one CTA. */
async function FeaturedMenu({ ctx }: TemplatePageProps) {
  const fm = section(ctx, featuredMenuSection);
  if (!fm) return null;
  const items = await getFeaturedItems(ctx.tenant.id, fm.count || 6);
  if (!items.length) return null;
  const lang = ctx.lang;
  const rc = toRestaurantCtx(ctx);
  return (
    <section id="menu" className="scroll-mt-24 py-14 sm:py-20">
      <Container>
        <SectionHeading eyebrow={fm.eyebrow} title={fm.title} lang={lang} />
        <ul className="flex flex-wrap justify-center gap-6">
          {items.map((item) => (
            <li key={item.id} className={cn(THIRD_6, "flex [&>*]:w-full [&_.t-card]:rounded-[2rem]! [&_.t-card]:border-4! [&_.t-card]:border-t-muted! [&_img]:rounded-[1.5rem]")}>
              <MenuItemCard item={item} ctx={rc} layout="cards" />
            </li>
          ))}
        </ul>
        <div className="mt-10 text-center">
          <CtaButton value={fm.cta} ctx={ctx} className="t-btn t-btn-primary whitespace-nowrap px-6" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Process: bouncing bubbles ---------- */
function Process({ ctx }: TemplatePageProps) {
  const p = section(ctx, processSection);
  if (!p || !p.steps?.length) return null;
  const lang = ctx.lang;
  return (
    <section id="process" className="bg-t-muted py-14 sm:py-20">
      <Container>
        <SectionHeading eyebrow={p.eyebrow} title={p.title} lang={lang} />
        <ol className="grid gap-10 sm:grid-cols-3">
          {p.steps.map((s, i) => (
            <li key={i} className={cn("text-center", i % 2 === 1 && "sm:translate-y-8")}>
              <span className="relative mx-auto flex size-28 items-center justify-center bg-t-primary text-t-primary-fg shadow-lg [&_svg]:size-10" style={i % 2 ? BLOB_B : BLOB_A}>
                <span aria-hidden="true">
                  <Icon name={s.icon} />
                </span>
                {/* the <ol> already announces the step number */}
                <span aria-hidden="true" className="absolute -end-1 -top-1 flex size-9 items-center justify-center rounded-full bg-t-accent text-sm font-extrabold text-t-accent-fg">{i + 1}</span>
              </span>
              <h3 className="font-heading mt-5 text-2xl text-t-accent">{t(s.title, lang)}</h3>
              <p className="mt-2 text-sm text-t-muted-fg">{t(s.text, lang)}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

/* ---------- Delivery areas: bubble chips ---------- */
async function DeliveryAreas({ ctx }: TemplatePageProps) {
  const d = section(ctx, deliveryAreasSection);
  if (!d) return null;
  const zones = await getDeliveryZones(ctx.tenant.id);
  const lang = ctx.lang;
  const r = ctx.settings.restaurant;
  return (
    <section id="delivery" className="py-14 sm:py-20">
      <Container>
        <SectionHeading title={d.title} subtitle={d.text} lang={lang} />
        {zones.length ? (
          <ul className="mx-auto flex max-w-4xl flex-wrap justify-center gap-4">
            {zones.map((z) => (
              <li key={z.id} className="flex w-full items-center gap-3 rounded-[2rem] bg-t-muted py-2.5 pe-5 ps-3 text-sm shadow-sm sm:w-auto sm:rounded-full">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-t-accent text-t-accent-fg" aria-hidden="true">
                  <MapPin className="size-4" />
                </span>
                {/* the details wrap as whole pieces on phones instead of breaking "Rs / 100" or "35 / min" */}
                <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="whitespace-nowrap font-extrabold">{t(z.name, ctx.lang)}</span>
                  <span className={cn("whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold", z.fee === 0 ? "bg-t-primary text-t-primary-fg" : "bg-t-bg text-t-muted-fg")}>
                    {z.fee === 0 ? t(L.freeDelivery, lang) : formatPKR(z.fee, { lang })}
                  </span>
                  {z.minOrder > 0 ? (
                    <span className="whitespace-nowrap text-xs text-t-muted-fg">
                      {t(rs.minOrder, lang)} {formatPKR(z.minOrder, { lang })}
                    </span>
                  ) : null}
                  {z.etaMins ? (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-t-muted-fg">
                      <Timer className="size-3" aria-hidden="true" /> {z.etaMins} {t(rs.mins, lang)}
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mx-auto flex max-w-lg flex-wrap justify-center gap-3">
            <span className="rounded-full bg-t-muted px-4 py-2 text-sm font-bold">
              {t(ui.deliveryFee, lang)} {formatPKR(r.defaultDeliveryFee, { lang })}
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

/* ---------- Hours: bubble card ---------- */
function Hours({ ctx }: TemplatePageProps) {
  const hs = section(ctx, hoursSection);
  if (!hs) return null;
  const lang = ctx.lang;
  const c = ctx.settings.contact;
  const place = sitePlace(ctx);
  return (
    <section id="hours" className="bg-t-muted py-14 sm:py-20">
      <Container>
        <div className="mx-auto grid max-w-4xl gap-8 rounded-[2.5rem] bg-t-bg p-6 shadow-sm sm:grid-cols-2 sm:p-10">
          {/* the column ends with an order CTA: beside the 7-row table it otherwise left a tall empty block */}
          <div className="flex flex-col items-start">
            <h2 className="font-heading text-3xl text-t-accent sm:text-4xl">{t(hs.title, lang)}</h2>
            <OpenBadge ctx={ctx} className="mt-4" />
            {c.phone ? (
              <a href={`tel:${c.phone}`} dir="ltr" className="font-heading mt-5 inline-flex items-center gap-2 text-2xl">
                <Phone className="size-5 text-t-accent" aria-hidden="true" /> {formatPhone(c.phone)}
              </a>
            ) : null}
            {/* the address opens Google Maps, like the contact page's address row */}
            {place.full ? (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.fullEn || place.full)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 flex items-start gap-2 text-sm text-t-muted-fg underline-offset-4 hover:text-t-fg hover:underline"
              >
                <MapPin className="mt-0.5 size-4 shrink-0 text-t-accent" aria-hidden="true" />
                <bdi>{place.full}</bdi>
              </a>
            ) : null}
            <Link href="/menu" className="t-btn t-btn-accent mt-6 px-6 sm:mt-auto">
              {t(ui.orderNow, lang)} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
          <div className="rounded-[2rem] bg-t-muted p-5">
            <HoursTable ctx={ctx} showStatus={false} />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- CTA: confetti party booking ---------- */
function PartyCta({ ctx }: TemplatePageProps) {
  const c = section(ctx, ctaSection);
  if (!c) return null;
  const lang = ctx.lang;
  const title = t(c.title, lang);
  const text = t(c.text, lang);
  if (!title && !text) return null;
  return (
    <section id="cta" className="py-14 sm:py-20">
      <Container>
        <div className="relative overflow-hidden rounded-[2.5rem] bg-t-accent px-6 py-12 text-center text-t-accent-fg sm:px-12">
          <span aria-hidden="true" className="absolute -start-8 -top-8 size-32 bg-t-primary/40" style={BLOB_A} />
          {/* smaller on phones: the full-size blob ran behind the edge of the centred "Book a party" button */}
          <span aria-hidden="true" className="absolute -bottom-10 -end-6 size-28 bg-t-primary/30 sm:size-40" style={BLOB_B} />
          <div className="relative">
            <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-t-primary text-t-primary-fg" aria-hidden="true">
              <PartyPopper className="size-8" />
            </span>
            <h2 className="font-heading mt-5 text-3xl sm:text-4xl rtl:leading-[1.6]">{title}</h2>
            {/* full white, no opacity-90: the 90% cream on the red band measured 4.28:1 (below AA); white is 4.98:1 */}
            {text ? <p className="mx-auto mt-4 max-w-xl text-lg">{text}</p> : null}
            <div className="mt-8">
              <CtaButton value={c.cta} ctx={ctx} className="t-btn bg-t-primary px-8 text-base text-t-primary-fg hover:brightness-105" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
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
        process: () => <Process ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="[&_img]:rounded-[2.5rem]" />,
        // 8 photos in a 3-column masonry left one column ~300px short; a 4-column grid gives even rows
        gallery: () => <GalleryBlock ctx={ctx} variant="grid" columns={4} className="bg-t-muted [&_button]:rounded-[2rem]" />,
        deliveryAreas: () => <DeliveryAreas ctx={ctx} />,
        hours: () => <Hours ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        cta: () => <PartyCta ctx={ctx} />,
      })}
      {/* no "Hungry? Call us <phone> · Order now" strip here any more: it repeated the phone (hours card, footer) and
          the order CTA right above the footer, which shows both again */}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
