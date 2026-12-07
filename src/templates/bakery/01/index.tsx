/**
 * bakery-01 "Sugar & Flour" (#1201)
 * Pastel patisserie: soft pink header with script logo, cake photo in a circular frame,
 * custom-cake pastel card with occasion icons, round-image menu cards, scalloped section edges.
 */
import * as React from "react";
import { ArrowRight, Baby, Briefcase, Cake, Heart, MapPin, Moon, PartyPopper, Plus, Sparkles, Timer } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, hoursSection } from "@/templates/shared/sections";
import { customCakeSection, deliveryAreasSection, featuredMenuSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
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

/* ---------- signature: scalloped edge (CSS radial gradient, theme tokens only) ---------- */
function Scallop({ token, flip, className }: { token: "bg" | "muted" | "accent" | "card"; flip?: boolean; className?: string }) {
  const color = `var(--t-${token})`;
  return (
    <div
      aria-hidden="true"
      className={cn("h-4 w-full", flip && "rotate-180", className)}
      style={{
        backgroundImage: `radial-gradient(circle at 50% 0, ${color} 11px, transparent 12px)`,
        backgroundSize: "28px 16px",
        backgroundRepeat: "repeat-x",
      }}
    />
  );
}

/*
 * Script (Pacifico) eyebrows and headings for the shared blocks: the shared `.t-eyebrow` is small, bold,
 * uppercase and letter-spaced; here it becomes an 18px normal-case script line. Pacifico ships a single
 * weight, so bold would be synthesised (smeared) — keep it at normal weight.
 */
const SCRIPT_EYEBROW =
  "[&_.t-eyebrow]:font-heading [&_.t-eyebrow]:text-lg [&_.t-eyebrow]:font-normal [&_.t-eyebrow]:normal-case [&_.t-eyebrow]:tracking-normal [&_.t-eyebrow]:text-t-primary";
const SCRIPT_HEADINGS = `${SCRIPT_EYEBROW} [&_h2.font-heading]:font-normal [&_h3.font-heading]:font-normal`;

/* the template's own section titles (custom cake, delivery) in the same script face as the shared blocks' headings,
   so the home page does not alternate between script and bold sans section titles */
const SCRIPT_H2 = "font-heading mt-2 text-3xl font-normal leading-snug tracking-tight text-balance sm:text-4xl rtl:mt-4";

const ORDER_CAKE = { en: "Order cake", ur: "کیک آرڈر کریں" };
const DELIVERY_EYEBROW = { en: "Delivery", ur: "ڈیلیوری" };

const OCCASIONS = [
  { icon: Cake, en: "Birthday", ur: "سالگرہ" },
  { icon: Heart, en: "Wedding", ur: "شادی" },
  { icon: Sparkles, en: "Anniversary", ur: "سالگرہِ شادی" },
  { icon: Baby, en: "Baby shower", ur: "بے بی شاور" },
  { icon: Moon, en: "Eid", ur: "عید" },
  { icon: Briefcase, en: "Corporate", ur: "کارپوریٹ" },
];

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const rc = toRestaurantCtx(ctx);
  return (
    <OrderProvider host={ctx.host}>
      {/* Urdu pills: the shared RTL button rule gives Nastaliq its 1.9 leading, but Nastaliq words rise steeply from
          their first letter: with 8–9px top padding the keheh of "کسٹم" (hero "کسٹم کیک", "کسٹم کیک آرڈر کریں") stood
          ~10px above the pill and the kaf of "مکمل" cut through the outline, while plain labels touched the top
          edge with an 11px gap below. 16/5 (outline 14/3 for its 2px border) lowers the label: plain labels sit
          centred (9px above, 8px below the ink) and the tallest strokes stay within ~2px of the edge. Pills are
          51px in Urdu; fixed-height buttons (h-9 "Add", h-11/h-12 cart and checkout) keep their height and their
          label moves 5px down, which centres it the same way. */}
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg rtl:[&_.t-btn]:pt-4 rtl:[&_.t-btn]:pb-[5px] rtl:[&_.t-btn.t-btn-outline]:pt-[14px] rtl:[&_.t-btn.t-btn-outline]:pb-[3px]">
        <AnnouncementBar ctx={ctx} variant="accent" />
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={{ label: ORDER_CAKE, href: "/custom-cake" }}
          rightSlot={
            <CartCountLink
              host={ctx.host}
              label={t(rs.yourOrder, ctx.lang)}
              /* icon-only pill on phones so the script logo and menu button fit on one line */
              className="shrink-0 whitespace-nowrap rounded-full border border-t-border bg-t-card p-2.5 text-sm font-semibold text-t-primary sm:px-3 sm:py-2 max-sm:[&>span:not(.absolute)]:sr-only"
            />
          }
          /* No `backdrop-blur` here: a backdrop-filter on <header> makes it the containing block of the fixed
             mobile drawer (drawer clipped to the 64px bar). The light header already blurs via a pseudo-element. */
          className="border-b-0 bg-t-accent/40 [&_.t-btn-primary]:rounded-full [&_.t-btn-primary]:whitespace-nowrap [&_a>span.font-heading]:font-normal [&_a>span.font-heading]:text-t-primary [&_nav_a]:rounded-full"
        />
        <main id="main" className="flex-1">{children}</main>
        {/* muted domes rising from the footer into the page background */}
        <Scallop token="muted" flip />
        {/* no footer hours: the home page has its own Hours card and /contact lists them too; the footer copy
            duplicated the table and made the contact column twice as tall as the others */}
        <SiteFooter ctx={ctx} variant="light" showHours={false} className="border-t-0 [&_h3.font-heading]:text-lg [&_h3.font-heading]:font-normal [&_h3.font-heading]:normal-case [&_h3.font-heading]:tracking-normal [&_h3.font-heading]:text-t-primary" />
        {/* default bottom offset: the WhatsApp float lifts itself above the bar (data-fab-lift), so a pb-20 here only
            left the bar hovering 80px up with page content showing beneath it */}
        <CartBar ctx={rc} />
        <CartDrawer ctx={rc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </OrderProvider>
  );
}

/* ---------- Hero: circular cake frame + script eyebrow ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute -start-24 top-10 size-72 rounded-full bg-t-accent/40 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -end-24 bottom-0 size-80 rounded-full bg-t-muted blur-3xl" aria-hidden="true" />
      <Container className="relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
        <div className="t-fade-up order-2 text-center lg:order-1 lg:text-start">
          {t(h.eyebrow, lang) ? <span className="font-heading text-2xl text-t-primary">{t(h.eyebrow, lang)}</span> : null}
          <h1 className="mt-3 text-4xl font-bold leading-[1.1] tracking-tight text-t-fg sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-8 text-t-muted-fg lg:mx-0">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary rounded-full px-6" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn rounded-full bg-t-accent px-6 text-t-accent-fg hover:brightness-95" />
          </div>
          {h.badges?.length ? (
            <ul className="mt-8 flex flex-wrap justify-center gap-2 lg:justify-start">
              {h.badges.map((b, i) => (
                <li key={i} className="inline-flex items-center gap-2 rounded-full border border-t-border bg-t-card px-3 py-1.5 text-sm font-medium text-t-fg">
                  <span className="text-t-primary [&_svg]:size-4">
                    <Icon name={b.icon} />
                  </span>
                  {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="order-1 flex justify-center lg:order-2">
          <div className="relative aspect-square w-72 sm:w-96 lg:w-[28rem]">
            <div className="absolute inset-0 rounded-full border-2 border-dashed border-t-primary/40" aria-hidden="true" />
            <div className="absolute inset-4 overflow-hidden rounded-full bg-t-accent shadow-xl ring-8 ring-t-card">
              <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="h-full w-full object-cover" fallback={<Cake className="size-16 text-t-primary/50" />} />
            </div>
            <span className="absolute -bottom-1 end-4 flex size-20 items-center justify-center rounded-full bg-t-primary text-t-primary-fg shadow-lg [&_svg]:size-8">
              <Cake />
            </span>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Custom cake: pastel card with occasion icons ---------- */
function CustomCake({ ctx }: TemplatePageProps) {
  const d = section(ctx, customCakeSection);
  if (!d) return null;
  const lang = ctx.lang;
  return (
    <section id="custom-cake" className="bg-t-muted">
      <Scallop token="bg" />
      <Container className="py-14 sm:py-20">
        <div className="grid items-center gap-10 rounded-[2.5rem] bg-t-card p-6 shadow-sm sm:p-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <span className="block font-heading text-xl text-t-primary rtl:leading-8">{t(rs.customCake, lang)}</span>
            <h2 className={SCRIPT_H2}>{t(d.title, lang)}</h2>
            <p className="mt-4 text-pretty text-t-muted-fg">{t(d.text, lang)}</p>
            {/* six tiles in one row except at lg, where the text column is too narrow and "Anniversary" touched the tile edges;
                two per row on 320px phones for the same reason */}
            <ul className="mt-6 grid grid-cols-3 gap-3 max-[359px]:grid-cols-2 sm:grid-cols-6 lg:grid-cols-3 xl:grid-cols-6">
              {OCCASIONS.map((o) => (
                <li key={o.en} className="flex flex-col items-center gap-2 rounded-[1.5rem] bg-t-muted px-2 py-3 text-center text-xs font-semibold text-t-fg">
                  <span className="flex size-10 items-center justify-center rounded-full bg-t-accent text-t-accent-fg">
                    <o.icon className="size-5" />
                  </span>
                  {lang === "ur" ? o.ur : o.en}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary rounded-full px-6" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-sm">
            <div className="absolute inset-0 rotate-6 rounded-[2.5rem] bg-t-accent" aria-hidden="true" />
            <Img src={d.image} alt="" className="relative h-full w-full rounded-[2.5rem] object-cover shadow-md" fallback={<PartyPopper className="size-14 text-t-primary/40" />} />
          </div>
        </div>
      </Container>
      <Scallop token="bg" flip />
    </section>
  );
}

/* ---------- Featured menu: round-image cards ---------- */
async function FeaturedMenu({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredMenuSection);
  if (!d) return null;
  const items = await getFeaturedItems(ctx.tenant.id, d.count || 6);
  if (!items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="menu" className="bg-t-bg py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} className={SCRIPT_HEADINGS} />
        {/* centred flex rows, so a partial row never hugs one side. Four items sit 2 + 2 on tablets and in one row
            from xl (3 + 1 left a lone card under a full row) */}
        <ul className="flex flex-wrap justify-center gap-6">
          {items.map((item) => {
            const name = t(item.name, lang);
            return (
              <li
                key={item.id}
                className={cn(
                  "group flex w-full flex-col items-center rounded-[2rem] border border-t-border bg-t-card p-6 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-md sm:w-[calc((100%-1.5rem)/2)]",
                  items.length === 4 ? "xl:w-[calc((100%-4.5rem)/4)] xl:px-4" : "lg:w-[calc((100%-3rem)/3)]",
                )}
              >
                {/* badges sit as a sticker on the frame's lower edge, so cards with and without badges line up */}
                <div className="relative">
                  <a href={`/menu#item-${item.slug}`} className="block size-40 overflow-hidden rounded-full bg-t-muted ring-4 ring-t-accent" tabIndex={-1} aria-hidden="true">
                    <Img src={item.imageUrl ?? ""} alt="" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" fallback={<Cake className="size-10 text-t-primary/40" />} />
                  </a>
                  <TagBadges tags={item.tags} lang={lang} className="absolute inset-x-0 -bottom-2 justify-center" />
                </div>
                <h3 className="mt-5 text-lg font-bold">{name}</h3>
                {t(item.description, lang) ? <p className="mt-1 line-clamp-2 text-sm text-t-muted-fg">{t(item.description, lang)}</p> : null}
                {/* price row pinned to the card bottom: one- and two-line descriptions still align across a row. The Urdu
                    amount ("1,900 روپے سے شروع") is too wide to share a line with the button in the 4-up xl cards and
                    on 320px phones, so there every card stacks price over button (otherwise some wrapped and some did not) */}
                <div
                  className={cn(
                    "mt-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-2 pt-4",
                    lang === "ur" && "max-[359px]:flex-col",
                    items.length === 4 && lang === "ur" && "xl:flex-col",
                  )}
                >
                  {/* "From Rs 850" in English, "850 روپے سے شروع" in Urdu (rs.fromSuffix follows the amount), as on /menu.
                      A real space, not a margin, between the two runs: screen readers and copied text read
                      "FromRs 1,800" / "روپےسے شروع" otherwise */}
                  <span className="whitespace-nowrap font-semibold text-t-primary">
                    {item.sizes.length > 1 && lang !== "ur" ? <><span className="text-xs font-normal text-t-muted-fg">{t(rs.fromSuffix, lang)}</span> </> : null}
                    <bdi>{formatPKR(itemStartingPrice(item), { lang })}</bdi>
                    {item.sizes.length > 1 && lang === "ur" ? <> <span className="text-xs font-normal text-t-muted-fg">{t(rs.fromSuffix, lang)}</span></> : null}
                  </span>
                  <a href={`/menu#item-${item.slug}`} className="t-btn t-btn-primary h-9 whitespace-nowrap rounded-full px-3 text-sm" aria-label={`${t(rs.add, lang)} ${name}`}>
                    <Plus className="size-4" /> {t(rs.add, lang)}
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-10 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-outline rounded-full px-6 text-t-fg" />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Delivery areas: pastel pills ---------- */
async function DeliveryAreas({ ctx }: TemplatePageProps) {
  const d = section(ctx, deliveryAreasSection);
  if (!d) return null;
  const zones = await getDeliveryZones(ctx.tenant.id);
  const lang = ctx.lang;
  return (
    <section id="delivery" className="bg-t-bg py-16 sm:py-20">
      <Container className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:items-center">
        <div>
          <span className="block font-heading text-xl text-t-primary rtl:leading-8">{t(DELIVERY_EYEBROW, lang)}</span>
          <h2 className={SCRIPT_H2}>{t(d.title, lang)}</h2>
          <p className="mt-4 text-pretty text-t-muted-fg">{t(d.text, lang)}</p>
        </div>
        {zones.length ? (
          /* equal-width pills, two per row from sm (free-width pills left a ragged stack on phones). At lg the pills
             share the narrower side column (~260px each at 1024), which cut "Johar To…" / "Model To…" and the Urdu
             "ڈی ایچ اے": one per row there, two again from xl */
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {zones.map((z) => (
              <li key={z.id} className="flex min-w-0 items-center gap-3 rounded-full border border-t-border bg-t-card py-2 pe-4 ps-2 text-sm shadow-sm">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-t-accent text-t-accent-fg">
                  <MapPin className="size-4" />
                </span>
                <span className="min-w-0 truncate font-semibold">{t(z.name, lang)}</span>
                {/* fee and ETA as isolated runs, so Urdu reads "100 روپے" and "35 منٹ" like the checkout zone list */}
                <bdi className="ms-auto whitespace-nowrap text-t-muted-fg">{z.fee ? formatPKR(z.fee, { lang }) : t({ en: "Free", ur: "مفت" }, lang)}</bdi>
                {z.etaMins ? (
                  <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs text-t-muted-fg">
                    <Timer className="size-3" />
                    <bdi>
                      {z.etaMins} {t(rs.mins, lang)}
                    </bdi>
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-[2rem] border border-dashed border-t-border p-8 text-center text-sm text-t-muted-fg">
            <MapPin className="mx-auto mb-2 size-6 opacity-50" /> {sitePlace(ctx).city || sitePlace(ctx).address}
          </div>
        )}
      </Container>
    </section>
  );
}

/* ---------- Hours: pastel card ---------- */
function Hours({ ctx }: TemplatePageProps) {
  const d = section(ctx, hoursSection);
  if (!d || !ctx.settings.hours.length) return null;
  return (
    <section id="hours" className="bg-t-muted">
      <Scallop token="bg" />
      <Container className="py-14 sm:py-20">
        <div className="mx-auto max-w-xl rounded-[2.5rem] bg-t-card p-6 shadow-sm sm:p-10">
          <HoursTable ctx={ctx} headingLevel="h2" title={t(d.title, ctx.lang)} className="[&_h2]:font-heading [&_h2]:text-2xl [&_h2]:font-normal [&_h2]:text-t-primary" />
        </div>
      </Container>
      <Scallop token="bg" flip />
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
        process: () => (
          <div className="bg-t-muted">
            <Scallop token="bg" />
            <ProcessBlock ctx={ctx} variant="steps" className={`${SCRIPT_HEADINGS} [&_ol_span:first-child]:bg-t-accent [&_ol_span:first-child]:text-t-accent-fg`} />
            <Scallop token="bg" flip />
          </div>
        ),
        about: () => <AboutBlock ctx={ctx} variant="image-left" className={`[&_img]:rounded-[3rem] ${SCRIPT_HEADINGS}`} />,
        gallery: () => <GalleryBlock ctx={ctx} variant="grid" columns={4} className={`[&_button]:rounded-[2rem] ${SCRIPT_HEADINGS}`} />,
        deliveryAreas: () => <DeliveryAreas ctx={ctx} />,
        hours: () => <Hours ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className={`bg-t-bg ${SCRIPT_HEADINGS}`} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className={SCRIPT_HEADINGS} />,
        cta: () => <CtaBlock ctx={ctx} variant="card" className={`[&_.t-btn]:rounded-full [&>div>div]:rounded-[2.5rem] ${SCRIPT_HEADINGS}`} />,
      })}
      {/* (a closing "Custom cake request · Order cake" strip used to sit here: it repeated the CTA card right above
          it, the header "Order cake" button and the footer link, and read as a stray line before the footer) */}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
