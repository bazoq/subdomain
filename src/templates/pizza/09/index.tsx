/**
 * pizza-09 "Slice Republic" (#909)
 * Modern multi-branch chain: red utility top bar (phone, today's hours, city) above a white
 * header, a scroll-snap two-slide hero with dot links, a branch + hours strip and icon tiles
 * beneath it, delivery zones presented as branch cards on a strict corporate grid.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Building2, Clock, MapPin, MessageCircle, Phone, Pizza, ShoppingBag, Timer } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, hoursSection } from "@/templates/shared/sections";
import { dealsSection, deliveryAreasSection, featuredMenuSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, WhatsAppFloat } from "@/templates/ui";
import { ls, t, ui } from "@/lib/i18n";
import { cn, formatPKR, whatsappLink } from "@/lib/utils";
import { AboutBlock, AnnouncementBar, CtaBlock, FaqBlock, GalleryBlock, HoursTable, ProcessBlock, SiteFooter, SiteHeader, TestimonialsBlock } from "@/modules/shared/ui";
import { formatPhone, sitePlace } from "@/modules/shared/ui/contact-info";
import { TimeRange } from "@/modules/shared/ui/hours-table";
import { OpenBadge } from "@/modules/restaurant/ui";
import { OrderProvider } from "@/modules/restaurant/ui/order-provider";
import { CartBar } from "@/modules/restaurant/ui/cart-bar";
import { CartDrawer } from "@/modules/restaurant/ui/cart-drawer";
import { CartCountLink } from "@/modules/restaurant/ui/cart-count";
import { MenuItemCard } from "@/modules/restaurant/ui/menu-item-card";
import { toRestaurantCtx } from "@/modules/restaurant/types";
import { rs } from "@/modules/restaurant/strings";
import { getDeliveryZones, getFeaturedItems } from "@/modules/restaurant/queries";

const L = {
  freeDelivery: ls("Free delivery", "مفت ڈیلیوری"),
  branches: ls("Branches & zones", "برانچز اور ایریاز"),
  slide: ls("Slide", "سلائیڈ"),
  callBranch: ls("Call branch", "برانچ کو کال کریں"),
  readyIn: ls("Ready in {n} mins", "{n} منٹ میں تیار"),
  areas: ls("{n} delivery areas", "{n} ڈیلیوری ایریاز"),
  onlineOrdering: ls("Order online, pay on delivery", "آن لائن آرڈر، ڈیلیوری پر ادائیگی"),
  deliveryOrPickup: ls("Delivery or pickup", "ڈیلیوری یا پک اپ"),
  homeDelivery: ls("Home delivery", "ہوم ڈیلیوری"),
  pickupOnly: ls("Pickup from the branch", "برانچ سے پک اپ"),
  findUs: ls("Visit or call us", "تشریف لائیں یا کال کریں"),
  prep: ls("Ready in", "تیاری کا وقت"),
  from: ls("From {p}", "{p} سے شروع"),
  // the deliveryAreas section has no eyebrow field; every other home section carries one, so the branch block gets its own
  ourBranches: ls("Our branches", "ہماری برانچز"),
};

/* Header fixes:
 * - the header is opaque;
 * - the unlayered `.t-btn{display:inline-flex}` beat the shared `hidden md:inline-flex`, so "Order Now" leaked onto
 *   phones, wrapped onto 2 lines and cut the brand to "Slice Rep…"; it is re-hidden below md (the drawer keeps it).
 * - brand, nav links and the CTA never shrink or wrap; the closed drawer's shadow no longer bleeds onto the edge. */
const HEADER_CLS = cn(
  "bg-t-bg [&_nav_a]:text-sm [&_nav_a]:font-semibold [&>div>nav_a]:whitespace-nowrap [&>div>a:first-child]:shrink-0",
  "[&>div>nav_a]:uppercase [&>div>nav_a]:tracking-wide rtl:[&>div>nav_a]:normal-case rtl:[&>div>nav_a]:tracking-normal",
  "max-md:[&>div>div>.t-btn]:hidden! [&>div>div>.t-btn]:shrink-0 [&>div>div>.t-btn]:whitespace-nowrap",
  "[&_#mobile-nav[aria-hidden=true]_[role=dialog]]:shadow-none",
);

