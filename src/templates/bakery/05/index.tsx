/**
 * bakery-05 "Morning Bun" (#1205)
 * Cozy cafe-bakery: cream and sage with DM Serif headings, pickup-first ordering, featured
 * bakes shown as coffee-pairing cards and a hanging cafe-sign block for hours and location.
 */
import type { ReactNode } from "react";
import { ArrowRight, Coffee, Croissant, MapPin, Plus, ShoppingBag, Timer } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, hoursSection } from "@/templates/shared/sections";
import { customCakeSection, deliveryAreasSection, featuredMenuSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn, formatPKR, karachiNow } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, GalleryBlock, HoursTable, ProcessBlock, SiteFooter, SiteHeader, TestimonialsBlock } from "@/modules/shared/ui";
import { sitePlace } from "@/modules/shared/ui/contact-info";
import { getDeliveryZones, getFeaturedItems } from "@/modules/restaurant/queries";
import { itemStartingPrice, toRestaurantCtx } from "@/modules/restaurant/types";
import { rs } from "@/modules/restaurant/strings";
import { OrderProvider } from "@/modules/restaurant/ui/order-provider";
import { CartBar } from "@/modules/restaurant/ui/cart-bar";
import { CartDrawer } from "@/modules/restaurant/ui/cart-drawer";
import { CartCountLink } from "@/modules/restaurant/ui/cart-count";
import { TagBadges } from "@/modules/restaurant/ui/tag-badges";
import { CafeStatus } from "./cafe-status";

type Lang = TemplatePageProps["ctx"]["lang"];

/** Decorative pairing suggestions shown on the menu cards (cycled by position). */
const PAIRINGS: LocalizedString[] = [
  { en: "Flat white", ur: "فلیٹ وائٹ" },
  { en: "Cappuccino", ur: "کیپوچینو" },
  { en: "Karak chai", ur: "کڑک چائے" },
  { en: "Cold brew", ur: "کولڈ برو" },
];

/** "Pairs with X" / "X کے ساتھ لاجواب": Urdu puts the drink first, so the phrase is built per language. */
function pairingLabel(drink: LocalizedString, lang: Lang) {
  const d = t(drink, lang);
  return lang === "ur" ? `${d} کے ساتھ لاجواب` : `Pairs with ${d}`;
}

/** Accessible name of a card's Add link: "Add Chicken Patties" / "چکن پیٹیز شامل کریں" (Urdu puts the verb last). */
function addLabel(name: string, lang: Lang) {
  return lang === "ur" ? `${name} ${t(rs.add, lang)}` : `${t(rs.add, lang)} ${name}`;
}

const HEADER_CTA: LocalizedString = { en: "Order for pickup", ur: "پک اپ آرڈر کریں" };
/** /menu with the order type preset to Pickup (read on the client by useOrderTypeFromUrl, so ISR pages stay cached). */
const PICKUP_MENU = "/menu?type=pickup";
const FREE: LocalizedString = { en: "Free", ur: "مفت" };
const DELIVERY_EYEBROW: LocalizedString = { en: "Delivery", ur: "ڈیلیوری" };
const STRIP_LINE: LocalizedString = { en: "Fresh coffee and bakes every morning", ur: "ہر صبح تازہ کافی اور بیکری" };
const PICKUP_AVAILABLE: LocalizedString = { en: "Pickup available at the counter", ur: "کاؤنٹر سے پک اپ بھی دستیاب" };

/* nextOpening / OpensLine moved to ./cafe-status.tsx (client: live "Open now" on ISR-cached pages). */

/*
 * Header: opaque cream. The desktop CTA is hidden below md (the
 * unlayered .t-btn beats the shared `hidden md:inline-flex`); the drawer keeps its own CTA. Brand, nav
 * links and the CTA never shrink or wrap.
 */
const HEADER_CLS =
  "border-b border-t-border bg-t-bg [&_a>span.font-heading]:font-normal [&_a>span.font-heading]:tracking-wide [&_nav_a]:text-t-primary max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap [&>div>a:first-child]:shrink-0 [&>div>nav_a]:whitespace-nowrap";

/* DM Serif Display ships one weight: footer headings are normal-case serif instead of faux-bold uppercase. */
const FOOTER_CLS = "[&_h3.font-heading]:text-lg [&_h3.font-heading]:font-normal [&_h3.font-heading]:normal-case [&_h3.font-heading]:tracking-normal";

