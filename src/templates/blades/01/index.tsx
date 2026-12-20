/**
 * blades-01 "Damascus Forge" (#601) — a dark atelier for a sword and knife house.
 *
 * Redesign 12-20 (owner brief: international standard, easy for anyone to follow, a brand feel, products easy to
 * choose). What changed and why:
 *  - Hero: the photo is shown at full strength beside the copy (it was dimmed to a murk behind centred text), with
 *    one clear headline, two buttons and a short proof row.
 *  - Shop by category: the three departments (Swords, Knives, Accessories) as large photo cards, each listing its own
 *    sub-categories. Eight mixed tiles (six sword types next to two departments) did not read as a hierarchy.
 *  - Product card: photo, category, name, one line of key facts, rating, price and one full-width button. The spec
 *    table ("Origin: Wazirabad" on every card), the long steel chip and the uneven buttons are gone.
 *  - Order: bestsellers, then one row per department (no product appears twice on the page), with the made-to-order
 *    and gift bands between the rows and the brand story after the shopping.
 * Type: Cinzel is kept for the brand, the hero and section titles only; product names and facts are in the body
 * face, in sentence case, because small caps at card size were hard to read.
 */
import * as React from "react";
import { cache } from "react";
import Link from "next/link";
import { Anvil, ArrowRight, Flame, Hourglass, MessageCircle, Search, Star, Swords } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { featuresSection, heroSection, promoSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, craftSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, badgeLabel, RichText, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { ls, t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock } from "@/modules/shared/ui";
import { CartButton, CartDrawer, EcommerceProviders, Money, ProductCard, QuickAddButton, effectivePrice, isInStock, minPrice, salePercent, sui, type CategoryDTO, type ProductCardProps, type ProductDTO } from "@/modules/ecommerce/ui";
import { getCategories, getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";
import { buildCategoryMenu, categoryChildren } from "@/modules/ecommerce/ui/category-menu";
import { stockState } from "@/modules/ecommerce/ui/stock-state";
import { fmt } from "@/modules/ecommerce/ui/strings";
import { getRatingIndex, type CardRating } from "@/modules/reviews/queries";
import { rui } from "@/modules/reviews/strings";
import { hasModule } from "@/modules/shared/module-gate";
import type { MegaMenu } from "@/modules/shared/ui/header-nav";
import { cardFacts, photoKey, shortName } from "./card";
import { SHELF_SECTIONS, commissionSection } from "./sections";

/* ---------- strings of this template ---------- */
const L = {
  viewAll: ls("View all", "سب دیکھیں"),
  chooseOptions: ls("Choose options", "آپشن منتخب کریں"),
  products: ls("{n} products", "{n} مصنوعات"),
  shop: ls("Shop {name}", "{name} دیکھیں"),
  newIn: ls("New", "نیا"),
  reviews: ls("{n} reviews", "{n} جائزے"),
  inPhoto: ls("In the photo", "تصویر میں"),
};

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
      {/* Site-wide type: every shared button (PDP, cart, checkout, contact, 404) gets the uppercase tracked label of the
          home buttons; inner-page titles and the shared blocks' section titles use Cinzel at the home's lighter weight
          (its lower case is small caps, so titles are not forced to capitals). Urdu ignores case and tracking. */}
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg [--t-btn-case:uppercase] [--t-btn-tracking:0.06em] [&_.t-eyebrow]:text-[11px] [&_.t-eyebrow]:font-semibold [&_.t-eyebrow]:tracking-[0.24em] [&_.t-section-title]:font-semibold [&_.t-section-title]:tracking-[0.02em] [&_.t-section-title]:text-t-secondary [&_main_h1]:tracking-[0.02em] rtl:[&_.t-section-title]:tracking-normal rtl:[&_main_h1]:tracking-normal">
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
            "[&>div>a>span]:uppercase ltr:[&>div>a>span]:tracking-[0.22em] rtl:[&>div>a>span]:tracking-normal [&>div>a>span]:text-t-primary",
            "max-sm:[&>div>a>span]:line-clamp-2 max-sm:[&>div>a>span]:whitespace-normal max-sm:[&>div>a>span]:text-base max-sm:ltr:[&>div>a>span]:leading-tight max-sm:ltr:[&>div>a>span]:tracking-[0.1em]",
            // gold-underline nav: desktop nav only (the mobile drawer's <nav> keeps its own roomy styling)
            "[&>div>nav_a]:rounded-none [&>div>nav_a]:border-b [&>div>nav_a]:border-transparent [&>div>nav_a]:uppercase [&>div>nav_a]:tracking-[0.14em] [&>div>nav_a]:text-xs rtl:[&>div>nav_a]:text-sm rtl:[&>div>nav_a]:tracking-normal",
            "[&>div>nav_a:hover]:border-t-primary [&>div>nav_a:hover]:bg-transparent [&>div>nav_a[aria-current=page]]:border-t-primary [&>div>nav_a[aria-current=page]]:text-t-primary",
            // the dark header's default active pill (grey box + text underline) would double the gold underline
            "[&>div>nav_a[aria-current=page]]:bg-transparent [&>div>nav_a[aria-current=page]]:no-underline",
            // the mega-menu trigger ("Shop" button) matches the links; open or current = gold underline
            "[&>div>nav_button]:rounded-none [&>div>nav_button]:border-b [&>div>nav_button]:border-transparent [&>div>nav_button]:uppercase [&>div>nav_button]:tracking-[0.14em] [&>div>nav_button]:text-xs rtl:[&>div>nav_button]:text-sm rtl:[&>div>nav_button]:tracking-normal",
            "[&>div>nav_button:hover]:border-t-primary [&>div>nav_button:hover]:bg-transparent [&>div>nav_button[aria-expanded=true]]:border-t-primary [&>div>nav_button[data-current]]:border-t-primary [&>div>nav_button[data-current]]:text-t-primary [&>div>nav_button[data-current]]:no-underline",
            // 320px phones: "Damascus Forge Wazirabad" needs a smaller size to fit two lines without an ellipsis
            "max-[359px]:ltr:[&>div>a>span]:text-[13px]! max-[359px]:ltr:[&>div>a>span]:tracking-[0.02em]!",
          )}
          rightSlot={
            <>
              {/* search: to the shop's search field (tablets and up; phones reach it from the menu's Shop link) */}
              <Link href="/shop#shop-search" aria-label={t(ui.search, ctx.lang)} className="hidden rounded-full p-2 text-t-primary transition hover:bg-t-dark-fg/10 sm:inline-flex">
                <Search className="size-5" aria-hidden="true" />
              </Link>
              <CartButton ctx={lc} mode="drawer" className="text-t-primary hover:bg-t-dark-fg/10" />
            </>
          }
          // customer-account icon (C3) in the cart icon's gold
          accountClassName="text-t-primary hover:bg-t-dark-fg/10"
        />
        <main id="main" className="flex-1">{children}</main>
        {/* footer brand engraved like the header brand (gold, uppercase, wide tracking) instead of plain white small caps */}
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

