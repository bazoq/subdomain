/**
 * bakery-04 "Mithai & More" (#1204)
 * Festive desi sweets bakery: maroon and gold, Marcellus serif, ornamental diamond dividers
 * between every section, gold-framed imagery and the custom-cake block framed as bulk gifting.
 */
import * as React from "react";
import { ArrowRight, Building2, Cookie, Gift, MapPin, Moon, PartyPopper, Timer } from "lucide-react";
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
import { getGallery } from "@/modules/shared/queries";
import { getDeliveryZones } from "@/modules/restaurant/queries";
import { toRestaurantCtx } from "@/modules/restaurant/types";
import { rs } from "@/modules/restaurant/strings";
import { OrderProvider } from "@/modules/restaurant/ui/order-provider";
import { CartBar } from "@/modules/restaurant/ui/cart-bar";
import { CartDrawer } from "@/modules/restaurant/ui/cart-drawer";
import { CartCountLink } from "@/modules/restaurant/ui/cart-count";
import { FeaturedItems } from "@/modules/restaurant/ui/featured-items";

// The CTA opens /custom-cake, whose heading here is "Bulk orders for Eid, weddings & events": "Order cake" did not match it
const HEADER_CTA: LocalizedString = { en: "Bulk orders", ur: "بلک آرڈرز" };
const BULK_EYEBROW: LocalizedString = { en: "Bulk & gift orders", ur: "بلک اور گفٹ آرڈرز" };
const DELIVERY_EYEBROW: LocalizedString = { en: "Delivery", ur: "ڈیلیوری" };
const FREE: LocalizedString = { en: "Free", ur: "مفت" };
const CLOSING_TEXT: LocalizedString = { en: "Planning an Eid, wedding or office event?", ur: "عید، شادی یا دفتر کی تقریب کی تیاری ہے؟" };
const CLOSING_LINK: LocalizedString = { en: "Request bulk order", ur: "بلک آرڈر کی درخواست" };

/** Letter-spaced eyebrow label; Urdu drops the tracking and gets a slightly larger size for Nastaliq. */
const EYEBROW = "text-xs font-semibold uppercase tracking-[0.35em] rtl:text-sm rtl:tracking-normal";

/*
 * Outlined buttons in Urdu: Nastaliq ascenders (the kaf of "کسٹم", "مکمل") rose into the 1px top border. More
 * top than bottom padding lowers the text so the tall strokes clear the outline (filled buttons have no edge).
 */
const OUTLINE_RTL = "rtl:pt-3 rtl:pb-1.5";

/*
 * Header on the dark maroon bar:
 * - gold Marcellus logotype; on 320px phones the 20px brand was cut to "Mithai & M…", so it steps down to 18px below 360px.
 * - the active desktop link is gold (`aria-current`): the shared dark bar marks it with a white underline only.
 * - the CTA is gold: the stock primary button is maroon on the maroon bar (about 1.1:1, it hardly read as a button).
 *   Below md the CTA's own `hidden md:inline-flex` keeps it off the bar (the drawer has its own full-width CTA).
 */
const HEADER_CLS =
  "[&_a>span.font-heading]:font-normal [&_a>span.font-heading]:tracking-wide [&_a>span.font-heading]:text-t-accent max-[359px]:[&_a>span.font-heading]:text-lg [&_nav_a]:tracking-wide [&>div>nav_a[aria-current=page]]:text-t-accent [&>div>nav_a]:whitespace-nowrap [&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap [&>div>div>.t-btn]:bg-t-accent [&>div>div>.t-btn]:text-t-accent-fg";

/*
 * Testimonials on the dark band (`light`: translucent cards, gold eyebrow, stars and active dot come from the shared
 * block). The cards and arrows get gold edges to match the template's gold frames.
 */
const TESTIMONIALS_CLS = "[&_h2]:font-normal [&_.t-card]:border-t-accent/30";

