/**
 * blades-01 "Damascus Forge" (#601) — Dark, forge-lit craftsmanship.
 * Brief: black header with engraved-style serif logo and amber nav underline; hero over a dark forge photo with an
 * ember glow gradient, Cinzel headline and shipping badge; craft section as a horizontal numbered timeline; product
 * cards with a steel-type chip and a mini spec table; dark, metallic borders, amber accents.
 *
 * Production pass (12-18): desktop mega menu of the live category tree (Swords / Knives / Accessories), a trust bar
 * under the hero, category tiles that fall back to the category photo, a made-to-order commission block, a
 * knives & accessories shelf, and cards that say "Made to order" / "Sold out" plainly. Motion is motion-safe only.
 */
import * as React from "react";
import Link from "next/link";
import { Anvil, ArrowRight, Flame, Hourglass, MessageCircle, Swords } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { featuresSection, heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, craftSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, badgeLabel, RichText, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, ui, type Lang } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
import { gridSizes } from "@/lib/responsive-image";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock } from "@/modules/shared/ui";
import { CartButton, CartDrawer, EcommerceProviders, PriceTag, ProductCard, QuickAddButton, attributeValue, isInStock, minPrice, sui, type ProductCardProps, type ProductDTO } from "@/modules/ecommerce/ui";
import { getCategories, getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";
import { buildCategoryMenu } from "@/modules/ecommerce/ui/category-menu";
import { specLabel } from "@/modules/ecommerce/ui/spec-labels";
import { fmt } from "@/modules/ecommerce/ui/strings";
import { hasModule } from "@/modules/shared/module-gate";
import type { MegaMenu } from "@/modules/shared/ui/header-nav";
import { commissionSection, shelfSection } from "./sections";

/* ember glow built from theme tokens */
const EMBER: React.CSSProperties = {
  backgroundImage:
    "radial-gradient(60% 55% at 15% 100%, color-mix(in srgb, var(--t-primary) 45%, transparent), transparent 70%), radial-gradient(45% 45% at 85% 95%, color-mix(in srgb, var(--t-accent) 40%, transparent), transparent 70%)",
};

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

/** Steel type from specs/attributes (key matching steel/material) or a well-known tag. */
function steelOf(p: ProductDTO, lang: Lang): string | null {
  const kv = [...p.specs, ...p.attributes].find((x) => /steel|material/i.test(x.key) && x.value);
  if (kv) return attributeValue(kv, lang);
  return p.tags.find((x) => /damascus|1095|d2|440c|5160|vg-?10|aus-?8|52100|carbon|stainless/i.test(x)) ?? null;
}

/* ---------- Layout ---------- */
/**
 * "Shop" opens the category mega menu: one column per top category (Swords, Knives, Accessories) with its
 * sub-categories and photo, built from the live tree (paused categories and empty ones are left out).
 */
async function megaMenu(ctx: SiteContext): Promise<MegaMenu | undefined> {
  if (!hasModule(ctx, "ecommerce")) return undefined;
  const columns = buildCategoryMenu(await getCategories(ctx.tenant.id), ctx.lang, { maxLinks: 7 }).slice(0, 4);
  if (!columns.length) return undefined;
  return {
    href: "/shop",
    columns,
    links: [
      { label: t(sui.viewAll, ctx.lang), href: "/shop" },
      { label: t(sui.filterMto, ctx.lang), href: "/shop?mto=1" },
    ],
  };
}

async function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  const mega = await megaMenu(ctx);
  return (
    <EcommerceProviders ctx={ctx}>
      {/* Site-wide forge type: every shared button (PDP, cart, checkout, contact, 404) gets the uppercase tracked label
          of the home CTAs, and inner-page h1/h2 titles are uppercase Cinzel like the home section titles (product
          names on cards keep Cinzel's small caps). Urdu ignores both (no case, and RTL resets the tracking). */}
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg [--t-btn-case:uppercase] [--t-btn-tracking:0.06em] [&_main_h1]:uppercase [&_main_h1]:tracking-wide [&_main_h2]:uppercase [&_main_h2]:tracking-wide">
        <AnnouncementBar ctx={ctx} variant="accent" />
        <SiteHeader
          ctx={ctx}
          variant="dark"
          cta={null}
          megaMenu={mega}
          className={cn(
            "border-b border-t-border",
            // engraved-style brand; on phones it wraps to two tighter lines instead of truncating to "Damascus For…".
            // Tracking and the tight leading are Latin-only: letter-spacing breaks Nastaliq joins, and a 1.25 line box
            // under the line clamp cut the Urdu ascenders and dots (Urdu keeps the shared 2.0 heading leading). The rtl
            // reset also drops the shared brand's `tracking-tight`.
            "[&>div>a>span]:uppercase ltr:[&>div>a>span]:tracking-[0.22em] rtl:[&>div>a>span]:tracking-normal [&>div>a>span]:text-t-primary [&>div>a>span]:[text-shadow:0_1px_0_var(--t-border)]",
            "max-sm:[&>div>a>span]:line-clamp-2 max-sm:[&>div>a>span]:whitespace-normal max-sm:[&>div>a>span]:text-base max-sm:ltr:[&>div>a>span]:leading-tight max-sm:ltr:[&>div>a>span]:tracking-[0.1em]",
            // amber-underline nav: desktop nav only (the mobile drawer's <nav> keeps its own roomy styling)
            "[&>div>nav_a]:rounded-none [&>div>nav_a]:border-b-2 [&>div>nav_a]:border-transparent [&>div>nav_a]:uppercase [&>div>nav_a]:tracking-wider [&>div>nav_a]:text-xs rtl:[&>div>nav_a]:text-sm rtl:[&>div>nav_a]:tracking-normal",
            "[&>div>nav_a:hover]:border-t-primary [&>div>nav_a:hover]:bg-transparent [&>div>nav_a[aria-current=page]]:border-t-primary [&>div>nav_a[aria-current=page]]:text-t-primary",
            // the dark header's default active pill (grey box + text underline) would double the amber underline
            "[&>div>nav_a[aria-current=page]]:bg-transparent [&>div>nav_a[aria-current=page]]:no-underline",
            // the mega-menu trigger ("Shop" button) matches the links; open or current = amber underline
            "[&>div>nav_button]:rounded-none [&>div>nav_button]:border-b-2 [&>div>nav_button]:border-transparent [&>div>nav_button]:uppercase [&>div>nav_button]:tracking-wider [&>div>nav_button]:text-xs rtl:[&>div>nav_button]:text-sm rtl:[&>div>nav_button]:tracking-normal",
            "[&>div>nav_button:hover]:border-t-primary [&>div>nav_button:hover]:bg-transparent [&>div>nav_button[aria-expanded=true]]:border-t-primary [&>div>nav_button[data-current]]:border-t-primary [&>div>nav_button[data-current]]:text-t-primary [&>div>nav_button[data-current]]:no-underline",
            // 320px phones: "Damascus Forge Wazirabad" needs a smaller size to fit two lines without an ellipsis
            "max-[359px]:ltr:[&>div>a>span]:text-[13px]! max-[359px]:ltr:[&>div>a>span]:tracking-[0.02em]!",
          )}
          rightSlot={<CartButton ctx={lc} mode="drawer" className="text-t-primary hover:bg-t-dark-fg/10" />}
          // customer-account icon (C3) in the cart icon's amber
          accountClassName="text-t-primary hover:bg-t-dark-fg/10"
        />
        <main id="main" className="flex-1">{children}</main>
        {/* footer brand engraved like the header brand (amber, uppercase, wide tracking) instead of plain white small caps */}
        <SiteFooter
          ctx={ctx}
          variant="dark"
          className="border-t border-t-border [&>div>div:first-child>a>span]:text-xl [&>div>div:first-child>a>span]:uppercase [&>div>div:first-child>a>span]:tracking-[0.16em] [&>div>div:first-child>a>span]:text-t-primary rtl:[&>div>div:first-child>a>span]:tracking-normal"
        />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- live category links ---------- */
const CATEGORY_HREF = /^\/shop\/c\/([\w-]+)$/;

/**
 * The store's visible categories, and a test for home-section links to a category that does not show (deleted,
 * paused, or not in this store's catalogue): tiles to it are left out and buttons go to /shop instead, so the home
 * page never links to a 404. Request-cached (getCategories).
 */
async function liveCategories(ctx: SiteContext) {
  const list = hasModule(ctx, "ecommerce") ? await getCategories(ctx.tenant.id) : [];
  const slugs = new Set(list.map((c) => c.slug));
  const slugOf = (href: string | undefined) => CATEGORY_HREF.exec(href ?? "")?.[1];
  return {
    find: (href: string | undefined) => list.find((c) => c.slug === slugOf(href)),
    missing: (href: string | undefined) => hasModule(ctx, "ecommerce") && slugOf(href) !== undefined && !slugs.has(slugOf(href) as string),
  };
}

/* ---------- Hero ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const live = await liveCategories(ctx);
  const cta = <T extends { href: string }>(v: T | undefined): T | undefined => (v && live.missing(v.href) ? { ...v, href: "/shop" } : v);
  return (
    <section className="relative overflow-hidden bg-t-dark">
      <Img src={h.image} alt="" priority sizes="100vw" className="absolute inset-0 h-full w-full object-cover opacity-50" fallback={<Flame className="size-24 text-t-primary/20" />} />
      <div className="absolute inset-0" style={EMBER} aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-t from-t-bg via-t-bg/60 to-transparent" aria-hidden="true" />
      <Container className="relative max-w-3xl py-24 text-center lg:py-36">
        {h.badges?.length ? (
          <ul className="mb-8 flex flex-wrap justify-center gap-2">
            {h.badges.map((b, i) => (
              <li key={i} className="inline-flex items-center gap-1.5 border border-t-primary/50 bg-t-dark/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-t-primary rtl:text-[13px] rtl:tracking-normal">
                <span className="[&_svg]:size-3.5">
                  <Icon name={b.icon} />
                </span>
                {badgeLabel(b.text, lang)}
              </li>
            ))}
          </ul>
        ) : null}
        {t(h.eyebrow, lang) ? (
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-t-primary sm:tracking-[0.35em] rtl:text-sm rtl:tracking-normal">
            <Anvil className="size-4 shrink-0" aria-hidden="true" /> {t(h.eyebrow, lang)}
          </span>
        ) : null}
        <h1 className="font-heading mt-6 text-4xl font-bold uppercase leading-[1.1] tracking-wide text-t-secondary sm:text-5xl lg:text-6xl">{t(h.title, lang)}</h1>
        <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
        {/* phones: both CTAs full width (same size), smaller text and tighter tracking so labels fit on one line.
            Urdu drops the tracking (letter-spacing breaks Nastaliq joins; these utilities outrank the shared rtl .t-btn reset). */}
        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
          <CtaButton value={cta(h.primaryCta)} ctx={ctx} className="t-btn t-btn-primary w-full uppercase tracking-wide max-sm:text-sm sm:w-auto sm:tracking-wider rtl:tracking-normal!" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
          <CtaButton value={cta(h.secondaryCta)} ctx={ctx} className="t-btn t-btn-outline w-full uppercase tracking-wide text-t-secondary max-sm:text-sm sm:w-auto sm:tracking-wider rtl:tracking-normal!" />
        </div>
      </Container>
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-t-primary to-transparent" aria-hidden="true" />
    </section>
  );
}