/* ---------- shared pieces of the home ---------- */
const BTN = "t-btn text-[13px] uppercase tracking-[0.1em] rtl:text-sm rtl:tracking-normal!";
const BTN_PRIMARY = cn(BTN, "t-btn-primary");
/** hairline outline (the shared 2px outline read heavy beside the photo cards) */
const BTN_QUIET = cn(BTN, "border border-t-dark-fg/30 text-t-secondary hover:border-t-primary hover:text-t-primary");

/** Small gold label over a title: a short rule, then the text. */
function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-t-primary rtl:text-sm rtl:tracking-normal", className)}>
      <span className="h-px w-7 shrink-0 bg-t-primary/70" aria-hidden="true" />
      {children}
    </p>
  );
}

/** Section title, left aligned, with an optional action ("View all") on the same line from tablets up. */
function Head({ eyebrow, title, lang, action, className }: { eyebrow?: LocalizedString | string; title?: LocalizedString | string; lang: Lang; action?: React.ReactNode; className?: string }) {
  const e = t(eyebrow, lang);
  const ttl = t(title, lang);
  if (!e && !ttl) return null;
  return (
    <div className={cn("mb-8 flex items-end justify-between gap-6 sm:mb-10", className)}>
      <div className="min-w-0">
        {e ? <Eyebrow>{e}</Eyebrow> : null}
        {ttl ? <h2 className={cn("font-heading text-balance text-[1.65rem] font-semibold leading-tight tracking-[0.02em] text-t-secondary sm:text-[2.1rem] rtl:tracking-normal", e && "mt-3 rtl:mt-4")}>{ttl}</h2> : null}
      </div>
      {action ? <div className="hidden shrink-0 pb-1 sm:block">{action}</div> : null}
    </div>
  );
}

/** "View all →" text link beside a section title. */
function MoreLink({ value, ctx }: { value: { label: LocalizedString; href: string } | undefined; ctx: SiteContext }) {
  const label = t(value?.label, ctx.lang);
  if (!value?.href || !label) return null;
  return (
    <SmartLink href={value.href} ctx={ctx} className="group/more inline-flex items-center gap-2 border-b border-t-border pb-1 text-sm font-medium text-t-fg transition hover:border-t-primary hover:text-t-primary">
      {label}
      <ArrowRight className="size-4 transition motion-safe:group-hover/more:translate-x-0.5 rtl:rotate-180 motion-safe:rtl:group-hover/more:-translate-x-0.5" aria-hidden="true" />
    </SmartLink>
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
    list,
    find: (href: string | undefined) => list.find((c) => c.slug === slugOf(href)),
    bySlug: (slug: string) => list.find((c) => c.slug === slug),
    missing: (href: string | undefined) => hasModule(ctx, "ecommerce") && slugOf(href) !== undefined && !slugs.has(slugOf(href) as string),
  };
}

