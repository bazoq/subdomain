/**
 * pizza-01 "Slice House" (#901)
 * Classic red & cream pizzeria. Cream header with red script logo, "Order now" red pill and an
 * open-now badge beside the phone; big pizza photo hero with a floating deals badge and a red
 * checkered strip; deals as red ticket cards with dashed edges; featured menu grid with "Add"
 * buttons; warm cream sections, rounded cards, dark footer with hours.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, BadgePercent, MapPin, MessageCircle, Phone, Pizza, Plus } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, hoursSection } from "@/templates/shared/sections";
import { dealsSection, deliveryAreasSection, featuredMenuSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat, whatsappNumber } from "@/templates/ui";
import { ls, t, ui } from "@/lib/i18n";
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

/* Header fixes: the header CTA is hidden on phones (the drawer keeps its own full-width CTA). Brand, nav links and buttons never wrap
 * or shrink, so the brand is not cut to "Slice Ho…" and "Order Now" / "ہمارے بارے میں" stay on one line.
 * The bar is opaque. */
const HEADER_CLS =
  "bg-t-bg [&_.t-btn]:rounded-full max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap [&>div>a:first-child]:shrink-0 [&>div>nav_a]:whitespace-nowrap";

/* Lobster ships one weight; the shared footer headings are bold, uppercase and letter-spaced, which turns
 * the script into a smeared "QUICK LINKS". Show them as normal-case script instead. */
const FOOTER_CLS = "[&_h3.font-heading]:text-lg [&_h3.font-heading]:font-normal [&_h3.font-heading]:normal-case [&_h3.font-heading]:tracking-normal";

/* Centred wrapping rows: 1 / 2 / 3 per row, so 2 or 4 cards do not leave an empty column hugging one side. */
const CARD_ROW = "flex flex-wrap justify-center";
const CARD_COL = "w-full sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]";
/* Same centred rows for the deal tickets (gap-8, 2 per row from md): 3 deals on a tablet no longer leave the
 * third ticket hugging one side. */
const DEAL_COL = "w-full md:w-[calc((100%-2rem)/2)] lg:w-[calc((100%-4rem)/3)]";

/* Every action button is the brand's red pill (brief: "'Order now' red pill"), including the shared About / CTA
 * blocks, the contact form, checkout and the cart drawer, which otherwise use the square theme radius. */
const PILL_BTNS = "[&_.t-btn]:rounded-full";

/* The shared VEG tag (tag-badges.tsx) is white on emerald-600: 3.6:1 at 10px, under AA. One step darker is 5.4:1.
 * Covers the menu cards and the item customizer (both render inside this layout). Drop it once the shared tag is fixed. */
const TAG_CLS = "[&_span.bg-emerald-600]:bg-emerald-700";

/* Floating cart bar on phones: stay clear of the WhatsApp float (size-14 at end-5 = 76px) without squeezing
 * "View order" and the total onto two lines each. */
const CART_BAR_CLS = "pe-20 sm:pe-4 [&>button]:gap-2 [&>button]:px-4 [&>button>span]:whitespace-nowrap";

const L = {
  freeDelivery: ls("Free delivery", "مفت ڈیلیوری"),
  callUs: ls("Call to order", "آرڈر کے لیے کال کریں"),
  findUs: ls("Find us", "ہمیں یہاں پائیں"),
  dealMsg: ls("Hi {shop}! I would like to order the {deal} ({price}).", "السلام علیکم {shop}! مجھے {deal} ({price}) آرڈر کرنی ہے۔"),
  dealSuffix: ls("deal", "ڈیل"),
  viaWhatsApp: ls("(opens WhatsApp)", "(واٹس ایپ پر کھلے گا)"),
};

/* "Family Feast" → "Family Feast deal"; titles that already say deal / ڈیل are kept as they are. */
function dealPhrase(title: string, lang: TemplatePageProps["ctx"]["lang"]) {
  return /\bdeal\b|ڈیل/i.test(title) ? title : `${title} ${t(L.dealSuffix, lang)}`;
}

