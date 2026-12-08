/**
 * clothing-02 "StreetForm" (#302) — Dark streetwear store for the youth.
 * Brief: black sticky header with an oversized condensed logo, lime hover nav and a pink cart count; giant
 * condensed headline over a grainy photo with a scrolling marquee built from the hero trust badges; promo
 * strip as a diagonal lime ticker; product cards with lime prices and a QUICK ADD that appears on hover;
 * dark mode throughout, hard edges, lime/pink accents and visible grid lines.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Flame, Shirt } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, promoSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Img, SectionHeading, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, type Lang, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, GalleryBlock, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock, sectionData } from "@/modules/shared/ui";
import type { HeadingData, LinkData, PromoData } from "@/modules/shared/ui/section-types";
import { CartButton, CartDrawer, EcommerceProviders, ProductGrid } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";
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

/** After Urdu words a percentage renders as "%10": isolate each "10%" as a left-to-right run. */
function isolatePercents(text: string, lang: Lang) {
  return lang === "ur" ? text.replace(/\d+(?:\.\d+)?\s?%/g, (m) => `⁦${m}⁩`) : text;
}

/** header CTA label (same wording as the "New drops" collection tile and footer link) */
const NEW_DROPS: LocalizedString = { en: "New drops", ur: "نئے ڈراپس" };

/** Bebas Neue is already condensed: the shared headings' tight tracking made the letters touch. */
const HEAD = "[&_h2]:uppercase [&_h2]:tracking-normal";

/**
 * Hard-edged uppercase button text. In Urdu the wide tracking pulls Nastaliq letters apart and the tight line
 * box clips the tall ascenders (ک, گ) against the top edge, so RTL gets normal tracking and a taller line.
 */
const BTN_TEXT = "text-sm font-bold uppercase tracking-[0.18em] rtl:tracking-normal rtl:leading-[2]";
/** marquee / ticker rows: same reasoning, no letter-spacing on Urdu */
const TICKER_TEXT = "text-sm font-bold uppercase tracking-[0.22em] rtl:tracking-normal";
/** shared blocks (about, CTA) render plain rounded buttons: give them the template's hard-edged uppercase look */
const BLOCK_BTN = "[&_.t-btn]:rounded-none! [&_.t-btn]:px-7 [&_.t-btn]:text-sm [&_.t-btn]:font-bold [&_.t-btn]:uppercase [&_.t-btn]:tracking-[0.18em] rtl:[&_.t-btn]:tracking-normal rtl:[&_.t-btn]:leading-[2]";

/**
 * Inner pages (shop, product, contact, cart, checkout, 404) render shared markup inside this layout:
 * - their Bebas h1/h2 carry the shared `tracking-tight`, so the condensed letters touch (home h2s get HEAD)
 * - product cards on /shop, category pages and "you may also like" get the same lime price tags as the home grid
 * Shared-module buttons (shop, PDP, contact, cart, checkout, 404, cart drawer) take the template's uppercase,
 * tracked label from the shared `.t-btn` tokens set here. globals.css drops the tracking in RTL, and a
 * case/tracking utility on a button still wins.
 */
const INNER = cn(
  "[&_main_h1]:tracking-normal [&_main_h2]:tracking-normal",
  "[&_main_article_bdi.font-heading]:text-t-primary",
  "[--t-btn-case:uppercase] [--t-btn-tracking:0.12em]",
  // 2-column phone grids: the tracked uppercase "CHOOSE OPTIONS" broke onto two lines in a 147px card button.
  // English drops the icon and tightens the label so it stays on one line; Urdu (no tracking) already fits.
  "max-sm:ltr:[&_main_article_.t-btn]:px-2! max-sm:ltr:[&_main_article_.t-btn]:text-xs! max-sm:ltr:[&_main_article_.t-btn]:tracking-[0.06em]! max-sm:ltr:[&_main_article_.t-btn_svg]:hidden",
  // PDP gallery prev/next arrows and the cart drawer close button are hard-coded `rounded-full` in the shared
  // modules: square them like every other control on this hard-edged theme
  "[&_main_button.rounded-full]:rounded-none [&_[role=dialog]_button.rounded-full]:rounded-none",
);

