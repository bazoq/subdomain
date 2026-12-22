/**
 * sports-01 "Pitch Pro" (#1001) — Cricket-first sports store.
 * Brief: green header with white bold nav and yellow cart; big action-photo hero with a heavy headline and
 * category quick-links; brands strip and a "Top picks" horizontal scroller; green bands, yellow CTAs, angled dividers.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Trophy } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { ls, t, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { gridSizes } from "@/lib/responsive-image";
import {
  AboutBlock,
  AnnouncementBar,
  BrandsMarquee,
  CtaBlock,
  FaqBlock,
  FeaturesBlock,
  PromoStrip,
  SiteFooter,
  SiteHeader,
  StatsBlock,
  TestimonialsBlock,
  sectionData,
} from "@/modules/shared/ui";
import type { HeadingData, LinkData } from "@/modules/shared/ui/section-types";
import { CartButton, CartDrawer, EcommerceProviders, ProductCard } from "@/modules/ecommerce/ui";
import { getCategories, getProducts } from "@/modules/ecommerce/queries";
import type { ProductDTO } from "@/modules/ecommerce/types";
import { PicksRow } from "./islands";

/* ---------- section data shapes (ecommerce pack) ---------- */
type CollectionsData = HeadingData & { items?: { title: LocalizedString; subtitle?: LocalizedString; image?: string; href: string }[] };
type FeaturedData = HeadingData & { mode?: string; count?: number; cta?: LinkData };
type BannerData = HeadingData & { text?: LocalizedString; image?: string; cta?: LinkData; align?: string };

/** chrome label for the hero category nav (no matching key in the platform ui dictionary) */
const CATEGORIES = ls("Categories", "زمرے");
/** Top picks scroller buttons (no matching keys in the platform ui dictionary). */
const ROW_LABELS = { prev: ls("Previous products", "پچھلی مصنوعات"), next: ls("Next products", "اگلی مصنوعات") };

async function loadProducts(ctx: SiteContext, d: FeaturedData): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Number(d.count) || 8));
  // "featured" sort lists flagged products first and tops up from the catalogue, so the scroller is never half empty.
  return (await getProducts(ctx.tenant.id, { sort: d.mode === "newest" ? "newest" : "featured", take })).items;
}

