/**
 * pizza-03 "PizzaGo" (#903)
 * Fast-delivery app style: orange header with a "deliver to" location chip, quick-order card
 * over an orange gradient with an ETA badge and deal chips, delivery areas as a fee chip cloud,
 * app-style step cards, pill everything and an order bar pinned to the bottom on mobile.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bike, MapPin, MessageCircle, Phone, Pizza, Search, ShoppingBag, Timer, Utensils } from "lucide-react";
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
import { OrderBar } from "./order-bar";
import { MenuItemCard } from "@/modules/restaurant/ui/menu-item-card";
import { toRestaurantCtx } from "@/modules/restaurant/types";
import { rs } from "@/modules/restaurant/strings";
import { getDeliveryZones, getFeaturedItems } from "@/modules/restaurant/queries";

/* Header fixes on the orange bar:
 * - the unlayered `.t-btn-primary` beats utilities, so the white "Order Now" pill needs `!` (it rendered as
 *   bare white text on orange); the unlayered `.t-btn{display:inline-flex}` also beats `hidden md:inline-flex`,
 *   so the CTA is re-hidden on phones (the drawer and the bottom order bar keep their own).
 * - the current page is a translucent white pill; the dark nav variant also underlines it, which doubled the
 *   marker (pill + underline), so the underline is dropped.
 * - brand, nav links and the right-slot pills never wrap or shrink. */
const HEADER_CLS = cn(
  "border-b-0 bg-t-primary text-t-primary-fg [&_nav_a]:rounded-full",
  "[&>div>div>.t-btn-primary]:rounded-full [&>div>div>.t-btn-primary]:bg-t-primary-fg! [&>div>div>.t-btn-primary]:text-t-primary! [&>div>div>.t-btn-primary:hover]:opacity-90",
  "max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap [&>div>a:first-child]:shrink-0 [&>div>nav_a]:whitespace-nowrap",
  "[&>div>nav_a[aria-current=page]]:bg-t-primary-fg/20 [&>div>nav_a[aria-current=page]]:text-t-primary-fg [&>div>nav_a[aria-current=page]]:no-underline",
  // the closed mobile drawer sits just off-screen and its shadow-2xl bled a grey band down the right edge of phones
  "[&_#mobile-nav[aria-hidden=true]>div:last-child]:shadow-none",
);

/* Centred wrapping rows (1 / 2 / 3 per row), so 2, 4 or 5 cards do not leave empty columns hugging one side. */
const CARD_ROW = "flex flex-wrap justify-center";
const CARD_COL = "w-full sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]";

/* Same centred rows for the shared testimonials grid (gap-5), which otherwise leaves 5 reviews as 3 + an orphan 2.
 * The cards are `h-full`, which cannot resolve in a flex row and blocks stretching (uneven card heights), so h-auto. */
const TESTIMONIAL_ROWS =
  "[&_.grid]:flex [&_.grid]:flex-wrap [&_.grid]:justify-center [&_.grid>*]:h-auto [&_.grid>*]:w-full sm:[&_.grid>*]:w-[calc((100%-1.25rem)/2)] lg:[&_.grid>*]:w-[calc((100%-2.5rem)/3)]";

/** Latin runs without Urdu (an English badge, a seed description) are isolated so the RTL page does not flip "30-min delivery" into "min delivery-30". */
function Iso({ children }: { children: React.ReactNode }) {
  return <bdi>{children}</bdi>;
}

const L = {
  freeDelivery: ls("Free delivery", "مفت ڈیلیوری"),
  deliverTo: ls("Deliver to", "ڈیلیوری"),
  quickOrder: ls("Start your order", "آرڈر شروع کریں"),
  // prepTimeMins is kitchen time only (checkout adds the zone ETA on top), so it is not labelled "delivery"
  prepTime: ls("Prep time", "تیاری کا وقت"),
};