/**
 * Column counts for the delivery cards. Phones and tablets use 2 compact columns when the count is even and 1 when
 * it is odd, so there is no lone half-width card. On desktop, 4 zones fill a 4-up row instead of a 3+1 orphan.
 */
function zoneCols(n: number) {
  const small = n % 2 === 0 ? "grid-cols-2" : "grid-cols-1";
  return cn(small, n % 4 === 0 && n % 3 !== 0 ? "lg:grid-cols-4" : "lg:grid-cols-3");
}

/* ---------- signature: ornamental gold divider ---------- */
function Ornament({ className, light }: { className?: string; light?: boolean }) {
  const line = light ? "bg-t-accent/40" : "bg-t-accent/60";
  return (
    <div className={cn("mx-auto flex max-w-sm items-center justify-center gap-2", className)} aria-hidden="true">
      <span className={cn("h-px flex-1", line)} />
      <span className="size-1.5 rotate-45 bg-t-accent" />
      <span className="size-2.5 rotate-45 border border-t-accent" />
      <span className="size-1.5 rotate-45 bg-t-accent" />
      <span className={cn("h-px flex-1", line)} />
    </div>
  );
}

/** Gold double frame around imagery. */
function GoldFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative p-2", className)}>
      <span className="absolute inset-0 border border-t-accent" aria-hidden="true" />
      <span className="absolute inset-2 border border-t-accent/40" aria-hidden="true" />
      <div className="relative">{children}</div>
    </div>
  );
}

const GIFTING = [
  { icon: Moon, en: "Eid boxes", ur: "عید باکس" },
  { icon: PartyPopper, en: "Weddings", ur: "شادی" },
  { icon: Building2, en: "Corporate gifting", ur: "کارپوریٹ تحفے" },
  { icon: Gift, en: "Gift hampers", ur: "گفٹ ہیمپر" },
];

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const rc = toRestaurantCtx(ctx);
  return (
    <OrderProvider host={ctx.host}>
      {/* Marcellus ships a single weight: stop the browser from smearing a faux bold on bold headings */}
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg [font-synthesis:none]">
        <AnnouncementBar ctx={ctx} variant="accent" />
        <SiteHeader
          ctx={ctx}
          variant="dark"
          cta={{ label: HEADER_CTA, href: "/custom-cake" }}
          rightSlot={<CartCountLink host={ctx.host} label={t(rs.yourOrder, ctx.lang)} className="shrink-0 rounded-[var(--t-radius)] border border-t-accent/60 px-3 py-2 text-sm font-semibold text-t-accent [&>span.absolute]:bg-t-accent [&>span.absolute]:text-t-accent-fg [&>span:not(.absolute)]:sr-only" />}
          className={HEADER_CLS}
        />
        <div className="h-px w-full bg-t-accent" aria-hidden="true" />
        <main id="main" className="flex-1">{children}</main>
        <div className="h-px w-full bg-t-accent" aria-hidden="true" />
        {/* phones: bottom room so the floating WhatsApp button and the order bar never cover the copyright row */}
        <SiteFooter ctx={ctx} variant="dark" className="max-sm:pb-20 [&_h3]:font-normal [&_h3]:text-t-accent" />
        {/* the order bar sits beside the WhatsApp button (not stacked 80px above it, where it hid the footer's
            last lines), and is dropped on the checkout page, which shows its own summary */}
        <CartBar ctx={rc} className="pe-24 sm:pe-4" />
        <CartDrawer ctx={rc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </OrderProvider>
  );
}