/** Remap the "dark" surface to the primary green so kit blocks render as green bands (tokens only). */
const GREEN_BAND = { "--t-dark": "var(--t-primary)", "--t-dark-fg": "var(--t-primary-fg)" } as React.CSSProperties;
const ANGLE_BOTTOM = "[clip-path:polygon(0_0,100%_0,100%_calc(100%-2.5rem),0_100%)]";
const ANGLE_BOTH = "[clip-path:polygon(0_2rem,100%_0,100%_calc(100%-2rem),0_100%)]";
const TILE_SIZES = gridSizes({ base: 1, sm: 2, lg: 3, gap: 16 });
const BANNER_IMG_SIZES = gridSizes({ base: 1, lg: 2, gap: 40 });
/** The shared focus outline is primary green, invisible on the green bar and the dark hero/footer: use the yellow accent there. */
// `!` because the shared outline rule is unlayered, so it beats any layered utility regardless of specificity.
const ACCENT_FOCUS = "[&_:focus-visible]:outline-t-accent!";

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lang = { lang: ctx.lang };
  return (
    <EcommerceProviders ctx={ctx}>
      <div className="flex min-h-screen flex-col">
        <AnnouncementBar ctx={ctx} variant="accent" />
        <div className="contents" style={GREEN_BAND}>
          <SiteHeader
            ctx={ctx}
            variant="dark"
            cta={null}
            // Active link on the green bar (lg+, where the desktop nav shows): white text with a yellow underline. Yellow
            // text was only 3.3:1 on the green at 14px (white is 4.9:1). Below lg the only nav is the white mobile drawer,
            // which keeps the shared primary-green active state.
            className="[&_nav_a]:font-bold [&_nav_a]:uppercase [&_nav_a]:tracking-wide lg:[&_nav_a[aria-current=page]]:decoration-t-accent [&>div:first-child_:focus-visible]:outline-t-accent!"
            // Yellow cart only (brief). "Shop" is already the first nav item, so no duplicate Shop button here.
            // Count bubble: deep ink with a green ring, so it reads as a badge on the green bar instead of blending into it.
            rightSlot={<CartButton ctx={lang} mode="drawer" className="bg-t-accent text-t-accent-fg hover:bg-t-accent/90 [&>span]:bg-t-secondary [&>span]:text-t-secondary-fg [&>span]:ring-2 [&>span]:ring-t-primary" />}
          />
        </div>
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="dark" className={ACCENT_FOCUS} />
        <CartDrawer ctx={lang} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: action photo + heavy headline + quick links ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // Quick links: the shop's own sport categories (Cricket, Football, Fitness...), per the brief; collection tiles are the fallback.
  const categories = (await getCategories(ctx.tenant.id)).filter((c) => c.productCount > 0).slice(0, 4);
  const quick: { title: LocalizedString; href: string }[] = categories.length
    ? categories.map((c) => ({ title: c.name, href: `/shop/c/${c.slug}` }))
    : (sectionData<CollectionsData>(ctx, collectionsSection)?.items?.slice(0, 4) ?? []);
  // The angled bottom edge takes the colour of the section right below, so a yellow promo strip does not get a white wedge above it.
  const nextKey = ctx.orderedSections.find((s) => !["hero", "seo", "footer"].includes(s.key))?.key;
  const wedge = nextKey === "promo" ? "bg-t-accent" : "bg-t-bg";
  const promoBg = nextKey === "promo" ? (ctx.sections.promo?.data as { bg?: string } | undefined)?.bg : undefined;
  // Label first, then drop emptied badges ({ en: "" } is truthy and would render a lone icon).
  const badges = (h.badges ?? []).map((b) => ({ icon: b.icon, label: badgeLabel(b.text, lang) })).filter((b) => b.label);
  return (
    <section className={cn("relative overflow-hidden bg-t-dark text-t-dark-fg", ACCENT_FOCUS)}>
      {/* mirrored in RTL: the overlay fades the other way, so the photo subject stays on the uncovered side */}
      {h.image ? <Img src={h.image} alt="" priority sizes="100vw" className="absolute inset-0 h-full w-full object-cover rtl:-scale-x-100" /> : null}
      {/* below lg the copy spans the full width, so the far side of the overlay stays dark enough for the white subtitle on light photos */}
      <div className="absolute inset-0 bg-gradient-to-r from-t-dark via-t-dark/85 to-t-dark/30 max-lg:to-t-dark/75 rtl:bg-gradient-to-l" aria-hidden="true" />
      <Container className="relative py-24 lg:py-36">
        <div className="t-fade-up max-w-2xl">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 rounded-[var(--t-radius)] bg-t-accent px-3 py-1 text-xs font-bold uppercase tracking-widest text-t-accent-fg rtl:leading-loose rtl:tracking-normal">
              <Trophy className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* letter-spacing breaks Nastaliq joining; the Urdu line-height comes from the global RTL heading rule. Nastaliq
              ascenders (کھ) rise well above the line box at this size and hit the eyebrow chip, so RTL gets a larger top gap. */}
          <h1 className="font-heading mt-5 text-balance rtl:mt-[0.8em] break-words text-5xl font-black uppercase leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl rtl:tracking-normal">{t(h.title, lang)}</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-t-dark-fg/80">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-accent font-bold uppercase" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline border-t-dark-fg/40 font-bold uppercase text-t-dark-fg hover:bg-t-dark-fg/10" />
          </div>
          {quick.length ? (
            <nav aria-label={t(CATEGORIES, lang)} className="mt-10 flex flex-wrap gap-2">
              {quick.map((c, i) => (
                <Link
                  key={i}
                  href={c.href || "/shop"}
                  className="inline-flex items-center gap-1 rounded-full border border-t-dark-fg/25 bg-t-dark-fg/10 px-4 py-1.5 text-sm font-semibold backdrop-blur transition hover:bg-t-accent hover:text-t-accent-fg"
                >
                  {t(c.title, lang)} <ChevronRight className="size-3.5 rtl:rotate-180" />
                </Link>
              ))}
            </nav>
          ) : null}
          {badges.length ? (
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-t-dark-fg/85">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2">
                  <Icon name={b.icon} className="size-4 text-t-accent" /> <bdi>{b.label}</bdi>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Container>
      <div className={cn("absolute inset-x-0 bottom-0 h-10 [clip-path:polygon(0_100%,100%_0,100%_100%)]", wedge)} style={promoBg ? { backgroundColor: promoBg } : undefined} aria-hidden="true" />
    </section>
  );
}

/* ---------- Collections: photo tiles with angled cut ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = sectionData<CollectionsData>(ctx, collectionsSection);
  if (!d?.items?.length) return null;
  return (
    <section id="collections" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {d.items.map((c, i) => (
            // The angled cut lives on an inner box: clip-path also clips outlines, so on the link it hid the keyboard focus ring.
            <Link key={i} href={c.href || "/shop"} className="group block rounded-[var(--t-radius)]">
              <div className={cn("relative aspect-[4/3] overflow-hidden rounded-[var(--t-radius)] bg-t-dark", ANGLE_BOTTOM)}>
                <Img src={c.image} alt="" sizes={TILE_SIZES} crop={4 / 3} className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" fallback={<Trophy className="size-10 opacity-30" />} />
                <div className="absolute inset-0 bg-gradient-to-t from-t-dark via-t-dark/30 to-transparent" aria-hidden="true" />
                <div className="absolute inset-x-0 bottom-0 p-5 pb-10 text-t-dark-fg">
                  {t(c.subtitle, ctx.lang) ? <span className="inline-block bg-t-accent px-2 py-0.5 text-xs font-bold uppercase text-t-accent-fg rtl:leading-loose">{t(c.subtitle, ctx.lang)}</span> : null}
                  <h3 className="font-heading mt-2 text-2xl font-extrabold uppercase">{t(c.title, ctx.lang)}</h3>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Featured products: "Top picks" horizontal scroller ---------- */
async function TopPicks({ ctx }: TemplatePageProps) {
  const d = sectionData<FeaturedData>(ctx, featuredProductsSection);
  if (!d) return null;
  const products = await loadProducts(ctx, d);
  if (!products.length) return null;
  const more = <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary font-bold uppercase" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />;
  return (
    <section id="featured" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <PicksRow
          head={<SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} align="left" className="mb-0" />}
          more={more}
          labels={{ prev: t(ROW_LABELS.prev, ctx.lang), next: t(ROW_LABELS.next, ctx.lang), region: t(d.title, ctx.lang) || t(ROW_LABELS.next, ctx.lang) }}
        >
          {products.map((p) => (
            // Price and Add button always stack, whether or not a compare price widens the price row. The section is
            // already "Featured gear", so the per-card "Featured" badge (on the flagged cards only) is hidden unless the
            // owner switched the section to newest products.
            <ProductCard key={p.id} product={p} ctx={ctx} showQuickAdd hideFeaturedBadge={d.mode !== "newest"} className="w-64 shrink-0 snap-start sm:w-72 [&_.mt-auto]:flex-col [&_.mt-auto]:items-start" />
          ))}
        </PicksRow>
        <div className="mt-6 sm:hidden">{more}</div>
      </Container>
    </section>
  );
}

