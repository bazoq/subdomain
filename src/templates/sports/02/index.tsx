/**
 * sports-02 "IronWorks" (#1002) — Fitness equipment, dark and heavy.
 * Brief: black header with a condensed logo and red underline nav; dark gym-photo hero cut by a red diagonal
 * stripe with a huge headline and a plate-chip badge row; product cards carry weight/size chips; features as a
 * red-numbered list; charcoal surfaces, amber prices, big type.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Dumbbell, Flame, Weight } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { brandsSection, featuresSection, heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, ui, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock } from "@/modules/shared/ui";
import { CartButton, CartDrawer, EcommerceProviders, PriceTag, QuickAddButton, isInStock, minPrice, sui, type ProductDTO } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";

async function loadProducts(ctx: SiteContext, mode: string, count: number): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Math.floor(Number(count) || 8)));
  if (mode === "newest") return (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  const featured = await getFeaturedProducts(ctx.tenant.id, take);
  return featured.length ? featured : (await getProducts(ctx.tenant.id, { sort: "featured", take })).items;
}

/** Weight / size chips from the spec table (dumbbells, plates and racks are sold by these). */
function specChips(p: ProductDTO): { key: string; value: string; valueUr?: string }[] {
  return [...p.specs, ...p.attributes].filter((x) => x.value && /weight|kg|size|length|load|resistance|material/i.test(x.key)).slice(0, 2);
}

/*
 * Anton ships a single (400) weight and is already condensed: the shared blocks' `font-bold` /
 * `font-extrabold` + `tracking-tight` synthesised a smeared bold with touching letters (logo, section
 * titles, prices). Pin every heading-font element to its real weight and normal tracking.
 */
const ANTON = "[&_.font-heading]:font-normal [&_.font-heading]:tracking-normal";
/** `.t-btn` is an unlayered rule (border-radius: var(--t-radius)), so square buttons need `!`. */
const SQUARE_BTN = "[&_.t-btn]:rounded-none!";
/*
 * Red-underline caps nav, scoped to the desktop bar (`>div>nav`): the phone drawer keeps its own
 * readable 16px links (the old `[&_nav_a]` turned them into 12px tracked caps with a full-width red
 * underline). Urdu drops the tracking and gets a larger size, since Nastaliq at 12px is unreadable.
 */
const HEADER_CLS = [
  // condensed caps logo, also in the phone drawer title
  "[&>div>a>span]:uppercase [&_#mobile-nav_[role=dialog]>div:first-child>span]:uppercase",
  "[&>div>nav_a]:rounded-none [&>div>nav_a]:border-b-[3px] [&>div>nav_a]:border-transparent [&>div>nav_a]:text-xs [&>div>nav_a]:font-bold [&>div>nav_a]:uppercase [&>div>nav_a]:tracking-[0.18em]",
  "rtl:[&>div>nav_a]:text-sm rtl:[&>div>nav_a]:tracking-normal",
  "[&>div>nav_a:hover]:border-t-primary [&>div>nav_a:hover]:bg-transparent [&>div>nav_a[aria-current=page]]:border-t-primary [&>div>nav_a[aria-current=page]]:text-t-primary",
].join(" ");