/* ---------- Hero: centred serif headline between ornaments ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  return (
    <section className="relative overflow-hidden bg-t-muted">
      <Container className="relative py-16 text-center sm:py-20">
        <div className="t-fade-up mx-auto max-w-3xl">
          <Ornament className="mb-6" />
          {t(h.eyebrow, lang) ? <span className={cn(EYEBROW, "text-t-primary")}>{t(h.eyebrow, lang)}</span> : null}
          <h1 className="font-heading mt-5 text-4xl font-normal leading-[1.15] text-t-fg sm:text-5xl lg:text-6xl rtl:leading-[1.5]">{t(h.title, lang)}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-t-muted-fg rtl:leading-9">{t(h.subtitle, lang)}</p>
          <Ornament className="mt-7" />
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary px-6" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className={cn("t-btn border border-t-accent bg-transparent px-6 text-t-fg hover:bg-t-accent hover:text-t-accent-fg", OUTLINE_RTL)} />
          </div>
          {h.badges?.length ? (
            <ul className="mt-8 flex flex-wrap justify-center gap-2">
              {h.badges.map((b, i) => (
                <li key={i} className="inline-flex items-center gap-2 rounded-[var(--t-radius)] border border-t-accent/60 bg-t-card px-3 py-1.5 text-sm font-medium">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <GoldFrame className="mx-auto mt-12 max-w-4xl">
          <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="aspect-[16/9] w-full object-cover" fallback={<Cookie className="size-14 text-t-primary/40" />} />
        </GoldFrame>
      </Container>
    </section>
  );
}

/* ---------- Custom cake reframed: bulk & gift orders ---------- */
function BulkOrders({ ctx }: TemplatePageProps) {
  const d = section(ctx, customCakeSection);
  if (!d) return null;
  const lang = ctx.lang;
  return (
    <section id="custom-cake" className="bg-t-dark py-16 text-t-dark-fg sm:py-20">
      <Container className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
        <div>
          {/* the block is framed as bulk & gift orders, so the generic "Custom cake request" label did not fit */}
          <span className={cn(EYEBROW, "text-t-accent")}>{t(BULK_EYEBROW, lang)}</span>
          <h2 className="font-heading mt-4 text-3xl font-normal leading-tight sm:text-4xl rtl:leading-[1.6]">{t(d.title, lang)}</h2>
          <Ornament className="mx-0 mt-6 max-w-xs" light />
          <p className="mt-6 max-w-xl text-t-dark-fg/75 rtl:leading-8">{t(d.text, lang)}</p>
          <ul className="mt-8 grid grid-cols-2 gap-2 sm:gap-3">
            {GIFTING.map((g) => (
              <li key={g.en} className="flex items-center gap-2.5 border border-t-accent/30 px-3 py-3 text-sm font-medium sm:gap-3 sm:px-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-t-accent text-t-accent-fg">
                  <g.icon className="size-4" aria-hidden="true" />
                </span>
                {lang === "ur" ? g.ur : g.en}
              </li>
            ))}
          </ul>
          <div className="mt-9">
            <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent px-6" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
          </div>
        </div>
        {/* stacked below lg: a full-width 4:5 image was ~900px tall on tablets, so it is landscape until the 2-column layout */}
        <GoldFrame>
          <Img src={d.image} alt="" className="aspect-[4/3] w-full object-cover sm:aspect-[16/9] lg:aspect-[4/5]" fallback={<Gift className="size-12 text-t-accent/50" />} />
        </GoldFrame>
      </Container>
    </section>
  );
}