/* Centred wrapping rows (gap-6), so 2/4/5 cards do not leave an empty column hugging one side of the grid. */
const ROW = "flex flex-wrap justify-center gap-6";
const THIRD = "w-full sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]";
const ZONE = "w-full sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)] xl:w-[calc((100%-4.5rem)/4)]";

/* Same centred rows for the shared testimonials grid (gap-5): 5 reviews were 3 + an orphan 2. Cards are h-full,
 * which cannot resolve in a flex row, so h-auto lets them stretch evenly. */
const TESTIMONIAL_ROWS =
  "[&_.grid]:flex [&_.grid]:flex-wrap [&_.grid]:justify-center [&_.grid>*]:h-auto [&_.grid>*]:w-full sm:[&_.grid>*]:w-[calc((100%-1.25rem)/2)] lg:[&_.grid>*]:w-[calc((100%-2.5rem)/3)]";

/* Uppercase + letter-spacing pull Nastaliq apart; Urdu keeps normal case and tracking. */
const RTL_TRACK = "rtl:normal-case rtl:tracking-normal";

/** "From {p}" / "{p} سے شروع" with only the price isolated, so the Urdu words keep their RTL order around it. */
function fromPrice(pattern: string, price: string) {
  const [before, after = ""] = pattern.split("{p}");
  return (
    <>
      {before}
      <bdi className="whitespace-nowrap">{price}</bdi>
      {after}
    </>
  );
}

/* ---------- Layout: red utility bar + white corporate header ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const rc = toRestaurantCtx(ctx);
  const lang = ctx.lang;
  const c = ctx.settings.contact;
  const weekday = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" })).getDay();
  const today = ctx.settings.hours.find((x) => x.day === weekday);
  return (
    <OrderProvider host={ctx.host}>
      <div className="flex min-h-screen flex-col bg-t-bg text-t-fg">
        <AnnouncementBar ctx={ctx} variant="dark" />
        <div className="bg-t-primary text-t-primary-fg">
          <Container className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2 text-xs font-semibold rtl:py-2.5">
            <span className="flex flex-wrap items-center gap-x-5 gap-y-1">
              {c.phone ? (
                <a href={`tel:${c.phone}`} dir="ltr" className="inline-flex items-center gap-1.5 hover:underline">
                  <Phone className="size-3.5" aria-hidden="true" /> {formatPhone(c.phone)}
                </a>
              ) : null}
              {c.city ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5" aria-hidden="true" /> <bdi>{sitePlace(ctx).city}</bdi>
                </span>
              ) : null}
            </span>
            {today ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5" aria-hidden="true" />
                {today.closed ? (
                  t(ui.closedNow, lang)
                ) : (
                  // shared range: same 12h format and RTL "open – close" order as the hours table
                  <TimeRange open={today.open} close={today.close} lang={lang} />
                )}
              </span>
            ) : null}
          </Container>
        </div>
        <SiteHeader
          ctx={ctx}
          variant="light"
          cta={{ label: ui.orderNow, href: "/menu" }}
          className={HEADER_CLS}
          rightSlot={
            // below 360px brand + language + "Cart" + menu button were 354px wide (34px of sideways scroll at 320):
            // the link keeps its aria-label and icon there, only the visible word is dropped
            <CartCountLink
              host={ctx.host}
              label={t(ui.cart, lang)}
              className="shrink-0 whitespace-nowrap rounded-[var(--t-radius)] border border-t-border px-3 py-1.5 text-sm font-semibold hover:bg-t-muted max-[359px]:[&>span:not(.absolute)]:hidden"
            />
          }
        />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter ctx={ctx} variant="dark" showHours />
        {/* one line always: beside the WhatsApp button the bar was ~280px wide at 390, so "View order" and the total
            wrapped onto 2 lines; below 420px the middle label is dropped (the whole bar still opens the order).
            Corners follow the template radius instead of a pill. */}
        <CartBar
          ctx={rc}
          className="pe-20 sm:pe-4 [&>button]:whitespace-nowrap [&>button]:rounded-[var(--t-radius)] max-[420px]:[&>button>span:nth-child(2)]:hidden"
        />
        <CartDrawer ctx={rc} />
        <WhatsAppFloat ctx={ctx} />
      </div>
    </OrderProvider>
  );
}

