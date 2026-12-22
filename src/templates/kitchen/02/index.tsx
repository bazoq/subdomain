/**
 * kitchen-02 "ChefLine" (#102) — Bold, high-energy appliance store.
 * Brief: two-tier retail header (utility bar with phone/WhatsApp, main bar with a big search field and cart,
 * category mega-strip below); full-width promo slider built from hero.slides with side deal tiles; yellow
 * coupon ribbon; dense product grid with red price tags and an always-visible Add button; compact retail
 * rhythm, thick section dividers, dark footer band with COD/payment badges.
 *
 * Round 5 (owner design bar: a first-time shopper on a phone): the phone hero shows its photo as a clear strip above
 * the copy (it was dimmed to a murk behind it); the collections slot lists the store's departments ("Shop by
 * category") instead of repeating the hero's deal tiles; the deal tiles sit side by side on phones; and the trust band
 * steps aside on a page whose "Why us" section already makes the same promises.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, BadgePercent, Banknote, ChevronRight, Flame, ShieldCheck, Truck, Zap } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, promoSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { ls, t, ui, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { gridSizes } from "@/lib/responsive-image";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, SiteFooter, StatsBlock, TestimonialsBlock, sectionData } from "@/modules/shared/ui";
import type { HeadingData, LinkData, PromoData } from "@/modules/shared/ui/section-types";
import { CartDrawer, EcommerceProviders, ProductGrid } from "@/modules/ecommerce/ui";
import { fmt } from "@/modules/ecommerce/ui/strings";
import { getCategories, getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";
import type { ProductDTO } from "@/modules/ecommerce/types";
import { RetailHeader, SlideTrack } from "./islands";
import { headerCtx } from "@/templates/client-ctx";

const SLIDE = ls("Slide", "سلائیڈ");
const PROMOS = ls("Promotions", "پروموشنز");
const SHOP_NOW = ls("Shop now", "ابھی خریدیں");
/** trust band above the footer: store-wide promises (the ui dictionary's "In Stock" / "Track Order" read as
 *  product states and a dead action here — there is no order-tracking page) */
const TRUST = {
  label: ls("Our promises", "ہمارے وعدے"),
  delivery: ls("Nationwide delivery", "ملک بھر میں ڈیلیوری"),
  genuine: ls("Genuine products", "اصلی مصنوعات"),
  support: ls("Fast WhatsApp support", "فوری واٹس ایپ سپورٹ"),
};

/* ---------- ecommerce pack section shapes ---------- */
type CollectionItem = { title: LocalizedString; subtitle?: LocalizedString; image?: string; href: string };
type CollectionsData = HeadingData & { items?: CollectionItem[] };
type FeaturedData = HeadingData & { mode?: string; count?: number; cta?: LinkData };
type BannerData = HeadingData & { text?: LocalizedString; image?: string; cta?: LinkData; align?: string };

async function loadProducts(ctx: SiteContext, d: FeaturedData): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Number(d.count) || 8));
  if (d.mode === "newest") return (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  const featured = await getFeaturedProducts(ctx.tenant.id, take);
  // top up from the catalogue ("featured" sort keeps featured items first) so a shop with only 3 featured
  // products does not leave an empty slot in the 4-column grid
  const items = featured.length >= take ? featured : (await getProducts(ctx.tenant.id, { sort: "featured", take })).items;
  return fullRows(items, 4);
}

/** trim to complete rows (never below one row) so the dense grids never end on a lone card */
function fullRows<T>(items: T[], perRow: number): T[] {
  return items.length > perRow ? items.slice(0, items.length - (items.length % perRow)) : items;
}

/**
 * Retail product-card look for every ProductCard on the site (home grid, /shop, categories, related products), so
 * the brief's "red price tag + always-visible Add" is not limited to the home page: square 2px-bordered cards and a
 * red price (the PriceTag amount is a <bdi>). The shared card itself keeps the labelled Add / "Choose options"
 * button and stacks the price over a full-width button on narrow cards, so no layout overrides are needed here.
 */
const CARDS =
  "[&_article.t-card]:rounded-none [&_article.t-card]:border-2 [&_article.t-card]:border-t-border [&_article.t-card_bdi.font-heading]:text-t-primary";