/* ---------- Layout: orange app chrome + always-visible order bar ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const rc = toRestaurantCtx(ctx);
  const lang = ctx.lang;
  const c = ctx.settings.contact;
  return (
    <OrderProvider host={ctx.host}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="dark" />
        <SiteHeader
          ctx={ctx}
          variant="dark"
          cta={{ label: ui.orderNow, href: "/menu" }}
          className={HEADER_CLS}
          rightSlot={
            <div className="flex items-center gap-2">
              {c.city ? (
                // the chip needs room: hidden at lg (nav + CTA visible, less space) and shown again at xl
                <span className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-t-primary-fg/15 px-3 py-1.5 text-xs font-semibold sm:inline-flex lg:hidden xl:inline-flex">
                  <MapPin className="size-3.5" aria-hidden="true" /> {t(L.deliverTo, lang)}: <bdi>{sitePlace(ctx).city}</bdi>
                </span>
              ) : null}
              <CartCountLink host={ctx.host} label={t(ui.cart, lang)} className="shrink-0 whitespace-nowrap rounded-full bg-t-primary-fg/15 px-3 py-1.5 text-sm font-semibold hover:bg-t-primary-fg/25" />
            </div>
          }
        />
        {/* two plain (no background) home sections in a row stacked their paddings into a ~160px white gap (featured
            menu -> process, gallery -> delivery areas): the second drops its top padding. Matched by id, so a reordered home still works. */}
        <main id="main" className="flex-1 [&>:is(#menu,#process,#gallery,#delivery,#testimonials)+:is(#menu,#process,#gallery,#delivery,#testimonials)]:pt-0">
          {children}
        </main>
        {/* room for the mobile order bar goes on the dark footer: as `main` padding it showed as a white strip between
            the last section (the CTA banner) and the footer */}
        <SiteFooter ctx={ctx} variant="dark" showHours className="pb-16 md:pb-0" />
        {/* always-visible order bar (mobile, not on checkout); the cart bar stacks above it once items are added */}
        <OrderBar orderLabel={t(ui.orderNow, lang)} callLabel={t(ui.callNow, lang)} phone={c.phone || undefined} />
        {/* above the mobile order bar; pe-20 clears the WhatsApp float (76px). Below 420px the shared bar hides the
            "View order" words, which left its bag icon floating alone mid-bar: it now sits beside the total. */}
        <CartBar ctx={rc} className="pb-20 pe-20 sm:pe-4 md:pb-6 max-[419px]:[&>button>span:nth-child(2)]:ms-auto" />
        <CartDrawer ctx={rc} />
        {/* lift the float above the mobile order bar: the unlayered `.t-fab` bottom beats `bottom-*` utilities,
            so use its --t-fab-offset hook (the float sat on top of the bar and hid the call button) */}
        <div className="max-md:[--t-fab-offset:3.75rem]">
          <WhatsAppFloat ctx={ctx} />
        </div>
      </div>
    </OrderProvider>
  );
}

