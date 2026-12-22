/**
 * kitchen-01 "Copper & Clay" (#101) — Warm, editorial kitchenware store.
 * Brief: centered logotype with a thin uppercase nav row below on desktop and a terracotta announcement
 * strip; split hero with an oversized serif headline left and a tall rounded product image right plus a
 * small trust-badge row; collections as three overlapping polaroid cards; featured products in a 4-column
 * soft-cream grid; generous whitespace, serif headings, terracotta buttons, dark-brown footer.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, CookingPot, Utensils } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock, sectionData } from "@/modules/shared/ui";
import type { HeadingData, LinkData } from "@/modules/shared/ui/section-types";
import { CartButton, CartDrawer, EcommerceProviders, ProductGrid } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";
import { getTestimonials } from "@/modules/shared/queries";
import { NavRow } from "./islands";
import type { ProductDTO } from "@/modules/ecommerce/types";

/* ---------- ecommerce pack section shapes ---------- */
type CollectionItem = { title: LocalizedString; subtitle?: LocalizedString; image?: string; href: string };
type CollectionsData = HeadingData & { items?: CollectionItem[] };
type FeaturedData = HeadingData & { mode?: string; count?: number; cta?: LinkData };
type BannerData = HeadingData & { text?: LocalizedString; image?: string; cta?: LinkData; align?: string };

/**
 * Letter-spaced uppercase labels are part of the editorial look in English, but letter-spacing breaks the
 * joins of Urdu (Nastaliq) script, and it has no case, so Urdu gets a plain, slightly larger label instead.
 */
const label = (ur: boolean, en: string, urCls = "text-sm") => (ur ? urCls : en);

async function loadProducts(ctx: SiteContext, d: FeaturedData): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Number(d.count) || 8));
  let items: ProductDTO[];
  if (d.mode === "newest") items = (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  else {
    const featured = await getFeaturedProducts(ctx.tenant.id, take);
    // top up with the rest of the catalogue ("featured" sort keeps featured items first), so a shop with only
    // 3 featured products does not leave an empty slot in the 4-column grid
    items = featured.length >= take ? featured : (await getProducts(ctx.tenant.id, { sort: "featured", take })).items;
  }
  // full rows only (4 per row on desktop, 2 on tablet and phone)
  return items.length > 4 ? items.slice(0, items.length - (items.length % 4)) : items;
}

/** thin terracotta rule used as an editorial divider */
function Rule({ className }: { className?: string }) {
  return <span className={cn("block h-px w-16 shrink-0 bg-t-primary", className)} aria-hidden="true" />;
}

/* ---------- Layout: centered logotype + thin nav row ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  const ur = ctx.lang === "ur";
  return (
    <EcommerceProviders ctx={ctx}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="primary" />
        {/* The logotype is absolutely centred on desktop, so the language/cart icons on one side no longer push
            it off-centre. */}
        {/* The logotype bar and the desktop nav row stick together: before, only the logotype bar was sticky, so
            after scrolling a desktop visitor had no navigation at all (the nav links live only in this row).
            Phones: a long shop name wraps to two tighter lines instead of being cut to "Copper & Clay Kitc…". */}
        <div className="sticky top-0 z-50">
          <SiteHeader
            ctx={ctx}
            variant="light"
            cta={null}
            sticky={false}
            className="bg-t-bg [&>div>nav]:hidden max-lg:[&>div>a>span]:line-clamp-2! max-lg:[&>div>a>span]:text-lg! max-lg:[&>div>a>span]:leading-[1.1]! max-lg:[&>div>a>span]:whitespace-normal! lg:[&>div]:relative lg:[&>div]:justify-end lg:[&>div>a]:absolute lg:[&>div>a]:left-1/2 lg:[&>div>a]:max-w-[40%] lg:[&>div>a]:-translate-x-1/2"
            rightSlot={<CartButton ctx={lc} mode="drawer" />}
          />
          <div className="hidden border-b border-t-border bg-t-bg lg:block">
            <NavRow items={ctx.nav.map((n) => ({ href: n.href, label: t(n.label, ctx.lang) }))} label={ur ? "مرکزی نیویگیشن" : "Main navigation"} ur={ur} />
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