/* ---------- Hero: copy beside a full-strength photo ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const live = await liveCategories(ctx);
  const cta = <T extends { href: string }>(v: T | undefined): T | undefined => (v && live.missing(v.href) ? { ...v, href: "/shop" } : v);
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  const { heroProduct: spot } = await homeMerch(ctx);
  return (
    <section className="relative isolate overflow-hidden bg-t-dark">
      {/* phones and tablets: the photo is a band across the top and the copy starts on its lower edge; from lg it takes
          the far 64% of the section, so the subject stays clear of the copy */}
      <div className="absolute inset-x-0 top-0 -z-10 h-[21rem] sm:h-[26rem] lg:inset-y-0 lg:start-[36%] lg:h-auto" aria-hidden="true">
        <Img src={h.image} alt="" priority sizes="(min-width: 1024px) 64vw, 100vw" className="h-full w-full object-cover" fallback={<Swords className="size-24 text-t-primary/20" />} />
        <div className="absolute inset-0 bg-gradient-to-t from-t-dark via-t-dark/35 to-transparent lg:hidden" />
        <div className="absolute inset-0 hidden bg-gradient-to-r from-t-dark via-t-dark/40 to-transparent lg:block rtl:bg-gradient-to-l" />
        <div className="absolute inset-x-0 bottom-0 hidden h-32 bg-gradient-to-t from-t-dark/70 to-transparent lg:block" />
      </div>
      <Container className="relative flex flex-col justify-end pb-10 pt-60 sm:pb-14 sm:pt-80 lg:min-h-[43rem] lg:justify-center lg:py-28">
        {/* the hero photo shows a product of the store: name and price, one tap from its page */}
        {spot ? (
          <Link
            href={`/shop/${spot.slug}`}
            className="group/spot absolute end-4 top-4 z-10 flex max-w-[12.5rem] items-center gap-3 rounded-[var(--t-radius)] border border-t-dark-fg/20 bg-t-dark/70 px-3 py-2 text-t-dark-fg backdrop-blur-md transition hover:border-t-primary sm:end-6 sm:top-6 sm:max-w-[15rem] sm:px-3.5 sm:py-2.5 lg:bottom-9 lg:end-8 lg:top-auto lg:max-w-xs"
          >
            <span className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-t-primary rtl:text-xs rtl:tracking-normal">{t(L.inPhoto, lang)}</span>
              <span className="mt-0.5 block truncate text-[13px] font-medium rtl:leading-7">{t(spot.name, lang)}</span>
              <Money value={minPrice(spot)} lang={lang} className="text-xs text-t-dark-fg/75 max-sm:hidden" />
            </span>
            <ArrowRight className="size-4 shrink-0 text-t-primary transition motion-safe:group-hover/spot:translate-x-0.5 rtl:rotate-180 motion-safe:rtl:group-hover/spot:-translate-x-0.5" aria-hidden="true" />
          </Link>
        ) : null}
        <div className="max-w-[35rem]">
          {t(h.eyebrow, lang) ? <Eyebrow>{t(h.eyebrow, lang)}</Eyebrow> : null}
          <h1 className="font-heading mt-5 text-balance text-[2.35rem] font-semibold tracking-[0.02em] text-t-secondary ltr:leading-[1.08] sm:text-6xl lg:text-[4.1rem] rtl:mt-6 rtl:tracking-normal">{t(h.title, lang)}</h1>
          {t(h.subtitle, lang) ? <p className="mt-5 max-w-[30rem] text-base leading-7 text-t-dark-fg/75 sm:text-lg sm:leading-8">{t(h.subtitle, lang)}</p> : null}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <CtaButton value={cta(h.primaryCta)} ctx={ctx} className={cn(BTN_PRIMARY, "w-full px-7 py-3.5 sm:w-auto")} icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={cta(h.secondaryCta)} ctx={ctx} className={cn(BTN_QUIET, "w-full px-7 py-3.5 sm:w-auto")} />
          </div>
          {badges.length ? (
            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2.5 border-t border-t-dark-fg/15 pt-5 text-[13px] text-t-dark-fg/80 sm:mt-9 sm:gap-x-6 sm:pt-6 sm:text-sm lg:w-max lg:max-w-[44rem]">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="text-t-primary [&_svg]:size-4" aria-hidden="true">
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

/* ---------- Trust strip: the "features" section as one slim line under the hero ---------- */
const TRUST_COLS: Record<number, string> = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4", 5: "sm:grid-cols-3 lg:grid-cols-5" };

function TrustBar({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuresSection);
  const items = d?.items?.filter((it) => t(it.title, ctx.lang)) ?? [];
  if (!d || !items.length) return null;
  const lang = ctx.lang;
  return (
    <section id="trust" aria-labelledby="trust-title" className="border-y border-t-border bg-t-dark">
      <h2 id="trust-title" className="sr-only">
        {t(d.title, lang) || t(d.eyebrow, lang)}
      </h2>
      <Container>
        <ul className={cn("grid grid-cols-2 gap-x-5 gap-y-4 py-6 sm:py-7", TRUST_COLS[Math.min(items.length, 5)] ?? "sm:grid-cols-3 lg:grid-cols-4")}>
          {items.map((it, i) => (
            <li key={i} className={cn("flex items-start gap-3", items.length % 2 === 1 && i === items.length - 1 && "max-sm:col-span-2")}>
              <span className="mt-0.5 shrink-0 text-t-primary [&_svg]:size-5" aria-hidden="true">
                <Icon name={it.icon} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-t-secondary">{t(it.title, lang)}</span>
                {/* phones keep the five promises to their titles (two short columns instead of a screen of text) */}
                {t(it.text, lang) ? <span className="mt-0.5 hidden text-xs leading-5 text-t-muted-fg sm:block rtl:text-[13px] rtl:leading-6">{t(it.text, lang)}</span> : null}
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Departments: the top categories as photo cards with their sub-categories ---------- */
const DEPT_COLS: Record<number, string> = { 1: "", 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-2 xl:grid-cols-4" };
const DEPT_SIZES: Record<number, string> = {
  1: "(min-width: 1280px) 1216px, 100vw",
  2: "(min-width: 1280px) 598px, (min-width: 768px) 50vw, 100vw",
  3: "(min-width: 1280px) 392px, (min-width: 768px) 33vw, 100vw",
  4: "(min-width: 1280px) 289px, (min-width: 768px) 50vw, 100vw",
};

/**
 * A tile linking to /shop/c/<slug> shows that category's photo, product count and sub-categories unless the admin set
 * its own image; a tile whose category does not show (deleted or paused) is left out. The first four tiles are shown.
 */
async function Departments({ ctx }: TemplatePageProps) {
  const d = section(ctx, collectionsSection);
  if (!d || !d.items.length) return null;
  const lang = ctx.lang;
  const live = await liveCategories(ctx);
  const items = d.items.filter((it) => !live.missing(it.href)).slice(0, 4);
  if (!items.length) return null;
  const n = items.length;
  return (
    <section id="collections" className="py-14 sm:py-20">
      <Container>
        <Head eyebrow={d.eyebrow} title={d.title} lang={lang} action={<MoreLink value={{ label: sui.viewAll, href: "/shop" }} ctx={ctx} />} />
        <ul className={cn("grid gap-4 sm:gap-5", DEPT_COLS[n])}>
          {items.map((it, i) => {
            const cat = live.find(it.href);
            const title = t(it.title, lang) || (cat ? t(cat.name, lang) : "");
            const sub = t(it.subtitle, lang);
            const kids = cat ? categoryChildren(live.list, cat.id).filter((c) => c.productCount > 0).slice(0, 6) : [];
            return (
              <li key={i} className="group relative flex flex-col overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-card transition hover:border-t-primary/60">
                <div className="grid overflow-hidden [&>*]:col-start-1 [&>*]:row-start-1">
                  <Img
                    src={it.image || cat?.imageUrl || undefined}
                    alt=""
                    sizes={DEPT_SIZES[n]}
                    crop={n === 1 ? 21 / 9 : 4 / 3}
                    className={cn("w-full object-cover motion-safe:transition motion-safe:duration-700 motion-safe:group-hover:scale-[1.04]", n === 1 ? "aspect-[16/10] md:aspect-[21/9]" : "aspect-[16/10] md:aspect-[4/3]")}
                    fallback={<Swords className="size-12 text-t-primary/40" />}
                  />
                  <div className="h-3/5 self-end bg-gradient-to-t from-t-dark via-t-dark/55 to-transparent" aria-hidden="true" />
                  <div className="self-end p-5 sm:p-6">
                    {cat && cat.productCount > 0 ? <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-t-dark-fg/75 rtl:text-[13px] rtl:tracking-normal">{fmt(t(L.products, lang), { n: cat.productCount })}</p> : null}
                    <h3 className="font-heading mt-1 text-[1.7rem] font-semibold leading-tight tracking-[0.02em] text-t-secondary md:text-2xl lg:text-3xl rtl:mt-3 rtl:tracking-normal">
                      {/* the whole card opens the department (the link is stretched over the card: nothing between the two
                          is positioned); the sub-category links sit above it */}
                      <SmartLink href={it.href || "/shop"} ctx={ctx} className="outline-none after:absolute after:inset-0 after:content-[''] group-hover:text-t-primary focus-visible:text-t-primary">
                        {title}
                      </SmartLink>
                    </h3>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  {sub ? <p className="text-sm leading-6 text-t-muted-fg">{sub}</p> : null}
                  {kids.length ? (
                    <ul className={cn("relative z-10 -mx-5 flex gap-1.5 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden", sub && "mt-4")}>
                      {kids.map((c) => (
                        <li key={c.id} className="shrink-0">
                          <Link href={`/shop/c/${c.slug}`} className="block rounded-full border border-t-border px-3 py-1.5 text-xs text-t-fg transition hover:border-t-primary hover:text-t-primary rtl:text-[13px]">
                            {shortName(t(c.name, lang))}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <span className="mt-auto inline-flex items-center gap-2 pt-5 text-[12px] font-semibold uppercase tracking-[0.14em] text-t-primary rtl:text-sm rtl:tracking-normal" aria-hidden="true">
                    {fmt(t(L.shop, lang), { name: title })}
                    <ArrowRight className="size-4 transition motion-safe:group-hover:translate-x-1 rtl:rotate-180 motion-safe:rtl:group-hover:-translate-x-1" />
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Product card ---------- */
/** Photo width in the home grids (2 columns, 4 from md); listing grids pass their own via `imageSizes`. */
const HOME_CARD_SIZES = "(min-width: 1280px) 290px, (min-width: 768px) 23vw, 46vw";
/** Photo width in a product row: a 62vw slide on phones, then the same 2 → 4 column grid. */
const ROW_CARD_SIZES = "(min-width: 1280px) 290px, (min-width: 768px) 23vw, (min-width: 640px) 46vw, 62vw";

/** Tenant id of a card's context: pages hand the grid their site context (see ProductGrid), a bare `{ lang }` has none. */
function tenantIdOf(ctx: ProductCardProps["ctx"]): string | undefined {
  const id = (ctx as { tenant?: { id?: unknown } }).tenant?.id;
  return typeof id === "string" ? id : undefined;
}

const CARD_BTN = "t-btn relative z-10 w-full border border-t-border bg-transparent px-3 py-2.5 text-[12px] uppercase tracking-[0.1em] text-t-secondary transition hover:border-t-primary rtl:text-[13px] rtl:tracking-normal!";

function BladeCard({
  product,
  ctx,
  rating,
  quickAdd = true,
  imageSizes = HOME_CARD_SIZES,
  className,
}: {
  product: ProductDTO;
  ctx: ProductCardProps["ctx"];
  rating?: CardRating;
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
  const lowest = minPrice(product);
  // a variant with its own price makes the product-level compare price meaningless (same rule as the shared card)
  const compare = product.variants.every((v) => effectivePrice(product, v) === product.price) ? product.comparePrice : null;
  const pct = salePercent(product.price, compare);
  const facts = cardFacts(product, lang);
  const stock = stockState(product, null, 3);
  const direct = inStock && !hasVariants && !mto;
  // at most two labels on the photo: the offer first, then how it is sold
  const labels: React.ReactNode[] = [];
  if (pct) labels.push(<span key="sale" dir="ltr" className="bg-t-accent px-2 py-1 text-t-accent-fg">-{pct}%</span>);
  if (mto) {
    labels.push(
      <span key="mto" className="inline-flex items-center gap-1 bg-t-dark/85 px-2 py-1 text-t-dark-fg backdrop-blur-sm">
        <Hourglass className="size-3 text-t-primary" aria-hidden="true" />
        {t(sui.madeToOrder, lang)}
      </span>,
    );
  } else if (stock.kind === "low" && !hasVariants) {
    labels.push(<span key="low" className="bg-t-dark/85 px-2 py-1 text-t-primary backdrop-blur-sm">{fmt(t(sui.lowStock, lang), { n: stock.left })}</span>);
  } else if (product.tags.includes("new") && inStock) {
    labels.push(<span key="new" className="bg-t-primary px-2 py-1 text-t-primary-fg">{t(L.newIn, lang)}</span>);
  }
  return (
    <article className={cn("group/card relative flex h-full flex-col", className)}>
      <div className="relative overflow-hidden rounded-[var(--t-radius)] bg-t-muted">
        {/* photos sit a touch under full brightness on the dark page (studio shots on white glared) and lift on hover */}
        <Img
          src={product.images[0]}
          alt=""
          sizes={imageSizes}
          crop={1}
          className="aspect-square w-full object-cover brightness-[0.93] motion-safe:transition motion-safe:duration-500 group-hover/card:brightness-100 motion-safe:group-hover/card:scale-[1.04]"
          fallback={<Swords className="size-12 text-t-primary/40" />}
        />
        {/* desktop: the second photo on hover */}
        {product.images[1] ? (
          <Img src={product.images[1]} alt="" sizes={imageSizes} crop={1} className="absolute inset-0 hidden h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover/card:opacity-100 lg:block" />
        ) : null}
        {labels.length ? <div className="absolute start-2.5 top-2.5 flex flex-col items-start gap-1.5 text-[10px] font-semibold uppercase leading-none tracking-[0.08em] rtl:text-xs rtl:tracking-normal [&>span]:rounded-[var(--t-radius)]">{labels.slice(0, 2)}</div> : null}
        {!inStock ? (
          <span className="absolute inset-0 flex items-center justify-center bg-t-bg/65">
            <span className="rounded-[var(--t-radius)] bg-t-dark px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-t-dark-fg rtl:text-sm rtl:tracking-normal">{t(sui.soldOut, lang)}</span>
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col pt-3.5">
        <div className="flex min-h-4 items-center justify-between gap-2">
          {product.category ? <span className="truncate text-[11px] uppercase tracking-[0.14em] text-t-muted-fg rtl:text-[13px] rtl:tracking-normal">{shortName(t(product.category.name, lang))}</span> : <span />}
          {rating && rating.count > 0 ? (
            <span className="flex shrink-0 items-center gap-1 text-xs text-t-fg" role="img" aria-label={`${fmt(t(rui.outOf5, lang), { r: rating.average.toFixed(1) })} · ${fmt(t(L.reviews, lang), { n: rating.count })}`}>
              <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              <bdi dir="ltr" aria-hidden="true">
                {rating.average.toFixed(1)} <span className="text-t-muted-fg">({rating.count})</span>
              </bdi>
            </span>
          ) : null}
        </div>
        <h3 className="mt-1.5 line-clamp-2 min-h-[2.75em] text-sm font-medium leading-snug text-t-secondary sm:text-[15px] rtl:min-h-16 rtl:leading-8">
          {/* one link for the whole card (stretched over it); the button below sits above it */}
          <Link href={href} className="outline-none after:absolute after:inset-0 after:content-[''] hover:text-t-primary focus-visible:after:rounded-[var(--t-radius)] focus-visible:after:ring-2 focus-visible:after:ring-t-primary">
            {name}
          </Link>
        </h3>
        {facts ? (
          <p className="mt-1 truncate text-xs text-t-muted-fg rtl:text-[13px] rtl:leading-6">
            <bdi>{facts}</bdi>
          </p>
        ) : null}
        <p className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          {hasVariants && lowest < product.price ? <span className="text-xs text-t-muted-fg rtl:text-[13px]">{t(sui.from, lang)}</span> : null}
          <Money value={lowest} lang={lang} className="text-base font-semibold text-t-secondary" />
          {pct ? <Money value={compare as number} lang={lang} className="text-xs text-t-muted-fg line-through rtl:text-[13px]" /> : null}
        </p>
        {quickAdd ? (
          <div className="mt-auto pt-3.5">
            {direct ? (
              <QuickAddButton product={product} lang={lang} label={t(ui.addToCart, lang)} className={cn(CARD_BTN, "hover:bg-t-primary hover:text-t-primary-fg hover:filter-none")} />
            ) : (
              // made-to-order pieces and products with options open the product page (the advance, lead time and
              // options are chosen there); the card itself is the link, so this is its visible label
              <span className={cn(CARD_BTN, "pointer-events-none group-hover/card:border-t-primary group-hover/card:text-t-primary")} aria-hidden="true">
                {t(hasVariants && inStock ? L.chooseOptions : ui.viewDetails, lang)}
              </span>
            )}
          </div>
        ) : null}
      </div>
    </article>
  );
}

/* ---------- what the home shows: bestsellers, then one row per department, no product twice ---------- */
async function bestsellers(ctx: SiteContext, mode: string, count: number): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Math.floor(Number(count) || 8)));
  if (mode === "newest") return (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  const featured = await getFeaturedProducts(ctx.tenant.id, take);
  if (featured.length >= take) return featured;
  // top up a short featured list with other products so the 4-column grid never shows half-empty rows
  const seen = new Set(featured.map((p) => p.id));
  const extra = (await getProducts(ctx.tenant.id, { sort: "featured", take })).items.filter((p) => !seen.has(p.id));
  return [...featured, ...extra].slice(0, take);
}

const slugList = (v: unknown) =>
  String(v ?? "")
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 4);

const rowCount = (v: unknown) => Math.min(12, Math.max(4, Math.floor(Number(v) || 4)));


/**
 * The product lists of the home, worked out once per request in page order: a product shown in an earlier list is
 * left out of the later ones (the old home repeated four products), and each row is cut to whole lines of four.
 * Also the store's card ratings, read alongside, and the product the hero photo shows (if it is one of them).
 */
const homeMerch = cache(async (ctx: SiteContext) => {
  const empty = { lists: new Map<string, ProductDTO[]>(), ratings: new Map<string, CardRating>(), heroProduct: undefined as ProductDTO | undefined };
  if (!hasModule(ctx, "ecommerce")) return empty;
  const tenantId = ctx.tenant.id;
  const best = section(ctx, featuredProductsSection);
  const rows = SHELF_SECTIONS.map((def) => ({ key: def.key, d: section(ctx, def) })).filter((r) => r.d && slugList(r.d.categories).length);
  const [ratings, bestList, ...rowLists] = await Promise.all([
    getRatingIndex(tenantId),
    best ? bestsellers(ctx, best.mode, best.count) : Promise.resolve([] as ProductDTO[]),
    ...rows.map(async (r) => {
      // over-read, so the row still fills after products shown above it are left out
      const lists = await Promise.all(slugList(r.d!.categories).map((slug) => getProducts(tenantId, { categorySlug: slug, sort: "featured", take: 24 }).then((x) => x.items)));
      // several categories: one product from each in turn
      const out: ProductDTO[] = [];
      for (let i = 0; lists.some((l) => i < l.length); i++) for (const l of lists) if (l[i]) out.push(l[i]);
      return out;
    }),
  ]);
  const pool = new Map<string, ProductDTO[]>([["featuredProducts", bestList], ...rows.map((r, i) => [r.key, rowLists[i]] as [string, ProductDTO[]])]);
  const want = new Map<string, number>(rows.map((r) => [r.key, rowCount(r.d!.count)]));
  // the product the hero photo shows, if any: the hero links to it, and the lists below do not show its photo again
  const heroPhoto = photoKey(section(ctx, heroSection)?.image);
  const heroProduct = heroPhoto ? [...pool.values()].flat().find((p) => photoKey(p.images[0]) === heroPhoto) : undefined;
  const used = new Set<string>(heroProduct ? [heroProduct.id] : []);
  const lists = new Map<string, ProductDTO[]>();
  for (const s of ctx.orderedSections) {
    const all = pool.get(s.key);
    if (!all) continue;
    const fresh = all.filter((p) => !used.has(p.id));
    const n = want.get(s.key);
    // a row shows whole lines of four (4, 8 or 12); with fewer than four fresh products it is not shown
    const shown = n === undefined ? fresh : fresh.slice(0, Math.floor(Math.min(n, fresh.length) / 4) * 4);
    for (const p of shown) used.add(p.id);
    lists.set(s.key, shown);
  }
  return { lists, ratings, heroProduct };
});

/* ---------- Bestsellers ---------- */
async function Products({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredProductsSection);
  if (!d) return null;
  const { lists, ratings } = await homeMerch(ctx);
  const products = lists.get("featuredProducts") ?? [];
  if (!products.length) return null;
  return (
    <section id="products" className="border-y border-t-border bg-t-muted py-14 sm:py-20">
      <Container>
        <Head eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} action={<MoreLink value={d.cta} ctx={ctx} />} />
        {/* 2 → 4 columns (no 3-column step): 8 products would leave a 3+3+2 orphan row */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-9 max-sm:[&>*:nth-child(n+7)]:hidden sm:gap-x-5 sm:gap-y-12 md:grid-cols-4">
          {products.map((p) => (
            <BladeCard key={p.id} product={p} ctx={ctx} rating={ratings.get(p.id)} />
          ))}
        </div>
        <div className="mt-10 sm:hidden">
          <CtaButton value={d.cta} ctx={ctx} className={cn(BTN_QUIET, "w-full")} icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Product row of one department ---------- */
async function Shelf({ ctx, def }: TemplatePageProps & { def: (typeof SHELF_SECTIONS)[number] }) {
  const d = section(ctx, def);
  if (!d || !hasModule(ctx, "ecommerce")) return null;
  const { lists, ratings } = await homeMerch(ctx);
  const products = lists.get(def.key) ?? [];
  if (products.length < 4) return null;
  const lang = ctx.lang;
  const live = await liveCategories(ctx);
  const slugs = slugList(d.categories);
  // quick links: the sub-categories of the row's category (one category), or the listed categories themselves
  const first = live.bySlug(slugs[0]);
  const chips = (slugs.length === 1 && first ? categoryChildren(live.list, first.id) : slugs.map((s) => live.bySlug(s)).filter((c): c is CategoryDTO => Boolean(c))).filter((c) => c.productCount > 0).slice(0, 8);
  const more = d.cta && live.missing(d.cta.href) ? { ...d.cta, href: "/shop" } : d.cta;
  return (
    <section id={def.key} className="py-14 sm:py-20">
      <Container>
        <Head eyebrow={d.eyebrow} title={d.title || first?.name} lang={lang} action={<MoreLink value={more} ctx={ctx} />} className={chips.length ? "mb-5 sm:mb-6" : undefined} />
        {chips.length ? (
          <ul className="-mx-4 mb-7 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:mb-9 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
            {chips.map((c) => (
              <li key={c.id} className="shrink-0">
                <Link href={`/shop/c/${c.slug}`} className="block rounded-full border border-t-border px-4 py-2 text-[13px] text-t-fg transition hover:border-t-primary hover:text-t-primary">
                  {shortName(t(c.name, lang))}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        {/* phones: one swipeable line (the next card peeks in); from sm a 2-column grid, 4 columns from md */}
        <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-5 sm:gap-y-12 sm:overflow-visible sm:px-0 sm:pb-0 md:grid-cols-4 [&::-webkit-scrollbar]:hidden">
          {products.map((p) => (
            <div key={p.id} className="w-[62vw] max-w-[17rem] shrink-0 snap-start sm:w-auto sm:max-w-none">
              <BladeCard product={p} ctx={ctx} rating={ratings.get(p.id)} imageSizes={ROW_CARD_SIZES} />
            </div>
          ))}
        </div>
        <div className="mt-8 sm:hidden">
          <CtaButton value={more} ctx={ctx} className={cn(BTN_QUIET, "w-full")} icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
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
    <section id="commission" className="border-y border-t-border bg-t-dark py-14 sm:py-20">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-16">
          <Img
            src={d.image}
            alt=""
            // the image column of the 0.85fr / 1.15fr split (gap-16) from lg, the container width below
            sizes="(min-width: 1280px) 490px, (min-width: 1024px) calc((100vw - 128px) * 0.425), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)"
            crop={4 / 5}
            className="aspect-[4/5] w-full rounded-[var(--t-radius)] object-cover max-lg:aspect-[16/10]"
            fallback={<Anvil className="size-16 text-t-primary/40" />}
          />
          <div>
            <Head eyebrow={d.eyebrow} title={d.title} lang={lang} className="mb-5 sm:mb-5" />
            <RichText value={d.body} lang={lang} className="max-w-xl text-t-muted-fg" />
            {steps.length ? (
              <ol className="mt-9 grid gap-x-8 gap-y-7 sm:grid-cols-2">
                {steps.map((st, i) => (
                  <li key={i} className="border-t border-t-border pt-4">
                    <span className="font-heading text-sm font-semibold tracking-[0.1em] text-t-primary" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="mt-1.5 block font-medium text-t-secondary">{t(st.title, lang)}</span>
                    {t(st.text, lang) ? <span className="mt-1 block text-sm leading-6 text-t-muted-fg rtl:leading-7">{t(st.text, lang)}</span> : null}
                  </li>
                ))}
              </ol>
            ) : null}
            {t(d.terms, lang) ? (
              <p className="mt-8 flex items-start gap-2.5 rounded-[var(--t-radius)] border border-t-border bg-t-card px-4 py-3 text-sm text-t-fg">
                <Hourglass className="mt-0.5 size-4 shrink-0 text-t-primary" aria-hidden="true" />
                {t(d.terms, lang)}
              </p>
            ) : null}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <CtaButton value={d.cta} ctx={ctx} className={cn(BTN_PRIMARY, "w-full sm:w-auto")} icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
              <CtaButton value={d.secondaryCta} ctx={ctx} className={cn(BTN_QUIET, "w-full sm:w-auto")} icon={<MessageCircle className="size-4" />} />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Craft: how a blade is made, as numbered steps ---------- */
const CRAFT_SIZES: Record<number, string> = {
  1: "(min-width: 1280px) 1216px, 100vw",
  2: "(min-width: 1280px) 598px, 50vw",
  3: "(min-width: 1280px) 392px, (min-width: 640px) 33vw, 50vw",
};

function CraftTimeline({ ctx }: TemplatePageProps) {
  const d = section(ctx, craftSection);
  if (!d) return null;
  const lang = ctx.lang;
  const images = (d.images ?? []).filter(Boolean).slice(0, 3);
  const steps = d.steps ?? [];
  const cols = { 1: "md:grid-cols-1", 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4", 5: "md:grid-cols-5" }[Math.min(5, steps.length) as 1 | 2 | 3 | 4 | 5];
  return (
    <section id="craft" className="py-14 sm:py-20">
      <Container>
        <div className="grid gap-x-16 gap-y-5 lg:grid-cols-2 lg:items-end">
          <Head eyebrow={d.eyebrow} title={d.title} lang={lang} className="mb-0 sm:mb-0" />
          <RichText value={d.body} lang={lang} className="text-t-muted-fg" />
        </div>
        {images.length ? (
          <div className={cn("mt-9 grid gap-3 sm:gap-5", images.length === 1 ? "grid-cols-1" : images.length === 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3")}>
            {images.map((src, i) => (
              <Img
                key={i}
                src={src}
                alt=""
                sizes={CRAFT_SIZES[images.length]}
                crop={images.length === 1 ? 21 / 9 : 4 / 3}
                // three photos on phones: the first spans both columns so no grid cell is left empty
                className={cn("w-full rounded-[var(--t-radius)] object-cover", images.length === 1 ? "aspect-[21/9]" : "aspect-[4/3]", images.length === 3 && i === 0 && "max-sm:col-span-2 max-sm:aspect-[2/1]")}
                fallback={<Flame className="size-10 text-t-primary/40" />}
              />
            ))}
          </div>
        ) : null}
        {/* one column per step from md; below md a vertical list */}
        {steps.length ? (
          <ol className={cn("mt-10 grid gap-x-6 gap-y-6", cols)}>
            {steps.map((s, i) => (
              <li key={i} className="border-t border-t-border pt-4">
                <span className="font-heading text-sm font-semibold tracking-[0.1em] text-t-primary" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-1.5 font-medium text-t-secondary">{t(s.title, lang)}</h3>
                <p className="mt-1 text-sm leading-6 text-t-muted-fg rtl:mt-2 rtl:leading-7">{t(s.text, lang)}</p>
              </li>
            ))}
          </ol>
        ) : null}
      </Container>
    </section>
  );
}

/* ---------- Banner: one wide photo band (gifts) ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = section(ctx, bannerSection);
  if (!d) return null;
  const lang = ctx.lang;
  const title = t(d.title, lang);
  if (!title) return null;
  // the copy sits on the side the admin chose; the photo fades towards it
  const end = d.align === "left";
  return (
    <section id="banner" className="py-4 sm:py-6">
      <Container>
        <div className="relative isolate flex min-h-[24rem] items-end overflow-hidden rounded-[var(--t-radius)] bg-t-dark sm:min-h-[26rem] sm:items-center">
          {/* phones: the photo fills the band and fades downwards; from sm it keeps to the far 62% and fades towards the copy */}
          <div className={cn("absolute inset-0 -z-10", end ? "sm:end-[38%]" : "sm:start-[38%]")} aria-hidden="true">
            <Img src={d.image} alt="" sizes="(min-width: 1280px) 760px, (min-width: 640px) 62vw, 100vw" className="h-full w-full object-cover" fallback={<Flame className="size-16 text-t-primary/40" />} />
            <div className="absolute inset-0 bg-gradient-to-t from-t-dark via-t-dark/80 to-t-dark/10 sm:hidden" />
            <div className={cn("absolute inset-0 hidden from-t-dark via-t-dark/35 to-transparent sm:block", end ? "bg-gradient-to-l rtl:bg-gradient-to-r" : "bg-gradient-to-r rtl:bg-gradient-to-l")} />
          </div>
          <div className={cn("w-full p-6 sm:w-1/2 sm:max-w-xl sm:p-12", end && "sm:ms-auto")}>
            {t(d.eyebrow, lang) ? <Eyebrow>{t(d.eyebrow, lang)}</Eyebrow> : null}
            {/* Nastaliq ascenders reach well above the line box, so Urdu gets more room under the eyebrow */}
            <h2 className="font-heading mt-3 text-balance text-[1.7rem] font-semibold leading-tight tracking-[0.02em] text-t-secondary sm:text-4xl rtl:mt-5 rtl:tracking-normal">{title}</h2>
            {t(d.text, lang) ? <p className="mt-4 max-w-md leading-7 text-t-dark-fg/80">{t(d.text, lang)}</p> : null}
            <div className="mt-7">
              <CtaButton value={d.cta} ctx={ctx} className={cn(BTN_PRIMARY, "max-sm:w-full")} icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
const PROMO_QUIET = "border-y border-t-primary/30 bg-t-card text-t-secondary [&_p]:text-[13px] [&_p]:font-medium sm:[&_p]:text-sm [&_a]:text-t-primary [&_p+span]:border-t-primary/40 [&_p+span]:bg-t-primary/10 [&_p+span]:text-t-primary";

function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        // the offer as a quiet gold-on-black band (the accent-red default shouted on this page); a background colour set
        // by the admin keeps the shared band's own text colours
        promo: () => <PromoStrip ctx={ctx} className={cn("[&_p]:uppercase ltr:[&_p]:tracking-wider", !section(ctx, promoSection)?.bg && PROMO_QUIET)} />,
        // the "why us" items as a slim trust strip right under the hero (COD, advance, lead time, delivery)
        features: () => <TrustBar ctx={ctx} />,
        collections: () => <Departments ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        ...Object.fromEntries(SHELF_SECTIONS.map((def) => [def.key, () => <Shelf ctx={ctx} def={def} />])),
        commission: () => <Commission ctx={ctx} />,
        craft: () => <CraftTimeline ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="[&_.t-btn]:text-[13px] [&_.t-btn]:tracking-[0.1em] rtl:[&_.t-btn]:text-sm [&_img]:rounded-[var(--t-radius)] [&_img]:shadow-none" />,
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="border-y border-t-border [&_dd]:text-t-primary" />,
        // "masonry" centres a short last row (5 reviews → 3 + 2) instead of leaving an empty grid cell
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="masonry" columns={3} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="border-t border-t-border bg-t-muted" />,
        // forge-dark wash with a warm glow + gold button: the default primary-tinted wash turned muddy brown here and the
        // red accent button clashed with the gold buttons used everywhere else on the page
        cta: () => (
          <CtaBlock
            ctx={ctx}
            variant="split"
            overlayClassName="bg-t-dark/85 bg-[radial-gradient(55%_140%_at_100%_100%,color-mix(in_srgb,var(--t-primary)_26%,transparent),transparent_70%)]"
            buttonClassName={BTN_PRIMARY}
            className="[&>div>div]:border [&>div>div]:border-t-border rtl:[&_h2]:tracking-normal"
          />
        ),
      })}
    </>
  );
}

/**
 * The same card on /shop, category pages and the PDP's "You may also like", so the inner pages match the home rows;
 * it reads the store's ratings itself there (one cached read shared by the grid). The stacked list layout keeps the
 * shared row card.
 */
async function ShopCard(props: ProductCardProps) {
  if (props.layout === "list") return <ProductCard {...props} />;
  const tenantId = tenantIdOf(props.ctx);
  const rating = tenantId ? (await getRatingIndex(tenantId)).get(props.product.id) : undefined;
  // the shared listing grid's gap suits bordered cards; these have no border, so each carries the room under its button
  return <BladeCard product={props.product} ctx={props.ctx} rating={rating} quickAdd={props.showQuickAdd} imageSizes={props.imageSizes} className={cn("pb-5 sm:pb-7", props.className)} />;
}

export const components: TemplateComponents = { Layout, Home, ProductCard: ShopCard };