/* Own eyebrows: letter-spacing breaks Nastaliq joining, so RTL uses normal tracking at a readable size. */
const EYEBROW = "text-xs font-semibold uppercase tracking-[0.3em] text-t-primary rtl:text-sm rtl:tracking-normal";

/* A last odd card in the 2-column grid spans both columns and is centred at card width (no orphan on one side). */
const CENTER_ORPHAN =
  "sm:[&_.grid>:last-child:nth-child(odd)]:col-span-2 sm:[&_.grid>:last-child:nth-child(odd)]:mx-auto sm:[&_.grid>:last-child:nth-child(odd)]:w-[calc(50%-0.625rem)]";

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const rc = toRestaurantCtx(ctx);
  const r = ctx.settings.restaurant;
  // pickup-first cafe: a fresh visitor's checkout starts on Pickup (no delivery minimum blocking a coffee + croissant
  // order), and "Order for pickup" also switches a returning visitor's stored Delivery to Pickup (?type=pickup).
  // When the cafe turns pickup off, the provider falls back as usual and the CTA is a plain "Order now".
  const pickup = r.pickup;
  return (
    <OrderProvider host={ctx.host} defaultOrderType={pickup ? "PICKUP" : r.delivery ? "DELIVERY" : "DINE_IN"}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg [font-synthesis:none]">
        <AnnouncementBar ctx={ctx} variant="primary" />
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={pickup ? { label: HEADER_CTA, href: PICKUP_MENU } : { label: ui.orderNow, href: "/menu" }}
          /* icon-only; the localized label becomes the link's accessible name (the default was English "Your order") */
          rightSlot={<CartCountLink host={ctx.host} label={t(rs.yourOrder, ctx.lang)} className="shrink-0 px-2 py-2 text-sm font-medium text-t-primary [&>span:not(.absolute)]:sr-only" />}
          className={HEADER_CLS}
        />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="light" className={FOOTER_CLS} />
        {/* the checkout page has its own order summary; the floating bar only covered its fields there */}
        <CartBar ctx={rc} className="pb-20 sm:pb-6" />
        <CartDrawer ctx={rc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </OrderProvider>
  );
}