/* ---------- Trust bar: the "features" section as one compact strip under the hero ---------- */
const TRUST_COLS: Record<number, string> = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4", 5: "sm:grid-cols-3 lg:grid-cols-5" };

function TrustBar({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuresSection);
  const items = d?.items?.filter((it) => t(it.title, ctx.lang)) ?? [];
  if (!d || !items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="trust" aria-labelledby="trust-title" className="border-b border-t-border bg-t-muted">
      <h2 id="trust-title" className="sr-only">
        {t(d.title, lang) || t(d.eyebrow, lang)}
      </h2>
      <Container>
        <ul className={cn("grid grid-cols-2 gap-x-6 gap-y-5 py-7", TRUST_COLS[Math.min(items.length, 5)] ?? "sm:grid-cols-3 lg:grid-cols-4")}>
          {items.map((it, i) => (
            <li key={i} className={cn("flex items-start gap-3", items.length % 2 === 1 && i === items.length - 1 && "max-sm:col-span-2")}>
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center border border-t-primary/50 text-t-primary [&_svg]:size-4" aria-hidden="true">
                <Icon name={it.icon} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-t-secondary">{t(it.title, lang)}</span>
                {t(it.text, lang) ? <span className="mt-0.5 block text-xs leading-5 text-t-muted-fg rtl:text-[13px] rtl:leading-6">{t(it.text, lang)}</span> : null}
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Collections: metallic tiles ---------- */
/**
 * A tile linking to /shop/c/<slug> shows that category's photo and count unless the admin set its own image; a tile
 * whose category does not show (deleted or paused) is left out.
 */
async function Collections({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  const live = await liveCategories(ctx);
  const items = d.items.filter((it) => !live.missing(it.href));
  if (!items.length) return null;
  const n = items.length;
  // Columns that divide the tile count, so tablets do not end on a lone tile (3 tiles in 2 columns left an empty cell
  // at 640–1023px): 3/6 → three columns from sm, 4/8 → 2 then 4; other counts keep 2 then 3.
  const cols = n === 1 ? "" : n % 3 === 0 ? "sm:grid-cols-3" : n % 4 === 0 ? "sm:grid-cols-2 lg:grid-cols-4" : n === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3";
  // rendered photo width for the same column steps (gap-4; the tile's p-1 + 1px border take 10px)
  const tileSizes =
    n === 1
      ? "(min-width: 640px) 566px, calc(100vw - 42px)"
      : gridSizes({ base: 1, ...(n % 3 === 0 ? { sm: 3 } : n % 4 === 0 ? { sm: 2, lg: 4 } : n === 2 ? { sm: 2 } : { sm: 2, lg: 3 }), gap: 16, gapSm: 16, inset: 10 });
  return (
    <section id="collections" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} align="left" className="[&_h2]:text-t-secondary" />
        <ul className={cn("grid gap-4", cols, n === 1 && "max-w-xl")}>
          {items.map((it, i) => {
            const sub = t(it.subtitle, lang);
            const cat = live.find(it.href);
            return (
              <li key={i}>
                <SmartLink href={it.href || "/shop"} ctx={ctx} className="group relative block border border-t-border bg-t-card p-1 transition hover:border-t-primary">
                  <span className="absolute -start-px -top-px h-4 w-4 border-s-2 border-t-2 border-t-primary" aria-hidden="true" />
                  <span className="absolute -bottom-px -end-px h-4 w-4 border-b-2 border-e-2 border-t-primary" aria-hidden="true" />
                  {/* phones stack the tiles one per row: a wider crop keeps three of them from filling three screens */}
                  <Img src={it.image || cat?.imageUrl || undefined} alt="" sizes={tileSizes} className="aspect-[4/3] w-full object-cover opacity-90 motion-safe:transition group-hover:opacity-100 max-sm:aspect-[16/9]" fallback={<Swords className="size-12 text-t-primary/40" />} />
                  <div className="flex items-end justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <h3 className="font-heading text-lg font-semibold uppercase tracking-wide text-t-secondary group-hover:text-t-primary sm:max-lg:text-base rtl:tracking-normal">{t(it.title, lang)}</h3>
                      {sub ? <p className="mt-1 text-sm text-t-muted-fg">{sub}</p> : null}
                    </div>
                    {cat && cat.productCount > 0 ? <span className="shrink-0 text-xs tabular-nums text-t-muted-fg">{cat.productCount}</span> : null}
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

/* ---------- Product card with steel chip + mini spec table ---------- */
/** Photo width in the home grid (2 → 4 columns, gap-3 sm:gap-5); listing grids pass their own via `imageSizes`. */
const HOME_CARD_SIZES = gridSizes({ base: 2, lg: 4 });

function ForgeCard({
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
  const mto = product.madeToOrder;
  const hasVariants = product.variants.length > 0;
  const saving = !hasVariants && product.comparePrice && product.comparePrice > product.price ? product.comparePrice - product.price : 0;
  const lowest = minPrice(product);
  const steel = steelOf(product, lang);
  // Mini spec table: specs first, then plain attributes (most seeded blades keep origin/length/handle there),
  // skipping the row already shown as the steel chip and duplicate keys.
  const seenKeys = new Set<string>();
  const specs = [...product.specs, ...product.attributes]
    .filter((s) => {
      const k = s.key.trim().toLowerCase();
      if (!s.value || seenKeys.has(k) || attributeValue(s, lang) === steel) return false;
      seenKeys.add(k);
      return true;
    })
    .slice(0, 2);
  return (
    <article className={cn("group flex flex-col border border-t-border bg-t-card transition hover:border-t-primary/60", className)}>
      <Link href={href} aria-label={name} className="relative block overflow-hidden bg-t-muted">
        <Img src={product.images[0]} alt={name} sizes={imageSizes} crop={1} className="aspect-square w-full object-cover motion-safe:transition motion-safe:duration-500 motion-safe:group-hover:scale-105" fallback={<Swords className="size-12 text-t-primary/40" />} />
        {steel ? (
          <span dir="auto" title={steel} className="absolute start-2 top-2 max-w-[calc(100%-1rem)] truncate border border-t-primary/70 bg-t-dark/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-t-primary sm:tracking-[0.15em] rtl:text-[13px] rtl:tracking-normal">
            {steel}
          </span>
        ) : null}
        {mto ? (
          <span className="absolute bottom-2 start-2 inline-flex items-center gap-1 bg-t-dark/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-t-dark-fg rtl:text-[13px] rtl:tracking-normal">
            <Hourglass className="size-3 text-t-primary" aria-hidden="true" />
            {product.leadTimeDays ? fmt(t(sui.madeToOrderShips, lang), { n: product.leadTimeDays }) : t(sui.madeToOrder, lang)}
          </span>
        ) : null}
        {!inStock ? (
          <span className="absolute inset-0 flex items-center justify-center bg-t-bg/60">
            <span className="bg-t-dark px-3 py-1 text-xs font-semibold uppercase tracking-wide text-t-dark-fg rtl:text-sm rtl:tracking-normal">{t(sui.soldOut, lang)}</span>
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        {product.category ? <span className="text-[11px] uppercase leading-snug tracking-[0.12em] text-t-muted-fg sm:tracking-[0.2em] rtl:text-[13px] rtl:leading-6 rtl:tracking-normal">{t(product.category.name, lang)}</span> : null}
        {/* narrow two-up cards get a third line so names like "Damascus Chef Knife 8" – Rosewood Handle" are not cut mid-word */}
        <h3 className="font-heading mt-1 line-clamp-3 text-sm sm:line-clamp-2 font-semibold leading-snug text-t-secondary sm:text-base">
          <Link href={href} className="hover:text-t-primary">
            {name}
          </Link>
        </h3>
        {specs.length ? (
          <dl className="mt-3 divide-y divide-t-border border-y border-t-border text-xs rtl:text-[13px]">
            {specs.map((s) => (
              <div key={s.key} className="flex justify-between gap-3 py-1.5">
                <dt className="text-t-muted-fg">{specLabel(s.key, lang)}</dt>
                {/* <bdi> keeps English values like "8 in" in order on Urdu pages */}
                <dd className="text-end font-medium text-t-fg">
                  <bdi>{attributeValue(s, lang)}</bdi>
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {/* narrow cards: price above a full-width button; wide cards: side by side (the button wraps below when tight) */}
        <div className="mt-auto flex flex-col gap-3 pt-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-2">
          {/* lang renders one amount instead of both scripts behind rtl:hidden; the 12px "from" / struck-through price
              step up to 13px in Urdu (Nastaliq at 12px is hard to read) */}
          <div className="min-w-0">
            <PriceTag lang={lang} price={lowest} comparePrice={hasVariants ? null : product.comparePrice} from={hasVariants && lowest < product.price ? t(sui.from, lang) : undefined} className="[&>span]:whitespace-nowrap rtl:[&>.text-xs]:text-[13px]" />
            {saving ? <p className="mt-0.5 text-xs font-medium text-t-primary rtl:text-[13px]">{fmt(t(sui.saveAmount, lang), { amount: formatPKR(saving, { lang }) })}</p> : null}
          </div>
          {/* made-to-order pieces open the product page: the advance and lead time are explained there before adding */}
          {!quickAdd ? null : inStock && !hasVariants && !mto ? (
            <QuickAddButton product={product} lang={lang} className="w-full whitespace-nowrap sm:ms-auto sm:w-auto" />
          ) : (
            <Link href={href} className="t-btn t-btn-outline w-full whitespace-nowrap px-3 py-2 text-sm text-t-primary sm:ms-auto sm:w-auto">
              {t(ui.viewDetails, lang)}
            </Link>
          )}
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
    <section id="products" className="border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} className="[&_h2]:text-t-secondary" />
        {/* 2 → 4 columns (no 3-column step): 8 products would leave a 3+3+2 orphan row on tablets */}
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {products.map((p) => (
            <ForgeCard key={p.id} product={p} ctx={ctx} />
          ))}
        </div>
        <div className="mt-10 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-outline uppercase tracking-wider text-t-primary rtl:tracking-normal" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Commission: the made-to-order story (lead time, advance, steps) ---------- */
function Commission({ ctx }: TemplatePageProps) {
  const d = section(ctx, commissionSection);
  if (!d) return null;
  const lang = ctx.lang;
  const title = t(d.title, lang);
  if (!title) return null;
  const steps = (d.steps ?? []).filter((x) => t(x.title, lang));
  return (
    <section id="commission" className="border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-14">
          <div className="relative">
            <div className="absolute -inset-px" style={EMBER} aria-hidden="true" />
            <Img
              src={d.image}
              alt=""
              // the image column of the 0.9fr / 1.1fr split (gap-14) from lg, the container width below
              sizes="(min-width: 1280px) 520px, (min-width: 1024px) calc((100vw - 120px) * 0.45), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)"
              crop={4 / 5}
              className="relative aspect-[4/5] w-full border border-t-border object-cover max-lg:aspect-[16/10]"
              fallback={<Anvil className="size-16 text-t-primary/40" />}
            />
          </div>
          <div>
            <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} align="left" className="mb-5 [&_h2]:text-t-secondary" />
            <RichText value={d.body} lang={lang} className="text-t-muted-fg" />
            {steps.length ? (
              <ol className="mt-8 grid gap-x-6 gap-y-5 sm:grid-cols-2">
                {steps.map((st, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="font-heading flex size-8 shrink-0 items-center justify-center border border-t-primary text-xs font-bold text-t-primary">{String(i + 1).padStart(2, "0")}</span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-t-secondary">{t(st.title, lang)}</span>
                      {t(st.text, lang) ? <span className="mt-1 block text-sm text-t-muted-fg rtl:leading-7">{t(st.text, lang)}</span> : null}
                    </span>
                  </li>
                ))}
              </ol>
            ) : null}
            {t(d.terms, lang) ? (
              <p className="mt-8 flex items-start gap-2 border-s-2 border-t-primary bg-t-bg/60 px-4 py-3 text-sm font-medium text-t-fg">
                <Hourglass className="mt-0.5 size-4 shrink-0 text-t-primary" aria-hidden="true" />
                {t(d.terms, lang)}
              </p>
            ) : null}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary w-full uppercase tracking-wide max-sm:text-sm sm:w-auto sm:tracking-wider rtl:tracking-normal!" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
              <CtaButton value={d.secondaryCta} ctx={ctx} className="t-btn t-btn-outline w-full uppercase tracking-wide text-t-secondary max-sm:text-sm sm:w-auto sm:tracking-wider rtl:tracking-normal!" icon={<MessageCircle className="size-4" />} />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Shelf: products from a few categories (knives & accessories) ---------- */
/** Up to `count` products taken in turn from each listed category (featured order), without repeats. */
async function shelfProducts(ctx: SiteContext, slugs: string[], count: number): Promise<ProductDTO[]> {
  const take = Math.min(12, Math.max(4, Math.floor(Number(count) || 8)));
  const lists = await Promise.all(slugs.map((slug) => getProducts(ctx.tenant.id, { categorySlug: slug, sort: "featured", take }).then((r) => r.items)));
  const out: ProductDTO[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < take && lists.some((l) => i < l.length); i++) {
    for (const l of lists) {
      const p = l[i];
      if (p && !seen.has(p.id) && out.length < take) {
        seen.add(p.id);
        out.push(p);
      }
    }
  }
  return out;
}

async function Shelf({ ctx }: TemplatePageProps) {
  const d = section(ctx, shelfSection);
  if (!d || !hasModule(ctx, "ecommerce")) return null;
  const slugs = String(d.categories ?? "")
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 4);
  if (!slugs.length) return null;
  const products = await shelfProducts(ctx, slugs, d.count);
  // a 2 → 4 column grid: whole rows only (4 or 8), so a short shelf never ends on a half row
  const shown = products.slice(0, products.length >= 8 ? 8 : 4);
  if (shown.length < 4) return null;
  return (
    <section id="shelf" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className="[&_h2]:text-t-secondary" />
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {shown.map((p) => (
            <ForgeCard key={p.id} product={p} ctx={ctx} />
          ))}
        </div>
        <div className="mt-10 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-outline uppercase tracking-wider text-t-primary rtl:tracking-normal" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Craft: horizontal numbered timeline ---------- */
const CRAFT_FULL = "(min-width: 1280px) 616px, (min-width: 1024px) calc((100vw - 104px) * 0.524), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)";
const CRAFT_HALF = "(min-width: 1280px) 302px, (min-width: 1024px) calc((100vw - 104px) * 0.262 - 6px), (min-width: 640px) calc((100vw - 60px) / 2), calc((100vw - 44px) / 2)";

function CraftTimeline({ ctx }: TemplatePageProps) {
  const d = section(ctx, craftSection);
  if (!d) return null;
  const lang = ctx.lang;
  const images = (d.images ?? []).filter(Boolean).slice(0, 4);
  const steps = d.steps ?? [];
  const cols = { 1: "md:grid-cols-1", 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4", 5: "md:grid-cols-5" }[Math.min(5, steps.length) as 1 | 2 | 3 | 4 | 5];
  return (
    <section id="craft" className="py-16 sm:py-20">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} align="left" className="mb-5 [&_h2]:text-t-secondary" />
            <RichText value={d.body} lang={lang} className="text-t-muted-fg" />
          </div>
          {images.length ? (
            <div className={cn("grid gap-3", images.length === 1 ? "grid-cols-1" : "grid-cols-2")}>
              {images.map((src, i) => (
                <Img
                  key={i}
                  src={src}
                  alt=""
                  // second column of the lg 1fr / 1.1fr split (gap-10), full container width below lg; gap-3 between photos
                  sizes={images.length === 1 || (images.length === 3 && i === 0) ? CRAFT_FULL : CRAFT_HALF}
                  crop={images.length === 1 ? 4 / 3 : images.length === 3 && i === 0 ? 2 : 1}
                  // three images: the first spans both columns so no grid cell is left empty
                  className={cn("w-full border border-t-border object-cover", images.length === 1 ? "aspect-[4/3]" : images.length === 3 && i === 0 ? "col-span-2 aspect-[2/1]" : "aspect-square")}
                  fallback={<Flame className="size-10 text-t-primary/40" />}
                />
              ))}
            </div>
          ) : null}
        </div>
        {/* horizontal timeline from md (one column per step, so no orphan cell); below md a vertical rail */}
        {steps.length ? (
          <ol className={cn("relative mt-14 grid gap-8", cols)}>
            <span className="absolute inset-x-0 top-5 hidden h-px bg-gradient-to-r from-t-primary/0 via-t-primary to-t-primary/0 md:block" aria-hidden="true" />
            {steps.map((s, i) => (
              <li key={i} className="relative max-md:grid max-md:grid-cols-[2.5rem_1fr] max-md:gap-x-4">
                {/* below md: number beside the text, with a vertical rail linking the stacked steps so they still read as a timeline */}
                {i < steps.length - 1 ? <span className="absolute -bottom-8 start-5 top-10 w-px bg-gradient-to-b from-t-primary/70 to-t-primary/10 md:hidden" aria-hidden="true" /> : null}
                <span className="font-heading relative flex size-10 items-center justify-center max-md:row-span-2 border border-t-primary bg-t-bg text-sm font-bold text-t-primary">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="font-heading mt-4 text-lg font-semibold uppercase tracking-wide text-t-secondary max-md:mt-1.5 rtl:tracking-normal">{t(s.title, lang)}</h3>
                <p className="mt-1 text-sm text-t-muted-fg rtl:mt-2 rtl:leading-7">{t(s.text, lang)}</p>
              </li>
            ))}
          </ol>
        ) : null}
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
        <div className={cn("grid items-center border border-t-border bg-t-card lg:grid-cols-2", d.align === "left" && "lg:[&>*:first-child]:order-2")}>
          <div className="p-6 sm:p-12">
            {t(d.eyebrow, lang) ? <span className="block text-xs font-bold uppercase tracking-[0.3em] text-t-primary rtl:text-sm rtl:tracking-normal">{t(d.eyebrow, lang)}</span> : null}
            {/* Nastaliq ascenders reach well above the line box, so Urdu gets more room under the eyebrow */}
            <h2 className="font-heading mt-3 text-3xl font-bold uppercase tracking-wide text-t-secondary sm:text-4xl rtl:mt-5">{title}</h2>
            <p className="mt-4 max-w-lg text-t-muted-fg">{t(d.text, lang)}</p>
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary uppercase tracking-wide max-sm:text-sm sm:tracking-wider rtl:tracking-normal!" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
          <div className="relative">
            <div className="absolute inset-0" style={EMBER} aria-hidden="true" />
            <Img
              src={d.image}
              alt=""
              // half of the bordered card from lg, full container width below
              sizes="(min-width: 1280px) 607px, (min-width: 1024px) calc(50vw - 33px), (min-width: 640px) calc(100vw - 50px), calc(100vw - 34px)"
              crop={4 / 3}
              className="relative aspect-[4/3] w-full object-cover"
              fallback={<Flame className="size-16 text-t-primary/40" />}
            />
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
        promo: () => <PromoStrip ctx={ctx} className="[&_p]:uppercase ltr:[&_p]:tracking-wider" />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        commission: () => <Commission ctx={ctx} />,
        craft: () => <CraftTimeline ctx={ctx} />,
        shelf: () => <Shelf ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        // the "why us" items as a compact trust bar right under the hero (COD, advance, lead time, delivery)
        features: () => <TrustBar ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="[&_h2]:text-t-secondary [&_img]:border [&_img]:border-t-border [&_img]:shadow-none" />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="border-y border-t-border [&_dd]:text-t-primary" />,
        // "masonry" centres a short last row (5 reviews → 3 + 2) instead of leaving an empty grid cell
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="masonry" columns={3} className="[&_h2]:text-t-secondary" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="border-t border-t-border bg-t-muted [&_h2]:text-t-secondary" />,
        // forge-dark wash with an ember glow + amber button: the default primary-tinted wash turned muddy brown here and the red accent
        // button clashed with the amber CTAs used everywhere else on the page
        cta: () => (
          <CtaBlock
            ctx={ctx}
            variant="split"
            overlayClassName="bg-t-dark/85 bg-[radial-gradient(55%_140%_at_100%_100%,color-mix(in_srgb,var(--t-primary)_32%,transparent),transparent_70%)]"
            buttonClassName="t-btn t-btn-primary uppercase tracking-wide max-sm:text-sm sm:tracking-wider rtl:tracking-normal!"
            className="[&>div>div]:border [&>div>div]:border-t-border [&_h2]:text-t-secondary rtl:[&_h2]:tracking-normal"
          />
        ),
      })}
    </>
  );
}

/**
 * The forge card (steel chip + mini spec table) on /shop, category pages and the PDP's "You may also like" too, so the
 * inner pages match the home grid. The stacked list layout keeps the shared row card.
 */
function ShopCard(props: ProductCardProps) {
  if (props.layout === "list") return <ProductCard {...props} />;
  return <ForgeCard product={props.product} ctx={props.ctx} quickAdd={props.showQuickAdd} imageSizes={props.imageSizes} className={props.className} />;
}

export const components: TemplateComponents = { Layout, Home, ProductCard: ShopCard };
