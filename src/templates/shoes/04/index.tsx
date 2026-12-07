/**
 * shoes-04 "Maison Heel" (#404) — Elegant women's heels and bridal footwear.
 * Brief: centred serif logotype with a gold hairline under the header and an uppercase micro-nav row below;
 * three-panel hero (image | text | image) on a champagne ground with a single black CTA; collections as
 * gold-framed portraits; lookbook in an oversized two-column grid; square corners, gold hairlines and a
 * black footer with champagne headings.
 */
import Link from "next/link";
import { Gem, Sparkle } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Img, SectionHeading, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, GalleryBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, TestimonialsBlock, sectionData } from "@/modules/shared/ui";
import type { HeadingData, LinkData } from "@/modules/shared/ui/section-types";
import { CartButton, CartDrawer, EcommerceProviders, ProductCard, ProductGrid, type ProductCardProps } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";
import { getGallery } from "@/modules/shared/queries";
import type { ProductDTO } from "@/modules/ecommerce/types";
import { MicroNav } from "./micro-nav";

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

/** the gallery section's album, or every album when that one is empty (older stores still point at "lookbook") */
async function galleryAlbum(ctx: SiteContext): Promise<string> {
  const album = (ctx.sections.gallery?.data as { album?: string } | undefined)?.album || "general";
  return (await getGallery(ctx.tenant.id, album, 1)).length ? album : "all";
}

/** uppercase micro-label; Urdu has no capitals and wide tracking pulls Nastaliq letters apart, so it reads at text-sm */
const MICRO = "text-[10px] font-medium uppercase tracking-[0.3em] rtl:text-sm rtl:tracking-normal";
/**
 * Readable gold for small text: the theme champagne (#c9a96e) is only ~2.3:1 on the ivory ground, so micro-labels
 * mix it with the text colour (~5.5:1 on ivory, ~5:1 on champagne); pure accent stays for rules, frames and icons.
 */
const GOLD_TEXT = "text-[color-mix(in_srgb,var(--t-accent)_55%,var(--t-fg))]";
/** the same readable gold as a card-hover colour (inside a `group` link) */
const GOLD_HOVER = "group-hover:text-[color-mix(in_srgb,var(--t-accent)_55%,var(--t-fg))]";
/** section headings: normal-weight serif titles; gold micro-label eyebrows (were bold black), untracked in Urdu */
const HEADING = cn(
  "[&_h2]:font-normal [&_.t-eyebrow]:text-[10px] [&_.t-eyebrow]:font-medium [&_.t-eyebrow]:tracking-[0.3em]",
  "[&_.t-eyebrow]:text-[color-mix(in_srgb,var(--t-accent)_55%,var(--t-fg))] rtl:[&_.t-eyebrow]:text-sm rtl:[&_span]:tracking-normal",
);
/** the single black CTA style */
const BLACK_BTN = cn("t-btn bg-t-secondary px-8 text-t-secondary-fg hover:opacity-90", MICRO);
/** shared blocks that render their own button (about): same micro-label button shape */
const BTN_MICRO = "[&_.t-btn]:px-8 [&_.t-btn]:text-[10px] [&_.t-btn]:font-medium [&_.t-btn]:uppercase [&_.t-btn]:tracking-[0.3em] rtl:[&_.t-btn]:text-sm rtl:[&_.t-btn]:tracking-normal";

