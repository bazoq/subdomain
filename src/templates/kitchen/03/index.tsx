/**
 * kitchen-03 "Nordic Table" (#103) — Scandinavian minimal tableware store.
 * Brief: sticky transparent header that turns white on scroll (logo left, nav centre, icons right);
 * full-bleed hero image with a small left-aligned caption card, light-weight headline and a single CTA;
 * products in a 3-column masonry with hover image swap; collections as a text-only list with arrows;
 * square corners, hairline borders, sage buttons, lots of breathing room, monochrome footer.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Leaf } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Img, SectionHeading, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock, sectionData } from "@/modules/shared/ui";
import type { HeadingData, LinkData } from "@/modules/shared/ui/section-types";
import { CartButton, CartDrawer, EcommerceProviders, PriceTag } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";
import { minPrice, salePercent } from "@/modules/ecommerce/pricing";
import type { ProductDTO } from "@/modules/ecommerce/types";

/* ---------- ecommerce pack section shapes ---------- */
type CollectionItem = { title: LocalizedString; subtitle?: LocalizedString; image?: string; href: string };
type CollectionsData = HeadingData & { items?: CollectionItem[] };
type FeaturedData = HeadingData & { mode?: string; count?: number; cta?: LinkData };
type BannerData = HeadingData & { text?: LocalizedString; image?: string; cta?: LinkData; align?: string };

/**
 * Featured products for the masonry. Usually only a few products are flagged "featured" (the demo has 3:
 * one per column, three mismatched tiles rather than a masonry), so the list is topped up from the
 * catalogue (featured first) and trimmed to a multiple of 6 (even columns at 2 and 3 across), or of 3 for
 * very small catalogues.
 */
async function loadProducts(ctx: SiteContext, d: FeaturedData): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(6, Number(d.count) || 6));
  let list: ProductDTO[];
  if (d.mode === "newest") list = (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  else {
    list = await getFeaturedProducts(ctx.tenant.id, take);
    if (list.length < take) {
      const seen = new Set(list.map((p) => p.id));
      const more = (await getProducts(ctx.tenant.id, { sort: "featured", take })).items.filter((p) => !seen.has(p.id));
      list = [...list, ...more].slice(0, take);
    }
  }
  const unit = list.length >= 6 ? 6 : 3;
  return list.length >= unit ? list.slice(0, list.length - (list.length % unit)) : list;
}

/** Small tracked label. Wide letter-spacing breaks Nastaliq joins, so it is dropped in Urdu. */
const LABEL = "block text-[11px] font-semibold uppercase tracking-[0.3em] text-t-primary rtl:text-sm rtl:tracking-normal";

/**
 * One label style for every .t-btn, the shared PDP, cart drawer, cart, checkout, contact and 404 buttons included:
 * uppercase, 0.14em, weight 500 (globals.css drops the tracking in Urdu) and 14px in English. The shared buttons
 * used to be 16px uppercase next to the template's own 14px ones, and "Continue shopping", "Proceed to checkout"
 * and the drawer's "View cart" / "Checkout" wrapped onto two lines at 320-360px. Urdu keeps the 16px body size.
 * Below 360px the tracking is tighter, so "View cart" (half of the drawer) and "Place order · Rs 4,200" stay on one line.
 */
const BTN_TOKENS =
  "[--t-btn-case:uppercase] [--t-btn-tracking:0.14em] max-[359px]:[--t-btn-tracking:0.06em] [--t-btn-weight:500] ltr:[&_.t-btn]:text-sm";

/**
 * Header: transparent over the hero, white once scrolled.
 * - once scrolled (the header then carries `shadow-sm`) it is `fixed` instead of `sticky`: as sticky it
 *   re-entered the flow below the spacer band and pushed the page down 64/80px on the first scroll;
 * - over the hero the active link is white and underlined; sage text on the photo was unreadable.
 * The nav styles target only the desktop bar (`header > div > nav`). A plain `nav a` also matched the mobile
 * drawer, which lives inside <header>: its active link turned white on the white drawer (invisible) and its
 * touch targets shrank to 12px uppercase text.
 * Focus ring: while transparent the bar sits on the hero photo (home) or the dark band (inner pages), where the
 * default sage ring measured 2.4:1; it is white there. The drawer panel is `bg-t-bg`, which resets the ring.
 */
const HEADER_CLS = [
  "[&.shadow-sm]:fixed [&.shadow-sm]:inset-x-0 [&.shadow-sm]:top-0",
  "[&:not(.shadow-sm)]:[--t-focus:var(--t-dark-fg)] [&:not(.shadow-sm)]:[--t-focus-strong:var(--t-dark-fg)]",
  "[&>div>nav_a]:text-xs [&>div>nav_a]:font-medium [&>div>nav_a]:uppercase [&>div>nav_a]:tracking-[0.18em] rtl:[&>div>nav_a]:text-sm rtl:[&>div>nav_a]:tracking-normal",
  "[&>div>nav_a[aria-current=page]]:underline [&>div>nav_a[aria-current=page]]:decoration-1 [&>div>nav_a[aria-current=page]]:underline-offset-8",
  "[&:not(.shadow-sm)>div>nav_a[aria-current=page]]:text-white",
].join(" ");