/**
 * Shared-block section titles (features, about, reviews, FAQ, contact) in the template's own heading voice: uppercase
 * extra-bold at the same size as the featured and collections bars; the sentence-case bold titles read as a different site.
 * Urdu has no letter case, so only the weight applies there. Inner-page titles get the same voice: the store page
 * title (container > div > h1: /shop, categories, /cart, /checkout, /order) and the shared muted page hero (/contact).
 * Product names (PDP h1, container > grid > div > h1) keep their own case.
 */
const PAGE_H1 = "[&_.t-container>div>h1]:font-extrabold [&_.t-container>div>h1]:uppercase [&_section.bg-t-muted>div>h1]:font-extrabold [&_section.bg-t-muted>div>h1]:uppercase";
const TITLES = `[&_.t-section-title]:text-2xl [&_.t-section-title]:font-extrabold [&_.t-section-title]:uppercase sm:[&_.t-section-title]:text-3xl ${PAGE_H1}`;

/**
 * Small red text on the grey #f3f4f6 bands (FAQ and contact-page eyebrows, outline buttons, ink links): the theme ink is
 * the raw #dc2626, which is AA on white but 4.39:1 on the grey. Muted bands get the ink 12% deeper (about 5.4:1) through
 * the shared `--t-ink` hook; cards inside them reset it to the page ink.
 */
const MUTED_INK = "[&_.bg-t-muted]:[--t-ink:color-mix(in_srgb,var(--t-primary-ink),#000_12%)]";

