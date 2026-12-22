/**
 * electronics-01 "Voltify" (#1401) — Modern tech store, blue and clean.
 * Brief: two-tier header (trust strip above, logo + search + cart below) with a category chip row; hero as a
 * scroll-snap product slider with spec bullets and a price-from tag plus two side tiles; product cards show their
 * key specs; brands marquee and a warranty features block; retail grid, blue CTAs, light grey bands.
 * Round 5 (owner design bar): the hero photos are picked with dots (the track sits under the copy), phones show the
 * photo as a clear band above the copy, and the store promises appear once (the strip), not again in the hero.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Cpu, Laptop, Phone, Search, Smartphone } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { ls, t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
import { cn, formatPkPhone, normalizePkPhone } from "@/lib/utils";
import { gridSizes } from "@/lib/responsive-image";
import { AboutBlock, AnnouncementBar, BrandsMarquee, CtaBlock, FaqBlock, FeaturesBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock } from "@/modules/shared/ui";
import { CartButton, CartDrawer, CategoryChips, EcommerceProviders, Money, PriceTag, ProductCard, QuickAddButton, attributeValue, effectivePrice, isInStock, minPrice, sui, type ProductCardProps, type ProductDTO } from "@/modules/ecommerce/ui";
import { showsFromPrice } from "@/modules/ecommerce/ui/product-card";
import { latinValueLang, specLabel as sharedSpecLabel } from "@/modules/ecommerce/ui/spec-labels";
import { getCategories, getProducts } from "@/modules/ecommerce/queries";
import { HeroDots, HideOnRoute } from "./islands";

/** Template-local strings. */
const L = {
  storeInfo: ls("Store promises and phone", "اسٹور کی یقین دہانیاں اور فون"),
  heroPhotos: ls("Hero photos", "ہیرو کی تصاویر"),
  photo: ls("Photo", "تصویر"),
  chooseOptions: ls("Choose options", "آپشن منتخب کریں"),
};

/* ---------- image `sizes` (rendered photo widths, so a right-sized Unsplash candidate is chosen) ---------- */
/** Home product grid: `grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4`, card border 1px each side. */
const HOME_CARD_SIZES = gridSizes({ base: 2, sm: 3, lg: 4, gap: 16, gapSm: 16, inset: 2 });
/**
 * Hero photo box: the 1.55fr column of the lg grid (930px at 1280+), the full container below lg. On phones the photo
 * is a 192px band above the copy (358 × 192 at 390).
 */
const HERO_SIZES = "(min-width: 1280px) 930px, (min-width: 1024px) calc((100vw - 80px) * 0.775), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)";
/**
 * Hero side tiles: the photo covers 3/4 of a 270px tile at lg (~203 × 200), 3/4 of a half-width tile from sm and 3/5 of
 * one on phones (~104 × 160, portrait). Cropped square by the CDN (`crop={1}`), so portrait and landscape photos alike
 * come at about the box size.
 */
const TILE_SIZES = "(min-width: 1024px) 210px, (min-width: 640px) calc((100vw - 64px) * 0.375), 170px";
/** Banner photo: half the bordered card from lg, the full card below. */
const BANNER_SIZES = "(min-width: 1280px) 607px, (min-width: 1024px) calc(50vw - 33px), (min-width: 640px) calc(100vw - 50px), calc(100vw - 34px)";

async function loadProducts(ctx: SiteContext, mode: string, count: number): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Math.floor(Number(count) || 8)));
  // "featured" sort lists flagged products first and tops up with the rest, so the 4-column grid is never
  // left with an orphan gap when only a few products are marked featured.
  return (await getProducts(ctx.tenant.id, { sort: mode === "newest" ? "newest" : "featured", take })).items;
}

/**
 * Spec keys a shopper compares first. The spec JSON comes back from Postgres (jsonb) with its keys re-ordered by
 * length, so without this the card showed "Ram / Battery / Display" and dropped the storage of an "8/256" phone.
 */
const SPEC_PRIORITY = ["cpu", "processor", "chip", "ram", "memory", "storage", "rom", "ssd", "hdd", "display", "screen", "battery", "camera", "gpu"];

