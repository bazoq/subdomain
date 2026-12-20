/**
 * clothing-01 "Zarnish" (#301) — Luxury lawn & pret, editorial fashion.
 * Brief: minimal header with a tiny uppercase nav, centred serif logotype and icons right that hides on
 * scroll down and returns on scroll up; full-screen image slider hero (hero.slides) with vertical eyebrow
 * text, the headline bottom-left and a thin outline CTA; collections as two tall side-by-side panels with
 * hover zoom; lookbook masonry from the gallery; black/white with gold accents, square corners, uppercase
 * letter-spaced labels and editorial spacing.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Shirt } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Img, SectionHeading, WhatsAppFloat } from "@/templates/ui";
import { ls, t, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, GalleryGrid, PromoStrip, SiteFooter, StatsBlock, TestimonialsBlock, sectionData, type GalleryImage } from "@/modules/shared/ui";
import type { HeadingData, LinkData } from "@/modules/shared/ui/section-types";
import { CartDrawer, EcommerceProviders, ProductCard, ProductGrid, type ProductCardProps } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";
import { getGallery } from "@/modules/shared/queries";
import type { ProductDTO } from "@/modules/ecommerce/types";
import { EditorialHeader, SlideDots } from "./islands";
import { headerCtx } from "@/templates/client-ctx";

const SLIDE = ls("Slide", "سلائیڈ");
const CAROUSEL = ls("Carousel", "سلائیڈ شو");
const EXPLORE = ls("Explore", "ابھی دیکھیں");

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
    // a shop with only a few flagged products would leave a half-empty row: top up with the rest of the catalogue
    if (items.length < take) {
      const seen = new Set(items.map((p) => p.id));
      const more = (await getProducts(ctx.tenant.id, { sort: "featured", take })).items.filter((p) => !seen.has(p.id));
      items = [...items, ...more].slice(0, take);
    }
  }
  // keep full rows of the 4-column desktop grid (2 columns below lg)
  return items.length > 4 ? items.slice(0, items.length - (items.length % 4)) : items;
}

// 10px letter-spaced caps suit Latin only: Nastaliq needs a larger size and no tracking to stay legible
const LABEL = "text-[10px] font-semibold uppercase tracking-[0.3em] rtl:text-[13px] rtl:tracking-normal";
/** restyles shared-block buttons (.t-btn) as the thin letter-spaced labels used everywhere else */
const BTN_LABEL = "[&_.t-btn]:px-8 [&_.t-btn]:text-[10px] [&_.t-btn]:font-semibold [&_.t-btn]:uppercase [&_.t-btn]:tracking-[0.3em] rtl:[&_.t-btn]:text-[13px] rtl:[&_.t-btn]:tracking-normal";

