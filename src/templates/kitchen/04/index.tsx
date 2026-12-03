/**
 * kitchen-04 "Desi Rasoi" (#104) — Playful, colourful, family-friendly kitchen store.
 * Brief: teal header with a white logo, rounded pill nav and an orange cart pill; illustrated-feel hero with
 * a big rounded image blob and floating badge chips; collections as colourful rounded tiles (teal/mango/cream);
 * testimonials as speech bubbles; extra-rounded cards, alternating pastel section bands, friendly footer.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, CookingPot, MessageCircle, Sparkles } from "lucide-react";
import type { SiteContext, TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, testimonialsSection } from "@/templates/shared/sections";
import { bannerSection, collectionsSection, featuredProductsSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { Container, CtaButton, Icon, Img, SectionHeading, Stars, WhatsAppFloat, badgeLabel } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn, whatsappLink } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, FeaturesBlock, PromoStrip, SiteFooter, SiteHeader, StatsBlock, sectionData } from "@/modules/shared/ui";
import type { HeadingData, LinkData } from "@/modules/shared/ui/section-types";
import { getTestimonials } from "@/modules/shared/queries";
import { localizedText } from "@/modules/shared/content-types";
import { CartButton, CartDrawer, EcommerceProviders, ProductGrid } from "@/modules/ecommerce/ui";
import { getFeaturedProducts, getProducts } from "@/modules/ecommerce/queries";
import type { ProductDTO } from "@/modules/ecommerce/types";

/* ---------- ecommerce pack section shapes ---------- */
type CollectionItem = { title: LocalizedString; subtitle?: LocalizedString; image?: string; href: string };
type CollectionsData = HeadingData & { items?: CollectionItem[] };
type FeaturedData = HeadingData & { mode?: string; count?: number; cta?: LinkData };
type BannerData = HeadingData & { text?: LocalizedString; image?: string; cta?: LinkData; align?: string };

async function loadProducts(ctx: SiteContext, d: FeaturedData): Promise<ProductDTO[]> {
  const take = Math.min(16, Math.max(4, Number(d.count) || 8));
  if (d.mode === "newest") return fullRows((await getProducts(ctx.tenant.id, { sort: "newest", take })).items);
  const featured = await getFeaturedProducts(ctx.tenant.id, take);
  if (featured.length >= take) return featured;
  // few products flagged "featured" (3 in the demo) left a half-empty 4-column row: top up from the catalogue
  const ids = new Set(featured.map((p) => p.id));
  const rest = (await getProducts(ctx.tenant.id, { sort: "featured", take })).items.filter((p) => !ids.has(p.id));
  return fullRows([...featured, ...rest].slice(0, take));
}

/** trims a list to whole rows of 4 (and so of 2 on phones) once there is at least one full row */
function fullRows<T>(items: T[]): T[] {
  return items.length > 4 ? items.slice(0, items.length - (items.length % 4)) : items;
}

/** 4 columns unless the count only fills rows of 3 (3, 6, 9 items) */
const lgCols = (n: number) => (n % 4 !== 0 && n % 3 === 0 ? "lg:grid-cols-3" : "lg:grid-cols-4");
/** below lg (2 columns) an odd last item is centred instead of sitting alone at the start of its row */
const CENTER_ORPHAN =
  "max-lg:[&>*:last-child:nth-child(odd)]:col-span-2 max-lg:[&>*:last-child:nth-child(odd)]:mx-auto max-lg:[&>*:last-child:nth-child(odd)]:w-[calc(50%-0.5rem)]";

/** teal chrome: remap the "dark" surface onto the primary colour so kit blocks render as teal bands */
const TEAL_BAND = { "--t-dark": "var(--t-primary)", "--t-dark-fg": "var(--t-primary-fg)" } as React.CSSProperties;
const BLOB: React.CSSProperties = { borderRadius: "58% 42% 46% 54% / 44% 52% 48% 56%" };
const TILES = ["bg-t-primary text-t-primary-fg", "bg-t-accent text-t-accent-fg", "bg-t-muted text-t-fg", "bg-t-secondary text-t-primary-fg"];

/*
 * Header: pill links scoped to the desktop nav (not the drawer). The shared active colour is text-t-primary,
 * which is teal on the teal bar and made the current link ("Shop" on /shop) invisible; it is now a mango pill.
 */
const HEADER_CLS =
  "[&>div>nav_a]:rounded-full [&>div>nav_a]:px-4 [&>div>nav_a]:font-bold [&>div>nav_a]:whitespace-nowrap [&>div>nav_a[aria-current=page]]:bg-t-accent [&>div>nav_a[aria-current=page]]:text-t-accent-fg [&>div>nav_a[aria-current=page]]:no-underline";