/** Up to three spec rows for the card: the most telling specs first, then the attributes (brand, warranty). */
function keySpecs(p: ProductDTO) {
  const rank = (k: string) => {
    const i = SPEC_PRIORITY.indexOf(k.trim().toLowerCase());
    return i < 0 ? SPEC_PRIORITY.length : i;
  };
  const specs = [...p.specs].sort((a, b) => rank(a.key) - rank(b.key));
  return [...specs, ...p.attributes].filter((x) => x.value).slice(0, 3);
}

/** Display labels for common spec / attribute keys (merchants type them free-form and usually in lowercase). */
const SPEC_LABELS: Record<string, LocalizedString> = {
  brand: ls("Brand", "برانڈ"),
  model: ls("Model", "ماڈل"),
  warranty: ls("Warranty", "وارنٹی"),
  cpu: ls("CPU", "پروسیسر"),
  processor: ls("Processor", "پروسیسر"),
  chip: ls("Chip", "چپ"),
  ram: ls("RAM", "ریم"),
  memory: ls("Memory", "میموری"),
  storage: ls("Storage", "اسٹوریج"),
  rom: ls("Storage", "اسٹوریج"),
  ssd: ls("SSD", "SSD"),
  hdd: ls("HDD", "HDD"),
  display: ls("Display", "ڈسپلے"),
  screen: ls("Screen", "اسکرین"),
  battery: ls("Battery", "بیٹری"),
  camera: ls("Camera", "کیمرہ"),
  gpu: ls("Graphics", "گرافکس"),
  os: ls("OS", "OS"),
  capacity: ls("Capacity", "گنجائش"),
  power: ls("Power", "پاور"),
  material: ls("Material", "میٹیریل"),
  origin: ls("Origin", "ماخذ"),
  length: ls("Length", "لمبائی"),
  colour: ls("Colour", "رنگ"),
  color: ls("Colour", "رنگ"),
  size: ls("Size", "سائز"),
  weight: ls("Weight", "وزن"),
};

/**
 * Label for a spec key on the card: the short card label ("CPU", not the product page's "Processor", so the line fits a
 * 2-column phone card), else the shared product-page label (it knows more keys: "refresh rate", "resolution" …).
 */
function specLabel(key: string, lang: Lang): string {
  const k = key.trim();
  const known = SPEC_LABELS[k.toLowerCase()];
  if (known) return t(known, lang);
  if (/^[a-z]{2,3}$/.test(k)) return k.toUpperCase();
  return sharedSpecLabel(k, lang);
}

function SearchForm({ ctx, className }: { ctx: SiteContext; className?: string }) {
  return (
    // named, so the header search and the /shop filter search are distinct landmarks
    <form action="/shop" method="get" role="search" aria-label={t(ui.search, ctx.lang)} className={cn("flex items-center gap-2", className)}>
      <label className="relative flex-1">
        <span className="sr-only">{t(ui.search, ctx.lang)}</span>
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-t-muted-fg" aria-hidden="true" />
        <input type="search" name="q" placeholder={t(sui.searchPlaceholder, ctx.lang)} className="t-input h-11 w-full ps-9!" maxLength={80} />
      </label>
      <button type="submit" className="t-btn t-btn-primary h-11 shrink-0 px-4">
        {t(ui.search, ctx.lang)}
      </button>
    </form>
  );
}