/* ---------- Layout: centred logotype + micro-nav ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="dark" />
        {/* Logotype row and micro-nav stick together: with only the header sticky, the micro-nav (the sole desktop
            navigation) scrolled away and a scrolled desktop page had no menu. Sticky does not trap the fixed drawer. */}
        <div className="sticky top-0 z-50">
          <SiteHeader
            ctx={ctx}
            variant="light"
            cta={null}
            sticky={false}
            // Opaque ivory header, no blur layer. At lg+ the row is a 1fr|auto|1fr grid, so the logotype sits truly
            // centred whatever the width of the language switch and cart.
            className={cn(
              "border-b border-t-accent bg-t-bg before:hidden [&>div>nav]:hidden [&>div>a_span]:font-normal [&>div>a_span]:tracking-[0.3em]",
              // phone drawer title: the same regular-weight tracked logotype as the header (was bold, untracked)
              "[&_[role=dialog]_.font-heading]:font-normal [&_[role=dialog]_.font-heading]:tracking-[0.2em]",
              "lg:[&>.t-container]:grid lg:[&>.t-container]:grid-cols-[1fr_auto_1fr] lg:[&>.t-container>a]:col-start-2 lg:[&>.t-container>div]:col-start-3 lg:[&>.t-container>div]:justify-self-end",
            )}
            rightSlot={<CartButton ctx={lc} mode="drawer" className="rounded-none hover:bg-t-muted" />}
          />
          <div className="hidden border-b border-t-border bg-t-bg lg:block">
            {/* client island only for the active-page mark (the shared header nav it replaces is hidden above) */}
            <Container>
              <MicroNav items={ctx.nav.map((n) => ({ href: n.href, label: t(n.label, ctx.lang) }))} className={MICRO} label={t(ui.mainNavigation, ctx.lang)} />
            </Container>
          </div>
        </div>
        {/* serif display type stays regular weight on the shared inner pages too (shop, product, contact, cart) */}
        <main id="main" className="flex-1 [&_.font-heading]:font-normal">{children}</main>
        <SiteFooter
          ctx={ctx}
          variant="dark"
          className="[&_.font-heading]:font-normal [&_h3]:tracking-[0.25em] [&_h3]:text-t-accent rtl:[&_h3]:tracking-normal [&_span.font-heading]:tracking-[0.2em]"
        />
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
  // tenant Urdu first, else the stock phrase translated; emptied badges are dropped
  const badges = (h.badges ?? []).map((b) => badgeLabel(b.text, lang)).filter(Boolean);
  return (
    <section className="bg-t-muted">
      {/* phones: text panel full width on top, the two photos side by side below (stacked they made a ~1500px hero) */}
      <Container className="grid grid-cols-2 items-stretch gap-4 py-10 sm:gap-6 lg:grid-cols-3 lg:gap-8 lg:py-16">
        <Img src={pics[0]} alt="" priority className="order-2 aspect-[3/4] w-full object-cover lg:order-1" fallback={<Gem className="size-12 text-t-accent" aria-hidden="true" />} />
        <div className="t-fade-up order-1 col-span-2 flex flex-col items-center justify-center border border-t-accent/60 bg-t-bg p-8 text-center sm:p-10 lg:order-2 lg:col-span-1">
          {t(h.eyebrow, lang) ? (
            <span className={cn(MICRO, "flex items-center gap-2", GOLD_TEXT)}>
              <Sparkle className="size-3.5 text-t-accent" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* the centre panel is only ~220px wide at 1024: a fixed 48px pushed "celebration" into the panel padding, so
              the desktop size scales with the viewport up to 48px */}
          <h1 className="font-heading mt-6 text-balance text-3xl font-normal leading-[1.1] tracking-tight text-t-fg sm:text-4xl lg:text-[length:clamp(2.25rem,4vw,3rem)] rtl:leading-[1.6] rtl:tracking-normal">{t(h.title, lang)}</h1>
          <span className="my-6 block h-px w-16 bg-t-accent" aria-hidden="true" />
          <p className="max-w-sm text-sm leading-7 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8">
            <CtaButton value={h.primaryCta} ctx={ctx} className={BLACK_BTN} />
          </div>
          {badges.length ? (
            // one wrapping item per badge, each with its own gold diamond: a narrow panel breaks between badges instead
            // of inside one (the inline "A · B" run left "DELIVERY" alone on a line); a badge longer than the panel
            // still wraps inside its item
            <ul className={cn(MICRO, "mt-8 flex flex-wrap justify-center gap-x-5 gap-y-2 text-t-muted-fg")}>
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="size-1 shrink-0 rotate-45 bg-t-accent" aria-hidden="true" />
                  <bdi>{b}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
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
                  {/* hover gold is the readable mix: raw champagne on the champagne hover ground was about 2:1 */}
                  <span className={cn("font-heading block text-xl font-normal tracking-tight text-t-fg rtl:tracking-normal", GOLD_HOVER)}>{t(c.title, ctx.lang)}</span>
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
  const products = await loadProducts(ctx, d);
  if (!products.length) return null;
  return (
    <section id="featured" className="border-y border-t-accent/60 bg-t-muted py-16 sm:py-24">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} className={cn("mb-12", HEADING)} />
        {/* the template card (ShopCard below) carries the centred two-line names; the "Featured" chip is hidden */}
        <ProductGrid
          products={products}
          ctx={ctx}
          layout="minimal"
          columns={4}
          hideFeaturedBadge
          // even columns only (2 → 4 from md): the shared sm:3-column step left 8 products as 3 + 3 + an orphan pair
          className="gap-x-6 gap-y-10 sm:grid-cols-2 md:grid-cols-4"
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
          {t(d.eyebrow, ctx.lang) ? <span className={cn(MICRO, "block", GOLD_TEXT)}>{t(d.eyebrow, ctx.lang)}</span> : null}
          <h2 className="font-heading mt-5 text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl rtl:leading-[1.6] rtl:tracking-normal">{title}</h2>
          <span className="my-6 block h-px w-20 bg-t-accent" aria-hidden="true" />
          <p className="max-w-md text-sm leading-7 text-t-muted-fg">{t(d.text, ctx.lang)}</p>
          <div className="mt-8">
            <CtaButton value={d.cta} ctx={ctx} className={BLACK_BTN} />
          </div>
        </div>
        <div className={cn("border border-t-accent p-3", d.align === "left" && "lg:order-1")}>
          {/* Anchored to the bottom: in a portrait footwear shot the shoes sit at the foot of the frame, and the centred
              4:3 crop showed only legs (the demo's B&W stiletto shot lost both heels). Landscape photos are unaffected. */}
          <Img src={d.image} alt="" className="aspect-[4/3] w-full object-cover object-bottom" fallback={<Gem className="size-14 text-t-accent" aria-hidden="true" />} />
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
        // the link reads as a micro-label too (was bold sentence-case "Shop Now" next to the tracked caps)
        promo: () => (
          <PromoStrip
            ctx={ctx}
            className="bg-t-secondary text-t-accent [&_a]:text-xs [&_a]:font-medium [&_a]:uppercase [&_a]:tracking-[0.25em] [&_p]:text-xs [&_p]:uppercase [&_p]:tracking-[0.25em] rtl:[&_a]:text-sm rtl:[&_a]:tracking-normal rtl:[&_p]:text-sm rtl:[&_p]:tracking-normal [&_span]:rounded-none"
          />
        ),
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        // icon tiles only (li > span): the broad [&_span] also painted a champagne box behind the "WHY US" eyebrow.
        // Two columns from sm: the single left-aligned column left the right half of the desktop section empty.
        features: () => (
          <FeaturesBlock
            ctx={ctx}
            variant="list"
            className={cn(
              "py-16 sm:py-24 [&_li>span]:rounded-none [&_li>span]:bg-t-accent/25 [&_li>span]:text-t-secondary [&_h3]:font-normal",
              "sm:[&_ul]:grid sm:[&_ul]:max-w-4xl sm:[&_ul]:grid-cols-2 sm:[&_ul]:gap-x-12 sm:[&_ul]:gap-y-8 sm:[&_ul]:space-y-0",
              HEADING,
            )}
          />
        ),
        // square highlight tiles and a gold-framed photo (were rounded icon discs and a drop shadow); micro-label button
        about: () => (
          <AboutBlock
            ctx={ctx}
            variant="image-left"
            className={cn(
              "border-y border-t-accent/60 bg-t-muted py-16 sm:py-24 [&_img]:rounded-none [&_img]:border [&_img]:border-t-accent [&_img]:p-3 [&_img]:shadow-none",
              "[&_li>span]:rounded-none [&_li>span]:bg-t-accent/25 [&_li>span]:text-t-secondary",
              HEADING,
              BTN_MICRO,
            )}
          />
        ),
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
        // gold quote marks; the Urdu quote gets a Nastaliq line height (leading-snug made its wrapped lines touch)
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="single" className={cn("py-16 sm:py-24 [&_figure>p>span]:text-t-accent rtl:[&_figure>p]:leading-[1.9]", HEADING)} />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className={cn("border-t border-t-accent/60 py-16 sm:py-24", HEADING)} />,
        // regular-weight serif title and the micro-label button shape (was bold title + bold sentence-case button)
        cta: () => (
          <CtaBlock
            ctx={ctx}
            variant="card"
            className="pb-20 [&>div>div]:rounded-none [&>div>div]:bg-t-secondary"
            buttonClassName={cn("t-btn t-btn-accent px-8", MICRO)}
          />
        ),
      })}
    </>
  );
}

