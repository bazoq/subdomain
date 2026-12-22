/**
 * shoes-01 "Sole Studio" (#401) — Sneaker culture, bold and clean.
 * Brief: white header with a thick black bottom border, condensed uppercase nav and an orange cart button;
 * product-centric hero with a huge shoe image floating over an orange circle and the headline stacked left;
 * size chips revealed on card hover; "new drops" horizontal scroll row; high contrast with black section
 * header bars, orange CTAs and a sneaker grid.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Footprints } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, GalleryBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock, sectionData } from "@/modules/shared/ui";
import type { HeadingData, LinkData } from "@/modules/shared/ui/section-types";
import { CartButton, CartDrawer, EcommerceProviders, PriceTag, ProductCard, type ProductCardProps } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";
import { effectivePrice, isInStock, minPrice, salePercent } from "@/modules/ecommerce/pricing";
import type { ProductDTO } from "@/modules/ecommerce/types";
import { DropsRow } from "./islands";

const rowLabels = {
  prev: { en: "Previous products", ur: "پچھلی مصنوعات" },
  next: { en: "Next products", ur: "اگلی مصنوعات" },
} satisfies Record<string, LocalizedString>;

/* ---------- ecommerce pack section shapes ---------- */
type CollectionItem = { title: LocalizedString; subtitle?: LocalizedString; image?: string; href: string };
type CollectionsData = HeadingData & { items?: CollectionItem[] };
type FeaturedData = HeadingData & { mode?: string; count?: number; cta?: LinkData };
type BannerData = HeadingData & { text?: LocalizedString; image?: string; cta?: LinkData; align?: string };

async function loadProducts(ctx: SiteContext, d: FeaturedData): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Number(d.count) || 8));
  if (d.mode === "newest") return (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  // the demo flags only a few products as featured: top the "new drops" row up so it never looks half empty
  const featured = await getFeaturedProducts(ctx.tenant.id, take);
  if (featured.length >= take) return featured;
  const rest = (await getProducts(ctx.tenant.id, { sort: "featured", take })).items.filter((p) => !featured.some((f) => f.id === p.id));
  return [...featured, ...rest].slice(0, take);
}

/** black section header bar with an orange eyebrow */
function BlackHeading({ eyebrow, title, lang, action }: { eyebrow?: LocalizedString | string; title?: LocalizedString; lang: "en" | "ur"; action?: React.ReactNode }) {
  const ttl = t(title, lang);
  const eb = t(eyebrow, lang);
  if (!ttl && !eb) return null;
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4 bg-t-secondary px-5 py-4 sm:px-7">
      <div>
        {eb ? <span className="block text-[11px] font-bold uppercase tracking-[0.25em] text-t-primary rtl:text-sm rtl:leading-7 rtl:tracking-normal">{eb}</span> : null}
        {ttl ? <h2 className="font-heading text-2xl font-medium uppercase tracking-wide text-t-secondary-fg sm:text-3xl rtl:tracking-normal">{ttl}</h2> : null}
      </div>
      {action}
    </div>
  );
}

/** sizes available for a product, read from its variant options (prefers a "size" option) */
function sizesOf(product: ProductDTO): string[] {
  const out: string[] = [];
  for (const v of product.variants) {
    const sizeKey = Object.keys(v.options).find((k) => /size|سائز/i.test(k));
    const value = (sizeKey ? v.options[sizeKey] : Object.values(v.options)[0]) ?? v.name;
    if (value && !out.includes(value)) out.push(value);
  }
  return out.slice(0, 7);
}