/* ---------- Hero: oversized serif headline + tall image ---------- */
/**
 * Rendered width of the 3:4 hero photo (the LCP image), so phones no longer load the 1600px desktop file:
 * stacked below md in a `max-w-sm` (384px) box; md: the 0.9fr column of `1.1fr 0.9fr` with gap-10 (40px) inside the
 * 48px container padding; lg: the 0.95fr column of `1.05fr 0.95fr` with gap-20 (80px) and 64px padding; fixed once
 * the container stops growing at 1280px.
 */
const HERO_IMG_SIZES =
  "(min-width: 1280px) 540px, (min-width: 1024px) calc((100vw - 144px) * 0.475), (min-width: 768px) calc((100vw - 88px) * 0.45), (min-width: 416px) 384px, calc(100vw - 32px)";

function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const ur = lang === "ur";
  return (
    <section className="bg-t-bg">
      {/* Tablets (md) get the split layout too: stacked, the 3:4 image sat centred under left-aligned copy with a
          wide empty band beside it and pushed the promo strip ~1100px down. */}
      <Container className="grid items-center gap-12 py-16 md:grid-cols-[1.1fr_0.9fr] md:gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20 lg:py-24">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className={cn("flex items-center gap-3 text-t-primary", label(ur, "text-xs font-semibold uppercase tracking-[0.3em]"))}>
              <Rule className="w-10" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1
            className={cn(
              // balanced lines: no lone last word ("ضرورت" alone on line 2 in Urdu at every width)
              "font-heading mt-6 font-semibold text-balance text-t-fg",
              // Nastaliq has tall ascenders/descenders: the tight Latin leading made the Urdu lines collide. Urdu stays a
              // step smaller at lg (and below 360px) so the swash of "کی" does not overhang the column edge.
              ur ? "text-3xl leading-[1.7] min-[360px]:text-4xl sm:text-5xl md:text-4xl lg:text-5xl xl:text-6xl" : "text-[2.75rem] leading-[1.02] tracking-tight sm:text-6xl md:text-5xl lg:text-6xl xl:text-7xl",
            )}
          >
            {t(h.title, lang)}
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary px-7" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton
              value={h.secondaryCta}
              ctx={ctx}
              className={cn(
                "text-t-fg underline decoration-t-primary decoration-2 underline-offset-8 hover:text-t-primary",
                label(ur, "text-sm font-semibold uppercase tracking-[0.18em]", "text-base font-semibold"),
              )}
            />
          </div>
          {h.badges?.length ? (
            <ul className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-t-border pt-6 md:mt-9 lg:mt-12">
              {h.badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 text-sm font-medium text-t-muted-fg">
                  <Icon name={b.icon} className="size-4 text-t-primary" /> {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="relative mx-auto w-full max-w-sm md:max-w-none">
          {/* offset accent block: smaller offset below xl so it stays inside the page gutter (16px phones, 32px at 1024) */}
          <div className="absolute -bottom-3 -end-3 top-8 w-2/3 rounded-[var(--t-radius)] bg-t-accent/50 xl:-bottom-6 xl:-end-6 xl:top-10" aria-hidden="true" />
          <Img src={h.image} alt="" priority sizes={HERO_IMG_SIZES} crop={3 / 4} className="relative aspect-[3/4] w-full rounded-[var(--t-radius)] object-cover shadow-xl" fallback={<CookingPot className="size-20 text-t-primary/30" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Collections: overlapping polaroid cards ---------- */
const TILT = ["lg:-rotate-3", "lg:rotate-1", "lg:rotate-3", "lg:-rotate-2"];

/**
 * `sizes` of one polaroid photo (the card minus its 12px `p-3` on each side) for `count` cards:
 * - phones: 74% of the swipe row (container width 100vw - 32px);
 * - sm/md: the cards share the row with 16px gaps (48px container padding);
 * - lg+: no gap, every card after the first is pulled 40px under its neighbour (64px padding, 1280px max).
 * Each card is capped at `max-w-xs` (320px), i.e. a 296px photo.
 */
function collectionImgSizes(count: number): string {
  const n = Math.max(1, count);
  const PHOTO = 296;
  const calc = (off: number) => `calc((100vw ${off >= 0 ? "-" : "+"} ${Math.abs(off)}px) / ${n} - 24px)`;
  const range = (min: number, max: number, off: number) => {
    // viewport width from which every card reaches its 320px cap
    const capAt = 320 * n + off;
    if (capAt <= min) return [`(min-width: ${min}px) ${PHOTO}px`];
    if (capAt < max) return [`(min-width: ${capAt}px) ${PHOTO}px`, `(min-width: ${min}px) ${calc(off)}`];
    return [`(min-width: ${min}px) ${calc(off)}`];
  };
  const lgOff = 64 - 40 * (n - 1);
  const top = 320 * n + lgOff > 1280 ? [`(min-width: 1280px) ${Math.ceil((1280 - lgOff) / n) - 24}px`] : [];
  return [...top, ...range(1024, 1280, lgOff), ...range(640, 1024, 48 + 16 * (n - 1)), "calc(74vw - 47px)"].join(", ");
}

function Collections({ ctx }: TemplatePageProps) {
  const d = sectionData<CollectionsData>(ctx, collectionsSection);
  if (!d?.items?.length) return null;
  const lang = ctx.lang;
  const ur = lang === "ur";
  const imgSizes = collectionImgSizes(d.items.length);
  return (
    <section id="collections" className="py-16 sm:py-24">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} />
        {/* Phones: a swipeable row (each card ~3/4 of the width, so the next one peeks in) instead of three full-width
            squares stacked over ~1100px. sm+: one row sharing the width (was 2 + a lone centred card on tablets);
            lg: the overlapping polaroids. */}
        <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-1 pb-6 [scrollbar-width:none] sm:mx-0 sm:items-start sm:justify-center sm:overflow-visible sm:px-0 sm:pt-0 sm:pb-0 lg:gap-0">
          {d.items.map((c, i) => (
            <li
              key={i}
              className={cn(
                // hover and keyboard focus both lift a card above its overlapping neighbour and straighten it, so the
                // focus ring is never half hidden under the next polaroid
                "w-[74%] shrink-0 snap-start transition duration-300 sm:w-full sm:max-w-xs sm:min-w-0 sm:flex-1 sm:shrink hover:z-10 focus-within:z-10 sm:hover:-translate-y-2 sm:focus-within:-translate-y-2 lg:hover:rotate-0 lg:focus-within:rotate-0",
                TILT[i % TILT.length],
                i > 0 && "lg:-ms-10",
              )}
            >
              <Link href={c.href || "/shop"} className="block bg-t-card p-3 pb-5 shadow-lg ring-1 ring-t-border">
                <Img src={c.image} alt="" sizes={imgSizes} crop={1} className="aspect-square w-full object-cover" fallback={<Utensils className="size-10 text-t-primary/30" />} />
                <div className="mt-4 text-center">
                  <h3 className="font-heading text-lg font-semibold text-t-fg">{t(c.title, lang)}</h3>
                  {t(c.subtitle, lang) ? <p className={cn("mt-1 text-t-muted-fg", label(ur, "text-xs uppercase tracking-[0.18em]"))}>{t(c.subtitle, lang)}</p> : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured products: 4-column cream grid ---------- */
async function Products({ ctx }: TemplatePageProps) {
  const d = sectionData<FeaturedData>(ctx, featuredProductsSection);
  if (!d) return null;
  const products = await loadProducts(ctx, d);
  if (!products.length) return null;
  const ur = ctx.lang === "ur";
  return (
    <section id="featured" className="border-y border-t-border bg-t-muted py-16 sm:py-24">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className="mb-0" />
          <CtaButton
            value={d.cta}
            ctx={ctx}
            className={cn("font-semibold text-t-primary underline decoration-2 underline-offset-8 hover:no-underline", label(ur, "text-sm uppercase tracking-[0.18em]", "text-base"))}
          />
        </div>
        {/* 2 columns up to lg (the default 3 on tablets left 8 products as 3 + 3 + 2). No "Featured" badge here: inside
            "Featured products" it repeated the heading on the featured cards and made the topped-up ones look left out. */}
        <ProductGrid products={products} ctx={ctx} columns={4} showQuickAdd hideFeaturedBadge={d.mode !== "newest"} className="sm:grid-cols-2 lg:grid-cols-4 [&_article]:border-t-border [&_article]:bg-t-card" />
      </Container>
    </section>
  );
}

/* ---------- Banner: editorial split ---------- */
/** the 4:3 banner photo: full container width below md, then half of it (gap-10 at md, gap-16 from lg) */
const BANNER_IMG_SIZES =
  "(min-width: 1280px) 576px, (min-width: 1024px) calc((100vw - 128px) / 2), (min-width: 768px) calc((100vw - 88px) / 2), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)";

function Banner({ ctx }: TemplatePageProps) {
  const d = sectionData<BannerData>(ctx, bannerSection);
  if (!d) return null;
  const lang = ctx.lang;
  const ur = lang === "ur";
  const title = t(d.title, lang);
  if (!title) return null;
  return (
    <section id="banner" className="py-16 sm:py-24">
      {/* side by side from md: stacked, the 4:3 photo ran full width (~540px tall) under the copy on tablets */}
      <Container className="grid items-center gap-10 md:grid-cols-2 lg:gap-16">
        <div className={cn(d.align === "left" && "md:order-2")}>
          {t(d.eyebrow, lang) ? (
            <span className={cn("flex items-center gap-3 text-t-primary", label(ur, "text-xs font-semibold uppercase tracking-[0.3em]"))}>
              <Rule className="w-10" /> {t(d.eyebrow, lang)}
            </span>
          ) : null}
          {/* text-balance: "Complete jahez kitchen / sets" left a lone word on desktop */}
          <h2 className={cn("font-heading mt-5 text-balance text-3xl font-semibold sm:text-5xl md:text-4xl lg:text-5xl",ur ? "leading-[1.7]" : "leading-tight tracking-tight")}>{title}</h2>
          <p className="mt-5 max-w-lg text-lg leading-8 text-t-muted-fg">{t(d.text, lang)}</p>
          <div className="mt-8">
            <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary px-7" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
          </div>
        </div>
        <Img src={d.image} alt="" sizes={BANNER_IMG_SIZES} crop={4 / 3} className="aspect-[4/3] w-full rounded-[var(--t-radius)] object-cover" fallback={<CookingPot className="size-16 text-t-primary/30" />} />
      </Container>
    </section>
  );
}

/* ---------- Testimonials: muted borderless cards ---------- */
async function Testimonials({ ctx }: TemplatePageProps) {
  // Same cached query (and arguments) as TestimonialsBlock, so this adds no extra DB round trip. An even count
  // stays in 2 masonry columns; an odd count (the usual 5) uses centred rows of 3 + 2 instead of 2 + 2 + 1.
  const count = (await getTestimonials(ctx.tenant.id, 12)).length;
  return <TestimonialsBlock ctx={ctx} variant="masonry" columns={count % 2 === 0 ? 2 : 3} className="[&_.t-card]:border-0! [&_.t-card]:bg-t-muted! [&_.t-card]:p-5 sm:[&_.t-card]:p-7" />;
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        // the shared bold sentence-case "Shop Now" link is restyled as the editorial underlined label of the hero
        promo: () => (
          <PromoStrip
            ctx={ctx}
            className={cn(
              "border-y border-t-border [&_a]:font-semibold [&_a]:decoration-t-primary [&_a]:decoration-2 [&_a]:underline-offset-[6px]",
              ctx.lang === "ur" ? "[&_a]:text-sm" : "[&_a]:text-xs [&_a]:uppercase [&_a]:tracking-[0.18em]",
            )}
          />
        ),
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        // `.t-card` is unlayered CSS, so its border/background only yield to important utilities
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="[&_li]:border-0! [&_li]:bg-transparent! [&_li]:p-0 [&_span]:rounded-full" />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="border-y border-t-border bg-t-muted" />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="py-16 sm:py-20" />,
        testimonials: () => <Testimonials ctx={ctx} />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className="border-t border-t-border" />,
        cta: () => <CtaBlock ctx={ctx} variant="card" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
