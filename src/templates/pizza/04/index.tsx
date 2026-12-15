/**
 * pizza-04 "Napoli Verde" (#904)
 * Fresh Italian green & white: tricolour hairline above a white serif header with a
 * "reserve a table" link, ingredient-photo hero, the featured menu set like a printed
 * menu card with dotted leaders between name and price, film-strip gallery and airy space.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, CalendarCheck, Leaf, MapPin, MessageCircle, Phone, Timer, UtensilsCrossed } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, hoursSection } from "@/templates/shared/sections";
import { dealsSection, deliveryAreasSection, featuredMenuSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat, whatsappNumber } from "@/templates/ui";
import { ls, t, ui, type Lang } from "@/lib/i18n";
import { cn, formatPKR, whatsappLink } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, GalleryBlock, HoursTable, ProcessBlock, SiteFooter, SiteHeader, TestimonialsBlock } from "@/modules/shared/ui";
import { formatPhone, sitePlace } from "@/modules/shared/ui/contact-info";
import { OpenBadge } from "@/modules/restaurant/ui";
import { OrderProvider } from "@/modules/restaurant/ui/order-provider";
import { CartBar } from "@/modules/restaurant/ui/cart-bar";
import { CartDrawer } from "@/modules/restaurant/ui/cart-drawer";
import { CartCountLink } from "@/modules/restaurant/ui/cart-count";
import { TagBadges } from "@/modules/restaurant/ui/tag-badges";
import { itemStartingPrice, toRestaurantCtx } from "@/modules/restaurant/types";
import { rs } from "@/modules/restaurant/strings";
import { getDeliveryZones, getFeaturedItems } from "@/modules/restaurant/queries";

const L = {
  freeDelivery: ls("Free delivery", "مفت ڈیلیوری"),
  laCarta: ls("La carta", "مینیو"),
  fresh: ls("Fresh ingredients, daily", "روزانہ تازہ اجزاء"),
  prepTime: ls("Prep time", "تیاری کا وقت"),
  reserveNote: ls("Planning a family dinner or a celebration? Book your table in advance.", "فیملی ڈنر یا کوئی خاص موقع ہے؟ اپنا ٹیبل پہلے سے بک کر لیں۔"),
  // prefilled WhatsApp message for a deal: deals are section copy, not menu items, so /menu had nothing to add
  dealMsg: ls("Hi {shop}! I would like to order the {deal} ({price}).", "السلام علیکم {shop}! مجھے {deal} ({price}) آرڈر کرنی ہے۔"),
  dealSuffix: ls("deal", "ڈیل"),
  viaWhatsApp: ls("(opens WhatsApp)", "(واٹس ایپ پر کھلے گا)"),
};

/* "Family Feast" → "Family Feast deal"; titles that already say deal / ڈیل are kept as they are. */
function dealPhrase(title: string, lang: Lang) {
  return /\bdeal\b|ڈیل/i.test(title) ? title : `${title} ${t(L.dealSuffix, lang)}`;
}

/* Header fixes:
 * - opaque bar;
 * - brand, nav links and the CTA never wrap or shrink (the shared `hidden md:inline-flex` keeps the CTA off phones
 *   now that `.t-btn` is layered; the drawer has its own CTA).
 * - the closed drawer sits just off-screen and its shadow-2xl bled a grey band down the edge of phones/tablets. */
const HEADER_CLS = cn(
  // Cormorant ships 400/600/700: the shared w500 fell back to a thin 400 that read grey at 16px
  "bg-t-bg [&_nav_a]:font-heading [&_nav_a]:text-[17px] [&_nav_a]:font-semibold [&_nav_a]:tracking-wide",
  "[&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap [&>div>a:first-child]:shrink-0 [&>div>nav_a]:whitespace-nowrap",
  "[&_#mobile-nav[aria-hidden=true]>div:last-child]:shadow-none",
);

/* The dark footer is this theme's deep basil green (#1b5e20): the shared muted footer text (80% white since
 * round 3; 65%/60% measured 4.2:1 and 3.8:1 here) is lifted to 85% (~6.5:1). */
const FOOTER_CLS = "[&_[class*='dark-fg/80']]:text-t-dark-fg/85";

/* With the default section order the gallery and delivery bands are both bg-t-muted and ran into one block;
 * a hairline separates any two adjacent muted bands (the order is tenant-editable, so it is not hard-coded). */
