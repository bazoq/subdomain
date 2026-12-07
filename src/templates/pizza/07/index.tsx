/**
 * pizza-07 "Crust & Co." (#907)
 * Minimal monochrome premium: white header with a tiny uppercase nav and a black order
 * button, a massive typographic hero whose last word carries the single red accent, the
 * menu preview as a stark price list, numbered deal blocks and square corners throughout.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, MapPin, Phone, Pizza, Plus } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, hoursSection } from "@/templates/shared/sections";
import { dealsSection, deliveryAreasSection, featuredMenuSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Img, SectionHeading, WhatsAppFloat } from "@/templates/ui";
import { ls, t, ui, type LocalizedString } from "@/lib/i18n";
import { cn, formatPKR } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, GalleryBlock, HoursTable, ProcessBlock, SiteFooter, SiteHeader, TestimonialsBlock } from "@/modules/shared/ui";
import { formatPhone, sitePlace } from "@/modules/shared/ui/contact-info";
import { OpenBadge } from "@/modules/restaurant/ui";
import { OrderProvider } from "@/modules/restaurant/ui/order-provider";
import { CartBar } from "@/modules/restaurant/ui/cart-bar";
import { CartDrawer } from "@/modules/restaurant/ui/cart-drawer";
import { CartCountLink } from "@/modules/restaurant/ui/cart-count";
import { TagBadges } from "@/modules/restaurant/ui/tag-badges";
import { itemStartingPrice, toRestaurantCtx } from "@/modules/restaurant/types";
import { rs } from "@/modules/restaurant/strings";
import { getDeliveryZones, getFeaturedItems } from "@/modules/restaurant/queries";

/* Uppercase + letter-spacing is the monochrome signature, but letter-spacing breaks the joins of
 * Nastaliq script, so Urdu gets normal case and tracking. */
const CAPS = "uppercase rtl:normal-case rtl:tracking-normal";

/* Prices use the body face: Syne's extended display digits are old-style ("1" reads as "ı", "0" as "o"),
 * which made "Rs 1,599" / "Rs 850" hard to scan. Extrabold + tabular keeps the stark look. */
const PRICE = "font-body font-extrabold tabular-nums tracking-tight";

/* Item tags as square outline chips like the deal badges (the shared filled pills clashed with the square,
 * monochrome system and put two different reds side by side); each tag keeps its own colour as the text. */
const TAGS_CLS = cn(
  // Urdu: 10px Nastaliq ("بیسٹ سیلر") was barely legible; 12px like the deal badges
  "[&>span]:rounded-none [&>span]:border [&>span]:border-current [&>span]:bg-transparent [&>span]:shadow-none rtl:[&>span]:tracking-normal rtl:[&>span]:text-xs",
  "[&>span.bg-red-600]:text-red-600 [&>span.bg-emerald-600]:text-emerald-700 [&>span.bg-t-accent]:text-t-accent [&>span.bg-t-primary]:text-t-fg",
);

/* Header fixes:
 * - opaque white bar;
 * - the unlayered `.t-btn{display:inline-flex}` beats `hidden md:inline-flex`, so "Order Now" leaked onto
 *   phones; it is re-hidden below md (the drawer keeps its own CTA).
 * - the tiny uppercase nav applies to the desktop nav only (not the drawer, where 11px links were too small),
 *   and not in Urdu. Brand, nav links and the CTA never shrink or wrap. */