const SPEC_UR: Record<string, string> = { size: "سائز", weight: "وزن", length: "لمبائی", load: "لوڈ", resistance: "مزاحمت", material: "میٹیریل" };
/** A bare number ("5") says nothing on its own: prefix it with its spec name ("Size 5"). */
function chipLabel(c: { key: string; value: string; valueUr?: string }, lang: Lang) {
  if (lang === "ur" && c.valueUr?.trim()) return c.valueUr;
  if (!/^\d+(?:\.\d+)?$/.test(c.value.trim())) return c.value;
  const key = lang === "ur" ? (SPEC_UR[c.key.trim().toLowerCase()] ?? c.key) : c.key;
  return `${key} ${c.value}`;
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      <div className={cn("flex min-h-screen flex-col bg-t-bg text-t-fg", ANTON, SQUARE_BTN)}>
        <AnnouncementBar ctx={ctx} variant="primary" />
        <SiteHeader
          ctx={ctx}
          variant="dark"
          cta={null}
          className={HEADER_CLS}
          rightSlot={<CartButton ctx={lc} mode="drawer" className="rounded-none bg-t-primary text-t-primary-fg hover:bg-t-primary/90" />}
        />
        <main id="main" className="flex-1">{children}</main>
        {/* footer logo in the same condensed caps as the header logo */}
        <SiteFooter ctx={ctx} variant="dark" className="border-t border-t-border [&>div>div:first-child>a>span]:uppercase" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: gym photo + red diagonal stripe ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // Label first, then drop emptied badges ({ en: "" } is truthy and would render a lone plate chip).
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className="relative overflow-hidden bg-t-dark">
      <Img src={h.image} alt="" priority className="absolute inset-0 h-full w-full object-cover opacity-45" fallback={<Dumbbell className="size-24 text-t-primary/30" />} />
      <div className="absolute inset-0 bg-gradient-to-t from-t-bg via-t-bg/70 to-t-bg/20" aria-hidden="true" />
      {/* mirrored in RTL so the stripe dips under the (right-aligned) headline instead of running through the eyebrow chip */}
      <div className="absolute -start-24 top-1/3 h-24 w-[140%] -rotate-6 bg-t-primary/80 rtl:rotate-6" aria-hidden="true" />
      <Container className="relative py-24 lg:py-32">
        <div className="max-w-3xl">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 bg-t-primary px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-t-primary-fg rtl:leading-loose rtl:tracking-normal">
              <Flame className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-6 break-words text-5xl uppercase leading-[0.9] text-t-secondary sm:text-6xl lg:text-8xl rtl:text-4xl rtl:sm:text-5xl rtl:lg:text-6xl">{t(h.title, lang)}</h1>
          {/* sits on the red stripe on most widths: muted grey was unreadable there */}
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-secondary/90 [text-shadow:0_1px_8px_rgb(0_0_0/0.6)]">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary rounded-none uppercase tracking-wider" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline rounded-none uppercase tracking-wider text-t-secondary" />
          </div>
        </div>
      </Container>
      {badges.length ? (
        <div className="relative border-t border-t-border bg-t-dark/80">
          <Container>
            <ul className="flex flex-wrap items-center gap-x-10 gap-y-3 py-4">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-t-secondary rtl:text-sm rtl:tracking-normal">
                  <span className="flex size-8 items-center justify-center rounded-full border-2 border-t-accent text-t-accent [&_svg]:size-4">
                    <Icon name={b.icon} />
                  </span>
                  <bdi>{b.label}</bdi>
                </li>
              ))}
            </ul>
          </Container>
        </div>
      ) : null}
    </section>
  );
}

