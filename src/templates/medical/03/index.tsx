/**
 * medical-03 "MediDash" (#1503) — Fast-delivery, app-style pharmacy.
 * Brief: compact search-first header (sticky big search row, "Deliver to" chip, prescription upload, cart); hero as
 * an app-style search card with a delivery ETA badge and live category chips; collections as a snap-scroll row;
 * prescription block as a floating elevated card; features as delivery-time steps; mobile-first red cards.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, CircleCheck, FileHeart, MapPin, Pill, Search, Timer } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { featuresSection, heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection, prescriptionCtaSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { ls, t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock } from "@/modules/shared/ui";
import { sitePlace } from "@/modules/shared/ui/contact-info";
import { CartButton, CartDrawer, CategoryChips, EcommerceProviders, ProductGrid, type ProductDTO } from "@/modules/ecommerce/ui";
import { getCategories, getProducts } from "@/modules/ecommerce/queries";

const DELIVER_TO = ls("Deliver to", "ڈیلیوری بمقام");
// brief: search-first, "Search medicines by name or generic"
const SEARCH_PLACEHOLDER = ls("Search medicines by name or generic…", "دوا کا نام یا فارمولا تلاش کریں…");

async function loadProducts(ctx: SiteContext, mode: string, count: number): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Math.floor(Number(count) || 8)));
  // "featured" sort lists flagged products first and tops up with the rest, so the 4-column grid is not
  // left half-empty when only one or two products are marked featured.
  return (await getProducts(ctx.tenant.id, { sort: mode === "newest" ? "newest" : "featured", take })).items;
}

/*
 * `.t-btn` / `.t-input` are unlayered CSS, so they beat Tailwind utilities for display, padding and radius.
 * The pill shapes, icon padding and responsive icon-only states below therefore use the `!` modifier.
 */
function SearchForm({ ctx, id, className, compact }: { ctx: SiteContext; id: string; className?: string; compact?: boolean }) {
  const label = t(ui.search, ctx.lang);
  return (
    <form action="/shop" method="get" role="search" className={cn("flex min-w-0 items-center gap-2", className)}>
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">{label}</span>
        <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-t-muted-fg" aria-hidden="true" />
        <input id={id} type="search" name="q" placeholder={t(SEARCH_PLACEHOLDER, ctx.lang)} className="t-input h-12 w-full min-w-0 rounded-full! ps-12! text-base text-ellipsis" maxLength={80} />
      </label>
      {/* compact: icon-only submit on phones so the input (and its placeholder) keeps its width */}
      <button type="submit" aria-label={compact ? label : undefined} className={cn("t-btn t-btn-primary h-12 shrink-0 rounded-full! px-5! font-bold", compact && "max-sm:w-12 max-sm:px-0!")}>
        {compact ? <Search className="size-5 sm:hidden" aria-hidden="true" /> : null}
        <span className={cn(compact && "max-sm:hidden")}>{label}</span>
      </button>
    </form>
  );
}