const HEADER_CLS = cn(
  "bg-t-bg",
  "[&>div>nav_a]:whitespace-nowrap [&>div>nav_a]:text-[11px] [&>div>nav_a]:font-semibold [&>div>nav_a]:uppercase [&>div>nav_a]:tracking-[0.2em]",
  "rtl:[&>div>nav_a]:text-sm rtl:[&>div>nav_a]:normal-case rtl:[&>div>nav_a]:tracking-normal",
  "sm:[&>div>a:first-child]:shrink-0 [&_a>span.font-heading]:text-lg [&_a>span.font-heading]:uppercase [&_a>span.font-heading]:tracking-[0.2em]",
  "max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap",
  // phones: the letter-spaced wordmark + "CART" pushed the hamburger past the right edge (clipped at 390px)
  "max-sm:[&>div>a:first-child>span.font-heading]:tracking-[0.07em]",
  // 320-380px: even that overflowed by ~58px (hamburger cut off); a smaller, tighter wordmark and a tighter row gap fit, and below sm the
  // brand may shrink (the shared span truncates) instead of pushing the controls off-screen
  "max-[380px]:[&>div]:gap-2 max-[380px]:[&>div>a:first-child>span.font-heading]:text-xs max-[380px]:[&>div>a:first-child>span.font-heading]:tracking-[0.02em]",
  // Latin wordmark in RTL: the trailing period jumped to the front (".CRUST & CO"); take direction from the text
  "[&_span.font-heading]:[unicode-bidi:plaintext]",
  // the closed drawer's shadow-2xl bled a grey band onto the right edge of every phone screen
  "[&_#mobile-nav[aria-hidden=true]_[role=dialog]]:shadow-none",
);

/* Square corners throughout. The shared hours pills, customizer chips and social icons follow `--t-radius` (none) now;
 * what is still `rounded-full`: the cart drawer's count chip (`span` with padding) and the round icon buttons of the
 * dialogs (drawer close, gallery viewer close/previous/next). Status dots (no padding) and the floating WhatsApp button
 * stay round. Applied on the layout wrapper so the drawer and the gallery viewer (not portaled) get it too. */
const SQUARE_CLS = "[&_span.rounded-full[class*=px-2]]:rounded-none [&_[role=dialog]_button.rounded-full]:rounded-none";

const L = {
  freeDelivery: ls("Free delivery", "مفت ڈیلیوری"),
  zone: ls("Zone", "ایریا"),
  fee: ls("Fee", "فیس"),
};

/* ---------- signature: one accent word in a big headline ---------- */
const UR_AUX = new Set(["ہے", "ہیں", "ہو", "ہوں", "تھا", "تھی", "تھے", "گا", "گی", "گے"]);
/* English headlines often end on a pronoun ("…the way you love it"): the single red accent landed on "it" */
const EN_TAIL = new Set(["it", "them", "us", "you", "me", "him", "her"]);

