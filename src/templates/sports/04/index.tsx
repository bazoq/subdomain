/**
 * sports-04 "Summit Gear" (#1004) — Outdoor, trekking and camping store.
 * Brief: sand header with a green logotype, a mountain-marked info strip above it and nav that turns green on hover;
 * full-bleed mountain photo hero with a dark gradient and a tick-list of gear badges; collections as wide landscape
 * tiles; features strung along a dashed trail; earthy sand surfaces, green CTAs, orange highlights.
 */
import * as React from "react";
import { ArrowRight, Check, Compass, Mountain, Phone, Tent } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { featuresSection, heroSection, statsSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, ui } from "@/lib/i18n";
import { StatValue, sectionData } from "@/modules/shared/ui/section-blocks";
import type { StatsData } from "@/modules/shared/ui/section-types";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, BrandsMarquee, CtaBlock, FaqBlock, PromoStrip, SiteFooter, SiteHeader, TestimonialsBlock } from "@/modules/shared/ui";
import { formatPhone, sitePlace } from "@/modules/shared/ui/contact-info";
import { CartButton, CartDrawer, EcommerceProviders, ProductGrid, type ProductDTO } from "@/modules/ecommerce/ui";
import { getProducts } from "@/modules/ecommerce/queries";

/**
 * Letter-spaced uppercase eyebrows. In Urdu the tracking is dropped (it breaks Nastaliq joins) and the size goes up a
 * step, since 12px Nastaliq is barely legible.
 */
const EYEBROW = "text-xs font-bold uppercase tracking-[0.2em] rtl:text-sm rtl:tracking-normal";

/**
 * Opaque sand header (the shared light header is translucent, which let content show through it).
 */
const HEADER_CLS =
  "bg-t-muted [&>div>a>span]:text-t-primary [&_nav_a]:font-semibold [&_nav_a:hover]:bg-t-primary/10 [&_nav_a:hover]:text-t-primary";

/**
 * Featured grid: price and button stack on every card, and "Add" / "Choose options" share one height so the prices
 * line up across a row.
 */
const PRODUCT_GRID_CLS = "sm:grid-cols-2 lg:grid-cols-4 [&_.mt-auto]:flex-col [&_.mt-auto]:items-start [&_.mt-auto_.t-btn]:h-9";

/** Brands strip on the page colour (the shared scroller is laid out LTR in both languages since round 4). */
const BRANDS_CLS = "bg-t-bg";