/* ---------- signature: red checkered strip ---------- */
function Checkered({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("h-4 w-full bg-t-bg [background-image:repeating-conic-gradient(var(--t-primary)_0%_25%,transparent_0%_50%)] [background-size:16px_16px]", className)} />;
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const rc = toRestaurantCtx(ctx);
  const phone = ctx.settings.contact.phone;
  return (
    <OrderProvider host={ctx.host}>
      {/* Lobster (headings) has a single 400 weight: stop the browser faking bold on every font-bold heading. */}
      <div className={cn("flex min-h-screen flex-col bg-t-bg [font-synthesis:none]", PILL_BTNS, TAG_CLS)}>
        <AnnouncementBar ctx={ctx} variant="dark" />
        <SiteHeader
          ctx={ctx}
          variant="light"
          className={HEADER_CLS}
          cta={{ label: ui.orderNow, href: "/menu" }}
          rightSlot={
            <div className="flex items-center gap-2">
              {/* pill only: the long "we are closed now…" notice squeezed the nav; it is shown on /menu and in the hours band */}
              <OpenBadge ctx={ctx} showHours={false} className="hidden shrink-0 flex-nowrap whitespace-nowrap xl:flex [&>span.text-t-muted-fg]:hidden" />
              {phone ? (
                <a href={`tel:${phone}`} className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-t-primary md:inline-flex lg:hidden xl:inline-flex" dir="ltr">
                  <Phone className="size-4" aria-hidden="true" /> {formatPhone(phone)}
                </a>
              ) : null}
              <CartCountLink host={ctx.host} label={t(ui.cart, ctx.lang)} className="shrink-0 whitespace-nowrap rounded-full border border-t-border px-3 py-1.5 text-sm font-medium hover:bg-t-muted" />
            </div>
          }
        />
        <main id="main" className="flex-1">{children}</main>
        <Checkered />
        <SiteFooter ctx={ctx} variant="dark" showHours className={FOOTER_CLS} />
        <CartBar ctx={rc} className={CART_BAR_CLS} />
        <CartDrawer ctx={rc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </OrderProvider>
  );
}

/* ---------- Hero ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const deals = section(ctx, dealsSection);
  const topDeal = deals?.items?.[0];
  // an emptied badge ({ en: "" }) is truthy: map to labels first and drop the empty ones
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <>
      <section className="relative overflow-hidden bg-t-bg">
        <div aria-hidden="true" className="pointer-events-none absolute -end-24 -top-24 size-96 rounded-full bg-t-accent/25 blur-3xl" />
        <Container className="grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
          <div className="t-fade-up">
            {t(h.eyebrow, lang) ? (
              <span className="t-eyebrow inline-flex items-center gap-2">
                <Pizza className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
              </span>
            ) : null}
            <h1 className="font-heading mt-4 text-5xl leading-[1.05] text-t-primary sm:text-6xl lg:text-7xl">{t(h.title, lang)}</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-t-muted-fg rtl:leading-[2]">{t(h.subtitle, lang)}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary rounded-full px-7" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
              <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline rounded-full px-7 text-t-fg" />
            </div>
            {badges.length ? (
              <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3">
                {badges.map((b, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm font-semibold text-t-fg">
                    <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-t-primary/10 text-t-primary [&_svg]:size-4">
                      <Icon name={b.icon} />
                    </span>
                    <bdi>{b.label}</bdi>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute inset-0 -rotate-3 rounded-[2rem] bg-t-accent/30" aria-hidden="true" />
            <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="relative aspect-square w-full rounded-[2rem] object-cover shadow-2xl" fallback={<Pizza className="size-20 opacity-30" />} />
            {topDeal ? (
              <Link href="#deals" className="absolute -bottom-5 -start-3 flex items-center gap-3 rounded-full bg-t-primary py-2 pe-6 ps-2 text-t-primary-fg shadow-xl transition hover:scale-105 sm:-start-8">
                <span className="flex size-11 items-center justify-center rounded-full bg-t-accent text-t-accent-fg">
                  <BadgePercent className="size-5" aria-hidden="true" />
                </span>
                {/* rtl leading: in Nastaliq the badge line otherwise sits on top of the deal title */}
                <span>
                  <span className="block text-xs font-bold opacity-90 rtl:leading-[1.9]"><bdi>{badgeLabel(topDeal.badge, lang) || t(rs.deals, lang)}</bdi></span>
                  <span className="font-heading block text-lg leading-tight rtl:leading-[1.9]">
                    {t(topDeal.title, lang)} · <bdi className="whitespace-nowrap">{formatPKR(topDeal.price, { lang })}</bdi>
                  </span>
                </span>
              </Link>
            ) : null}
          </div>
        </Container>
      </section>
      <Checkered />
    </>
  );
}

