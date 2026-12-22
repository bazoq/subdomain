/**
 * pizza-05 "Midnight Slice" (#905)
 * Late-night neon: black chrome with a glowing pink wordmark, an always-running marquee
 * ticker of deals under the header, neon-outlined hero slice, deals as glowing bordered
 * cards and an hours block that plays up the late-night window.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Moon, MapPin, Phone, Pizza, Sparkles, Timer, Zap } from "lucide-react";
import type { SectionContent, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { ctaSection, heroSection, hoursSection } from "@/templates/shared/sections";
import { dealsSection, deliveryAreasSection, featuredMenuSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat } from "@/templates/ui";
import { ls, t, ui, type Lang } from "@/lib/i18n";
import { gridSizes } from "@/lib/responsive-image";
import { cn, formatPKR } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, GalleryBlock, HoursTable, ProcessBlock, SiteFooter, SiteHeader, TestimonialsBlock } from "@/modules/shared/ui";
import { formatPhone, sitePlace } from "@/modules/shared/ui/contact-info";
import { OpenBadge } from "@/modules/restaurant/ui";
import { OrderProvider, CartBar, CartDrawer, CartCountLink, MenuItemCard } from "@/modules/restaurant/ui/islands";
import { toRestaurantCtx } from "@/modules/restaurant/types";
import { rs } from "@/modules/restaurant/strings";
import { getDeliveryZones, getFeaturedItems } from "@/modules/restaurant/queries";

const L = {
  deals: ls("Deals", "ڈیلز"),
  freeDelivery: ls("Free delivery", "مفت ڈیلیوری"),
  lateNight: ls("Late night", "رات گئے"),
  prepTime: ls("Prep time", "تیاری کا وقت"),
  tonight: ls("Tonight", "آج رات"),
  zones: ls("Delivery zones", "ڈیلیوری زونز"),
};

const GLOW = "shadow-[0_0_25px_color-mix(in_srgb,var(--t-primary)_45%,transparent)]";
const GLOW_HOVER = "hover:shadow-[0_0_25px_color-mix(in_srgb,var(--t-primary)_45%,transparent)]";

/* The violet accent (#7c3aed) as small text on the near-black cards was ~3:1 ("SAVE RS 600", "VIEW DEALS").
 * Text and outlines use a lifted tint of the (tenant-editable) accent; filled accent buttons keep the real colour. */
const ACCENT_TEXT = "text-[color-mix(in_srgb,var(--t-accent)_55%,white)]";
const ACCENT_BORDER = "border-[color-mix(in_srgb,var(--t-accent)_70%,white)]";

/* Letter-spacing pulls Nastaliq words apart ("رات 3  بجے"); Urdu text keeps normal tracking. */
const RTL_TRACK = "rtl:tracking-normal";

/* Header fixes:
 * - the unlayered `.t-btn{display:inline-flex}` beats the shared `hidden md:inline-flex`, so "Order Now" leaked
 *   onto phones, wrapped onto 2 lines and cut the brand to "MIDNIGHT S…"; it is re-hidden below md
 *   (the drawer keeps its own CTA).
 * - brand, nav links and the CTA never shrink or wrap. The brand drops the shared tracking-tight (the Bangers
 *   letters ran into each other) and gets a tighter glow (the 14px one blurred the wordmark).
 * - nav links are uppercase + letter-spaced, but not in Urdu. */
const HEADER_CLS = cn(
  "bg-t-dark [&_nav_a]:uppercase [&_nav_a]:tracking-wider rtl:[&_nav_a]:normal-case rtl:[&_nav_a]:tracking-normal",
  "[&>div>a:first-child]:shrink-0 [&>div>a:first-child>span]:tracking-wide [&>div>a:first-child>span]:text-t-primary",
  "[&>div>a:first-child>span]:drop-shadow-[0_0_8px_color-mix(in_srgb,var(--t-primary)_60%,transparent)]",
  "max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap [&>div>nav_a]:whitespace-nowrap",
  // the header "Order now" was the only mixed-case CTA next to the uppercase nav and the uppercase hero/deal buttons
  "[&>div>div>.t-btn]:uppercase",
  // the mobile drawer repeated the brand in plain white: same neon wordmark as the header bar
  "[&_#mobile-nav_[role=dialog]>div:first-child>span]:tracking-wide [&_#mobile-nav_[role=dialog]>div:first-child>span]:text-t-primary",
);

