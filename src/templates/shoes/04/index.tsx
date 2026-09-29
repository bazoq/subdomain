/**
 * shoes-04 "Maison Heel" (#404) — Elegant women's heels and bridal footwear.
 * Brief: centred serif logotype with a gold hairline under the header and an uppercase micro-nav row below;
 * three-panel hero (image | text | image) on a champagne ground with a single black CTA; collections as
 * gold-framed portraits; lookbook in an oversized two-column grid; square corners, gold hairlines and a
 * black footer with champagne headings.
 */
import * as React from "react";
import Link from "next/link";
import { Gem, Sparkle } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Img, SectionHeading, WhatsAppFloat } from "@/templates/ui";
import { t, type Lang, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, GalleryBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock, sectionData } from "@/modules/shared/ui";
import type { HeadingData, LinkData } from "@/modules/shared/ui/section-types";
import { CartButton, CartDrawer, EcommerceProviders, ProductGrid } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";
import { getGallery } from "@/modules/shared/queries";
import type { ProductDTO } from "@/modules/ecommerce/types";

/* ---------- ecommerce pack section shapes ---------- */
type CollectionItem = { title: LocalizedString; subtitle?: LocalizedString; image?: string; href: string };
type CollectionsData = HeadingData & { items?: CollectionItem[] };
type FeaturedData = HeadingData & { mode?: string; count?: number; cta?: LinkData };
type BannerData = HeadingData & { text?: LocalizedString; image?: string; cta?: LinkData; align?: string };

async function loadProducts(ctx: SiteContext, d: FeaturedData): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Number(d.count) || 8));
  if (d.mode === "newest") return (await getProducts(ctx.tenant.id, { sort: "newest", take })).items;
  // the demo flags only a few products as featured: top the grid up so it never shows a half-empty row
  const featured = await getFeaturedProducts(ctx.tenant.id, take);
  if (featured.length >= take) return featured;
  const rest = (await getProducts(ctx.tenant.id, { sort: "featured", take })).items.filter((p) => !featured.some((f) => f.id === p.id));
  return [...featured, ...rest].slice(0, take);
}

/** a variant saved with a price of 0 has no price of its own: use the base price so cards never read "Rs 0" */
function withRealVariantPrices(products: ProductDTO[]): ProductDTO[] {
  return products.map((p) => ({ ...p, variants: p.variants.map((v) => (v.price != null && v.price <= 0 ? { ...v, price: null } : v)) }));
}

/** the gallery section's album, or every album when that one is empty (the pack points at "lookbook") */
async function galleryAlbum(ctx: SiteContext): Promise<string> {
  const album = (ctx.sections.gallery?.data as { album?: string } | undefined)?.album || "general";
  return (await getGallery(ctx.tenant.id, album, 1)).length ? album : "all";
}

/**
 * Hero trust badges are plain text in the section schema (not localized), so Urdu pages showed English.
 * Translate the stock phrases here until the schema carries a LocalizedString.
 */
const BADGE_UR: Record<string, string> = {
  "cash on delivery": "کیش آن ڈیلیوری",
  "nationwide delivery": "ملک بھر میں ڈیلیوری",
  "free size exchange": "سائز کی مفت تبدیلی",
  "bridal orders welcome": "برائیڈل آرڈرز دستیاب",
};
function badgeText(text: string, lang: Lang) {
  return lang === "ur" ? (BADGE_UR[text.trim().toLowerCase()] ?? text) : text;
}

/** uppercase micro-label; Urdu has no capitals and wide tracking pulls Nastaliq letters apart, so it reads at text-sm */
const MICRO = "text-[10px] font-medium uppercase tracking-[0.3em] rtl:text-sm rtl:tracking-normal";
/** section headings: normal-weight serif titles, no letter-spacing on Urdu eyebrows */
const HEADING = "[&_h2]:font-normal rtl:[&_span]:tracking-normal";
/** the single black CTA style */
const BLACK_BTN = cn("t-btn bg-t-secondary px-8 text-t-secondary-fg hover:opacity-90", MICRO);

