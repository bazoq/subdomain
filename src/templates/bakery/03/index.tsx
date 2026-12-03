/**
 * bakery-03 "Cake Studio" (#1203)
 * Bold designer-cake studio: black-on-white typography, hot-pink accents, a three-image hero
 * photo grid and the custom-cake request pushed forward as the site's main call to action.
 */
import { ArrowRight, Cake, Camera, MapPin, Timer } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, hoursSection } from "@/templates/shared/sections";
import { customCakeSection, deliveryAreasSection, featuredMenuSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SmartLink, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, GalleryBlock, HoursTable, ProcessBlock, SiteFooter, SiteHeader, TestimonialsBlock } from "@/modules/shared/ui";
import { sitePlace } from "@/modules/shared/ui/contact-info";
import { getDeliveryZones } from "@/modules/restaurant/queries";
import { toRestaurantCtx } from "@/modules/restaurant/types";
import { rs } from "@/modules/restaurant/strings";
import { OrderProvider } from "@/modules/restaurant/ui/order-provider";
import { CartBar } from "@/modules/restaurant/ui/cart-bar";
import { CartDrawer } from "@/modules/restaurant/ui/cart-drawer";
import { CartCountLink } from "@/modules/restaurant/ui/cart-count";
import { FeaturedItems } from "@/modules/restaurant/ui/featured-items";

const HEADER_CTA: LocalizedString = { en: "Order custom cake", ur: "کسٹم کیک آرڈر کریں" };
const DELIVERY_EYEBROW: LocalizedString = { en: "Delivery", ur: "ڈیلیوری" };
const FREE: LocalizedString = { en: "Free", ur: "مفت" };
const START_REQUEST: LocalizedString = { en: "Start your request", ur: "اپنی درخواست شروع کریں" };

/** Small spaced-out labels; Nastaliq glyphs must not be letter-spaced, so Urdu drops the tracking. */
const KICKER_BASE = "text-xs font-black uppercase tracking-[0.3em] rtl:text-sm rtl:tracking-normal";
const KICKER = `${KICKER_BASE} text-t-primary`;
/** On the black custom-cake band the raw hot pink is 4.0:1 at 12px; a lighter tint of it reaches 5:1. */
const KICKER_ON_DARK = `${KICKER_BASE} text-[color-mix(in_srgb,var(--t-primary)_75%,white)]`;

/**
 * Small pink text on the blush `bg-t-muted` bands (eyebrows, the process "Step N" labels, the delivery kicker, the
 * /contact hero eyebrow) was 4.28:1: the theme's AA ink is measured against the white page only. Inside those bands
 * it is taken 10% darker (5.1:1 on #fff0f7); white cards inside the bands stay well above AA too.
 */
const MUTED_INK = "[&_.bg-t-muted_:is(.t-eyebrow,.text-t-primary)]:text-[color-mix(in_srgb,var(--t-primary-ink)_90%,black)]";

/** Photos and tiles the template draws itself follow the theme radius (capped like `.t-card`), as the shared cards, gallery and about photo do. */
const RADIUS = "rounded-[min(var(--t-radius),1.5rem)]";

/**
 * Masonry gallery with a fixed, repeating aspect pattern (tall, square, square, tall). Lazy photos no longer
 * collapse to 0px before they load, and every column of the 2-up (phone) and 4-up (desktop) masonry gets the
 * same mix of heights, so the columns end level instead of leaving a tall empty gap under the shortest one.
 */
const GALLERY =
  "[&_.break-inside-avoid_img]:aspect-square [&_.break-inside-avoid:nth-child(4n+1)_img]:aspect-[4/5] [&_.break-inside-avoid:nth-child(4n)_img]:aspect-[4/5]";

/** Bold uppercase section headings; Urdu keeps normal tracking and a taller line-height so Nastaliq does not collide. */
const HEADING = "[&_h2]:font-black [&_h2]:uppercase [&_h2]:tracking-tighter rtl:[&_h2]:tracking-normal rtl:[&_h2]:leading-[1.5]";

/** Same treatment for any shared SectionHeading h2 (eyebrow + h2) rendered inside `main`, including inner pages. */
const SECTION_HEADING =
  "[&_.t-eyebrow+h2]:font-black [&_.t-eyebrow+h2]:uppercase [&_.t-eyebrow+h2]:tracking-tighter rtl:[&_.t-eyebrow+h2]:tracking-normal rtl:[&_.t-eyebrow+h2]:leading-[1.5]";

/** /menu category headings (`section.scroll-mt-24 > h2` in the shared menu browser) in the same black uppercase. */
const MENU_CATEGORY =
  "[&_.scroll-mt-24>h2]:font-black [&_.scroll-mt-24>h2]:uppercase [&_.scroll-mt-24>h2]:tracking-tight rtl:[&_.scroll-mt-24>h2]:tracking-normal";