/** film-grain / halftone overlay built only from theme tokens */
const GRAIN: React.CSSProperties = {
  backgroundImage: [
    "radial-gradient(color-mix(in srgb, var(--t-fg) 22%, transparent) 1px, transparent 1px)",
    "radial-gradient(color-mix(in srgb, var(--t-fg) 12%, transparent) 1px, transparent 1px)",
  ].join(","),
  backgroundSize: "4px 4px, 7px 7px",
  backgroundPosition: "0 0, 2px 3px",
};
/** faint grid lines used behind section content */
const GRID: React.CSSProperties = {
  backgroundImage: [
    "linear-gradient(to right, color-mix(in srgb, var(--t-border) 90%, transparent) 1px, transparent 1px)",
    "linear-gradient(to bottom, color-mix(in srgb, var(--t-border) 90%, transparent) 1px, transparent 1px)",
  ].join(","),
  backgroundSize: "72px 72px, 72px 72px",
};

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      {/* Bebas Neue only ships a 400 weight: stop the browser smearing a synthetic bold onto font-bold headings */}
      <div className={cn("flex min-h-screen flex-col bg-t-bg text-t-fg [font-synthesis:none]", INNER)}>
        <AnnouncementBar ctx={ctx} variant="primary" />
        <SiteHeader
          ctx={ctx}
          variant="dark"
          cta={null}
          // the small tracked uppercase nav is the desktop bar's look: the phone drawer lists its links larger, and
          // Urdu (no case, no tracking) needs 14px for Nastaliq to stay legible
          className="border-b border-t-border [&>div>a_span]:text-3xl [&>div>a_span]:uppercase [&>div>a_span]:tracking-normal lg:[&>div>a_span]:text-4xl [&_nav_a]:rounded-none [&_nav_a]:text-xs [&_nav_a]:font-normal [&_nav_a]:uppercase [&_nav_a]:tracking-[0.2em] [&_nav_a:hover]:bg-transparent [&_nav_a:hover]:text-t-primary [&_#mobile-nav_a]:text-sm rtl:[&_nav_a]:text-sm rtl:[&_nav_a]:tracking-normal"
          rightSlot={
            <>
              {/* "New drops" rather than a second "Shop": the nav already links the shop two items away */}
              <Link href="/shop?sort=newest" className="hidden border border-t-primary px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-t-primary transition hover:bg-t-primary hover:text-t-primary-fg rtl:text-sm rtl:tracking-normal md:inline-flex">
                {t(NEW_DROPS, ctx.lang)}
              </Link>
              <CartButton ctx={lc} mode="drawer" className="rounded-none hover:bg-t-dark-fg/10 [&>span]:rounded-none [&>span]:bg-t-accent [&>span]:text-t-accent-fg" />
            </>
          }
        />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="dark" className="border-t border-t-border [&_h3]:text-t-primary [&_h3]:tracking-[0.12em]" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: giant headline over grain + badge marquee ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const ticker = (h.badges ?? []).map((b) => badgeLabel(b.text, lang)).filter(Boolean);
  const loop = ticker.length ? [...ticker, ...ticker, ...ticker, ...ticker] : [];
  return (
    <>
      <section className="relative overflow-hidden bg-t-muted">
        <Img src={h.image} alt="" priority className="absolute inset-0 h-full w-full object-cover opacity-60" fallback={<Shirt className="size-24 opacity-20" />} />
        <div className="pointer-events-none absolute inset-0 opacity-60" style={GRAIN} aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-t from-t-bg via-t-bg/40 to-transparent" aria-hidden="true" />
        {/* the copy sits on the photo's start side: a light hoodie or wall behind it made the grey subtitle hard to
            read (it spans the full width on phones, so they get an even wash instead) */}
        <div className="absolute inset-0 bg-t-bg/45 sm:bg-transparent sm:bg-gradient-to-r sm:from-t-bg/85 sm:via-t-bg/45 sm:to-transparent sm:rtl:bg-gradient-to-l" aria-hidden="true" />
        <Container className="relative py-20 sm:py-28 lg:py-36">
          <div className="t-fade-up">
            {t(h.eyebrow, lang) ? <span className="inline-block bg-t-primary px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-t-primary-fg">{t(h.eyebrow, lang)}</span> : null}
            <h1
              className={cn(
                "font-heading mt-6 max-w-4xl break-words font-normal uppercase text-balance",
                // Nastaliq needs room above and below each line: the 0.88 condensed leading made Urdu lines collide
                lang === "ur" ? "text-5xl leading-[1.6] sm:text-6xl lg:text-7xl" : "text-5xl leading-[0.88] tracking-tight! sm:text-7xl lg:text-[8rem]",
              )}
            >
              {t(h.title, lang)}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-t-fg/85 rtl:leading-loose">{t(h.subtitle, lang)}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <CtaButton value={h.primaryCta} ctx={ctx} className={cn("t-btn t-btn-primary px-7 max-sm:w-full", BTN_TEXT)} icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
              <CtaButton value={h.secondaryCta} ctx={ctx} className={cn("t-btn border border-t-accent px-7 text-t-accent hover:bg-t-accent hover:text-t-accent-fg max-sm:w-full", BTN_TEXT)} />
            </div>
          </div>
        </Container>
      </section>
      {loop.length ? (
        // `relative` contains the absolutely positioned sr-only list: without it the RTL list was placed against the
        // page's right edge and added 1px of horizontal scroll to every Urdu home page
        <div dir="ltr" className="relative overflow-hidden border-y border-t-border bg-t-primary py-2.5 text-t-primary-fg">
          {/* .t-marquee slides left: in an RTL box the track starts at the right edge and slides out of view, leaving the strip
              blank for half the loop. The track is always LTR; each item keeps the page direction. */}
          <ul className="t-marquee flex w-max items-center gap-8" aria-hidden="true">
            {loop.map((text, i) => (
              <li key={i} dir={lang === "ur" ? "rtl" : "ltr"} className={cn("flex items-center gap-8 whitespace-nowrap", TICKER_TEXT)}>
                {text} <span>—</span>
              </li>
            ))}
          </ul>
          <ul className="sr-only" dir={lang === "ur" ? "rtl" : "ltr"}>
            {ticker.map((text, i) => (
              <li key={i}>{text}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}

/* ---------- Promo: diagonal lime ticker ---------- */
function DiagonalTicker({ ctx }: TemplatePageProps) {
  const d = sectionData<PromoData>(ctx, promoSection);
  if (!d) return null;
  const text = isolatePercents(t(d.text, ctx.lang), ctx.lang);
  if (!text) return null;
  const line = d.code ? `${text} · ${d.code}` : text;
  const loop = [line, line, line, line, line, line];
  return (
    <section id="promo" className="relative overflow-hidden py-10">
      <div dir="ltr" className="-mx-4 -rotate-2 overflow-hidden bg-t-accent py-2.5 text-t-accent-fg" style={d.bg ? { backgroundColor: d.bg } : undefined}>
        <ul className="t-marquee flex w-max items-center gap-8" aria-hidden="true">
          {loop.map((l, i) => (
            <li key={i} dir={ctx.lang === "ur" ? "rtl" : "ltr"} className={cn("flex items-center gap-8 whitespace-nowrap", TICKER_TEXT)}>
              {l} <Flame className="size-4" />
            </li>
          ))}
        </ul>
        <p className="sr-only" dir={ctx.lang === "ur" ? "rtl" : "ltr"}>{line}</p>
      </div>
    </section>
  );
}

/* ---------- Collections: bordered dark cards ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = sectionData<CollectionsData>(ctx, collectionsSection);
  if (!d?.items?.length) return null;
  return (
    <section id="collections" className="relative py-16 sm:py-24">
      <div className="pointer-events-none absolute inset-0 opacity-70" style={GRID} aria-hidden="true" />
      <Container className="relative">
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className={cn("mb-10", HEAD)} />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {d.items.map((c, i, all) => {
            // an odd last card spans the 2-column tablet row as a wide banner instead of leaving half of it empty
            const wide = all.length % 2 === 1 && i === all.length - 1;
            return (
              <li key={i} className={cn(wide && "sm:max-lg:col-span-2")}>
                <Link href={c.href || "/shop"} className={cn("group relative block aspect-[4/3] overflow-hidden sm:aspect-[4/5] border border-t-border bg-t-card transition hover:border-t-primary", wide && "sm:max-lg:aspect-[16/7]")}>
                  <Img src={c.image} alt="" className="h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-100" fallback={<Shirt className="size-12 opacity-25" />} />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" aria-hidden="true" />
                  <span className="absolute inset-x-0 bottom-0 p-5">
                    {t(c.subtitle, ctx.lang) ? <span className="block text-[10px] font-bold uppercase tracking-[0.25em] text-t-accent rtl:text-sm rtl:tracking-normal">{t(c.subtitle, ctx.lang)}</span> : null}
                    <span className="font-heading mt-1 block text-3xl font-normal uppercase leading-none text-white rtl:leading-[1.6] transition group-hover:text-t-primary">{t(c.title, ctx.lang)}</span>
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

/* ---------- Featured products: lime prices, hover QUICK ADD ---------- */
async function Products({ ctx }: TemplatePageProps) {
  const d = sectionData<FeaturedData>(ctx, featuredProductsSection);
  if (!d) return null;
  const products = await loadProducts(ctx, d);
  if (!products.length) return null;
  return (
    <section id="featured" className="border-y border-t-border bg-t-muted py-16 sm:py-24">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className={cn("mb-0", HEAD)} />
          <CtaButton value={d.cta} ctx={ctx} className="t-btn border border-t-primary px-5 py-2 text-xs font-bold uppercase tracking-[0.2em] text-t-primary hover:bg-t-primary hover:text-t-primary-fg rtl:text-sm rtl:tracking-normal rtl:leading-[2]" />
        </div>
        {/*
          Both card actions ("+ Add" for simple products, "Choose options" for products with sizes) share the
          hard-edged style. On hover-capable screens they appear on hover or keyboard focus (the brief's hover
          QUICK ADD); touch screens always show them, so phones get a labelled action on every card, as on /shop.
          The list is topped up with non-featured products, so the "Featured" badge would mark only some cards
          in this "Featured products" row: it is hidden here.
        */}
        <ProductGrid
          products={products}
          ctx={ctx}
          columns={4}
          showQuickAdd
          hideFeaturedBadge
          className="sm:grid-cols-2 lg:grid-cols-4 [&_article]:rounded-none! [&_article]:border-t-border [&_article_h3]:font-normal [&_article_h3]:uppercase [&_article_h3]:tracking-wide [&_article_.t-btn]:rounded-none! [&_article_.t-btn]:uppercase [&_article_.t-btn]:tracking-[0.15em] rtl:[&_article_.t-btn]:tracking-normal [@media(hover:hover)]:[&_article_.t-btn]:opacity-0 [&_article_.t-btn]:transition [&_article:hover_.t-btn]:opacity-100 [&_article_.t-btn:focus-visible]:opacity-100"
        />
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
    <section id="banner" className="py-16 sm:py-24">
      {/* the border sits on an inner grid (not the padded Container) so it hugs both halves without side gaps */}
      <Container>
        <div className="grid items-stretch border border-t-border lg:grid-cols-2">
          <div className={cn("flex flex-col justify-center bg-t-card p-8 sm:p-12", d.align === "left" && "lg:order-2")}>
            {t(d.eyebrow, ctx.lang) ? <span className="inline-block self-start bg-t-accent px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.25em] text-t-accent-fg">{t(d.eyebrow, ctx.lang)}</span> : null}
            <h2 className="font-heading mt-5 text-4xl font-normal uppercase leading-[0.95] sm:text-5xl">{title}</h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-t-muted-fg">{t(d.text, ctx.lang)}</p>
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className={cn("t-btn t-btn-primary px-7", BTN_TEXT)} icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          {/* the photo fills its half at a fixed height instead of stretching the row to the image's natural height */}
          <div className="relative aspect-[4/3] overflow-hidden lg:aspect-auto lg:min-h-[28rem]">
            <Img src={d.image} alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<Shirt className="size-16 opacity-25" />} />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Lookbook strip from the gallery ---------- */
function Lookbook({ ctx }: TemplatePageProps) {
  // no explicit album: GalleryBlock reads the section's album and falls back to every album when it is empty;
  // the tiles get the template's hard edges
  return <GalleryBlock ctx={ctx} variant="strip" columns={4} className={cn("[&_button]:rounded-none", HEAD)} />;
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        promo: () => <DiagonalTicker ctx={ctx} />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => (
          <div className="relative">
            <div className="pointer-events-none absolute inset-0 opacity-70" style={GRID} aria-hidden="true" />
            <FeaturesBlock ctx={ctx} variant="grid" columns={4} className={cn("relative [&_h3]:font-normal [&_h3]:uppercase [&_h3]:tracking-wide [&_li]:rounded-none! [&_li]:border-t-border [&_li>span]:rounded-none [&_li>span]:bg-t-primary/15 [&_li>span]:text-t-primary", HEAD)} />
          </div>
        ),
        about: () => <AboutBlock ctx={ctx} variant="image-left" className={cn("border-y border-t-border bg-t-muted [&_img]:rounded-none [&_img]:shadow-none [&_li>span]:rounded-none", BLOCK_BTN, HEAD)} />,
        gallery: () => <Lookbook ctx={ctx} />,
        // the row variant's divide-x leaves a stray divider at the end of each 2-column mobile row
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="border-y border-t-border py-16 max-lg:[&_dl>div:nth-child(even)]:border-e-0" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className={cn("bg-t-muted", HEAD)} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className={HEAD} />,
        // the default black/60 wash left white copy on a light-grey photo: a deeper, on-theme wash keeps it readable
        cta: () => <CtaBlock ctx={ctx} variant="banner" overlayClassName="bg-gradient-to-b from-t-bg/90 via-t-bg/75 to-t-bg/90" className={cn("border-t border-t-border", BLOCK_BTN, HEAD)} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
