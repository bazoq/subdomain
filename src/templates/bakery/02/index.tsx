/**
 * bakery-02 "Daily Crust" (#1202)
 * Rustic artisan bread bakery: kraft-paper surfaces with a hatched texture, Lora serif type,
 * a chalkboard featured-menu list with dotted price leaders and a prominent hours card.
 */
import * as React from "react";
import { ArrowRight, Croissant, MapPin, Phone, Timer, Wheat } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, hoursSection } from "@/templates/shared/sections";
import { customCakeSection, deliveryAreasSection, featuredMenuSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, ui } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, GalleryBlock, HoursTable, ProcessBlock, SiteFooter, SiteHeader, TestimonialsBlock } from "@/modules/shared/ui";
import { getDeliveryZones, getFeaturedItems } from "@/modules/restaurant/queries";
import { itemStartingPrice, toRestaurantCtx } from "@/modules/restaurant/types";
import { rs } from "@/modules/restaurant/strings";
import { OrderProvider } from "@/modules/restaurant/ui/order-provider";
import { CartBar } from "@/modules/restaurant/ui/cart-bar";
import { CartDrawer } from "@/modules/restaurant/ui/cart-drawer";
import { CartCountLink } from "@/modules/restaurant/ui/cart-count";
import { OpenBadge } from "@/modules/restaurant/ui/open-badge";
import { formatPhone, sitePlace } from "@/modules/shared/ui/contact-info";
import { TagBadges } from "@/modules/restaurant/ui/tag-badges";

/* ---------- signature: kraft paper hatch + wheat rule ---------- */
function Kraft({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 opacity-40", className)}
      style={{ backgroundImage: "repeating-linear-gradient(45deg, var(--t-border) 0 1px, transparent 1px 9px)" }}
    />
  );
}

function WheatRule({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 text-t-primary", className)} aria-hidden="true">
      <span className="h-px flex-1 bg-t-border" />
      <Wheat className="size-5" />
      <span className="h-px flex-1 bg-t-border" />
    </div>
  );
}

/*
 * Brief: "serif logo with wheat icon". The shared header renders a text-only brand when no logo is uploaded, so the
 * wheat mark is drawn in front of that text with a CSS mask (lucide "wheat" paths, tinted with the primary colour).
 * An uploaded logo (an <img>, not span.font-heading) is left untouched.
 * Phones: the 20px name plus the mark needs about 201px, but the bar leaves 172px at 360 and 202px at 390, so
 * "Daily Crust Bak…" was cut at 360 (and at 390 while the fallback serif was showing). Below 420px the name is 19px;
 * below 390px the wheat mark is dropped; below 360px the name is 18px (the shared header also hides the bar's
 * language link there; the drawer keeps one).
 */
const WHEAT_MASK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2 22 16 8'/%3E%3Cpath d='M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z'/%3E%3Cpath d='M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z'/%3E%3Cpath d='M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z'/%3E%3Cpath d='M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4Z'/%3E%3Cpath d='M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L5 19l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z'/%3E%3Cpath d='M15.47 13.47 17 15l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L9 15l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z'/%3E%3Cpath d='M19.47 9.47 21 11l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L13 11l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z'/%3E%3C/svg%3E\")";
const BRAND_CSS = `.b02-header a[href="/"] > span.font-heading::before{content:"";display:inline-block;width:1.1em;height:1.1em;margin-inline-end:.4em;vertical-align:-.15em;background-color:var(--t-primary);-webkit-mask:${WHEAT_MASK} center/contain no-repeat;mask:${WHEAT_MASK} center/contain no-repeat}
@media (max-width:419.98px){.b02-header a[href="/"]>span.font-heading{font-size:1.1875rem}}
@media (max-width:389.98px){.b02-header a[href="/"]>span.font-heading::before{display:none}}
@media (max-width:359.98px){.b02-header a[href="/"]>span.font-heading{font-size:1.125rem}}`;