/* Footer wordmark: plain white Bangers read as a different brand from the neon header; same pink glow. */
const FOOTER_CLS = cn(
  "border-t border-t-border",
  "[&>div>div:first-child>a>span]:tracking-wide [&>div>div:first-child>a>span]:text-t-primary",
  "[&>div>div:first-child>a>span]:drop-shadow-[0_0_8px_color-mix(in_srgb,var(--t-primary)_60%,transparent)]",
);

const MENU_CARD_TITLE =
  "[&_.t-card_h3.font-heading]:text-lg [&_.t-card_h3.font-heading]:tracking-wide rtl:[&_.t-card_h3.font-heading]:tracking-normal";

/* Centred wrapping rows: 1 / 2 / 3 per row, so 2 or 4 cards do not leave an empty column hugging one side. */
const CARD_ROW = "flex flex-wrap justify-center";
const CARD_COL = "w-full md:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]";
/* Rendered photo widths, so phones stop loading the 800–1600px files (production sweep: 3–6x wasted pixels).
 * Deal photos fill a CARD_COL cell inside a 2px border; the hero slice is a max-w-md (448px) circle. */
const DEAL_SIZES = gridSizes({ base: 1, md: 2, lg: 3, gap: 24, gapSm: 24, inset: 4 });
const HERO_SIZES = "(min-width: 480px) 448px, calc(100vw - 32px)";

/* ---------- signature: deals marquee ticker ---------- */
/** One ticker entry: sparkle, deal name, neon price, muted badge. The explicit spaces are for screen readers
 *  (flex drops whitespace-only text, so they do not change the layout). */
function TickerEntry({ it, lang }: { it: SectionContent<typeof dealsSection>["items"][number]; lang: Lang }) {
  const badge = badgeLabel(it.badge, lang);
  return (
    <>
      <Sparkles className={cn("size-3.5 shrink-0", ACCENT_TEXT)} aria-hidden="true" />
      {t(it.title, lang)}{" "}
      <bdi className="text-t-primary">{formatPKR(it.price, { lang })}</bdi>
      {/* isolated so an English badge keeps its own word order in RTL */}
      {badge ? (
        <>
          {" "}
          <span className="text-t-muted-fg">
            · <bdi>{badge}</bdi>
          </span>
        </>
      ) : null}
    </>
  );
}

