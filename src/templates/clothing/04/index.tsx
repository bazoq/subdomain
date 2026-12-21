/**
 * clothing-04 "Khaadi Lane" (#304) — Modern heritage, block-print inspired.
 * Brief: indigo header band with a mustard underline on the active nav item, logo left and a GET /shop?q=
 * search beside it; asymmetric bento hero (headline card on cream, two stacked product images, a small
 * block-print pattern tile); every section eyebrow sits inside a small mustard chip; collections as a
 * four-tile bento grid; geometric CSS pattern backgrounds and an indigo footer.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Search, Shirt } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { gridSizes } from "@/lib/responsive-image";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, GalleryBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock, sectionData } from "@/modules/shared/ui";
import type { HeadingData, LinkData } from "@/modules/shared/ui/section-types";
import { CartButton, CartDrawer, EcommerceProviders, ProductGrid, sui } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";
import { getGallery, getTestimonials } from "@/modules/shared/queries";
import type { ProductDTO } from "@/modules/ecommerce/types";

/* ---------- ecommerce pack section shapes ---------- */
type CollectionItem = { title: LocalizedString; subtitle?: LocalizedString; image?: string; href: string };
type CollectionsData = HeadingData & { items?: CollectionItem[] };
type FeaturedData = HeadingData & { mode?: string; count?: number; cta?: LinkData };
type BannerData = HeadingData & { text?: LocalizedString; image?: string; cta?: LinkData; align?: string };

async function loadProducts(ctx: SiteContext, d: FeaturedData): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Number(d.count) || 8));
  let items: ProductDTO[];
  if (d.mode === "newest") items = (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  else {
    items = await getFeaturedProducts(ctx.tenant.id, take);
    // a shop with only a few flagged products left a half-empty 4-column row: top up with the rest of the catalogue
    if (items.length < take) {
      const seen = new Set(items.map((p) => p.id));
      const more = (await getProducts(ctx.tenant.id, { sort: "featured", take })).items.filter((p) => !seen.has(p.id));
      items = [...items, ...more].slice(0, take);
    }
  }
  // keep full rows of the 4-column desktop grid (2 columns below lg)
  return items.length > 4 ? items.slice(0, items.length - (items.length % 4)) : items;
}

/** indigo chrome: remap the "dark" surface onto the indigo primary for header/footer/stat bands */
const INDIGO = { "--t-dark": "var(--t-primary)", "--t-dark-fg": "var(--t-primary-fg)" } as React.CSSProperties;
/** every section eyebrow becomes a small mustard chip */
/** (the unlayered .t-eyebrow colour beat the chip text colour, hence the `!`) */
const CHIP = "rtl:[&_.t-eyebrow]:mb-3.5 [&_.t-eyebrow]:inline-block [&_.t-eyebrow]:bg-t-accent [&_.t-eyebrow]:px-2.5 [&_.t-eyebrow]:py-1 [&_.t-eyebrow]:text-t-accent-fg!";
/** the template's own chips (hero, collections, products, banner): like the shared .t-eyebrow, Urdu drops the
    letter-spacing (it breaks Nastaliq joining) and the uppercase, and gets a readable size */
const LOCAL_CHIP = "inline-block bg-t-accent px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-t-accent-fg rtl:text-sm rtl:normal-case rtl:tracking-normal";
/** block-print inspired geometry, tokens only */
const PATTERN: React.CSSProperties = {
  backgroundImage: [
    "repeating-linear-gradient(45deg, color-mix(in srgb, var(--t-primary) 14%, transparent) 0 6px, transparent 6px 14px)",
    "repeating-linear-gradient(-45deg, color-mix(in srgb, var(--t-accent) 18%, transparent) 0 6px, transparent 6px 14px)",
  ].join(","),
};
/* responsive photo widths (`sizes`): without them phones downloaded the 1200–1600px desktop files (11–85x the pixels
   of the box) */