/* ---------- Layout: compact, search-first ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  const city = sitePlace(ctx).city;
  return (
    <EcommerceProviders ctx={ctx}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="primary" />
        {/* solid bg (on this sticky wrapper). The header overrides target only the bar row
            (div.t-container): a bare `[&>div]` also matched the fixed #mobile-nav drawer and cut it to the 56px bar height. */}
        <div className="sticky top-0 z-50 bg-t-bg">
          <SiteHeader
            ctx={ctx}
            variant="light"
            sticky={false}
            cta={null}
            className="border-b-0 bg-transparent [&>div.t-container]:h-14 lg:[&>div.t-container]:h-16 [&>div.t-container_nav_a]:rounded-full [&>div.t-container_nav_a]:text-sm [&>div.t-container_nav_a]:font-semibold"
            rightSlot={
              <>
                {city ? (
                  <span className="hidden items-center gap-1.5 rounded-full bg-t-muted px-3 py-1.5 text-xs font-semibold sm:inline-flex">
                    <MapPin className="size-3.5 text-t-primary" aria-hidden="true" />
                    <span className="text-t-muted-fg">{t(DELIVER_TO, ctx.lang)}:</span> {city}
                  </span>
                ) : null}
                <CartButton ctx={lc} mode="drawer" />
              </>
            }
          />
          <div className="border-b border-t-border">
            <Container className="flex items-center gap-2 pb-3">
              <SearchForm ctx={ctx} id="medidash-q-top" className="flex-1" compact />
              {/* icon-only below lg (the full label squeezed the search box off-screen on phones) */}
              <Link
                href="/upload-prescription"
                title={t(ui.uploadPrescription, ctx.lang)}
                className="t-btn t-btn-outline h-12 shrink-0 rounded-full! font-bold text-t-primary max-lg:w-12 max-lg:px-0! lg:px-4!"
              >
                <FileHeart className="size-5 lg:size-4" aria-hidden="true" />
                <span className="max-lg:sr-only">{t(ui.uploadPrescription, ctx.lang)}</span>
              </Link>
            </Container>
          </div>
        </div>
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="dark" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: app-style search card ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const categories = await getCategories(ctx.tenant.id);
  // the ETA chip: prefer a time badge (Timer/Clock icon) so older data with "Cash on Delivery" first still shows the ETA
  // (emptied badges, e.g. { en: "" }, are skipped so no blank chip renders)
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  const eta = badges.find((b) => /timer|clock/i.test(b.icon ?? "")) ?? badges[0];
  return (
    <section className="relative overflow-hidden bg-t-muted py-8 sm:py-12">
      <Container>
        <div className="relative overflow-hidden rounded-[1.5rem] bg-t-secondary p-6 text-t-secondary-fg sm:p-10">
          {/* The photo is mirrored in LTR so its subject lands on the light end of the gradient. The text side is
              always the dark end, so in English the pharmacist (left in the seed photo) used to sit under the solid
              navy. At 30% opacity under the overlay, mirrored detail in the photo is not readable. */}
          {h.image ? <Img src={h.image} alt="" priority className="absolute inset-0 h-full w-full object-cover opacity-30 ltr:-scale-x-100" /> : null}
          <div className="absolute inset-0 bg-gradient-to-r from-t-secondary via-t-secondary/85 to-t-secondary/40 rtl:bg-gradient-to-l" aria-hidden="true" />
          <div className="relative max-w-2xl">
            {/* Urdu: more top padding keeps the small Nastaliq ascenders inside the pills (at py-1 they rose 2px above the
                red one; its ink sits high, so it gets pt-2/pb-1, the ETA chip with its icon an even py-1.5) */}
            <div className="flex flex-wrap items-center gap-2">
              {t(h.eyebrow, lang) ? <span className="inline-flex items-center gap-1.5 rounded-full bg-t-primary px-3 py-1 text-xs font-bold uppercase tracking-wide text-t-primary-fg rtl:pt-2 rtl:pb-1 rtl:leading-5 rtl:tracking-normal">{t(h.eyebrow, lang)}</span> : null}
              {eta ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-t-accent px-3 py-1 text-xs font-bold text-t-accent-fg rtl:py-1.5 rtl:leading-5">
                  <span className="[&_svg]:size-3.5">
                    <Icon name={eta.icon} />
                  </span>
                  <bdi>{badgeLabel(eta.text, lang)}</bdi>
                </span>
              ) : null}
            </div>
            {/* Nastaliq ascenders rise far above the line box: at mt-4 the 48px Urdu title reached 7px into the pill row
                (same treatment as the banner heading, rtl:mt-8) */}
            <h1 className="font-heading mt-4 text-balance text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl rtl:mt-8 rtl:leading-[1.5] lg:rtl:mt-10">{t(h.title, lang)}</h1>
            {/* Nastaliq at leading-7 let the subtitle lines touch (same fix as the prescription/banner/step texts) */}
            <p className="mt-3 max-w-xl text-base leading-7 opacity-85 rtl:mt-4 rtl:leading-loose">{t(h.subtitle, lang)}</p>
            <div className="mt-6 rounded-full bg-t-card p-1.5 shadow-lg">
              <SearchForm ctx={ctx} id="medidash-q-hero" compact />
            </div>
            {/* phones: the two CTAs stack as full-width app buttons (wrapped, they were two pills of different widths) */}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary justify-center rounded-full! font-bold" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
              <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn justify-center rounded-full! border border-t-secondary-fg/40 bg-t-secondary-fg/10 font-bold text-t-secondary-fg hover:bg-t-secondary-fg/20" />
            </div>
          </div>
        </div>
        {categories.length ? <CategoryChips categories={categories} ctx={{ lang }} className="mt-6" /> : null}
      </Container>
    </section>
  );
}