function AccentHeadline({ value, lang, className }: { value: LocalizedString | undefined; lang: "en" | "ur"; className?: string }) {
  const text = t(value, lang).trim();
  if (!text) return null;
  const words = text.split(/\s+/);
  const lastWord = words[words.length - 1];
  // Urdu sentences end in a helper verb ("…پسند ہے"): accenting only "ہے" (is) put the red on a
  // meaningless word, alone on its own line; accent the word before it together with the verb.
  // Same for a trailing English pronoun: "love it" carries the meaning, "it" alone does not.
  const tail = lang === "ur" ? UR_AUX.has(lastWord) : EN_TAIL.has(lastWord.toLowerCase().replace(/[.!?,]+$/, ""));
  const take = words.length > 2 && tail ? 2 : 1;
  const last = words.length > take ? words.slice(-take).join(" ") : null;
  const head = last ? words.slice(0, -take).join(" ") : text;
  return (
    <h1 className={className}>
      {head}
      {last ? <> <span className="whitespace-nowrap text-t-accent">{last}</span></> : null}
    </h1>
  );
}

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const rc = toRestaurantCtx(ctx);
  const lang = ctx.lang;
  const phone = ctx.settings.contact.phone;
  return (
    <OrderProvider host={ctx.host}>
      <div className={cn("flex min-h-screen flex-col bg-t-bg text-t-fg", SQUARE_CLS)}>
        <AnnouncementBar ctx={ctx} variant="dark" />
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={{ label: ui.orderNow, href: "/menu" }}
          className={HEADER_CLS}
          rightSlot={
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              {phone ? (
                <a href={`tel:${phone}`} dir="ltr" className="hidden items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold tracking-[0.15em] md:inline-flex lg:hidden xl:inline-flex">
                  <Phone className="size-3.5" aria-hidden="true" /> {formatPhone(phone)}
                </a>
              ) : null}
              {/* the count bubble (absolute span) was the only round shape in the header: square like the box it sits on */}
              <CartCountLink host={ctx.host} label={t(ui.cart, lang)} className={cn("whitespace-nowrap border border-t-fg px-3 py-1.5 text-[11px] font-semibold tracking-[0.15em] hover:bg-t-fg hover:text-t-bg max-sm:px-2 max-sm:[&>span:not(.absolute)]:sr-only [&>span.absolute]:rounded-none", CAPS)} />
            </div>
          }
        />
        <main id="main" className="flex-1">{children}</main>
        {/* footer wordmark: the header's uppercase letter-spaced wordmark, with the same RTL bidi fix (".Crust & Co" in Urdu) */}
        {/* no footer hours: home has its own hours band, /contact its hours card and /menu today's hours in the status
            chip, so the footer table only repeated a seven-row table a screen below the first one */}
        <SiteFooter ctx={ctx} variant="dark" showHours={false} className="[&_a>span.font-heading]:whitespace-nowrap [&_a>span.font-heading]:text-xl [&_a>span.font-heading]:uppercase [&_a>span.font-heading]:tracking-[0.15em] max-[380px]:[&_a>span.font-heading]:text-lg max-[380px]:[&_a>span.font-heading]:tracking-[0.08em] [&_a>span.font-heading]:[unicode-bidi:plaintext]" />
        {/* square bar and count chip, like every other control of this template; one line always (at 320px "View order"
            and the total wrapped): below 380px the middle "View order" label is dropped, the whole bar still opens the order */}
        <CartBar ctx={rc} className="pe-20 sm:pe-4 [&>button]:rounded-none [&>button]:whitespace-nowrap [&>button>span>span]:rounded-none max-[380px]:[&>button>span:nth-child(2)]:hidden" />
        <CartDrawer ctx={rc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </OrderProvider>
  );
}