/* ---------- Layout: centred logotype + micro-nav ---------- */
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
          // Opaque header without backdrop-blur: the blur made <header> the containing block of the fixed mobile
          // drawer, which added ~330px of sideways scroll on phones. At lg+ the row is a 1fr|auto|1fr grid, so the
          // logotype sits truly centred whatever the width of the language switch and cart.
          className={cn(
            "border-b border-t-accent bg-t-bg backdrop-blur-none [&>div>nav]:hidden [&>div>a_span]:font-normal [&>div>a_span]:tracking-[0.3em]",
            "lg:[&>.t-container]:grid lg:[&>.t-container]:grid-cols-[1fr_auto_1fr] lg:[&>.t-container>a]:col-start-2 lg:[&>.t-container>div]:col-start-3 lg:[&>.t-container>div]:justify-self-end",
          )}
          rightSlot={<CartButton ctx={lc} mode="drawer" className="rounded-none hover:bg-t-muted" />}
        />
        <div className="hidden border-b border-t-border bg-t-bg lg:block">
          <Container className="flex flex-wrap items-center justify-center gap-x-10 gap-y-2 py-3">
            {ctx.nav.map((n) => (
              <Link key={n.href} href={n.href} className={cn(MICRO, "text-t-muted-fg transition hover:text-t-accent")}>
                {t(n.label, ctx.lang)}
              </Link>
            ))}
          </Container>
        </div>
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="dark" className="[&_h3]:font-normal [&_h3]:tracking-[0.25em] [&_h3]:text-t-accent rtl:[&_h3]:tracking-normal" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: three panels ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const pics = [h.image, ...(h.slides ?? [])].filter((s): s is string => Boolean(s));
  const badges = (h.badges ?? []).map((b) => (b.text ? badgeText(b.text, lang) : "")).filter(Boolean);
  return (
    <section className="bg-t-muted">
      {/* phones: text panel full width on top, the two photos side by side below (stacked they made a ~1500px hero) */}
      <Container className="grid grid-cols-2 items-stretch gap-4 py-10 sm:gap-6 lg:grid-cols-3 lg:gap-8 lg:py-16">
        <Img src={pics[0]} alt="" priority className="order-2 aspect-[3/4] w-full object-cover lg:order-1" fallback={<Gem className="size-12 text-t-accent" aria-hidden="true" />} />
        <div className="t-fade-up order-1 col-span-2 flex flex-col items-center justify-center border border-t-accent/60 bg-t-bg p-8 text-center sm:p-10 lg:order-2 lg:col-span-1">
          {t(h.eyebrow, lang) ? (
            <span className={cn(MICRO, "flex items-center gap-2 text-t-accent")}>
              <Sparkle className="size-3.5" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          <h1 className="font-heading mt-6 text-3xl font-normal leading-[1.1] tracking-tight text-t-fg sm:text-4xl lg:text-5xl rtl:leading-[1.6]">{t(h.title, lang)}</h1>
          <span className="my-6 block h-px w-16 bg-t-accent" aria-hidden="true" />
          <p className="max-w-sm text-sm leading-7 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8">
            <CtaButton value={h.primaryCta} ctx={ctx} className={BLACK_BTN} />
          </div>
          {badges.length ? <p className={cn(MICRO, "mt-8 text-t-muted-fg")}>{badges.join(" · ")}</p> : null}
        </div>
        <Img src={pics[1] || pics[0]} alt="" className="order-3 aspect-[3/4] w-full object-cover" fallback={<Gem className="size-12 text-t-accent" aria-hidden="true" />} />
      </Container>
    </section>
  );
}

/* ---------- Collections: gold-framed portraits ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = sectionData<CollectionsData>(ctx, collectionsSection);
  if (!d?.items?.length) return null;
  return (
    <section id="collections" className="py-16 sm:py-24">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} className={cn("mb-12", HEADING)} />
        {/* centred wrapping rows: 3 portraits in a 2-column tablet grid left an orphan against one edge */}
        <ul className="flex flex-wrap justify-center gap-8 [&>li]:w-full sm:[&>li]:w-[calc(50%-1rem)] lg:[&>li]:w-[calc((100%-4rem)/3)]">
          {d.items.map((c, i) => (
            <li key={i}>
              <Link href={c.href || "/shop"} className="group block border border-t-accent p-3 transition hover:bg-t-muted">
                <span className="block border border-t-accent/50 p-1.5">
                  <span className="block overflow-hidden bg-t-muted">
                    <Img src={c.image} alt="" className="aspect-[3/4] w-full object-cover transition duration-700 group-hover:scale-105" fallback={<Gem className="size-10 text-t-accent" aria-hidden="true" />} />
                  </span>
                </span>
                <span className="block px-2 py-4 text-center">
                  <span className="font-heading block text-xl font-normal tracking-tight text-t-fg group-hover:text-t-accent">{t(c.title, ctx.lang)}</span>
                  {t(c.subtitle, ctx.lang) ? <span className={cn(MICRO, "mt-2 block text-t-muted-fg")}>{t(c.subtitle, ctx.lang)}</span> : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured products ---------- */
async function Products({ ctx }: TemplatePageProps) {
  const d = sectionData<FeaturedData>(ctx, featuredProductsSection);
  if (!d) return null;
  const products = withRealVariantPrices(await loadProducts(ctx, d));
  if (!products.length) return null;
  return (
    <section id="featured" className="border-y border-t-accent/60 bg-t-muted py-16 sm:py-24">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} className={cn("mb-12", HEADING)} />
        {/* two-line uppercase names (one line cut "LEATHER FORMAL OXFORD –…"); square badges; "-13%" kept LTR in Urdu */}
        <ProductGrid
          products={products}
          ctx={ctx}
          layout="minimal"
          columns={4}
          className="gap-x-6 gap-y-10 [&_article]:text-center [&_h3]:mt-3 [&_h3]:line-clamp-2 [&_h3]:min-h-10 [&_h3]:text-xs [&_h3]:leading-5 [&_h3]:uppercase [&_h3]:tracking-[0.15em] rtl:[&_h3]:min-h-14 rtl:[&_h3]:text-sm rtl:[&_h3]:leading-7 rtl:[&_h3]:tracking-normal [&_article_a>div>span]:rounded-none [&_article_a>div>span:not(.inline-flex)]:[direction:ltr]"
        />
        <div className="mt-14 text-center">
          <CtaButton value={d.cta} ctx={ctx} className={BLACK_BTN} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Banner: champagne split with gold rule ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = sectionData<BannerData>(ctx, bannerSection);
  if (!d) return null;
  const title = t(d.title, ctx.lang);
  if (!title) return null;
  return (
    <section id="banner" className="py-16 sm:py-24">
      <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className={cn(d.align === "left" && "lg:order-2")}>
          {t(d.eyebrow, ctx.lang) ? <span className={cn(MICRO, "block text-t-accent")}>{t(d.eyebrow, ctx.lang)}</span> : null}
          <h2 className="font-heading mt-5 text-3xl font-normal leading-tight tracking-tight sm:text-4xl rtl:leading-[1.6]">{title}</h2>
          <span className="my-6 block h-px w-20 bg-t-accent" aria-hidden="true" />
          <p className="max-w-md text-sm leading-7 text-t-muted-fg">{t(d.text, ctx.lang)}</p>
          <div className="mt-8">
            <CtaButton value={d.cta} ctx={ctx} className={BLACK_BTN} />
          </div>
        </div>
        <div className={cn("border border-t-accent p-3", d.align === "left" && "lg:order-1")}>
          <Img src={d.image} alt="" className="aspect-[4/3] w-full object-cover" fallback={<Gem className="size-14 text-t-accent" aria-hidden="true" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Lookbook: oversized two-column grid in whole rows ---------- */
async function Lookbook({ ctx }: TemplatePageProps) {
  // the pack points at the "lookbook" album, empty in a new store: fall back to every album so the section shows
  const album = await galleryAlbum(ctx);
  const n = (await getGallery(ctx.tenant.id, album, 6)).length;
  // an even count keeps the two columns in full rows
  const take = n > 1 ? n - (n % 2) : n;
  return <GalleryBlock ctx={ctx} album={album} variant="grid" columns={2} take={take || 6} className={cn("py-16 sm:py-24", HEADING)} />;
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        promo: () => <PromoStrip ctx={ctx} className="bg-t-secondary text-t-accent [&_p]:text-xs [&_p]:uppercase [&_p]:tracking-[0.25em] rtl:[&_p]:text-sm rtl:[&_p]:tracking-normal [&_span]:rounded-none" />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        // icon tiles only (li > span): the broad [&_span] also painted a champagne box behind the "WHY US" eyebrow
        features: () => <FeaturesBlock ctx={ctx} variant="list" className={cn("py-16 sm:py-24 [&_li>span]:rounded-none [&_li>span]:bg-t-accent/25 [&_li>span]:text-t-secondary", HEADING)} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className={cn("border-y border-t-accent/60 bg-t-muted py-16 sm:py-24 [&_img]:rounded-none", HEADING)} />,
        gallery: () => <Lookbook ctx={ctx} />,
        // Hairlines only between the four columns at lg (the 2-column phone grid drew one on the outer edge);
        // border-e is logical, so RTL is right too. Numbers stay LTR in Urdu ("10,000+", not "+10,000").
        stats: () => (
          <StatsBlock
            ctx={ctx}
            variant="row"
            light
            className="py-16 [&_dd]:font-normal [&_dd]:[direction:ltr] [&_dl>div]:border-0 lg:[&_dl>div:not(:last-child)]:border-e [&_dt]:uppercase [&_dt]:tracking-[0.2em] rtl:[&_dt]:tracking-normal"
          />
        ),
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="single" className={cn("py-16 sm:py-24", HEADING)} />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className={cn("border-t border-t-accent/60 py-16 sm:py-24", HEADING)} />,
        cta: () => <CtaBlock ctx={ctx} variant="card" className="pb-20 [&>div>div]:bg-t-secondary [&>div>div]:rounded-none" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
