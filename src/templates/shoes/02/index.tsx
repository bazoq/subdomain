/**
 * shoes-02 "Kolhapuri Co." (#402) — Handmade leather, artisan warmth.
 * Brief: cream header with a serif logotype and a leather-brown nav underline; image-left / text-right hero
 * inside a stitched (dashed border) card with craft badges; a "made by hand" about block that carries three
 * process images; testimonials on a leather-brown band; warm paper background, serif headings and stitched
 * dashed dividers between sections.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Hammer, Scissors } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { aboutSection, heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, RichText, SectionHeading, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock, sectionData } from "@/modules/shared/ui";
import { GalleryGrid } from "@/modules/shared/ui/gallery-grid";
import type { AboutData, GalleryHeadingData, HeadingData, LinkData } from "@/modules/shared/ui/section-types";
import { CartButton, CartDrawer, EcommerceProviders, ProductGrid } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";
import type { ProductDTO } from "@/modules/ecommerce/types";
import { getGallery, getTestimonials } from "@/modules/shared/queries";

/* ---------- ecommerce pack section shapes ---------- */
type CollectionItem = { title: LocalizedString; subtitle?: LocalizedString; image?: string; href: string };
type CollectionsData = HeadingData & { items?: CollectionItem[] };
type FeaturedData = HeadingData & { mode?: string; count?: number; cta?: LinkData };
type BannerData = HeadingData & { text?: LocalizedString; image?: string; cta?: LinkData; align?: string };

async function loadProducts(ctx: SiteContext, d: FeaturedData): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Number(d.count) || 8));
  if (d.mode === "newest") return (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  // the demo flags only a few products as featured: top the grid up so it never shows a half-empty row
  const featured = await getFeaturedProducts(ctx.tenant.id, take);
  if (featured.length >= take) return featured;
  const rest = (await getProducts(ctx.tenant.id, { sort: "featured", take })).items.filter((p) => !featured.some((f) => f.id === p.id));
  return [...featured, ...rest].slice(0, take);
}

/** 3 process shots + up to 12 lookbook tiles */
const PHOTO_TAKE = 15;

/** the gallery section's album, or every album when that one is empty (older rows point at an empty "lookbook") */
async function albumPhotos(ctx: SiteContext) {
  const album = (ctx.sections.gallery?.data as GalleryHeadingData | undefined)?.album || "general";
  const rows = await getGallery(ctx.tenant.id, album, PHOTO_TAKE);
  return (rows.length ? rows : await getGallery(ctx.tenant.id, "all", PHOTO_TAKE)).filter((g) => g.imageUrl);
}

/**
 * One album feeds two neighbouring blocks: the "made by hand" process row takes its first three photos and the
 * lookbook shows the photos after them, so no photo appears twice (the lookbook used to start at the same photos,
 * and a small album repeated three of its tiles in the process row right above). The lookbook keeps whole rows on
 * phones (2 columns) and desktop (3 or 4 columns): 12, 8, 6, 4 or 3 photos; with fewer left it is hidden.
 * getGallery is request-cached, so both blocks share one query.
 */
async function splitPhotos(ctx: SiteContext) {
  const photos = await albumPhotos(ctx);
  const process = ctx.sections.about?.enabled && photos.length >= 3 ? photos.slice(0, 3) : [];
  const rest = photos.slice(process.length);
  const n = rest.length;
  const count = n >= 12 ? 12 : n >= 8 ? 8 : n >= 6 ? 6 : n >= 4 ? 4 : n === 3 ? 3 : 0;
  return { process, lookbook: rest.slice(0, count) };
}

/** stitched dashed border on every product card (home grid, /shop, categories, "You may also like"); important so it
 *  also beats the card's own border utilities */
const STITCHED_CARDS = "[&_article.t-card]:border-2! [&_article.t-card]:border-dashed! [&_article.t-card]:border-t-primary/40!";

/** leather-brown band: remap the "dark" surface onto the primary brown */
const BROWN = { "--t-dark": "var(--t-primary)", "--t-dark-fg": "var(--t-primary-fg)" } as React.CSSProperties;
const STITCH = "border-2 border-dashed border-t-primary/40";
/** small uppercase labels: Urdu keeps normal tracking and a readable size so Nastaliq letters stay joined. Latin
 *  phones use slightly tighter tracking (the hero's "Handmade in Charsadda & Multan" fits one line at 390 instead of
 *  leaving "MULTAN" alone), and a label that still wraps (320/360) breaks into balanced lines */
