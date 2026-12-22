/**
 * shoes-03 "Stride" (#403) — Sporty, fast, performance footwear.
 * Brief: blue-gradient header with white nav and a glowing cart pill; diagonal clip-path hero (blue panel
 * with the headline, photo panel right) decorated with speed lines; stat tiles with big numbers and gradient
 * borders; product cards carrying a cyan "fast delivery" chip; angled section edges, rounded cards,
 * blue/cyan gradients, fade-up on sections and hover lift.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Gauge, Truck, Zap } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, statsSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { ls, t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
import { StatValue } from "@/modules/shared/ui/section-blocks";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, GalleryBlock, PromoStrip, SiteFooter, SiteHeader, TestimonialsBlock, sectionData } from "@/modules/shared/ui";
import type { HeadingData, LinkData, StatsData } from "@/modules/shared/ui/section-types";
import { CartButton, CartDrawer, EcommerceProviders, PriceTag, ProductCard, QuickAddButton, sui, type ProductCardProps } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";
import { getGallery } from "@/modules/shared/queries";
import { isInStock, minPrice, salePercent } from "@/modules/ecommerce/pricing";
import type { ProductDTO } from "@/modules/ecommerce/types";
import { gridSizes } from "@/lib/responsive-image";

/* ---------- ecommerce pack section shapes ---------- */
type CollectionItem = { title: LocalizedString; subtitle?: LocalizedString; image?: string; href: string };
type CollectionsData = HeadingData & { items?: CollectionItem[] };
type FeaturedData = HeadingData & { mode?: string; count?: number; cta?: LinkData };
type BannerData = HeadingData & { text?: LocalizedString; image?: string; cta?: LinkData; align?: string };

const FAST = ls("Fast delivery", "تیز ڈیلیوری");
const CARD_SIZES_HOME = gridSizes({ base: 2, md: 4, gap: 12, gapSm: 20 });
const COLLECTION_SIZES = gridSizes({ base: 1, sm: 3, gap: 20, gapSm: 20 });

async function loadProducts(ctx: SiteContext, d: FeaturedData): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Number(d.count) || 8));
  if (d.mode === "newest") return (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  // the demo flags only a few products as featured: top the grid up so it never shows a half-empty row
  const featured = await getFeaturedProducts(ctx.tenant.id, take);
  if (featured.length >= take) return featured;
  const rest = (await getProducts(ctx.tenant.id, { sort: "featured", take })).items.filter((p) => !featured.some((f) => f.id === p.id));
  return [...featured, ...rest].slice(0, take);
}

/** the gallery section's album, or every album when that one is empty (the pack points at "lookbook") */
async function galleryAlbum(ctx: SiteContext): Promise<string> {
  const album = (ctx.sections.gallery?.data as { album?: string } | undefined)?.album || "general";
  return (await getGallery(ctx.tenant.id, album, 1)).length ? album : "all";
}

const ANGLE = "[clip-path:polygon(0_2.5rem,100%_0,100%_100%,0_calc(100%-2.5rem))]";
const GRADIENT = "bg-gradient-to-br from-t-primary to-t-secondary";
/** gradient border on a single element: bg-t-bg on padding-box, gradient on border-box, 2px transparent border */
const STAT_BORDER: React.CSSProperties = {
  background: "linear-gradient(var(--t-bg),var(--t-bg)) padding-box, linear-gradient(to bottom right,var(--t-primary),var(--t-secondary)) border-box",
  border: "2px solid transparent",
};
/** speed lines drawn from theme tokens */
const SPEED: React.CSSProperties = {
  backgroundImage: [
    "linear-gradient(90deg, transparent, color-mix(in srgb, var(--t-accent) 70%, transparent))",
    "linear-gradient(90deg, transparent, color-mix(in srgb, var(--t-accent) 40%, transparent))",
    "linear-gradient(90deg, transparent, color-mix(in srgb, var(--t-primary-fg) 35%, transparent))",
  ].join(","),
  backgroundSize: "40% 3px, 26% 3px, 32% 3px",
  backgroundPosition: "0 30%, 0 48%, 0 66%",
  backgroundRepeat: "no-repeat",
};

