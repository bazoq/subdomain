/**
 * pizza-02 "Brick Oven" (#902)
 * Artisan wood-fired pizzeria, dark & rustic: transparent serif header over a full-screen
 * oven-fire hero, ember-orange CTAs, deals as ember-numbered rows, featured menu as large
 * image cards with the price on an ember badge, about as a "wood-fired since" timeline,
 * wood-grain dividers and square corners.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Clock, Flame, MapPin, MessageCircle, Phone, Pizza, Plus, Timer, Utensils } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { aboutSection, heroSection, hoursSection } from "@/templates/shared/sections";
import { dealsSection, deliveryAreasSection, featuredMenuSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, RichText, SectionHeading, WhatsAppFloat, whatsappNumber } from "@/templates/ui";
import { ls, t, ui } from "@/lib/i18n";
import { cn, formatPKR, whatsappLink } from "@/lib/utils";
import { gridSizes } from "@/lib/responsive-image";
import { AnnouncementBar, CtaBlock, FaqBlock, GalleryBlock, HoursTable, ProcessBlock, SiteFooter, SiteHeader, TestimonialsBlock } from "@/modules/shared/ui";
import { formatPhone, sitePlace } from "@/modules/shared/ui/contact-info";
import { OpenBadge } from "@/modules/restaurant/ui";
import { OrderProvider, CartBar, CartDrawer, CartCountLink } from "@/modules/restaurant/ui/islands";
import { TagBadges } from "@/modules/restaurant/ui/tag-badges";
import { itemStartingPrice, toRestaurantCtx } from "@/modules/restaurant/types";
import { rs } from "@/modules/restaurant/strings";
import { getDeliveryZones, getFeaturedItems } from "@/modules/restaurant/queries";
import { getGallery, getTestimonials } from "@/modules/shared/queries";

const L = {
  freeDelivery: ls("Free delivery", "مفت ڈیلیوری"),
  woodFired: ls("Wood-fired", "لکڑی کے تندور سے"),
  ourStory: ls("Our story", "ہماری کہانی"),
  visitUs: ls("Visit us", "ہم سے ملیں"),
  deliveryZones: ls("Delivery zones", "ڈیلیوری زونز"),
  // deals are section copy, not menu items: they are ordered over WhatsApp with a prefilled message
  dealOrder: ls("Order on WhatsApp", "واٹس ایپ پر آرڈر کریں"),
  dealMsg: ls("Hi {shop}! I would like to order the {deal} ({price}).", "السلام علیکم {shop}! مجھے {deal} ({price}) آرڈر کرنی ہے۔"),
  dealSuffix: ls("deal", "ڈیل"),
  newTab: ls("(opens in a new tab)", "(نئے ٹیب میں کھلے گا)"),
};

/* "Family Feast" → "Family Feast deal"; titles that already say deal / ڈیل are kept as they are. */
function dealPhrase(title: string, lang: TemplatePageProps["ctx"]["lang"]) {
  return /\bdeal\b|ڈیل/i.test(title) ? title : `${title} ${t(L.dealSuffix, lang)}`;
}

/*
 * Header fixes (the shared header is used as-is): the brand, nav links, cart and CTA never shrink or wrap
 * ("Brick Oven Pi…", "Order / Now" on two lines). The shared header itself now hides the CTA below md (`.t-btn`
 * is layered) and pins the scrolled transparent bar with `fixed`, so the old template workarounds are gone.
 */
const HEADER_CLS = cn(
  "[&>div>a:first-child]:shrink-0 [&>div>nav]:shrink-0 [&>div>nav_a]:whitespace-nowrap",
  "[&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap",
  "[&_nav_a]:font-heading [&_nav_a]:text-base [&_nav_a]:tracking-wide [&_.t-btn]:rounded-none",
);

