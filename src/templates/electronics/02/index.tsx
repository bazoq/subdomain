/**
 * electronics-02 "Nightshift" (#1402) — Gaming and gadgets, dark neon.
 * Brief: dark header closed by a neon gradient hairline; hero lit by violet/cyan gradient orbs with a pulsing glow
 * behind the primary CTA; gradient-border product cards with monospace spec chips; neon brand plates; dark surfaces,
 * gradient borders, tight grid.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Cpu, Gamepad2, Headphones, ShieldCheck, Zap } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { brandsSection, featuresSection, heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { ls, t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { gridSizes } from "@/lib/responsive-image";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock } from "@/modules/shared/ui";
import { CartButton, CartDrawer, EcommerceProviders, PriceTag, ProductCard, QuickAddButton, attributeValue, effectivePrice, isInStock, minPrice, sui, type ProductCardProps, type ProductDTO } from "@/modules/ecommerce/ui";
import { specLabel } from "@/modules/ecommerce/ui/spec-labels";
import { getProducts } from "@/modules/ecommerce/queries";

/** Neon orbs built from theme tokens only. */
const ORBS: React.CSSProperties = {
  backgroundImage: [
    "radial-gradient(45% 45% at 20% 20%, color-mix(in srgb, var(--t-primary) 45%, transparent), transparent 70%)",
    "radial-gradient(40% 40% at 85% 30%, color-mix(in srgb, var(--t-accent) 35%, transparent), transparent 70%)",
    "radial-gradient(55% 40% at 60% 100%, color-mix(in srgb, var(--t-primary) 30%, transparent), transparent 70%)",
  ].join(","),
};

const GRADIENT_EDGE = "rounded-[var(--t-radius)] bg-gradient-to-br from-t-primary/70 via-t-accent/40 to-t-border p-px";

/**
 * Monospace + wide letter-spacing is the Latin "terminal" look of this template. Urdu (Nastaliq) must not get it:
 * letter-spacing breaks the cursive joins and the mono font has no Urdu glyphs, so the text falls back to a
 * mismatched face. Returns the Latin styling only for English.
 */
function latinMono(lang: Lang, tracking = "tracking-wide"): string {
  return lang === "ur" ? "" : cn("font-mono uppercase", tracking);
}

async function loadProducts(ctx: SiteContext, mode: string, count: number): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Math.floor(Number(count) || 8)));
  if (mode === "newest") return (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  // "featured" sort lists flagged products first and tops up with the rest, so the 4-column grid is never
  // left half empty when only a few products are marked featured.
  return (await getProducts(ctx.tenant.id, { sort: "featured", take })).items;
}

function specChips(p: ProductDTO) {
  const seen = new Set<string>();
  // Specs and attributes can share a key (e.g. "ram"); keep the first so React keys stay unique.
  return [...p.specs, ...p.attributes]
    .filter((x) => {
      if (!x.value || seen.has(x.key)) return false;
      seen.add(x.key);
      return true;
    })
    .slice(0, 3);
}

/**
 * Names for the chip keys: the chips show only the value, so the key is given to screen readers. The shared spec labels
 * (also used by the product page) cover brand, warranty, battery, RAM…; these are the gaming-specific wordings on top
 * ("gpu" would otherwise stay the Latin acronym in Urdu, "ssd" reads simply as storage on a chip).
 */
const CHIP_LABELS: Record<string, LocalizedString> = {
  gpu: ls("Graphics", "گرافکس"),
  ssd: ls("Storage", "اسٹوریج"),
};

/** Card action label for products with options (they open the product page to pick one); wording of the shared card. */
const chooseOptions = ls("Choose options", "آپشن منتخب کریں");

function chipLabel(key: string, lang: Lang): string {
  const known = CHIP_LABELS[key.trim().toLowerCase()];
  return known ? t(known, lang) : specLabel(key, lang);
}

/** True when the text has no Arabic-script letters (brand names, model numbers): marked `lang="en"` on Urdu pages. */
const isLatin = (s: string) => !/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(s);