/**
 * The minimal boutique card (square photo, centred two-line uppercase name, no "Featured" chip) on the home grid, /shop,
 * category pages and "You may also like" alike: ProductGrid renders the template ProductCard everywhere. Before, the
 * inner pages fell back to the generic bordered card with black "Choose options" bars and sparkle chips, a different
 * shop from the home page. Names get two lines (the shared line-clamp-1 cut "LEATHER FORMAL OXFORD –…"). The card is a
 * column that fills its grid row and the price sits at its foot (mt-auto), so prices line up across a row when one
 * name wraps, without the fixed two-line name box that left an empty band under the one-line Urdu names.
 * The list layout keeps the shared row card.
 */
const CARD = cn(
  "flex flex-col items-center pb-2 text-center [&>a]:self-stretch [&>span:last-child]:mt-auto",
  "[&_h3]:mb-2 [&_h3]:mt-3 [&_h3]:line-clamp-2 [&_h3]:text-xs [&_h3]:leading-5 [&_h3]:uppercase [&_h3]:tracking-[0.15em]",
  "rtl:[&_h3]:text-sm rtl:[&_h3]:leading-7 rtl:[&_h3]:tracking-normal",
);
function ShopCard(props: ProductCardProps) {
  if (props.layout === "list") return <ProductCard {...props} />;
  return <ProductCard {...props} layout="minimal" hideFeaturedBadge className={cn(CARD, props.className)} />;
}

export const components: TemplateComponents = { Layout, Home, ProductCard: ShopCard };