/** hero lead photo: one of the 3 bento columns from lg, full width below */
const HERO_SIZES = gridSizes({ base: 1, lg: 3, gap: 12, gapSm: 12 });
/** hero second photo: half a bento column from lg, half the width below */
const HERO_SMALL_SIZES = gridSizes({ base: 2, lg: 6, gap: 12, gapSm: 12 });
/** banner photo: one half of the split from lg, full width below */
const BANNER_SIZES = gridSizes({ base: 1, lg: 2, gap: 0, gapSm: 0 });

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      {/* Marcellus ships one weight: block the browser's smeared faux-bold on font-bold headings */}
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg [font-synthesis:none]">
        <AnnouncementBar ctx={ctx} variant="accent" />
        <div className="contents" style={INDIGO}>
          {/* the desktop nav only shows at lg and the light mobile drawer only below it: the lg: scope keeps the
              white active-link colour off the cream drawer, where the current page was invisible */}
          <SiteHeader
            ctx={ctx}
            variant="dark"
            cta={null}
            className="lg:[&_nav_a]:rounded-none lg:[&_nav_a]:border-b-2 lg:[&_nav_a]:border-transparent lg:[&_nav_a]:text-sm lg:[&_nav_a]:uppercase lg:[&_nav_a]:tracking-[0.12em] lg:[&_nav_a:hover]:bg-transparent lg:[&_nav_a:hover]:border-t-accent/50 lg:[&_nav_a[aria-current=page]]:border-t-accent lg:[&_nav_a[aria-current=page]]:text-t-dark-fg lg:[&_nav_a[aria-current=page]]:bg-transparent lg:[&_nav_a[aria-current=page]]:no-underline"
            rightSlot={
              <>
                {/* named landmark: /shop has its own (unnamed) search form, and two unnamed search landmarks on one
                    page are indistinguishable for screen-reader users (axe landmark-unique) */}
                <form action="/shop" method="get" role="search" aria-label={t(ui.search, ctx.lang)} className="relative hidden items-center md:flex">
                  <label htmlFor="khaadi-q" className="sr-only">
                    {t(ui.search, ctx.lang)}
                  </label>
                  <input id="khaadi-q" name="q" type="search" placeholder={t(sui.searchPlaceholder, ctx.lang)} className="h-10 w-48 border border-t-dark-fg/30 bg-t-dark-fg/10 ps-9 text-sm text-t-dark-fg placeholder:text-t-dark-fg/60 focus:outline-none focus:ring-2 focus:ring-t-accent lg:w-64" />
                  <Search className="pointer-events-none absolute start-3 size-4 text-t-dark-fg/70" aria-hidden="true" />
                </form>
                {/* phones hide the inline search: an icon link to the shop, which has the full search field (not below 360px,
                    where it squeezed the logo to "Khaadi L…") */}
                <Link href="/shop" aria-label={t(ui.search, ctx.lang)} className="inline-flex size-10 items-center justify-center hover:bg-t-dark-fg/10 max-[359px]:hidden md:hidden">
                  <Search className="size-5" aria-hidden="true" />
                </Link>
                <CartButton ctx={lc} mode="drawer" className="rounded-none hover:bg-t-dark-fg/10 [&>span]:rounded-none [&>span]:bg-t-accent [&>span]:text-t-accent-fg" />
              </>
            }
          />
        </div>
        {/* the brand carries onto inner pages too: indigo page titles and mustard eyebrow chips (contact FAQ, PDP
            category), like the home sections */}
        <main id="main" className={cn("flex-1 [&_h1]:text-t-primary", CHIP)}>
          {children}
        </main>
        <div className="contents" style={INDIGO}>
          {/* lightened mustard: the plain accent on indigo was ~3.5:1 for small heading text */}
          <SiteFooter ctx={ctx} variant="dark" className="border-t-4 border-t-accent [&_h3]:text-[color-mix(in_srgb,var(--t-accent)_70%,white)]" />
        </div>
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: asymmetric bento ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const pics = [h.image, ...(h.slides ?? [])].filter((s): s is string => Boolean(s));
  // an emptied badge ({ en: "" }) is still an object: drop it instead of rendering an empty item
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="bg-t-bg py-6 sm:py-10">
      <Container>
        {/* images sit absolutely inside their tiles, so their natural height cannot stretch the bento rows */}
        <div className="grid gap-3 lg:min-h-[36rem] lg:grid-cols-3 lg:grid-rows-2">
          {/* phones: tighter spacing, so the first screen shows the headline, both buttons and the lead photo (the
              card alone filled it before) */}
          <div className="t-fade-up flex flex-col justify-center bg-t-muted p-6 sm:p-12 lg:col-span-2 lg:row-span-2">
            {t(h.eyebrow, lang) ? <span className={cn(LOCAL_CHIP, "self-start")}>{t(h.eyebrow, lang)}</span> : null}
            <h1 className="font-heading mt-4 text-balance text-4xl leading-[1.08] tracking-tight rtl:tracking-normal text-t-primary sm:mt-6 sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-t-muted-fg rtl:leading-8 sm:mt-5 sm:text-lg sm:leading-8">{t(h.subtitle, lang)}</p>
            <div className="mt-6 flex flex-wrap gap-3 sm:mt-8">
              <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary px-7" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
              <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline px-7 text-t-primary" />
            </div>
            {badges.length ? (
              <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-2 border-t border-t-border pt-4 sm:mt-10 sm:pt-5">
                {badges.map((b, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-t-muted-fg">
                    <Icon name={b.icon} className="size-4 text-t-accent" aria-hidden="true" /> <bdi>{b.label}</bdi>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="relative aspect-[4/3] overflow-hidden sm:aspect-[16/9] lg:aspect-auto">
            <Img src={pics[0]} alt="" priority sizes={HERO_SIZES} className="absolute inset-0 h-full w-full object-cover" fallback={<Shirt className="size-12 text-t-primary/30" />} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="relative aspect-square overflow-hidden sm:aspect-[4/3] lg:aspect-auto">
              <Img src={pics[1] ?? pics[0]} alt="" sizes={HERO_SMALL_SIZES} className="absolute inset-0 h-full w-full object-cover" fallback={<Shirt className="size-10 text-t-primary/30" />} />
            </div>
            <div className="relative aspect-square w-full bg-t-muted sm:aspect-[4/3] lg:aspect-auto" aria-hidden="true">
              <div className="absolute inset-0" style={PATTERN} />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Collections: 4-tile bento ---------- */
/** bento spans per tile count (columns taken in the 2-column phone grid and in the 4-column grid from sm): 3 tiles
    no longer leave a hole, and phones get no orphan tile */
function tileSpans(i: number, n: number): { phone: 1 | 2; sm: 1 | 2 } {
  if (n === 4) return i === 0 || i === 3 ? { phone: 2, sm: 2 } : { phone: 1, sm: 1 };
  if (n === 3) return i === 0 ? { phone: 2, sm: 2 } : { phone: 1, sm: 2 };
  // other counts: a big lead tile, and an odd trailing tile spans the phone row
  return i === 0 || (i === n - 1 && i % 2 === 1) ? { phone: 2, sm: 2 } : { phone: 1, sm: 1 };
}

function tileSpan(i: number, n: number) {
  const s = tileSpans(i, n);
  return cn(s.phone === 2 && "col-span-2", s.phone === 1 && s.sm === 2 && "sm:col-span-2", i === 0 && "sm:row-span-2");
}

/** the tile photo's rendered width (gap-3 in both grids) */
function tileSizes(i: number, n: number) {
  const s = tileSpans(i, n);
  return gridSizes({ base: s.phone === 2 ? 1 : 2, sm: s.sm === 2 ? 2 : 4, gap: 12, gapSm: 12 });
}

function Collections({ ctx }: TemplatePageProps) {
  const d = sectionData<CollectionsData>(ctx, collectionsSection);
  const items = d?.items ?? [];
  if (!d || !items.length) return null;
  return (
    <section id="collections" className="py-16 sm:py-20">
      <Container>
        <div className="mb-8">
          {t(d.eyebrow, ctx.lang) ? <span className={LOCAL_CHIP}>{t(d.eyebrow, ctx.lang)}</span> : null}
          <h2 className="font-heading mt-3 text-3xl tracking-tight text-t-primary sm:text-4xl rtl:mt-5 rtl:tracking-normal">{t(d.title, ctx.lang)}</h2>
        </div>
        <ul className="grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[12rem] sm:grid-cols-4">
          {items.map((c, i) => (
            <li key={i} className={tileSpan(i, items.length)}>
              <Link href={c.href || "/shop"} className="group relative flex h-full items-end overflow-hidden bg-t-primary p-4">
                <Img src={c.image} alt="" sizes={tileSizes(i, items.length)} className="absolute inset-0 h-full w-full object-cover opacity-70 transition duration-500 group-hover:scale-105 group-hover:opacity-90" fallback={<span />} />
                <span className="absolute inset-0 bg-gradient-to-t from-t-secondary/90 via-t-secondary/35 to-transparent" aria-hidden="true" />
                <span className="relative text-t-secondary-fg">
                  {t(c.subtitle, ctx.lang) ? <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[color-mix(in_srgb,var(--t-accent)_65%,white)] [text-shadow:0_1px_2px_rgb(0_0_0/0.6)] rtl:text-xs rtl:normal-case rtl:tracking-normal">{t(c.subtitle, ctx.lang)}</span> : null}
                  <span className="font-heading mt-1 block text-lg leading-tight sm:text-2xl rtl:mt-3 rtl:leading-[1.6]">{t(c.title, ctx.lang)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured products ---------- */
async function Products({ ctx }: TemplatePageProps) {
  const d = sectionData<FeaturedData>(ctx, featuredProductsSection);
  if (!d) return null;
  const products = await loadProducts(ctx, d);
  if (!products.length) return null;
  return (
    <section id="featured" className="relative border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container className="relative">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            {t(d.eyebrow, ctx.lang) ? <span className={LOCAL_CHIP}>{t(d.eyebrow, ctx.lang)}</span> : null}
            <h2 className="font-heading mt-3 text-3xl tracking-tight text-t-primary sm:text-4xl rtl:mt-5 rtl:tracking-normal">{t(d.title, ctx.lang)}</h2>
          </div>
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-outline px-5 py-2 text-sm text-t-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
        <ProductGrid products={products} ctx={ctx} columns={4} showQuickAdd hideFeaturedBadge={d.mode !== "newest"} className="sm:grid-cols-2 lg:grid-cols-4 [&_article]:rounded-none! [&_article]:bg-t-card" />
      </Container>
    </section>
  );
}

/* ---------- Banner: split with pattern edge ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = sectionData<BannerData>(ctx, bannerSection);
  if (!d) return null;
  const title = t(d.title, ctx.lang);
  if (!title) return null;
  return (
    <section id="banner" className="py-16 sm:py-20">
      <Container>
        <div className={cn("grid items-stretch lg:grid-cols-2", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          <div className="relative flex flex-col items-start justify-center bg-t-primary p-8 text-t-primary-fg sm:p-12 lg:min-h-[26rem]">
            <div className="absolute inset-y-0 end-0 w-6 opacity-40" style={PATTERN} aria-hidden="true" />
            {t(d.eyebrow, ctx.lang) ? <span className={LOCAL_CHIP}>{t(d.eyebrow, ctx.lang)}</span> : null}
            <h2 className="font-heading mt-5 text-3xl leading-tight sm:text-4xl">{title}</h2>
            <p className="mt-4 max-w-md text-base text-t-primary-fg/80">{t(d.text, ctx.lang)}</p>
            <div className="mt-7">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn bg-t-accent px-7 text-t-accent-fg hover:opacity-90" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          {/* absolute image: its natural height stretched the banner to ~700px with the copy stuck at the top */}
          <div className="relative aspect-[4/3] overflow-hidden lg:aspect-auto">
            <Img src={d.image} alt="" sizes={BANNER_SIZES} className="absolute inset-0 h-full w-full object-cover" fallback={<Shirt className="size-14 text-t-primary/30" />} />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Lookbook: full rows of the 4-column gallery ---------- */
async function Lookbook({ ctx }: TemplatePageProps) {
  const album = (ctx.sections.gallery?.data as { album?: string } | undefined)?.album || "general";
  // the clothing pack asks for album "lookbook", but the photos may live in another album: fall back to every album
  let use = album;
  let rows = await getGallery(ctx.tenant.id, album, 8);
  if (!rows.length) {
    use = "all";
    rows = await getGallery(ctx.tenant.id, "all", 8);
  }
  if (!rows.length) return null;
  const take = rows.length >= 4 ? rows.length - (rows.length % 4) : rows.length;
  return <GalleryBlock ctx={ctx} album={use} take={take} variant="grid" columns={4} className="[&_h2]:text-t-primary [&_button[aria-haspopup]]:rounded-none" />;
}

/* ---------- Reviews: no orphan cards ---------- */
async function Reviews({ ctx }: TemplatePageProps) {
  const n = (await getTestimonials(ctx.tenant.id, 6)).length;
  if (!n) return null;
  // 6 = two rows of 3; 4-5 = one row of 4 (2x2 on tablets); fewer = as many as there are
  const take = n >= 6 ? 6 : n >= 4 ? 4 : n;
  return <TestimonialsBlock ctx={ctx} variant="grid" take={take} columns={take === 4 ? 4 : 3} className="bg-t-muted [&_.t-card]:rounded-none! [&_h2]:text-t-primary" />;
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        promo: () => <PromoStrip ctx={ctx} className="[&_span]:rounded-none" />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="[&_li]:rounded-none! [&_span]:rounded-none [&_h2]:text-t-primary" />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="bg-t-muted [&_h2]:text-t-primary [&_img]:rounded-none" />,
        gallery: () => <Lookbook ctx={ctx} />,
        stats: () => (
          <div className="contents" style={INDIGO}>
            {/* divide-x: no stray divider at the end of each 2-column phone row, and no double flip in RTL */}
            <StatsBlock ctx={ctx} variant="row" light className="py-16 max-lg:[&_dl>div:nth-child(even)]:border-e-0 rtl:[&_dl>div]:[--tw-divide-x-reverse:0]" />
          </div>
        ),
        testimonials: () => <Reviews ctx={ctx} />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className="[&_h2]:text-t-primary" />,
        cta: () => (
          <div className="contents" style={INDIGO}>
            {/* indigo wash instead of the neutral grey one, so the closing band matches the header, stats and footer */}
            <CtaBlock ctx={ctx} variant="banner" overlayClassName="bg-t-primary/85" />
          </div>
        ),
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
