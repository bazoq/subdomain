/**
 * gifts-03 "Little Things" (#503) — Minimal, cute stationery & keepsakes.
 * Brief: slim lilac header with a rounded logo mark, minimal nav and a heart-icon cart; centered hero with a big
 * rounded headline and a 6-image product mosaic below; "Personalise it" numbered step strip; product cards with a
 * dashed hover border; tidy 4-col grids, pastel lilac bands and hand-drawn (wavy) underlines on headings.
 */
import * as React from "react";
import { ArrowRight, Heart, Sparkles } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { aboutSection, featuresSection, gallerySection, heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, GalleryBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock, sectionData } from "@/modules/shared/ui";
import type { FeaturesData } from "@/modules/shared/ui/section-types";
import { CartButton, CartDrawer, EcommerceProviders, ProductGrid, type ProductDTO } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";
import { getGallery } from "@/modules/shared/queries";
import { gridSizes } from "@/lib/responsive-image";

/* hand-drawn underline for headings (applied to h1/h2 via arbitrary variants) */
const WAVY = "underline decoration-wavy decoration-t-accent decoration-[3px] underline-offset-8";
// rtl: Nastaliq ascenders reached into the eyebrow line above, so Urdu headings get extra top margin and line height
const WAVY_H2 = "[&_h2]:underline [&_h2]:decoration-wavy [&_h2]:decoration-t-accent [&_h2]:decoration-[3px] [&_h2]:underline-offset-8 rtl:[&_h2]:mt-6 rtl:[&_h2]:leading-[1.7]";

// every home CTA in this template is a pill; the shared About / CTA blocks render the theme-radius .t-btn
const PILL_BTN = "[&_.t-btn]:rounded-full";
// centered About: the 3 highlights sat in equal grid cells, so a long one wrapped ("Hand-packed with your / message")
// beside a wide gap. Size them to their content in one centred row; on phones keep a left-aligned list, centred as a block.
const ABOUT_HIGHLIGHTS = "[&_ul]:mx-auto [&_ul]:w-fit [&_li]:text-start sm:[&_ul]:flex sm:[&_ul]:w-auto sm:[&_ul]:flex-wrap sm:[&_ul]:justify-center sm:[&_ul]:gap-x-6 sm:[&_ul]:gap-y-3";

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