/**
 * Inner pages (shop, product, contact, cart, checkout, 404) come from shared modules with bold page titles and
 * section headings; the home page is set in light weights throughout, so titles are lightened site-wide.
 * Only `font-bold` h2s are touched: semibold labels such as "Description" or "Delivery details" stay as they are.
 */
const MAIN_CLS = "[&_h1]:font-light [&_h2.font-bold]:font-light";
/* ---------- Layout: transparent → white header ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      <div className={cn("flex min-h-screen flex-col bg-t-bg text-t-fg", BTN_TOKENS)}>
        <AnnouncementBar ctx={ctx} variant="dark" />
        <div className="relative flex flex-1 flex-col">
          {/* neutral band behind the transparent header on inner pages; the home hero slides under it */}
          <div className="h-16 w-full bg-t-dark lg:h-20" aria-hidden="true" />
          <SiteHeader ctx={ctx} variant="transparent" cta={null} className={HEADER_CLS} rightSlot={<CartButton ctx={lc} mode="drawer" />} />
          <main id="main" className={cn("flex-1", MAIN_CLS)}>{children}</main>
        </div>
        <SiteFooter ctx={ctx} variant="dark" className="[&_h3]:tracking-[0.2em] rtl:[&_h3]:tracking-normal" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: full-bleed image + caption card ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  return (
    <section className="relative -mt-16 flex min-h-[85vh] items-end overflow-hidden bg-t-dark lg:-mt-20">
      <Img src={h.image} alt="" priority className="absolute inset-0 h-full w-full object-cover" fallback={<Leaf className="size-24 opacity-20" />} />
      <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-black/30" aria-hidden="true" />
      <Container className="relative pb-14 pt-32 sm:pb-20">
        <div className="t-fade-up max-w-md bg-t-bg p-7 sm:p-9">
          {t(h.eyebrow, lang) ? <span className={LABEL}>{t(h.eyebrow, lang)}</span> : null}
          <h1 className="font-heading mt-4 text-3xl font-light leading-[1.15] tracking-tight text-t-fg sm:text-4xl rtl:leading-[1.7] rtl:tracking-normal">{t(h.title, lang)}</h1>
          <p className="mt-4 text-sm leading-7 text-t-muted-fg rtl:text-base rtl:leading-9">{t(h.subtitle, lang)}</p>
          <div className="mt-7">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
          </div>
          {h.badges?.length ? (
            <p className="mt-6 border-t border-t-border pt-4 text-[11px] uppercase tracking-[0.18em] text-t-muted-fg rtl:text-sm rtl:tracking-normal">
              {h.badges
                .map((b) => badgeLabel(b.text, lang))
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Collections: text-only list with arrows ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = sectionData<CollectionsData>(ctx, collectionsSection);
  if (!d?.items?.length) return null;
  return (
    <section id="collections" className="py-20 sm:py-28">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className="mb-10 [&_h2]:font-light" />
        {/* rtl:pt-8 on the rows: tall Nastaliq ascenders (e.g. the kaf in "کچن") touched the hairline above at 30px */}
        <ul className="border-t border-t-border">
          {d.items.map((c, i) => (
            <li key={i} className="border-b border-t-border">
              <Link href={c.href || "/shop"} className="group flex items-baseline justify-between gap-6 py-6 transition hover:ps-2 rtl:pt-8">
                <span className="min-w-0">
                  <span className="font-heading block text-xl font-light tracking-tight text-t-fg transition group-hover:text-t-primary sm:text-3xl rtl:leading-[1.7] rtl:tracking-normal">{t(c.title, ctx.lang)}</span>
                  {t(c.subtitle, ctx.lang) ? <span className="mt-1 block text-xs uppercase tracking-[0.18em] text-t-muted-fg rtl:text-sm rtl:tracking-normal">{t(c.subtitle, ctx.lang)}</span> : null}
                </span>
                <ArrowUpRight className="size-6 shrink-0 text-t-muted-fg transition group-hover:text-t-primary rtl:-scale-x-100" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Masonry product card with hover image swap ---------- */
const RATIOS = ["aspect-[3/4]", "aspect-square", "aspect-[4/5]"];

function MasonryCard({ product, ctx, ratio }: { product: ProductDTO; ctx: SiteContext; ratio: string }) {
  const name = t(product.name, ctx.lang);
  const hasVariants = product.variants.length > 0;
  const pct = salePercent(product.price, product.comparePrice);
  const swap = product.images[1] && product.images[1] !== product.images[0] ? product.images[1] : null;
  return (
    <article className="group break-inside-avoid">
      {/* the name link below is the card's one tab stop; this duplicate image link is skipped by keyboard and
          screen readers (it used to announce the same product name twice per card) */}
      <Link href={`/shop/${product.slug}`} className="relative block overflow-hidden bg-t-muted" tabIndex={-1} aria-hidden="true">
        {/* hover swap only with a real second photo: fading to the same image read as a flicker.
            mix-blend-multiply tints white studio backgrounds with the muted tile colour, so packshots on
            white no longer dissolve into the white page (tile edge lost); dark photos are unaffected. */}
        <Img src={product.images[0]} alt={name} className={cn("w-full object-cover mix-blend-multiply transition duration-500", swap && "group-hover:opacity-0", ratio)} />
        {swap ? <Img src={swap} alt="" className={cn("absolute inset-0 w-full object-cover opacity-0 mix-blend-multiply transition duration-500 group-hover:opacity-100", ratio)} aria-hidden="true" /> : null}
        {/* bdi keeps "-18%" in that order in Urdu (it rendered "18%-") */}
        {pct ? (
          <span className="absolute start-0 top-0 bg-t-primary px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-t-primary-fg">
            <bdi dir="ltr">-{pct}%</bdi>
          </span>
        ) : null}
      </Link>
      <div className="mt-3 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
        <h3 className="min-w-0 text-sm font-medium rtl:text-base rtl:leading-8">
          <Link href={`/shop/${product.slug}`} className="hover:text-t-primary">
            {name}
          </Link>
        </h3>
        <PriceTag price={minPrice(product)} comparePrice={hasVariants ? null : product.comparePrice} size="sm" showPercent={false} />
      </div>
    </article>
  );
}

async function Products({ ctx }: TemplatePageProps) {
  const d = sectionData<FeaturedData>(ctx, featuredProductsSection);
  if (!d) return null;
  const products = await loadProducts(ctx, d);
  if (!products.length) return null;
  return (
    <section id="featured" className="border-y border-t-border py-20 sm:py-28">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} className="mb-12 [&_h2]:font-light" />
        <div className="columns-2 gap-4 space-y-8 sm:gap-6 lg:columns-3">
          {products.map((p, i) => (
            <MasonryCard key={p.id} product={p} ctx={ctx} ratio={RATIOS[i % RATIOS.length]} />
          ))}
        </div>
        <div className="mt-12 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-outline text-t-fg" />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Banner: full-bleed image + caption card ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = sectionData<BannerData>(ctx, bannerSection);
  if (!d) return null;
  const title = t(d.title, ctx.lang);
  if (!title) return null;
  return (
    <section id="banner" className="relative flex min-h-[26rem] items-center overflow-hidden bg-t-dark">
      <Img src={d.image} alt="" className="absolute inset-0 h-full w-full object-cover" fallback={<Leaf className="size-20 opacity-20" />} />
      <div className="absolute inset-0 bg-black/20" aria-hidden="true" />
      <Container className="relative py-16">
        <div className={cn("max-w-md bg-t-bg p-7 sm:p-9", d.align === "left" && "ms-auto")}>
          {t(d.eyebrow, ctx.lang) ? <span className={LABEL}>{t(d.eyebrow, ctx.lang)}</span> : null}
          <h2 className="font-heading mt-3 text-2xl font-light leading-tight tracking-tight sm:text-3xl rtl:leading-[1.7] rtl:tracking-normal">{title}</h2>
          <p className="mt-3 text-sm leading-7 text-t-muted-fg rtl:text-base rtl:leading-9">{t(d.text, ctx.lang)}</p>
          <div className="mt-6">
            <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary" />
          </div>
        </div>
      </Container>
    </section>
  );
}

/** About: square highlight icons and a flat image (no drop shadow), matching the square, hairline style. */
const ABOUT_FLAT = "[&_span.rounded-full]:rounded-none [&_img]:shadow-none";

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        promo: () => <PromoStrip ctx={ctx} className="bg-t-muted text-t-fg" />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="list" className="py-20 sm:py-28 [&_h2]:font-light [&_span]:rounded-none" />,
        about: () => <AboutBlock ctx={ctx} variant="centered" className={cn("border-y border-t-border bg-t-muted py-20 sm:py-28 [&_h2]:font-light", ABOUT_FLAT)} />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="py-16 sm:py-20 [&_dd]:font-light" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="single" className="py-20 sm:py-28 [&_h2]:font-light" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="border-t border-t-border py-20 sm:py-28 [&_h2]:font-light" />,
        // the FAQ above already ends with generous bottom padding; a full top padding here left a ~200px gap
        cta: () => <CtaBlock ctx={ctx} variant="split" buttonClassName="t-btn t-btn-accent" className="pb-16 pt-4 sm:pb-20 sm:pt-4 [&_h2]:font-light" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