/* ---------- Layout: two-tier header + category chips ---------- */
async function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  const categories = await getCategories(ctx.tenant.id);
  const trust = section(ctx, heroSection)?.badges ?? [];
  const phone = ctx.settings.contact.phone;
  return (
    <EcommerceProviders ctx={ctx}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="primary" />
        {/* a named landmark: its promises and phone number were the only page content outside every landmark */}
        <aside aria-label={t(L.storeInfo, ctx.lang)} className="bg-t-secondary text-t-secondary-fg">
          <Container className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2 text-xs">
            <ul className="flex flex-wrap items-center gap-x-5 gap-y-1">
              {trust.slice(0, 3).map((b, i) => (
                // Phones keep the strip on one line: the first promise plus the phone number.
                <li key={i} className={cn("flex items-center gap-1.5 font-medium", i > 0 && "max-sm:hidden")}>
                  <span className="text-t-accent [&_svg]:size-3.5">
                    <Icon name={b.icon} />
                  </span>
                  <bdi>{badgeLabel(b.text, ctx.lang)}</bdi>
                </li>
              ))}
            </ul>
            {phone ? (
              <a href={`tel:${normalizePkPhone(phone) ?? phone}`} className="inline-flex items-center gap-1.5 font-semibold hover:underline">
                <Phone className="size-3.5 text-t-accent" aria-hidden="true" />
                <span dir="ltr">{formatPkPhone(phone)}</span>
              </a>
            ) : null}
          </Container>
        </aside>
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={null}
          // Phones: the bar's account icon gives way to the store name (it was cut to "Voltify Electron…"); the
          // drawer keeps the account entry.
          accountClassName="max-sm:hidden"
          className="[&_nav_a]:font-medium"
          rightSlot={
            <>
              <SearchForm ctx={ctx} className="hidden w-80 lg:flex xl:w-96" />
              <CartButton ctx={lc} mode="drawer" />
            </>
          }
        />
        <HideOnRoute route="checkout">
          <div className="border-b border-t-border bg-t-muted">
            <Container className="space-y-3 py-3">
              {/* The shop pages have their own search box right below; do not stack two on phones. */}
              <HideOnRoute route="shop">
                <SearchForm ctx={ctx} className="lg:hidden" />
              </HideOnRoute>
              <CategoryChips categories={categories} ctx={lc} />
            </Container>
          </div>
        </HideOnRoute>
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="dark" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: snap slider + side tiles ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // Side tiles: the first two shop categories (e.g. Mobiles, Laptops); fall back to collection tiles.
  const categories = (await getCategories(ctx.tenant.id)).filter((c) => c.productCount > 0).slice(0, 2);
  const tiles: { title: string; subtitle: string; image?: string | null; href: string }[] = categories.length
    ? categories.map((c) => ({ title: t(c.name, lang), subtitle: `${c.productCount} ${t(sui.results, lang)}`, image: c.imageUrl, href: `/shop/c/${c.slug}` }))
    : (section(ctx, collectionsSection)?.items ?? []).slice(0, 2).map((c) => ({ title: t(c.title, lang), subtitle: t(c.subtitle, lang), image: c.image, href: c.href || "/shop" }));
  // "From" price = cheapest product in the whole catalogue, not just the featured ones.
  const cheapest = (await getProducts(ctx.tenant.id, { sort: "price_asc", take: 4 })).items;
  const from = cheapest.length ? Math.min(...cheapest.map((p) => minPrice(p))) : null;
  // the owner's hero photo first, then the extra slides (a photo set in both places shows once)
  const slides = [...new Set([h.image, ...(h.slides ?? [])].filter((s): s is string => Boolean(s)))].slice(0, 5);
  const trackId = "voltify-hero-photos";
  const tileIcons = [Smartphone, Laptop];
  return (
    <section className="bg-t-muted py-6 sm:py-8">
      <Container className="grid gap-4 lg:grid-cols-[1.55fr_0.45fr]">
        {/* Phones: a clear photo band above the copy (a photo under the whole copy had to be dimmed to murk for the
            text). From sm the photo fills the card and the copy sits on a fade on its start side; the copy is in
            normal flow and sets the height, so it is never clipped. */}
        <div className="relative isolate flex flex-col overflow-hidden rounded-[var(--t-radius)] bg-t-secondary sm:min-h-80 sm:flex-row sm:bg-t-card lg:min-h-[26rem]">
          {/* a fixed band height on phones (an aspect box grew to the tallest photo's own height) */}
          <div className={cn("relative h-48 sm:absolute sm:inset-0 sm:h-auto", !slides.length && "max-sm:hidden")}>
            {slides.length ? (
              // Not user-scrollable (the copy covers it): the dots below move it, so it is no keyboard-dead scroll region.
              <div id={trackId} className="no-scrollbar flex h-full snap-x snap-mandatory overflow-hidden">
                {slides.map((src, i) => (
                  <Img key={src} data-slide={i} src={src} alt="" sizes={HERO_SIZES} width={930} height={416} priority={i === 0} className="h-full w-full shrink-0 snap-center object-cover" />
                ))}
              </div>
            ) : (
              <div className="flex h-full items-center justify-end bg-t-muted p-10">
                <Cpu className="size-16 text-t-primary/30" aria-hidden="true" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-t-secondary/90 via-t-secondary/60 to-transparent max-sm:hidden rtl:bg-gradient-to-l" aria-hidden="true" />
            {/* bottom end corner: on the photo band (phones), beside the copy column (sm and up); z-10 lifts the dots
                above the copy, which is painted over the photo */}
            {slides.length > 1 ? <HeroDots trackId={trackId} count={slides.length} groupLabel={t(L.heroPhotos, lang)} slideLabel={t(L.photo, lang)} className="absolute bottom-3 end-3 z-10" /> : null}
          </div>
          <div className="relative flex max-w-xl flex-col justify-center p-6 text-t-secondary-fg sm:p-10">
            {t(h.eyebrow, lang) ? <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-t-accent px-3 py-1 text-xs font-bold uppercase tracking-wide text-t-accent-fg rtl:tracking-normal">{t(h.eyebrow, lang)}</span> : null}
            <h1 className="font-heading mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">{t(h.title, lang)}</h1>
            <p className="mt-3 max-w-md text-sm leading-6 opacity-85 sm:text-base">{t(h.subtitle, lang)}</p>
            {/* The store promises (hero badges) are in the strip above the header on every page; repeating them here
                showed the same three lines twice on one screen. */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
              {from ? (
                <span className="rounded-[var(--t-radius)] bg-t-secondary-fg/15 px-3 py-2 text-sm font-semibold backdrop-blur">
                  {/* Same rupee format as the product cards: "Rs 3,299" / "3,299 روپے". */}
                  {t(sui.from, lang)} <Money value={from} lang={lang} className="font-heading" />
                </span>
              ) : (
                <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline border-t-secondary-fg/40 text-t-secondary-fg hover:bg-t-secondary-fg/10" />
              )}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-1">
          {tiles.map((c, i) => {
            const I = tileIcons[i % tileIcons.length];
            return (
              <SmartLink
                key={i}
                href={c.href}
                ctx={ctx}
                className="group relative flex min-h-36 flex-1 flex-col justify-between overflow-hidden rounded-[var(--t-radius)] bg-t-card p-4 transition sm:p-5 hover:shadow-md"
              >
                {/* The photo shows at full strength on the far side; a card-coloured fade keeps the text side clean
                    (a 20% wash over the whole tile read as a muddy texture behind the title). */}
                {c.image ? (
                  <>
                    {/* Phones (two narrow tiles side by side): the photo takes only the far 60% and the solid side
                        is wider, so "4 products" never runs over a busy phone screen. */}
                    <Img src={c.image} alt="" sizes={TILE_SIZES} crop={1} className="absolute inset-y-0 end-0 h-full w-3/4 object-cover transition duration-500 group-hover:scale-105 max-sm:w-3/5" />
                    <span className="absolute inset-0 bg-gradient-to-r from-t-card from-35% via-t-card/80 to-t-card/0 max-sm:from-45% max-sm:via-t-card/85 rtl:bg-gradient-to-l" aria-hidden="true" />
                  </>
                ) : null}
                <div className="relative">
                  <I className="size-7 text-t-primary" aria-hidden="true" />
                  <h2 className="font-heading mt-3 text-lg font-bold">{c.title}</h2>
                  {c.subtitle ? <p className="text-sm text-t-muted-fg">{c.subtitle}</p> : null}
                </div>
                <span className="relative mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-t-primary">
                  {t(ui.shop, lang)} <ArrowRight className="size-4 rtl:rotate-180" />
                </span>
              </SmartLink>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Collections: retail tiles ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="collections" className="py-14 sm:py-16">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} align="left" />
        <ul className={cn("grid grid-cols-2 gap-4", d.items.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
          {d.items.map((it, i) => {
            const sub = t(it.subtitle, lang);
            // An odd last tile spans both mobile columns instead of leaving a half-empty row.
            const lone = d.items.length % 2 === 1 && i === d.items.length - 1;
            const lgCols = d.items.length >= 4 ? 4 : 3;
            // photo widths: one grid cell (1px border each side); the lone tile is the full row below lg (16:7 there,
            // so it is not cropped to 4:3 by the CDN)
            const sizes = lone ? gridSizes({ base: 1, lg: lgCols, gap: 16, gapSm: 16, inset: 2 }) : gridSizes({ base: 2, lg: lgCols, gap: 16, gapSm: 16, inset: 2 });
            return (
              <li key={i} className={cn(lone && "col-span-2 lg:col-span-1")}>
                <SmartLink href={it.href || "/shop"} ctx={ctx} className="group flex h-full flex-col overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-card transition hover:border-t-primary hover:shadow-md">
                  <Img src={it.image} alt="" sizes={sizes} crop={lone ? undefined : 4 / 3} className={cn("aspect-[4/3] w-full bg-t-muted object-cover", lone && "max-lg:aspect-[16/7]")} fallback={<Cpu className="size-10 text-t-primary/30" />} />
                  <div className="p-4">
                    <h3 className="font-heading text-base font-bold group-hover:text-t-primary">{t(it.title, lang)}</h3>
                    {sub ? <p className="mt-0.5 text-sm text-t-muted-fg">{sub}</p> : null}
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

/* ---------- Product card with key specs ---------- */
function SpecCard({ product, lang, imageSizes = HOME_CARD_SIZES, className }: { product: ProductDTO; lang: Lang; imageSizes?: string; className?: string }) {
  const name = t(product.name, lang);
  const href = `/shop/${product.slug}`;
  const inStock = isInStock(product);
  const hasVariants = product.variants.length > 0;
  const lowest = minPrice(product);
  // a variant with its own price makes the product-level compare price meaningless (the shared card's rule)
  const comparePrice = product.variants.every((v) => effectivePrice(product, v) === product.price) ? product.comparePrice : null;
  const specs = keySpecs(product);
  return (
    // One link for the whole card (the title link, stretched over it) plus one action, so a keyboard or screen-reader
    // user meets each product once (the photo was a second link to the same page).
    <article className={cn("group relative flex flex-col overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-card transition hover:shadow-lg", className)}>
      <div className="relative overflow-hidden bg-t-muted">
        {/* the alt stays for image search; the image is hidden from screen readers, which read the title link */}
        <Img src={product.images[0]} alt={name} aria-hidden="true" sizes={imageSizes} crop={1} className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105" fallback={<Cpu className="size-12 text-t-primary/30" />} />
        {!inStock ? (
          <span className="absolute inset-0 flex items-center justify-center bg-t-bg/70">
            <span className="rounded-full bg-t-secondary px-3 py-1 text-xs font-semibold uppercase tracking-wide text-t-secondary-fg rtl:tracking-normal">{t(ui.outOfStock, lang)}</span>
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-heading line-clamp-2 text-sm font-bold leading-snug sm:text-base">
          <Link href={href} className="after:absolute after:inset-0 after:rounded-[var(--t-radius)] after:content-[''] hover:text-t-primary focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-t-primary">
            {name}
          </Link>
        </h3>
        {specs.length ? (
          <ul className="mt-2.5 space-y-1 text-xs text-t-muted-fg">
            {specs.map((s, i) => {
              const label = specLabel(s.key, lang);
              const value = attributeValue(s, lang);
              return (
                <li key={`${s.key}-${i}`} className="flex items-center gap-1.5">
                  <span className="size-1 shrink-0 rounded-full bg-t-primary" aria-hidden="true" />
                  {/* The line follows the page direction with a localized label ("ریم: 8 GB" in Urdu); the free-form
                      value is isolated so Latin runs like `6.6" AMOLED` keep their order. Latin-only labels and values
                      ("SSD", "Core i5-1235U") carry lang="en" on Urdu pages. The truncated line gets enough height
                      for Nastaliq in Urdu. */}
                  <span className={cn("min-w-0 truncate", lang === "ur" ? "py-1 leading-6" : "py-0.5 leading-4")}>
                    <span lang={latinValueLang(label, lang)}>{label}</span>:{" "}
                    <bdi lang={latinValueLang(value, lang)} className="font-medium text-t-fg">
                      {value}
                    </bdi>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}
        {/* Price and action stack the same way on every card, whether or not a compare price is shown. */}
        <div className="mt-auto flex flex-col items-start gap-3 pt-4">
          <PriceTag price={lowest} comparePrice={comparePrice} from={showsFromPrice(product) ? t(sui.from, lang) : undefined} lang={lang} />
          {/* One action per card: quick add for simple products (full width on phones); products with options get
              the same-looking label, a visual cue only (the card itself links to the product page). */}
          {inStock && !hasVariants ? (
            <QuickAddButton product={product} lang={lang} className="relative z-10 max-sm:w-full max-sm:justify-center" />
          ) : inStock ? (
            <span aria-hidden="true" className="t-btn t-btn-primary pointer-events-none px-3 py-2 text-sm max-sm:w-full max-sm:justify-center">
              {t(L.chooseOptions, lang)}
            </span>
          ) : null}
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
    <section id="products" className="border-y border-t-border bg-t-muted py-14 sm:py-16">
      <Container>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className="mb-0" />
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-outline text-t-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p, i) => (
            // The tablet grid has 3 columns: cards past the last full row are hidden there (8 → 6) instead of
            // leaving a row with empty slots. Phones (2 columns) and desktop (4 columns) show them all.
            <SpecCard key={p.id} product={p} lang={ctx.lang} className={cn(products.length > 3 && i >= products.length - (products.length % 3) && "sm:max-lg:hidden")} />
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Banner: light grey split ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = section(ctx, bannerSection);
  if (!d) return null;
  const lang = ctx.lang;
  const title = t(d.title, lang);
  if (!title) return null;
  return (
    <section id="banner" className="py-14 sm:py-16">
      <Container>
        <div className={cn("grid items-center overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-card lg:grid-cols-2", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          <div className="p-8 sm:p-12">
            {t(d.eyebrow, lang) ? <span className="t-eyebrow block">{t(d.eyebrow, lang)}</span> : null}
            {/* Extra room in Urdu: tall Nastaliq ascenders (ک، گ) otherwise touch the eyebrow. */}
            <h2 className="font-heading mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl rtl:mt-6">{title}</h2>
            <p className="mt-4 max-w-lg text-t-muted-fg">{t(d.text, lang)}</p>
            <div className="mt-7">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          <Img src={d.image} alt="" sizes={BANNER_SIZES} className="aspect-[4/3] h-full w-full bg-t-muted object-cover lg:aspect-auto" fallback={<Laptop className="size-16 text-t-primary/30" />} />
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
        promo: () => <PromoStrip ctx={ctx} />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        // Centred warranty/service cards; two per row on phones, where four full-width cards made a long scroll.
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="[&_li]:text-center [&_li>span:first-child]:mx-auto [&_li>span:first-child]:rounded-full max-sm:[&_h3]:text-base max-sm:[&_li]:p-4 max-sm:[&_ul]:grid-cols-2 max-sm:[&_ul]:gap-3" />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="border-y border-t-border bg-t-muted" />,
        brands: () => <BrandsMarquee ctx={ctx} />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="py-14" />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className="bg-t-muted" />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" />,
      })}
    </>
  );
}

/**
 * The spec card on /shop, category pages and the product page's "You may also like" as well (ProductGrid renders
 * the template's ProductCard), so every listing shows the key specs the brief asks for. The stacked list layout
 * keeps the shared row card.
 */
function ShopCard(props: ProductCardProps) {
  if (props.layout === "list") return <ProductCard {...props} />;
  return <SpecCard product={props.product} lang={props.ctx.lang} imageSizes={props.imageSizes} className={props.className} />;
}

export const components: TemplateComponents = { Layout, Home, ProductCard: ShopCard };