/* the same photo often comes back with different size params (?w=800 / ?w=1600): compare without the query */
const imgKey = (src: string) => src.replace(/[?#].*$/, "");

/** one hero mosaic tile: a product photo links to the product (its name is the alt text); the hero photo does not */
type HeroTile = { src: string; href?: string; name?: string };

/** Photos the collection tiles, About and gallery further down show, so the hero mosaic does not repeat one. */
async function photosShownBelow(ctx: SiteContext): Promise<string[]> {
  const out: string[] = [];
  for (const it of section(ctx, collectionsSection)?.items ?? []) if (it.image) out.push(it.image);
  const about = section(ctx, aboutSection);
  if (about?.image) out.push(about.image);
  const gallery = section(ctx, gallerySection);
  if (gallery) {
    // the same album fallback and arguments as GalleryBlock (take 12), so React cache() serves its query
    const album = gallery.album ?? "general";
    let rows = await getGallery(ctx.tenant.id, album, 12);
    if (!rows.length && album !== "all") rows = await getGallery(ctx.tenant.id, "all", 12);
    for (const r of rows) out.push(r.imageUrl);
  }
  return out;
}

/* `sizes` for the CDN srcset (the Unsplash photos are stored 800–1600px wide; the hero tiles render at ~200px) */
// hero mosaic: 3 columns (gap-3), 6 from sm (gap-4); the dashed 2px border takes 4px of each tile
const HERO_TILE_SIZES = gridSizes({ base: 3, sm: 6, gap: 12, gapSm: 16, inset: 4 });
// banner photo: one column, two from lg (gap-8) inside the dashed card (2px border + p-4 / lg:p-6)
const BANNER_SIZES = gridSizes({ base: 1, lg: 2, gap: 32, gapSm: 32, inset: 26 });
// collection cards: p-3 + 2px border = 28px of each cell is not photo; gap-4 / sm:gap-6. The wide odd last card
// spans both phone columns. Mirrors the column logic in Collections.
function collectionSizes(n: number, wide: boolean): string {
  const g = { gap: 16, gapSm: 24, inset: 28 };
  const base = wide ? 1 : 2;
  if (n === 3 || n === 6) return gridSizes({ base, sm: 3, ...g, maxWidth: n === 3 ? 1088 : undefined }); // lg:max-w-5xl
  if (n === 2) return "(min-width: 1024px) 344px, calc(50vw - 52px)"; // lg:max-w-3xl
  if (n === 1) return "(min-width: 1024px) 356px, calc(100vw - 60px)"; // lg:max-w-sm
  return gridSizes({ base, lg: 4, ...g });
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="primary" />
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={null}
          // Opaque muted bar. Bar/logo overrides target only .t-container so they never reach the #mobile-nav drawer; nav-link
          // styling is lg-only (the drawer is lg:hidden) and keeps the active page highlighted.
          // The logo mark and the active/hover nav pills are white (card) pills with the AA primary ink: primary text on a
          // primary/10 tint over the lilac bar was 4.38:1 (axe color-contrast on every page).
          className="border-b-0 bg-t-muted [&>.t-container]:h-14 lg:[&>.t-container]:h-16 [&>.t-container>a]:rounded-full [&>.t-container>a]:bg-t-card [&>.t-container>a]:px-4 [&>.t-container>a]:py-1.5 [&>.t-container>a]:shadow-sm [&>.t-container>a>span]:text-lg [&>.t-container>a>span]:text-t-primary-ink lg:[&_nav_a]:rounded-full lg:[&_nav_a]:text-t-muted-fg lg:[&_nav_a:hover]:bg-t-card lg:[&_nav_a:hover]:text-t-primary-ink lg:[&_nav_a[aria-current=page]]:bg-t-card lg:[&_nav_a[aria-current=page]]:text-t-primary-ink lg:[&_nav_a[aria-current=page]]:shadow-sm"
          rightSlot={
            <span className="relative inline-flex">
              <CartButton ctx={lc} mode="drawer" className="hover:bg-t-primary/10 [&>svg]:opacity-0" />
              <Heart className="pointer-events-none absolute left-1/2 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 text-t-primary" aria-hidden="true" />
            </span>
          }
        />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="light" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: centered headline + 6-tile mosaic ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // The brief's "product mosaic": the hero photo, then one photo per product, each tile linking to its product.
  // Products of the lead collection come first (the first collection tile links to /shop/c/<slug>; on the demo that is
  // "Personalised", the mugs, frames and necklaces the headline names), then the rest of the catalogue. Products the
  // featured grid below shows (both card photos are in its markup) and photos of the collection tiles, About and gallery
  // are skipped, so nothing appears twice on the page; the hero slides and then the grid's products only fill a small
  // catalogue.
  // Before, the pack's four flower/gift-box slides filled the mosaic, a chocolate box repeated the grid's card and
  // nothing in it was clickable.
  const tiles: HeroTile[] = [];
  const collections = section(ctx, collectionsSection);
  const seen = new Set<string>((await photosShownBelow(ctx)).map(imgKey));
  const fresh = (src?: string): src is string => !!src && !seen.has(imgKey(src));
  const add = (src: string | undefined, product?: ProductDTO) => {
    if (!fresh(src) || tiles.length >= 6) return;
    seen.add(imgKey(src));
    tiles.push(product ? { src, href: `/shop/${product.slug}`, name: t(product.name, lang) } : { src });
  };
  // the owner's hero photo always leads (it is the LCP image), even when the gallery also has it
  if (h.image) seen.delete(imgKey(h.image));
  add(h.image);
  const leadMatch = /^\/shop\/c\/([^/?#]+)/.exec(collections?.items[0]?.href ?? "");
  const lead = leadMatch ? decodeURIComponent(leadMatch[1]) : null;
  const grid = section(ctx, featuredProductsSection);
  const [catalogue, gridItems] = await Promise.all([
    getProducts(ctx.tenant.id, { sort: "featured", take: 24 }).then((r) => r.items),
    grid ? loadProducts(ctx, grid.mode, grid.count) : [],
  ]);
  const leadItems = lead ? catalogue.filter((p) => p.category?.slug === lead) : [];
  const inGrid = new Set(gridItems.map((p) => p.id));
  const used = new Set<string>();
  const addProducts = (list: ProductDTO[]) => {
    for (const p of list) {
      if (used.has(p.id)) continue;
      used.add(p.id);
      add(p.images.find(fresh), p);
    }
  };
  addProducts([...leadItems, ...catalogue].filter((p) => !inGrid.has(p.id)));
  for (const src of h.slides ?? []) add(src);
  addProducts(gridItems);
  while (tiles.length < 6) tiles.push({ src: "" });
  const tilt = ["rotate-1", "-rotate-2", "rotate-2", "-rotate-1", "rotate-1", "-rotate-2"];
  const tileImg = "aspect-square w-full rounded-[var(--t-radius)] border-2 border-dashed border-t-border object-cover";
  return (
    <section className="bg-t-bg py-14 sm:py-20">
      <Container className="text-center">
        {t(h.eyebrow, lang) ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-t-accent/30 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-t-fg rtl:tracking-normal">
            <Sparkles className="size-4 text-t-primary" aria-hidden="true" /> {t(h.eyebrow, lang)}
          </span>
        ) : null}
        <h1 className={cn("font-heading mx-auto mt-6 max-w-3xl text-4xl font-bold leading-[1.1] text-balance text-t-fg sm:text-5xl lg:text-6xl rtl:mt-8 rtl:max-w-4xl rtl:leading-[1.6]", WAVY)}>{t(h.title, lang)}</h1>
        <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-pretty text-t-muted-fg rtl:leading-9">{t(h.subtitle, lang)}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary rounded-full" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
          <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline rounded-full text-t-primary" />
        </div>
        <ul className="mt-14 grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-4">
          {tiles.map((tile, i) => {
            const img = (
              <Img src={tile.src} alt={tile.name ?? ""} priority={i === 0} sizes={HERO_TILE_SIZES} crop={1} className={cn(tileImg, tile.href && "group-hover:border-t-primary")} fallback={<Heart className="size-8 text-t-primary/40" />} />
            );
            return (
              <li key={i} className={cn("transition", tile.href && "hover:rotate-0 hover:scale-105 focus-within:rotate-0", tilt[i])}>
                {tile.href ? (
                  <SmartLink href={tile.href} ctx={ctx} title={tile.name} className="group block rounded-[var(--t-radius)]">
                    {img}
                  </SmartLink>
                ) : (
                  img
                )}
              </li>
            );
          })}
        </ul>
        {h.badges?.length ? (
          <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2">
            {h.badges.map((b, i) => (
              <li key={i} className="flex items-center gap-2 text-sm font-medium text-t-muted-fg">
                <span className="text-t-primary [&_svg]:size-4">
                  <Icon name={b.icon} />
                </span>
                {badgeLabel(b.text, lang)}
              </li>
            ))}
          </ul>
        ) : null}
      </Container>
    </section>
  );
}

/* ---------- Collections: tidy grid ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  const n = d.items.length;
  // columns follow the item count so 3 (or 2) collections never leave an empty slot in a 4-col grid
  // 3 / 6 items use 3 columns from tablet up (a 2-col tablet grid left a huge full-width last card); 3 stay compact on desktop
  const threes = n === 3 || n === 6;
  const cols = n === 1 ? "lg:grid-cols-1 lg:max-w-sm" : n === 2 ? "lg:grid-cols-2 lg:max-w-3xl" : threes ? cn("sm:grid-cols-3", n === 3 && "lg:max-w-5xl") : "lg:grid-cols-4";
  return (
    <section id="collections" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} className={WAVY_H2} />
        <ul className={cn("mx-auto grid grid-cols-2 gap-4 sm:gap-6", cols)}>
          {d.items.map((it, i) => {
            const sub = t(it.subtitle, lang);
            // an odd last card spans the full mobile row instead of sitting alone next to an empty cell
            const wide = n % 2 === 1 && i === n - 1;
            return (
              <li key={i} className={cn(wide && (threes ? "col-span-2 sm:col-span-1" : "col-span-2 lg:col-span-1"))}>
                <SmartLink href={it.href || "/shop"} ctx={ctx} className="group block rounded-[var(--t-radius)] border-2 border-dashed border-t-border bg-t-card p-3 transition hover:border-t-primary">
                  <Img src={it.image} alt="" sizes={collectionSizes(n, wide)} crop={wide ? undefined : 1} className={cn("w-full rounded-[var(--t-radius)] object-cover", wide ? (threes ? "aspect-[2/1] sm:aspect-square" : "aspect-[2/1] lg:aspect-square") : "aspect-square")} fallback={<Sparkles className="size-10 text-t-primary/40" />} />
                  <h3 className="font-heading mt-3 text-lg font-semibold text-t-fg group-hover:text-t-primary">{t(it.title, lang)}</h3>
                  {sub ? <p className="text-sm text-t-muted-fg">{sub}</p> : null}
                </SmartLink>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured products: dashed hover border ---------- */
async function Products({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredProductsSection);
  if (!d) return null;
  const products = await loadProducts(ctx, d.mode, d.count);
  if (!products.length) return null;
  return (
    <section id="products" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} className={WAVY_H2} />
        {/* No column classes here: the shared grid already picks whole rows for the 4/8/12/16 products the loader returns
            (8 → 2 columns on tablets, 4 on desktop) and sizes the card photos from the same counts; a local
            sm:grid-cols-2 made it size them for 3 columns. The "Featured" badge would only repeat the section title. */}
        <ProductGrid products={products} ctx={ctx} showQuickAdd columns={4} hideFeaturedBadge className="[&_article]:border-2 [&_article]:transition [&_article:hover]:border-dashed [&_article:hover]:border-t-primary [&_article:hover]:shadow-none" />
        <div className="mt-10 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary rounded-full" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- "Personalise it" step strip (features section) ---------- */
function StepStrip({ ctx }: TemplatePageProps) {
  const d = sectionData<FeaturesData>(ctx, featuresSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  const n = d.items.length;
  const cols = { 1: "lg:grid-cols-1", 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" }[Math.min(4, n) as 1 | 2 | 3 | 4];
  return (
    <section id="features" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={lang} className={WAVY_H2} />
        {/* the dashed connector sits beside the <ol> (an <ol> may only contain <li>) */}
        <div className="relative">
          {n > 1 ? <div className="absolute inset-x-[12%] top-7 hidden border-t-2 border-dashed border-t-primary/40 lg:block" aria-hidden="true" /> : null}
          <ol className={cn("relative grid gap-x-4 gap-y-10 sm:gap-x-8", n === 1 ? "grid-cols-1" : "grid-cols-2", cols)}>
            {d.items.map((it, i) => (
              // an odd last step spans the 2-column phone/tablet row instead of leaving an empty cell
              <li key={i} className={cn("relative text-center", n > 1 && n % 2 === 1 && i === n - 1 && "col-span-2 lg:col-span-1")}>
                <span className="font-heading relative mx-auto flex size-14 items-center justify-center rounded-full bg-t-primary text-xl font-bold text-t-primary-fg ring-8 ring-t-muted">{i + 1}</span>
                <span className="mx-auto mt-4 flex size-12 items-center justify-center rounded-[var(--t-radius)] bg-t-card text-t-primary shadow-sm [&_svg]:size-6">
                  <Icon name={it.icon} />
                </span>
                <h3 className="font-heading mt-3 text-base font-bold text-balance sm:text-lg rtl:leading-[1.8]">{t(it.title, lang)}</h3>
                <p className="mt-1 text-sm text-pretty text-t-muted-fg rtl:mt-2 rtl:leading-[1.9]">{t(it.text, lang)}</p>
              </li>
            ))}
          </ol>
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
        <div className={cn("grid items-center gap-8 rounded-[var(--t-radius)] border-2 border-dashed border-t-primary/40 bg-t-card p-4 lg:grid-cols-2 lg:p-6", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          <div className="p-4 sm:p-8">
            {t(d.eyebrow, lang) ? <span className="t-eyebrow block">{t(d.eyebrow, lang)}</span> : null}
            <h2 className={cn("font-heading mt-2 text-3xl font-bold text-balance sm:text-4xl rtl:mt-6 rtl:leading-[1.7]", WAVY)}>{title}</h2>
            <p className="mt-5 max-w-lg text-t-muted-fg rtl:leading-loose">{t(d.text, lang)}</p>
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary rounded-full" />
            </div>
          </div>
          <Img src={d.image} alt="" sizes={BANNER_SIZES} crop={4 / 3} className="aspect-[4/3] w-full rounded-[var(--t-radius)] object-cover" fallback={<Heart className="size-16 text-t-primary/30" />} />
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
        promo: () => <PromoStrip ctx={ctx} />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => <StepStrip ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="centered" className={cn("[&_img]:aspect-[16/9] lg:[&_img]:aspect-[2/1]", ABOUT_HIGHLIGHTS, PILL_BTN, WAVY_H2)} />,
        gallery: () => <GalleryBlock ctx={ctx} variant="grid" columns={4} className={cn("bg-t-muted", WAVY_H2)} />,
        stats: () => <StatsBlock ctx={ctx} variant="cards" className="bg-t-bg" />,
        // grid, not masonry: 3 reviews in CSS columns left uneven card bottoms at lg and a 2 + 1 stack with an empty
        // left cell at sm; the grid gives equal-height cards and centres the odd tablet card (orphanFreeGrid)
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={3} take={3} className={cn("bg-t-muted", WAVY_H2)} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className={WAVY_H2} />,
        cta: () => <CtaBlock ctx={ctx} variant="card" className={PILL_BTN} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