/* ---------- Hero: quick-order card over an orange gradient ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const deals = section(ctx, dealsSection);
  const r = ctx.settings.restaurant;
  const types: { label: string; icon: React.ReactNode }[] = [];
  if (r.delivery) types.push({ label: t(ui.delivery, lang), icon: <Bike className="size-4" aria-hidden="true" /> });
  if (r.pickup) types.push({ label: t(ui.pickup, lang), icon: <ShoppingBag className="size-4" aria-hidden="true" /> });
  if (r.dineIn) types.push({ label: t(ui.dineIn, lang), icon: <Utensils className="size-4" aria-hidden="true" /> });
  // an emptied badge ({ en: "" }) is truthy: map to labels first and drop the empty ones
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="relative overflow-hidden bg-t-primary text-t-primary-fg">
      <div aria-hidden="true" className="pointer-events-none absolute -end-20 -top-20 size-80 rounded-full bg-t-primary-fg/15 blur-2xl" />
      {/* warm glow only: the former green accent blob mixed with the orange into a muddy olive-brown smudge */}
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 start-1/4 size-80 rounded-full bg-t-primary-fg/10 blur-3xl" />
      <Container className="relative grid items-center gap-10 py-12 lg:grid-cols-[1.1fr_1fr] lg:py-20">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? <span className="inline-flex rounded-full bg-t-primary-fg/20 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] rtl:tracking-normal">{t(h.eyebrow, lang)}</span> : null}
          <h1 className="font-heading mt-4 text-balance text-4xl font-extrabold leading-[1.1] sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mt-4 max-w-xl text-lg leading-8 opacity-90">{t(h.subtitle, lang)}</p>
          {badges.length ? (
            <ul className="mt-6 flex flex-wrap gap-2">
              {badges.map((b, i) => (
                <li key={i} className="inline-flex items-center gap-1.5 rounded-full bg-t-primary-fg/15 px-3 py-1.5 text-sm font-semibold">
                  <span className="[&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  <Iso>{b.label}</Iso>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {/* quick-order card */}
        <div className="rounded-[var(--t-radius)] bg-t-card p-5 text-t-fg shadow-2xl sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-bold uppercase tracking-wider text-t-muted-fg rtl:tracking-normal">{t(L.quickOrder, lang)}</span>
            <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-t-accent px-3 py-1 text-xs font-bold text-t-accent-fg">
              <Timer className="size-3.5" aria-hidden="true" /> <span className="sr-only">{t(L.prepTime, lang)}:</span> {r.prepTimeMins} {t(rs.mins, lang)}
            </span>
          </div>
          <Link href="/menu" className="t-input mt-4 flex items-center gap-2 text-t-muted-fg transition hover:border-t-primary">
            <Search className="size-4 shrink-0" aria-hidden="true" /> {t(rs.searchMenu, lang)}
          </Link>
          {types.length ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {types.map((ty) => (
                <li key={ty.label} className="inline-flex items-center gap-1.5 rounded-full bg-t-muted px-3 py-1.5 text-xs font-semibold">
                  {ty.icon} {ty.label}
                </li>
              ))}
            </ul>
          ) : null}
          {deals?.items?.length ? (
            <ul className="mt-5 space-y-2">
              {deals.items.slice(0, 3).map((it, i) => (
                <li key={i}>
                  {/* plain <a>: a hash-only next/link did nothing here (no scroll, URL unchanged) */}
                  <a href="#deals" className="flex items-center justify-between gap-3 rounded-[var(--t-radius)] bg-t-muted px-4 py-3 text-sm font-semibold transition hover:bg-t-accent/15">
                    {/* no `truncate`: its overflow:hidden clipped the tall Nastaliq glyphs of Urdu titles, leaving a stray
                        mark that read as a comma ("اسٹوڈنٹ ڈیل ،"); deal titles are short, so they may wrap instead */}
                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      <Pizza className="size-4 shrink-0 text-t-primary" aria-hidden="true" />
                      <span className="min-w-0 flex-1 break-words">{t(it.title, lang)}</span>
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-t-primary">{formatPKR(it.price, { lang })}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary flex-1 whitespace-nowrap rounded-full" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline whitespace-nowrap rounded-full text-t-fg" />
          </div>
          <OpenBadge ctx={ctx} className="mt-4" />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Deals: app-style cards ---------- */
function Deals({ ctx }: TemplatePageProps) {
  const d = section(ctx, dealsSection);
  if (!d || !d.items?.length) return null;
  const lang = ctx.lang;
  return (
    <section id="deals" className="scroll-mt-20 bg-t-muted py-14 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} align="left" lang={lang} />
        <ul className={cn(CARD_ROW, "gap-5")}>
          {d.items.map((it, i) => (
            <li key={i} className={cn(CARD_COL, "flex flex-col overflow-hidden rounded-[var(--t-radius)] bg-t-card shadow-sm transition hover:-translate-y-1 hover:shadow-lg")}>
              <div className="relative">
                <Img src={it.image} alt="" className="aspect-[16/9] w-full object-cover" fallback={<Pizza className="size-10 opacity-30" aria-hidden="true" />} />
                {badgeLabel(it.badge, lang) ? (
                  <span className="absolute start-3 top-3 rounded-full bg-t-accent px-3 py-1 text-xs font-bold text-t-accent-fg shadow">
                    <Iso>{badgeLabel(it.badge, lang)}</Iso>
                  </span>
                ) : null}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-heading text-lg font-bold">{t(it.title, lang)}</h3>
                <p className="mt-1 text-sm leading-relaxed text-t-muted-fg">
                  <Iso>{t(it.description, lang)}</Iso>
                </p>
                <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                  <span className="whitespace-nowrap text-2xl font-extrabold text-t-primary">{formatPKR(it.price, { lang })}</span>
                  <Link href="/menu" className="t-btn t-btn-primary h-10 shrink-0 whitespace-nowrap rounded-full px-5 text-sm">
                    {t(ui.orderNow, lang)}
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured menu: module menu cards in centred rows, one "full menu" button ----------
 * The shared FeaturedItems block added its own "See full menu" twice (header link and a phone-only
 * full-width button that the unlayered `.t-btn` shows on desktop too), on top of this section's CTA,
 * and 2 featured items left an empty third column. */
async function FeaturedMenu({ ctx }: TemplatePageProps) {
  const fm = section(ctx, featuredMenuSection);
  if (!fm) return null;
  const items = await getFeaturedItems(ctx.tenant.id, fm.count || 6);
  if (!items.length) return null;
  const lang = ctx.lang;
  const rc = toRestaurantCtx(ctx);
  return (
    <section id="menu" className="scroll-mt-20 py-14 sm:py-20">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={fm.eyebrow} title={fm.title} align="left" lang={lang} className="mb-0" />
          <CtaButton value={fm.cta} ctx={ctx} className="t-btn t-btn-outline whitespace-nowrap rounded-full px-6 text-t-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
        </div>
        <ul className={cn(CARD_ROW, "gap-5")}>
          {items.map((item) => (
            <li key={item.id} className={cn(CARD_COL, "flex [&>*]:w-full [&_.t-btn]:rounded-full [&_.t-card]:shadow-sm [&_.t-card]:transition [&_.t-card:hover]:shadow-lg")}>
              <MenuItemCard item={item} ctx={rc} />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Delivery areas: fee chip cloud ---------- */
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
          <ul className="mx-auto flex max-w-4xl flex-wrap justify-center gap-3">
            {zones.map((z) => (
              // pin + a wrapping details column: on phones the min order / ETA wrap under the zone name, not under the pin
              <li key={z.id} className="flex items-center gap-2 rounded-[1.5rem] border border-t-border bg-t-card py-2 pe-4 ps-2 text-sm shadow-sm max-sm:w-full">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-t-primary/10 text-t-primary">
                  <MapPin className="size-4" aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-bold">{t(z.name, ctx.lang)}</span>
                  <span className={cn("whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold", z.fee === 0 ? "bg-t-accent text-t-accent-fg" : "bg-t-muted text-t-muted-fg")}>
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
            <span className="rounded-full bg-t-muted px-3 py-1.5 text-sm font-semibold">
              {t(ui.deliveryFee, lang)} {formatPKR(r.defaultDeliveryFee, { lang })}
            </span>
            {r.minDeliveryOrder > 0 ? (
              <span className="rounded-full bg-t-muted px-3 py-1.5 text-sm font-semibold">
                {t(rs.minOrder, lang)} {formatPKR(r.minDeliveryOrder, { lang })}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-t-accent px-3 py-1.5 text-sm font-semibold text-t-accent-fg">
              <Timer className="size-4" aria-hidden="true" /> {t(L.prepTime, lang)} {r.prepTimeMins} {t(rs.mins, lang)}
            </span>
          </div>
        )}
      </Container>
    </section>
  );
}

/* ---------- Hours: app card ---------- */
function Hours({ ctx }: TemplatePageProps) {
  const hs = section(ctx, hoursSection);
  if (!hs) return null;
  const lang = ctx.lang;
  const c = ctx.settings.contact;
  const r = ctx.settings.restaurant;
  const wa = whatsappNumber(ctx);
  return (
    <section id="hours" className="scroll-mt-20 bg-t-muted py-14 sm:py-20">
      <Container className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-[var(--t-radius)] bg-t-card p-6 shadow-sm lg:col-span-2">
          {/* no table status pill: the orange card's OpenBadge already shows it ("Open now" appeared twice) */}
          <HoursTable ctx={ctx} headingLevel="h2" title={t(hs.title, lang)} showStatus={false} />
        </div>
        <div className="flex flex-col gap-4 rounded-[var(--t-radius)] bg-t-primary p-6 text-t-primary-fg">
          {/* the shared closed notice is text-t-muted-fg (grey on orange, unreadable); the table already lists the times.
              compact: the short "Schedule for later" notice fits this narrow card (`light` would tint it t-dark-fg, not primary-fg) */}
          <OpenBadge ctx={ctx} showHours={false} compact className="[&>span.text-t-muted-fg]:text-t-primary-fg/90" />
          {c.phone ? (
            <a href={`tel:${c.phone}`} dir="ltr" className="flex items-center gap-2 self-start text-2xl font-extrabold">
              <Phone className="size-5 shrink-0" aria-hidden="true" /> {formatPhone(c.phone)}
            </a>
          ) : null}
          {c.address ? (
            <p className="flex items-start gap-2 text-sm opacity-90">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <bdi>{sitePlace(ctx).full}</bdi>
            </p>
          ) : null}
          {/* delivery promise + a WhatsApp action: the card is stretched to the table height and was a large empty
              orange block above its single button on desktop */}
          <p className="flex items-center gap-2 border-t border-t-primary-fg/25 pt-4 text-sm font-semibold">
            <Timer className="size-4 shrink-0" aria-hidden="true" /> {t(L.prepTime, lang)}: {r.prepTimeMins} {t(rs.mins, lang)}
          </p>
          <div className="mt-auto flex flex-wrap gap-2">
            <Link href="/menu" className="t-btn flex-1 whitespace-nowrap rounded-full bg-t-primary-fg px-5 text-t-primary hover:opacity-90">
              {t(ui.orderNow, lang)} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
            {wa ? (
              <a href={whatsappLink(wa)} target="_blank" rel="noopener noreferrer" className="t-btn flex-1 whitespace-nowrap rounded-full border border-t-primary-fg/60 bg-transparent px-5 text-t-primary-fg hover:bg-t-primary-fg/10">
                <MessageCircle className="size-4" aria-hidden="true" /> {t(ui.whatsapp, lang)}
              </a>
            ) : null}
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
          <ProcessBlock
            ctx={ctx}
            variant="steps"
            className="[&_ol>li]:rounded-[var(--t-radius)] [&_ol>li]:bg-t-muted [&_ol>li]:p-6 [&_ol>li_span:first-child]:bg-t-primary [&_ol>li_span:first-child]:text-t-primary-fg"
          />
        ),
        about: () => <AboutBlock ctx={ctx} variant="split" className="scroll-mt-20 bg-t-muted [&_img]:rounded-[var(--t-radius)]" />,
        gallery: () => <GalleryBlock ctx={ctx} variant="strip" />,
        deliveryAreas: () => <DeliveryAreas ctx={ctx} />,
        hours: () => <Hours ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={3} className={TESTIMONIAL_ROWS} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" className="[&_.t-btn]:rounded-full" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