/* ---------- Hero: type-first ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // an emptied badge ({ en: "" }) is truthy: keep only the labels that have text
  const badges = (h.badges ?? []).map((b) => badgeLabel(b.text, lang)).filter(Boolean);
  return (
    <section className="border-b border-t-border">
      <Container className="py-16 lg:py-24">
        {t(h.eyebrow, lang) ? <span className={cn("block text-[11px] font-semibold tracking-[0.35em] text-t-muted-fg rtl:text-sm", CAPS)}>{t(h.eyebrow, lang)}</span> : null}
        {/* Urdu: Nastaliq glyphs overhang their box on the start side and the tall letters (ک/گ) reach into the line
            above; at 48px on phones the first letter was cut by the viewport edge and "کو" collided with "پ". Phones get
            a smaller size, a taller leading and a little start padding. */}
        <AccentHeadline value={h.title} lang={lang} className="font-heading t-fade-up mt-6 max-w-5xl text-balance text-5xl font-extrabold leading-[0.95] tracking-tight ltr:max-[380px]:text-[2.6rem] sm:text-7xl lg:text-[5.5rem] rtl:ps-2 rtl:text-4xl rtl:leading-[1.7] rtl:tracking-normal rtl:sm:text-6xl rtl:sm:leading-[1.45] rtl:lg:text-7xl" />
        {/* top-aligned: the centred text column left a tall empty band between the headline and the subtitle */}
        <div className="mt-12 grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-start">
          <div>
            <p className="max-w-xl text-lg leading-8 text-t-muted-fg">{t(h.subtitle, lang)}</p>
            {/* below 380px the two buttons no longer fit side by side: stack them full width instead of two ragged widths */}
            <div className="mt-8 flex flex-wrap gap-3 max-[380px]:[&>a]:w-full max-[380px]:[&>a]:justify-center">
              <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary px-8" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
              <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn border border-t-fg px-8 text-t-fg hover:bg-t-muted" />
            </div>
            {badges.length ? (
              <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-2">
                {badges.map((label, i) => (
                  <li key={i} className={cn("text-[11px] font-semibold tracking-[0.2em] text-t-muted-fg rtl:text-sm", CAPS)}>
                    <bdi>{label}</bdi>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="aspect-[4/3] w-full object-cover" fallback={<Pizza className="size-12 opacity-20" aria-hidden="true" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Deals: numbered blocks ---------- */
function Deals({ ctx }: TemplatePageProps) {
  const d = section(ctx, dealsSection);
  if (!d || !d.items?.length) return null;
  const lang = ctx.lang;
  return (
    <section id="deals" className="scroll-mt-20 border-b border-t-border py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} align="left" lang={lang} className="[&_h2]:text-3xl" />
        {/* hairline grid (gap-px over bg-t-border): pick a column count that fills every row, so no grey empty cell shows */}
        <ul className={cn("grid gap-px bg-t-border", d.items.length % 3 !== 0 && d.items.length % 2 === 0 ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
          {d.items.map((it, i) => (
            <li key={i} className="flex flex-col bg-t-bg p-6 transition hover:bg-t-muted">
              {/* the big number was text-t-muted (#f5f5f5) on white: invisible, and fully gone on hover */}
              <span aria-hidden="true" className="font-heading text-5xl font-extrabold text-t-fg/15">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="font-heading mt-4 text-xl font-bold uppercase tracking-tight rtl:normal-case rtl:tracking-normal">{t(it.title, lang)}</h3>
              <p className="mt-2 text-sm text-t-muted-fg">{t(it.description, lang)}</p>
              {badgeLabel(it.badge, lang) ? <bdi className={cn("mt-4 self-start border border-t-accent px-2 py-0.5 text-[10px] font-bold tracking-[0.2em] text-t-accent rtl:text-xs", CAPS)}>{badgeLabel(it.badge, lang)}</bdi> : null}
              <div className="mt-auto flex items-baseline justify-between gap-3 pt-6">
                <bdi className={cn(PRICE, "text-2xl text-t-accent")}>{formatPKR(it.price, { lang })}</bdi>
                <Link href="/menu" className={cn("whitespace-nowrap text-[11px] font-semibold tracking-[0.2em] underline underline-offset-4 hover:text-t-accent rtl:text-sm", CAPS)}>
                  {t(ui.orderNow, lang)}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Featured menu: stark price list ---------- */
async function FeaturedMenu({ ctx }: TemplatePageProps) {
  const fm = section(ctx, featuredMenuSection);
  if (!fm) return null;
  const lang = ctx.lang;
  const items = await getFeaturedItems(ctx.tenant.id, fm.count || 6);
  if (!items.length) return null;
  return (
    <section id="menu" className="scroll-mt-20 border-b border-t-border py-16 sm:py-20">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow={fm.eyebrow} title={fm.title} align="left" lang={lang} className="mb-0 [&_h2]:text-3xl" />
          <CtaButton value={fm.cta} ctx={ctx} className={cn("text-[11px] font-semibold tracking-[0.2em] underline underline-offset-4 hover:text-t-accent rtl:text-sm", CAPS)} />
        </div>
        <ul className="border-t border-t-border">
          {items.map((item, i) => {
            const name = t(item.name, lang);
            const desc = t(item.description, lang);
            return (
              <li key={item.id} className="group border-b border-t-border">
                <Link href={`/menu#item-${item.slug}`} className="flex items-start gap-3 py-5 sm:gap-8">
                  <span aria-hidden="true" className="w-6 shrink-0 pt-1 text-xs font-semibold tabular-nums text-t-muted-fg sm:w-8">{String(i + 1).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1">
                    <span className="font-heading block text-lg font-bold uppercase tracking-tight group-hover:text-t-accent rtl:normal-case rtl:tracking-normal sm:text-2xl">{name}</span>
                    {desc ? <span className="mt-1 block max-w-2xl text-sm text-t-muted-fg">{desc}</span> : null}
                    <TagBadges tags={item.tags} lang={lang} className={cn("mt-2", TAGS_CLS)} />
                  </span>
                  <span className="shrink-0 text-end">
                    <span className={cn(PRICE, "block text-xl sm:text-2xl")}>
                      {/* phones: "FROM" sits above the price, so the price column stays narrow and item names do not wrap word by word */}
                      {/* Urdu reads "Rs 850 سے شروع": rs.fromSuffix follows the amount there (below it on phones) */}
                      {item.sizes.length > 1 && lang !== "ur" ? <span className={cn("block text-[10px] font-normal tracking-[0.15em] text-t-muted-fg sm:me-1 sm:inline", CAPS)}>{t(rs.fromSuffix, lang)}</span> : null}
                      <bdi>{formatPKR(itemStartingPrice(item), { lang })}</bdi>
                      {item.sizes.length > 1 && lang === "ur" ? <span className={cn("block text-xs font-normal text-t-muted-fg sm:ms-1 sm:inline", CAPS)}>{t(rs.fromSuffix, lang)}</span> : null}
                    </span>
                    <span className={cn("mt-2 inline-flex items-center gap-1 text-[11px] font-semibold tracking-[0.2em] text-t-muted-fg group-hover:text-t-fg rtl:text-xs", CAPS)}>
                      <Plus className="size-3" aria-hidden="true" /> {t(rs.add, lang)}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ---------- Delivery areas: stark zone table ---------- */
async function DeliveryAreas({ ctx }: TemplatePageProps) {
  const d = section(ctx, deliveryAreasSection);
  if (!d) return null;
  const zones = await getDeliveryZones(ctx.tenant.id);
  const lang = ctx.lang;
  const r = ctx.settings.restaurant;
  return (
    <section id="delivery" className="scroll-mt-20 border-b border-t-border bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading title={d.title} subtitle={d.text} align="left" lang={lang} className="[&_h2]:text-3xl" />
        {zones.length ? (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className={cn("border-y border-t-border text-[10px] font-semibold tracking-[0.2em] text-t-muted-fg rtl:text-xs", CAPS)}>
                <th className="py-3 text-start">{t(L.zone, lang)}</th>
                <th className="py-3 text-end">{t(L.fee, lang)}</th>
                <th className="hidden py-3 text-end sm:table-cell">{t(rs.minOrder, lang)}</th>
                <th className="py-3 text-end">{t(rs.eta, lang)}</th>
              </tr>
            </thead>
            <tbody>
              {zones.map((z) => (
                <tr key={z.id} className="border-b border-t-border">
                  {/* Urdu: Nastaliq needs a taller line box, or the zone name ran into the min-order line under it on phones */}
                  <td className="py-3 font-semibold rtl:leading-8">
                    {t(z.name, ctx.lang)}
                    {/* the min-order column is hidden on phones: show it under the zone name instead */}
                    {z.minOrder > 0 ? (
                      <span className="block text-xs font-normal text-t-muted-fg rtl:leading-7 sm:hidden">
                        {t(rs.minOrder, lang)}: <bdi>{formatPKR(z.minOrder, { lang })}</bdi>
                      </span>
                    ) : null}
                  </td>
                  <td className={cn("py-3 text-end tabular-nums", z.fee === 0 && "font-semibold text-t-accent")}>{z.fee === 0 ? t(L.freeDelivery, lang) : <bdi>{formatPKR(z.fee, { lang })}</bdi>}</td>
                  <td className="hidden py-3 text-end tabular-nums text-t-muted-fg sm:table-cell">{z.minOrder > 0 ? <bdi>{formatPKR(z.minOrder, { lang })}</bdi> : "—"}</td>
                  <td className="whitespace-nowrap py-3 text-end tabular-nums text-t-muted-fg">{z.etaMins ? <bdi>{`${z.etaMins} ${t(rs.mins, lang)}`}</bdi> : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-t-muted-fg">
            {t(ui.deliveryFee, lang)} <bdi>{formatPKR(r.defaultDeliveryFee, { lang })}</bdi> · {r.prepTimeMins} {t(rs.mins, lang)}
          </p>
        )}
      </Container>
    </section>
  );
}

/* ---------- Hours: stark two-column band ---------- */
function Hours({ ctx }: TemplatePageProps) {
  const hs = section(ctx, hoursSection);
  if (!hs) return null;
  const lang = ctx.lang;
  const c = ctx.settings.contact;
  return (
    <section id="hours" className="scroll-mt-20 border-b border-t-border py-16 sm:py-20">
      <Container className="grid gap-10 lg:grid-cols-2">
        <div>
          {/* same scale/case as every other section title (SectionHeading at 3xl): the uppercase extrabold Syne title was twice
              as wide as its neighbours and broke onto two lines on phones ("OPENING / HOURS") */}
          <h2 className="font-heading text-3xl font-bold tracking-tight text-balance rtl:tracking-normal">{t(hs.title, lang)}</h2>
          {/* the shared chip follows --t-radius (radius "none" here), so it is already square */}
          <OpenBadge ctx={ctx} className="mt-5" />
          {c.address ? (
            <p className="mt-6 flex items-start gap-2 text-sm text-t-muted-fg">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <bdi>{sitePlace(ctx).full}</bdi>
            </p>
          ) : null}
          {/* body font for the number: Syne's extra-wide display digits (the "6" and "7" collide) made a 13-digit phone hard to read */}
          {c.phone ? (
            <a href={`tel:${c.phone}`} dir="ltr" className="font-body mt-4 block w-fit text-2xl font-bold tabular-nums tracking-tight hover:text-t-accent sm:text-3xl">
              {formatPhone(c.phone)}
            </a>
          ) : null}
        </div>
        <HoursTable ctx={ctx} showStatus={false} className="[&_td]:py-3 [&_td:first-child]:text-[11px] [&_td:first-child]:font-semibold [&_td:first-child]:uppercase [&_td:first-child]:tracking-[0.2em] rtl:[&_td:first-child]:text-sm rtl:[&_td:first-child]:normal-case rtl:[&_td:first-child]:tracking-normal [&_td:last-child]:tabular-nums" />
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
        deals: () => <Deals ctx={ctx} />,
        featuredMenu: () => <FeaturedMenu ctx={ctx} />,
        process: () => (
          <ProcessBlock
            ctx={ctx}
            variant="timeline"
            className="border-b border-t-border [&_ol]:border-t-fg/20 [&_ol>li>span:first-child]:rounded-none [&_ol>li>span:first-child]:bg-t-fg"
          />
        ),
        // flat and square: no drop shadow on the photo, square icon tiles instead of circles
        about: () => <AboutBlock ctx={ctx} variant="centered" className="scroll-mt-20 border-b border-t-border bg-t-muted [&_.shadow-lg]:shadow-none [&_img]:rounded-none [&_li>span]:rounded-none" />,
        // 3 squares: on phones (2 columns) the first spans both, so the third is not an orphan in a half-empty row
        gallery: () => <GalleryBlock ctx={ctx} variant="grid" columns={3} take={3} square className="border-b border-t-border [&_img]:aspect-square max-md:[&_.grid>button:first-child]:col-span-2" />,
        deliveryAreas: () => <DeliveryAreas ctx={ctx} />,
        hours: () => <Hours ctx={ctx} />,
        // quote in the body face: Syne's old-style digits turned "30 minutes" into "3o minutes" (also the Latin digits in
        // Urdu). `!` because the shared `.font-heading` rule in globals.css is unlayered and beats any utility.
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="single" className="border-b border-t-border bg-t-muted [&_figure>p]:font-body! [&_figure>p]:font-medium ltr:[&_figure>p]:tracking-tight" />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className="border-b border-t-border" />,
        cta: () => <CtaBlock ctx={ctx} variant="split" className="bg-t-muted" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