/* ---------- image `sizes` (rendered width per breakpoint), so phones get a right-sized Unsplash file ---------- */
/** Hero photo: full container width, half of it from lg (gap-12), inside the 1px gradient edge. */
const HERO_SIZES = gridSizes({ base: 1, lg: 2, gap: 48, gapSm: 48, inset: 2 });
/** Banner photo: full card width, half from lg (no gap), inside the 1px gradient edge. */
const BANNER_SIZES = gridSizes({ base: 1, lg: 2, gap: 0, gapSm: 0, inset: 2 });
/** Home product grid: 2 / 3 from sm / 4 from lg columns, gap-4, 1px gradient edge. Listing grids pass their own. */
const HOME_CARD_SIZES = gridSizes({ base: 2, sm: 3, lg: 4, gap: 16, gapSm: 16, inset: 2 });

/** A category tile: 3 tiles are 2 + 1 spanning on phones and 3 from sm; 4+ are 2 per row (odd last one spans) and 4 from lg. */
function tileSizes(count: number, i: number): { sizes: string; spans: boolean } {
  const g = { gap: 12, gapSm: 16, inset: 2 };
  const last = i === count - 1;
  if (count === 3) return { sizes: gridSizes({ base: last ? 1 : 2, sm: 3, ...g }), spans: last };
  const spans = last && count % 2 === 1;
  return { sizes: gridSizes({ base: spans ? 1 : 2, lg: count >= 4 ? 4 : 2, ...g }), spans };
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      {/* Urdu: Nastaliq ascenders overflow the 1.25 leading of `.t-btn` (text poked out of the button top) and touch the
          heading below an eyebrow; give buttons Urdu leading with less vertical padding (same height) and eyebrows a gap. */}
      {/* Violet as small text: the theme's primary is deep enough for white button labels (AA), so on this dark UI the
          text shade is the primary lifted towards white (5.5:1 on the page, card and muted bands; it follows a branding
          primary too). Shared blocks that colour text with raw `text-t-primary` (today's hours row, map link) use it as
          well; they were 4.2:1. */}
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg [--t-primary-ink:color-mix(in_srgb,var(--t-primary)_82%,white)] [&_.text-t-primary]:text-t-primary-ink rtl:[&_.t-btn]:py-2 rtl:[&_.t-btn]:leading-[1.9] rtl:[&_.t-eyebrow]:mb-2">
        <AnnouncementBar ctx={ctx} variant="dark" />
        <div className="sticky top-0 z-50">
          {/* Phones: the bar now also holds the language and account icons, which left the one-line wordmark ~150px and
              cut it to "NIGHTSHIFT GA…". Below sm the wordmark may wrap into a two-line lockup ("NIGHTSHIFT / GAMING")
              and the icon cluster sits closer together; from sm it is one tracked line again. */}
          <SiteHeader
            ctx={ctx}
            variant="dark"
            sticky={false}
            cta={null}
            className="[&>div>a>span]:text-[15px] [&>div>a>span]:uppercase [&>div>a>span]:tracking-[0.06em] max-sm:[&>div>a>span]:line-clamp-2 max-sm:[&>div>a>span]:whitespace-normal max-sm:[&>div>a>span]:leading-[1.15] max-[359px]:[&>div>a>span]:text-[13px] max-[359px]:[&>div>a>span]:tracking-normal max-sm:[&>.t-container]:gap-2 max-sm:[&>.t-container>div:last-child]:gap-0.5 sm:[&>div>a>span]:text-xl sm:[&>div>a>span]:tracking-[0.12em] lg:[&>div>a>span]:text-2xl [&_nav_a]:text-xs [&_nav_a]:font-semibold [&_nav_a]:uppercase [&_nav_a]:tracking-[0.15em] [&_nav_a:hover]:bg-t-primary/20 [&_nav_a:hover]:text-t-accent"
            rightSlot={<CartButton ctx={lc} mode="drawer" className="hover:bg-t-primary/25" />}
          />
          <div className="h-px w-full bg-gradient-to-r from-t-primary via-t-accent to-t-primary" aria-hidden="true" />
        </div>
        <main id="main" className="flex-1">{children}</main>
        {/* Footer wordmark in the header's uppercase, tracked Orbitron style (it was mixed case). No tracking on the Urdu
            name, where it breaks the Nastaliq joins; text-xl on phones keeps "NIGHTSHIFT GAMING" on one line. */}
        <SiteFooter
          ctx={ctx}
          variant="dark"
          className="border-t border-t-border [&_a>span.font-heading]:text-xl [&_a>span.font-heading]:uppercase [&_a>span.font-heading]:tracking-[0.08em] rtl:[&_a>span.font-heading]:text-2xl rtl:[&_a>span.font-heading]:tracking-normal sm:[&_a>span.font-heading]:text-2xl"
        />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: gradient orbs + pulsing CTA glow ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  return (
    <section className="relative overflow-hidden bg-t-dark">
      <div className="absolute inset-0" style={ORBS} aria-hidden="true" />
      {/* Phones: less top/bottom padding and a smaller gap, so the hero photo starts within the first screen instead of
          a whole screen of copy above it. */}
      <Container className="relative grid items-center gap-10 py-12 sm:py-20 lg:grid-cols-2 lg:gap-12 lg:py-28">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className={cn("inline-flex items-center gap-2 rounded-full border border-t-accent/60 bg-t-accent/10 px-3 py-1 font-bold text-t-accent", lang === "ur" ? "text-sm" : "text-[11px] uppercase tracking-[0.25em]")}>
              <Zap className="size-3.5" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* text-balance: the Urdu title left a lone last word on its own line at lg. */}
          <h1 className="font-heading mt-6 text-balance text-3xl font-bold uppercase leading-[1.15] tracking-tight text-t-secondary sm:text-4xl lg:text-5xl">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          {/* Phones: both CTAs full width instead of two ragged widths stacked on top of each other. */}
          <div className="mt-8 flex flex-col gap-4 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center">
            <span className="relative flex sm:inline-flex">
              {/* The glow stops pulsing (stays lit) for visitors who ask for reduced motion. */}
              <span className="absolute -inset-2 animate-pulse rounded-full bg-t-primary/40 blur-lg motion-reduce:animate-none" aria-hidden="true" />
              <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary relative w-full uppercase tracking-wider rtl:tracking-normal sm:w-auto" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </span>
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline w-full uppercase tracking-wider text-t-accent rtl:tracking-normal sm:w-auto" />
          </div>
          {h.badges?.length ? (
            <ul className="mt-7 flex flex-wrap gap-2 sm:mt-9">
              {h.badges.map((b, i) => (
                <li key={i} className={cn("inline-flex items-center gap-1.5 rounded-[var(--t-radius)] border border-t-border bg-t-card/70 px-3 py-1.5 text-t-muted-fg", lang === "ur" ? "text-xs" : "text-[11px]", latinMono(lang))}>
                  <span className="text-t-accent [&_svg]:size-3.5">
                    <Icon name={b.icon} />
                  </span>
                  <bdi>{badgeLabel(b.text, lang)}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className={cn("relative", GRADIENT_EDGE)}>
          <Img
            src={h.image}
            alt=""
            priority
            sizes={HERO_SIZES}
            crop={4 / 3}
            className="aspect-[4/3] w-full rounded-[var(--t-radius)] bg-t-card object-cover"
            fallback={<Gamepad2 className="size-20 text-t-primary/50" />}
          />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Collections: glow tiles ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="collections" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} align="left" className="[&_h2]:uppercase [&_h2]:tracking-tight" />
        <ul className={cn("grid grid-cols-2 gap-3 sm:gap-4", d.items.length === 3 ? "sm:grid-cols-3" : d.items.length >= 4 && "lg:grid-cols-4")}>
          {d.items.map((it, i) => {
            const sub = t(it.subtitle, lang);
            const tile = tileSizes(d.items.length, i);
            return (
              <li
                key={i}
                className={cn(
                  "group transition hover:from-t-accent hover:via-t-primary",
                  // An odd last tile would leave half a row empty in the 2-column grid: it spans the row with a wider crop
                  // (a full-width 4:3 tile was taller than the whole row above). Only while the grid has 2 columns.
                  d.items.length === 3
                    ? "max-sm:[&:last-child]:col-span-2 max-sm:[&:last-child_img]:aspect-[2/1]"
                    : "max-lg:[&:last-child:nth-child(odd)]:col-span-2 max-lg:[&:last-child:nth-child(odd)_img]:aspect-[2/1]",
                  GRADIENT_EDGE,
                )}
              >
                <SmartLink href={it.href || "/shop"} ctx={ctx} className="flex h-full flex-col overflow-hidden rounded-[var(--t-radius)] bg-t-card">
                  {/* a spanning tile is cropped 2:1 on phones, so only the others are cut to 4:3 by the CDN */}
                  <Img src={it.image} alt="" sizes={tile.sizes} crop={tile.spans ? undefined : 4 / 3} className="aspect-[4/3] w-full object-cover opacity-85 transition group-hover:opacity-100" fallback={<Headphones className="size-10 text-t-primary/50" />} />
                  <div className="p-4 sm:p-5">
                    <h3 className="font-heading text-sm font-bold uppercase tracking-wide text-t-secondary rtl:tracking-normal group-hover:text-t-accent sm:text-base">{t(it.title, lang)}</h3>
                    {sub ? <p className={cn("mt-1 text-xs text-t-muted-fg", latinMono(lang))}>{sub}</p> : null}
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

/* ---------- Product card: gradient edge + monospace spec chips ---------- */
/** The card's one action, filled ("Add") or as its outlined label twin ("Choose options" / "View details"): same box. */
const CARD_ACTION = "t-btn relative z-10 w-full whitespace-nowrap px-3 py-2 text-sm";

function NeonCard({ product, ctx, imageSizes = HOME_CARD_SIZES }: { product: ProductDTO; ctx: { lang: Lang }; imageSizes?: string }) {
  const lang = ctx.lang;
  const name = t(product.name, lang);
  const href = `/shop/${product.slug}`;
  const inStock = isInStock(product);
  const hasVariants = product.variants.length > 0;
  // one-click add only when nothing has to be chosen first: options, and the advance / lead time of a made-to-order
  // item, are picked on the product page
  const direct = inStock && !hasVariants && !product.madeToOrder;
  const lowest = minPrice(product);
  const chips = specChips(product);
  return (
    // One stretched link (the name) covers the whole card; the action button sits above it (z-10). The old separate
    // image link made two links per card.
    <article className={cn("group relative h-full transition hover:from-t-accent hover:via-t-primary", GRADIENT_EDGE)}>
      <div className="flex h-full flex-col overflow-hidden rounded-[var(--t-radius)] bg-t-card">
        <div className="relative overflow-hidden bg-t-muted">
          <Img src={product.images[0]} alt="" sizes={imageSizes} crop={1} className="aspect-square w-full object-cover motion-safe:transition motion-safe:duration-500 motion-safe:group-hover:scale-105" fallback={<Cpu className="size-12 text-t-primary/50" />} />
          {!inStock ? (
            <span className="absolute inset-0 flex items-center justify-center bg-t-bg/70">
              <span className={cn("rounded-[var(--t-radius)] bg-t-primary px-3 py-1 text-t-primary-fg", lang === "ur" ? "text-xs" : "text-[11px]", latinMono(lang))}>{t(ui.outOfStock, lang)}</span>
            </span>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col p-3 sm:p-4">
          {/* Product names in the body face (Orbitron stays for the brand and titles): a shopper reads the model at a
              glance, and two lines hold "RTX 4060 Gaming PC – Core i5" at every width. A two-line box even for a
              one-line name, so the fact chips line up across a grid row. */}
          <h3 className="font-body line-clamp-2 min-h-[2.75em] text-sm font-semibold leading-snug text-t-secondary sm:text-[15px] rtl:min-h-14 rtl:leading-7">
            <Link href={href} className="outline-none after:absolute after:inset-0 after:z-[1] after:rounded-[var(--t-radius)] after:content-[''] hover:text-t-accent focus-visible:after:ring-2 focus-visible:after:ring-t-accent">
              {name}
            </Link>
          </h3>
          {/* One line of facts: the chip row is one chip tall, so a chip that does not fit wraps out of sight instead of
              stacking a second or third row (RTX PC on a phone). Screen readers still get every chip. */}
          {chips.length ? (
            <ul className="mt-2.5 flex h-[1.375rem] flex-wrap content-start items-start gap-1.5 overflow-hidden rtl:h-7">
              {chips.map((c) => {
                const value = attributeValue(c, lang);
                // Latin spec values keep the LTR monospace chip (marked lang="en" on Urdu pages: "Sony", "Core i5-13400F");
                // an Urdu value (attribute `valueUr`) gets RTL and the page font, since the mono face has no Urdu glyphs
                // and tracking breaks the Nastaliq joins.
                const urdu = lang === "ur" && !isLatin(value);
                const label = chipLabel(c.key, lang);
                // No uppercase: it turned model names into "CORE I5-13400F". A shield marks the warranty chip, which
                // would otherwise read as a bare "1 year" / "6 months".
                return (
                  <li key={c.key} dir={urdu ? "rtl" : "ltr"} className={cn("relative inline-flex max-w-full items-center gap-1 rounded border border-t-border bg-t-muted px-1.5 py-0.5 text-t-muted-fg", urdu ? "text-xs leading-6 py-0" : "font-mono text-[11px] leading-4")}>
                    {c.key.toLowerCase() === "warranty" ? <ShieldCheck className="size-3 shrink-0 text-t-accent" aria-hidden="true" /> : null}
                    {/* pinned to the chip's top (not centred by the flex row), so its line box stays inside the one-row
                        clip of the list and only whole chips are cut */}
                    <span className="sr-only top-0">{label}: </span>
                    <span className="truncate" lang={lang === "ur" && !urdu ? "en" : undefined}>
                      {value}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {/* Price above a full-width action: the side-by-side row pushed the button out of narrow (mobile) cards,
              wrapped the Urdu label, and sat at different heights depending on the compare price. */}
          <div className="mt-auto flex flex-col gap-3 pt-4">
            <PriceTag
              price={lowest}
              comparePrice={product.variants.every((v) => effectivePrice(product, v) === product.price) ? product.comparePrice : null}
              from={hasVariants && lowest < product.price ? t(sui.from, lang) : undefined}
              lang={lang}
              // prices in the body face too: Orbitron's square digits read slowly ("Rs 17,999")
              className="[&_.font-heading]:font-body [&_.font-heading]:text-[17px] [&_.font-heading]:tabular-nums"
            />
            {direct ? (
              <QuickAddButton product={product} lang={lang} className={cn(CARD_ACTION, "t-btn-primary")} />
            ) : (
              // options, made-to-order and sold-out items open the product page; the card itself is that link, so this
              // is only its visible label (same size as "Add", so every card in a row ends on one action)
              <span aria-hidden="true" className={cn(CARD_ACTION, "pointer-events-none border border-t-border text-t-secondary group-hover:border-t-accent group-hover:text-t-accent")}>
                {t(hasVariants && inStock ? chooseOptions : ui.viewDetails, lang)}
              </span>
            )}
          </div>
        </div>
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
    <section id="products" className="border-y border-t-border bg-t-muted/40 py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} className="[&_h2]:uppercase [&_h2]:tracking-tight" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <NeonCard key={p.id} product={p} ctx={{ lang: ctx.lang }} />
          ))}
        </div>
        <div className="mt-10 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-outline uppercase tracking-wider text-t-accent rtl:tracking-normal" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Banner: neon split ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = section(ctx, bannerSection);
  if (!d) return null;
  const lang = ctx.lang;
  const title = t(d.title, lang);
  if (!title) return null;
  return (
    <section id="banner" className="py-16 sm:py-20">
      <Container>
        <div className={GRADIENT_EDGE}>
          <div className={cn("relative grid items-center overflow-hidden rounded-[var(--t-radius)] bg-t-card lg:min-h-[420px] lg:grid-cols-2", d.align === "left" && "lg:[&>*:nth-child(2)]:order-1")}>
            <div className="absolute inset-0" style={ORBS} aria-hidden="true" />
            <div className="relative p-8 sm:p-12">
              {t(d.eyebrow, lang) ? <span className={cn("block font-bold text-t-accent", lang === "ur" ? "text-sm" : "text-[11px]", latinMono(lang, "tracking-[0.3em]"))}>{t(d.eyebrow, lang)}</span> : null}
              <h2 className="font-heading mt-3 text-2xl rtl:mt-5 font-bold uppercase leading-tight tracking-tight text-t-secondary sm:text-3xl">{title}</h2>
              <p className="mt-4 max-w-lg text-t-muted-fg">{t(d.text, lang)}</p>
              <div className="mt-8">
                <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary uppercase tracking-wider rtl:tracking-normal" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
              </div>
            </div>
            {/* lg: h-0 + min-h-full keeps the photo from setting the row height (a tall photo stretched the banner to
                ~760px); it fills whatever height the copy column (min 420px) gives the row. */}
            {/* width/height: the intrinsic ratio for the browser before the CSS box applies (no layout shift) */}
            <Img
              src={d.image}
              alt=""
              sizes={BANNER_SIZES}
              width={1200}
              height={900}
              className="relative aspect-[4/3] h-full w-full self-stretch object-cover lg:aspect-auto lg:h-0 lg:min-h-full"
              fallback={<Gamepad2 className="size-16 text-t-primary/50" />}
            />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Features: neon icon plates ---------- */
function Features({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuresSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="features" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={lang} className="[&_h2]:uppercase [&_h2]:tracking-tight" />
        <ul className={cn("grid gap-4", d.items.length >= 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3")}>
          {d.items.map((it, i) => (
            <li key={i} className={GRADIENT_EDGE}>
              {/* Phones: icon beside the text, so four features are not four tall stacked cards. */}
              <div className="flex h-full gap-4 rounded-[var(--t-radius)] bg-t-card p-5 sm:block sm:p-6">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-[var(--t-radius)] border border-t-accent/40 bg-t-accent/10 text-t-accent [&_svg]:size-6">
                  <Icon name={it.icon} />
                </span>
                <div>
                  <h3 className="font-heading text-base font-bold uppercase sm:mt-4 tracking-wide text-t-secondary rtl:tracking-normal">{t(it.title, lang)}</h3>
                <p className="mt-1 text-sm text-t-muted-fg sm:mt-2">{t(it.text, lang)}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Brands: neon plates ---------- */
function BrandPlates({ ctx }: TemplatePageProps) {
  const d = section(ctx, brandsSection);
  if (!d || !d.logos.length) return null;
  const title = t(d.title, ctx.lang);
  return (
    <section id="brands" className="border-y border-t-border py-12">
      <Container>
        {title ? <p className={cn("mb-6 text-center font-bold text-t-muted-fg", ctx.lang === "ur" ? "text-sm" : "text-[11px]", latinMono(ctx.lang, "tracking-[0.3em]"))}>{title}</p> : null}
        {/* Centred wrap instead of a fixed grid: 8 brands in 6 columns left two orphan plates, and the 2-column phone
            grid stacked them four rows tall. Plates per row: 2 below 360px, 3 on phones, 4 from sm, and from xl 6
            (7-8 when there are 7-8 brands, so they fit one row). Widths keep a one-word name like "PLAYSTATION" or
            "DAWLANCE" inside its plate at every step (measured 320-1440). */}
        <ul
          className="flex flex-wrap justify-center gap-3 [--n:3] max-[359px]:[--n:2] sm:[--n:4] xl:[--n:var(--xl-n)]"
          style={{ "--xl-n": Math.min(8, Math.max(6, d.logos.length)) } as React.CSSProperties}
        >
          {d.logos.map((l, i) => (
            <li key={i} className="flex h-14 w-[calc((100%-(var(--n)-1)*0.75rem)/var(--n))] items-center justify-center rounded-[var(--t-radius)] border border-t-border bg-t-card px-2 transition hover:border-t-accent/60 sm:h-16 sm:px-3">
              {l.image ? (
                <Img src={l.image} alt={l.name} className="max-h-8 max-w-full object-contain opacity-75 transition hover:opacity-100" />
              ) : (
                // brand names are Latin proper nouns: lang="en" on Urdu pages (pronunciation, and not "untranslated")
                <span lang={ctx.lang === "ur" && isLatin(l.name) ? "en" : undefined} className="font-heading text-center text-[10px] font-bold uppercase text-t-muted-fg sm:text-xs sm:tracking-wide">
                  {l.name}
                </span>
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
        promo: () => <PromoStrip ctx={ctx} className={ctx.lang === "ur" ? undefined : "[&_p]:font-mono [&_p]:uppercase [&_p]:tracking-wide"} />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => <Features ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="bg-t-muted/40 [&_h2]:uppercase [&_h2]:tracking-tight" />,
        brands: () => <BrandPlates ctx={ctx} />,
        stats: () => <StatsBlock ctx={ctx} variant="cards" light className="py-14 [&_dl>div]:border-t-border [&_dl>div]:bg-t-card" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={3} take={3} className="[&_h2]:uppercase [&_h2]:tracking-tight" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="border-t border-t-border bg-t-muted/40 [&_h2]:uppercase [&_h2]:tracking-tight" />,
        cta: () => <CtaBlock ctx={ctx} variant="card" className="[&_h2]:uppercase [&_h2]:tracking-tight" />,
      })}
    </>
  );
}

/**
 * The neon card on /shop, category pages and the product page's "You may also like" too (ProductGrid renders the
 * template's ProductCard), so the inner pages match the home grid. The stacked list layout keeps the shared row card.
 */
function ShopCard(props: ProductCardProps) {
  if (props.layout === "list") return <ProductCard {...props} />;
  return <NeonCard product={props.product} ctx={props.ctx} imageSizes={props.imageSizes} />;
}

export const components: TemplateComponents = { Layout, Home, ProductCard: ShopCard };