function Ticker({ ctx }: TemplatePageProps) {
  const d = section(ctx, dealsSection);
  const lang = ctx.lang;
  const items = d?.items?.length ? d.items : [];
  if (!items.length) return null;
  /* The loop shifts the track by -50%, so each half must be wider than the widest screen: with 3 deals one
   * half was ~1350px, which left an empty band at the end of every loop from 1440px up. Each half now repeats
   * the deals to at least 8 entries, and the duration scales with the entries (about 10s each, the old pace). */
  const reps = Math.max(1, Math.ceil(8 / items.length));
  const half = Array.from({ length: reps }, () => items).flat();
  const line = (
    <span className="flex shrink-0 items-center">
      {half.map((it, i) => (
        <span
          key={i}
          // the track is forced LTR (see below); each entry keeps the page's reading direction
          dir={lang === "ur" ? "rtl" : "ltr"}
          className={cn("flex items-center gap-2 whitespace-nowrap px-6 text-sm font-bold uppercase tracking-[0.2em]", RTL_TRACK)}
        >
          <TickerEntry it={it} lang={lang} />
        </span>
      ))}
    </span>
  );
  /* - A labelled landmark: the strip sits between the header and <main>, so its deal list was outside every
   *   landmark (axe `region`).
   * - The deals are listed once in a real list. It is screen-reader-only while the strip moves; with reduced
   *   motion the marquee stops, so the strip used to freeze mid-entry ("SAVE RS 6" cut at the edge on phones):
   *   that list is shown instead, centred and wrapping, each deal once.
   * - `m-0!`: the sr-only -1px margin pushed the 1px list past the page edge (1px of horizontal scroll in RTL).
   * - The moving track is `dir="ltr"`: in RTL it was anchored to the right edge, so the -50% shift slid it away
   *   and opened an empty band up to half the screen wide on Urdu pages. It is hidden from screen readers. */
  return (
    <aside aria-label={t(L.deals, lang)} className="relative border-y border-t-border bg-t-muted text-t-fg">
      <ul className="sr-only m-0! motion-reduce:not-sr-only motion-reduce:flex motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-x-8 motion-reduce:gap-y-1 motion-reduce:px-4 motion-reduce:py-2">
        {items.map((it, i) => (
          <li
            key={i}
            // tracking by language, not `rtl:`: a breakpoint `sm:tracking-*` could outrank `rtl:tracking-normal`
            className={cn("flex flex-wrap items-center justify-center gap-x-2 text-xs font-bold uppercase sm:text-sm", lang === "ur" ? "tracking-normal" : "tracking-wider sm:tracking-[0.2em]")}
          >
            <TickerEntry it={it} lang={lang} />
          </li>
        ))}
      </ul>
      <div aria-hidden="true" dir="ltr" className="overflow-hidden py-2 motion-reduce:hidden">
        <div className="t-marquee flex w-max" style={{ animationDuration: `${half.length * 10}s` }}>
          {line}
          {line}
        </div>
      </div>
    </aside>
  );
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const rc = toRestaurantCtx(ctx);
  const lang = ctx.lang;
  const phone = ctx.settings.contact.phone;
  return (
    <OrderProvider host={ctx.host}>
      {/* Bangers ships a single weight: no synthesized (smeared) bold on headings, brand and footer titles.
       * Menu-card names (shared MenuItemCard, text-base) were a cramped 16px condensed smudge on home and /menu:
       * one step larger with a little tracking (not in Urdu). */}
      <div className={cn("flex min-h-screen flex-col bg-t-bg text-t-fg [font-synthesis:none]", MENU_CARD_TITLE)}>
        <AnnouncementBar ctx={ctx} variant="accent" />
        <SiteHeader
          ctx={ctx}
          variant="dark"
          cta={{ label: ui.orderNow, href: "/menu" }}
          className={HEADER_CLS}
          rightSlot={
            <div className="flex items-center gap-2">
              {/* pill only, from xl: at lg the nav needs the room, and the long "closed now…" notice squeezed the row */}
              <OpenBadge ctx={ctx} showHours={false} className="hidden shrink-0 flex-nowrap whitespace-nowrap xl:flex [&>span.text-t-muted-fg]:hidden" />
              {phone ? (
                // md while the nav is hidden, then again from xl
                <a href={`tel:${phone}`} dir="ltr" className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-t-primary md:inline-flex lg:hidden xl:inline-flex">
                  <Phone className="size-4" aria-hidden="true" /> {formatPhone(phone)}
                </a>
              ) : null}
              <CartCountLink
                host={ctx.host}
                label={t(ui.cart, lang)}
                className="shrink-0 whitespace-nowrap rounded-[var(--t-radius)] border border-t-primary px-3 py-1.5 text-sm font-bold text-t-primary hover:bg-t-primary/10"
              />
            </div>
          }
        />
        <Ticker ctx={ctx} />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="dark" showHours className={FOOTER_CLS} />
        <CartBar ctx={rc} className="pe-24 sm:pe-4" />
        <CartDrawer ctx={rc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </OrderProvider>
  );
}

/* ---------- Hero: neon-outlined slice ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // an emptied badge ({ en: "" }) is truthy: map to labels first and drop the empty ones
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="relative overflow-hidden py-16 lg:py-24">
      <div aria-hidden="true" className="pointer-events-none absolute -start-32 top-10 size-96 rounded-full bg-t-primary/25 blur-[100px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -end-24 bottom-0 size-96 rounded-full bg-t-accent/30 blur-[100px]" />
      <Container className="relative grid items-center gap-12 lg:grid-cols-2">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            // solid page fill: over the pink glow blob the neon text fell to 4.29:1 (axe, Urdu 390); on bg it is 5.7:1
            <span className={cn("inline-flex items-center gap-2 rounded-full border border-t-primary bg-t-bg px-4 py-1.5 text-xs font-bold uppercase tracking-[0.3em] text-t-primary", RTL_TRACK)}>
              <Moon className="size-3.5" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* Urdu at lg (1024-1279): 96px Nastaliq in the half-width column broke "رات دیر تک؟" over two lines
           * (three tall lines in all); one step smaller until xl keeps it at two lines like the other widths */}
          <h1 className="font-heading mt-5 text-5xl uppercase leading-[0.95] text-t-fg drop-shadow-[0_0_30px_color-mix(in_srgb,var(--t-primary)_55%,transparent)] sm:text-7xl lg:text-8xl lg:max-xl:rtl:text-7xl">
            {t(h.title, lang)}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className={cn("t-btn t-btn-primary px-7 uppercase", GLOW)} icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className={cn("t-btn border px-7 uppercase hover:bg-t-accent/10", ACCENT_BORDER, ACCENT_TEXT)} />
          </div>
          {badges.length ? (
            <ul className="mt-9 flex flex-wrap gap-2">
              {badges.map((b, i) => (
                <li key={i} className={cn("inline-flex items-center gap-2 rounded-full bg-t-muted px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-t-fg", RTL_TRACK)}>
                  <span className={cn("[&_svg]:size-3.5", ACCENT_TEXT)} aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {/* isolated: an English label in RTL would flip "30-min delivery" into "min delivery-30" */}
                  <bdi>{b.label}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="relative mx-auto w-full max-w-md">
          <div aria-hidden="true" className="absolute inset-0 rounded-full bg-t-primary/30 blur-3xl" />
          <Img
            src={h.image}
            priority
            sizes={HERO_SIZES}
            crop={1}
            alt=""
            className={cn("relative aspect-square w-full rounded-full border-2 border-t-primary object-cover", GLOW)}
            fallback={<Pizza className="size-20 text-t-primary/60" />}
          />
          <span className={cn("absolute -bottom-3 start-1/2 inline-flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-t-accent px-5 py-2 text-sm font-bold uppercase tracking-wider text-t-accent-fg rtl:translate-x-1/2", RTL_TRACK, GLOW)}>
            <Zap className="size-4" aria-hidden="true" /> {t(L.tonight, lang)}
          </span>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Deals: neon-bordered cards ---------- */
function Deals({ ctx }: TemplatePageProps) {
  const d = section(ctx, dealsSection);
  if (!d || !d.items?.length) return null;
  const lang = ctx.lang;
  /* No `scroll-mt-*` on the anchored sections (#deals, #menu, #delivery, #hours, #about): the root
   * `scroll-padding-top` already clears the sticky header, and both together stopped /#deals ~80px too low. */
  return (
    <section id="deals" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} className="[&_h2]:uppercase" />
        <ul className={cn(CARD_ROW, "gap-6")}>
          {d.items.map((it, i) => (
            <li
              key={i}
              className={cn(CARD_COL, "flex flex-col overflow-hidden rounded-[var(--t-radius)] border-2 border-t-primary bg-t-card transition hover:-translate-y-1", GLOW_HOVER)}
            >
              {it.image ? <Img src={it.image} alt="" sizes={DEAL_SIZES} crop={16 / 9} className="aspect-[16/9] w-full object-cover opacity-90" /> : null}
              <div className="flex flex-1 flex-col p-5">
                {badgeLabel(it.badge, lang) ? (
                  <bdi className={cn("self-start rounded-full border px-3 py-0.5 text-[11px] font-bold uppercase tracking-widest rtl:text-xs", RTL_TRACK, ACCENT_BORDER, ACCENT_TEXT)}>{badgeLabel(it.badge, lang)}</bdi>
                ) : null}
                <h3 className="font-heading mt-3 text-3xl uppercase text-t-primary">{t(it.title, lang)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-t-muted-fg">{t(it.description, lang)}</p>
                <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                  <bdi className="font-heading text-3xl text-t-fg">{formatPKR(it.price, { lang })}</bdi>
                  <Link href="/menu" className="t-btn t-btn-accent shrink-0 whitespace-nowrap px-4 py-2 text-sm uppercase">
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
 * The shared FeaturedItems block added its own "See full menu" twice (a header link plus a phone-only
 * full-width button that the unlayered `.t-btn` also shows on desktop), on top of this section's CTA,
 * and 2 featured items left an empty third column. It also ignored the section's eyebrow. */
async function FeaturedMenu({ ctx }: TemplatePageProps) {
  const fm = section(ctx, featuredMenuSection);
  if (!fm) return null;
  const items = await getFeaturedItems(ctx.tenant.id, fm.count || 6);
  if (!items.length) return null;
  const lang = ctx.lang;
  const rc = toRestaurantCtx(ctx);
  return (
    <section id="menu" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={fm.eyebrow} title={fm.title} lang={lang} className="[&_h2]:uppercase" />
        <ul className={cn(CARD_ROW, "gap-6")}>
          {items.map((item) => (
            <li
              key={item.id}
              className={cn(CARD_COL, "flex [&>*]:w-full [&_.t-card]:border-t-border [&_.t-card]:transition [&_.t-card:hover]:border-t-primary", "[&_.t-card:hover]:shadow-[0_0_20px_color-mix(in_srgb,var(--t-primary)_35%,transparent)]")}
            >
              <MenuItemCard item={item} ctx={rc} />
            </li>
          ))}
        </ul>
        <div className="mt-10 text-center">
          <CtaButton
            value={fm.cta}
            ctx={ctx}
            className="t-btn whitespace-nowrap border border-t-primary px-6 uppercase text-t-primary hover:bg-t-primary/10"
            icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />}
          />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Delivery areas: neon chips ----------
 * Name + fee + min order + ETA in one rounded-full pill wrapped into 2-line cramped capsules on phones
 * ("Delivery Fee Rs / 100"); each part now stays on one line and the pill wraps between parts, as a
 * rounded card on phones and a pill from sm. */
async function DeliveryAreas({ ctx }: TemplatePageProps) {
  const d = section(ctx, deliveryAreasSection);
  if (!d) return null;
  const zones = await getDeliveryZones(ctx.tenant.id);
  const lang = ctx.lang;
  const r = ctx.settings.restaurant;
  /* - the section had no eyebrow (every other home section has one) and, after the same-colour gallery band,
   *   read as ~200px of dead space: a hairline top border and a fixed "Delivery zones" eyebrow mark the break.
   * - the one-line pills wrapped unevenly (2 + 1 + 1 rows of different widths on desktop; on phones the ETA or
   *   the minimum order dropped to a second line depending on the name). Each zone is now an equal-width card
   *   with the name on top and the fee / minimum / ETA line under it, 1 per row on phones, 2 from sm, and an
   *   odd last card centred. */
  return (
    <section id="delivery" className="border-t border-t-border py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={L.zones} title={d.title} subtitle={d.text} lang={lang} className="[&_h2]:uppercase" />
        {zones.length ? (
          <ul className="mx-auto flex max-w-4xl flex-wrap justify-center gap-3">
            {zones.map((z) => (
              <li
                key={z.id}
                className="flex w-full flex-col gap-1.5 rounded-[var(--t-radius)] border border-t-primary/50 bg-t-card px-4 py-3 text-sm transition hover:border-t-primary hover:shadow-[0_0_16px_color-mix(in_srgb,var(--t-primary)_30%,transparent)] sm:w-[calc((100%-0.75rem)/2)]"
              >
                <span className="flex items-center gap-2">
                  <MapPin className="size-4 shrink-0 text-t-primary" aria-hidden="true" />
                  <span className={cn("font-bold uppercase tracking-wider", RTL_TRACK)}>{t(z.name, ctx.lang)}</span>
                </span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 ps-6">
                  <span className={cn("whitespace-nowrap text-xs font-semibold", z.fee === 0 ? ACCENT_TEXT : "text-t-muted-fg")}>
                    {z.fee === 0 ? t(L.freeDelivery, lang) : `${t(ui.deliveryFee, lang)} `}
                    {z.fee === 0 ? null : <bdi>{formatPKR(z.fee, { lang })}</bdi>}
                  </span>
                  {z.minOrder > 0 ? (
                    <span className="whitespace-nowrap text-xs text-t-muted-fg">
                      {t(rs.minOrder, lang)} <bdi>{formatPKR(z.minOrder, { lang })}</bdi>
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
          // a bare "30 min" here is the kitchen's prep time but read like a delivery promise: labelled, and dropped
          // when no prep time is set ("0 min")
          <p className="text-center text-sm text-t-muted-fg">
            {t(ui.deliveryFee, lang)} <bdi>{formatPKR(r.defaultDeliveryFee, { lang })}</bdi>
            {r.prepTimeMins > 0 ? (
              <>
                {" · "}
                <bdi>
                  {t(L.prepTime, lang)}: {r.prepTimeMins} {t(rs.mins, lang)}
                </bdi>
              </>
            ) : null}
          </p>
        )}
      </Container>
    </section>
  );
}

/* ---------- Hours: late-night panel ---------- */
function Hours({ ctx }: TemplatePageProps) {
  const hs = section(ctx, hoursSection);
  if (!hs) return null;
  const lang = ctx.lang;
  const c = ctx.settings.contact;
  return (
    <section id="hours" className="bg-t-muted py-16 sm:py-20">
      <Container className="grid gap-8 lg:grid-cols-2 lg:items-center">
        <div>
          {/* `!`: the unlayered `.t-eyebrow{display:inline-block}` beat inline-flex and put the moon on its own line */}
          <span className="t-eyebrow inline-flex! items-center gap-2">
            <Moon className="size-4" aria-hidden="true" /> {t(L.lateNight, lang)}
          </span>
          <h2 className="font-heading mt-2 text-4xl uppercase sm:text-5xl">{t(hs.title, lang)}</h2>
          <OpenBadge ctx={ctx} className="mt-5" />
          {c.phone ? (
            <a href={`tel:${c.phone}`} dir="ltr" className="font-heading mt-6 flex w-fit items-center gap-2 text-3xl text-t-primary">
              <Phone className="size-6" aria-hidden="true" /> {formatPhone(c.phone)}
            </a>
          ) : null}
          {c.address ? (
            <p className="mt-4 flex items-start gap-2 text-sm text-t-muted-fg">
              <MapPin className={cn("mt-0.5 size-4 shrink-0", ACCENT_TEXT)} aria-hidden="true" />
              <bdi>{sitePlace(ctx).full}</bdi>
            </p>
          ) : null}
        </div>
        <div className={cn("rounded-[var(--t-radius)] border-2 border-t-primary bg-t-card p-6 sm:p-8", GLOW)}>
          <HoursTable ctx={ctx} showStatus={false} className="[&_td]:py-2.5 [&_td]:uppercase [&_td]:tracking-wide rtl:[&_td]:tracking-normal" />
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
        // step icons use the lifted accent tint (the raw violet ring and icon were ~3:1 on the near-black band)
        process: () => (
          <ProcessBlock
            ctx={ctx}
            variant="steps"
            className={cn(
              "[&_h2]:uppercase [&_h3]:tracking-wide rtl:[&_h3]:tracking-normal",
              "[&_ol>li>span:first-child]:border [&_ol>li>span:first-child]:bg-t-accent/10",
              "[&_ol>li>span:first-child]:border-[color-mix(in_srgb,var(--t-accent)_70%,white)] [&_ol>li>span:first-child]:text-[color-mix(in_srgb,var(--t-accent)_55%,white)]",
              "[&_ol>li>span:first-child]:shadow-[0_0_18px_color-mix(in_srgb,var(--t-accent)_35%,transparent)]",
            )}
          />
        ),
        about: () => <AboutBlock ctx={ctx} variant="centered" className="bg-t-muted [&_h2]:uppercase" />,
        gallery: () => <GalleryBlock ctx={ctx} variant="grid" columns={4} className="[&_h2]:uppercase [&_img]:opacity-90" />,
        deliveryAreas: () => <DeliveryAreas ctx={ctx} />,
        hours: () => <Hours ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className="[&_h2]:uppercase" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted [&_h2]:uppercase" />,
        // the default black/60 wash left a pale cheese photo behind the white copy: a deeper night wash with a
        // violet corner keeps the text readable and the banner on-theme; the button gets the hero's neon glow
        // (without a photo the banner is solid pink, so the button stays the block's default violet accent)
        cta: () => {
          const photo = !!section(ctx, ctaSection)?.image;
          return (
            <CtaBlock
              ctx={ctx}
              variant="banner"
              className={cn("[&_h2]:uppercase", photo && "[&_h2]:drop-shadow-[0_0_24px_color-mix(in_srgb,var(--t-primary)_55%,transparent)]")}
              overlayClassName="bg-gradient-to-br from-black/85 via-black/75 to-t-accent/50"
              buttonClassName={photo ? cn("t-btn t-btn-primary px-7 uppercase", GLOW) : undefined}
            />
          );
        },
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