/* ---------- Layout ---------- */
/**
 * Desktop nav only (`>div>nav`, not the white mobile drawer): semibold white links. The current page is a white
 * pill with a cyan underline; the shared dark-bar text underline is dropped, or the link showed two underlines.
 */
const HEADER_CLS = cn(
  // white focus rings on the gradient bar: the gradient replaces the bar's bg-t-dark (which sets them), so the
  // brand, language and cart rings fell back to primary blue on blue. The white drawer panel resets them.
  "[--t-focus:var(--t-primary-fg)] [--t-focus-strong:var(--t-primary-fg)]",
  "[&>div>nav_a]:font-semibold [&>div>nav_a:hover]:bg-t-primary-fg/15",
  "[&>div>nav_a[aria-current=page]]:bg-t-primary-fg/15 [&>div>nav_a[aria-current=page]]:no-underline [&>div>nav_a[aria-current=page]]:shadow-[inset_0_-2px_0_var(--t-accent)]",
);

function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="dark" />
        <SiteHeader
          ctx={ctx}
          variant="dark"
          cta={null}
          className={cn(GRADIENT, HEADER_CLS)}
          rightSlot={<CartButton ctx={lc} mode="drawer" className="bg-t-accent px-3 text-t-accent-fg shadow-[0_0_18px_var(--t-accent)] hover:bg-t-accent/90 [&>span]:bg-t-primary-fg [&>span]:text-t-primary" />}
        />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="dark" className="[&_h3]:text-t-accent" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: diagonal split ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // a badge emptied in the editor ({ en: "" }) is still truthy: drop it instead of rendering a lone icon
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="relative overflow-hidden bg-t-muted">
      {/* the blue panel sits under the text column: mirrored in RTL, where the text is on the right */}
      <div className={cn("absolute inset-0 lg:[clip-path:polygon(0_0,72%_0,56%_100%,0_100%)] lg:rtl:[clip-path:polygon(28%_0,100%_0,100%_100%,44%_100%)]", GRADIENT)} aria-hidden="true" />
      {/* the diagonal split: the photo's inner edge is cut on a slant (58% at the top, 50% at the bottom, so it never
          reaches into the text column), with a cyan streak along the cut. A straight w-1/2 photo hid the panel's
          own diagonal and left a plain vertical split. */}
      <div className="absolute inset-y-0 end-0 hidden w-1/2 -translate-x-2 bg-t-accent [clip-path:polygon(16%_0,100%_0,100%_100%,0_100%)] lg:block rtl:translate-x-2 rtl:[clip-path:polygon(0_0,84%_0,100%_100%,0_100%)]" aria-hidden="true" />
      <Img src={h.image} alt="" priority className="absolute inset-y-0 end-0 hidden h-full w-1/2 object-cover [clip-path:polygon(16%_0,100%_0,100%_100%,0_100%)] lg:block rtl:[clip-path:polygon(0_0,84%_0,100%_100%,0_100%)]" fallback={<span />} />
      {/* speed lines streak along the panel's bottom edge, below the badges; across the copy they read as strike-throughs */}
      <div className="pointer-events-none absolute bottom-4 start-0 hidden h-20 w-[45%] opacity-70 lg:block rtl:-scale-x-100" style={SPEED} aria-hidden="true" />
      <Container className="relative grid gap-10 py-16 lg:grid-cols-2 lg:py-28">
        <div className="t-fade-up text-t-primary-fg">
          {/* white label, cyan icon: cyan text on the blue panel was about 2.2:1 */}
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-t-primary-fg/15 px-3.5 py-1.5 text-xs font-bold uppercase tracking-widest text-t-primary-fg backdrop-blur rtl:text-sm rtl:tracking-normal">
              <Zap className="size-4 text-t-accent" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* Urdu: more room above the h1, whose tall Nastaliq ascenders (پ، ک) touched the eyebrow pill */}
          <h1 className="font-heading mt-6 max-w-xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl rtl:mt-9 rtl:leading-[1.5] rtl:tracking-normal">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-lg text-base leading-8 text-pretty text-t-primary-fg/85 sm:text-lg rtl:leading-9">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn bg-t-accent px-7 font-bold text-t-accent-fg shadow-[0_0_24px_var(--t-accent)] hover:opacity-90" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline border-t-primary-fg/50 px-7 font-bold text-t-primary-fg hover:bg-t-primary-fg/10" />
          </div>
          {badges.length ? (
            <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 text-sm font-semibold text-t-primary-fg/85">
                  <Icon name={b.icon} className="size-4 text-t-accent" aria-hidden="true" /> <bdi>{b.label}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="relative lg:hidden">
          {/* 16:9 from sm: a full-width 4:3 photo pushed the tablet hero past 1100px */}
          <Img src={h.image} alt="" priority className="aspect-[4/3] w-full sm:aspect-[16/9] rounded-[var(--t-radius)] object-cover shadow-xl" fallback={<Gauge className="size-16 text-t-primary/30" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Collections: gradient-edged panels ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = sectionData<CollectionsData>(ctx, collectionsSection);
  if (!d?.items?.length) return null;
  return (
    <section id="collections" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        {/* three tiles go 3-up from sm: in 2 columns the third one sat alone on tablets */}
        <ul className={cn("grid gap-5", d.items.length % 3 === 0 ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-3")}>
          {d.items.map((c, i) => (
            <li key={i} className="flex">
              {/* full-height tiles: a title or subtitle that wraps at 768 no longer leaves the row ragged */}
              <Link href={c.href || "/shop"} className={cn("group relative block w-full rounded-[var(--t-radius)] p-[2px] transition hover:-translate-y-1.5", GRADIENT)}>
                <span className="flex h-full flex-col overflow-hidden rounded-[calc(var(--t-radius)-1px)] bg-t-card">
                  {/* 16:9 on phones: three stacked 4:3 tiles took ~1150px of scrolling for three links */}
                  <span className="relative block aspect-[16/9] overflow-hidden bg-t-muted sm:aspect-[4/3]">
                    <Img src={c.image} alt="" sizes={COLLECTION_SIZES} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" fallback={<Gauge className="size-10 text-t-primary/30" />} />
                  </span>
                  <span className="block p-5">
                    {t(c.subtitle, ctx.lang) ? <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-t-primary rtl:text-xs rtl:tracking-normal">{t(c.subtitle, ctx.lang)}</span> : null}
                    <span className="font-heading mt-1 flex items-center justify-between gap-2 text-lg font-bold">
                      {t(c.title, ctx.lang)}
                      <ArrowRight className="size-4 shrink-0 text-t-primary transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured products: cards with a "fast delivery" chip ---------- */
function StrideCard({ product, lang, className, imageSizes }: { product: ProductDTO; lang: Lang; className?: string; imageSizes?: string }) {
  const name = t(product.name, lang);
  const href = `/shop/${product.slug}`;
  const hasVariants = product.variants.length > 0;
  const stocked = isInStock(product);
  const lowest = minPrice(product);
  // a size cheaper than the base price: "From" and no badge / strike-through, which would not hold for that size.
  // Otherwise the card shows the same sale (badge + struck compare price) as the PDP.
  const from = hasVariants && lowest < product.price;
  const pct = from ? null : salePercent(product.price, product.comparePrice);
  return (
    <article className={cn("t-card group flex flex-col overflow-hidden transition hover:-translate-y-1.5 hover:shadow-lg", className)}>
      {/* the title link below carries the name: the photo link stays out of the tab order and the accessibility tree,
          so keyboard and screen-reader users get one stop per product instead of three */}
      <Link href={href} className="relative block overflow-hidden bg-t-muted" tabIndex={-1} aria-hidden="true">
        <Img src={product.images[0]} alt={name} sizes={imageSizes} crop={1} className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105" fallback={<Gauge className="size-12 text-t-primary/30" />} />
        {pct ? (
          <span dir="ltr" className="absolute start-2 top-2 rounded-full bg-t-primary px-2 py-0.5 text-[11px] font-bold text-t-primary-fg">
            -{pct}%
          </span>
        ) : null}
        {/* bottom corner: at the top it collided with the discount badge on 2-column phone cards. A sold-out pair
            says so here instead of promising fast delivery (the photo link is hidden from AT, so the title link
            carries the same state for screen readers) */}
        {stocked ? (
          <span className="absolute bottom-2 start-2 inline-flex items-center gap-1 rounded-full bg-t-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-t-accent-fg shadow-[0_0_12px_var(--t-accent)] rtl:text-[11px] rtl:tracking-normal">
            <Truck className="size-3 rtl:-scale-x-100" aria-hidden="true" /> {t(FAST, lang)}
          </span>
        ) : (
          <span className="absolute bottom-2 start-2 rounded-full bg-t-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-t-secondary-fg rtl:text-[11px] rtl:tracking-normal">{t(ui.outOfStock, lang)}</span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        {/* text-sm in the 4-column tablet grid (md), where the base size cut names like "Platform Sandals – Maroon" */}
        <h3 className="font-heading line-clamp-2 text-sm font-bold leading-snug sm:text-base md:text-sm lg:text-base">
          <Link href={href} className="hover:text-t-primary">
            {name}
            {stocked ? null : <span className="sr-only"> ({t(ui.outOfStock, lang)})</span>}
          </Link>
        </h3>
        {/* round icon button beside the price: the padded pill wrapped under the price on narrow cards */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <PriceTag price={lowest} comparePrice={pct ? product.comparePrice : null} from={from ? t(sui.from, lang) : undefined} showPercent={false} lang={lang} className="min-w-0" />
          {stocked && !hasVariants ? (
            // icon-only in the round button: the visible "Add" / "Added" label does not fit 40px (the button keeps its
            // "Add <name> to cart" aria-label, and the plus turns into a check once added)
            <QuickAddButton product={product} lang={lang} className="size-10 shrink-0 rounded-full !p-0 [&>span:not([aria-live])]:sr-only" />
          ) : (
            <Link href={href} aria-label={name} className="t-btn t-btn-outline size-10 shrink-0 rounded-full !p-0 text-t-primary">
              <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

async function Products({ ctx }: TemplatePageProps) {
  const d = sectionData<FeaturedData>(ctx, featuredProductsSection);
  if (!d) return null;
  // minPrice() already ignores variants saved with a price of 0, so cards never read "Rs 0"
  const products = await loadProducts(ctx, d);
  if (!products.length) return null;
  return (
    <section id="featured" className={cn("bg-t-muted py-20 sm:py-24", ANGLE)}>
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        {/* 2 then 4 columns: the grid holds 8 products, and a 3-column step left an orphan row on tablets */}
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
          {products.map((p) => (
            <StrideCard key={p.id} product={p} lang={ctx.lang} imageSizes={CARD_SIZES_HOME} />
          ))}
        </div>
        <div className="mt-10 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary px-7 font-bold" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Banner ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = sectionData<BannerData>(ctx, bannerSection);
  if (!d) return null;
  const title = t(d.title, ctx.lang);
  if (!title) return null;
  return (
    <section id="banner" className="py-16 sm:py-20">
      <Container>
        <div className={cn("relative grid items-center overflow-hidden rounded-[var(--t-radius)] text-t-primary-fg lg:grid-cols-2", GRADIENT, d.align === "left" && "lg:[&>*:nth-child(2)]:order-2")}>
          <div className="relative p-8 pb-14 sm:p-12 sm:pb-16">
            {/* speed lines along the bottom edge of the copy panel (inside it, so they also show on phones, where the
                photo stacks below), clear of the heading and text */}
            <div className="pointer-events-none absolute bottom-3 start-0 h-10 w-1/2 opacity-60 lg:w-2/3 rtl:-scale-x-100" style={SPEED} aria-hidden="true" />
            {t(d.eyebrow, ctx.lang) ? <span className="inline-block rounded-full bg-t-primary-fg/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-t-primary-fg rtl:text-xs rtl:tracking-normal">{t(d.eyebrow, ctx.lang)}</span> : null}
            <h2 className="font-heading mt-5 text-3xl font-extrabold leading-tight sm:text-4xl rtl:leading-[1.6]">{title}</h2>
            <p className="mt-4 max-w-md text-base text-t-primary-fg/85">{t(d.text, ctx.lang)}</p>
            <div className="mt-7">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn bg-t-accent px-7 font-bold text-t-accent-fg hover:opacity-90" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          {/* the photo fills its half at the copy's height: at its natural ratio it stretched the banner to ~1000px */}
          <div className="relative aspect-[4/3] sm:aspect-[16/9] lg:aspect-auto lg:h-full lg:min-h-[24rem]">
            <Img src={d.image} alt="" sizes="(min-width: 1024px) 50vw, 100vw" className="absolute inset-0 h-full w-full object-cover" fallback={<Gauge className="size-14 opacity-30" />} />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Stats: big numbers with gradient borders ---------- */
function StatTiles({ ctx }: TemplatePageProps) {
  const d = sectionData<StatsData>(ctx, statsSection);
  if (!d?.items?.length) return null;
  // a heading-less tile row: a full top padding stacked on the gallery's left a ~160px blank band
  return (
    <section id="stats" className="pb-16 pt-10 sm:pb-20 sm:pt-12">
      <Container>
        <dl className={cn("grid gap-4", d.items.length >= 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2 sm:grid-cols-3")}>
          {d.items.map((it, i) => (
            <div key={i} className="flex flex-col-reverse justify-end rounded-[var(--t-radius)] px-3 py-6 text-center transition hover:-translate-y-1 sm:p-6" style={STAT_BORDER}>
              <dt className="mt-2 text-sm font-semibold text-t-muted-fg">{t(it.label, ctx.lang)}</dt>
              <dd className="font-heading bg-gradient-to-br from-t-primary to-[color-mix(in_srgb,var(--t-primary)_60%,var(--t-accent))] bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-5xl">
                <StatValue value={it.value} lang={ctx.lang} />
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}

/* ---------- Gallery: square grid in whole rows ---------- */
async function Gallery({ ctx }: TemplatePageProps) {
  // the pack points at the "lookbook" album, empty in a new store: fall back to every album so the section shows
  const album = await galleryAlbum(ctx);
  const n = (await getGallery(ctx.tenant.id, album, 12)).length;
  const take = n >= 6 ? n - (n % 6) : n;
  return <GalleryBlock ctx={ctx} album={album} variant="grid" columns={3} take={take || 12} className="[&_img]:rounded-[var(--t-radius)]" />;
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        promo: () => <PromoStrip ctx={ctx} className="[&_span]:rounded-full" />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="t-fade-up [&_li]:transition [&_li:hover]:-translate-y-1 [&_li:hover]:shadow-lg [&_span]:rounded-full" />,
        about: () => <AboutBlock ctx={ctx} variant="split" className={cn("bg-t-muted py-20 sm:py-24", ANGLE)} />,
        gallery: () => <Gallery ctx={ctx} />,
        stats: () => <StatTiles ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className="bg-t-muted" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" />,
        // brand-blue wash over the CTA photo: the shared default left the title fighting a busy white-shoe photo
        cta: () => <CtaBlock ctx={ctx} variant="card" className="pb-16" overlayClassName="bg-gradient-to-br from-t-primary/90 to-t-secondary/90" />,
      })}
    </>
  );
}

/**
 * The Stride card on /shop, category pages and "You may also like" too (ProductGrid renders the template's
 * ProductCard), so the inner pages match the home grid. The stacked list layout keeps the shared row card.
 */
function ShopCard(props: ProductCardProps) {
  if (props.layout === "list") return <ProductCard {...props} />;
  return <StrideCard product={props.product} lang={props.ctx.lang} imageSizes={props.imageSizes} className={cn("h-full", props.className)} />;
}

export const components: TemplateComponents = { Layout, Home, ProductCard: ShopCard };