/* ---------- Hero: scroll-snap slider + branch strip + icon tiles ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const deals = section(ctx, dealsSection);
  const zones = await getDeliveryZones(ctx.tenant.id);
  const images = [h.image, ...(h.slides ?? [])].filter(Boolean).slice(0, 4);
  const slides = images.length > 1 ? images : [h.image, h.image];
  const r = ctx.settings.restaurant;
  // brief: "features as 4 icon tiles". The hero usually carries 2 badges, which left 2 empty grey cells, so the row
  // is topped up with tiles built from real settings (prep time, delivery areas, online ordering).
  // an emptied badge ({ en: "" }) is truthy, so labels are resolved first and empty ones dropped
  const tiles: { key: string; icon: React.ReactNode; text: React.ReactNode }[] = (h.badges ?? [])
    .map((b, i) => ({ i, icon: b.icon, label: badgeLabel(b.text, lang) }))
    .filter((b) => b.label)
    .map((b) => ({
      key: `b${b.i}`,
      icon: <Icon name={b.icon} />,
      // isolated so an English label in RTL does not flip "30-min delivery" into "min delivery-30"
      text: <bdi>{b.label}</bdi>,
    }));
  // order of the top-up: the default badges already say "30-min delivery" and "Cash on delivery", so "Ready in 30 mins"
  // (same clock icon, same message) and "…pay on delivery" repeated them; delivery areas and the order modes come first
  const mode = r.delivery && r.pickup ? L.deliveryOrPickup : r.pickup ? L.pickupOnly : r.delivery ? L.homeDelivery : null;
  const extra = [
    zones.length ? { key: "zones", icon: <Building2 aria-hidden="true" />, text: t(L.areas, lang).replace("{n}", String(zones.length)) } : null,
    mode ? { key: "mode", icon: <ShoppingBag aria-hidden="true" />, text: t(mode, lang) } : null,
    r.prepTimeMins ? { key: "prep", icon: <Timer aria-hidden="true" />, text: t(L.readyIn, lang).replace("{n}", String(r.prepTimeMins)) } : null,
    { key: "online", icon: <ShoppingBag aria-hidden="true" />, text: t(L.onlineOrdering, lang) },
  ].filter((x): x is NonNullable<typeof x> => x !== null);
  while (tiles.length < 4 && extra.length) tiles.push(extra.shift()!);
  // phones: 2 per row for an even count (4 full-width rows took ~370px before the first section); 3 stay stacked
  const tileCols = tiles.length >= 4 ? "grid-cols-2 lg:grid-cols-4" : tiles.length === 3 ? "sm:grid-cols-3" : tiles.length === 2 ? "grid-cols-2" : "";
  return (
    <>
      <section className="relative bg-t-dark text-t-dark-fg" aria-roledescription="carousel" aria-label={t(h.title, lang)}>
        {/* the slider scrolls sideways; its scrollbar is hidden (the dots navigate) */}
        <div className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {slides.map((src, i) => {
            const deal = i > 0 ? deals?.items?.[i - 1] : undefined;
            return (
              <div key={i} id={`slide-${i + 1}`} className="relative min-w-full snap-center" aria-roledescription="slide" aria-label={`${i + 1} / ${slides.length}`}>
                <Img src={src} alt="" loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : undefined} className="absolute inset-0 h-full w-full object-cover opacity-55" fallback={<Pizza className="size-20 opacity-20" aria-hidden="true" />} />
                {/* scrim behind the copy: over a bright photo (cheese, a pale board) the white subtitle dropped to ~2:1.
                    Phones get an even tint (the text spans the full width); from sm up the tint fades from the
                    text side, so the photo stays clear on the opposite side (it flips in RTL). */}
                <div aria-hidden="true" className="absolute inset-0 bg-t-dark/45 sm:bg-transparent sm:bg-linear-to-r sm:from-t-dark/80 sm:via-t-dark/45 sm:to-transparent rtl:sm:bg-linear-to-l" />
                <Container className="relative py-20 lg:py-28">
                  <div className="t-fade-up max-w-2xl">
                    {i === 0 ? (
                      <>
                        {t(h.eyebrow, lang) ? <span className={cn("inline-flex bg-t-primary px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-t-primary-fg", RTL_TRACK)}>{t(h.eyebrow, lang)}</span> : null}
                        {/* balanced lines: in Urdu the 6xl Nastaliq left "ہے" alone on a second line; RTL also gets a script-safe leading */}
                        <h1 className="font-heading mt-5 text-balance text-4xl font-extrabold leading-[1.1] sm:text-5xl lg:text-6xl rtl:leading-[1.45] rtl:lg:text-5xl">{t(h.title, lang)}</h1>
                        <p className="mt-5 max-w-xl text-lg leading-8 text-t-dark-fg/85">{t(h.subtitle, lang)}</p>
                      </>
                    ) : (
                      <>
                        {badgeLabel(deal?.badge, lang) ? (
                          <span className={cn("inline-flex bg-t-accent px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-t-accent-fg", RTL_TRACK)}>
                            <bdi>{badgeLabel(deal?.badge, lang)}</bdi>
                          </span>
                        ) : null}
                        <h2 className="font-heading mt-5 text-balance text-4xl font-extrabold leading-[1.1] sm:text-5xl rtl:leading-[1.45]">{deal ? t(deal.title, lang) : t(h.title, lang)}</h2>
                        <p className="mt-5 max-w-xl text-lg leading-8 text-t-dark-fg/85">{deal ? t(deal.description, lang) : t(h.subtitle, lang)}</p>
                        {/* same weight as the deal-card price tags (it rendered at regular weight, thin on the photo) */}
                        {deal ? (
                          <p className="font-heading mt-4 text-3xl font-extrabold text-t-accent">
                            <bdi>{formatPKR(deal.price, { lang })}</bdi>
                          </p>
                        ) : null}
                      </>
                    )}
                    <div className="mt-8 flex flex-wrap gap-3">
                      <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-primary whitespace-nowrap px-7" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
                      <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn whitespace-nowrap border border-t-dark-fg/50 px-7 text-t-dark-fg hover:bg-t-dark-fg/10" />
                    </div>
                  </div>
                </Container>
              </div>
            );
          })}
        </div>
        <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
          {slides.map((_, i) => (
            <a
              key={i}
              href={`#slide-${i + 1}`}
              aria-label={`${t(L.slide, lang)} ${i + 1}`}
              className="size-2.5 rounded-full bg-t-dark-fg/50 transition hover:bg-t-primary focus-visible:bg-t-primary"
            />
          ))}
        </div>
      </section>
      {/* branch / hours strip */}
      <div className="border-b border-t-border bg-t-muted">
        <Container className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4 text-sm">
          <span className={cn("inline-flex w-full items-center gap-2 whitespace-nowrap font-bold uppercase tracking-wide text-t-primary sm:w-auto", RTL_TRACK)}>
            <Building2 className="size-4" aria-hidden="true" /> {t(L.branches, lang)}
          </span>
          {/* full width on phones: squeezed beside the badge, the zones stacked one per line with the badge floating mid-row */}
          <ul className="flex min-w-0 flex-1 basis-full flex-wrap gap-x-4 gap-y-2 sm:basis-0">
            {zones.length ? (
              zones.slice(0, 6).map((z) => (
                <li key={z.id} className="inline-flex items-center gap-1.5 whitespace-nowrap text-t-muted-fg">
                  <MapPin className="size-3.5 text-t-accent" aria-hidden="true" />
                  <bdi className="font-semibold text-t-fg">{t(z.name, ctx.lang)}</bdi>
                  {z.etaMins ? (
                    <span className="text-xs">
                      {z.etaMins} {t(rs.mins, lang)}
                    </span>
                  ) : null}
                </li>
              ))
            ) : (
              <li className="inline-flex items-center gap-1.5 text-t-muted-fg">
                <Timer className="size-3.5 text-t-accent" aria-hidden="true" /> {r.prepTimeMins} {t(rs.mins, lang)}
              </li>
            )}
          </ul>
          {/* today's hours are already in the red top bar (the pill's 24h time also reads reversed in Urdu) */}
          <OpenBadge ctx={ctx} showHours={false} />
        </Container>
      </div>
      {/* icon tiles: the grey hairlines sit inside the container, not across its side padding */}
      {tiles.length ? (
        <div className="border-b border-t-border">
          <Container>
            <ul className={cn("grid gap-px border-x border-t-border bg-t-border", tileCols)}>
              {tiles.map((tile) => (
                <li key={tile.key} className="flex flex-col items-start gap-3 bg-t-bg px-4 py-5 sm:flex-row sm:items-center sm:px-5 sm:py-6">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--t-radius)] bg-t-primary/10 text-t-primary [&_svg]:size-5">{tile.icon}</span>
                  <span className="text-sm font-semibold">{tile.text}</span>
                </li>
              ))}
            </ul>
          </Container>
        </div>
      ) : null}
    </>
  );
}