function SneakerCard({ product, ctx, className, sizes: imageSizes }: { product: ProductDTO; ctx: { lang: Lang }; className?: string; sizes?: string }) {
  const name = t(product.name, ctx.lang);
  const href = `/shop/${product.slug}`;
  const sizes = sizesOf(product);
  // the shared card's rule: a compare price (and its "-13%") only when every size sells at the base price, and then
  // it is shown struck through; a variant with its own price makes the product-level compare price meaningless
  const comparePrice = product.variants.every((v) => effectivePrice(product, v) === product.price) ? product.comparePrice : null;
  const pct = salePercent(product.price, comparePrice);
  return (
    <article className={cn("group relative overflow-hidden border-2 border-t-secondary bg-t-card", className)}>
      {/* the photo repeats the title link: keep it out of the tab order so each card is one tab stop */}
      <Link href={href} className="relative block overflow-hidden bg-t-muted" tabIndex={-1} aria-hidden="true">
        <Img src={product.images[0]} alt="" sizes={imageSizes} crop={1} className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105" fallback={<Footprints className="size-12 text-t-primary/40" />} />
        {pct ? <span dir="ltr" className="absolute start-0 top-0 bg-t-primary px-2 py-1 text-[11px] font-bold uppercase text-t-primary-fg">-{pct}%</span> : null}
        {!isInStock(product) ? (
          <span className="absolute inset-x-0 bottom-0 bg-t-secondary/90 py-1.5 text-center text-[11px] font-bold uppercase tracking-widest text-t-secondary-fg rtl:text-xs rtl:tracking-normal">{t(ui.outOfStock, ctx.lang)}</span>
        ) : sizes.length ? (
          // one even row of chips (up to 7 sizes) instead of a wrapped row with a lone "45" underneath
          <span
            className="absolute inset-x-0 bottom-0 grid translate-y-full gap-1 bg-t-secondary/95 p-2 transition duration-300 group-focus-within:translate-y-0 group-hover:translate-y-0"
            style={{ gridTemplateColumns: `repeat(${Math.max(sizes.length, 5)}, minmax(0, 1fr))` }}
          >
            {sizes.map((s) => (
              <span key={s} className="truncate border border-t-secondary-fg/40 py-0.5 text-center text-[11px] font-bold text-t-secondary-fg">
                {s}
              </span>
            ))}
          </span>
        ) : null}
      </Link>
      <div className="p-3 sm:p-4">
        <h3 className="font-heading line-clamp-2 min-h-10 text-sm font-medium uppercase leading-5 tracking-wide rtl:min-h-0 rtl:tracking-normal">
          <Link href={href} className="hover:text-t-primary">
            {name}
          </Link>
        </h3>
        {/* minPrice skips variants saved with a 0 price, so a sized shoe never reads "Rs 0" */}
        {/* the corner badge already shows the "-13%": no second percent pill beside the price */}
        <PriceTag price={minPrice(product)} comparePrice={comparePrice} showPercent={false} className="mt-1.5" />
      </div>
    </article>
  );
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      {/* small orange text (eyebrows, active nav, links): the derived ink #bb5611 is 4.3:1 on the #f4f4f5 bands;
          orange-700 is 5.2:1 on white and 4.7:1 there. Dark bands still switch back to the raw orange (--t-ink). */}
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg" style={{ "--t-primary-ink": "#c2410c" } as React.CSSProperties}>
        <AnnouncementBar ctx={ctx} variant="dark" />
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={null}
          // Opaque. Nav overrides target the desktop nav only (not the drawer), and Urdu keeps normal case/tracking
          // so Nastaliq letters stay joined. The active link (desktop and drawer) uses the AA orange ink: the raw
          // #f97316 is 2.8:1 on the white bar.
          className="border-b-4 border-t-secondary bg-t-bg [&>div>nav_a]:text-xs [&>div>nav_a]:font-semibold [&>div>nav_a]:uppercase [&>div>nav_a]:tracking-[0.18em] rtl:[&>div>nav_a]:text-sm rtl:[&>div>nav_a]:tracking-normal [&_nav_a[aria-current=page]]:text-t-primary-ink"
          // only the count badge (span.absolute) is black; the "Cart" label span stays on the orange button
          rightSlot={<CartButton ctx={lc} mode="drawer" showLabel className="whitespace-nowrap rounded-[var(--t-radius)] bg-t-primary px-3 text-t-primary-fg hover:bg-t-primary/90 [&>span.absolute]:bg-t-secondary [&>span.absolute]:text-t-secondary-fg" />}
        />
        <main id="main" className="flex-1">{children}</main>
        {/* opening hours live on /contact; the 7-row table made the footer's last column twice as tall as the rest */}
        <SiteFooter ctx={ctx} variant="dark" showHours={false} className="[&_h3]:text-t-primary" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: shoe over an orange circle ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // a badge emptied in the editor ({ en: "" }) is still truthy: drop it instead of rendering a lone icon
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="relative overflow-hidden bg-t-muted">
      <Container className="relative grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? <span className="inline-block bg-t-secondary px-3 py-1 text-[11px] font-bold uppercase tracking-[0.25em] text-t-primary rtl:text-sm rtl:leading-7 rtl:tracking-normal">{t(h.eyebrow, lang)}</span> : null}
          <h1 className="font-heading mt-5 break-words text-5xl font-medium uppercase leading-[0.92] tracking-tight text-t-secondary sm:text-6xl lg:text-7xl rtl:tracking-normal">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-md text-base leading-7 text-t-muted-fg sm:text-lg rtl:leading-[2.1]">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary px-7 font-semibold uppercase tracking-wide rtl:tracking-normal" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn bg-t-secondary px-7 font-semibold uppercase tracking-wide text-t-secondary-fg hover:opacity-90 rtl:tracking-normal" />
          </div>
          {badges.length ? (
            <ul className="mt-9 flex flex-wrap gap-x-7 gap-y-2">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-t-muted-fg rtl:text-sm rtl:tracking-normal">
                  <Icon name={b.icon} className="size-4 text-t-primary" aria-hidden="true" /> <bdi>{b.label}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {/* photos come with their own backdrop, so the shoe sits in a round frame inside the orange circle
            instead of a rotated rectangle poking out of it */}
        <div className="relative mx-auto aspect-square w-full max-w-xs sm:max-w-md">
          <span className="absolute inset-0 rounded-full border-2 border-t-secondary/15" aria-hidden="true" />
          <span className="absolute inset-3 rounded-full bg-t-primary sm:inset-4" aria-hidden="true" />
          <span className="absolute inset-7 flex items-center justify-center overflow-hidden rounded-full bg-t-card shadow-2xl sm:inset-10">
            <Img src={h.image} alt="" priority sizes="(min-width: 640px) 368px, 264px" width={400} height={400} className="h-full w-full object-cover" fallback={<Footprints className="size-24 text-t-secondary/40" />} />
          </span>
        </div>
      </Container>
      <div className="h-3 w-full bg-t-secondary" aria-hidden="true" />
    </section>
  );
}

/* ---------- Collections: photo tiles with black label bars ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = sectionData<CollectionsData>(ctx, collectionsSection);
  if (!d?.items?.length) return null;
  return (
    <section id="collections" className="py-14 sm:py-20">
      <Container>
        <BlackHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {d.items.map((c, i, all) => {
            // an odd last tile would sit alone in the 2-column tablet grid: let it span the row as a wide banner
            const wide = all.length % 2 === 1 && i === all.length - 1;
            return (
            <li key={i} className={cn(wide && "sm:col-span-2 lg:col-span-1")}>
              <Link href={c.href || "/shop"} className="group block border-2 border-t-secondary">
                <span className={cn("relative block aspect-[4/3] overflow-hidden bg-t-muted", wide && "sm:aspect-[21/9] lg:aspect-[4/3]")}>
                  <Img src={c.image} alt="" sizes="(min-width: 1280px) 395px, (min-width: 1024px) calc((100vw - 96px) / 3), (min-width: 640px) calc((100vw - 64px) / 2), calc(100vw - 32px)" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" fallback={<Footprints className="size-10 text-t-primary/40" />} />
                </span>
                <span className="flex items-center justify-between gap-3 bg-t-secondary px-4 py-3">
                  <span>
                    <span className="font-heading block text-lg font-medium uppercase tracking-wide text-t-secondary-fg rtl:leading-8 rtl:tracking-normal">{t(c.title, ctx.lang)}</span>
                    {t(c.subtitle, ctx.lang) ? <span className="block text-[11px] uppercase tracking-widest text-t-primary rtl:mt-1 rtl:text-xs rtl:leading-6 rtl:tracking-normal">{t(c.subtitle, ctx.lang)}</span> : null}
                  </span>
                  <ArrowRight className="size-5 shrink-0 text-t-primary transition group-hover:translate-x-1 rtl:rotate-180" aria-hidden="true" />
                </span>
              </Link>
            </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured products: "new drops" scroll row ---------- */
async function Products({ ctx }: TemplatePageProps) {
  const d = sectionData<FeaturedData>(ctx, featuredProductsSection);
  if (!d) return null;
  const products = await loadProducts(ctx, d);
  if (!products.length) return null;
  const more = <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary px-5 py-2 text-sm font-semibold uppercase tracking-wide rtl:tracking-normal" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />;
  return (
    <section id="featured" className="bg-t-muted py-14 sm:py-20">
      <Container>
        <BlackHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} action={<div className="hidden sm:block">{more}</div>} />
        <DropsRow labels={{ prev: t(rowLabels.prev, ctx.lang), next: t(rowLabels.next, ctx.lang), region: t(d.title, ctx.lang) || t(rowLabels.next, ctx.lang) }}>
          {products.map((p) => (
            <SneakerCard key={p.id} product={p} ctx={ctx} sizes="(min-width: 640px) 256px, 224px" className="w-56 shrink-0 snap-start sm:w-64" />
          ))}
        </DropsRow>
        <div className="mt-6 sm:hidden">{more}</div>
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
    <section id="banner" className="py-14 sm:py-20">
      <Container>
        <div className={cn("grid items-stretch border-2 border-t-secondary lg:grid-cols-2", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          <div className="bg-t-secondary p-8 text-t-secondary-fg sm:p-12">
            {t(d.eyebrow, ctx.lang) ? <span className="block text-[11px] font-bold uppercase tracking-[0.25em] text-t-primary rtl:text-sm rtl:leading-7 rtl:tracking-normal">{t(d.eyebrow, ctx.lang)}</span> : null}
            <h2 className="font-heading mt-4 text-3xl font-medium uppercase leading-tight tracking-wide sm:text-4xl rtl:tracking-normal">{title}</h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-t-secondary-fg/75 sm:text-base rtl:leading-[2.1]">{t(d.text, ctx.lang)}</p>
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary px-7 font-semibold uppercase tracking-wide rtl:tracking-normal" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          {/* the photo fills its column; at lg the text column sets the row height, so a portrait photo cannot
              stretch the banner into a tall block with an empty black half */}
          <div className="relative aspect-[4/3] overflow-hidden bg-t-muted lg:aspect-auto lg:min-h-80">
            <Img src={d.image} alt="" sizes="(min-width: 1280px) 608px, (min-width: 1024px) calc((100vw - 64px) / 2), calc(100vw - 32px)" className="absolute inset-0 h-full w-full object-cover" fallback={<Footprints className="size-14 text-t-primary/40" />} />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Gallery strip ---------- */
// GalleryBlock itself falls back to every album when the configured one (older demos: "lookbook") is empty.
// A 3-column grid of 6 square tiles (2 rows on desktop, 3 on phones): the old strip cut the 4th photo at the
// container edge and hid the rest behind a scrollbar mouse users never saw. Square-cornered like the sneaker grid.
function Lookbook({ ctx }: TemplatePageProps) {
  return <GalleryBlock ctx={ctx} variant="grid" columns={3} take={6} className="[&_h2]:uppercase ltr:[&_h2]:tracking-wide [&_[aria-haspopup=dialog]]:rounded-none" />;
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        promo: () => <PromoStrip ctx={ctx} className="bg-t-secondary text-t-secondary-fg [&_p]:uppercase ltr:[&_p]:tracking-wide" />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="[&_h2]:uppercase ltr:[&_h2]:tracking-wide [&_h3]:uppercase [&_li]:rounded-none! [&_li]:border-2! [&_li]:border-t-secondary! [&_li]:shadow-none!" />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="bg-t-muted [&_h2]:uppercase ltr:[&_h2]:tracking-wide [&_img]:rounded-none [&_img]:border-2 [&_img]:border-t-secondary [&_img]:shadow-none [&_.t-btn]:uppercase [&_.t-btn]:font-semibold ltr:[&_.t-btn]:tracking-wide rtl:[&_p]:leading-[2.2]" />,
        gallery: () => <Lookbook ctx={ctx} />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="py-16 [&_dd]:text-t-primary [&_dd]:[direction:ltr] [&_dl>div]:border-0 lg:[&_dl>div:not(:first-child)]:border-s lg:[&_dl>div:not(:first-child)]:border-white/15" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={3} take={3} className="bg-t-muted [&_h2]:uppercase ltr:[&_h2]:tracking-wide [&_figure]:rounded-none! [&_figure]:border-2! [&_figure]:border-t-secondary! [&_figure]:shadow-none! rtl:[&_blockquote]:leading-[2.1]" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="[&_h2]:uppercase ltr:[&_h2]:tracking-wide rtl:[&_[role=region]]:leading-[2.2]" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" className="[&_h2]:uppercase ltr:[&_h2]:tracking-wide [&_.t-btn]:uppercase [&_.t-btn]:font-semibold ltr:[&_.t-btn]:tracking-wide rtl:[&_p]:leading-[2.2]" />,
      })}
    </>
  );
}

/**
 * The square sneaker card on /shop, category pages and "You may also like" too (ProductGrid renders the template's
 * ProductCard), so the inner pages match the home rail. The stacked list layout keeps the shared row card.
 */
function ShopCard(props: ProductCardProps) {
  if (props.layout === "list") return <ProductCard {...props} />;
  return <SneakerCard product={props.product} ctx={props.ctx} sizes={props.imageSizes} className={cn("h-full", props.className)} />;
}

export const components: TemplateComponents = { Layout, Home, ProductCard: ShopCard };
