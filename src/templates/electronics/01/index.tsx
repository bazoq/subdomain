/**
 * electronics-01 "Voltify" (#1401) — Modern tech store, blue and clean.
 * Brief: two-tier header (trust strip above, logo + search + cart below) with a category chip row; hero as a
 * scroll-snap product slider with spec bullets and a price-from tag plus two side tiles; product cards show their
 * key specs; brands marquee and a warranty features block; retail grid, blue CTAs, light grey bands.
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
import { AboutBlock, AnnouncementBar, BrandsMarquee, CtaBlock, FaqBlock, FeaturesBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock } from "@/modules/shared/ui";
import { CartButton, CartDrawer, CategoryChips, EcommerceProviders, Money, PriceTag, ProductCard, QuickAddButton, attributeValue, isInStock, minPrice, sui, type ProductCardProps, type ProductDTO } from "@/modules/ecommerce/ui";
import { getCategories, getProducts } from "@/modules/ecommerce/queries";
import { HideOnRoute } from "./route-gate";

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

/** Label for a spec key: a known label, else the key itself ("gpu" → "GPU", "refresh rate" → "Refresh rate"). */
function specLabel(key: string, lang: Lang): string {
  const k = key.trim();
  const known = SPEC_LABELS[k.toLowerCase()];
  if (known) return t(known, lang);
  if (/^[a-z]{2,3}$/.test(k)) return k.toUpperCase();
  return k.charAt(0).toUpperCase() + k.slice(1);
}

function SearchForm({ ctx, className }: { ctx: SiteContext; className?: string }) {
  return (
    <form action="/shop" method="get" role="search" className={cn("flex items-center gap-2", className)}>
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
        <div className="bg-t-secondary text-t-secondary-fg">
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
        </div>
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={null}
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
  const slides = [...(h.slides ?? []), h.image].filter(Boolean).slice(0, 5);
  const tileIcons = [Smartphone, Laptop];
  return (
    <section className="bg-t-muted py-6 sm:py-8">
      <Container className="grid gap-4 lg:grid-cols-[1.55fr_0.45fr]">
        {/* The copy sits in normal flow and sets the height, so it is never clipped on small screens. */}
        <div className="relative isolate flex min-h-80 overflow-hidden rounded-[var(--t-radius)] bg-t-card lg:min-h-[26rem]">
          {slides.length ? (
            <div className="no-scrollbar absolute inset-0 -z-10 flex snap-x snap-mandatory overflow-x-auto">
              {slides.map((src, i) => (
                <Img key={i} src={src} alt="" priority={i === 0} className="h-full w-full shrink-0 snap-center object-cover" />
              ))}
            </div>
          ) : (
            <div className="absolute inset-0 -z-10 flex items-center justify-end bg-t-muted p-10">
              <Cpu className="size-16 text-t-primary/30" aria-hidden="true" />
            </div>
          )}
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-t-secondary/90 via-t-secondary/60 to-transparent max-sm:via-t-secondary/75 max-sm:to-t-secondary/50 rtl:bg-gradient-to-l" aria-hidden="true" />
          <div className="flex max-w-xl flex-col justify-center p-6 text-t-secondary-fg sm:p-10">
            {t(h.eyebrow, lang) ? <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-t-accent px-3 py-1 text-xs font-bold uppercase tracking-wide text-t-accent-fg">{t(h.eyebrow, lang)}</span> : null}
            <h1 className="font-heading mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">{t(h.title, lang)}</h1>
            <p className="mt-3 max-w-md text-sm leading-6 opacity-85 sm:text-base">{t(h.subtitle, lang)}</p>
            {h.badges?.length ? (
              <ul className="mt-5 hidden flex-wrap gap-x-5 gap-y-1.5 text-sm font-medium sm:flex">
                {h.badges.map((b, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    <span className="text-t-accent [&_svg]:size-4">
                      <Icon name={b.icon} />
                    </span>
                    <bdi>{badgeLabel(b.text, lang)}</bdi>
                  </li>
                ))}
              </ul>
            ) : null}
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
                    <Img src={c.image} alt="" className="absolute inset-y-0 end-0 h-full w-3/4 object-cover transition duration-500 group-hover:scale-105 max-sm:w-3/5" />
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
            return (
              <li key={i} className={cn(lone && "col-span-2 lg:col-span-1")}>
                <SmartLink href={it.href || "/shop"} ctx={ctx} className="group flex h-full flex-col overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-card transition hover:border-t-primary hover:shadow-md">
                  <Img src={it.image} alt="" className={cn("aspect-[4/3] w-full bg-t-muted object-cover", lone && "max-lg:aspect-[16/7]")}fallback={<Cpu className="size-10 text-t-primary/30" />} />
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
function SpecCard({ product, lang, className }: { product: ProductDTO; lang: Lang; className?: string }) {
  const name = t(product.name, lang);
  const href = `/shop/${product.slug}`;
  const inStock = isInStock(product);
  const hasVariants = product.variants.length > 0;
  const lowest = minPrice(product);
  const specs = keySpecs(product);
  return (
    <article className={cn("group flex flex-col overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-card transition hover:shadow-lg", className)}>
      <Link href={href} aria-label={name} className="relative block overflow-hidden bg-t-muted">
        <Img src={product.images[0]} alt={name} className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105" fallback={<Cpu className="size-12 text-t-primary/30" />} />
        {!inStock ? (
          <span className="absolute inset-0 flex items-center justify-center bg-t-bg/70">
            <span className="rounded-full bg-t-secondary px-3 py-1 text-xs font-semibold uppercase tracking-wide text-t-secondary-fg">{t(ui.outOfStock, lang)}</span>
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-heading line-clamp-2 text-sm font-bold leading-snug sm:text-base">
          <Link href={href} className="hover:text-t-primary">
            {name}
          </Link>
        </h3>
        {specs.length ? (
          <ul className="mt-2.5 space-y-1 text-xs text-t-muted-fg">
            {specs.map((s, i) => (
              <li key={`${s.key}-${i}`} className="flex items-center gap-1.5">
                <span className="size-1 shrink-0 rounded-full bg-t-primary" aria-hidden="true" />
                {/* The line follows the page direction with a localized label ("ریم: 8 GB" in Urdu); the free-form
                    value is isolated so Latin runs like `6.6" AMOLED` keep their order. The truncated line gets
                    enough height for Nastaliq in Urdu. */}
                <span className={cn("min-w-0 truncate", lang === "ur" ? "py-1 leading-6" : "py-0.5 leading-4")}>
                  {specLabel(s.key, lang)}: <bdi className="font-medium text-t-fg">{attributeValue(s, lang)}</bdi>
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {/* Price and button stack the same way on every card, whether or not a compare price is shown. */}
        <div className="mt-auto flex flex-col items-start gap-3 pt-4">
          <PriceTag price={lowest} comparePrice={hasVariants ? null : product.comparePrice} from={hasVariants && lowest < product.price ? t(sui.from, lang) : undefined} lang={lang} />
          {/* Quick add on every size; on phones it is a full-width tap target under the price. */}
          {inStock && !hasVariants ? <QuickAddButton product={product} lang={lang} className="max-sm:w-full max-sm:justify-center" /> : null}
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
          <Img src={d.image} alt="" className="aspect-[4/3] h-full w-full bg-t-muted object-cover lg:aspect-auto" fallback={<Laptop className="size-16 text-t-primary/30" />} />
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
  return <SpecCard product={props.product} lang={props.ctx.lang} className={props.className} />;
}

export const components: TemplateComponents = { Layout, Home, ProductCard: ShopCard };