/* ---------- Collections: snap-scroll row on phones; from md the cards share the row width (no half-empty row on desktop, no card cut at the container edge on tablets) ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="collections" className="py-12 sm:py-14">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} align="left" />
        <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:scroll-px-0 sm:px-0">
          {d.items.map((it, i) => {
            const sub = t(it.subtitle, lang);
            return (
              <li key={i} className="w-40 shrink-0 snap-start sm:w-48 md:w-auto md:min-w-40 md:flex-1 md:basis-0 lg:min-w-48">
                <SmartLink href={it.href || "/shop"} ctx={ctx} className="group flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-t-border bg-t-card transition hover:shadow-md">
                  <Img src={it.image} alt="" className="aspect-square w-full bg-t-muted object-cover lg:aspect-[4/3]" fallback={<Pill className="size-9 text-t-primary/40" />} />
                  <div className="p-3.5">
                    <h3 className="font-heading text-sm font-bold group-hover:text-t-primary">{t(it.title, lang)}</h3>
                    {sub ? <p className="mt-0.5 text-xs text-t-muted-fg">{sub}</p> : null}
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
    <section id="products" className="bg-t-muted py-12 sm:py-16">
      <Container>
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className="mb-0" />
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-outline rounded-full! font-bold text-t-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
        <ProductGrid
          products={products}
          ctx={ctx}
          showQuickAdd
          columns={4}
          /* price above the button on every card (the shared card only stacks them when a compare price is shown).
             2 -> 4 columns: the shared 3-column tablet step left 8 products as 3+3+2 with an empty cell at 768.
             In the narrow 4-column tablet cards the names keep the phone size, because at 16px the 2-line clamp cut
             the pack size ("Glucophage 500mg (Strip of…"). */
          className="sm:grid-cols-2 md:grid-cols-4 md:max-lg:[&_article_h3]:text-sm [&_article]:rounded-[1.25rem] [&_article_.mt-auto]:flex-col [&_article_.mt-auto]:items-start"
        />
      </Container>
    </section>
  );
}

