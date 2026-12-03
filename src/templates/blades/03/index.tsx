/**
 * blades-03 "Edge Outdoors" (#603) — Rugged outdoor & hunting knives.
 * Brief: olive header with condensed uppercase nav and an orange "Shop" button; outdoor photo hero with a CSS
 * topographic-line overlay, condensed caps headline and spec badges; product cards with a blade length / steel /
 * weight micro-specs row; features as an icon list on olive; gear-store grid, sharp corners, orange CTAs, dark olive footer.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Compass, Layers, Mountain, Ruler, Weight } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, craftSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, badgeLabel, RichText, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, ui, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock } from "@/modules/shared/ui";
import { CartButton, CartDrawer, EcommerceProviders, PriceTag, QuickAddButton, attributeValue, isInStock, minPrice, sui, type ProductDTO } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";

/* topographic contour lines from theme tokens */
const TOPO: React.CSSProperties = {
  backgroundImage:
    "repeating-radial-gradient(ellipse at 30% 65%, transparent 0 22px, color-mix(in srgb, var(--t-accent) 40%, transparent) 22px 23px), repeating-radial-gradient(ellipse at 85% 15%, transparent 0 30px, color-mix(in srgb, var(--t-accent) 30%, transparent) 30px 31px)",
};

/* condensed caps headings; Urdu (Nastaliq) keeps normal tracking so letters still join */
const CAPS = "[&_h2]:uppercase [&_h2]:tracking-tight [&_h2]:font-extrabold rtl:[&_h2]:tracking-normal";

async function loadProducts(ctx: SiteContext, mode: string, count: number): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Math.floor(Number(count) || 8)));
  if (mode === "newest") return (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  const featured = await getFeaturedProducts(ctx.tenant.id, take);
  if (featured.length >= take) return featured;
  // Top up a short featured list with other products so the gear grid never shows half-empty rows.
  const seen = new Set(featured.map((p) => p.id));
  const extra = (await getProducts(ctx.tenant.id, { sort: "featured", take })).items.filter((p) => !seen.has(p.id));
  return [...featured, ...extra].slice(0, take);
}