/* ---------- Signature: deals as red ticket cards ----------
 * Urdu copy on the tickets, cards and chips gets a size and leading step: Nastaliq at text-xs/text-sm reads cramped.
 * Ticket description is white at 90%: at 80% it was 4.1:1 on the red, under AA for 14px text. */
function Deals({ ctx }: TemplatePageProps) {
  const d = section(ctx, dealsSection);
  if (!d || !d.items?.length) return null;
  const lang = ctx.lang;
  const wa = whatsappNumber(ctx);
  return (
    <section id="deals" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} />
        <ul className={cn(CARD_ROW, "gap-8")}>
          {d.items.map((it, i) => (
            <li key={i} className={cn(DEAL_COL, "relative rounded-[var(--t-radius)] bg-t-primary p-2 text-t-primary-fg shadow-lg")}>
              <span aria-hidden="true" className="absolute -start-3 top-1/2 size-6 -translate-y-1/2 rounded-full bg-t-muted" />
              <span aria-hidden="true" className="absolute -end-3 top-1/2 size-6 -translate-y-1/2 rounded-full bg-t-muted" />
              <div className="flex h-full flex-col rounded-[calc(var(--t-radius)-4px)] border-2 border-dashed border-t-primary-fg/50 p-5">
                {it.image ? <Img src={it.image} alt="" className="mb-4 aspect-[16/9] w-full rounded-[var(--t-radius)] object-cover" /> : null}
                {/* no uppercase: it turned the currency into "SAVE RS 600" */}
                {badgeLabel(it.badge, lang) ? <bdi className="self-start rounded-full bg-t-accent px-3 py-1 text-xs font-extrabold text-t-accent-fg">{badgeLabel(it.badge, lang)}</bdi> : null}
                <h3 className="font-heading mt-3 text-2xl">{t(it.title, lang)}</h3>
                <p className="mb-4 mt-2 text-sm leading-relaxed text-t-primary-fg/90 rtl:text-[15px] rtl:leading-7">{t(it.description, lang)}</p>
                {/* wraps: at 1024 the three tickets are ~240px inside, and the Urdu "2,999 روپے" plus "ابھی آرڈر کریں"
                    (~290px) pushed the button out of the ticket */}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-t-primary-fg/40 pt-4">
                  <bdi className="font-heading whitespace-nowrap text-3xl">{formatPKR(it.price, { lang })}</bdi>
                  {/* deals are not menu items, so /menu was a dead end for them: the deal is ordered over WhatsApp
                      with a prefilled message (no WhatsApp/phone set → the menu) */}
                  {wa ? (
                    <a
                      href={whatsappLink(wa, t(L.dealMsg, lang).replace("{shop}", ctx.tenant.name).replace("{deal}", dealPhrase(t(it.title, lang), lang)).replace("{price}", formatPKR(it.price, { lang })))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="t-btn t-btn-accent shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm"
                    >
                      <MessageCircle className="size-4" aria-hidden="true" /> {t(ui.orderNow, lang)}
                      <span className="sr-only"> {t(L.viaWhatsApp, lang)}</span>
                    </a>
                  ) : (
                    <Link href="/menu" className="t-btn t-btn-accent shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm">
                      {t(ui.orderNow, lang)}
                    </Link>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured menu grid with "Add" buttons ---------- */
async function FeaturedMenu({ ctx }: TemplatePageProps) {
  const fm = section(ctx, featuredMenuSection);
  if (!fm) return null;
  const items = await getFeaturedItems(ctx.tenant.id, fm.count || 6);
  if (!items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="menu" className="py-16 sm:py-20">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={fm.eyebrow} title={fm.title} align="left" lang={lang} className="mb-0" />
          <CtaButton value={fm.cta} ctx={ctx} className="t-btn t-btn-outline rounded-full text-t-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
        </div>
        <ul className={cn(CARD_ROW, "gap-6")}>
          {items.map((it) => {
            const name = t(it.name, lang);
            return (
              <li key={it.id} className={cn(CARD_COL, "t-card group flex flex-col overflow-hidden")}>
                <Link href={`/menu#item-${it.slug}`} className="relative block aspect-[4/3] overflow-hidden">
                  <Img src={it.imageUrl ?? ""} alt={name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" fallback={<Pizza className="size-10 opacity-30" />} />
                  <TagBadges tags={it.tags} lang={lang} className="absolute start-3 top-3" />
                </Link>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-heading text-xl">{name}</h3>
                  {t(it.description, lang) ? <p className="mt-1 line-clamp-2 text-sm text-t-muted-fg rtl:text-[15px] rtl:leading-7">{t(it.description, lang)}</p> : null}
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <span className="text-lg font-extrabold text-t-primary">
                      {/* "From Rs 850" in English, "Rs 850 سے شروع" in Urdu (rs.fromSuffix follows the amount there) */}
                      {it.sizes.length > 1 && lang !== "ur" ? <span className="me-1 text-xs font-normal text-t-muted-fg">{t(rs.fromSuffix, lang)}</span> : null}
                      <bdi>{formatPKR(itemStartingPrice(it), { lang })}</bdi>
                      {it.sizes.length > 1 && lang === "ur" ? <span className="ms-1 text-xs font-normal text-t-muted-fg">{t(rs.fromSuffix, lang)}</span> : null}
                    </span>
                    <Link href={`/menu#item-${it.slug}`} className="t-btn t-btn-primary h-9 rounded-full px-4 text-sm" aria-label={`${t(rs.add, lang)} ${name}`}>
                      <Plus className="size-4" aria-hidden="true" /> {t(rs.add, lang)}
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Delivery areas ---------- */
async function DeliveryAreas({ ctx }: TemplatePageProps) {
  const d = section(ctx, deliveryAreasSection);
  if (!d) return null;
  const zones = await getDeliveryZones(ctx.tenant.id);
  const lang = ctx.lang;
  const r = ctx.settings.restaurant;
  const chip = "inline-flex items-center rounded-full bg-t-muted px-2.5 py-1 text-xs font-semibold text-t-fg rtl:text-[13px]";
  /* 2 / 4 / 8 zones: two per row in a narrower list, so 4 zones are a 2 × 2 block (not 3 + a lone centred card)
   * and the fee / minimum / time chips fit on one line. Other counts keep the 3-up centred rows. */
  const twoUp = zones.length % 2 === 0 && zones.length % 3 !== 0;
  return (
    <section id="delivery" className="border-y border-t-border bg-t-bg py-16 sm:py-20">
      <Container>
        <SectionHeading title={d.title} subtitle={d.text} lang={lang} />
        {zones.length ? (
          <ul className={cn(CARD_ROW, "gap-6", twoUp && "mx-auto max-w-5xl")}>
            {zones.map((z) => (
              <li key={z.id} className={cn(twoUp ? "w-full sm:w-[calc((100%-1.5rem)/2)]" : CARD_COL, "t-card flex items-start gap-4 p-5")}>
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-t-primary/10 text-t-primary">
                  <MapPin className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-heading text-xl">{t(z.name, ctx.lang)}</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className={cn(chip, z.fee === 0 && "bg-t-accent text-t-accent-fg")}>{z.fee === 0 ? t(L.freeDelivery, lang) : `${t(ui.deliveryFee, lang)} ${formatPKR(z.fee, { lang })}`}</span>
                    {z.minOrder > 0 ? <span className={chip}>{t(rs.minOrder, lang)} {formatPKR(z.minOrder, { lang })}</span> : null}
                    {z.etaMins ? <span className={chip}>{z.etaMins} {t(rs.mins, lang)}</span> : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mx-auto flex max-w-lg flex-wrap justify-center gap-2">
            <span className={chip}>{t(ui.deliveryFee, lang)} {formatPKR(r.defaultDeliveryFee, { lang })}</span>
            {r.minDeliveryOrder > 0 ? <span className={chip}>{t(rs.minOrder, lang)} {formatPKR(r.minDeliveryOrder, { lang })}</span> : null}
            <span className={chip}>{r.prepTimeMins} {t(rs.mins, lang)}</span>
          </div>
        )}
      </Container>
    </section>
  );
}

/* ---------- Hours: dark band ---------- */
function Hours({ ctx }: TemplatePageProps) {
  const hs = section(ctx, hoursSection);
  if (!hs) return null;
  const lang = ctx.lang;
  const c = ctx.settings.contact;
  return (
    <section id="hours" className="bg-t-dark py-16 text-t-dark-fg sm:py-20">
      <Container className="grid gap-10 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 className="font-heading text-4xl sm:text-5xl">{t(hs.title, lang)}</h2>
          {/* light: the closed notice stays readable on this dark band */}
          <OpenBadge ctx={ctx} light className="mt-5" />
          {/* a list, not a <dl>: the icon-only <dt> gave screen readers an empty term.
              Urdu labels get text-sm + loose leading: at text-xs the Nastaliq label touched the value below. */}
          <ul className="mt-8 space-y-4 text-sm">
            {c.phone ? (
              <li className="flex items-center gap-3">
                <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-t-primary text-t-primary-fg">
                  <Phone className="size-4" />
                </span>
                <div>
                  <span className="block text-xs uppercase tracking-wider text-t-dark-fg/70 rtl:text-sm rtl:leading-loose rtl:tracking-normal">{t(L.callUs, lang)}</span>
                  <a href={`tel:${c.phone}`} className="font-heading text-xl hover:text-t-accent" dir="ltr">
                    {formatPhone(c.phone)}
                  </a>
                </div>
              </li>
            ) : null}
            {c.address ? (
              <li className="flex items-center gap-3">
                <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-t-primary text-t-primary-fg">
                  <MapPin className="size-4" />
                </span>
                <div>
                  <span className="block text-xs uppercase tracking-wider text-t-dark-fg/70 rtl:text-sm rtl:leading-loose rtl:tracking-normal">{t(L.findUs, lang)}</span>
                  {/* shared formatter: no "Main Boulevard, Lahore, Lahore" when the address already names the city */}
                  <bdi className="block rtl:leading-loose">{sitePlace(ctx).full}</bdi>
                </div>
              </li>
            ) : null}
          </ul>
        </div>
        <div className="rounded-[var(--t-radius)] border border-t-dark-fg/10 bg-t-dark-fg/5 p-6">
          <HoursTable ctx={ctx} light showStatus={false} />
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
        process: () => <ProcessBlock ctx={ctx} variant="steps" className="bg-t-muted" />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" />,
        gallery: () => <GalleryBlock ctx={ctx} variant="grid" columns={4} className="bg-t-muted" />,
        deliveryAreas: () => <DeliveryAreas ctx={ctx} />,
        hours: () => <Hours ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className="bg-t-muted" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