/* ---------- Prescription CTA: floating elevated card ---------- */
function FloatingPrescription({ ctx }: TemplatePageProps) {
  const d = section(ctx, prescriptionCtaSection);
  if (!d) return null;
  const lang = ctx.lang;
  const points = d.points ?? [];
  return (
    <section id="prescription" className="relative z-10 -my-2 py-10 sm:py-12">
      <Container>
        <div className="flex flex-col gap-7 rounded-[1.5rem] border border-t-border bg-t-card p-6 shadow-2xl sm:p-10 lg:flex-row lg:items-center">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-[1.25rem] bg-t-primary text-t-primary-fg">
            <FileHeart className="size-7" aria-hidden="true" />
          </span>
          <div className="flex-1">
            <h2 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">{t(d.title, lang)}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-t-muted-fg sm:text-base rtl:mt-3 rtl:leading-loose">{t(d.text, lang)}</p>
            {points.length ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {points.map((p, i) => (
                  <li key={i} className="inline-flex items-center gap-1.5 rounded-full bg-t-muted px-3 py-1.5 text-xs font-semibold">
                    {/* a check, not a clock: the points are assurances ("Licensed pharmacist verification", "Genuine medicines only") */}
                    <CircleCheck className="size-3.5 shrink-0 text-t-accent" aria-hidden="true" /> {t(p.text, lang)}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="shrink-0">
            <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary rounded-full! font-bold" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Banner ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = section(ctx, bannerSection);
  if (!d) return null;
  const lang = ctx.lang;
  const title = t(d.title, lang);
  if (!title) return null;
  return (
    <section id="banner" className="py-12 sm:py-16">
      <Container>
        {/* the red lives on the text panel, not on the clipped wrapper: a red wrapper bled a thin red rim around the
            image's rounded corners (anti-aliasing of overflow-hidden) */}
        <div className={cn("grid overflow-hidden rounded-[1.5rem] lg:grid-cols-2", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          <div className="flex flex-col items-start justify-center bg-t-primary p-7 text-t-primary-fg sm:p-11">
            {t(d.eyebrow, lang) ? <span className="inline-block rounded-full bg-t-accent px-3 py-1 text-xs font-bold uppercase tracking-wide text-t-accent-fg rtl:py-1.5 rtl:leading-5 rtl:tracking-normal">{t(d.eyebrow, lang)}</span> : null}
            {/* Nastaliq ascenders need a taller line, or the Urdu heading rides up into the eyebrow pill */}
            <h2 className="font-heading mt-4 text-balance text-3xl font-extrabold tracking-tight sm:text-4xl rtl:mt-8 rtl:leading-[1.7]">{title}</h2>
            {/* full primary-fg: at opacity-90 the white text on the red panel was 4.1:1 (now 4.8:1).
                Urdu rtl:mt-5: at mt-4 the Nastaliq ink of the text came within about 1px of the heading descenders. */}
            <p className="mt-3 max-w-lg rtl:mt-5 rtl:leading-loose">{t(d.text, lang)}</p>
            <div className="mt-6">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn rounded-full! bg-t-card font-bold text-t-primary hover:opacity-90" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          <Img src={d.image} alt="" className="aspect-[4/3] h-full w-full object-cover sm:aspect-video lg:aspect-auto" fallback={<Pill className="size-16 opacity-40" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Features: delivery-time steps ---------- */
function DeliverySteps({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuresSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="features" className="border-y border-t-border bg-t-muted py-14 sm:py-16">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={lang} />
        <ol className={cn("grid gap-5", d.items.length >= 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3")}>
          {d.items.map((it, i) => (
            <li key={i} className="relative flex h-full flex-col rounded-[1.25rem] bg-t-card p-6 shadow-sm">
              <span className="absolute end-5 top-5 flex items-center gap-1 text-xs font-bold text-t-accent" aria-hidden="true">
                <Timer className="size-3.5" aria-hidden="true" /> {String(i + 1).padStart(2, "0")}
              </span>
              <span className="flex size-12 items-center justify-center rounded-full bg-t-primary/10 text-t-primary [&_svg]:size-6">
                <Icon name={it.icon} />
              </span>
              <h3 className="font-heading mt-4 text-lg font-extrabold">{t(it.title, lang)}</h3>
              {/* Nastaliq needs a taller line and a little more room under the heading */}
              <p className="mt-2 text-sm leading-relaxed text-t-muted-fg rtl:mt-3 rtl:leading-loose">{t(it.text, lang)}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
// Stats dividers (RTL side, row-end resets) and LTR values are handled by the shared StatsBlock now.
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        promo: () => <PromoStrip ctx={ctx} />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        prescriptionCta: () => <FloatingPrescription ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => <DeliverySteps ctx={ctx} />,
        // pill buttons like the rest of the page; an odd last highlight spans both columns (no orphan cell).
        // Exactly 3 highlights are left to AboutBlock (3 columns at sm/md, 2 + spanning row at lg): spanning the
        // 3rd one inside its 3-column grid pushed it to a second row and left an empty third cell at 768.
        about: () => <AboutBlock ctx={ctx} variant="split" className="[&_img]:rounded-[1.5rem] [&_.t-btn]:rounded-full! sm:[&_ul.grid>li:last-child:nth-child(odd):not(:nth-child(3))]:col-span-2" />,
        // values in a light tint of the accent: the raw #0277b6 on the navy band was only 3.6:1 and read dim (now about 7:1)
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="py-12 [&_dd]:text-[color-mix(in_srgb,var(--t-accent)_60%,white)]" />,
        // 4 reviews in a 4/2/1-column grid: full rows everywhere (5 reviews in 3 columns left a half-empty row)
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={4} take={4} className="bg-t-muted [&_figure]:rounded-[1.25rem]" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" />,
        cta: () => <CtaBlock ctx={ctx} variant="card" className="bg-t-muted [&>div>div]:rounded-[1.5rem] [&_.t-btn]:rounded-full!" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