async function loadProducts(ctx: SiteContext, mode: string, count: number): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Math.floor(Number(count) || 8)));
  // The "featured" sort lists flagged products first and tops up from the catalogue, so the grid is never half empty.
  const items = (await getProducts(ctx.tenant.id, { sort: mode === "newest" ? "newest" : "featured", take })).items;
  // Trim to full rows of 4 (desktop) / 2 (phones and tablets) when there are enough products.
  return items.length >= 4 ? items.slice(0, items.length - (items.length % 4)) : items;
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  // Urdu pages: settings.contact.cityUr, else the Urdu name of a known city
  const city = sitePlace(ctx).city;
  const phone = ctx.settings.contact.phone;
  return (
    <EcommerceProviders ctx={ctx}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="dark" />
        {city || phone ? (
          <div className="border-b border-t-border bg-t-muted">
            <Container className="flex flex-wrap items-center gap-x-6 gap-y-1 py-2 text-xs font-medium text-t-muted-fg">
              {city ? (
                <span className="flex items-center gap-1.5">
                  <Mountain className="size-3.5 text-t-primary" aria-hidden="true" /> {city}
                </span>
              ) : null}
              {phone ? (
                <a href={`tel:${phone}`} className="flex items-center gap-1.5 hover:text-t-primary">
                  <Phone className="size-3.5 text-t-primary" aria-hidden="true" /> <span dir="ltr">{formatPhone(phone)}</span>
                </a>
              ) : null}
            </Container>
          </div>
        ) : null}
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={null}
          className={HEADER_CLS}
          rightSlot={<CartButton ctx={lc} mode="drawer" className="hover:bg-t-primary/10" />}
        />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="dark" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: full-bleed mountain photo + gear tick-list ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // Label first, then drop emptied badges ({ en: "" } is truthy and would render a lone tick).
  const badges = (h.badges ?? []).map((b) => badgeLabel(b.text, lang)).filter(Boolean);
  return (
    <section className="relative isolate overflow-hidden bg-t-dark text-t-dark-fg">
      <Img src={h.image} alt="" priority className="absolute inset-0 -z-10 h-full w-full object-cover" fallback={<Mountain className="size-24 text-t-primary/30" aria-hidden="true" />} />
      {/* The copy sits in the upper half, over the sky. With a 20% top stop a bright sky left the eyebrow at 2.2:1
          and the h1 at 2.9:1 (rendered pixels, 390); 45% at the top and a dark glass pill keep every line AA. */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-t-dark via-t-dark/75 to-t-dark/45" aria-hidden="true" />
      <Container className="py-24 lg:py-36">
        <div className="max-w-2xl">
          {t(h.eyebrow, lang) ? (
            <span className={cn("inline-flex items-center gap-2 rounded-[var(--t-radius)] border border-t-dark-fg/30 bg-t-dark/45 px-3 py-1.5 backdrop-blur rtl:py-1 rtl:leading-7", EYEBROW)}>
              <Compass className="size-4 text-t-accent" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl text-balance lg:text-6xl rtl:leading-[1.5] rtl:tracking-normal">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-dark-fg/85 rtl:leading-9">{t(h.subtitle, lang)}</p>
          {badges.length ? (
            <ul className="mt-8 grid gap-2 sm:w-fit sm:grid-cols-2 sm:gap-x-10">
              {badges.map((label, i) => (
                <li key={i} className="flex items-center gap-2.5 text-sm font-semibold">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-t-accent text-t-accent-fg" aria-hidden="true">
                    <Check className="size-3.5" aria-hidden="true" />
                  </span>
                  <bdi>{label}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-9 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline border-t-dark-fg/40 text-t-dark-fg hover:bg-t-dark-fg/10" />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Collections: wide landscape tiles ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="collections" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} align="left" />
        <ul className="space-y-5">
          {d.items.map((it, i) => {
            const sub = t(it.subtitle, lang);
            return (
              <li key={i}>
                <SmartLink href={it.href || "/shop"} ctx={ctx} className="group relative block overflow-hidden rounded-[var(--t-radius)] bg-t-dark">
                  <Img
                    src={it.image}
                    alt=""
                    className="h-56 w-full object-cover opacity-80 transition duration-500 group-hover:scale-[1.03] group-hover:opacity-90 sm:h-64"
                    fallback={<Tent className="size-12 text-t-primary/40" aria-hidden="true" />}
                  />
                  {/* Scrim under the copy. The old 85% → 40% → 0 fade left light photos (sky, a lake) behind the text:
                      measured 1.0–3.4:1 for the amber eyebrow and 2.2:1 for the title on phones. On phones the copy (the
                      letter-spaced English eyebrow) runs almost to the far edge, so the scrim stays at 70% or more; on
                      tablets the copy ends near the middle; from lg the scrim holds 80% over the text column (under 45%
                      of the width) and then fades out. */}
                  <div className="absolute inset-0 bg-gradient-to-r from-t-dark/90 via-t-dark/80 to-t-dark/70 sm:to-t-dark/45 lg:via-45% lg:to-transparent rtl:bg-gradient-to-l" aria-hidden="true" />
                  <div className="absolute inset-y-0 start-0 flex max-w-lg flex-col justify-center p-7 text-t-dark-fg sm:p-10">
                    {/* a lighter tint of the amber accent: the raw #d97706 cannot reach 4.5:1 at 12–14px over a dimmed photo */}
                    {sub ? <span className={cn(EYEBROW, "text-[color-mix(in_srgb,var(--t-accent)_65%,white)]")}>{sub}</span> : null}
                    <h3 className="font-heading mt-2 text-2xl font-extrabold sm:text-3xl">{t(it.title, lang)}</h3>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-t-dark-fg/90">
                      {t(ui.shop, lang)} <ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
                    </span>
                  </div>
                </SmartLink>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured products ---------- */
async function Products({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredProductsSection);
  if (!d) return null;
  const products = await loadProducts(ctx, d.mode, d.count);
  if (!products.length) return null;
  return (
    <section id="products" className="border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className="mb-0" />
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-outline text-t-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
        </div>
        {/* "featured" mode tops the list up with non-featured products, so the default (hide only when every product is
            featured) left the badge on 3 of the 8 cards of a section already titled "Featured products". In "newest"
            mode the badge still tells the featured items apart. */}
        <ProductGrid products={products} ctx={ctx} showQuickAdd columns={4} hideFeaturedBadge={d.mode !== "newest"} className={PRODUCT_GRID_CLS} />
      </Container>
    </section>
  );
}

/* ---------- Banner: sand frame split ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = section(ctx, bannerSection);
  if (!d) return null;
  const lang = ctx.lang;
  const title = t(d.title, lang);
  if (!title) return null;
  return (
    <section id="banner" className="py-16 sm:py-20">
      <Container>
        <div className={cn("grid items-center gap-0 overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-card lg:grid-cols-2", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          <div className="p-8 sm:p-12">
            {t(d.eyebrow, lang) ? <span className={cn("inline-block rounded-[var(--t-radius)] bg-t-accent px-2.5 py-1 text-t-accent-fg rtl:leading-7", EYEBROW)}>{t(d.eyebrow, lang)}</span> : null}
            <h2 className="font-heading mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl text-balance rtl:mt-8 rtl:leading-[1.7] rtl:tracking-normal">{title}</h2>
            <p className="mt-4 max-w-lg text-t-muted-fg rtl:leading-8">{t(d.text, lang)}</p>
            <div className="mt-7">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary rtl:leading-8" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            </div>
          </div>
          {/* The photo fills the column instead of sizing it: at its natural ratio a portrait photo stretched the card
              to ~1000px with the copy floating in empty space. */}
          <div className="relative aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[26rem]">
            <Img src={d.image} alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<Mountain className="size-16 text-t-primary/30" aria-hidden="true" />} />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Features: dashed trail ---------- */
function TrailFeatures({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuresSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="features" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={lang} />
        <ul className={cn("relative grid gap-10", d.items.length >= 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3")}>
          {/* dashed trail from the first icon centre to the last one (single row of 4 or 3 columns) */}
          {d.items.length <= 4 ? (
            <span className={cn("absolute top-8 hidden border-t-2 border-dashed border-t-primary/40 lg:block", d.items.length === 4 ? "inset-x-[12.5%]" : "inset-x-[16.667%]")} aria-hidden="true" />
          ) : null}
          {d.items.map((it, i) => (
            <li key={i} className="relative text-center">
              <span className="relative mx-auto flex size-16 items-center justify-center rounded-full border-2 border-t-primary bg-t-bg text-t-primary [&_svg]:size-7" aria-hidden="true">
                <Icon name={it.icon} />
              </span>
              <h3 className="font-heading mt-5 text-lg font-extrabold rtl:leading-9">{t(it.title, lang)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-t-muted-fg rtl:leading-7">{t(it.text, lang)}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Stats: dark band, accent numbers, thin dividers ---------- */
function StatsRow({ ctx }: TemplatePageProps) {
  const d = sectionData<StatsData>(ctx, statsSection);
  if (!d || !d.items.length) return null;
  const four = d.items.length >= 4;
  return (
    <section id="stats" className="bg-t-dark py-16 text-t-dark-fg">
      <Container>
        {/* Logical borders (border-s) keep the dividers between items in LTR and RTL; on the 2-column phone grid only
            the second item of each row gets one. */}
        <dl className={cn("grid gap-y-8", four ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2 sm:grid-cols-3")}>
          {d.items.map((it, i) => (
            <div
              key={i}
              className={cn(
                "flex flex-col-reverse border-t-dark-fg/10 px-4 text-center",
                i % 2 === 1 && "border-s",
                four ? "lg:border-s lg:first:border-s-0" : "sm:border-s sm:first:border-s-0",
              )}
            >
              <dt className="mt-1 text-sm text-t-dark-fg/70 rtl:mt-2">{t(it.label, ctx.lang)}</dt>
              <dd className="font-heading text-3xl font-extrabold tracking-tight text-t-accent sm:text-4xl">
                <StatValue value={it.value} lang={ctx.lang} />
              </dd>
            </div>
          ))}
        </dl>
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
        // the amber strip is not one of the shared focus surfaces: the green page ring was 2.7:1 on it, the ink is 5.5:1
        promo: () => <PromoStrip ctx={ctx} className="[--t-focus:var(--t-accent-fg)]" />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => <TrailFeatures ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="border-y border-t-border bg-t-muted" />,
        brands: () => <BrandsMarquee ctx={ctx} speed="slow" className={BRANDS_CLS} />,
        stats: () => <StatsRow ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className="border-y border-t-border bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="split" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