const EYEBROW = "text-balance text-xs font-bold uppercase tracking-[0.2em] text-t-primary max-sm:ltr:tracking-[0.15em] rtl:text-sm rtl:tracking-normal";

/** stitched divider between sections */
function Stitch() {
  return (
    <Container>
      <span className="block border-t-2 border-dashed border-t-border" aria-hidden="true" />
    </Container>
  );
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="dark" />
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={null}
          // Opaque cream bar with a stitched bottom edge and a regular-weight serif logotype. The underline
          // overrides target the desktop nav only (a transparent 2px border is always there, so hover does not
          // shift the links); the current page keeps the brief's small leather-brown underline.
          className="border-b-2 border-dashed border-t-border bg-t-bg [&>div>a_span]:font-normal [&>div>nav_a]:rounded-none [&>div>nav_a]:border-b-2 [&>div>nav_a]:border-transparent [&>div>nav_a[aria-current=page]]:border-t-primary [&>div>nav_a:hover]:border-t-primary [&>div>nav_a:hover]:bg-transparent [&>div>nav_a:hover]:text-t-primary"
          rightSlot={<CartButton ctx={lc} mode="drawer" className="hover:bg-t-muted" />}
        />
        <main id="main" className={cn("flex-1", STITCHED_CARDS)}>{children}</main>
        {/* the footer brand uses the header's regular-weight serif logotype */}
        <SiteFooter ctx={ctx} variant="dark" className="[&_h3]:font-normal [&_h3]:text-t-accent [&_span.text-2xl]:font-normal" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: stitched card, image left ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // a badge emptied in the editor ({ en: "" }) is still truthy: drop it instead of rendering an empty stitched pill
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="bg-t-bg py-10 sm:py-16">
      <Container>
        <div className={cn("grid items-center gap-8 p-4 sm:gap-12 sm:p-8 lg:grid-cols-2", STITCH)}>
          {/* portrait 4:5 beside the text from lg. Stacked, a full-width 4:5 photo filled a whole tablet screen (652x815 at
              768, the h1 below the fold), so phones get a square and tablets a 3:2 crop: the title and buttons stay on
              the first screen */}
          <Img src={h.image} alt="" priority className="aspect-square w-full rounded-[var(--t-radius)] object-cover sm:aspect-[3/2] lg:aspect-[4/5]" fallback={<Hammer className="size-16 text-t-primary/30" />} />
          <div className="t-fade-up">
            {t(h.eyebrow, lang) ? (
              <span className={cn("flex items-center gap-2", EYEBROW)}>
                <Scissors className="size-4 shrink-0" aria-hidden="true" /> {t(h.eyebrow, lang)}
              </span>
            ) : null}
            {/* Nastaliq needs more line height than the Latin serif (at 1.6 the second line's ascenders still touched the
                first line's descenders on phones); balanced lines avoid a lone last word */}
            <h1 className="font-heading mt-5 text-balance text-3xl font-bold leading-[1.15] text-t-secondary sm:text-4xl lg:text-5xl rtl:leading-[1.8]">{t(h.title, lang)}</h1>
            <p className="mt-5 max-w-lg text-base leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary px-6" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
              <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline px-6 text-t-primary" />
            </div>
            {badges.length ? (
              <ul className="mt-9 flex flex-wrap gap-3">
                {badges.map((b, i) => (
                  <li key={i} className={cn("inline-flex items-center gap-2 rounded-[var(--t-radius)] bg-t-muted px-3.5 py-2 text-xs font-bold text-t-secondary rtl:text-sm", STITCH)}>
                    <Icon name={b.icon} className="size-4 text-t-primary" /> <bdi>{b.label}</bdi>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Collections: stitched tiles ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = sectionData<CollectionsData>(ctx, collectionsSection);
  if (!d?.items?.length) return null;
  return (
    <section id="collections" className="py-14 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        {/* three tiles share one row from sm up: a 2-column tablet grid left the third tile alone */}
        <ul className={cn("grid gap-5", d.items.length % 3 === 0 ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-3")}>
          {d.items.map((c, i) => (
            <li key={i}>
              <Link href={c.href || "/shop"} className={cn("group block h-full rounded-[var(--t-radius)] bg-t-card p-3 transition hover:border-t-primary hover:shadow-md", STITCH)}>
                <span className="block overflow-hidden rounded-[var(--t-radius)] bg-t-muted">
                  <Img src={c.image} alt="" className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105" fallback={<Hammer className="size-10 text-t-primary/30" />} />
                </span>
                <span className="mt-4 block px-1 pb-1">
                  <span className="font-heading block text-lg font-bold text-t-secondary group-hover:text-t-primary">{t(c.title, ctx.lang)}</span>
                  {t(c.subtitle, ctx.lang) ? <span className="mt-1 block text-sm text-t-muted-fg">{t(c.subtitle, ctx.lang)}</span> : null}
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
    <section id="featured" className="bg-t-muted py-14 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        {/* the stitched card border comes from the layout (STITCHED_CARDS), so /shop and the PDP match the home grid */}
        <ProductGrid products={products} ctx={ctx} columns={4} showQuickAdd />
        <div className="mt-10 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary px-6" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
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
    <section id="banner" className="py-14 sm:py-20">
      <Container>
        <div className={cn("grid items-center gap-8 rounded-[var(--t-radius)] bg-t-muted p-5 sm:p-10 lg:grid-cols-2", STITCH, d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          <div>
            {t(d.eyebrow, ctx.lang) ? <span className={EYEBROW}>{t(d.eyebrow, ctx.lang)}</span> : null}
            <h2 className="font-heading mt-4 text-2xl font-bold leading-tight text-t-secondary sm:text-3xl rtl:leading-normal">{title}</h2>
            <p className="mt-4 max-w-md text-base leading-7 text-t-muted-fg">{t(d.text, ctx.lang)}</p>
            <div className="mt-7">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary px-6" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          <Img src={d.image} alt="" className="aspect-[4/3] w-full rounded-[var(--t-radius)] object-cover" fallback={<Hammer className="size-14 text-t-primary/30" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- About: "made by hand" with three process images ---------- */
async function Craft({ ctx }: TemplatePageProps) {
  const d = sectionData<AboutData>(ctx, aboutSection);
  if (!d) return null;
  // the three process shots: always one even row of three (the shared strip scrolled sideways), never a lookbook tile
  const { process } = await splitPhotos(ctx);
  return (
    <section id="about" className="border-y-2 border-dashed border-t-border bg-t-muted py-14 sm:py-20">
      <Container>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className={cn("rounded-[var(--t-radius)] bg-t-card p-6 sm:p-9", STITCH)}>
            <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className="mb-4" />
            <RichText value={d.body} lang={ctx.lang} className="text-t-muted-fg" />
            {d.highlights?.length ? (
              // two columns only for an even count (4 = 2x2): 3 or 5 highlights in two columns left a hole at the end of the
              // last row, so an odd count stays one stacked list
              <ul className={cn("mt-6 grid gap-3", d.highlights.length % 2 === 0 && "sm:grid-cols-2")}>
                {d.highlights.map((hl, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm font-medium text-t-secondary">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-t-primary/10 text-t-primary [&_svg]:size-4" aria-hidden="true">
                      <Icon name={hl.icon} />
                    </span>
                    {t(hl.text, ctx.lang)}
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary px-6" />
            </div>
          </div>
          <div className="space-y-4">
            <Img src={d.image} alt="" className="aspect-[4/3] w-full rounded-[var(--t-radius)] object-cover" fallback={<Hammer className="size-14 text-t-primary/30" />} />
            {process.length === 3 ? (
              <ul className="grid grid-cols-3 gap-3 sm:gap-4">
                {process.map((g) => (
                  <li key={g.id} className={cn("overflow-hidden rounded-[var(--t-radius)] bg-t-card p-1", STITCH)}>
                    <Img src={g.imageUrl} alt={t(g.caption as LocalizedString, ctx.lang) || ""} className="aspect-square w-full rounded-[calc(var(--t-radius)-2px)] object-cover" />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Gallery (lookbook): even square grid ---------- */
async function Gallery({ ctx }: TemplatePageProps) {
  const { lookbook } = await splitPhotos(ctx);
  if (!lookbook.length) return null;
  const h = (ctx.sections.gallery?.data ?? {}) as GalleryHeadingData;
  const items = lookbook.map((g) => ({ id: g.id, src: g.imageUrl, caption: t(g.caption as LocalizedString, ctx.lang) }));
  // square tiles in whole rows (masonry with mixed photo ratios left one column a tile short): 4 and 8 photos use
  // 4 columns from md, 3 photos stay one row of 3 on phones too, everything else 3 columns from md
  const columns = items.length === 4 || items.length === 8 ? 4 : 3;
  return (
    <section id="gallery" className="py-14 sm:py-20">
      <Container>
        <SectionHeading eyebrow={h.eyebrow} title={h.title} lang={ctx.lang} />
        <GalleryGrid items={items} variant="grid" columns={columns} lang={ctx.lang} className={items.length === 3 ? "grid-cols-3" : undefined} />
      </Container>
    </section>
  );
}

/* ---------- Testimonials: leather-brown cards on the primary band ---------- */
async function Reviews({ ctx }: TemplatePageProps) {
  // same (cached) query TestimonialsBlock runs; 3 columns: show one or two full rows, never a half-empty one
  const n = (await getTestimonials(ctx.tenant.id, 12)).length;
  const take = n >= 6 ? 6 : 3;
  return (
    <div className="contents" style={BROWN}>
      {/* leather-brown stitched cards (important, so they beat the card's own translucent "light" utilities; a white
          card once left the white text invisible). A stitched top line separates this band from the brown stats band.
          Contrast on the brown band: the accent eyebrow (3.3:1) becomes cream and the reviewer's city goes from 60% to
          80% white (4.4:1 -> 6.5:1), so both small texts pass WCAG AA. */}
      <TestimonialsBlock
        ctx={ctx}
        variant="grid"
        columns={3}
        take={take}
        light
        className="border-t-2 border-dashed border-t-dark-fg/20 py-14 sm:py-20 [&_figure]:border-2! [&_figure]:border-dashed! [&_figure]:border-t-accent/45! [&_figure]:bg-t-secondary/35! [&_.t-eyebrow]:text-t-muted [&_figcaption_.text-xs]:text-t-dark-fg/80"
      />
    </div>
  );
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        promo: () => <PromoStrip ctx={ctx} className="border-y-2 border-dashed border-t-primary/30" />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => (
          <>
            <Stitch />
            {/* the shared list is one narrow column that left the right half of the section empty on desktop: two
                balanced columns from md (4 items = 2 x 2), the stacked list stays on phones */}
            <FeaturesBlock
              ctx={ctx}
              variant="list"
              className="py-14 sm:py-20 [&_span]:rounded-full md:[&_ul]:grid md:[&_ul]:max-w-4xl md:[&_ul]:grid-cols-2 md:[&_ul]:gap-x-12 md:[&_ul]:gap-y-8 md:[&_ul>li]:m-0"
            />
          </>
        ),
        about: () => <Craft ctx={ctx} />,
        gallery: () => <Gallery ctx={ctx} />,
        stats: () => (
          <div className="contents" style={BROWN}>
            {/* values stay LTR ("10,000+" in Urdu); logical start borders between items at lg only replace the shared
                divide-x, which put dividers on the wrong side in RTL and inside the 2x2 mobile grid */}
            <StatsBlock
              ctx={ctx}
              variant="row"
              light
              className="py-14 [&_dd]:[direction:ltr] [&_dl>div]:border-0 lg:[&_dl>div:not(:first-child)]:border-s lg:[&_dl>div:not(:first-child)]:border-white/15"
            />
          </div>
        ),
        testimonials: () => <Reviews ctx={ctx} />,
        faq: () => (
          <>
            <Stitch />
            <FaqBlock ctx={ctx} variant="two-column" className="py-14 sm:py-20" />
          </>
        ),
        // leather-tinted overlay: the plain black/60 wash left white text weak over the light photo
        cta: () => <CtaBlock ctx={ctx} variant="card" className="pb-16" overlayClassName="bg-t-secondary/80" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