const MAIN_CLS = "flex-1 [&>section.bg-t-muted+section.bg-t-muted]:border-t [&>section.bg-t-muted+section.bg-t-muted]:border-t-border";

/* The shared "Veg" tag chip is white on emerald-600 (3.65:1 at 10px, under AA) on the /menu cards and in the item
 * customizer; emerald-700 gives 5.4:1. Set on the layout root so the dialog is covered too.
 * Drop it once src/modules/restaurant/ui/tag-badges.tsx is fixed. */
const ROOT_CLS = "[&_span.bg-emerald-600]:bg-emerald-700";

/* ---------- signature: tricolour hairline ---------- */
// dir=ltr: a flag does not mirror; in RTL the flex row put red first (the Italian flag read reversed)
function Tricolore({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" dir="ltr" className={cn("flex h-1 w-full", className)}>
      <span className="flex-1 bg-t-primary" />
      <span className="flex-1 bg-t-bg" />
      <span className="flex-1 bg-t-accent" />
    </div>
  );
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const rc = toRestaurantCtx(ctx);
  const lang = ctx.lang;
  const c = ctx.settings.contact;
  return (
    <OrderProvider host={ctx.host}>
      {/* Cormorant defaults to old-style figures (a descending 9 in "Rs 1,299", "#506"): lining figures site-wide */}
      <div className={cn("flex min-h-screen flex-col bg-t-bg text-t-fg lining-nums", ROOT_CLS)}>
        <AnnouncementBar ctx={ctx} variant="primary" />
        <Tricolore />
        <SiteHeader
          ctx={ctx}
          variant="light"
          // "Menu" duplicated the nav link right next to it; the CTA is the order action
          cta={{ label: ui.orderNow, href: "/menu" }}
          className={HEADER_CLS}
          rightSlot={
            <div className="flex items-center gap-2">
              {ctx.settings.restaurant.reservations ? (
                // no hover underline in Urdu: it cuts through the Nastaliq descenders ("ٹیبل بک کریں")
                <Link href="/reserve" className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-t-primary hover:underline lg:inline-flex rtl:hover:no-underline rtl:hover:opacity-80">
                  <CalendarCheck className="size-4" aria-hidden="true" /> {t(rs.reserveTable, lang)}
                </Link>
              ) : null}
              {c.phone ? (
                // md while the nav is hidden, then again from xl: at lg the nav + reserve link need the room
                <a href={`tel:${c.phone}`} dir="ltr" className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold md:inline-flex lg:hidden xl:inline-flex">
                  <Phone className="size-4 text-t-accent" aria-hidden="true" /> {formatPhone(c.phone)}
                </a>
              ) : null}
              {/* icon-only on phones: the "Your order" label wrapped onto 2 lines and cut the brand */}
              <CartCountLink
                host={ctx.host}
                label={t(rs.yourOrder, lang)}
                className="shrink-0 whitespace-nowrap border border-t-border px-3 py-1.5 text-sm font-medium hover:bg-t-muted max-sm:[&>span:not(.absolute)]:sr-only"
              />
            </div>
          }
        />
        <main id="main" className={MAIN_CLS}>{children}</main>
        <Tricolore />
        <SiteFooter ctx={ctx} variant="dark" showHours className={FOOTER_CLS} />
        <CartBar ctx={rc} className="pe-24 sm:pe-4" />
        <CartDrawer ctx={rc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </OrderProvider>
  );
}

/* ---------- Hero: ingredients left, serif headline right ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // an emptied badge ({ en: "" }) is truthy: map to labels first and drop the empty ones
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="bg-t-bg">
      <Container className="grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
        {/* 4:3 below lg: a full-width 4:5 photo was ~950px tall on tablets and pushed everything below the fold */}
        <div className="relative order-2 lg:order-1">
          <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="aspect-[4/3] w-full rounded-[var(--t-radius)] object-cover lg:aspect-[4/5]" fallback={<Leaf className="size-16 opacity-25" />} />
          <span className="absolute -bottom-5 end-6 hidden items-center gap-2 rounded-[var(--t-radius)] bg-t-primary px-4 py-3 text-sm font-semibold text-t-primary-fg shadow-lg sm:flex">
            <Leaf className="size-4" aria-hidden="true" /> {t(L.fresh, lang)}
          </span>
        </div>
        <div className="t-fade-up order-1 lg:order-2">
          {t(h.eyebrow, lang) ? <span className="t-eyebrow">{t(h.eyebrow, lang)}</span> : null}
          <h1 className="font-heading mt-3 text-balance text-4xl leading-[1.08] text-t-fg sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <Tricolore className="mt-6 w-24" />
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          {/* stacked full-width on phones: two wrapped buttons of different widths read ragged */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary px-7" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            {ctx.settings.restaurant.reservations ? (
              <Link href="/reserve" className="t-btn t-btn-outline px-7 text-t-fg">
                <CalendarCheck className="size-4" aria-hidden="true" /> {t(rs.reserveTable, lang)}
              </Link>
            ) : (
              <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline px-7 text-t-fg" />
            )}
          </div>
          {badges.length ? (
            <ul className="mt-10 grid gap-3 sm:grid-cols-2">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-3 border-s-2 border-t-primary/40 ps-3 text-sm font-medium">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {/* isolated: an English label in RTL would flip "30-min delivery" into "min delivery-30" */}
                  <bdi>{b.label}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Deals: framed menu cards ---------- */
function Deals({ ctx }: TemplatePageProps) {
  const d = section(ctx, dealsSection);
  if (!d || !d.items?.length) return null;
  const lang = ctx.lang;
  const wa = whatsappNumber(ctx);
  return (
    <section id="deals" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} />
        <ul className="grid gap-6 md:grid-cols-3">
          {d.items.map((it, i) => (
            <li key={i} className="border border-t-primary/30 bg-t-bg p-1.5">
              <div className="flex h-full flex-col border border-t-primary/20 p-5 text-center">
                {it.image ? <Img src={it.image} alt="" className="mb-4 aspect-[3/2] w-full rounded-[var(--t-radius)] object-cover" /> : null}
                {badgeLabel(it.badge, lang) ? (
                  <bdi className="mx-auto mb-2 inline-block bg-t-accent px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-t-accent-fg rtl:text-xs rtl:tracking-normal">{badgeLabel(it.badge, lang)}</bdi>
                ) : null}
                <h3 className="font-heading text-2xl">{t(it.title, lang)}</h3>
                {/* no slanted (synthesized) italic on Nastaliq; relaxed leading so Urdu descenders clear the divider */}
                <p className="mt-2 text-sm italic leading-relaxed text-t-muted-fg rtl:not-italic">{t(it.description, lang)}</p>
                <span aria-hidden="true" className="mx-auto mt-4 block h-px w-12 bg-t-primary/40" />
                {/* the RTL `.font-heading` line-height 2 opened a ~50px gap above the Urdu price */}
                <span className="font-heading mt-4 block text-3xl text-t-accent rtl:leading-tight">{formatPKR(it.price, { lang })}</span>
                {/* deals are not menu items, so /menu was a dead end for them: the deal is ordered over WhatsApp with a
                    prefilled message naming it (no WhatsApp/phone set → the menu) */}
                {wa ? (
                  <a
                    href={whatsappLink(wa, t(L.dealMsg, lang).replace("{shop}", ctx.tenant.name).replace("{deal}", dealPhrase(t(it.title, lang), lang)).replace("{price}", formatPKR(it.price, { lang })))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="t-btn t-btn-primary mt-5 px-5 text-sm"
                  >
                    <MessageCircle className="size-4" aria-hidden="true" /> {t(ui.orderNow, lang)}
                    <span className="sr-only"> {t(L.viaWhatsApp, lang)}</span>
                  </a>
                ) : (
                  <Link href="/menu" className="t-btn t-btn-primary mt-5 px-5 text-sm">
                    {t(ui.orderNow, lang)}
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

/* ---------- Featured menu: printed menu with dotted leaders ---------- */
async function FeaturedMenu({ ctx }: TemplatePageProps) {
  const fm = section(ctx, featuredMenuSection);
  if (!fm) return null;
  const lang = ctx.lang;
  const items = await getFeaturedItems(ctx.tenant.id, fm.count || 6);
  if (!items.length) return null;
  return (
    <section id="menu" className="py-16 sm:py-20">
      <Container>
        <div className="mx-auto max-w-4xl border border-t-border bg-t-bg p-6 sm:p-10">
          <Tricolore className="mx-auto mb-6 w-28" />
          <div className="text-center">
            <span className="t-eyebrow">{t(fm.eyebrow, lang) || t(L.laCarta, lang)}</span>
            <h2 className="font-heading mt-2 text-3xl sm:text-4xl">{t(fm.title, lang)}</h2>
          </div>
          <ul className="mt-10 grid gap-x-12 gap-y-6 lg:grid-cols-2">
            {items.map((item, i) => {
              const name = t(item.name, lang);
              const desc = t(item.description, lang);
              // an odd last item is centred under the two columns instead of hanging alone in the left one
              const lone = items.length % 2 === 1 && i === items.length - 1;
              return (
                <li key={item.id} className={cn(lone && "lg:col-span-2 lg:mx-auto lg:w-[calc(50%-1.5rem)]")}>
                  <Link href={`/menu#item-${item.slug}`} className="group block">
                    <span className="flex items-baseline gap-2">
                      {/* the name may wrap: three no-shrink parts overflowed 320px phones by ~20px */}
                      <span className="font-heading min-w-0 text-xl group-hover:text-t-primary">{name}</span>
                      {/* dotted leader: border-t-border was near-invisible on white */}
                      <span aria-hidden="true" className="min-w-4 flex-1 translate-y-[-0.2rem] border-b-2 border-dotted border-t-muted-fg/40" />
                      <span className="font-heading shrink-0 text-xl text-t-accent">
                        {item.sizes.length > 1 && lang !== "ur" ? <span className="me-1 align-middle text-[11px] font-normal uppercase tracking-wider text-t-muted-fg">{t(rs.fromSuffix, lang)}</span> : null}
                        <bdi>{formatPKR(itemStartingPrice(item), { lang })}</bdi>
                        {item.sizes.length > 1 && lang === "ur" ? <span className="ms-1 align-middle text-xs font-normal text-t-muted-fg">{t(rs.fromSuffix, lang)}</span> : null}
                      </span>
                    </span>
                    {/* dir=auto: English seed descriptions on the Urdu page otherwise put the full stop first (".Fajita…") */}
                    {desc ? (
                      <span dir="auto" className="mt-1 block text-sm italic text-t-muted-fg rtl:text-right rtl:not-italic">
                        {desc}
                      </span>
                    ) : null}
                  </Link>
                  {/* Urdu chips at 12px: the shared 10px Nastaliq ("بیسٹ سیلر") was too small to read */}
                  <TagBadges tags={item.tags} lang={lang} className="mt-2 rtl:[&>span]:text-xs rtl:[&>span]:tracking-normal" />
                </li>
              );
            })}
          </ul>
          <div className="mt-10 text-center">
            <CtaButton value={fm.cta} ctx={ctx} className="t-btn t-btn-primary px-6" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Delivery areas: dotted-leader list ---------- */
async function DeliveryAreas({ ctx }: TemplatePageProps) {
  const d = section(ctx, deliveryAreasSection);
  if (!d) return null;
  const zones = await getDeliveryZones(ctx.tenant.id);
  const lang = ctx.lang;
  const r = ctx.settings.restaurant;
  return (
    <section id="delivery" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading title={d.title} subtitle={d.text} lang={lang} />
        {zones.length ? (
          <ul className="mx-auto grid max-w-4xl gap-x-12 gap-y-4 lg:grid-cols-2 rtl:gap-y-6">
            {zones.map((z) => {
              const meta = [z.minOrder > 0 ? `${t(rs.minOrder, lang)} ${formatPKR(z.minOrder, { lang })}` : "", z.etaMins ? `${z.etaMins} ${t(rs.mins, lang)}` : ""].filter(Boolean);
              return (
                // name ···· fee on one line, min order / ETA below: on one row the four no-shrink parts ran
                // off the right edge of phones ("· 45 mi")
                <li key={z.id} className="text-sm">
                  <div className="flex items-baseline gap-2">
                    <span className="flex min-w-0 items-center gap-1.5 font-semibold">
                      <MapPin className="size-3.5 shrink-0 text-t-primary" aria-hidden="true" /> {t(z.name, ctx.lang)}
                    </span>
                    <span aria-hidden="true" className="min-w-6 flex-1 translate-y-[-0.2rem] border-b-2 border-dotted border-t-muted-fg/40" />
                    <span className="shrink-0 font-semibold text-t-accent">{z.fee === 0 ? t(L.freeDelivery, lang) : formatPKR(z.fee, { lang })}</span>
                  </div>
                  {/* each part isolated: in Urdu "Rs 500 · 40" otherwise ran together as one LTR number run */}
                  {meta.length ? (
                    <p className="mt-0.5 ps-5 text-xs text-t-muted-fg">
                      {meta.map((m, i) => (
                        <React.Fragment key={i}>
                          {i ? " · " : null}
                          <bdi>{m}</bdi>
                        </React.Fragment>
                      ))}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          // the minutes are kitchen time, so they say so (a bare "· 35 min" read as a delivery promise); none when 0
          <p className="text-center text-sm text-t-muted-fg">
            <bdi>{t(ui.deliveryFee, lang)} {formatPKR(r.defaultDeliveryFee, { lang })}</bdi>
            {r.prepTimeMins > 0 ? (
              <>
                {" · "}
                <bdi>{t(L.prepTime, lang)}: {r.prepTimeMins} {t(rs.mins, lang)}</bdi>
              </>
            ) : null}
          </p>
        )}
      </Container>
    </section>
  );
}

/* ---------- Hours: printed card with tricolour crest ---------- */
function Hours({ ctx }: TemplatePageProps) {
  const hs = section(ctx, hoursSection);
  if (!hs) return null;
  const lang = ctx.lang;
  const c = ctx.settings.contact;
  return (
    <section id="hours" className="py-16 sm:py-20">
      {/* stretched: the info card ended halfway down the hours table; its reserve button now sits on the table's baseline */}
      <Container className="grid gap-8 lg:grid-cols-2">
        <div className="border border-t-border">
          <Tricolore />
          <div className="p-6 sm:p-8">
            {/* no status pill here: the card next to it opens with the OpenBadge ("Open Now" was shown twice) */}
            <HoursTable ctx={ctx} headingLevel="h2" title={t(hs.title, lang)} showStatus={false} className="[&_h2]:font-heading [&_h2]:text-2xl [&_h2]:font-normal sm:[&_h2]:text-3xl [&_h2_svg]:size-6" />
          </div>
        </div>
        <div className="flex flex-col gap-5 rounded-[var(--t-radius)] bg-t-muted p-6 sm:p-8">
          <OpenBadge ctx={ctx} />
          {c.address ? (
            <p className="flex items-start gap-2 text-sm text-t-muted-fg">
              <MapPin className="mt-0.5 size-4 shrink-0 text-t-primary" aria-hidden="true" />
              <bdi>{sitePlace(ctx).full}</bdi>
            </p>
          ) : null}
          {c.phone ? (
            // self-start + <bdi dir=ltr> on the number only: dir=ltr on the stretched link pushed it to the far side
            // of the card in Urdu; the number is set in the body face, as the serif's old-style digits
            // ("+923041234567" with dropping 3/4/5/7) made it hard to read; shown as "0304 1234567", the link keeps the raw number
            <a href={`tel:${c.phone}`} className="inline-flex items-center gap-2 self-start text-xl font-semibold text-t-primary">
              <Phone className="size-5" aria-hidden="true" /> <bdi dir="ltr" className="font-body">{formatPhone(c.phone)}</bdi>
            </a>
          ) : null}
          {/* a bare "35 min" did not say what it measured; hidden when no prep time is set ("0 min") */}
          {ctx.settings.restaurant.prepTimeMins > 0 ? (
            <p className="inline-flex items-center gap-2 text-sm text-t-muted-fg">
              <Timer className="size-4 text-t-accent" aria-hidden="true" /> {t(L.prepTime, lang)}: {ctx.settings.restaurant.prepTimeMins} {t(rs.mins, lang)}
            </p>
          ) : null}
          {/* pinned to the card's foot with a line of context, so the stretched card does not end in a blank band */}
          {ctx.settings.restaurant.reservations ? (
            <div className="mt-auto border-t border-t-primary/15 pt-5">
              <p className="text-sm text-t-muted-fg">{t(L.reserveNote, lang)}</p>
              <Link href="/reserve" className="t-btn t-btn-primary mt-4 px-6">
                <UtensilsCrossed className="size-4" aria-hidden="true" /> {t(rs.reserveTable, lang)}
              </Link>
            </div>
          ) : null}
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
        process: () => <ProcessBlock ctx={ctx} variant="timeline" className="bg-t-muted" />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" />,
        gallery: () => <GalleryBlock ctx={ctx} variant="strip" className="bg-t-muted" />,
        deliveryAreas: () => <DeliveryAreas ctx={ctx} />,
        hours: () => <Hours ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="single" className="bg-t-muted" />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" />,
        cta: () => <CtaBlock ctx={ctx} variant="card" className="bg-t-muted" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