const PICKUP_CTA = { en: "Order for pickup", ur: "پک اپ آرڈر کریں" };
/* `?type=pickup` makes /menu (and then the checkout) start on Pickup, as the label promises; plain /menu opened on Delivery */
const PICKUP_HREF = "/menu?type=pickup";
const DELIVERY_EYEBROW = { en: "Delivery", ur: "ڈیلیوری" };
const FREE = { en: "Free", ur: "مفت" };
const HOURS_TITLE = { en: "Opening hours", ur: "اوقات کار" };

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const rc = toRestaurantCtx(ctx);
  return (
    <OrderProvider host={ctx.host}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <style>{BRAND_CSS}</style>
        <AnnouncementBar ctx={ctx} variant="dark" />
        <div className="h-1.5 w-full bg-t-muted" style={{ backgroundImage: "repeating-linear-gradient(90deg, var(--t-primary) 0 8px, transparent 8px 20px)" }} aria-hidden="true" />
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={{ label: PICKUP_CTA, href: PICKUP_HREF }}
          rightSlot={
            <CartCountLink
              host={ctx.host}
              label={t(rs.yourOrder, ctx.lang)}
              /* icon-only square; the localized label stays for screen readers */
              className="shrink-0 rounded-none border border-t-border bg-t-card px-3 py-2 text-sm font-semibold text-t-primary [&>span:not(.absolute)]:sr-only"
            />
          }
          /* `.t-btn` (unlayered display:inline-flex) beats the header CTA's `hidden md:inline-flex`, so the
             desktop CTA leaked onto phones (wrapping to 2 lines and truncating the brand). Re-hide it below md;
             the drawer CTA has no `.hidden` class and stays visible.
             The phone brand sizes (so the name is not cut to "Daily Crust Bak…") are in BRAND_CSS. */
          className="b02-header border-b-2 border-t-border bg-t-muted/95 [&_.t-btn-primary]:whitespace-nowrap max-md:[&_.t-btn.hidden]:hidden! [&_a>span.font-heading]:tracking-tight [&_nav_a]:rounded-none"
        />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="dark" />
        {/* the shared CartBar hides itself on /menu/checkout (the checkout shows its own order summary) */}
        <CartBar ctx={rc} className="pb-20 sm:pb-6" />
        <CartDrawer ctx={rc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </OrderProvider>
  );
}

