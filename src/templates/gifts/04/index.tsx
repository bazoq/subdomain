/**
 * gifts-04 "Bloom & Box" (#504) — Florist-first with dark botanical mood.
 * Brief: transparent header over the hero with thin gold nav, solid dark on scroll; full-bleed floral hero with dark
 * gradient, serif headline, gold CTA and a same-day note row; featured products as large image-first cards with a
 * hover overlay price; promo as a gold ribbon; dark botanical theme, gold accents, serif headings, generous imagery.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Clock, Flower2, Leaf } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, promoSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, ui } from "@/lib/i18n";
import { gridSizes } from "@/lib/responsive-image";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, GalleryBlock, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock, sectionData } from "@/modules/shared/ui";
import type { PromoData } from "@/modules/shared/ui/section-types";
import { CartButton, CartDrawer, EcommerceProviders, PriceTag, QuickAddButton, effectivePrice, isInStock, minPrice, sui, type ProductDTO } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";

async function loadProducts(ctx: SiteContext, mode: string, count: number): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Math.floor(Number(count) || 8)));
  if (mode === "newest") return (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  const featured = await getFeaturedProducts(ctx.tenant.id, take);
  if (featured.length >= take) return featured;
  // Top the featured list up with the next products so the 4-column grid never ends on a half-empty row.
  const seen = new Set(featured.map((p) => p.id));
  const more = (await getProducts(ctx.tenant.id, { sort: "featured", take: take + featured.length })).items.filter((p) => !seen.has(p.id));
  const all = [...featured, ...more].slice(0, take);
  // Whole rows of 4 (desktop) / 2 (mobile) when there are enough products.
  return all.length > 4 ? all.slice(0, all.length - (all.length % 4)) : all;
}

/* ---------- photo `sizes` (the browser picks a right-sized Unsplash candidate instead of the 800–1200px original) ---------- */
/** home product grid: 2 columns on phones, 4 from lg (`gap-4 sm:gap-6`) */
const CARD_SIZES = gridSizes({ base: 2, lg: 4, gap: 16, gapSm: 24 });
/** banner photo: full width below lg, half of the bordered box from lg */
const BANNER_SIZES = gridSizes({ base: 1, lg: 2, gap: 0, gapSm: 0, inset: 1 });
/** collection tiles, same column rules as the grid classes in `Collections` (`gap-3 sm:gap-5`) */
function tileSizes(count: number): string {
  if (count >= 4) return gridSizes({ base: 2, lg: 4 });
  if (count === 3) return gridSizes({ base: 1, sm: 3 });
  return gridSizes({ base: 1, sm: 2 });
}