/* ---------- Featured menu (module kit) inside a gold frame ---------- */
function FeaturedMenu({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredMenuSection);
  if (!d) return null;
  const lang = ctx.lang;
  return (
    <section id="menu" className="bg-t-bg py-16 sm:py-20">
      <Container>
        {t(d.eyebrow, lang) ? <p className={cn(EYEBROW, "text-center text-t-primary")}>{t(d.eyebrow, lang)}</p> : null}
        <Ornament className="mt-5" />
        <div className="mt-6 border border-t-accent/50 p-3 min-[400px]:p-4 sm:p-8">
          {/* Inside the gold frame: drop the kit's own section padding and container gutter (it doubled the
              frame padding), and turn off its built-in "See full menu" links so only the editable section CTA
              below remains; the cards keep their Customize buttons. On phones the price row always stacks
              (button under the price): with free wrapping some cards had the button beside the price and others
              under it, depending on the price's width. Below 400px the thumbnail and frame padding step down and the
              button text stays on one line: the Urdu "اپنی پسند کے مطابق" wrapped to 2 lines inside the fixed-height
              (h-9) button and spilled out of its border on 320px phones. */}
          <FeaturedItems
            ctx={ctx}
            take={d.count || 6}
            title={t(d.title, lang)}
            layout="list"
            showCta={false}
            className="py-0 sm:py-0 [&_h2]:font-normal rtl:[&_h2]:leading-[1.5] [&>.t-container]:px-0! max-sm:[&_.t-card>div:last-child>div:last-child]:flex-col max-sm:[&_.t-card>div:last-child>div:last-child]:items-start max-[399px]:[&_.t-card>:first-child]:size-20 [&_.t-card_.t-btn]:whitespace-nowrap"
          />
          <div className="mt-8 text-center">
            <CtaButton value={d.cta} ctx={ctx} className={cn("t-btn border border-t-primary bg-transparent px-6 text-t-primary hover:bg-t-primary hover:text-t-primary-fg", OUTLINE_RTL)} />
          </div>
        </div>
      </Container>
    </section>
  );
}

/*
 * ---------- Gallery: square gold-framed tiles, column count chosen so the last row is full ----------
 * Square like the template's other gold frames (the stock tiles follow the theme radius). The frame targets the tiles
 * (`aria-haspopup` openers) only: a plain `[&_button]` also put gold rings and padding on the lightbox's round
 * close / previous / next buttons.
 */
async function Gallery({ ctx }: TemplatePageProps) {
  const album = (ctx.sections.gallery?.data as { album?: string } | undefined)?.album ?? "general";
  // same arguments as GalleryBlock's own query (including its fallback to every album when the section's album is
  // empty), so the per-request cache serves both and the count matches the photos actually shown
  let rows = await getGallery(ctx.tenant.id, album, 12);
  if (!rows.length && album !== "all") rows = await getGallery(ctx.tenant.id, "all", 12);
  const columns = rows.length % 3 !== 0 && rows.length % 4 === 0 ? 4 : 3;
  return <GalleryBlock ctx={ctx} variant="grid" columns={columns} square className="bg-t-muted [&_button[aria-haspopup]]:border [&_button[aria-haspopup]]:border-t-accent [&_button[aria-haspopup]]:p-1 [&_h2]:font-normal rtl:[&_h2]:leading-[1.5]" />;
}

/*
 * ---------- Delivery areas: gold-bordered cards ----------
 * On the page background, not muted: the gallery above is muted, and two muted bands ran together with no edge.
 * Phones get 2 compact columns for an even count: 4 full-width cards took ~760px of scrolling for four area names.
 */