/* ---------- Hero: bread photo in a kraft frame + open-now chip ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  return (
    <section className="relative overflow-hidden border-b-2 border-t-border bg-t-muted">
      <Kraft />
      <Container className="relative grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_1fr] lg:py-24">
        <div className="relative order-2 me-3 lg:order-1">
          {/* offset kraft frame hugs the photo only (not the badge row below it) */}
          <div className="relative">
            <div className="absolute inset-0 translate-x-3 translate-y-3 border-2 border-t-primary/40 rtl:-translate-x-3" aria-hidden="true" />
            {/* 16:10 while stacked (4:3 was ~540px tall at tablet width, a full screen of photo under the copy) */}
            <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="relative aspect-[16/10] w-full lg:aspect-[4/3] border-2 border-t-border object-cover" fallback={<Croissant className="size-14 text-t-primary/40" />} />
          </div>
          {h.badges?.length ? (
            <ul className="relative -mt-6 ms-4 flex flex-wrap gap-2">
              {h.badges.map((b, i) => (
                <li key={i} className="inline-flex items-center gap-2 border border-t-border bg-t-card px-3 py-1.5 text-xs font-semibold uppercase tracking-wide shadow-sm">
                  <span className="text-t-primary [&_svg]:size-4">
                    <Icon name={b.icon} />
                  </span>
                  {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="t-fade-up order-1 lg:order-2">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.3em] text-t-primary">
              <Wheat className="size-4" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-5 text-4xl font-bold leading-[1.15] text-t-fg sm:text-5xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <OpenBadge ctx={ctx} className="mt-6" />
          <div className="mt-7 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-fg" />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Custom cake: kraft order slip ---------- */
function CustomCake({ ctx }: TemplatePageProps) {
  const d = section(ctx, customCakeSection);
  if (!d) return null;
  const lang = ctx.lang;
  return (
    <section id="custom-cake" className="bg-t-bg py-16 sm:py-20">
      <Container>
        <div className="relative grid items-stretch gap-0 border-2 border-t-border bg-t-card lg:grid-cols-[1fr_0.9fr]">
          <Kraft className="opacity-25" />
          <div className="relative flex flex-col justify-center p-6 sm:p-10">
            <span className="t-eyebrow">{t(rs.customCake, lang)}</span>
            <h2 className="font-heading mt-2 text-3xl font-bold sm:text-4xl">{t(d.title, lang)}</h2>
            <WheatRule className="mt-5 max-w-xs" />
            <p className="mt-5 text-t-muted-fg">{t(d.text, lang)}</p>
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          {/* fixed crop when stacked (a portrait photo was ~700px tall at tablet width); from lg the photo fills
              the text column's height instead of stretching the slip and stranding the copy at the top */}
          <div className="relative aspect-[16/10] overflow-hidden border-t-2 border-t-border lg:aspect-auto lg:min-h-80 lg:border-s-2 lg:border-t-0">
            <Img src={d.image} alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<Croissant className="size-12 text-t-primary/40" />} />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: chalkboard featured menu with dotted leaders ---------- */
async function Chalkboard({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredMenuSection);
  if (!d) return null;
  const items = await getFeaturedItems(ctx.tenant.id, d.count || 6);
  if (!items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="menu" className="bg-t-dark py-16 text-t-dark-fg sm:py-20">
      <Container>
        <div className="border-2 border-t-dark-fg/25 p-3 sm:p-5">
          <div className="border border-t-dark-fg/15 px-5 py-8 sm:px-10 sm:py-12">
            {/* `.t-eyebrow` is unlayered, so SectionHeading's light `text-t-accent` loses (brown on brown): force it */}
            <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} light className="mb-10 [&_.t-eyebrow]:text-t-accent!" />
            <ul className="grid gap-x-14 gap-y-6 lg:grid-cols-2">
              {items.map((item) => {
                const desc = t(item.description, lang);
                return (
                  <li key={item.id}>
                    <a href={`/menu#item-${item.slug}`} className="group flex items-baseline justify-between gap-2">
                      <span className="font-heading text-lg font-bold transition group-hover:text-t-accent">{t(item.name, lang)}</span>
                      {/* dotted leader; hidden on phones where a wrapped name would leave it dangling under the price */}
                      <span className="hidden min-w-6 flex-1 self-end border-b border-dashed border-t-dark-fg/35 pb-1.5 sm:block" aria-hidden="true" />
                      {/* "From Rs 850" in English, "850 روپے سے شروع" in Urdu (rs.fromSuffix follows the amount there) */}
                      <span className="font-heading whitespace-nowrap text-lg font-bold text-t-accent">
                        {item.sizes.length > 1 && lang !== "ur" ? <span className="me-1 text-xs font-normal text-t-dark-fg/60">{t(rs.fromSuffix, lang)}</span> : null}
                        <bdi>{formatPKR(itemStartingPrice(item), { lang })}</bdi>
                        {item.sizes.length > 1 && lang === "ur" ? <span className="ms-1 text-xs font-normal text-t-dark-fg/60">{t(rs.fromSuffix, lang)}</span> : null}
                      </span>
                    </a>
                    {/* bdi: an untranslated (English) description keeps its own direction inside the RTL list */}
                    {desc ? (
                      <p className="mt-1 max-w-md text-sm text-t-dark-fg/70">
                        <bdi>{desc}</bdi>
                      </p>
                    ) : null}
                    <TagBadges tags={item.tags} lang={lang} className="mt-2" />
                  </li>
                );
              })}
            </ul>
            <div className="mt-12 text-center">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Delivery areas: kraft receipt rows ---------- */
async function DeliveryAreas({ ctx }: TemplatePageProps) {
  const d = section(ctx, deliveryAreasSection);
  if (!d) return null;
  const zones = await getDeliveryZones(ctx.tenant.id);
  const lang = ctx.lang;
  return (
    /* -mt-0.5 overlaps a preceding bordered band (gallery) so two 2px borders do not stack into a 4px line */
    <section id="delivery" className="relative -mt-0.5 overflow-hidden border-y-2 border-t-border bg-t-muted py-16 sm:py-20">
      <Kraft />
      <Container className="relative grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <span className="t-eyebrow">{t(DELIVERY_EYEBROW, lang)}</span>
          <h2 className="font-heading mt-2 text-3xl font-bold sm:text-4xl">{t(d.title, lang)}</h2>
          <p className="mt-4 text-t-muted-fg">{t(d.text, lang)}</p>
        </div>
        {zones.length ? (
          <ul className="divide-y divide-dashed divide-t-border border-2 border-t-border bg-t-card">
            {zones.map((z) => (
              <li key={z.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-4">
                <span className="flex items-center gap-2 font-heading text-base font-bold">
                  <MapPin className="size-4 text-t-primary" /> {t(z.name, ctx.lang)}
                </span>
                <span className="ms-auto text-sm text-t-muted-fg">
                  {t(ui.deliveryFee, lang)}: <strong className="font-semibold text-t-fg">{z.fee ? <bdi>{formatPKR(z.fee, { lang })}</bdi> : t(FREE, lang)}</strong>
                </span>
                {z.minOrder ? (
                  <span className="text-sm text-t-muted-fg">
                    {t(rs.minOrder, lang)}: <strong className="font-semibold text-t-fg">
                      <bdi>{formatPKR(z.minOrder, { lang })}</bdi>
                    </strong>
                  </span>
                ) : null}
                {z.etaMins ? (
                  <span className="inline-flex items-center gap-1 text-sm text-t-muted-fg">
                    <Timer className="size-3.5" /> {z.etaMins} {t(rs.mins, lang)}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex items-center gap-3 border-2 border-dashed border-t-border p-8 text-sm text-t-muted-fg">
            <MapPin className="size-5 shrink-0 opacity-60" /> {sitePlace(ctx).address || sitePlace(ctx).city}
          </div>
        )}
      </Container>
    </section>
  );
}

/* ---------- Hours: the bakery's headline block ---------- */
function Hours({ ctx }: TemplatePageProps) {
  const d = section(ctx, hoursSection);
  if (!d || !ctx.settings.hours.length) return null;
  const lang = ctx.lang;
  const title = t(d.title, lang) || t(HOURS_TITLE, lang);
  return (
    <section id="hours" aria-labelledby="hours-title" className="bg-t-bg py-16 sm:py-20">
      <Container>
        <WheatRule className="mx-auto mb-6 max-w-md" />
        {/* The section's own h2: HoursTable's title is an h3, which sat under the delivery h2 in the outline. It also
            gives the brief's "prominent hours" block a real headline. */}
        <h2 id="hours-title" className="font-heading mb-8 text-center text-3xl font-bold sm:text-4xl">
          {title}
        </h2>
        <div className="mx-auto max-w-2xl border-2 border-t-border bg-t-card p-6 shadow-sm sm:p-10">
          {/* untitled: the status row keeps only the open/closed pill (its empty title placeholder is dropped), centred */}
          <HoursTable ctx={ctx} className="[&>div:first-child]:mb-5 [&>div:first-child]:justify-center [&>div:first-child>span:empty]:hidden" />
          {sitePlace(ctx).address ? (
            <p className="mt-6 flex items-start justify-center gap-2 text-center text-sm text-t-muted-fg">
              <MapPin className="mt-0.5 size-4 shrink-0 text-t-primary" /> {sitePlace(ctx).address}
            </p>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/*
 * Turns the shared testimonials grid into centred flex rows (1 / 2 / 3 per row), so 4 or 5 reviews do not
 * leave an orphan card hugging one side of a half-empty row.
 */
const CENTRED_GRID =
  "[&>div>.grid]:flex [&>div>.grid]:flex-wrap [&>div>.grid]:justify-center [&>div>.grid>*]:w-full sm:[&>div>.grid>*]:w-[calc((100%-1.25rem)/2)] lg:[&>div>.grid>*]:w-[calc((100%-2.5rem)/3)]";

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        customCake: () => <CustomCake ctx={ctx} />,
        featuredMenu: () => <Chalkboard ctx={ctx} />,
        process: () => <ProcessBlock ctx={ctx} variant="timeline" className="border-y-2 border-t-border bg-t-muted" />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="[&_img]:rounded-none [&_img]:border-2 [&_img]:border-t-border" />,
        /* [--t-radius:0px]: square photo tiles and review cards, like the template's other kraft cards and frames */
        gallery: () => <GalleryBlock ctx={ctx} variant="strip" className="border-y-2 border-t-border bg-t-muted [--t-radius:0px]" />,
        deliveryAreas: () => <DeliveryAreas ctx={ctx} />,
        hours: () => <Hours ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={3} className={`border-y-2 border-t-border bg-t-muted [--t-radius:0px] [&_figure.t-card]:border-2 ${CENTRED_GRID}`} />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" />,
        /* square photo band like the custom-cake slip (the button keeps the theme radius) */
        cta: () => <CtaBlock ctx={ctx} variant="split" className="bg-t-muted [&>div>div]:rounded-none" />,
      })}
      {/* both links are 44px tap targets (they were 20px text lines); py-5 keeps the strip's desktop height */}
      <section className="border-t-2 border-t-border bg-t-bg py-5">
        <Container className="flex flex-col items-center justify-between gap-x-3 text-sm text-t-muted-fg sm:flex-row">
          {ctx.settings.contact.phone || ctx.settings.contact.whatsapp ? (
            /* phone icon (not the wheat mark) so the row reads as a call link; tel: keeps digits and "+" only */
            <a href={`tel:${(ctx.settings.contact.phone || ctx.settings.contact.whatsapp).replace(/[^\d+]/g, "")}`} className="inline-flex min-h-11 items-center gap-2 hover:text-t-primary">
              <Phone className="size-4 text-t-primary" aria-hidden="true" /> {t(rs.callUs, ctx.lang)}: <span dir="ltr">{formatPhone(ctx.settings.contact.phone || ctx.settings.contact.whatsapp)}</span>
            </a>
          ) : (
            <span className="inline-flex min-h-11 items-center gap-2">
              <Wheat className="size-4 text-t-primary" /> {ctx.tenant.name}
            </span>
          )}
          <SmartLink href="/menu" ctx={ctx} className="inline-flex min-h-11 items-center gap-1 font-semibold text-t-primary hover:underline">
            {t(rs.seeFullMenu, ctx.lang)} <ArrowRight className="size-4 rtl:rotate-180" />
          </SmartLink>
        </Container>
      </section>
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
