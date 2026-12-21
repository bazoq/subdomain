/**
 * blades-04 "Kitchen Steel" (#604) — Chef knives, clean and modern.
 * Brief: white header with a thin nav and teal hover underline, cart right; minimal hero with the knife on white,
 * headline left and feature chips; features as a hairline comparison grid; craft story as 3 vertical cards;
 * clean grid, steel-grey accents, teal buttons.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, ChefHat, Hourglass, Ruler, Utensils } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { ctaSection, featuresSection, heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, craftSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, badgeLabel, RichText, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, ui, type Lang } from "@/lib/i18n";
import { gridSizes } from "@/lib/responsive-image";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock } from "@/modules/shared/ui";
import { CartButton, CartDrawer, EcommerceProviders, PriceTag, ProductCard, QuickAddButton, attributeValue, effectivePrice, isInStock, minPrice, sui, type ProductCardProps, type ProductDTO } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";

async function loadProducts(ctx: SiteContext, mode: string, count: number): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Math.floor(Number(count) || 8)));
  if (mode === "newest") return (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  const featured = await getFeaturedProducts(ctx.tenant.id, take);
  if (featured.length >= take) return featured;
  // Top up a short featured list with other products so the 4-column grid never shows half-empty rows.
  const seen = new Set(featured.map((p) => p.id));
  const extra = (await getProducts(ctx.tenant.id, { sort: "featured", take })).items.filter((p) => !seen.has(p.id));
  return [...featured, ...extra].slice(0, take);
}

/** Blade length / size from the product spec table (kitchen knives are sold by length). */
function lengthOf(p: ProductDTO, lang: Lang): string | null {
  // only length/size keys: a bare "blade" match also caught "Blade material" and showed steel names next to a ruler
  const kv = [...p.specs, ...p.attributes].find((x) => /length|size/i.test(x.key) && x.value);
  return kv ? attributeValue(kv, lang) : null;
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
          className={cn(
            // opaque white bar (brief: white header); the shared variant is 95% translucent
            "bg-t-bg",
            // thin nav with a teal underline: desktop nav only, so the mobile drawer's links keep their own roomy styling
            "[&>div>nav]:gap-0 [&>div>nav_a]:rounded-none [&>div>nav_a]:border-b-2 [&>div>nav_a]:border-transparent [&>div>nav_a]:px-4 [&>div>nav_a]:text-[13px] [&>div>nav_a]:font-semibold [&>div>nav_a]:tracking-wide rtl:[&>div>nav_a]:text-sm rtl:[&>div>nav_a]:tracking-normal",
            "[&>div>nav_a:hover]:border-t-primary [&>div>nav_a:hover]:bg-transparent [&>div>nav_a:hover]:text-t-primary [&>div>nav_a[aria-current=page]]:border-t-primary",
          )}
          rightSlot={<CartButton ctx={lc} mode="drawer" className="hover:bg-t-muted" />}
        />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="light" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: knife on white, chips under the headline ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  return (
    <section className="relative bg-t-bg">
      <Container className="grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.25em] text-t-primary rtl:text-sm rtl:tracking-normal">
              <span className="h-px w-8 bg-t-primary" aria-hidden="true" />
              {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.4rem] rtl:mt-12 rtl:leading-[1.6] rtl:tracking-normal">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-t-muted-fg rtl:leading-[2.2]">{t(h.subtitle, lang)}</p>
          {/* phones: equal full-width buttons instead of two ragged widths */}
          <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-fg" />
          </div>
          {h.badges?.length ? (
            <ul className="mt-9 flex flex-wrap gap-2">
              {h.badges.map((b, i) => (
                <li key={i} className="inline-flex items-center gap-2 rounded-full border border-t-border bg-t-muted px-3.5 py-1.5 text-sm font-semibold text-t-fg">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
                    <Icon name={b.icon} />
                  </span>
                  {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="relative">
          {/* soft steel "floor" shadow under the knife (a full blurred disc showed as a grey box around the white image) */}
          <div className="absolute inset-x-12 -bottom-3 h-8 rounded-[50%] bg-t-accent/30 blur-xl" aria-hidden="true" />
          {/* full container width until the two columns (lg), then the 0.95fr column (~560px in the 1280px container) */}
          <Img
            src={h.image}
            alt=""
            priority
            sizes="(min-width: 1280px) 560px, (min-width: 1024px) 45vw, (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)"
            className="relative aspect-[16/10] w-full rounded-[var(--t-radius)] border border-t-border bg-t-bg object-cover lg:aspect-[4/3]"
            fallback={<Utensils className="size-16 text-t-accent" />}
          />
        </div>
      </Container>
      <div className="h-px w-full bg-gradient-to-r from-transparent via-t-accent to-transparent" aria-hidden="true" />
    </section>
  );
}

/**
 * `sizes` of a tile photo in a list whose columns follow the item count (Collections, CraftCards): 4+ items 1 → 2 → 4
 * columns, 3 items 1 → 3 (at md), otherwise 1 → 2. `gap` is the grid gap in px; tiles have a 1px border.
 */
function tileSizes(count: number, gap: number): string {
  if (count >= 4) return gridSizes({ base: 1, sm: 2, lg: 4, gap, gapSm: gap, inset: 2 });
  if (count === 3) return gridSizes({ base: 1, md: 3, gap, gapSm: gap, inset: 2 });
  return gridSizes({ base: 1, sm: 2, gap, gapSm: gap, inset: 2 });
}

/**
 * `sizes` of a collection photo: the grid cell once the tiles stand side by side (sm; md for 3 tiles), before that the
 * fixed-width photo at the start of a row card (112px on phones, 240px at 640-767px for 3 tiles).
 */
function collectionSizes(count: number): string {
  const from = count === 3 ? 768 : 640;
  const grid = tileSizes(count, 20)
    .split(", ")
    .filter((s) => Number(/^\(min-width: (\d+)px\)/.exec(s)?.[1] ?? 0) >= from);
  return [...grid, ...(count === 3 ? ["(min-width: 640px) 240px"] : []), "112px"].join(", ");
}

/* ---------- Collections: quiet bordered tiles (row cards on phones) ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  const three = d.items.length === 3;
  return (
    <section id="collections" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} align="left" />
        {/* column count follows the tile count so tablets never show a lone orphan tile (3 tiles: 1 column, then 3) */}
        <ul className={cn("grid gap-3 sm:gap-5", d.items.length >= 4 ? "sm:grid-cols-2 lg:grid-cols-4" : three ? "md:grid-cols-3" : "sm:grid-cols-2")}>
          {d.items.map((it, i) => {
            const sub = t(it.subtitle, lang);
            return (
              <li key={i}>
                {/* while the tiles stack in one column they are compact rows (photo at the start, text beside it): three
                    full-width photo tiles were ~1,100px of scrolling on a phone before the first product */}
                <SmartLink
                  href={it.href || "/shop"}
                  ctx={ctx}
                  className={cn(
                    "group flex h-full overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-card transition hover:border-t-primary",
                    three ? "md:flex-col" : "sm:flex-col",
                  )}
                >
                  <Img
                    src={it.image}
                    alt=""
                    sizes={collectionSizes(d.items.length)}
                    className={cn(
                      "aspect-square w-28 shrink-0 self-stretch bg-t-muted object-cover",
                      three ? "sm:aspect-[16/10] sm:w-60 md:aspect-[5/4] md:w-full" : "sm:aspect-[5/4] sm:w-full",
                    )}
                    fallback={<ChefHat className="size-10 text-t-accent" />}
                  />
                  <div className={cn("flex min-w-0 flex-1 flex-col justify-center p-4", three ? "md:justify-start md:p-5" : "sm:justify-start sm:p-5")}>
                    <h3 className="font-heading text-lg font-bold group-hover:text-t-primary">{t(it.title, lang)}</h3>
                    {sub ? <p className="mt-1 text-sm text-t-muted-fg">{sub}</p> : null}
                    <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-t-primary sm:mt-4">
                      {t(ui.shop, lang)} <ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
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

/* ---------- Product card: minimal, quick-add on the image edge ---------- */
/** Photo width in the home grid (2 columns, 4 from md, gap-x-5, 1px border); listing grids pass their own via `imageSizes`. */
const HOME_CARD_SIZES = gridSizes({ base: 2, md: 4, gap: 20, inset: 2 });

function SteelCard({
  product,
  ctx,
  quickAdd = true,
  imageSizes = HOME_CARD_SIZES,
  className,
}: {
  product: ProductDTO;
  ctx: ProductCardProps["ctx"];
  quickAdd?: boolean;
  imageSizes?: string;
  className?: string;
}) {
  const lang = ctx.lang;
  const name = t(product.name, lang);
  const href = `/shop/${product.slug}`;
  const inStock = isInStock(product);
  const hasVariants = product.variants.length > 0;
  const mto = product.madeToOrder;
  // one-click add only where nothing has to be chosen first: options, and the advance / lead time of a made-to-order
  // piece, are picked on the product page (the card itself is the link there)
  const direct = inStock && !hasVariants && !mto;
  const lowest = minPrice(product);
  // a variant with its own price makes the product-level compare price meaningless (same rule as the shared card)
  const compare = product.variants.every((v) => effectivePrice(product, v) === product.price) ? product.comparePrice : null;
  const size = lengthOf(product, lang);
  return (
    // subgrid rows (image / name / price): prices line up across a row even when one name or one sale badge wraps
    <article className={cn("group relative row-span-3 grid grid-rows-subgrid gap-0", className)}>
      <div className="relative overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-muted transition group-hover:border-t-primary">
        <Img
          src={product.images[0]}
          alt=""
          sizes={imageSizes}
          crop={1}
          className="aspect-square w-full object-cover motion-safe:transition motion-safe:duration-500 motion-safe:group-hover:scale-[1.04]"
          fallback={<Utensils className="size-10 text-t-accent" />}
        />
        {mto ? (
          // prepared after the order (lead time, advance): never shown as ready stock
          <span className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-full bg-t-dark/85 px-2.5 py-0.5 text-[11px] font-semibold text-t-dark-fg rtl:text-[13px] rtl:leading-6">
            <Hourglass className="size-3" aria-hidden="true" />
            {t(sui.madeToOrder, lang)}
          </span>
        ) : null}
        {!inStock ? (
          <span className="absolute inset-0 flex items-center justify-center bg-t-bg/70">
            <span className="rounded-full bg-t-dark px-3 py-1 text-xs font-semibold uppercase tracking-wide text-t-dark-fg rtl:text-[13px] rtl:tracking-normal">{t(ui.outOfStock, lang)}</span>
          </span>
        ) : null}
        {size ? (
          <span className="absolute bottom-2 start-2 inline-flex items-center gap-1 rounded-full bg-t-bg/90 px-2 py-0.5 text-[11px] font-semibold text-t-fg rtl:text-xs">
            <Ruler className="size-3 text-t-primary" aria-hidden="true" /> {/* bdi = dir auto: "103 cm" stays LTR, "103 سینٹی میٹر" reads RTL */}
            <bdi>{size}</bdi>
          </span>
        ) : null}
      </div>
      {/* z-10: above the stretched title link, so a tap on "+" adds instead of opening the product */}
      {quickAdd && direct ? <QuickAddButton product={product} lang={lang} className="absolute end-2 top-2 z-10 transition max-lg:p-2! max-lg:[&>span]:sr-only lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100" /> : null}
      <div className="pt-3">
        {product.category ? <span className="text-xs text-t-muted-fg rtl:text-sm rtl:leading-loose">{t(product.category.name, lang)}</span> : null}
        <h3 className="font-heading mt-0.5 line-clamp-2 text-[15px] font-semibold leading-snug rtl:text-base rtl:leading-loose">
          {/* one link for the whole card (stretched over it): one tab stop and one name per product */}
          <Link
            href={href}
            className="outline-none after:absolute after:inset-0 after:content-[''] hover:text-t-primary focus-visible:after:rounded-[var(--t-radius)] focus-visible:after:ring-2 focus-visible:after:ring-t-primary focus-visible:after:ring-offset-2"
          >
            {name}
            {/* the photo overlay is visual only, so screen readers get the stock state here */}
            {!inStock ? <span className="sr-only"> ({t(ui.outOfStock, lang)})</span> : null}
          </Link>
        </h3>
      </div>
      <div className="pt-2">
        <PriceTag price={lowest} comparePrice={compare} from={hasVariants && lowest < product.price ? t(sui.from, lang) : undefined} size="sm" lang={lang} />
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
    <section id="products" className="border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className="mb-0" />
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-outline text-t-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
        </div>
        {/* 2 then 4 columns: product counts are multiples of 4, so a 3-column tablet grid left an orphan row */}
        <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4">
          {products.map((p) => (
            <SteelCard key={p.id} product={p} ctx={ctx} />
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Craft: three vertical cards ---------- */
function CraftCards({ ctx }: TemplatePageProps) {
  const d = section(ctx, craftSection);
  if (!d) return null;
  const lang = ctx.lang;
  const images = (d.images ?? []).filter(Boolean);
  const steps = d.steps ?? [];
  return (
    <section id="craft" className="py-16 sm:py-20">
      <Container>
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
          <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} align="left" className="mb-0" />
          <RichText value={d.body} lang={lang} className="text-t-muted-fg" />
        </div>
        {steps.length ? (
          <ol className={cn("mt-12 grid gap-6", steps.length >= 4 ? "sm:grid-cols-2 lg:grid-cols-4" : steps.length === 3 ? "md:grid-cols-3" : "sm:grid-cols-2")}>
            {steps.map((s, i) => (
              <li key={i} className="flex h-full flex-col overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-card">
                {/* 4:3 only once the cards sit side by side (3 steps: one column up to md, see Collections) */}
                <Img
                  src={images[i] ?? images[0]}
                  alt=""
                  sizes={tileSizes(steps.length, 24)}
                  className={cn("aspect-[16/10] w-full bg-t-muted object-cover", steps.length === 3 ? "sm:aspect-[2/1] md:aspect-[4/3]" : "sm:aspect-[4/3]")}
                  fallback={<Utensils className="size-10 text-t-accent" />}
                />
                <div className="flex flex-1 flex-col p-6">
                  {/* the <ol> already announces the step number, so the visual "01" is hidden from screen readers */}
                  <span className="font-heading text-sm font-bold tracking-[0.2em] text-t-muted-fg" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-heading mt-2 text-lg font-bold">{t(s.title, lang)}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-t-muted-fg">{t(s.text, lang)}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : null}
      </Container>
    </section>
  );
}

/* ---------- Features: hairline comparison grid ---------- */
function ComparisonFeatures({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuresSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="features" className="border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={lang} />
        <ul className="grid gap-px overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-border sm:grid-cols-2 lg:grid-cols-4">
          {d.items.map((it, i) => (
            <li key={i} className="flex flex-col gap-3 bg-t-card p-7">
              <span className="flex items-center justify-between gap-2">
                <span className="flex size-10 items-center justify-center rounded-[var(--t-radius)] bg-t-primary/10 text-t-primary [&_svg]:size-5" aria-hidden="true">
                  <Icon name={it.icon} />
                </span>
                <Check className="size-5 text-t-primary" aria-hidden="true" />
              </span>
              <h3 className="font-heading text-base font-bold">{t(it.title, lang)}</h3>
              <p className="text-sm leading-relaxed text-t-muted-fg">{t(it.text, lang)}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Banner: split with a steel frame ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = section(ctx, bannerSection);
  if (!d) return null;
  const lang = ctx.lang;
  const title = t(d.title, lang);
  if (!title) return null;
  return (
    <section id="banner" className="py-16 sm:py-20">
      <Container className="grid items-center gap-10 lg:grid-cols-2">
        <div className={cn(d.align === "left" && "lg:order-2")}>
          {t(d.eyebrow, lang) ? <span className="t-eyebrow">{t(d.eyebrow, lang)}</span> : null}
          <h2 className="font-heading mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl rtl:mt-9 rtl:leading-[1.8] rtl:tracking-normal">{title}</h2>
          <p className="mt-4 max-w-lg text-t-muted-fg">{t(d.text, lang)}</p>
          <div className="mt-7">
            <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
          </div>
        </div>
        <div className={cn("relative", d.align === "left" && "lg:order-1")}>
          <div className="absolute -inset-2 rounded-[var(--t-radius)] border border-t-accent/60" aria-hidden="true" />
          <Img
            src={d.image}
            alt=""
            sizes={gridSizes({ base: 1, lg: 2, gap: 40, gapSm: 40 })}
            className="relative aspect-[16/10] w-full rounded-[var(--t-radius)] bg-t-muted object-cover lg:aspect-[4/3]"
            fallback={<ChefHat className="size-14 text-t-accent" />}
          />
        </div>
      </Container>
    </section>
  );
}

/* ---------- CTA: navy steel wash over the photo, teal button (the default black/60 wash + grey accent button looked muddy) ---------- */
function SteelCta({ ctx }: TemplatePageProps) {
  const hasImage = Boolean(section(ctx, ctaSection)?.image);
  return <CtaBlock ctx={ctx} variant="card" overlayClassName="bg-t-dark/80" buttonClassName={hasImage ? "t-btn t-btn-primary" : undefined} />;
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
        craft: () => <CraftCards ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => <ComparisonFeatures ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="split" />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light />,
        testimonials: () => (
          // 3 cards: the shared 2-column tablet step left a lone third card, so 1 column until md, then 3
          <TestimonialsBlock ctx={ctx} variant="grid" columns={3} take={3} className="sm:[&>div>div.grid]:grid-cols-1 md:[&>div>div.grid]:grid-cols-3" />
        ),
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className="border-t border-t-border bg-t-muted" />,
        cta: () => <SteelCta ctx={ctx} />,
      })}
    </>
  );
}

/**
 * The minimal steel card on /shop, category pages and the PDP's "You may also like" too, so the inner pages match the
 * home grid instead of the shared boxed card. The shared grid's row gap is tighter than the home grid's gap-y-8, so the
 * card adds its own bottom space. The stacked list layout keeps the shared row card.
 */
function ShopCard(props: ProductCardProps) {
  if (props.layout === "list") return <ProductCard {...props} />;
  return <SteelCard product={props.product} ctx={props.ctx} quickAdd={props.showQuickAdd ?? false} imageSizes={props.imageSizes} className={cn("pb-4 sm:pb-3", props.className)} />;
}

export const components: TemplateComponents = { Layout, Home, ProductCard: ShopCard };