async function DeliveryAreas({ ctx }: TemplatePageProps) {
  const d = section(ctx, deliveryAreasSection);
  if (!d) return null;
  const zones = await getDeliveryZones(ctx.tenant.id);
  const lang = ctx.lang;
  return (
    <section id="delivery" className="bg-t-bg py-16 sm:py-20">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          {/* "Delivering to" above "We deliver to" repeated itself */}
          <span className={cn(EYEBROW, "text-t-primary")}>{t(DELIVERY_EYEBROW, lang)}</span>
          <h2 className="font-heading mt-3 text-3xl font-normal sm:text-4xl rtl:leading-[1.5]">{t(d.title, lang)}</h2>
          <p className="mt-4 text-t-muted-fg rtl:leading-8">{t(d.text, lang)}</p>
          <Ornament className="mt-7" />
        </div>
        {zones.length ? (
          <ul className={cn("mt-10 grid gap-3 sm:gap-4", zoneCols(zones.length))}>
            {zones.map((z) => (
              <li key={z.id} className="border border-t-accent/50 bg-t-card px-3 py-4 text-center sm:p-5">
                <span className="mx-auto flex size-9 items-center justify-center rounded-full bg-t-primary text-t-primary-fg sm:size-10">
                  <MapPin className="size-4 sm:size-5" aria-hidden="true" />
                </span>
                <h3 className="font-heading mt-3 text-base sm:text-lg">{t(z.name, ctx.lang)}</h3>
                <p className="mt-2 text-sm text-t-muted-fg">
                  {/* the amount never splits ("Rs" / "100") in the narrow 2-column cards on 320px phones; Urdu pages
                      use the Urdu amount ("100 روپے") like the checkout zone list, isolated so it keeps its order */}
                  {t(ui.deliveryFee, lang)}:{" "}
                  <strong className="font-semibold whitespace-nowrap text-t-fg">
                    <bdi>{z.fee ? formatPKR(z.fee, { lang }) : t(FREE, lang)}</bdi>
                  </strong>
                </p>
                {z.etaMins ? (
                  <p className="mt-1 inline-flex items-center gap-1 text-sm text-t-muted-fg">
                    <Timer className="size-3.5" aria-hidden="true" /> {z.etaMins} {t(rs.mins, lang)}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mx-auto mt-8 max-w-xl border border-dashed border-t-accent/60 p-6 text-center text-sm text-t-muted-fg">{sitePlace(ctx).address || sitePlace(ctx).city}</p>
        )}
      </Container>
    </section>
  );
}

/* ---------- Hours in a gold frame, on a muted band after the delivery section ---------- */
function Hours({ ctx }: TemplatePageProps) {
  const d = section(ctx, hoursSection);
  if (!d || !ctx.settings.hours.length) return null;
  return (
    <section id="hours" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <GoldFrame className="mx-auto max-w-xl">
          <div className="bg-t-card p-6 sm:p-9">
            <HoursTable ctx={ctx} headingLevel="h2" title={t(d.title, ctx.lang)} className="[&_h2]:font-normal [&_h2]:text-xl" />
          </div>
        </GoldFrame>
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
        customCake: () => <BulkOrders ctx={ctx} />,
        featuredMenu: () => <FeaturedMenu ctx={ctx} />,
        // the ornament leads into the heading like the hero's: the block's own 80px top padding left it floating
        // ~85px above the eyebrow, detached from the section it introduces
        process: () => (
          <div className="bg-t-muted pt-14">
            <Ornament />
            <ProcessBlock ctx={ctx} variant="steps" className="bg-t-muted pt-8 sm:pt-8 [&_h2]:font-normal [&_ol_span:first-child]:bg-t-accent [&_ol_span:first-child]:text-t-accent-fg" />
          </div>
        ),
        // square, unshadowed gold frame like the hero, bulk and hours frames (the stock photo is rounded with a drop shadow)
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="[&_h2]:font-normal rtl:[&_h2]:leading-[1.5] [&_img]:rounded-none [&_img]:border [&_img]:border-t-accent [&_img]:p-2 [&_img]:shadow-none" />,
        gallery: () => <Gallery ctx={ctx} />,
        deliveryAreas: () => <DeliveryAreas ctx={ctx} />,
        hours: () => <Hours ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className={TESTIMONIALS_CLS} light />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className="bg-t-bg [&_h2]:font-normal" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" className="[&_h2]:font-normal" />,
      })}
      {/* closing strip: points to the bulk/gift request (it used to say "Order Now" while linking to /custom-cake) */}
      <section className="bg-t-muted py-8">
        <Container className="flex flex-col items-center justify-between gap-3 text-center text-sm text-t-muted-fg sm:flex-row sm:text-start">
          <span className="inline-flex items-center gap-2">
            <Gift className="size-4 shrink-0 text-t-primary" aria-hidden="true" /> {t(CLOSING_TEXT, ctx.lang)}
          </span>
          <SmartLink href="/custom-cake" ctx={ctx} className="inline-flex items-center gap-1 font-semibold text-t-primary hover:underline">
            {t(CLOSING_LINK, ctx.lang)} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </SmartLink>
        </Container>
      </section>
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