/* ---------- Hero: calm serif headline + cozy cafe photo ---------- */
function Hero({ ctx, bandBelow }: TemplatePageProps & { bandBelow?: boolean }) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const prep = ctx.settings.restaurant.prepTimeMins;
  return (
    <section className="bg-t-bg">
      {/* bottom padding is kept short when the next section continues on the same cream (it brings its own top
          padding); above a muted band the hero mirrors its top padding, so the photo does not sit on the band edge */}
      <Container className={cn("grid items-center gap-12 pt-12 sm:pt-16 lg:grid-cols-[1fr_1.05fr] lg:pt-20", bandBelow ? "pb-12 sm:pb-16 lg:pb-20" : "pb-8 lg:pb-12")}>
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? <span className={EYEBROW}>{t(h.eyebrow, lang)}</span> : null}
          {/* Nastaliq swashes overhang the start edge: Urdu gets a little start padding and one size down on desktop */}
          <h1 className="font-heading mt-5 text-balance text-4xl font-normal leading-[1.15] sm:text-5xl lg:text-6xl rtl:leading-[1.6] rtl:ps-3 rtl:lg:text-[3.25rem]">{t(h.title, lang)}</h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-t-muted-fg rtl:leading-9">{t(h.subtitle, lang)}</p>
          {/* below 360px the long "Order ahead, skip the queue" label wrapped to two lines: tighter padding and text-sm there */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            {/* the .t-btn padding as is: an extra py-3 overrode its taller-text RTL split and made the Urdu button 54px
                against 46px for every other button */}
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary max-[359px]:px-4! max-[359px]:text-sm!" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="inline-flex items-center gap-1 text-sm font-semibold text-t-primary underline-offset-4 hover:underline" />
          </div>
          {/* two aligned columns (one below 360px): a wrapping row left "Halal certified" alone on a second line (640, 1280-1440) */}
          <ul className="mt-9 grid w-fit grid-cols-[repeat(2,auto)] items-center gap-x-3 gap-y-3 text-sm text-t-muted-fg max-[359px]:grid-cols-1 min-[400px]:gap-x-8">
            {ctx.settings.restaurant.pickup ? (
              <li className="inline-flex items-center gap-2">
                <ShoppingBag className="size-4 text-t-primary" aria-hidden="true" /> {t(ui.pickup, lang)}
              </li>
            ) : null}
            {prep ? (
              <li className="inline-flex items-center gap-2">
                <Timer className="size-4 text-t-primary" aria-hidden="true" /> {t(rs.eta, lang)}: {prep} {t(rs.mins, lang)}
              </li>
            ) : null}
            {h.badges?.map((b, i) => (
              <li key={i} className="inline-flex items-center gap-2">
                <span className="text-t-primary [&_svg]:size-4">
                  <Icon name={b.icon} />
                </span>
                {badgeLabel(b.text, lang)}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative">
          <span className="absolute -top-5 end-6 hidden size-24 rounded-full bg-t-accent/50 lg:block" aria-hidden="true" />
          <Img
            src={h.image}
            loading="eager"
            fetchPriority="high"
            alt=""
            className="relative aspect-[4/5] w-full rounded-[2rem] object-cover shadow-sm sm:aspect-[4/3] lg:aspect-square"
            fallback={<Coffee className="size-14 text-t-primary/40" aria-hidden="true" />}
          />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: featured bakes as coffee-pairing cards ---------- */
async function PairingMenu({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredMenuSection);
  if (!d) return null;
  const items = await getFeaturedItems(ctx.tenant.id, d.count || 6);
  if (!items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="menu" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} className="[&_h2]:font-normal" />
        {/* centred wrapping rows (1 / 2 / 3 per row), so 2 bakes do not leave an empty column on one side; exactly 4
            would leave a lone card under a row of 3, so they sit 2 + 2 up to xl and in one row of 4 on wide screens */}
        <ul className="flex flex-wrap justify-center gap-6">
          {items.map((item, i) => {
            const name = t(item.name, lang);
            const desc = t(item.description, lang);
            const multi = item.sizes.length > 1;
            return (
              <li
                key={item.id}
                className={cn(
                  "relative flex w-full flex-col overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-card transition hover:shadow-md sm:w-[calc((100%-1.5rem)/2)]",
                  items.length === 4 ? "xl:w-[calc((100%-4.5rem)/4)]" : "lg:w-[calc((100%-3rem)/3)]",
                )}
              >
                {/* the photo repeats the Add link below, so it is skipped by keyboard and screen readers */}
                <a href={`/menu#item-${item.slug}`} className="block aspect-[4/3] w-full overflow-hidden bg-t-muted" tabIndex={-1} aria-hidden="true">
                  <Img src={item.imageUrl ?? ""} alt="" className="h-full w-full object-cover" fallback={<Croissant className="size-10 text-t-primary/40" aria-hidden="true" />} />
                </a>
                {/* tags sit on the photo corner like the /menu cards: every title starts at the same height, with no
                    empty badge row reserved on untagged cards (a row of untagged bakes showed a blank gap) */}
                <TagBadges tags={item.tags} lang={lang} className="pointer-events-none absolute start-3 top-3" />
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-heading text-xl font-normal rtl:leading-[1.6]">{name}</h3>
                  {desc ? <p className="mt-1 line-clamp-2 text-sm text-t-muted-fg rtl:leading-7">{desc}</p> : null}
                  <p className="mt-4 mb-5 inline-flex w-fit items-center gap-2 self-start rounded-full bg-t-accent/30 px-3 py-1.5 text-xs font-semibold text-t-fg">
                    <Coffee className="size-3.5 shrink-0 text-t-primary" aria-hidden="true" />
                    {pairingLabel(PAIRINGS[i % PAIRINGS.length], lang)}
                  </p>
                  {/* mt-auto keeps the price row on the card bottom when descriptions differ in length */}
                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-t-border pt-4">
                    <span className="font-semibold text-t-primary">
                      {/* "From Rs 850" in English, "850 روپے سے شروع" in Urdu (rs.fromSuffix follows the amount there) */}
                      {multi && lang !== "ur" ? <span className="me-1 text-xs font-normal text-t-muted-fg">{t(rs.fromSuffix, lang)}</span> : null}
                      <bdi>{formatPKR(itemStartingPrice(item), { lang })}</bdi>
                      {multi && lang === "ur" ? <span className="ms-1 text-xs font-normal text-t-muted-fg">{t(rs.fromSuffix, lang)}</span> : null}
                    </span>
                    <a href={`/menu#item-${item.slug}`} className="t-btn t-btn-primary h-9 shrink-0 whitespace-nowrap px-3 text-sm" aria-label={addLabel(name, lang)}>
                      <Plus className="size-4" aria-hidden="true" /> {t(rs.add, lang)}
                    </a>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-10 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-outline px-6 text-t-primary" />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Custom cake: quiet sage card ---------- */
function CustomCake({ ctx }: TemplatePageProps) {
  const d = section(ctx, customCakeSection);
  if (!d) return null;
  const lang = ctx.lang;
  return (
    <section id="custom-cake" className="bg-t-bg py-16 sm:py-20">
      <Container>
        <div className="grid items-center gap-10 rounded-[2rem] border border-t-border bg-t-card p-6 sm:p-10 lg:grid-cols-[1fr_0.8fr]">
          <div>
            <span className={EYEBROW}>{t(rs.customCake, lang)}</span>
            <h2 className="font-heading mt-3 text-3xl font-normal sm:text-4xl rtl:leading-[1.6]">{t(d.title, lang)}</h2>
            <p className="mt-4 text-t-muted-fg rtl:leading-8">{t(d.text, lang)}</p>
            <div className="mt-7">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary px-6" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            </div>
          </div>
          <Img src={d.image} alt="" className="aspect-square w-full rounded-[2rem] object-cover" fallback={<Croissant className="size-12 text-t-primary/40" aria-hidden="true" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Delivery areas: quiet list, pickup-first ---------- */
async function DeliveryAreas({ ctx }: TemplatePageProps) {
  const d = section(ctx, deliveryAreasSection);
  if (!d) return null;
  const zones = await getDeliveryZones(ctx.tenant.id);
  const lang = ctx.lang;
  return (
    <section id="delivery" className="bg-t-bg py-16 sm:py-20">
      <Container className="grid gap-10 lg:grid-cols-2 lg:items-start">
        <div>
          {/* "Delivery" rather than rs.deliveringTo: "Delivering to / We deliver to" repeated itself */}
          <span className={EYEBROW}>{t(DELIVERY_EYEBROW, lang)}</span>
          <h2 className="font-heading mt-3 text-3xl font-normal sm:text-4xl rtl:leading-[1.6]">{t(d.title, lang)}</h2>
          <p className="mt-4 text-t-muted-fg rtl:leading-8">{t(d.text, lang)}</p>
          {ctx.settings.restaurant.pickup ? (
            <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-t-accent/30 px-4 py-2 text-sm font-semibold">
              <ShoppingBag className="size-4 text-t-primary" aria-hidden="true" /> {t(PICKUP_AVAILABLE, lang)}
            </p>
          ) : null}
        </div>
        {zones.length ? (
          <ul className="divide-y divide-t-border border-y border-t-border">
            {zones.map((z) => (
              <li key={z.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-4">
                <span className="font-heading text-lg font-normal">{t(z.name, ctx.lang)}</span>
                <span className="ms-auto text-sm text-t-muted-fg">{z.fee ? <bdi>{formatPKR(z.fee, { lang })}</bdi> : t(FREE, lang)}</span>
                {z.etaMins ? (
                  <span className="inline-flex items-center gap-1 text-sm text-t-muted-fg">
                    <Timer className="size-3.5" aria-hidden="true" /> {z.etaMins} {t(rs.mins, lang)}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="inline-flex items-center gap-2 rounded-[var(--t-radius)] border border-dashed border-t-border p-6 text-sm text-t-muted-fg">
            <MapPin className="size-4 shrink-0 text-t-primary" aria-hidden="true" /> {sitePlace(ctx).address || sitePlace(ctx).city}
          </p>
        )}
      </Container>
    </section>
  );
}

/* ---------- Signature: hours + location as a hanging cafe sign ---------- */
function CafeSign({ ctx }: TemplatePageProps) {
  const d = section(ctx, hoursSection);
  if (!d || !ctx.settings.hours.length) return null;
  const lang = ctx.lang;
  return (
    <section id="hours" className="bg-t-muted py-16 sm:py-24">
      <Container>
        <div className="mx-auto max-w-lg">
          {/* two hooks, each a nail with its string centred under it */}
          <div className="flex justify-center gap-24" aria-hidden="true">
            {[0, 1].map((k) => (
              <span key={k} className="flex flex-col items-center">
                <span className="size-3 rounded-full bg-t-primary" />
                <span className="h-8 w-px bg-t-primary/50" />
              </span>
            ))}
          </div>
          <div className="rounded-[2rem] border-2 border-t-primary/40 bg-t-card p-7 text-center shadow-sm sm:p-10">
            {/* the section title is the sign's real heading; the live status is the big painted word under it */}
            <CafeStatus hours={ctx.settings.hours} lang={lang} title={t(d.title, lang)} eyebrowClass={EYEBROW} serverTime={karachiNow()} />
            <span className="mx-auto mt-4 block h-px w-16 bg-t-primary/40" aria-hidden="true" />
            {/* the table reads start-aligned; the holiday note under it is centred like the address line of the sign */}
            <HoursTable ctx={ctx} showStatus={false} className="mt-6 text-start [&>p]:text-center" />
            {sitePlace(ctx).address ? (
              <p className="mt-7 flex items-start justify-center gap-2 text-sm text-t-muted-fg">
                <MapPin className="mt-0.5 size-4 shrink-0 text-t-primary" aria-hidden="true" /> {sitePlace(ctx).address}
              </p>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
/** Home sections drawn on the muted band (the others share the hero's cream). */
const MUTED_BANDS = new Set(["featuredMenu", "about", "hours", "faq"]);

function Home({ ctx }: TemplatePageProps) {
  const renderers: Record<string, () => ReactNode> = {
    customCake: () => <CustomCake ctx={ctx} />,
    featuredMenu: () => <PairingMenu ctx={ctx} />,
    // text-pretty: "…add a coffee if you like." left "like." alone on the last line at 1440
    process: () => <ProcessBlock ctx={ctx} variant="steps" className="bg-t-bg [&_h2]:font-normal [&_ol_p]:text-pretty" />,
    // centred layout: every highlight is centred in its cell (the shared block already puts 3 highlights in 3 columns);
    // a label that wraps stays start-aligned next to its icon instead of inheriting the section's text-center.
    // From lg the highlight row reaches 3rem past the 48rem text column on each side, so "Custom cakes for every
    // occasion" stays on one line like its neighbours (the container is at least 60rem wide there)
    about: () => (
      <AboutBlock ctx={ctx} variant="centered" className="bg-t-muted [&_h2]:font-normal [&_img]:rounded-[2rem] sm:[&_ul>li]:justify-center sm:[&_ul>li]:text-start lg:[&_ul]:-mx-12" />
    ),
    // shared level-ended flex masonry (2 columns on phones, 3 from md): 6 photos give 3 + 3 and 2 + 2 + 2 tiles that
    // end flush; no `_img` / `.columns-*` selectors here, or the block falls back to the ragged CSS-columns layout
    gallery: () => <GalleryBlock ctx={ctx} variant="masonry" columns={3} take={6} className="bg-t-bg [&_h2]:font-normal [&_button]:rounded-[1.5rem]" />,
    deliveryAreas: () => <DeliveryAreas ctx={ctx} />,
    hours: () => <CafeSign ctx={ctx} />,
    testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={2} className={cn("bg-t-bg [&_h2]:font-normal", CENTER_ORPHAN)} />,
    faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted [&_h2]:font-normal" />,
    cta: () => <CtaBlock ctx={ctx} variant="split" className="bg-t-bg" />,
  };
  // the section right under the hero (the tenant can reorder sections in the admin)
  const first = ctx.orderedSections.find((s) => s.key in renderers)?.key;
  return (
    <>
      <Hero ctx={ctx} bandBelow={first ? MUTED_BANDS.has(first) : false} />
      {renderOrdered(ctx, renderers)}
      <section className="border-t border-t-border bg-t-bg py-8">
        <Container className="flex flex-col items-center justify-between gap-3 text-center text-sm text-t-muted-fg sm:flex-row sm:text-start">
          {/* a localized line instead of the bare city, which stayed English in Urdu */}
          <span className="inline-flex items-center gap-2">
            <Coffee className="size-4 shrink-0 text-t-primary" aria-hidden="true" /> {t(STRIP_LINE, ctx.lang)}
          </span>
          <SmartLink href="/menu" ctx={ctx} className="font-semibold text-t-primary hover:underline">
            {t(rs.seeFullMenu, ctx.lang)} <ArrowRight className="inline size-4 rtl:rotate-180" aria-hidden="true" />
          </SmartLink>
        </Container>
      </section>
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