/*
 * Small teal text on the mint muted bands (section eyebrows of the featured / features / FAQ bands, the /contact FAQ):
 * the theme ink #0d8073 is AA on the cream page (4.7:1) but 4.36:1 on #e6f7f5. Muted bands get the ink 10% deeper
 * (5.2:1) through the shared `--t-ink` hook; cards inside them reset it to the page ink.
 */
const MUTED_INK = "[&_.bg-t-muted]:[--t-ink:color-mix(in_srgb,var(--t-primary-ink),#000_10%)]";

/*
 * Mango bands (announcement, promo strip, WhatsApp strip): the shared focus ring falls back to the teal primary there,
 * 2.1:1 on #fb923c. Use the band's dark text colour instead (6.5:1).
 */
const ACCENT_FOCUS = "[--t-focus:var(--t-accent-fg)] [--t-focus-strong:var(--t-accent-fg)]";

/* two parts, so a narrow screen breaks between the question and the call, never inside "سوال ہے؟" */
const WA_ASK: LocalizedString = { en: "Not sure which size or set?", ur: "سائز یا سیٹ کے بارے میں سوال ہے؟" };
const WA_CALL: LocalizedString = { en: "Ask us on WhatsApp.", ur: "واٹس ایپ پر پوچھیں۔" };

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const lc = { lang: ctx.lang };
  const wa = ctx.settings.contact.whatsapp || ctx.settings.contact.phone;
  return (
    <EcommerceProviders ctx={ctx}>
      <div className={cn("flex min-h-screen flex-col bg-t-bg text-t-fg", MUTED_INK)}>
        <AnnouncementBar ctx={ctx} variant="accent" className={ACCENT_FOCUS} />
        <div className="contents" style={TEAL_BAND}>
          <SiteHeader
            ctx={ctx}
            variant="dark"
            cta={null}
            className={HEADER_CLS}
            rightSlot={<CartButton ctx={lc} mode="drawer" className="rounded-full bg-t-accent px-3 text-t-accent-fg hover:bg-t-accent/90 [&>span]:bg-t-secondary [&>span]:text-t-primary-fg" />}
          />
        </div>
        {/* template look on the shared pages too: extra-rounded product cards (shop, category, PDP "you may also like")
            and pill buttons (PDP, cart, checkout, 404), like the home grid and hero */}
        <main id="main" className="flex-1 [&_.t-btn]:rounded-full [&_article.t-card]:rounded-[1.75rem]">
          {children}
        </main>
        {wa ? (
          <div className={cn("bg-t-accent text-t-accent-fg", ACCENT_FOCUS)}>
            <Container className="flex flex-col items-center justify-center gap-3 py-6 text-center sm:flex-row">
              {/* a friendly line instead of repeating the brand name, which the footer right below already shows */}
              <p className="font-heading text-balance text-lg font-bold">
                <span className="inline-block">{t(WA_ASK, ctx.lang)}</span> <span className="inline-block">{t(WA_CALL, ctx.lang)}</span>
              </p>
              <a href={whatsappLink(wa)} target="_blank" rel="noreferrer" className="t-btn rounded-full bg-t-secondary text-t-primary-fg hover:opacity-90">
                <MessageCircle className="size-4" aria-hidden="true" /> {t(ui.whatsapp, ctx.lang)}
              </a>
            </Container>
          </div>
        ) : null}
        <SiteFooter ctx={ctx} variant="primary" />
        <CartDrawer ctx={lc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </EcommerceProviders>
  );
}

