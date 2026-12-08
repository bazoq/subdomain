/**
 * blades-02 "Steelcraft Heritage" (#602) — Museum-like, light, collectors.
 * Brief: parchment header with a centered serif logo + small crest icon and the nav below; museum-plaque hero with
 * centered headline, sword image on a neutral plinth and two CTAs; products presented as "exhibits" with catalogue
 * numbers; craft section as a two-column essay with images; square corners, thin rules, catalogue feel, maroon accents.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Swords } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { featuresSection, heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, craftSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Img, badgeLabel, RichText, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock } from "@/modules/shared/ui";
import { CartButton, CartDrawer, EcommerceProviders, PriceTag, ProductCard, QuickAddButton, effectivePrice, isInStock, minPrice, sui, type ProductCardProps, type ProductDTO } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

async function loadProducts(ctx: SiteContext, mode: string, count: number): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Math.floor(Number(count) || 8)));
  if (mode === "newest") return (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  const featured = await getFeaturedProducts(ctx.tenant.id, take);
  if (featured.length >= take) return featured;
  // fewer featured pieces than the section asks for (e.g. 3 of 8 left a lone centred card on phones): fill up with the
  // rest of the catalogue, featured first, so the grid shows the requested count
  const filled = (await getProducts(ctx.tenant.id, { sort: "featured", take })).items;
  return filled.length > featured.length ? filled : featured;
}

/* catalogue-style heading: small caps eyebrow between rules, serif title */
function PlaqueHeading({ eyebrow, title, lang, align = "center", className }: { eyebrow?: LocalizedString | string; title?: LocalizedString; lang: "en" | "ur"; align?: "center" | "left"; className?: string }) {
  const ttl = t(title, lang);
  const eb = t(eyebrow, lang);
  if (!ttl && !eb) return null;
  return (
    <div className={cn("mb-10 max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      {eb ? (
        <span className={cn("flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] rtl:text-sm rtl:tracking-normal text-t-primary", align === "center" && "justify-center")}>
          <span className="h-px w-8 bg-t-border" aria-hidden="true" />
          {eb}
          <span className="h-px w-8 bg-t-border" aria-hidden="true" />
        </span>
      ) : null}
      {ttl ? <h2 className="font-heading mt-3 text-3xl font-medium sm:text-4xl">{ttl}</h2> : null}
    </div>
  );
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      {/* the shared inner pages (shop, product, contact, checkout) set bold heading weights; the catalogue look keeps the
          EB Garamond titles at medium weight on every page, like the home sections */}
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg [&_main_h1]:font-medium [&_main_h2]:font-medium">
        <AnnouncementBar ctx={ctx} variant="dark" />
        {/* masthead: centered crest + serif logotype (desktop) */}
        <div className="hidden border-b border-t-border bg-t-bg lg:block">
          <Container className="flex flex-col items-center py-5">
            <Link href="/" className="flex flex-col items-center gap-2" aria-label={ctx.tenant.name}>
              {ctx.settings.branding.logoUrl ? (
                <Img src={ctx.settings.branding.logoUrl} alt={ctx.tenant.name} loading="eager" className="h-12 w-auto max-w-56 object-contain" />
              ) : (
                <>
                  <span className="flex size-9 items-center justify-center border border-t-primary text-t-primary">
                    <Swords className="size-4" />
                  </span>
                  <span className="font-heading text-3xl font-medium tracking-[0.12em] uppercase">{ctx.tenant.name}</span>
                </>
              )}
            </Link>
          </Container>
        </div>
        {/* Urdu: no caps on the nav (the drawer's only Latin link read "ENGLISH", the desktop switch "English") */}
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={null}
          className="bg-t-bg lg:[&>div]:h-12 lg:[&>div]:justify-center lg:[&>div>a:first-child]:hidden [&_nav_a]:rounded-none [&_nav_a]:font-heading [&_nav_a]:text-base [&_nav_a]:uppercase [&_nav_a]:tracking-[0.15em] rtl:[&_nav_a]:tracking-normal rtl:[&_nav_a]:normal-case [&_nav_a:hover]:bg-transparent [&_nav_a:hover]:text-t-primary"
          rightSlot={<CartButton ctx={lc} mode="drawer" className="rounded-none" />}
        />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="light" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: museum plaque ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  return (
    <section className="bg-t-bg py-16 sm:py-24">
      <Container className="text-center">
        {t(h.eyebrow, lang) ? (
          <span className="inline-flex max-w-full items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-t-primary sm:gap-3 sm:text-xs sm:ltr:tracking-[0.35em] rtl:text-sm rtl:tracking-normal">
            <span className="h-px w-5 shrink-0 bg-t-border sm:w-10" aria-hidden="true" />
            {t(h.eyebrow, lang)}
            <span className="h-px w-5 shrink-0 bg-t-border sm:w-10" aria-hidden="true" />
          </span>
        ) : null}
        <h1 className={cn("font-heading mx-auto mt-6 max-w-3xl text-4xl font-medium leading-[1.1] sm:text-5xl lg:text-6xl", lang === "ur" && "mt-8 leading-[1.6]")}>{t(h.title, lang)}</h1>
        {t(h.subtitle, lang) ? <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p> : null}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary min-w-56 justify-center" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
          <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline min-w-56 justify-center text-t-fg" />
        </div>
        {/* exhibit on a plinth */}
        <div className="relative mx-auto mt-14 max-w-4xl">
          {/* display case: a framed photo filling a fixed ratio, so portrait and landscape uploads both read as one exhibit */}
          <div className="mx-auto w-[86%] border border-t-border bg-t-card p-1.5 sm:p-2.5">
            <Img src={h.image} alt="" priority className="aspect-[4/3] w-full object-cover sm:aspect-[16/8]" fallback={<Swords className="size-20 text-t-primary/30" />} />
          </div>
          <div className="mx-auto h-7 w-[92%] border border-t-border bg-t-muted shadow-lg" aria-hidden="true" />
          <div className="mx-auto h-3 w-[97%] border-x border-b border-t-border bg-t-border/60" aria-hidden="true" />
        </div>
        {h.badges?.length ? (
          <div className="mx-auto mt-8 inline-block border border-t-border bg-t-muted p-1.5">
            <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 border border-t-accent/60 px-6 py-2 text-xs uppercase tracking-[0.25em] rtl:text-sm rtl:tracking-normal text-t-muted-fg">
              {h.badges.map((b, i) => (
                <li key={i}>{badgeLabel(b.text, lang)}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </Container>
    </section>
  );
}

/* ---------- Collections: catalogue sections ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="collections" className="border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container>
        <PlaqueHeading eyebrow={d.eyebrow} title={d.title} lang={lang} />
        <ul className="flex flex-wrap justify-center gap-3 sm:gap-6">
          {d.items.map((it, i) => {
            const sub = t(it.subtitle, lang);
            const n = d.items.length;
            // an odd count on 2-up rows (phones, and tablets unless 3-up applies) gets a wide lead plate, so the rest fill
            // whole rows instead of leaving one small centred orphan
            const leadPhone = i === 0 && n % 2 === 1 && n > 1;
            const leadTablet = leadPhone && n % 3 !== 0;
            return (
              // tablets: 3 across when the count is a multiple of 3 (2-up left a giant centred orphan)
              <li
                key={i}
                className={cn(
                  leadPhone ? "w-full" : "w-[calc(50%-0.375rem)]",
                  n % 3 === 0 ? "sm:w-[calc(33.333%-1rem)]" : leadTablet ? "sm:w-full" : "sm:w-[calc(50%-0.75rem)]",
                  n % 4 === 0 ? "lg:w-[calc(25%-1.125rem)]" : "lg:w-[calc(33.333%-1rem)]",
                )}
              >
                <SmartLink href={it.href || "/shop"} ctx={ctx} className="group block h-full border border-t-border bg-t-card p-2 transition hover:border-t-primary sm:p-3">
                  <div className="relative bg-t-muted">
                    <Img
                      src={it.image}
                      alt=""
                      className={cn("w-full object-cover", leadPhone ? cn("aspect-[16/9] lg:aspect-[4/3]", !leadTablet && "sm:aspect-[4/3]") : "aspect-[4/3]")}
                      fallback={<Swords className="size-10 text-t-primary/40" />}
                    />
                    <span className="absolute start-2 top-2 bg-t-card px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-t-muted-fg">{ROMAN[i] ?? i + 1}</span>
                  </div>
                  <h3 className="font-heading mt-3 text-lg font-medium group-hover:text-t-primary sm:text-xl">{t(it.title, lang)}</h3>
                  {sub ? <p className="mt-0.5 text-sm text-t-muted-fg">{sub}</p> : null}
                </SmartLink>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Exhibit card with catalogue number ---------- */
/**
 * Card footer row by card width (container query), not by viewport: a 4-up grid at 1024 gives ~225px cards, where the
 * Urdu "38,000 روپے" + "شامل کریں" pair did not fit and the button covered the amount. Urdu needs the wider card.
 */
const ROW_EN = {
  foot: "@[13.5rem]:flex-row @[13.5rem]:flex-wrap @[13.5rem]:items-end @[13.5rem]:justify-between @[13.5rem]:gap-2",
  price: "@[13.5rem]:w-min @[13.5rem]:grow",
  btn: "@[13.5rem]:ms-auto @[13.5rem]:w-auto",
};
const ROW_UR = {
  foot: "@[16rem]:flex-row @[16rem]:flex-wrap @[16rem]:items-end @[16rem]:justify-between @[16rem]:gap-2",
  price: "@[16rem]:w-min @[16rem]:grow",
  btn: "@[16rem]:ms-auto @[16rem]:w-auto",
};

function ExhibitCard({ product, lang, index, showQuickAdd = true, className }: { product: ProductDTO; lang: "en" | "ur"; index?: number; showQuickAdd?: boolean; className?: string }) {
  const name = t(product.name, lang);
  const href = `/shop/${product.slug}`;
  const inStock = isInStock(product);
  const hasVariants = product.variants.length > 0;
  const lowest = minPrice(product);
  // same rule as the shared card: a variant with its own price makes the product-level compare price meaningless
  const comparePrice = product.variants.every((v) => effectivePrice(product, v) === product.price) ? product.comparePrice : null;
  // catalogue number: the SKU, else the position in the home grid (shop grids pass no index, so the number is left out)
  const cat = product.sku || (index !== undefined ? String(index + 1).padStart(3, "0") : "");
  const noLabel = lang === "ur" ? "نمبر" : "No.";
  const row = lang === "ur" ? ROW_UR : ROW_EN;
  return (
    <article className={cn("@container group flex w-full flex-col border border-t-border bg-t-card transition hover:border-t-primary", className)}>
      {/* the image link duplicates the title link, so it stays out of the tab order and the a11y tree */}
      <Link href={href} tabIndex={-1} aria-hidden="true" className="block bg-t-muted p-2.5 sm:p-4">
        {/* catalogue label in normal flow: an absolute label overlapped the photo (worst with Nastaliq line height) */}
        <span className="mb-2 flex min-h-5 items-center justify-between gap-2 text-t-muted-fg">
          {/* Urdu: 11px Nastaliq "نمبر" was barely legible */}
          <span className="truncate font-mono text-[11px] uppercase tracking-widest rtl:text-xs rtl:tracking-normal">
            {cat ? (
              <>
                {noLabel} <span dir="ltr">{cat}</span>
              </>
            ) : null}
          </span>
          {!inStock ? <span className="shrink-0 bg-t-dark px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide rtl:tracking-normal text-t-dark-fg">{t(ui.outOfStock, lang)}</span> : null}
        </span>
        <span className="block overflow-hidden border border-t-border/70 bg-t-card">
          <Img src={product.images[0]} alt={name} className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]" fallback={<Swords className="size-12 text-t-primary/40" />} />
        </span>
      </Link>
      <div className="flex flex-1 flex-col border-t border-t-border p-3 sm:p-4">
        {/* Urdu category at 14px (12px Nastaliq read as a smudge on phones) */}
        {product.category ? <span className="text-[11px] uppercase tracking-[0.25em] rtl:text-sm rtl:tracking-normal text-t-accent">{t(product.category.name, lang)}</span> : null}
        <h3 className="font-heading mb-3 mt-1 line-clamp-3 text-lg sm:line-clamp-2 font-medium leading-snug">
          <Link href={href} className="hover:text-t-primary">
            {name}
          </Link>
        </h3>
        <div className={cn("mt-auto flex flex-col gap-3 border-t border-dashed border-t-border pt-3", row.foot)}>
          {/* stacked price over a full-width button until the card is wide enough for one row; in the row the price
              is sized from its min-content (the nowrap amount), grows into the free space (the compare price / badge
              may wrap inside it), and a button that still does not fit wraps below instead of covering the amount */}
          <div className={cn("min-w-0", row.price)}>
            <PriceTag price={lowest} comparePrice={comparePrice} from={hasVariants && lowest < product.price ? t(sui.from, lang) : undefined} />
          </div>
          {!showQuickAdd || !inStock ? null : !hasVariants ? (
            <QuickAddButton product={product} lang={lang} className={cn("w-full shrink-0 whitespace-nowrap", row.btn)} />
          ) : (
            <Link href={href} className={cn("t-btn t-btn-outline w-full shrink-0 whitespace-nowrap px-3 py-2 text-sm", row.btn)}>
              {t(ui.viewDetails, lang)}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * The exhibit card on /shop, category pages and "You may also like" too (ProductGrid renders the template's
 * ProductCard), so the catalogue look carries past the home page. The stacked list layout keeps the shared row card.
 */
function ShopCard(props: ProductCardProps) {
  if (props.layout === "list") return <ProductCard {...props} />;
  return <ExhibitCard product={props.product} lang={props.ctx.lang} showQuickAdd={props.showQuickAdd} className={cn("h-full", props.className)} />;
}

async function Products({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredProductsSection);
  if (!d) return null;
  const products = await loadProducts(ctx, d.mode, d.count);
  if (!products.length) return null;
  return (
    <section id="products" className="py-16 sm:py-20">
      <Container>
        <PlaqueHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <div className="flex flex-wrap justify-center gap-3 sm:gap-5">
          {products.map((p, i) => (
            <div key={p.id} className={cn("flex w-[calc(50%-0.375rem)]", products.length % 3 !== 0 && products.length % 2 === 0 ? "sm:w-[calc(50%-0.625rem)]" : "sm:w-[calc(33.333%-0.834rem)]", products.length % 4 !== 0 && products.length % 3 === 0 ? "lg:w-[calc(33.333%-0.834rem)]" : "lg:w-[calc(25%-0.9375rem)]")}>
              <ExhibitCard product={p} lang={ctx.lang} index={i} />
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Craft: two-column essay ---------- */
function CraftEssay({ ctx }: TemplatePageProps) {
  const d = section(ctx, craftSection);
  if (!d) return null;
  const lang = ctx.lang;
  const images = (d.images ?? []).filter(Boolean).slice(0, 4);
  const steps = d.steps ?? [];
  return (
    <section id="craft" className="border-y border-t-border bg-t-muted py-16 sm:py-24">
      <Container className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <PlaqueHeading eyebrow={d.eyebrow} title={d.title} lang={lang} align="left" className="mb-6" />
          <RichText
            value={d.body}
            lang={lang}
            className={cn(
              "text-lg leading-8 text-t-fg/85",
              lang !== "ur" &&
                "[&>p:first-child::first-letter]:float-start [&>p:first-child::first-letter]:me-2 [&>p:first-child::first-letter]:font-heading [&>p:first-child::first-letter]:text-6xl [&>p:first-child::first-letter]:leading-[0.8] [&>p:first-child::first-letter]:text-t-primary",
            )}
          />
          {steps.length ? (
            <ol className="mt-8 divide-y divide-t-border border-y border-t-border">
              {steps.map((s, i) => (
                <li key={i} className="grid grid-cols-[3.5rem_1fr] gap-4 py-4">
                  <span className="font-heading text-2xl italic text-t-primary">{ROMAN[i] ?? i + 1}</span>
                  <div>
                    {/* Nastaliq needs extra line height, otherwise title and text collide */}
                    <h3 className={cn("font-heading text-lg font-medium", lang === "ur" && "leading-[2]")}>{t(s.title, lang)}</h3>
                    <p className={cn("mt-1 text-sm text-t-muted-fg", lang === "ur" && "mt-2 leading-7")}>{t(s.text, lang)}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : null}
        </div>
        {/* an odd count gets a wide lead photo so pairs fill whole rows; tablets show one row of squares
            (the full-width stack was ~1000px tall below lg) */}
        <div className={cn("grid grid-cols-2 gap-4 self-start", images.length >= 4 ? "sm:grid-cols-4" : images.length === 3 && "sm:grid-cols-3", "lg:grid-cols-2")}>
          {images.length ? (
            images.map((src, i) => {
              const lead = i === 0 && images.length % 2 === 1;
              return (
                <figure key={i} className={cn("border border-t-border bg-t-card p-2", lead && "col-span-2", lead && images.length > 1 && "sm:col-span-1 lg:col-span-2")}>
                  <Img src={src} alt="" className={cn("w-full object-cover", lead ? (images.length > 1 ? "aspect-[4/3] sm:aspect-square lg:aspect-[4/3]" : "aspect-[4/3]") : "aspect-square")} />
                </figure>
              );
            })
          ) : (
            <figure className="col-span-2 border border-t-border bg-t-card p-2">
              <Img src="" alt="" className="aspect-[4/3] w-full" fallback={<Swords className="size-16 text-t-primary/30" />} />
            </figure>
          )}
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
        <div className={cn("grid items-center gap-8 border-y border-t-border py-8 lg:grid-cols-2 lg:gap-12", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          {/* stacked below lg: text flush with the framed photo; side by side it gets breathing room from the rules */}
          <div className="lg:px-6">
            {/* block eyebrow so the title margin applies (the inline Urdu eyebrow collided with the title) */}
            {t(d.eyebrow, lang) ? <span className="block text-xs font-semibold uppercase tracking-[0.3em] rtl:text-sm rtl:tracking-normal text-t-primary">{t(d.eyebrow, lang)}</span> : null}
            <h2 className={cn("font-heading mt-3 text-3xl font-medium sm:text-4xl", lang === "ur" && "mt-6 leading-[1.7]")}>{title}</h2>
            {t(d.text, lang) ? <p className="mt-4 max-w-lg text-t-muted-fg">{t(d.text, lang)}</p> : null}
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          <div className="border border-t-border bg-t-card p-2">
            {/* a landscape plate while stacked (a 4:3 photo ran ~530px tall at tablet width) */}
            <Img src={d.image} alt="" className="aspect-[16/9] w-full object-cover lg:aspect-[4/3]" fallback={<Swords className="size-16 text-t-primary/30" />} />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
/** grid columns that fill whole rows for the current number of feature items */
function featureColumns(ctx: SiteContext): 2 | 3 | 4 {
  const n = (section(ctx, featuresSection)?.items ?? []).length;
  if (n === 2) return 2;
  if (n % 4 === 0 || n % 3 === 1) return 4;
  return 3;
}

const SERIF = "[&_h2]:font-medium ltr:[&_.t-eyebrow]:tracking-[0.3em]";

function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        promo: () => <PromoStrip ctx={ctx} className="border-y border-t-border [&_p]:font-heading [&_p]:text-lg" />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        craft: () => <CraftEssay ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={featureColumns(ctx)} className={cn("bg-t-muted [&_li]:rounded-none [&_li_span]:rounded-none [&_li_h3]:font-semibold", SERIF)} />,
        about: () => <AboutBlock ctx={ctx} variant="split" className={cn("[&_img]:rounded-none [&_img]:border [&_img]:border-t-border [&_img]:p-2 [&_img]:shadow-none [&_li>span:first-child]:rounded-none", SERIF)} />,
        stats: () => <StatsBlock ctx={ctx} variant="row" className="border-y border-t-border bg-t-muted" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="single" className={SERIF} />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className={cn("border-t border-t-border bg-t-muted", SERIF)} />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" className="[&_h2]:font-medium" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home, ProductCard: ShopCard };