/* ---------- Deals: equal-height corporate cards ---------- */
function Deals({ ctx }: TemplatePageProps) {
  const d = section(ctx, dealsSection);
  if (!d || !d.items?.length) return null;
  const lang = ctx.lang;
  return (
    <section id="deals" className="scroll-mt-24 py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={lang} />
        <ul className={ROW}>
          {d.items.map((it, i) => (
            <li key={i} className={cn(THIRD, "t-card flex flex-col overflow-hidden")}>
              <div className="relative">
                <Img src={it.image} alt={t(it.title, lang)} className="aspect-[16/9] w-full object-cover" fallback={<Pizza className="size-10 opacity-25" aria-hidden="true" />} />
                <span className="absolute bottom-0 end-0 bg-t-primary px-4 py-2 font-heading text-lg font-extrabold text-t-primary-fg">
                  <bdi>{formatPKR(it.price, { lang })}</bdi>
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                {badgeLabel(it.badge, lang) ? (
                  <span className={cn("self-start bg-t-accent px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-t-accent-fg rtl:text-xs", RTL_TRACK)}>
                    <bdi>{badgeLabel(it.badge, lang)}</bdi>
                  </span>
                ) : null}
                <h3 className="font-heading mt-3 text-xl font-bold rtl:mt-4">{t(it.title, lang)}</h3>
                {/* bottom margin keeps the (Urdu Nastaliq) description off the button in the tallest card */}
                <p className="mb-5 mt-2 text-sm leading-relaxed text-t-muted-fg">{t(it.description, lang)}</p>
                <Link href="/menu" className="t-btn t-btn-primary mt-auto w-full text-sm">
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

/* ---------- Featured menu ----------
 * The shared FeaturedItems block rendered its own "See full menu" twice (a header button, plus a full-width one that the
 * unlayered `.t-btn` also showed on desktop) on top of this section's CTA, ignored the eyebrow, and left 2 items beside
 * an empty third column. The same MenuItemCard is rendered here in centred rows with the section heading and one CTA. */
async function FeaturedMenu({ ctx }: TemplatePageProps) {
  const fm = section(ctx, featuredMenuSection);
  if (!fm) return null;
  const items = await getFeaturedItems(ctx.tenant.id, fm.count || 6);
  if (!items.length) return null;
  const lang = ctx.lang;
  const rc = toRestaurantCtx(ctx);
  return (
    <section id="menu" className="scroll-mt-24 border-y border-t-border bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={fm.eyebrow} title={fm.title} lang={lang} />
        <ul className={ROW}>
          {items.map((item) => (
            <li key={item.id} className={cn(THIRD, "flex [&>*]:w-full [&_.t-card]:bg-t-bg")}>
              <MenuItemCard item={item} ctx={rc} layout="cards" />
            </li>
          ))}
        </ul>
        <div className="mt-10 text-center">
          <CtaButton value={fm.cta} ctx={ctx} className="t-btn t-btn-outline whitespace-nowrap px-6 text-t-primary" icon={<ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />} />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Delivery areas as branch cards ---------- */
async function DeliveryAreas({ ctx }: TemplatePageProps) {
  const d = section(ctx, deliveryAreasSection);
  if (!d) return null;
  const zones = await getDeliveryZones(ctx.tenant.id);
  const lang = ctx.lang;
  const c = ctx.settings.contact;
  const r = ctx.settings.restaurant;
  return (
    <section id="delivery" className="scroll-mt-24 py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={L.ourBranches} title={d.title} subtitle={d.text} lang={lang} />
        {zones.length ? (
          // centred rows (3, or 4 on wide screens) so 4 zones no longer leave an orphan card beside 2 empty columns
          <ul className={ROW}>
            {zones.map((z) => (
              <li key={z.id} className={cn(ZONE, "t-card flex flex-col p-6")}>
                <span className="flex size-11 items-center justify-center rounded-[var(--t-radius)] bg-t-primary text-t-primary-fg">
                  <Building2 className="size-5" aria-hidden="true" />
                </span>
                <h3 className="font-heading mt-4 text-xl font-bold">
                  <bdi>{t(z.name, ctx.lang)}</bdi>
                </h3>
                <dl className="mb-5 mt-4 space-y-2 text-sm">
                  <div className="flex justify-between gap-3 border-b border-t-border pb-2">
                    <dt className="text-t-muted-fg">{t(ui.deliveryFee, lang)}</dt>
                    <dd className={cn("whitespace-nowrap font-semibold", z.fee === 0 && "text-t-primary")}>{z.fee === 0 ? t(L.freeDelivery, lang) : <bdi>{formatPKR(z.fee, { lang })}</bdi>}</dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-t-border pb-2">
                    <dt className="text-t-muted-fg">{t(rs.minOrder, lang)}</dt>
                    <dd className="whitespace-nowrap font-semibold">{z.minOrder > 0 ? <bdi>{formatPKR(z.minOrder, { lang })}</bdi> : "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-t-muted-fg">{t(rs.eta, lang)}</dt>
                    <dd className="whitespace-nowrap font-semibold">
                      {z.etaMins || r.prepTimeMins} {t(rs.mins, lang)}
                    </dd>
                  </div>
                </dl>
                {c.phone ? (
                  <a href={`tel:${c.phone}`} className="t-btn t-btn-outline mt-auto w-full whitespace-nowrap text-sm text-t-primary">
                    <Phone className="size-4" aria-hidden="true" /> {t(L.callBranch, lang)}
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-center text-sm text-t-muted-fg">
            {t(ui.deliveryFee, lang)} <bdi>{formatPKR(r.defaultDeliveryFee, { lang })}</bdi> · {r.prepTimeMins} {t(rs.mins, lang)}
          </p>
        )}
      </Container>
    </section>
  );
}

/* ---------- Hours ---------- */
async function Hours({ ctx }: TemplatePageProps) {
  const hs = section(ctx, hoursSection);
  if (!hs) return null;
  const lang = ctx.lang;
  const c = ctx.settings.contact;
  const r = ctx.settings.restaurant;
  // zones set their own fees, so the lowest one is the honest "from" price; the default applies without zones
  const zones = await getDeliveryZones(ctx.tenant.id);
  const minFee = zones.length ? Math.min(...zones.map((z) => z.fee)) : r.defaultDeliveryFee;
  return (
    <section id="hours" className="scroll-mt-24 border-y border-t-border bg-t-muted py-16 sm:py-20">
      {/* the two cards carry h3 titles; without a section h2 they were outlined under "We deliver to" */}
      <h2 className="sr-only">{t(hs.title, lang) || t(L.findUs, lang)}</h2>
      <Container className="grid gap-8 lg:grid-cols-2">
        <div className="t-card bg-t-bg p-6 sm:p-8">
          <HoursTable ctx={ctx} title={t(hs.title, lang)} />
        </div>
        {/* the table beside it already shows the open/closed pill and the times, so this card carries the branch contact
            and delivery facts instead of a second pill above a large empty gap */}
        <div className="t-card flex flex-col items-start gap-4 bg-t-bg p-6 sm:p-8">
          <h3 className="font-heading text-xl font-bold">{t(L.findUs, lang)}</h3>
          {c.address ? (
            <p className="flex items-start gap-2 text-sm text-t-muted-fg">
              <MapPin className="mt-0.5 size-4 shrink-0 text-t-primary" aria-hidden="true" />
              <bdi>{sitePlace(ctx).full}</bdi>
            </p>
          ) : null}
          {c.phone ? (
            <a href={`tel:${c.phone}`} dir="ltr" className="font-heading inline-flex items-center gap-2 text-2xl font-extrabold text-t-primary">
              <Phone className="size-5" aria-hidden="true" /> {formatPhone(c.phone)}
            </a>
          ) : null}
          {c.whatsapp ? (
            <a href={whatsappLink(c.whatsapp)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-t-fg hover:text-t-primary">
              <MessageCircle className="size-4 text-t-primary" aria-hidden="true" /> {t(ui.whatsapp, lang)} <bdi dir="ltr">{formatPhone(c.whatsapp)}</bdi>
            </a>
          ) : null}
          <dl className="grid w-full grid-cols-2 gap-px overflow-hidden rounded-[var(--t-radius)] border border-t-border bg-t-border text-sm">
            <div className="bg-t-muted px-3 py-3 sm:px-4">
              <dt className="text-t-muted-fg">{t(ui.deliveryFee, lang)}</dt>
              <dd className="mt-0.5 font-bold">{minFee === 0 ? t(L.freeDelivery, lang) : zones.length > 1 ? fromPrice(t(L.from, lang), formatPKR(minFee, { lang })) : <bdi>{formatPKR(minFee, { lang })}</bdi>}</dd>
            </div>
            <div className="bg-t-muted px-3 py-3 sm:px-4">
              <dt className="text-t-muted-fg">{t(L.prep, lang)}</dt>
              <dd className="mt-0.5 font-bold">
                {r.prepTimeMins} {t(rs.mins, lang)}
              </dd>
            </div>
          </dl>
          <Link href="/menu" className="t-btn t-btn-primary mt-auto whitespace-nowrap px-6">
            {t(ui.orderNow, lang)} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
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
        deals: () => <Deals ctx={ctx} />,
        featuredMenu: () => <FeaturedMenu ctx={ctx} />,
        process: () => <ProcessBlock ctx={ctx} variant="steps" />,
        about: () => <AboutBlock ctx={ctx} variant="split" className="scroll-mt-24 border-y border-t-border bg-t-muted" />,
        gallery: () => <GalleryBlock ctx={ctx} variant="grid" columns={4} />,
        deliveryAreas: () => <DeliveryAreas ctx={ctx} />,
        hours: () => <Hours ctx={ctx} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="grid" columns={3} className={TESTIMONIAL_ROWS} />,
        faq: () => <FaqBlock ctx={ctx} variant="two-column" className="border-y border-t-border bg-t-muted" />,
        cta: () => <CtaBlock ctx={ctx} variant="split" />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