/** PromoStrip restyle: the coupon chip gets square corners, the CTA becomes a gold letter-spaced label */
const PROMO_CTA = "[&_span]:rounded-none [&_a]:border-b [&_a]:border-t-accent [&_a]:pb-0.5 [&_a]:text-[10px] [&_a]:font-semibold [&_a]:uppercase [&_a]:tracking-[0.3em] [&_a]:text-t-accent [&_a]:no-underline [&_a:hover]:text-t-dark-fg rtl:[&_a]:text-[13px] rtl:[&_a]:tracking-normal";

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      {/* Cormorant defaults to old-style figures ("IO,OOO+", descending 3/4/9 in prices): use lining figures site-wide */}
      {/* the editorial label style (uppercase, tracked, medium weight) for every .t-btn, the shared shop/contact/404
          buttons included; 0.12em (was 0.16em) keeps "Proceed to checkout" on one line in the 390px cart.
          --z-gold: the gold accent deepened toward the ink for small text on light grounds (header hovers, slide
          numbers); the raw #c8a97e is 2.2:1 on white, this mix 5.3:1 (4.9:1 on the muted band) */}
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg lining-nums [--t-btn-case:uppercase] [--t-btn-tracking:0.12em] [--t-btn-weight:500] [--z-gold:color-mix(in_srgb,var(--t-accent)_55%,var(--t-fg))]">
        <AnnouncementBar ctx={ctx} variant="dark" />
        <EditorialHeader ctx={headerCtx(ctx)} />
        {/* social buttons are square through the shared --t-radius rule (radius none), so no override is needed here */}
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="dark" className="[&_h3]:tracking-[0.25em] [&_h3]:text-t-accent" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: full-screen scroll-snap slider ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const slides = [h.image, ...(h.slides ?? [])].filter((s): s is string => Boolean(s));
  const frames = slides.length ? slides.slice(0, 5) : [""];
  return (
    // WAI-ARIA carousel pattern: screen readers announce "carousel" and "slide 2 of 4" instead of four unlabeled blocks
    <section aria-label={t(h.title, lang)} aria-roledescription={frames.length > 1 ? t(CAROUSEL, lang) : undefined}>
      <div id="zarnish-slide" className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto scroll-smooth">
        {frames.map((src, i) => (
          <div key={i} id={`zarnish-slide-${i}`} data-slide={i} role={frames.length > 1 ? "group" : undefined} aria-roledescription={frames.length > 1 ? t(SLIDE, lang) : undefined} aria-label={frames.length > 1 ? `${i + 1} / ${frames.length}` : undefined} className="relative flex min-h-[calc(100vh-4rem)] w-full shrink-0 snap-center items-end bg-t-dark text-t-dark-fg lg:min-h-[calc(100vh-5rem)]">
            <Img src={src} alt="" priority={i === 0} className="absolute inset-0 h-full w-full object-cover" fallback={<Shirt className="size-24 opacity-20" />} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/25" aria-hidden="true" />
            {t(h.eyebrow, lang) ? (
              // physical side on purpose: logical insets resolve against the span's own vertical writing mode.
              // Latin only: Nastaliq set vertically turns sideways and is unreadable, so Urdu gets a horizontal eyebrow instead.
              // Not on phones either: the narrow slide is all model, and the label ran down her dress
              <span className={cn("absolute right-6 top-1/2 hidden -translate-y-1/2 [writing-mode:vertical-rl] text-t-accent sm:block rtl:hidden", LABEL)} aria-hidden={i > 0}>
                {t(h.eyebrow, lang)}
              </span>
            ) : null}
            <Container className="relative pb-16 sm:pb-24">
              <div className="max-w-2xl t-fade-up">
                {t(h.eyebrow, lang) ? <p className={cn("mb-3 text-t-accent [text-shadow:0_1px_10px_rgb(0_0_0/0.7)] sm:hidden rtl:block", LABEL, "rtl:text-[15px]")} aria-hidden={i > 0}>{t(h.eyebrow, lang)}</p> : null}
                {i === 0 ? (
                  <>
                    <h1 className="font-heading text-balance text-4xl font-light leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">{t(h.title, lang)}</h1>
                    <p className="mt-5 max-w-lg text-pretty text-sm leading-7 text-t-dark-fg/80 sm:text-base">{t(h.subtitle, lang)}</p>
                  </>
                ) : (
                  <p className="font-heading text-3xl font-light leading-tight tracking-tight sm:text-5xl rtl:leading-[1.6]">{t(h.subtitle, lang)}</p>
                )}
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                  <CtaButton value={h.primaryCta} ctx={ctx} className={cn("t-btn t-btn-outline border-t-dark-fg/60 px-8 text-t-dark-fg hover:bg-t-dark-fg hover:text-t-dark", LABEL)} />
                  <CtaButton value={h.secondaryCta} ctx={ctx} className={cn("inline-flex items-center gap-2 border-b border-t-accent pb-1 text-t-accent", LABEL)} />
                </div>
              </div>
            </Container>
          </div>
        ))}
      </div>
      {frames.length > 1 ? <SlideDots count={frames.length} trackId="zarnish-slide" label={t(SLIDE, lang)} className="border-b border-t-border py-4" /> : null}
    </section>
  );
}