/** Card label for products with options (they open the product page), same wording as the shared shop cards. */
const CHOOSE_OPTIONS = { en: "Choose options", ur: "آپشن منتخب کریں" };

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      {/* Cormorant Garamond defaults to old-style figures: "10,000+" read as "IO,000+" and prices as "Rs 3,2oo".
          Lining figures for the whole site (prices, stats, promo, order totals); Manrope is unaffected. */}
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg [font-feature-settings:'lnum']">
        <AnnouncementBar ctx={ctx} variant="accent" />
        <div className="relative flex flex-1 flex-col">
          {/* The shared transparent header sits absolute over the hero and is pinned `fixed` once scrolled; the brief's
              "solid dark on scroll" makes the scrolled bar opaque (shared: 95% + blur). Active link: thin gold underline. */}
          <SiteHeader
            ctx={ctx}
            variant="transparent"
            cta={null}
            className="[&.fixed]:bg-t-bg [&_nav_a]:font-normal [&_nav_a]:tracking-wide [&_nav_a]:text-t-primary [&_nav_a:hover]:bg-t-primary/10 rtl:[&_nav_a]:tracking-normal [&_nav_a[aria-current=page]]:underline [&_nav_a[aria-current=page]]:decoration-1 [&_nav_a[aria-current=page]]:underline-offset-8 [&_nav_a[aria-current=page]]:bg-transparent"
            rightSlot={<CartButton ctx={lc} mode="drawer" className="text-t-primary hover:bg-t-primary/10" />}
          />
          {/* pages get room for the header; the hero pulls itself back under it */}
          <main id="main" className="flex-1 pt-16 lg:pt-20">{children}</main>
        </div>
        <SiteFooter ctx={ctx} variant="dark" className="border-t border-t-border" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: full-bleed floral ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // brief: the "Order by 3pm for same-day" note row under the CTAs. It is the hero's Clock trust badge, so the owner
  // edits or removes it in the admin like the other badges (a hard-coded cut-off promised same-day delivery on every
  // site); the remaining badges stay the trust row.
  const badges = h.badges ?? [];
  const note = badges.find((b) => b.icon === "Clock" && badgeLabel(b.text, lang));
  const trust = badges.filter((b) => b !== note);
  return (
    <section className="relative -mt-16 min-h-[88vh] overflow-hidden bg-t-dark lg:-mt-20">
      <Img src={h.image} alt="" priority sizes="100vw" className="absolute inset-0 h-full w-full object-cover" fallback={<Flower2 className="size-24 text-t-primary/30" />} />
      {/* Scrims only where text sits: the header band at the top, the copy at the bottom and (from sm) the start side.
          The photo's middle and end side stay clear instead of the whole picture sinking into a murky green. Phones:
          the copy spans the width, so the bottom scrim reaches higher. */}
      <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-t-dark/85 via-t-dark/60 via-50% to-transparent lg:h-44" aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-t from-t-bg from-10% via-t-bg/70 via-50% to-t-bg/10 sm:from-5% sm:via-t-bg/35 sm:via-35% sm:to-transparent sm:to-70%" aria-hidden="true" />
      <div className="absolute inset-0 hidden bg-gradient-to-r from-t-dark/85 via-t-dark/55 via-45% to-transparent to-75% sm:block rtl:bg-gradient-to-l" aria-hidden="true" />
      <Container className="relative flex min-h-[88vh] flex-col justify-end pb-20 pt-36 lg:pb-28">
        <div className="max-w-2xl t-fade-up">
          {t(h.eyebrow, lang) ? (
            // phones: the label sits high on the photo, above the reach of the bottom scrim, so it gets its own dark pill
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.3em] text-t-primary rtl:tracking-normal max-sm:rounded-[var(--t-radius)] max-sm:bg-t-dark/75 max-sm:px-2.5 max-sm:py-1.5 max-sm:backdrop-blur-sm">
              <Leaf className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-5 break-words text-5xl font-medium leading-[1.05] text-t-fg sm:text-6xl lg:text-7xl">{t(h.title, lang)}</h1>
          {/* near-white, not the muted grey-green: over a bright photo the muted ink fell to ~4:1 */}
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-fg/90">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-fg" />
          </div>
          {note ? (
            <p className="mt-5 flex items-center gap-2 text-sm font-medium text-t-primary">
              <Clock className="size-4 shrink-0" aria-hidden="true" /> {badgeLabel(note.text, lang)}
            </p>
          ) : null}
          {trust.length ? (
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-t-border pt-6">
              {trust.map((b, i) => (
                <li key={i} className="flex items-center gap-2 text-sm text-t-muted-fg">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Promo as gold ribbon ---------- */
function GoldRibbon({ ctx }: TemplatePageProps) {
  const d = sectionData<PromoData>(ctx, promoSection);
  if (!d) return null;
  const text = t(d.text, ctx.lang);
  if (!text) return null;
  return (
    <section id="promo" className="py-8">
      <Container>
        <div
          className="mx-auto flex max-w-3xl flex-col items-center justify-center gap-3 bg-t-primary px-12 py-3 text-center text-t-primary-fg sm:flex-row sm:gap-5 [clip-path:polygon(0_0,100%_0,calc(100%-16px)_50%,100%_100%,0_100%,16px_50%)]"
          style={d.bg ? { backgroundColor: d.bg } : undefined}
        >
          <p className="font-heading text-lg font-semibold">{text}</p>
          {d.code ? <span className="border border-current/40 px-3 py-0.5 font-mono text-sm font-bold tracking-wider">{d.code}</span> : null}
          <CtaButton value={d.cta} ctx={ctx} className="text-sm font-bold underline underline-offset-4 hover:no-underline" />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Collections: photographic tiles ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  const twoUpOnPhones = d.items.length >= 4;
  const sizes = tileSizes(d.items.length);
  return (
    <section id="collections" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} align="left" className="[&_h2]:font-medium" />
        {/* three tiles sit in one row from tablets up (a 2-col tablet grid left the third tile alone next to an empty
            slot); 4+ tiles: 2 columns already on phones (four stacked tiles were ~1,150px of scrolling), 4 from lg */}
        <ul className={cn("grid gap-3 sm:gap-5", twoUpOnPhones ? "grid-cols-2 lg:grid-cols-4" : d.items.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
          {d.items.map((it, i) => {
            const sub = t(it.subtitle, lang);
            return (
              <li key={i}>
                <SmartLink href={it.href || "/shop"} ctx={ctx} className="group relative block overflow-hidden rounded-[var(--t-radius)] bg-t-card">
                  {/* single-column phones: landscape tiles (stacked 3:4 portraits were ~480px each); 2-up: portrait, square on
                      tablets (2×2 portraits were ~950px tall at 768), portrait again in the 4-column row */}
                  <Img src={it.image} alt="" sizes={sizes} className={cn("w-full object-cover transition duration-700 group-hover:scale-105", twoUpOnPhones ? "aspect-[3/4] sm:aspect-square lg:aspect-[3/4]" :"aspect-[4/3] sm:aspect-[3/4]")} fallback={<Flower2 className="size-12 text-t-primary/40" />} />
                  {/* taller, denser scrim: the white title stays readable on pale photos (white gift box, light backdrops) */}
                  <div className={cn("absolute inset-x-0 bottom-0 bg-gradient-to-t from-t-dark via-t-dark/75 to-transparent", twoUpOnPhones ? "p-3.5" : "p-5", "pt-16 sm:p-5 sm:pt-24")}>
                    <h3 className={cn("font-heading text-t-fg sm:text-2xl rtl:pt-2 rtl:leading-[1.7]", twoUpOnPhones ? "text-xl" : "text-2xl")}>{t(it.title, lang)}</h3>
                    {sub ? <p className="mt-1 text-sm text-t-muted-fg">{sub}</p> : null}
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.2em] text-t-primary rtl:tracking-normal">
                      {t(ui.shop, lang)} <ArrowRight className="size-3 rtl:rotate-180" aria-hidden="true" />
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

/* ---------- Image-first product card: the price on the photo, the action slides in on hover ---------- */
/** card button: compact; from sm on hover devices it waits for hover / keyboard focus (the brief's hover overlay) */
const CARD_ACTION =
  "justify-center px-3 py-1.5 text-xs transition duration-300 sm:[@media(hover:hover)]:translate-y-2 sm:[@media(hover:hover)]:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-within:translate-y-0 sm:group-focus-within:opacity-100";

/**
 * One stretched link (the name) over the whole card plus one action. Phones: details below the photo (an overlay
 * covered the whole small card). From sm: the brief's overlay on the photo. The price is always shown: hidden until
 * hover, a first-time visitor had to hover every card to compare prices, and the reserved row left an empty dark band.
 *
 * The overlay shares the photo's grid cell instead of being `absolute`: a positioned overlay would become the stretched
 * link's containing block and leave the upper photo unclickable. Its `z-index` (a grid item needs no position for one)
 * keeps it above the hover-zoomed photo.
 */
function BloomCard({ product, ctx }: { product: ProductDTO; ctx: SiteContext }) {
  const lang = ctx.lang;
  const name = t(product.name, lang);
  const href = `/shop/${product.slug}`;
  const inStock = isInStock(product);
  const hasVariants = product.variants.length > 0;
  const lowest = minPrice(product);
  // same rules as the shared shop card: a variant with its own price drops the compare price, and "From" shows only
  // when the options do not all sell at the price shown
  const compare = product.variants.every((v) => effectivePrice(product, v) === product.price) ? product.comparePrice : null;
  const from = product.variants.some((v) => v.isActive && effectivePrice(product, v) !== lowest) ? t(sui.from, lang) : undefined;
  return (
    <article className="group relative grid grid-rows-[auto_1fr] overflow-hidden rounded-[var(--t-radius)] bg-t-card sm:grid-rows-1">
      <div className="overflow-hidden sm:[grid-area:1/1]">
        {/* tablets (2 columns, sm–lg): square photos, 4:5 cards made the 8-product grid ~1,800px tall at 768 */}
        <Img src={product.images[0]} alt="" sizes={CARD_SIZES} className="aspect-[4/5] w-full object-cover transition duration-700 group-hover:scale-105 sm:aspect-square lg:aspect-[4/5]" fallback={<Flower2 className="size-14 text-t-primary/40" />} />
      </div>
      <div className="flex flex-col p-3 sm:z-[1] sm:self-end sm:bg-gradient-to-t sm:from-t-dark/95 sm:via-t-dark/75 sm:to-transparent sm:p-5 sm:pt-20 sm:[grid-area:1/1]">
        {product.category ? <span className="block text-[11px] uppercase leading-5 tracking-[0.2em] text-t-primary rtl:text-[13px] rtl:leading-7 rtl:tracking-normal">{t(product.category.name, lang)}</span> : null}
        <h3 className="font-heading mt-0.5 text-lg leading-snug text-t-fg sm:text-xl rtl:mt-1.5 rtl:pt-2 rtl:leading-[1.8]">
          <Link href={href} className="outline-none after:absolute after:inset-0 after:content-[''] hover:text-t-primary focus-visible:after:rounded-[var(--t-radius)] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-t-primary">
            {name}
          </Link>
        </h3>
        {/* phones: price on its own line and a full-width button, so every card (with or without a compare price /
            discount chip, EN or UR) ends on the same aligned button row; sm+: one row inside the overlay */}
        <div className="mt-auto flex flex-col items-stretch gap-2 pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          {/* the serif price a step up on the overlay (16px Cormorant read small next to the 20px name) */}
          <PriceTag price={lowest} comparePrice={compare} from={from} lang={lang} className="sm:[&>bdi:first-of-type]:text-lg" />
          {inStock && !hasVariants ? (
            // above the stretched link
            <QuickAddButton product={product} lang={lang} className={cn("relative z-[2]", CARD_ACTION)} />
          ) : inStock ? (
            // products with options open the product page: the card itself is the link, so this is its visible label
            <span aria-hidden="true" className={cn("t-btn t-btn-primary", CARD_ACTION)}>
              {t(CHOOSE_OPTIONS, lang)}
            </span>
          ) : (
            <span className="self-start rounded-[var(--t-radius)] bg-t-muted px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-t-muted-fg rtl:text-[13px] rtl:tracking-normal sm:self-auto">{t(ui.outOfStock, lang)}</span>
          )}
        </div>
      </div>
    </article>
  );
}

async function Products({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredProductsSection);
  if (!d) return null;
  const products = await loadProducts(ctx, d.mode, d.count);
  if (!products.length) return null;
  return (
    <section id="products" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className="mb-0 [&_h2]:font-medium" />
          <CtaButton value={d.cta} ctx={ctx} className="inline-flex items-center gap-1 text-sm font-semibold uppercase tracking-[0.2em] text-t-primary hover:underline rtl:tracking-normal" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {products.map((p) => (
            <BloomCard key={p.id} product={p} ctx={ctx} />
          ))}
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
    <section id="banner" className="py-16 sm:py-20">
      <Container>
        <div className={cn("grid items-stretch overflow-hidden rounded-[var(--t-radius)] border border-t-primary/40 bg-t-card lg:grid-cols-2", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          <div className="flex flex-col justify-center p-8 sm:p-12">
            {t(d.eyebrow, lang) ? <span className="block text-xs font-semibold uppercase tracking-[0.3em] text-t-primary rtl:text-sm rtl:leading-8 rtl:tracking-normal">{t(d.eyebrow, lang)}</span> : null}
            <h2 className="font-heading mt-3 text-3xl font-medium text-balance sm:text-4xl rtl:mt-4 rtl:pt-3 rtl:leading-[1.7]">{title}</h2>
            <p className="mt-4 max-w-lg text-t-muted-fg">{t(d.text, lang)}</p>
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            </div>
          </div>
          {/* The photo fills the copy column's height on desktop instead of dictating it: the portrait demo photo
              stretched the banner to ~1,000px with the copy floating in an empty panel. */}
          <div className="relative aspect-[4/3] w-full lg:aspect-auto lg:h-full lg:min-h-[24rem]">
            <Img src={d.image} alt="" sizes={BANNER_SIZES} className="absolute inset-0 h-full w-full object-cover" fallback={<Leaf className="size-16 text-t-primary/30" />} />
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
        promo: () => <GoldRibbon ctx={ctx} />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="[&_h2]:font-medium" />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="bg-t-muted [&_h2]:font-medium" />,
        gallery: () => <GalleryBlock ctx={ctx} variant="masonry" columns={3} className="[&_h2]:font-medium" />,
        stats: () => <StatsBlock ctx={ctx} variant="row" className="border-y border-t-border bg-t-muted" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className="[&_h2]:font-medium" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted [&_h2]:font-medium" />,
        // gold button like the hero/banner CTAs (the default accent button is the theme's peach, off-brief)
        cta: () => <CtaBlock ctx={ctx} variant="banner" className="[&_h2]:font-medium" buttonClassName="t-btn t-btn-primary" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