/* ---------- Banner: split with skewed green backdrop ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = sectionData<BannerData>(ctx, bannerSection);
  if (!d) return null;
  const title = t(d.title, ctx.lang);
  if (!title) return null;
  const imgLeft = d.align === "left";
  return (
    <section id="banner" className="py-16 sm:py-20">
      <Container className="grid items-center gap-10 lg:grid-cols-2">
        <div className={cn(imgLeft && "lg:order-2")}>
          {t(d.eyebrow, ctx.lang) ? <span className="inline-block bg-t-primary px-2 py-0.5 text-xs font-bold uppercase tracking-widest text-t-primary-fg rtl:leading-loose rtl:tracking-normal">{t(d.eyebrow, ctx.lang)}</span> : null}
          <h2 className="font-heading mt-4 text-3xl font-black uppercase tracking-tight sm:text-4xl rtl:tracking-normal">{title}</h2>
          <p className="mt-4 text-lg text-t-muted-fg">{t(d.text, ctx.lang)}</p>
          <div className="mt-6">
            <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent font-bold uppercase" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
          </div>
        </div>
        <div className={cn("relative", imgLeft && "lg:order-1")}>
          <div className="absolute -inset-3 -skew-y-3 rounded-[var(--t-radius)] bg-t-primary/15" aria-hidden="true" />
          <Img src={d.image} alt="" sizes={BANNER_IMG_SIZES} crop={4 / 3} className="relative aspect-[4/3] w-full rounded-[var(--t-radius)] object-cover" fallback={<Trophy className="size-12 opacity-30" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    // Every home button is bold uppercase (the hero, Top picks and banner CTAs set it themselves). The `.t-btn` tokens
    // bring the shared blocks in line: About "Contact us", the closing "Ask on WhatsApp" and the cards' "Add". Inner shop
    // pages keep the shared style, so the checkout button never reads "PLACE ORDER · RS 8,400".
    <div className="contents [--t-btn-case:uppercase] [--t-btn-weight:700]">
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        promo: () => <PromoStrip ctx={ctx} />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <TopPicks ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} />,
        about: () => <AboutBlock ctx={ctx} variant="image-left" className="bg-t-muted" />,
        // the sports pack and this template's catalog entry ship brand names (shown as text until logos are uploaded);
        // an owner who empties the list gets no strip instead of hard-coded names
        brands: () => <BrandsMarquee ctx={ctx} />,
        stats: () => (
          <div className="contents" style={GREEN_BAND}>
            {/* row-end dividers are cleared by StatsBlock itself (2 / 3 / 4 per row). The shared 70% label colour is
                tuned for the near-black band; on this green band it is 3.3:1, so the labels use full white (4.9:1). */}
            <StatsBlock ctx={ctx} variant="row" light className={cn("py-20 sm:py-24 [&_dt]:text-t-dark-fg", ANGLE_BOTH)} />
          </div>
        ),
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" className={ACCENT_FOCUS} />,
      })}
    </div>
  );
}

export const components: TemplateComponents = { Layout, Home };