/* `sizes` for the template's photos (with an Unsplash URL `Img` then offers right-sized candidates) */
// hero: `object-cover` in a 90svh box, so on portrait screens the photo is scaled to the height, not the width
const HERO_SIZES = "(max-width: 639px) 200vw, (max-width: 1023px) 125vw, 100vw";
// featured cards: 1 / 2 columns, gap-6, 1px border on each side
const CARD_SIZES = gridSizes({ base: 1, sm: 2, gap: 24, gapSm: 24, inset: 2 });
// the wide first card (odd count): full row below lg, then the 1.5fr photo column of a 1.5fr / 1fr card
const WIDE_CARD_SIZES = "(min-width: 1280px) 729px, (min-width: 1024px) calc((100vw - 66px) * 0.6), (min-width: 640px) calc(100vw - 50px), calc(100vw - 34px)";
// about photo: one column below lg, then half of the gap-12 grid
const ABOUT_SIZES = gridSizes({ base: 1, lg: 2, gap: 48, gapSm: 48 });

/** Isolates a Latin run (an English badge or description without Urdu) inside Urdu text, so "30-min delivery"
 * does not render as "min delivery-30" and the full stop stays at the end of the sentence. */
function Iso({ children }: { children: React.ReactNode }) {
  return <bdi>{children}</bdi>;
}

/* ---------- signature: wood-grain divider ---------- */
function Grain({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("h-6 w-full", className)}
      style={{
        backgroundColor: "var(--t-dark)",
        backgroundImage:
          "repeating-linear-gradient(90deg, var(--t-border) 0 1px, transparent 1px 9px), repeating-linear-gradient(90deg, var(--t-primary) 0 2px, transparent 2px 57px)",
      }}
    />
  );
}

/* ---------- Layout: transparent header over the fire hero ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const rc = toRestaurantCtx(ctx);
  const phone = ctx.settings.contact.phone;
  return (
    <OrderProvider host={ctx.host}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="dark" />
        <div className="relative flex flex-1 flex-col">
          <SiteHeader
            ctx={ctx}
            variant="transparent"
            cta={{ label: ui.orderNow, href: "/menu" }}
            className={HEADER_CLS}
            rightSlot={
              <div className="flex shrink-0 items-center gap-2">
                {/* pill only: the long "we are closed…" notice squeezed the nav; it is shown on /menu and in the hours band */}
                <OpenBadge ctx={ctx} showHours={false} className="hidden shrink-0 flex-nowrap whitespace-nowrap xl:flex [&>span.text-t-muted-fg]:hidden" />
                {phone ? (
                  <a href={`tel:${phone}`} dir="ltr" className="hidden items-center gap-1.5 whitespace-nowrap text-sm font-semibold md:inline-flex lg:hidden xl:inline-flex">
                    <Phone className="size-4" aria-hidden="true" /> {formatPhone(phone)}
                  </a>
                ) : null}
                {/* icon-only on phones so the brand keeps its room */}
                <CartCountLink
                  host={ctx.host}
                  label={t(rs.yourOrder, ctx.lang)}
                  className="shrink-0 whitespace-nowrap bg-t-dark-fg/10 px-3 py-2 text-sm font-semibold hover:bg-t-dark-fg/20 max-sm:[&>span:not(.absolute)]:hidden"
                />
              </div>
            }
          />
          {/* pages get room for the absolute header; the home hero pulls itself back under it */}
          <main id="main" className="flex-1 pt-16 lg:pt-20">{children}</main>
        </div>
        <Grain />
        <SiteFooter ctx={ctx} variant="dark" showHours />
        <CartBar ctx={rc} className="pe-24 sm:pe-4" />
        <CartDrawer ctx={rc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </OrderProvider>
  );
}