/**
 * Exactly 4 featured cards: 3 + a lone centred card becomes 2 + 2 on small desktops (a 4-up row at 1024 squeezed
 * the price onto its own line) and a single 4-up row from xl.
 */
const FOUR_UP =
  "lg:[&_.flex-wrap:has(>:nth-child(4):last-child)>*]:w-[calc((100%-1rem)/2)] xl:[&_.flex-wrap:has(>:nth-child(4):last-child)>*]:w-[calc((100%-3rem)/4)]";

/** Grid children as a centred flex-wrap (1/2/3 per row) so an incomplete last row does not hug one side (the shared card now self-stretches; `h-auto` is kept as a guard). */
const CENTRED_GRID =
  "[&>div>.grid]:flex [&>div>.grid]:flex-wrap [&>div>.grid]:justify-center [&>div>.grid>*]:h-auto [&>div>.grid>*]:w-full sm:[&>div>.grid>*]:w-[calc((100%-1.25rem)/2)] lg:[&>div>.grid>*]:w-[calc((100%-2.5rem)/3)]";

/** Desktop column count for the delivery tiles: 4 zones fill a 4-up row instead of leaving a 3+1 orphan. */
function zoneCols(n: number) {
  return n % 4 === 0 && n % 3 !== 0 ? "lg:grid-cols-4" : "lg:grid-cols-3";
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const rc = toRestaurantCtx(ctx);
  return (
    <OrderProvider host={ctx.host}>
      {/* every `.t-btn`, shared-module ones included (header CTA, Customize/Add, forms, checkout, 404), takes the
          studio's bold uppercase label like the hero buttons; Urdu drops the tracking in globals.css */}
      <div className={`flex min-h-screen flex-col bg-t-bg text-t-fg [--t-btn-case:uppercase] [--t-btn-tracking:0.025em] [--t-btn-weight:700] ${MUTED_INK}`}>
        <AnnouncementBar ctx={ctx} variant="dark" />
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={{ label: HEADER_CTA, href: "/custom-cake" }}
          rightSlot={
            <CartCountLink
              host={ctx.host}
              label={t(rs.yourOrder, ctx.lang)}
              /* icon-only; the localized label stays for screen readers */
              className="shrink-0 px-2 py-2 text-sm font-bold text-t-fg [&>span:not(.absolute)]:sr-only"
            />
          }
          /* the CTA stays on one line; the brand steps down to text-xl on phones so it is never truncated, and in
             Urdu the tight tracking is dropped because the Latin fallback font swallowed the word space. (The old
             `max-md:[&_.t-btn.hidden]:hidden!` patch is gone: `.t-btn` is layered now, so the CTA's own
             `hidden md:inline-flex` keeps it off phones.) */
          className="border-b-2 border-t-fg bg-t-bg [&_.t-btn-primary]:whitespace-nowrap [&_a>span.font-heading]:text-xl lg:[&_a>span.font-heading]:text-2xl [&_a>span.font-heading]:font-black [&_a>span.font-heading]:uppercase [&_a>span.font-heading]:tracking-tighter rtl:[&_a>span.font-heading]:tracking-normal [&_nav_a]:font-semibold [&_nav_a]:uppercase [&_nav_a]:tracking-wide"
        />
        {/* inner pages (menu, checkout, contact, custom cake, 404) get the studio's bold uppercase h1; shared
            SectionHeading h2s on inner pages (e.g. the FAQ on /contact) and the /menu category headings match
            the home section headings */}
        <main id="main" className={`flex-1 [&_h1]:font-black [&_h1]:uppercase [&_h1]:tracking-tighter rtl:[&_h1]:tracking-normal ${SECTION_HEADING} ${MENU_CATEGORY}`}>{children}</main>
        {/* the footer wordmark matches the header's black uppercase brand instead of the stock title-case name */}
        <SiteFooter
          ctx={ctx}
          variant="dark"
          className="[&_a>span.font-heading]:font-black [&_a>span.font-heading]:uppercase [&_a>span.font-heading]:tracking-tighter rtl:[&_a>span.font-heading]:tracking-normal"
        />
        <CartBar ctx={rc} className="pb-20 sm:pb-6" />
        <CartDrawer ctx={rc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </OrderProvider>
  );
}

/* ---------- Hero: oversized type + three-image cake grid ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const shots = [h.image, ...(h.slides ?? [])].filter(Boolean).slice(0, 3);
  while (shots.length < 3) shots.push("");
  return (
    <section className="bg-t-bg">
      <Container className="grid items-center gap-10 py-14 lg:grid-cols-[1.05fr_1fr] lg:py-20">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? <span className="inline-block bg-t-primary px-3 py-1 text-xs font-black uppercase tracking-[0.2em] text-t-primary-fg rtl:py-0.5 rtl:text-sm rtl:tracking-normal">{t(h.eyebrow, lang)}</span> : null}
          <h1 className="font-heading mt-6 text-5xl font-black uppercase leading-[0.95] tracking-tighter sm:text-6xl lg:text-7xl rtl:mt-10 rtl:leading-[1.5] rtl:tracking-normal">{t(h.title, lang)}</h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3 max-sm:[&>*]:w-full max-sm:[&>*]:justify-center">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary px-7 py-3 text-base font-bold uppercase tracking-wide" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn border-2 border-t-fg bg-t-fg px-7 py-3 text-base font-bold uppercase tracking-wide text-t-bg hover:opacity-90" />
          </div>
          {h.badges?.length ? (
            <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-3">
              {h.badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide rtl:tracking-normal">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Img src={shots[0]} loading="eager" fetchPriority="high" alt="" className={`col-span-2 aspect-[16/10] w-full object-cover ${RADIUS}`} fallback={<Cake className="size-12 text-t-primary/40" />} />
          <Img src={shots[1]} alt="" className={`aspect-square w-full object-cover ${RADIUS}`} fallback={<Camera className="size-9 text-t-primary/40" />} />
          <Img src={shots[2]} alt="" className={`aspect-square w-full bg-t-muted object-cover ${RADIUS}`} fallback={<Cake className="size-9 text-t-primary/40" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: custom-cake request as the main CTA ---------- */
function CustomCake({ ctx }: TemplatePageProps) {
  const d = section(ctx, customCakeSection);
  if (!d) return null;
  const lang = ctx.lang;
  return (
    <section id="custom-cake" className="relative bg-t-dark text-t-dark-fg">
      <Container className="grid items-stretch gap-0 lg:min-h-[32rem] lg:grid-cols-2">
        <div className="flex flex-col justify-center py-14 lg:py-20 lg:pe-14">
          <span className={KICKER_ON_DARK}>{t(rs.customCake, lang)}</span>
          <h2 className="font-heading mt-4 text-4xl font-black uppercase leading-[0.95] tracking-tighter sm:text-5xl rtl:mt-8 rtl:leading-[1.6] rtl:tracking-normal">{t(d.title, lang)}</h2>
          <p className="mt-6 max-w-lg text-lg leading-8 text-t-dark-fg/70 rtl:leading-9">{t(d.text, lang)}</p>
          <div className="mt-9">
            <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary px-8 py-4 text-base font-black uppercase tracking-wide" icon={<ArrowRight className="size-5 rtl:rotate-180" aria-hidden="true" />} />
          </div>
        </div>
        {/* The photo bleeds to the band's edges: on phones/tablets it cancels the container padding under the copy;
            from lg it fills the band's outer half (the end side, so it flips in Urdu). Inside the container it
            stopped at the content edge and left a black strip beside it. */}
        <div className="relative -mx-4 min-h-72 sm:-mx-6 sm:min-h-96 lg:absolute lg:inset-y-0 lg:end-0 lg:mx-0 lg:min-h-0 lg:w-1/2">
          <Img src={d.image} alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<Cake className="size-14 text-t-primary/40" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Featured menu (module kit) + section CTA ---------- */
function FeaturedMenu({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredMenuSection);
  if (!d) return null;
  const lang = ctx.lang;
  return (
    <div id="menu" className="bg-t-bg">
      {t(d.eyebrow, lang) ? (
        <Container>
          <span className={cn("block pt-14", KICKER)}>{t(d.eyebrow, lang)}</span>
        </Container>
      ) : null}
      <FeaturedItems
        ctx={ctx}
        take={d.count || 6}
        title={t(d.title, lang)}
        layout="cards"
        /* the built-in "See full menu" links would repeat this section's own editable CTA below */
        showCta={false}
        className={`pt-4 pb-6 sm:pt-5 sm:pb-8 ${HEADING} ${FOUR_UP}`}
      />
      <Container className="pb-14">
        <CtaButton value={d.cta} ctx={ctx} className="t-btn border-2 border-t-fg px-6 py-3 text-sm font-bold uppercase tracking-wide text-t-fg hover:bg-t-fg hover:text-t-bg" />
      </Container>
    </div>
  );
}

/* ---------- Delivery areas: bold tiles ---------- */
async function DeliveryAreas({ ctx }: TemplatePageProps) {
  const d = section(ctx, deliveryAreasSection);
  if (!d) return null;
  const zones = await getDeliveryZones(ctx.tenant.id);
  const lang = ctx.lang;
  return (
    <section id="delivery" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <div className="max-w-2xl">
          <span className={KICKER}>{t(DELIVERY_EYEBROW, lang)}</span>
          <h2 className="font-heading mt-3 text-3xl font-black uppercase tracking-tighter sm:text-4xl rtl:leading-[1.5] rtl:tracking-normal">{t(d.title, lang)}</h2>
          <p className="mt-4 text-t-muted-fg">{t(d.text, lang)}</p>
        </div>
        {zones.length ? (
          <ul className={cn("mt-10 grid gap-3 sm:gap-4", zones.length > 1 && "grid-cols-2", zoneCols(zones.length))}>
            {zones.map((z) => (
              <li key={z.id} className={cn("border-2 border-t-fg bg-t-card p-4 sm:p-5", RADIUS)}>
                <h3 className="font-heading flex items-start gap-2 text-base font-black uppercase tracking-tight break-words sm:text-lg rtl:tracking-normal">
                  <MapPin className="mt-1 size-4 shrink-0 text-t-primary" aria-hidden="true" /> {t(z.name, ctx.lang)}
                </h3>
                <p className="mt-3 text-sm text-t-muted-fg">
                  {t(ui.deliveryFee, lang)}: <strong className="text-t-primary">{z.fee ? formatPKR(z.fee, { lang }) : t(FREE, lang)}</strong>
                </p>
                {z.etaMins ? (
                  <p className="mt-1 inline-flex items-center gap-1 text-sm text-t-muted-fg">
                    <Timer className="size-3.5" aria-hidden="true" /> <bdi>{z.etaMins}</bdi> {t(rs.mins, lang)}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className={cn("mt-8 border-2 border-dashed border-t-fg/30 p-6 text-sm text-t-muted-fg", RADIUS)}>{sitePlace(ctx).address || sitePlace(ctx).city}</p>
        )}
      </Container>
    </section>
  );
}

/* ---------- Hours: black panel ---------- */
function Hours({ ctx }: TemplatePageProps) {
  const d = section(ctx, hoursSection);
  if (!d || !ctx.settings.hours.length) return null;
  return (
    <section id="hours" className="bg-t-dark py-14 text-t-dark-fg sm:py-16">
      <Container>
        {/* the 768px cap sits on the table itself, so days and times do not drift 1216px apart */}
        {/* `light` switches the shared open/closed pill to its -300 shades, which pass AA on this black panel */}
        <HoursTable ctx={ctx} headingLevel="h2" light title={t(d.title, ctx.lang)} className="mx-auto max-w-3xl [&_h2]:font-black [&_h2]:uppercase [&_h2]:tracking-tight" />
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
        customCake: () => <CustomCake ctx={ctx} />,
        featuredMenu: () => <FeaturedMenu ctx={ctx} />,
        process: () => <ProcessBlock ctx={ctx} variant="steps" className={`bg-t-muted ${HEADING}`} />,
        about: () => <AboutBlock ctx={ctx} variant="split" className={HEADING} />,
        gallery: () => <GalleryBlock ctx={ctx} variant="masonry" columns={4} className={`bg-t-bg ${GALLERY} ${HEADING}`} />,
        deliveryAreas: () => <DeliveryAreas ctx={ctx} />,
        hours: () => <Hours ctx={ctx} />,
        /* masonry columns left 5 reviews as 2/2/1 with a lone card in the last column; a centred wrap keeps
           the last row balanced in LTR and RTL. */
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={3} className={`bg-t-muted ${CENTRED_GRID} ${HEADING}`} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className={HEADING} />,
        /* the card CTA uses `.t-btn-accent`, which is this theme's near-black #111 on a dark photo overlay;
           it is switched to the pink primary so the button is readable. */
        cta: () => <CtaBlock ctx={ctx} variant="card" className={`bg-t-bg [&_.t-btn-accent]:bg-t-primary! [&_.t-btn-accent]:text-t-primary-fg! ${HEADING}`} />,
      })}
      <section className="border-t-2 border-t-fg bg-t-bg py-8">
        <Container className="flex flex-col items-center justify-between gap-3 text-sm font-bold uppercase tracking-wide sm:flex-row rtl:tracking-normal">
          <span className="inline-flex items-center gap-2">
            <Cake className="size-4 text-t-primary" aria-hidden="true" /> {t(rs.customCake, ctx.lang)}
          </span>
          {/* "Book now" read like a table booking; this strip starts the custom-cake request */}
          <SmartLink href="/custom-cake" ctx={ctx} className="inline-flex items-center gap-1.5 text-t-primary hover:underline">
            {t(START_REQUEST, ctx.lang)} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </SmartLink>
        </Container>
      </section>
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