function spec(p: ProductDTO, re: RegExp, lang: Lang): string | null {
  const kv = [...p.specs, ...p.attributes].find((x) => re.test(x.key) && x.value);
  return kv ? attributeValue(kv, lang) : null;
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="accent" />
        <SiteHeader
          ctx={ctx}
          variant="dark"
          cta={{ label: ui.shop, href: "/shop" }}
          className={cn(
            "[&>div>a>span]:uppercase [&>div>a>span]:tracking-tight [&_.t-btn]:uppercase [&_.t-btn]:tracking-wider rtl:[&_.t-btn]:tracking-normal",
            // condensed caps nav: desktop nav only (the mobile drawer's <nav> keeps its own roomy styling); Urdu keeps normal tracking
            "[&>div>nav_a]:rounded-none [&>div>nav_a]:font-heading [&>div>nav_a]:text-base [&>div>nav_a]:uppercase [&>div>nav_a]:tracking-wider rtl:[&>div>nav_a]:tracking-normal [&>div>nav_a[aria-current=page]]:text-t-accent",
          )}
          rightSlot={<CartButton ctx={lc} mode="drawer" className="rounded-none hover:bg-t-dark-fg/10" />}
        />
        {/* inner-page titles (shop, product, checkout, 404) in the same condensed caps as the home headings */}
        <main id="main" className="flex-1 [&_h1]:uppercase [&_h1]:tracking-tight rtl:[&_h1]:tracking-normal">
          {children}
        </main>
        {/* footer wordmark in the same condensed caps as the header logo */}
        <SiteFooter ctx={ctx} variant="dark" className="[&>div>div:first-child>a>span]:uppercase [&>div>div:first-child>a>span]:tracking-tight" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  return (
    <section className="relative overflow-hidden bg-t-dark text-t-dark-fg">
      <Img src={h.image} alt="" priority className="absolute inset-0 h-full w-full object-cover opacity-60" fallback={<Mountain className="size-24 text-t-accent/20" />} />
      <div className="absolute inset-0 opacity-70 mix-blend-screen" style={TOPO} aria-hidden="true" />
      {/* darkest behind the copy: mirrored in RTL (the Urdu copy sits on the right); below lg the copy spans the full
          width, so the far end stays dark enough for white text over a bright sky photo */}
      <div className="absolute inset-0 bg-gradient-to-r from-t-dark via-t-dark/70 to-t-dark/20 max-lg:via-t-dark/75 max-lg:to-t-dark/55 rtl:bg-gradient-to-l" aria-hidden="true" />
      <Container className="relative py-24 lg:py-36">
        <div className="max-w-2xl">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 border-s-4 border-t-accent ps-3 text-sm font-bold uppercase tracking-[0.25em] rtl:tracking-normal text-t-accent">
              <Compass className="size-4" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-6 break-words text-5xl font-extrabold uppercase leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl rtl:leading-[1.5] rtl:tracking-normal">{t(h.title, lang)}</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-dark-fg/80">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary uppercase tracking-wider rtl:tracking-normal" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline uppercase tracking-wider rtl:tracking-normal text-t-dark-fg" />
          </div>
          {h.badges?.length ? (
            <ul className="mt-10 flex flex-wrap gap-2">
              {h.badges.map((b, i) => (
                <li key={i} className="inline-flex items-center gap-2 border border-t-accent/60 bg-t-dark/60 px-3 py-1.5 text-xs font-bold uppercase tracking-widest rtl:tracking-normal text-t-dark-fg">
                  <span className="text-t-accent [&_svg]:size-4">
                    <Icon name={b.icon} />
                  </span>
                  {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Collections: gear-store grid ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="collections" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} align="left" className={CAPS} />
        <ul className={cn("grid gap-4 sm:grid-cols-2", d.items.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
          {d.items.map((it, i) => {
            const sub = t(it.subtitle, lang);
            // odd count on the 2-column tablet grid: the last card spans the row (wider, shorter image) instead of sitting alone
            const wide = d.items.length % 2 === 1 && i === d.items.length - 1;
            return (
              <li key={i} className={cn(wide && "sm:max-lg:col-span-2")}>
                <SmartLink href={it.href || "/shop"} ctx={ctx} className="group block border border-t-border bg-t-card transition hover:border-t-primary">
                  <div className="relative overflow-hidden">
                    {/* 16:9 on phones keeps the stacked tiles short; 4:3 from sm */}
                    <Img src={it.image} alt="" className={cn("aspect-[16/9] w-full object-cover transition duration-500 group-hover:scale-105 sm:aspect-[4/3]", wide && "sm:max-lg:aspect-[8/3]")} fallback={<Mountain className="size-12 text-t-muted-fg/50" />} />
                    <span className="absolute inset-x-0 bottom-0 h-1 bg-t-primary" aria-hidden="true" />
                  </div>
                  <div className="flex items-center justify-between gap-3 p-4">
                    <div>
                      <h3 className="font-heading text-xl font-bold uppercase tracking-wide">{t(it.title, lang)}</h3>
                      {sub ? <p className="text-sm text-t-muted-fg">{sub}</p> : null}
                    </div>
                    <ArrowRight className="size-5 shrink-0 text-t-primary transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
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

/* ---------- Gear card with micro-specs row ---------- */
function GearCard({ product, ctx }: { product: ProductDTO; ctx: SiteContext }) {
  const lang = ctx.lang;
  const name = t(product.name, lang);
  const href = `/shop/${product.slug}`;
  const inStock = isInStock(product);
  const hasVariants = product.variants.length > 0;
  const lowest = minPrice(product);
  const micro = [
    { Icon: Ruler, v: spec(product, /length|blade/i, lang) },
    { Icon: Layers, v: spec(product, /steel|material/i, lang) },
    { Icon: Weight, v: spec(product, /weight/i, lang) },
  ].filter((m): m is { Icon: typeof Ruler; v: string } => Boolean(m.v));
  return (
    // 5 subgrid rows (photo, category, title, specs, price): the spec strips and price rows of a grid row line up
    // even when one title or one steel name wraps to a second line; mb-* stands in for the grid's row gap, which
    // the subgrid would otherwise repeat between its own rows
    <article className="group row-span-5 mb-3 grid grid-rows-subgrid border border-t-border bg-t-card transition hover:border-t-primary hover:shadow-md sm:mb-5">
      {/* the title link below is the card's keyboard/screen-reader target; the photo link is a mouse shortcut only */}
      <Link href={href} tabIndex={-1} aria-hidden="true" className="relative block overflow-hidden bg-t-muted">
        <Img src={product.images[0]} alt="" className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105" fallback={<Mountain className="size-12 text-t-muted-fg/50" />} />
        {!inStock ? (
          <span className="absolute inset-0 flex items-center justify-center bg-t-bg/60">
            <span className="bg-t-dark px-3 py-1 text-xs font-bold uppercase tracking-wide text-t-dark-fg">{t(ui.outOfStock, lang)}</span>
          </span>
        ) : null}
      </Link>
      {/* every row renders (empty when there is no category / no specs) so each card keeps the same row order */}
      <span className="px-4 pt-4 text-[11px] font-bold uppercase tracking-[0.12em] sm:tracking-[0.2em] rtl:tracking-normal text-t-primary">{product.category ? t(product.category.name, lang) : null}</span>
      {/* line-clamp on the link, not the h3: the clamp's overflow:hidden on the h3 clipped the link's focus outline */}
      <h3 className="font-heading px-4 text-lg font-bold uppercase leading-tight tracking-wide">
        <Link href={href} className="line-clamp-2 hover:text-t-primary">
          {name}
        </Link>
      </h3>
      {micro.length ? (
        <ul className="mx-4 mt-3 flex flex-wrap content-start gap-x-4 gap-y-1 border-y border-t-border py-2 text-[11px] font-semibold uppercase tracking-wide text-t-muted-fg">
          {micro.map((m, i) => (
            // a value that wraps ("440C stainless steel" on a phone card) keeps its icon on the first line
            <li key={i} className="inline-flex items-start gap-1">
              <m.Icon className="mt-px size-3.5 shrink-0 text-t-primary" /> <span dir="auto">{m.v}</span>
            </li>
          ))}
        </ul>
      ) : (
        <span aria-hidden="true" />
      )}
      {/* narrow cards: price above a full-width button; wide cards: side by side (the button wraps below when tight) */}
      <div className="flex flex-col gap-3 self-end px-4 pb-4 pt-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-2">
        {/* the visual "out of stock" overlay sits in the aria-hidden photo link */}
        {!inStock ? <span className="sr-only">{t(ui.outOfStock, lang)}</span> : null}
        <PriceTag price={lowest} comparePrice={hasVariants ? null : product.comparePrice} from={hasVariants && lowest < product.price ? t(sui.from, lang) : undefined} className="[&>span]:whitespace-nowrap" />
        {inStock && !hasVariants ? (
          <QuickAddButton product={product} lang={lang} className="w-full whitespace-nowrap uppercase tracking-wider rtl:tracking-normal lg:ms-auto lg:w-auto" />
        ) : inStock ? (
          <Link href={href} className="t-btn t-btn-outline w-full whitespace-nowrap px-3 py-2 text-sm uppercase tracking-wider rtl:tracking-normal lg:ms-auto lg:w-auto">
            {t(ui.viewDetails, lang)}
          </Link>
        ) : null}
      </div>
    </article>
  );
}

async function Products({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredProductsSection);
  if (!d) return null;
  const loaded = await loadProducts(ctx, d.mode, d.count);
  if (!loaded.length) return null;
  // an odd count (e.g. 5 in stock) would leave one orphan card on the 2-column grid: drop the last one
  const products = loaded.length > 2 && loaded.length % 2 === 1 ? loaded.slice(0, -1) : loaded;
  return (
    <section id="products" className="border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className={cn("mb-0", CAPS)} />
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary uppercase tracking-wider rtl:tracking-normal" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
        {/* 2 columns up to lg, then 4: the default 8 (or any even count) always fills full rows; 3 columns left 3+3+2.
            No row gap: the cards are subgrids, their bottom margin spaces the rows (the negative margin drops the last one) */}
        <div className="-mb-3 grid grid-cols-2 gap-x-3 sm:-mb-5 sm:gap-x-5 lg:grid-cols-4">
          {products.map((p) => (
            <GearCard key={p.id} product={p} ctx={ctx} />
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Craft: field notes with stencil-numbered steps ---------- */
function CraftNotes({ ctx }: TemplatePageProps) {
  const d = section(ctx, craftSection);
  if (!d) return null;
  const lang = ctx.lang;
  const images = (d.images ?? []).filter(Boolean).slice(0, 2);
  const steps = d.steps ?? [];
  return (
    <section id="craft" className="py-16 sm:py-20">
      <Container className="grid gap-10 lg:grid-cols-2 lg:items-center">
        <div className="relative">
          <div className="absolute -inset-3 opacity-40" style={TOPO} aria-hidden="true" />
          {/* two portraits side by side; square below lg, where each half-width 3:4 photo stood ~470px tall on a tablet */}
          <div className={cn("relative grid gap-3", images.length === 2 && "grid-cols-2")}>
            {(images.length ? images : [""]).map((src, i) => (
              <Img key={i} src={src} alt="" className={cn("w-full border-2 border-t-secondary object-cover", images.length === 2 ? cn("aspect-square lg:aspect-[3/4]", i === 1 ? "mt-8" : "mb-8") : "aspect-[4/3]")} fallback={<Mountain className="size-16 text-t-muted-fg/50" />} />
            ))}
          </div>
        </div>
        <div>
          <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} align="left" className={cn("mb-5", CAPS)} />
          <RichText value={d.body} lang={lang} className="text-t-muted-fg" />
          {steps.length ? (
            <ol className="mt-8 space-y-5">
              {steps.map((s, i) => (
                <li key={i} className="flex gap-4">
                  <span className="font-heading flex size-11 shrink-0 items-center justify-center border-2 border-t-primary text-lg font-extrabold text-t-primary">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="font-heading text-lg font-bold uppercase tracking-wide">{t(s.title, lang)}</h3>
                    <p className="mt-0.5 text-sm text-t-muted-fg">{t(s.text, lang)}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : null}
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
        <div className={cn("grid items-stretch overflow-hidden bg-t-dark text-t-dark-fg lg:grid-cols-2", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          {/* p-6 on phones: at 320 px p-8 left 224 px and the "Shop outdoor gear" button wrapped (its tracking is also wide, not wider, below sm) */}
          <div className="relative p-6 sm:p-12">
            <div className="absolute inset-0 opacity-40 mix-blend-screen" style={TOPO} aria-hidden="true" />
            <div className="relative">
              {t(d.eyebrow, lang) ? <span className="border-s-4 border-t-accent ps-3 text-xs font-bold uppercase tracking-[0.25em] rtl:tracking-normal text-t-accent">{t(d.eyebrow, lang)}</span> : null}
              <h2 className="font-heading mt-4 text-4xl font-extrabold uppercase leading-none tracking-tight sm:text-5xl rtl:leading-[1.5] rtl:tracking-normal">{title}</h2>
              <p className="mt-4 max-w-lg text-t-dark-fg/80">{t(d.text, lang)}</p>
              <div className="mt-8">
                <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary uppercase tracking-wide rtl:tracking-normal sm:tracking-wider" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
              </div>
            </div>
          </div>
          {/* lg: the photo fills the copy column's height instead of its intrinsic (often portrait) size stretching the row */}
          <div className="relative lg:min-h-[22rem]">
            <Img src={d.image} alt="" className="aspect-[4/3] w-full object-cover sm:aspect-[16/9] lg:absolute lg:inset-0 lg:aspect-auto lg:h-full" fallback={<Mountain className="size-16 text-t-accent/40" />} />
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
        promo: () => <PromoStrip ctx={ctx} className="[&_p]:font-heading [&_p]:text-lg [&_p]:uppercase [&_p]:tracking-wider rtl:[&_p]:tracking-normal" />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        craft: () => <CraftNotes ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        // icon list on olive, laid out in two columns so it fills the band instead of a narrow off-centre strip
        features: () => (
          <FeaturesBlock
            ctx={ctx}
            variant="list"
            light
            className={cn("[&_h3]:uppercase [&_h3]:tracking-wide rtl:[&_h3]:tracking-normal [&_ul]:grid [&_ul]:max-w-5xl [&_ul]:gap-x-12 [&_ul]:gap-y-8 [&_ul]:space-y-0 sm:[&_ul]:grid-cols-2", CAPS)}
          />
        ),
        about: () => <AboutBlock ctx={ctx} variant="image-left" className={cn("[&_img]:rounded-none [&_img]:border-2 [&_img]:border-t-secondary [&_img]:shadow-none [&_.t-btn]:uppercase [&_.t-btn]:tracking-wider rtl:[&_.t-btn]:tracking-normal", CAPS)} />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="border-t border-t-dark-fg/10" />,
        // 4 reviews in a 4/2-column grid: always full rows (5 reviews in 3 columns left an orphan row)
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={4} take={4} className={cn("bg-t-muted", CAPS)} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className={CAPS} />,
        // olive band (with or without a photo; the shared dark+primary wash turned muddy brown here) and the template's
        // orange all-caps CTA button, which also stays visible because the band is never the primary colour
        cta: () => (
          <CtaBlock
            ctx={ctx}
            variant="banner"
            overlayClassName="bg-t-dark/90"
            buttonClassName="t-btn t-btn-primary uppercase tracking-wider rtl:tracking-normal"
            className="bg-t-dark text-t-dark-fg [&_h2]:text-4xl [&_h2]:font-extrabold [&_h2]:uppercase [&_h2]:tracking-tight sm:[&_h2]:text-5xl rtl:[&_h2]:leading-[1.6] rtl:[&_h2]:tracking-normal"
          />
        ),
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