/* ---------- Collections: two tall panels with hover zoom ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = sectionData<CollectionsData>(ctx, collectionsSection);
  if (!d?.items?.length) return null;
  return (
    <section id="collections" className="py-20 sm:py-28">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className="mb-10 [&_h2]:font-light [&_span]:tracking-[0.3em]" />
        <ul className="grid gap-4 sm:grid-cols-2">
          {d.items.map((c, i, all) => {
            // an odd last panel spans both columns as a wide banner instead of leaving half a row empty; its 21:9 crop
            // of a portrait photo is pulled up so the face stays in frame (a centred crop showed a headless torso)
            const wide = all.length > 1 && all.length % 2 === 1 && i === all.length - 1;
            return (
            <li key={i} className={cn(wide && "sm:col-span-2")}>
              <Link href={c.href || "/shop"} className={cn("group relative block aspect-[3/4] overflow-hidden bg-t-muted", wide && "sm:aspect-[21/9]")}>
                <Img src={c.image} alt="" className={cn("h-full w-full object-cover transition duration-700 group-hover:scale-110", wide && "sm:object-[center_20%]")} fallback={<Shirt className="size-12 opacity-25" />} />
                <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" aria-hidden="true" />
                <span className="absolute inset-x-0 bottom-0 p-7 text-white">
                  {t(c.subtitle, ctx.lang) ? <span className={cn("block text-t-accent", LABEL)}>{t(c.subtitle, ctx.lang)}</span> : null}
                  <span className="font-heading mt-2 block text-2xl font-light tracking-tight sm:text-4xl">{t(c.title, ctx.lang)}</span>
                  <span className={cn("mt-4 inline-flex items-center gap-2 border-b border-white/70 pb-1 transition-colors group-hover:border-t-accent", LABEL)}>
                    {t(EXPLORE, ctx.lang)}
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
                  </span>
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

/* ---------- Featured products: minimal editorial grid ---------- */
async function Products({ ctx }: TemplatePageProps) {
  const d = sectionData<FeaturedData>(ctx, featuredProductsSection);
  if (!d) return null;
  const products = await loadProducts(ctx, d);
  if (!products.length) return null;
  return (
    <section id="featured" className="border-y border-t-border py-20 sm:py-28">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} className="mb-12 [&_h2]:font-light [&_span]:tracking-[0.3em]" />
        {/* portrait 3:4 crops suit full-length outfits; names keep two lines (a one-line clamp cut "… – Gulbahar") with a
            two-line minimum so prices stay level across a row (not in Urdu: names are short and a 2lh Nastaliq box left a gap); the price is bumped from 14px Cormorant, which read tiny */}
        {/* no "Featured" chip here: the section is titled Featured products, and the top-up left it on only 3 of 8 cards */}
        <ProductGrid products={products} ctx={ctx} layout="minimal" columns={4} hideFeaturedBadge className="gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4" />
        <div className="mt-14 text-center">
          <CtaButton value={d.cta} ctx={ctx} className={cn("t-btn t-btn-outline px-8 text-t-fg", LABEL)} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Banner: full-bleed campaign image ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = sectionData<BannerData>(ctx, bannerSection);
  if (!d) return null;
  const title = t(d.title, ctx.lang);
  if (!title) return null;
  return (
    <section id="banner" className="relative flex min-h-[32rem] items-center justify-center overflow-hidden bg-t-dark text-t-dark-fg">
      <Img src={d.image} alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<Shirt className="size-20 opacity-20" />} />
      {/* busy campaign photos: a darker centre keeps the small gold eyebrow and body copy readable (AA) */}
      <div className="absolute inset-0 bg-black/45 bg-[radial-gradient(ellipse_at_center,rgb(0_0_0/0.45),transparent_70%)]" aria-hidden="true" />
      <Container className="relative py-20 text-center">
        {t(d.eyebrow, ctx.lang) ? <span className={cn("block text-t-accent", LABEL)}>{t(d.eyebrow, ctx.lang)}</span> : null}
        <h2 className="font-heading mx-auto mt-5 max-w-2xl text-3xl font-light leading-tight tracking-tight sm:text-5xl">{title}</h2>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-t-dark-fg/80">{t(d.text, ctx.lang)}</p>
        <div className="mt-9">
          <CtaButton value={d.cta} ctx={ctx} className={cn("t-btn t-btn-outline border-t-dark-fg/60 px-8 text-t-dark-fg hover:bg-t-dark-fg hover:text-t-dark", LABEL)} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Lookbook: masonry from the gallery ---------- */
async function Lookbook({ ctx }: TemplatePageProps) {
  const sec = (ctx.sections.gallery?.data as (HeadingData & { album?: string }) | undefined) ?? {};
  const album = sec.album || "general";
  // the section's album may still be empty (photos uploaded to another album): fall back to every album
  let rows = await getGallery(ctx.tenant.id, album, 12);
  if (!rows.length) rows = await getGallery(ctx.tenant.id, "all", 12);
  // the same photo uploaded twice (or to two albums) showed up as repeated tiles side by side in the lookbook
  const seen = new Set<string>();
  const items: GalleryImage[] = rows
    .filter((r) => r.imageUrl && !seen.has(r.imageUrl) && Boolean(seen.add(r.imageUrl)))
    .map((r) => ({ id: r.id, src: r.imageUrl, caption: t(r.caption as LocalizedString, ctx.lang) }));
  if (!items.length) return null;
  return (
    <section id="gallery" className="py-20 sm:py-28">
      <Container>
        <SectionHeading eyebrow={sec.eyebrow} title={sec.title} lang={ctx.lang} className="[&_h2]:font-light [&_span]:tracking-[0.3em]" />
        <GalleryGrid items={items} variant="masonry" columns={3} lang={ctx.lang} rounded={false} />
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
        // the shared strip CTA is a bold underlined link: restyle it (and the code chip) as the thin gold labels used elsewhere
        promo: () => <PromoStrip ctx={ctx} className={cn("bg-t-dark text-t-dark-fg [&_p]:text-xs [&_p]:uppercase [&_p]:tracking-[0.25em] rtl:[&_p]:text-sm rtl:[&_p]:tracking-normal", PROMO_CTA)} />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        // two columns from tablets up: the short single-column list left the right half of the centred column empty
        features: () => <FeaturesBlock ctx={ctx} variant="list" className="py-20 sm:py-28 [&_h2]:font-light [&_span]:rounded-none md:[&_ul]:grid md:[&_ul]:max-w-4xl md:[&_ul]:grid-cols-2 md:[&_ul]:gap-x-12 md:[&_ul]:gap-y-10 md:[&_ul>li]:m-0 lg:[&_ul]:gap-x-16" />,
        // square highlight chips and a flat photo (the template is square-cornered, shadowless); highlights centred
        // under the centred copy instead of hugging the start edge of each column
        about: () => <AboutBlock ctx={ctx} variant="centered" className={cn("border-y border-t-border bg-t-muted py-20 sm:py-28 [&_h2]:font-light [&_img]:shadow-none [&_li>span]:rounded-none sm:[&_li]:justify-center", BTN_LABEL)} />,
        gallery: () => <Lookbook ctx={ctx} />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="py-16 sm:py-20 [&_dd]:font-light max-lg:[&_dl>div:nth-child(even)]:border-e-0" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="single" className="py-20 sm:py-28 [&_h2]:font-light" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="border-t border-t-border py-20 sm:py-28 [&_h2]:font-light" />,
        cta: () => <CtaBlock ctx={ctx} variant="split" className={cn("py-16 sm:py-20", BTN_LABEL)} />,
      })}
    </>
  );
}

/**
 * The editorial card (portrait 3:4 crop, two-line uppercase names, larger price) on the home grid, /shop, category
 * pages and "You may also like" alike: ProductGrid renders the template's ProductCard everywhere. The list layout
 * keeps the shared row card. The price bump targets only the PriceTag's own first <bdi> (`>span>bdi`): a plain
 * `bdi:first-of-type` also matched the Money <bdi> nested in the struck-through compare price, which then rendered
 * larger and bolder than the selling price.
 */
const CARD_CLS = "[&>a_img]:aspect-[3/4] [&_h3]:mt-3 [&_h3]:line-clamp-2 [&_h3]:min-h-[2lh] [&_h3]:uppercase [&_h3]:tracking-[0.06em] sm:[&_h3]:tracking-[0.12em] rtl:[&_h3]:min-h-0 rtl:[&_h3]:tracking-normal [&>span>bdi:first-of-type]:text-base [&>span>bdi:first-of-type]:font-semibold";
function ShopCard(props: ProductCardProps) {
  if (props.layout === "list") return <ProductCard {...props} />;
  return <ProductCard {...props} layout="minimal" className={cn(CARD_CLS, props.className)} />;
}

export const components: TemplateComponents = { Layout, Home, ProductCard: ShopCard };