/* ---------- Collections: heavy tiles with a red corner label ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="collections" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} align="left" className="[&_h2]:uppercase" />
        {/* 3 tiles sit in one row from sm (a 2-col tablet grid left the third tile orphaned); larger odd counts let the last tile span.
            Phones stack the tiles full width, so they use a 16:9 crop (three 4:3 tiles were ~1000px of scrolling). */}
        <ul
          className={cn(
            "grid gap-4",
            d.items.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2 max-lg:sm:[&>li:last-child:nth-child(odd)]:col-span-2",
            d.items.length >= 4 && "lg:grid-cols-4",
          )}
        >
          {d.items.map((it, i) => {
            const sub = t(it.subtitle, lang);
            return (
              <li key={i}>
                <SmartLink href={it.href || "/shop"} ctx={ctx} className="group relative flex h-full flex-col overflow-hidden border border-t-border bg-t-card transition hover:border-t-primary">
                  <Img src={it.image} alt="" className="aspect-[16/9] w-full object-cover opacity-80 sm:aspect-[4/3] transition group-hover:opacity-100" fallback={<Dumbbell className="size-12 text-t-primary/40" />} />
                  {sub ? <span className="absolute start-0 top-4 bg-t-primary px-3 py-1 text-[11px] font-bold uppercase tracking-[0.15em] text-t-primary-fg rtl:text-xs rtl:leading-loose rtl:tracking-normal">{sub}</span> : null}
                  <div className="p-5">
                    <h3 className="font-heading text-xl uppercase leading-none text-t-secondary group-hover:text-t-primary">{t(it.title, lang)}</h3>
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

/* ---------- Product card with weight / size chips ---------- */
function IronCard({ product, ctx }: { product: ProductDTO; ctx: SiteContext }) {
  const lang = ctx.lang;
  const name = t(product.name, lang);
  const href = `/shop/${product.slug}`;
  const inStock = isInStock(product);
  const hasVariants = product.variants.length > 0;
  const lowest = minPrice(product);
  const chips = specChips(product);
  return (
    <article className="group flex flex-col border border-t-border bg-t-card transition hover:border-t-primary">
      <Link href={href} aria-label={name} className="relative block overflow-hidden bg-t-muted">
        <Img src={product.images[0]} alt={name} className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105" fallback={<Weight className="size-12 text-t-primary/40" />} />
        {!inStock ? (
          <span className="absolute inset-0 flex items-center justify-center bg-t-bg/70">
            <span className="bg-t-primary px-3 py-1 text-xs font-bold uppercase tracking-wide text-t-primary-fg rtl:tracking-normal">{t(ui.outOfStock, lang)}</span>
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-heading line-clamp-2 text-base uppercase leading-tight text-t-secondary">
          <Link href={href} className="hover:text-t-primary">
            {name}
          </Link>
        </h3>
        {chips.length ? (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <li key={c.key} className="inline-flex items-center gap-1 border border-t-border bg-t-muted px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-t-muted-fg rtl:tracking-normal">
                <Weight className="size-3 text-t-accent" aria-hidden="true" /> <bdi>{chipLabel(c, lang)}</bdi>
              </li>
            ))}
          </ul>
        ) : null}
        {/* wraps instead of squeezing: "Rs 12,500" and the Urdu "Add" label used to break over two lines */}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-3 pt-4">
          <PriceTag
            price={lowest}
            comparePrice={hasVariants ? null : product.comparePrice}
            from={hasVariants && lowest < product.price ? t(sui.from, lang) : undefined}
            className="[&>.font-heading]:whitespace-nowrap [&>.font-heading]:text-lg [&>.font-heading]:text-t-accent"
          />
          {inStock && !hasVariants ? <QuickAddButton product={product} lang={lang} className="whitespace-nowrap max-sm:w-full" /> : null}
        </div>
      </div>
    </article>
  );
}

/** Column count that avoids a half-empty last row (e.g. 3 products in a 4-column grid). */
function productCols(n: number) {
  if (n % 4 === 0) return "sm:grid-cols-2 lg:grid-cols-4";
  if (n % 3 === 0) return "sm:grid-cols-3";
  return "sm:grid-cols-3 lg:grid-cols-4";
}

async function Products({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredProductsSection);
  if (!d) return null;
  const products = await loadProducts(ctx, d.mode, d.count);
  if (!products.length) return null;
  return (
    <section id="products" className="border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className="[&_h2]:uppercase" />
        <div
          className={cn(
            "grid grid-cols-2 gap-3 sm:gap-4",
            productCols(products.length),
            /* phones: an odd last card spans both columns (wide image) instead of leaving a hole */
            "max-sm:[&>article:last-child:nth-child(odd)]:col-span-2 max-sm:[&>article:last-child:nth-child(odd)_img]:aspect-[16/9]",
          )}
        >
          {products.map((p) => (
            <IronCard key={p.id} product={p} ctx={ctx} />
          ))}
        </div>
        <div className="mt-10">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary rounded-none uppercase tracking-wider" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Banner: red slab split ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = section(ctx, bannerSection);
  if (!d) return null;
  const lang = ctx.lang;
  const title = t(d.title, lang);
  if (!title) return null;
  return (
    <section id="banner" className="py-16 sm:py-20">
      <Container>
        <div className={cn("grid items-stretch border border-t-border lg:grid-cols-2", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          <div className="bg-t-primary p-8 text-t-primary-fg sm:p-12">
            {t(d.eyebrow, lang) ? <span className="text-xs font-bold uppercase tracking-[0.3em] opacity-80 rtl:tracking-normal">{t(d.eyebrow, lang)}</span> : null}
            <h2 className="font-heading mt-3 text-3xl uppercase leading-none sm:text-5xl">{title}</h2>
            <p className="mt-4 max-w-lg opacity-90">{t(d.text, lang)}</p>
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent rounded-none uppercase tracking-wider" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          {/* stacked below lg: a wide crop (a 4:3 image was ~580px tall on tablets); beside the slab from lg it fills the row height */}
          <Img src={d.image} alt="" className="aspect-[16/9] h-full w-full object-cover lg:aspect-auto" fallback={<Dumbbell className="size-16 text-t-primary/40" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Features: red-numbered list ---------- */
function NumberedFeatures({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuresSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="features" className="border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={lang} align="left" className="[&_h2]:uppercase" />
        <ol className="divide-y divide-t-border border-y border-t-border">
          {d.items.map((it, i) => (
            <li key={i} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-6 sm:flex-nowrap sm:gap-8">
              <span aria-hidden="true" className="font-heading w-14 shrink-0 text-4xl leading-none text-t-primary sm:w-24 sm:text-5xl">{String(i + 1).padStart(2, "0")}</span>
              <span className="flex size-11 shrink-0 items-center justify-center border border-t-border bg-t-card text-t-accent [&_svg]:size-5">
                <Icon name={it.icon} />
              </span>
              <div className="basis-full sm:flex-1 sm:basis-auto">
                <h3 className="font-heading text-xl uppercase leading-none text-t-secondary">{t(it.title, lang)}</h3>
                <p className="mt-2 text-sm text-t-muted-fg">{t(it.text, lang)}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

/* ---------- Brands: bordered logo boxes ---------- */
function BrandBoxes({ ctx }: TemplatePageProps) {
  const d = section(ctx, brandsSection);
  if (!d || !d.logos.length) return null;
  const title = t(d.title, ctx.lang);
  return (
    <section id="brands" className="py-14">
      <Container>
        {title ? <p className="mb-6 text-center text-xs font-bold uppercase tracking-[0.25em] text-t-muted-fg rtl:text-sm rtl:tracking-normal">{title}</p> : null}
        <ul className="grid grid-cols-2 gap-px bg-t-border sm:grid-cols-3 lg:grid-cols-6">
          {d.logos.map((l, i) => (
            <li key={i} className="flex h-20 items-center justify-center bg-t-card px-4">
              {l.image ? (
                <Img src={l.image} alt={l.name} className="max-h-10 max-w-full object-contain opacity-70 transition hover:opacity-100" />
              ) : (
                <span className="font-heading text-base uppercase tracking-wide text-t-muted-fg">{l.name}</span>
              )}
            </li>
          ))}
        </ul>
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
        promo: () => <PromoStrip ctx={ctx} className="[&_p]:font-bold [&_p]:uppercase [&_p]:tracking-wider" />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => <NumberedFeatures ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="[&_.t-btn]:uppercase [&_.t-btn]:tracking-wider [&_h2]:uppercase [&_img]:rounded-none" />,
        brands: () => <BrandBoxes ctx={ctx} />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="py-16 sm:py-20" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={2} className="bg-t-muted [&_h2]:uppercase sm:[&_.grid>*:last-child:nth-child(odd)]:col-span-2" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="[&_h2]:uppercase" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