/* ---------- Hero: full-screen oven fire ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // an emptied badge ({ en: "" }) is truthy: map to labels first and drop the empty ones
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="relative -mt-16 flex min-h-[90svh] items-end overflow-hidden lg:-mt-20">
      <Img src={h.image} priority sizes={HERO_SIZES} alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<Flame className="size-24 opacity-20" />} />
      {/* top was t-bg/30: the taller Urdu (Nastaliq) h1 reached the bright cheese and dropped to ~2.5:1. A deeper top plus a
          scrim on the text side (mirrored in RTL) keeps the copy readable over any photo. Phones: the copy spans the
          whole photo, so it stays dim everywhere. From lg the copy sits on one side only: a lighter wash elsewhere and a
          stronger side scrim, so the oven photo reads clearly instead of disappearing into murk */}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-t-bg via-t-bg/80 to-t-bg/55 lg:via-t-bg/45 lg:to-t-bg/25" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-t-bg/80 via-t-bg/35 to-transparent rtl:bg-gradient-to-l lg:from-t-bg/90 lg:via-t-bg/65" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-t-bg to-transparent" />
      <Container className="relative py-20 lg:py-28">
        <div className="t-fade-up max-w-3xl">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 border border-t-primary/60 px-3 py-1 text-xs font-bold uppercase tracking-[0.3em] text-t-primary rtl:tracking-normal">
              <Flame className="size-3.5" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* text-balance: no one-word last line ("Pizza the way you love / it") */}
          <h1 className="font-heading mt-6 text-balance text-4xl font-bold leading-[1.05] text-t-fg sm:text-6xl lg:text-7xl">{t(h.title, lang)}</h1>
          <span aria-hidden="true" className="mt-6 block h-px w-32 bg-t-primary" />
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary rounded-none px-7" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn rounded-none border border-t-fg/40 px-7 text-t-fg hover:bg-t-fg/10" />
          </div>
          {badges.length ? (
            <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-t-muted-fg rtl:tracking-normal">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  <Iso>{b.label}</Iso>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Deals: ember-numbered rows ---------- */
function Deals({ ctx }: TemplatePageProps) {
  const d = section(ctx, dealsSection);
  if (!d || !d.items?.length) return null;
  const lang = ctx.lang;
  const wa = whatsappNumber(ctx);
  return (
    <section id="deals" className="border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} align="left" lang={lang} />
        <ul className="divide-y divide-t-border border-y border-t-border">
          {/* fixed number column: with `auto` each row sized it to its own digits, so the photos did not line up.
              Phones: the number sits beside the text (not on a line of its own) and the price row stays in the text column */}
          {d.items.map((it, i) => (
            <li key={i} className="group grid grid-cols-[2.5rem_1fr] gap-x-3 gap-y-4 py-7 sm:grid-cols-[3rem_8rem_1fr_auto] sm:items-center sm:gap-5">
              <span className="font-heading text-2xl leading-none text-t-primary/70 lining-nums sm:leading-normal">{String(i + 1).padStart(2, "0")}</span>
              <Img src={it.image} alt="" sizes="128px" crop={1} className="hidden aspect-square w-32 object-cover sm:block" fallback={<Pizza className="size-8 opacity-30" />} />
              <div>
                {badgeLabel(it.badge, lang) ? (
                  // no uppercase: it turned "Save Rs 600" into "SAVE RS 600"
                  <span className="inline-block bg-t-accent px-2 py-0.5 text-xs font-bold tracking-wide text-t-accent-fg rtl:tracking-normal">
                    <Iso>{badgeLabel(it.badge, lang)}</Iso>
                  </span>
                ) : null}
                <h3 className="font-heading mt-2 text-2xl">{t(it.title, lang)}</h3>
                <p className="mt-1 max-w-xl text-sm text-t-muted-fg">
                  <Iso>{t(it.description, lang)}</Iso>
                </p>
              </div>
              <div className="col-start-2 flex flex-wrap items-center gap-x-4 gap-y-3 sm:col-start-auto sm:flex-col sm:flex-nowrap sm:items-end">
                {/* Urdu pages read "2,999 روپے" like the cart, menu and checkout; lining figures, because the serif's
                    old-style digits made "01" and "2,999" look uneven */}
                <bdi className="whitespace-nowrap bg-t-primary px-3 py-1.5 font-heading text-xl text-t-primary-fg lining-nums">{formatPKR(it.price, { lang })}</bdi>
                {/* deals are not menu items, so /menu was a dead end for them: the deal is ordered over WhatsApp with a
                    prefilled message (no WhatsApp/phone set → the menu) */}
                {wa ? (
                  <a
                    href={whatsappLink(wa, t(L.dealMsg, lang).replace("{shop}", ctx.tenant.name).replace("{deal}", dealPhrase(t(it.title, lang), lang)).replace("{price}", formatPKR(it.price, { lang })))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold uppercase tracking-wider text-t-primary hover:underline rtl:tracking-normal rtl:hover:no-underline rtl:hover:opacity-80"
                  >
                    <MessageCircle className="size-4" aria-hidden="true" /> {t(L.dealOrder, lang)}
                    <span className="sr-only"> {t(L.newTab, lang)}</span>
                  </a>
                ) : (
                  <Link href="/menu" className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-semibold uppercase tracking-wider text-t-primary hover:underline rtl:tracking-normal rtl:hover:no-underline rtl:hover:opacity-80">
                    {t(ui.orderNow, lang)} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured menu: large image cards, price on an ember badge ---------- */
async function FeaturedMenu({ ctx }: TemplatePageProps) {
  const fm = section(ctx, featuredMenuSection);
  if (!fm) return null;
  const lang = ctx.lang;
  const items = await getFeaturedItems(ctx.tenant.id, fm.count || 6);
  if (!items.length) return null;
  return (
    <section id="menu" className="py-16 sm:py-20">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={fm.eyebrow} title={fm.title} align="left" lang={lang} className="mb-0" />
          <CtaButton value={fm.cta} ctx={ctx} className="t-btn rounded-none border border-t-primary px-5 text-t-primary hover:bg-t-primary hover:text-t-primary-fg" />
        </div>
        <ul className="grid gap-6 sm:grid-cols-2">
          {items.map((item, i) => {
            const name = t(item.name, lang);
            // an odd count left an orphan card beside an empty column: the first card spans both columns
            const wide = i === 0 && items.length > 1 && items.length % 2 === 1;
            // (at lg it turns into a horizontal feature card: photo at the start, text beside it, price badge on the photo)
            return (
              <li key={item.id} className={cn("group relative overflow-hidden border border-t-border bg-t-card", wide && "sm:col-span-2 lg:grid lg:grid-cols-[1.5fr_1fr]")}>
                {/* the photo repeats the "Add" link: keep it out of the tab order and name it once */}
                <Link href={`/menu#item-${item.slug}`} className={cn("block aspect-[16/10] overflow-hidden", wide && "sm:aspect-[21/9] lg:aspect-auto lg:h-full lg:min-h-96")} tabIndex={-1} aria-hidden="true">
                  <Img
                    src={item.imageUrl ?? ""}
                    alt=""
                    sizes={wide ? WIDE_CARD_SIZES : CARD_SIZES}
                    crop={wide ? undefined : 16 / 10}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    fallback={<Utensils className="size-10 opacity-30" />}
                  />
                </Link>
                <span className={cn("absolute end-0 top-6 flex items-baseline gap-1 bg-t-primary px-4 py-2 font-heading text-xl text-t-primary-fg lining-nums", wide && "lg:end-auto lg:start-0")}>
                  {/* "From Rs 850" in English, "Rs 850 سے شروع" in Urdu (rs.fromSuffix follows the amount there). Full ink, 12px:
                      the dimmed 10px "FROM" was 4.47:1 on the ember badge (5.2:1 now) */}
                  {item.sizes.length > 1 && lang !== "ur" ? <span className="text-xs font-normal uppercase tracking-wider">{t(rs.fromSuffix, lang)}</span> : null}
                  <bdi>{formatPKR(itemStartingPrice(item), { lang })}</bdi>
                  {item.sizes.length > 1 && lang === "ur" ? <span className="text-xs font-normal">{t(rs.fromSuffix, lang)}</span> : null}
                </span>
                <div className={cn("p-6", wide && "lg:flex lg:flex-col lg:items-start lg:justify-center lg:p-10")}>
                  <TagBadges tags={item.tags} lang={lang} className="mb-3" />
                  <h3 className="font-heading text-2xl">{name}</h3>
                  {t(item.description, lang) ? (
                    <p className="mt-2 line-clamp-2 text-sm text-t-muted-fg">
                      <Iso>{t(item.description, lang)}</Iso>
                    </p>
                  ) : null}
                  <Link href={`/menu#item-${item.slug}`} className="t-btn t-btn-primary mt-5 h-9 rounded-none px-4 text-sm" aria-label={`${t(rs.add, lang)} ${name}`}>
                    <Plus className="size-4" aria-hidden="true" /> {t(rs.add, lang)}
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- About: "wood-fired since" timeline ---------- */
function About({ ctx }: TemplatePageProps) {
  const a = section(ctx, aboutSection);
  if (!a) return null;
  const lang = ctx.lang;
  return (
    <section id="about" className="border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container className="grid gap-12 lg:grid-cols-2 lg:items-center">
        <div className="relative">
          <Img src={a.image} alt="" sizes={ABOUT_SIZES} crop={4 / 5} className="aspect-[4/5] w-full object-cover" fallback={<Flame className="size-16 opacity-25" />} />
          <span className="absolute -bottom-4 -end-4 hidden bg-t-primary px-5 py-3 font-heading text-lg text-t-primary-fg lg:block">{t(L.woodFired, lang)}</span>
        </div>
        <div>
          <span className="t-eyebrow">{t(a.eyebrow, lang) || t(L.ourStory, lang)}</span>
          {/* same weight and tracking as the SectionHeading h2s of the other sections */}
          <h2 className="font-heading mt-2 text-balance text-3xl font-bold tracking-tight sm:text-4xl">{t(a.title, lang)}</h2>
          <RichText value={a.body} lang={lang} className="mt-4 text-t-muted-fg" />
          {a.highlights?.length ? (
            /* the timeline line runs through the centre of each icon; ms-4 keeps the icons inside the container */
            <ol className="ms-4 mt-8 space-y-6 border-s border-t-primary/40 ps-8">
              {a.highlights.map((hl, i) => (
                <li key={i} className="relative">
                  <span aria-hidden="true" className="absolute -start-[calc(3rem+0.5px)] top-0 flex size-8 items-center justify-center bg-t-primary text-t-primary-fg [&_svg]:size-4">
                    <Icon name={hl.icon} />
                  </span>
                  <p className="font-heading text-lg">{t(hl.text, lang)}</p>
                </li>
              ))}
            </ol>
          ) : null}
          <div className="mt-8">
            <CtaButton value={a.cta} ctx={ctx} className="t-btn t-btn-primary rounded-none px-6" />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Delivery areas: ember-bordered zone cards ---------- */
async function DeliveryAreas({ ctx }: TemplatePageProps) {
  const d = section(ctx, deliveryAreasSection);
  if (!d) return null;
  const zones = await getDeliveryZones(ctx.tenant.id);
  const lang = ctx.lang;
  const r = ctx.settings.restaurant;
  const chip = "inline-flex items-center gap-1 border border-t-border px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-t-muted-fg rtl:tracking-normal";
  // prices keep their case inside the uppercase chips ("Rs 100", not "RS 100"); Urdu pages read "100 روپے"
  const price = (n: number) => <bdi className="normal-case">{formatPKR(n, { lang })}</bdi>;
  // no orphan card: 2 per row for 2/4 zones, 3 per row otherwise
  const cols = zones.length % 3 !== 0 && zones.length % 2 === 0 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <section id="delivery" className="py-16 sm:py-20">
      <Container>
        {/* the section has no eyebrow field, but every other home section carries one */}
        <SectionHeading eyebrow={L.deliveryZones} title={d.title} subtitle={d.text} align="left" lang={lang} />
        {zones.length ? (
          <ul className={cn("grid gap-4", cols)}>
            {zones.map((z) => (
              <li key={z.id} className="border border-t-border bg-t-card p-5 transition hover:border-t-primary">
                <h3 className="font-heading flex items-center gap-2 text-xl">
                  <MapPin className="size-4 text-t-primary" aria-hidden="true" /> <Iso>{t(z.name, ctx.lang)}</Iso>
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className={cn(chip, z.fee === 0 && "border-t-primary text-t-primary")}>
                    {z.fee === 0 ? (
                      t(L.freeDelivery, lang)
                    ) : (
                      <>
                        {t(ui.deliveryFee, lang)} {price(z.fee)}
                      </>
                    )}
                  </span>
                  {z.minOrder > 0 ? (
                    <span className={chip}>
                      {t(rs.minOrder, lang)} {price(z.minOrder)}
                    </span>
                  ) : null}
                  {z.etaMins ? (
                    <span className={chip}>
                      <Timer className="size-3" aria-hidden="true" /> {z.etaMins} {t(rs.mins, lang)}
                    </span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-wrap gap-2">
            <span className={chip}>
              {t(ui.deliveryFee, lang)} {price(r.defaultDeliveryFee)}
            </span>
            {r.minDeliveryOrder > 0 ? (
              <span className={chip}>
                {t(rs.minOrder, lang)} {price(r.minDeliveryOrder)}
              </span>
            ) : null}
            <span className={chip}>
              <Timer className="size-3" aria-hidden="true" /> {r.prepTimeMins} {t(rs.mins, lang)}
            </span>
          </div>
        )}
      </Container>
    </section>
  );
}

/* ---------- Hours: oven-door panel ---------- */
function Hours({ ctx }: TemplatePageProps) {
  const hs = section(ctx, hoursSection);
  if (!hs) return null;
  const lang = ctx.lang;
  const c = ctx.settings.contact;
  return (
    <section id="hours" className="border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
        <div>
          {/* was "Open now" even while closed; `.t-eyebrow` is display:block-ish, so the icon sits in a flex row beside it */}
          <p className="flex items-center gap-2 text-t-primary">
            <Clock className="size-4" aria-hidden="true" />
            <span className="t-eyebrow">{t(L.visitUs, lang)}</span>
          </p>
          <h2 className="font-heading mt-2 text-balance text-3xl font-bold tracking-tight sm:text-4xl">{t(hs.title, lang)}</h2>
          {/* times are in the table next to it (the pill's "10:00–22:00" also flips in Urdu) */}
          <OpenBadge ctx={ctx} showHours={false} className="mt-5" />
          {c.address ? (
            <p className="mt-6 flex items-start gap-2 text-sm text-t-muted-fg">
              <MapPin className="mt-0.5 size-4 shrink-0 text-t-primary" aria-hidden="true" />
              <bdi>{sitePlace(ctx).full}</bdi>
            </p>
          ) : null}
          {c.phone ? (
            <a href={`tel:${c.phone}`} dir="ltr" className="font-heading mt-3 inline-flex items-center gap-2 text-2xl text-t-primary lining-nums">
              <Phone className="size-5" aria-hidden="true" /> {formatPhone(c.phone)}
            </a>
          ) : null}
        </div>
        <div className="border border-t-border bg-t-card p-6 sm:p-8">
          <HoursTable ctx={ctx} showStatus={false} className="[&_td]:py-3" />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Gallery / reviews: column count follows the item count, so no column is left half-empty ---------- */
async function Gallery({ ctx }: TemplatePageProps) {
  const album = (ctx.sections.gallery?.data as { album?: string } | undefined)?.album ?? "general";
  // same (cached) query GalleryBlock runs with its default take
  const n = (await getGallery(ctx.tenant.id, album, 12)).length;
  // even square rows when the count allows it (8 → 2 rows of 4); masonry left a ragged, half-empty last column
  // square tiles, like the rest of the template's cards (the theme radius would round only the gallery)
  if (n % 4 === 0) return <GalleryBlock ctx={ctx} variant="grid" columns={4} square />;
  if (n % 3 === 0) return <GalleryBlock ctx={ctx} variant="grid" columns={3} square />;
  return <GalleryBlock ctx={ctx} variant="masonry" columns={3} square />;
}

async function Reviews({ ctx }: TemplatePageProps) {
  // same (cached) query TestimonialsBlock runs with its default take
  const n = (await getTestimonials(ctx.tenant.id, 12)).length;
  // 3 or 6 → three columns, 2 or 4 → two; any other count (5, 7…) would leave a hole, so it slides instead
  if (n % 3 === 0) return <TestimonialsBlock ctx={ctx} variant="masonry" columns={3} />;
  if (n % 2 === 0) return <TestimonialsBlock ctx={ctx} variant="masonry" columns={2} />;
  return <TestimonialsBlock ctx={ctx} variant="carousel" />;
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        deals: () => <Deals ctx={ctx} />,
        featuredMenu: () => <FeaturedMenu ctx={ctx} />,
        process: () => <ProcessBlock ctx={ctx} variant="timeline" className="border-y border-t-border" />,
        about: () => <About ctx={ctx} />,
        gallery: () => <Gallery ctx={ctx} />,
        deliveryAreas: () => <DeliveryAreas ctx={ctx} />,
        hours: () => <Hours ctx={ctx} />,
        testimonials: () => <Reviews ctx={ctx} />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className="border-y border-t-border bg-t-muted" />,
        // ember CTA like every other button on the page (the default accent button is brick red)
        // square panel like the rest of the template's cards (the theme radius rounded only this one)
        cta: () => <CtaBlock ctx={ctx} variant="split" className="[&>div>div]:rounded-none" buttonClassName="t-btn t-btn-primary rounded-none px-7" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