/* ---------- Hero: rounded blob + floating chips ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  return (
    <section className="relative overflow-hidden bg-t-muted">
      <span className="pointer-events-none absolute -start-16 -top-16 size-64 rounded-full bg-t-accent/30" aria-hidden="true" />
      <span className="pointer-events-none absolute -bottom-24 end-1/3 size-72 rounded-full bg-t-primary/10" aria-hidden="true" />
      <Container className="relative grid items-center gap-12 py-14 lg:grid-cols-2 lg:py-20">
        <div className="t-fade-up">
          {t(h.eyebrow, lang) ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-t-card px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-t-primary-ink shadow-sm rtl:text-sm rtl:tracking-normal">
              <Sparkles className="size-4" aria-hidden="true" /> {t(h.eyebrow, lang)}
            </span>
          ) : null}
          {/* Urdu: Nastaliq words rise steeply from their first letter (the keheh of "کچن" / "کے" stood up to 32px above
              the line box), so they ran into the eyebrow pill. The top margin grows with the font size to keep them clear. */}
          <h1 className="font-heading mt-5 text-4xl font-bold leading-[1.1] text-t-secondary sm:text-5xl lg:text-6xl rtl:mt-9 rtl:leading-[1.6] rtl:sm:mt-12 rtl:lg:mt-14">{t(h.title, lang)}</h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary rounded-full px-7 text-base font-bold" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
            <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn rounded-full bg-t-accent px-7 text-base font-bold text-t-accent-fg hover:opacity-90" />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-sm lg:max-w-md">
          <div className="absolute inset-0 -rotate-6 bg-t-accent/50" style={BLOB} aria-hidden="true" />
          <Img src={h.image} alt="" priority className="relative aspect-square w-full object-cover" style={BLOB} fallback={<CookingPot className="size-20 text-t-primary/40" />} />
          {h.badges?.length ? (
            <ul className="absolute inset-0">
              {h.badges.slice(0, 4).map((b, i) => (
                <li
                  key={i}
                  className={cn(
                    "absolute inline-flex items-center gap-1.5 rounded-full bg-t-card px-3 py-2 text-xs font-bold shadow-lg",
                    ["-start-3 top-6", "-end-2 top-1/3", "start-2 bottom-8", "-end-4 bottom-1/4"][i],
                  )}
                >
                  <Icon name={b.icon} className="size-4 text-t-primary" /> {badgeLabel(b.text, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/* ---------- Collections: colourful rounded tiles ---------- */
function Collections({ ctx }: TemplatePageProps) {
  const d = sectionData<CollectionsData>(ctx, collectionsSection);
  if (!d?.items?.length) return null;
  return (
    <section id="collections" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ul className={cn("grid grid-cols-2 gap-4 sm:gap-6", lgCols(d.items.length), CENTER_ORPHAN)}>
          {d.items.map((c, i) => (
            <li key={i}>
              <Link href={c.href || "/shop"} className={cn("group flex h-full flex-col overflow-hidden rounded-[2rem] transition hover:-translate-y-1.5 hover:shadow-xl", TILES[i % TILES.length])}>
                <Img src={c.image} alt="" className="aspect-[4/3] w-full object-cover" fallback={<CookingPot className="size-10 opacity-40" />} />
                <div className="p-5">
                  <h3 className="font-heading text-lg font-bold leading-tight">{t(c.title, ctx.lang)}</h3>
                  {/* full-strength colour: white at 80% opacity on the teal tile was under 4.5:1 */}
                  {t(c.subtitle, ctx.lang) ? <p className="mt-1 text-sm">{t(c.subtitle, ctx.lang)}</p> : null}
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold underline">
                    {t(ui.shop, ctx.lang)} <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                  </span>
                </div>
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
    <section id="featured" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        {/* the list is topped up from the catalogue, so a "Featured" badge on only some cards of a "Featured products"
            section reads as noise; it is kept only in "newest" mode */}
        <ProductGrid products={products} ctx={ctx} columns={products.length % 4 !== 0 && products.length % 3 === 0 ? 3 : 4} showQuickAdd hideFeaturedBadge={d.mode !== "newest"} className="max-lg:[&>*:last-child:nth-child(odd)]:col-span-2 max-lg:[&>*:last-child:nth-child(odd)]:mx-auto max-lg:[&>*:last-child:nth-child(odd)]:w-[calc(50%-0.5rem)] [&_article]:rounded-[1.75rem] [&_article]:border-0 [&_article]:shadow-sm [&_article_button]:rounded-full" />
        <div className="mt-10 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary rounded-full px-7 font-bold" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Banner: rounded blob split ---------- */
function Banner({ ctx }: TemplatePageProps) {
  const d = sectionData<BannerData>(ctx, bannerSection);
  if (!d) return null;
  const title = t(d.title, ctx.lang);
  if (!title) return null;
  return (
    // overflow-x-clip: the rotated blob behind the image poked 2px past the viewport (horizontal scroll at 640-1023px)
    <section id="banner" className="overflow-x-clip py-16 sm:py-20">
      <Container className="grid items-center gap-10 lg:grid-cols-2">
        <div className={cn(d.align === "left" && "lg:order-2")}>
          {t(d.eyebrow, ctx.lang) ? <span className="inline-block rounded-full bg-t-accent px-3 py-1 text-xs font-bold uppercase tracking-widest text-t-accent-fg rtl:text-sm rtl:tracking-normal">{t(d.eyebrow, ctx.lang)}</span> : null}
          {/* Urdu: room for the Nastaliq ascenders under the eyebrow pill, as in the hero */}
          <h2 className="font-heading mt-4 text-3xl font-bold leading-tight text-t-secondary sm:text-4xl rtl:mt-8 rtl:leading-[1.6] rtl:sm:mt-10">{title}</h2>
          <p className="mt-4 max-w-lg text-lg text-t-muted-fg">{t(d.text, ctx.lang)}</p>
          <div className="mt-7">
            <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary rounded-full px-7 font-bold" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
          </div>
        </div>
        <div className={cn("relative", d.align === "left" && "lg:order-1")}>
          <div className="absolute inset-0 rotate-6 bg-t-primary/15" style={BLOB} aria-hidden="true" />
          <Img src={d.image} alt="" className="relative aspect-[4/3] w-full rounded-[2.5rem] object-cover" fallback={<CookingPot className="size-14 text-t-primary/40" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Testimonials as speech bubbles ---------- */
/*
 * opaque fills: a translucent bubble showed a darker diamond where its tail overlapped it. The white bubble on the
 * cream page also gets a hairline border, drawn on its tail too, otherwise its edge and tail all but vanish.
 */
const BUBBLES = [
  "bg-t-card border-t-primary/25",
  "bg-t-muted border-transparent",
  "bg-[color-mix(in_srgb,var(--t-accent)_35%,var(--t-bg))] border-transparent",
];

async function Bubbles({ ctx }: TemplatePageProps) {
  const rows = await getTestimonials(ctx.tenant.id, 6);
  if (!rows.length) return null;
  const h = sectionData<HeadingData>(ctx, testimonialsSection) ?? {};
  return (
    <section id="testimonials" className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={h.eyebrow} title={h.title} subtitle={h.subtitle} lang={ctx.lang} />
        {/* centred wrapping rows, so 5 reviews give 3 + 2 centred instead of an orphan row */}
        <ul className="flex flex-wrap justify-center gap-x-6 gap-y-10">
          {rows.map((r, i) => (
            <li key={r.id} className="flex w-full flex-col sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)]">
              <div className={cn("relative flex-1 rounded-[1.75rem] border p-6 shadow-sm", BUBBLES[i % BUBBLES.length])}>
                {/* shared Stars: a localized name ("4 out of 5 stars" / "4 از 5 ستارے") instead of a bare "4 / 5" */}
                {r.rating ? <Stars n={r.rating} lang={ctx.lang} className="mb-2 text-t-primary" /> : null}
                <p className="text-sm leading-7 text-t-fg">{t(r.text as LocalizedString, ctx.lang)}</p>
                <span className="absolute -bottom-3 start-8 size-6 rotate-45 rounded-br-[6px] border-r border-b border-inherit bg-inherit" aria-hidden="true" />
              </div>
              <div className="mt-5 flex items-center gap-3 ps-6">
                {r.imageUrl ? <Img src={r.imageUrl} alt="" className="size-10 rounded-full object-cover" /> : <span className="flex size-10 items-center justify-center rounded-full bg-t-primary/10 font-bold text-t-primary-ink" aria-hidden="true">{localizedText(r.name, ctx.lang).charAt(0)}</span>}
                <span>
                  {/* Nastaliq needs taller lines: the city line touched the name's descenders */}
                  <span className="block text-sm font-bold rtl:leading-loose">{localizedText(r.name, ctx.lang)}</span>
                  {localizedText(r.role, ctx.lang) ? <span className="block text-xs text-t-muted-fg rtl:leading-loose">{localizedText(r.role, ctx.lang)}</span> : null}
                </span>
              </div>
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
        promo: () => <PromoStrip ctx={ctx} className={cn("[&_span]:rounded-full", ACCENT_FOCUS)} />,
        collections: () => <Collections ctx={ctx} />,
        featuredProducts: () => <Products ctx={ctx} />,
        banner: () => <Banner ctx={ctx} />,
        features: () => <FeaturesBlock ctx={ctx} variant="grid" columns={4} className="bg-t-muted [&_li]:rounded-[1.75rem] [&_li]:border-0 [&_span]:rounded-full" />,
        // shared buttons get the template's bold pill style (like the hero, featured and banner buttons)
        about: () => <AboutBlock ctx={ctx} variant="split" className="[&_img]:rounded-[2rem] [&_.t-btn]:rounded-full [&_.t-btn]:px-7 [&_.t-btn]:font-bold" />,
        stats: () => (
          <div className="contents" style={TEAL_BAND}>
            {/* white cards on the teal band with teal numbers and muted labels. The fill is set explicitly: .t-card is
                layered now, so the light variant's translucent bg-white/5 would win and hide the teal numbers */}
            <StatsBlock ctx={ctx} variant="cards" light className="py-16 [&_.t-card]:rounded-[1.75rem] [&_.t-card]:border-t-dark-fg/20 [&_.t-card]:bg-t-card [&_dd]:text-t-primary [&_dt]:text-t-muted-fg" />
          </div>
        ),
        testimonials: () => <Bubbles ctx={ctx} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className="bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="card" className="[&>div>div]:rounded-[2.5rem]" buttonClassName="t-btn t-btn-accent rounded-full px-7 font-bold" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