/** desktop column class for a short list: as many columns as items (max 4), so a row is never half empty */
const COLS: Record<number, string> = { 1: "lg:grid-cols-1", 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" };

/*
 * Image `sizes` (Img turns them into an Unsplash srcSet). The hero is a 1.9fr / 1fr grid with a 16px gap from lg:
 * the slide is 0.655 and a deal tile 0.345 of the container minus the gap (787 / 414px once the container stops at
 * 1280px); below lg the slide is full width and the tiles are two columns (gap 12px on phones, 16px from sm).
 */
const SLIDE_SIZES = "(min-width: 1280px) 787px, (min-width: 1024px) calc((100vw - 80px) * 0.66), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)";
const TILE_SIZES = "(min-width: 1280px) 414px, (min-width: 1024px) calc((100vw - 80px) * 0.35), (min-width: 640px) calc(50vw - 32px), calc(50vw - 22px)";
const FULL_SIZES = gridSizes({ base: 1 });
/** the deal banner photo: half of the block from lg, full width when stacked */
const BANNER_SIZES = gridSizes({ base: 1, lg: 2, gap: 0, gapSm: 0 });

/* ---------- Layout ---------- */
async function Layout({ ctx, children }: TemplateLayoutProps) {
  const cats = await getCategories(ctx.tenant.id);
  const fromDb = cats.map((c) => ({ label: t(c.name, ctx.lang), href: `/shop/c/${c.slug}` }));
  const fromSection = (sectionData<CollectionsData>(ctx, collectionsSection)?.items ?? []).map((c) => ({ label: t(c.title, ctx.lang), href: c.href || "/shop" }));
  const categories = (fromDb.length ? fromDb : fromSection).slice(0, 8);
  return (
    <EcommerceProviders ctx={ctx}>
      {/* shared-module buttons (card Add, PDP, contact, CTA band) take the template's uppercase bold label style */}
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg [--t-btn-case:uppercase] [--t-btn-weight:700]">
        <AnnouncementBar ctx={ctx} variant="accent" />
        <RetailHeader ctx={headerCtx(ctx)} categories={categories} />
        <main id="main" className={cn("flex-1", CARDS, TITLES, MUTED_INK)}>{children}</main>
        {/* trust band above the dark footer, a named region (it sat outside every landmark).
            The divider sits on the full-width band (on the padded container it overshot the content edges);
            phones get a 2 x 2 grid instead of three ragged centred lines; wrapped Urdu labels get Nastaliq leading.
            A page that has the "Why us" features section (the home page) makes the same four promises there, so the
            band is hidden on it instead of repeating them a second time */}
        <section aria-label={t(TRUST.label, ctx.lang)} className="border-b border-t-dark-fg/10 bg-t-dark text-t-dark-fg [body:has(main_#features)_&]:hidden">
          <Container className={cn("items-center gap-x-8 gap-y-3 py-5 text-xs font-bold uppercase tracking-wide sm:flex sm:flex-wrap sm:justify-center rtl:text-sm rtl:leading-loose rtl:tracking-normal", ctx.settings.commerce.codEnabled ? "grid grid-cols-2" : "flex flex-wrap justify-center")}>
            {ctx.settings.commerce.codEnabled ? (
              <span className="inline-flex items-center gap-2">
                <Banknote className="size-4 shrink-0 text-t-accent" /> {t(ui.cashOnDelivery, ctx.lang)}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-2">
              <Truck className="size-4 shrink-0 text-t-accent" /> {t(TRUST.delivery, ctx.lang)}
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="size-4 shrink-0 text-t-accent" /> {t(TRUST.genuine, ctx.lang)}
            </span>
            <span className="inline-flex items-center gap-2">
              <Zap className="size-4 shrink-0 text-t-accent" /> {t(TRUST.support, ctx.lang)}
            </span>
          </Container>
        </section>
        <SiteFooter ctx={ctx} variant="dark" />
        <CartDrawer ctx={{ lang: ctx.lang }} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: promo slider (scroll-snap) + side deal tiles ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const collections = sectionData<CollectionsData>(ctx, collectionsSection)?.items ?? [];
  const tiles = collections.slice(0, 2);
  // Slides after the first get their own promo copy from the collections the side tiles do not show (e.g.
  // "Sale · Up to 40% off"); repeating the hero subtitle on every extra slide read as the same banner 3 times.
  // Without spare collections, one extra slide with the subtitle is kept (the brief asks for 2 promo slides).
  const extras = collections.slice(2);
  const images = [h.image, ...(h.slides ?? [])].filter((s): s is string => Boolean(s));
  const frames = (images.length ? images : [""]).slice(0, 1 + Math.max(1, Math.min(3, extras.length)));
  return (
    <section className="bg-t-muted py-4 sm:py-6">
      <Container className={cn("grid gap-4", tiles.length > 0 && "lg:grid-cols-[1.9fr_1fr]")}>
        {/* min-w-0: the scroll-snap track is N slides wide; without it the grid column grows to fit every slide,
            pushing the deal tiles off-screen on desktop and clipping the slide copy on phones */}
        <div className="min-w-0">
          <SlideTrack count={frames.length} label={t(PROMOS, lang)} labels={frames.map((_, i) => `${t(SLIDE, lang)} ${i + 1}`)}>
            {frames.map((src, i) => {
              const promo = i > 0 ? extras[i - 1] : undefined;
              const eyebrow = promo ? t(promo.subtitle, lang) : t(h.eyebrow, lang);
              return (
                <div key={i} className="relative flex w-full shrink-0 snap-center flex-col bg-t-dark text-t-dark-fg sm:flex-row sm:items-center" role="group" aria-roledescription="slide" aria-label={`${t(SLIDE, lang)} ${i + 1} / ${frames.length}`}>
                  {/* phones: the photo is a clear 2:1 strip above the copy. Behind the full-width phone copy it had to be
                      dimmed to a murk (85-60% dark wash). From sm it fills the slide behind a side gradient whose far
                      half stays clear */}
                  {src ? (
                    <div className="relative aspect-[2/1] w-full shrink-0 sm:absolute sm:inset-0 sm:aspect-auto">
                      <Img src={src} alt="" priority={i === 0} sizes={tiles.length ? SLIDE_SIZES : FULL_SIZES} className="absolute inset-0 h-full w-full object-cover" fallback={<Flame className="size-16 opacity-25" />} />
                    </div>
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-r from-t-dark via-t-dark/80 to-t-dark/20 max-sm:hidden rtl:bg-gradient-to-l" aria-hidden="true" />
                  {/* phones: the copy panel fills the rest of the slide (slides share the tallest height) and centres
                      its copy; the eyebrow keeps its chip width there (self-start) */}
                  <div className="relative w-full px-5 py-6 max-sm:flex max-sm:flex-1 max-sm:flex-col max-sm:justify-center sm:px-10 sm:py-16 lg:py-20">
                    {eyebrow ? <span className="inline-block self-start bg-t-accent px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-widest text-t-accent-fg rtl:text-xs rtl:tracking-normal">{eyebrow}</span> : null}
                    {i === 0 ? (
                      <>
                        <h1 className="font-heading mt-4 max-w-xl text-3xl font-extrabold uppercase leading-[1.05] sm:text-5xl rtl:leading-[1.6]">{t(h.title, lang)}</h1>
                        <p className="mt-4 max-w-lg text-sm text-t-dark-fg/80 sm:text-base rtl:leading-loose">{t(h.subtitle, lang)}</p>
                      </>
                    ) : (
                      <p className="font-heading mt-4 max-w-xl text-2xl font-extrabold uppercase leading-tight sm:text-4xl rtl:leading-[1.6]">{promo ? t(promo.title, lang) : t(h.subtitle, lang)}</p>
                    )}
                    {/* phones: the two CTAs wrap onto two lines, so both take the full width instead of two ragged lengths */}
                    <div className="mt-6 flex flex-wrap gap-2 max-sm:[&>*]:w-full">
                      {promo ? (
                        <Link href={promo.href || "/shop"} className="t-btn t-btn-primary font-extrabold uppercase">
                          {t(SHOP_NOW, lang)} <ArrowRight className="size-4 rtl:rotate-180" />
                        </Link>
                      ) : (
                        <>
                          <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary font-extrabold uppercase" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
                          <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-accent font-extrabold uppercase" />
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </SlideTrack>
          {h.badges?.length ? (
            <ul className={cn("mt-3 grid gap-2", h.badges.length === 1 ? "grid-cols-1" : "grid-cols-2", h.badges.length === 3 && "sm:grid-cols-3", h.badges.length >= 4 && "sm:grid-cols-4")}>
              {h.badges.slice(0, 4).map((b, i) => (
                <li key={i} className="flex items-center gap-2 bg-t-card px-3 py-2.5 text-xs font-bold uppercase">
                  <Icon name={b.icon} className="size-4 shrink-0 text-t-primary" /> {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {/* side deal tiles; phones show them side by side (two stacked 144px tiles pushed the shop further down) */}
        <div className={cn("grid gap-3 sm:gap-4 lg:grid-cols-1", tiles.length > 1 && "grid-cols-2")}>
          {tiles.map((c, i) => (
            <Link key={i} href={c.href || "/shop"} className={cn("group relative flex min-h-28 flex-1 items-end overflow-hidden rounded-[var(--t-radius)] p-3 sm:min-h-36 sm:p-4", i === 0 ? "bg-t-primary text-t-primary-fg" : "bg-t-accent text-t-accent-fg")}>
              {/* multiply: the photo only darkens the tile colour. A plain 30% overlay of a bright kitchen photo washed the
                  red tile out to ~#e06262, where its white 11-12px copy fell to 3.4:1 (now above 4.5:1). Grayscale: a colour photo
                  multiplied into the yellow tile turned it lime-green; a grey one only darkens the brand colour */}
              <Img src={c.image} alt="" sizes={TILE_SIZES} className="absolute inset-0 h-full w-full object-cover opacity-30 mix-blend-multiply grayscale transition group-hover:scale-105 group-hover:opacity-40" fallback={<span />} />
              <div className="relative rtl:leading-loose">
                {t(c.subtitle, lang) ? <span className="text-[11px] font-bold uppercase tracking-widest rtl:text-xs rtl:tracking-normal">{t(c.subtitle, lang)}</span> : null}
                <p className="font-heading text-lg font-extrabold uppercase leading-tight sm:text-xl rtl:leading-[1.7]">{t(c.title, lang)}</p>
                <span className="mt-1 inline-flex items-center gap-1 text-xs font-bold uppercase underline">
                  {t(ui.shop, lang)} <ChevronRight className="size-3.5 rtl:rotate-180" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Promo: yellow coupon ribbon ---------- */
function CouponRibbon({ ctx }: TemplatePageProps) {
  const d = sectionData<PromoData>(ctx, promoSection);
  if (!d) return null;
  const text = t(d.text, ctx.lang);
  if (!text) return null;
  return (
    <section id="promo" className="py-4">
      <Container>
        <div className="flex flex-col items-center justify-between gap-3 bg-t-accent px-5 py-4 text-t-accent-fg sm:flex-row" style={d.bg ? { backgroundColor: d.bg } : undefined}>
          <p className="flex items-center gap-2 text-center font-heading text-base font-extrabold uppercase sm:text-start sm:text-lg">
            <BadgePercent className="size-5 shrink-0" /> {text}
          </p>
          <div className="flex shrink-0 items-center gap-3">
            {d.code ? (
              // the label is sr-only text: aria-label on a plain span is ignored (and would hide the code itself)
              <span className="border-2 border-dashed border-current px-3 py-1 font-mono text-sm font-extrabold tracking-[0.2em]">
                <span className="sr-only">{t(ui.couponCode, ctx.lang)}: </span>
                {d.code}
              </span>
            ) : null}
            <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary whitespace-nowrap px-4 py-2 text-sm font-extrabold uppercase" />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Collections: shop by category ---------- */
const BY_CATEGORY = ls("Shop by category", "زمرہ کے لحاظ سے خریداری");
const ONE_PRODUCT = ls("1 product", "1 پروڈکٹ");
const N_PRODUCTS = ls("{n} products", "{n} مصنوعات");

/**
 * The collections section's items (New arrivals / Best sellers / Sale) already show in the hero, as the two deal tiles
 * and the extra slides, so this grid listed the same three links a second time. Its place on the home page now lists
 * the store's departments instead: the top-level categories that have products (photo, name, product count). Phones
 * had no category structure on the home page (the category strip is desktop only). The heading is the template's own,
 * as the section's title describes its promo items. Without categories, and with no hero showing the items, the items
 * are listed under the section heading as before.
 */
async function Collections({ ctx }: TemplatePageProps) {
  const d = sectionData<CollectionsData>(ctx, collectionsSection);
  if (!d) return null;
  const lang = ctx.lang;
  const cats = (await getCategories(ctx.tenant.id)).filter((c) => !c.parentId && c.productCount > 0).slice(0, 8);
  const items = cats.length
    ? cats.map((c) => ({ title: t(c.name, lang), subtitle: fmt(t(c.productCount === 1 ? ONE_PRODUCT : N_PRODUCTS, lang), { n: c.productCount }), image: c.imageUrl ?? undefined, href: `/shop/c/${c.slug}` }))
    : section(ctx, heroSection)
      ? []
      : (d.items ?? []).map((c) => ({ title: t(c.title, lang), subtitle: t(c.subtitle, lang), image: c.image, href: c.href || "/shop" }));
  if (!items.length) return null;
  const eyebrow = cats.length ? "" : t(d.eyebrow, lang);
  const title = cats.length ? t(BY_CATEGORY, lang) : t(d.title, lang);
  return (
    <section id="collections" className="border-y-4 border-t-muted py-12 sm:py-14">
      <Container>
        {/* same retail heading bar as the featured grid below (uppercase title over a thick red rule): the shared
            centred sentence-case heading read as a different site next to it */}
        {title ? (
          <div className="mb-6 border-b-4 border-t-primary pb-3">
            {eyebrow ? <span className="t-eyebrow rtl:text-sm rtl:leading-8 rtl:tracking-normal">{eyebrow}</span> : null}
            <h2 className={cn("font-heading text-2xl font-extrabold uppercase sm:text-3xl rtl:leading-[1.6]", eyebrow && "rtl:mt-1")}>{title}</h2>
          </div>
        ) : null}
        {/* 3 tiles: one column until they fit three across (2 columns at sm left an orphan tile) */}
        <ul className={cn("grid grid-cols-1 gap-3", items.length === 3 ? "md:grid-cols-3" : "sm:grid-cols-2", COLS[Math.min(4, items.length)])}>
          {items.map((c, i) => (
            <li key={i}>
              <Link href={c.href} className="group flex items-center gap-3 border-2 border-t-muted bg-t-card p-3 transition hover:border-t-primary">
                <Img src={c.image} alt="" sizes="64px" crop={1} width={64} height={64} className="size-16 shrink-0 object-cover" fallback={<Flame className="size-6 text-t-primary/40" />} />
                <span className="min-w-0 flex-1">
                  {/* two lines, not an ellipsis: "KITCHEN TOOLS" was cut to "KITCHEN TO…" in the 3-across tiles at 768px */}
                  <span className="font-heading line-clamp-2 text-sm font-extrabold uppercase group-hover:text-t-primary-ink">{c.title}</span>
                  {c.subtitle ? <span className="block truncate text-xs text-t-muted-fg">{c.subtitle}</span> : null}
                </span>
                <ChevronRight className="size-4 shrink-0 text-t-muted-fg transition group-hover:text-t-primary-ink rtl:rotate-180" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured products: dense grid, red prices, Add always visible ---------- */
async function Products({ ctx }: TemplatePageProps) {
  const d = sectionData<FeaturedData>(ctx, featuredProductsSection);
  if (!d) return null;
  const products = await loadProducts(ctx, d);
  if (!products.length) return null;
  return (
    <section id="featured" className="bg-t-muted py-12 sm:py-16">
      <Container>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b-4 border-t-primary pb-3">
          <h2 className="font-heading flex items-center gap-2 text-2xl font-extrabold uppercase sm:text-3xl">
            <Flame className="size-6 text-t-primary" /> {t(d.title, ctx.lang)}
          </h2>
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary px-4 py-2 text-sm font-extrabold uppercase" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
        {/* card look comes from CARDS on <main>. 8 cards: 2 columns on phones, 4 from md (3 columns left a 3+3+2
            orphan row at tablet width); the shared card stacks price over a full-width button when the card is narrow.
            Under the "Featured products" bar a "Featured" chip on most cards (beside the discount chip) said nothing
            new, so it is hidden unless the section lists the newest products. */}
        <ProductGrid
          products={products}
          ctx={ctx}
          columns={4}
          showQuickAdd
          hideFeaturedBadge={d.mode !== "newest"}
          className="gap-2 sm:grid-cols-2 sm:gap-3 md:grid-cols-4"
        />
      </Container>
    </section>
  );
}

/* ---------- Banner: deal block ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = sectionData<BannerData>(ctx, bannerSection);
  if (!d) return null;
  const title = t(d.title, ctx.lang);
  if (!title) return null;
  return (
    <section id="banner" className="py-12 sm:py-16">
      <Container>
        <div className={cn("grid overflow-hidden bg-t-dark text-t-dark-fg lg:grid-cols-2", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          <div className="flex flex-col items-start justify-center p-7 sm:p-10">
            {t(d.eyebrow, ctx.lang) ? <span className="inline-block bg-t-accent px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-widest text-t-accent-fg rtl:text-xs rtl:tracking-normal">{t(d.eyebrow, ctx.lang)}</span> : null}
            <h2 className="font-heading mt-4 text-2xl font-extrabold uppercase leading-tight sm:text-4xl rtl:leading-[1.6]">{title}</h2>
            <p className="mt-3 max-w-md text-sm text-t-dark-fg/80 sm:text-base rtl:leading-loose">{t(d.text, ctx.lang)}</p>
            <div className="mt-6">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary font-extrabold uppercase" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          {/* the image fills the row instead of sizing it: a square photo used to stretch the block to ~600px and
              leave a tall empty dark panel under the copy. Stacked (below lg) it is a wide strip: 4:3 at tablet width
              was a ~540px photo under the copy */}
          <div className="relative aspect-[16/10] sm:aspect-[2/1] lg:aspect-auto lg:min-h-80">
            <Img src={d.image} alt="" sizes={BANNER_SIZES} className="absolute inset-0 h-full w-full object-cover" fallback={<Flame className="size-14 opacity-25" />} />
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
        promo: () => <CouponRibbon ctx={ctx} />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        // phones: 2 x 2 compact tiles instead of four tall stacked cards (dense retail rhythm)
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="py-12 sm:py-16 [&_li]:rounded-none [&_li]:border-2 [&_li]:border-t-muted [&_span]:rounded-none max-sm:[&_li]:p-4 max-sm:[&_ul]:grid-cols-2 max-sm:[&_ul]:gap-3" />,
        // square icon chips and a flat photo, matching the square, border-led retail styling
        about: () => <AboutBlock ctx={ctx} variant="split" className="border-y-4 border-t-muted py-12 sm:py-16 [&_img]:rounded-none [&_img]:shadow-none [&_li>span]:rounded-none" />,
        stats: () => <StatsBlock ctx={ctx} variant="cards" light className="[&_.t-card]:rounded-none [&_.t-card]:border-white/10! [&_.t-card]:bg-white/5!" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={3} take={3} className="py-12 sm:py-16 [&_.t-card]:rounded-none" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted py-12 sm:py-16" />,
        // the band title in the uppercase extra-bold voice of the hero, banner and section bars (it was sentence-case bold)
        cta: () => <CtaBlock ctx={ctx} variant="banner" className="py-12 sm:py-16 [&_h2]:font-extrabold [&_h2]:uppercase" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
