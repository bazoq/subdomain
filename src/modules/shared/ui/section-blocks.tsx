import * as React from "react";
import type { SectionDefinition, SiteContext } from "@/templates/types";
import { aboutSection, brandsSection, ctaSection, featuresSection, processSection, promoSection, statsSection } from "@/templates/shared/sections";
import { Container, CtaButton, Icon, Img, RichText, SectionHeading } from "@/templates/ui";
import { t, ui } from "@/lib/i18n";
import { DEFAULT_THEME, safeHex } from "@/templates/theme";
import { cn } from "@/lib/utils";
import type { AboutData, BrandsData, CtaData, FeaturesData, ProcessData, PromoData, StatsData } from "@/modules/shared/ui/section-types";

/**
 * Section data for `def` typed as `T`, or null when the section is disabled/missing.
 * When `override` is given the block always renders (defaults merged with the override).
 */
export function sectionData<T extends object>(ctx: SiteContext, def: SectionDefinition, override?: Partial<T>): T | null {
  const s = ctx.sections[def.key];
  if (!s || !s.enabled) return override ? ({ ...(def.defaults as object), ...override } as T) : null;
  return { ...(s.data as T), ...(override ?? {}) };
}

/* ---------------- theme contrast helpers ---------------- */
type ThemeColor = "primary" | "secondary" | "accent" | "dark" | "primaryFg" | "accentFg" | "bg";

/** Effective theme colour (tenant branding override > template theme > default), as a validated hex. */
export function themeColor(ctx: SiteContext, key: ThemeColor): string {
  const theme = ctx.template?.theme ?? DEFAULT_THEME;
  if (key === "dark") return safeHex(theme.dark) ?? DEFAULT_THEME.dark!;
  if (key === "primaryFg" || key === "accentFg" || key === "bg") return safeHex(theme.colors[key]) ?? DEFAULT_THEME.colors[key];
  const brand = ctx.settings?.branding;
  const override = key === "primary" ? brand?.primaryColor : key === "secondary" ? brand?.secondaryColor : brand?.accentColor;
  return safeHex(override) ?? safeHex(theme.colors[key]) ?? DEFAULT_THEME.colors[key];
}

export function luminance(hex: string): number {
  let h = hex.replace("#", "");
  if (h.length <= 4) h = h.slice(0, 3).split("").map((c) => c + c).join("");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two hex colours. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/**
 * Hover colour for text links on the page background: the primary's AA ink (`text-t-primary-ink`: the primary
 * itself when it reaches 4.5:1, a deeper or lighter shade otherwise, and the dark-band ink on dark surfaces; the
 * raw primary was 4.3:1 for gym-01's #dc2626 on #121212), or (for light primaries such as yellow or lime, under 3:1
 * on the background) the primary half-mixed with the text colour so the hovered text stays readable.
 * Pass the `group-hover:` form with `group`.
 */
export function primaryHoverText(ctx: SiteContext, group = false): string {
  const readable = contrast(themeColor(ctx, "primary"), themeColor(ctx, "bg")) >= 3;
  if (group) return readable ? "group-hover:text-t-primary-ink" : "group-hover:text-[color-mix(in_srgb,var(--t-primary),var(--t-fg))]";
  return readable ? "hover:text-t-primary-ink" : "hover:text-[color-mix(in_srgb,var(--t-primary),var(--t-fg))]";
}

/**
 * Wash under the PromoStrip coupon code. On the strip's own accent band it moves *away* from the band's text colour
 * (black under light text, white under dark text), so the code keeps at least the contrast of the band text: the old
 * white wash under white text was 3.42:1 on blades-02's ochre (#a16207, 4.9:1 bare). A caller that restyles the band
 * (`bg-…` in its className: a dark, muted or secondary band) keeps the old white wash its own colours were checked with.
 */
export function promoChipWash(ctx: SiteContext, className?: string): string {
  if (/(?:^|\s)(?:[\w-]+:)*bg-/.test(className ?? "")) return "bg-white/20";
  return luminance(themeColor(ctx, "accentFg")) > 0.18 ? "bg-black/20" : "bg-white/30";
}

type Common = { ctx: SiteContext; className?: string; light?: boolean; id?: string; bare?: boolean };

/**
 * Icon discs and step markers: a circle on rounded themes, a square on square-corner ones (`--t-radius: 0px` →
 * 0 × 1000 = 0). Any non-zero radius × 1000 overshoots, which the browser clamps to a full circle.
 */
const DISC = "rounded-[calc(var(--t-radius,9999px)*1000)]";
/**
 * `shadow-lg` whose offsets and blur scale with `min(--t-radius, 1px)`: the usual shadow on rounded themes, none on
 * square-corner (flat print / editorial) themes, where a floating photo clashed with the flat frames.
 */
const PHOTO_SHADOW =
  "shadow-[0_calc(min(var(--t-radius),1px)*10)_calc(min(var(--t-radius),1px)*15)_calc(min(var(--t-radius),1px)*-3)_rgb(0_0_0/0.1),0_calc(min(var(--t-radius),1px)*4)_calc(min(var(--t-radius),1px)*6)_calc(min(var(--t-radius),1px)*-4)_rgb(0_0_0/0.1)]";

/* ---------------- Stat values ---------------- */
/** Common English units typed after a stat number ("15 yrs", "24 hr", "12,000 sq ft") and their Urdu words. */
const STAT_UNITS_UR: [RegExp, string][] = [
  [/^(?:yrs?|years?)\.?$/i, "سال"],
  [/^(?:hrs?|hours?)\.?$/i, "گھنٹے"],
  [/^(?:mins?|minutes?)\.?$/i, "منٹ"],
  [/^days?$/i, "دن"],
  [/^(?:sq\.?\s*ft|sqft|square\s+feet)\.?$/i, "مربع فٹ"],
  [/^(?:sq\.?\s*yds?|square\s+yards?)\.?$/i, "مربع گز"],
  [/^cities$/i, "شہر"],
];

/**
 * A stat value (`StatsData` item `value`): localized `{ en, ur }` (the admin field), or a plain string (older rows,
 * pack defaults), read with `t()`. Latin runs ("10,000+", "1M+") are isolated LTR so Urdu does not show "+10,000".
 * On Urdu pages a Latin number followed by a common English unit ("15 yrs", "12,000 sq ft": a legacy string or an
 * empty Urdu side) is shown as the LTR number plus the Urdu unit ("15 سال"); a value that is already Urdu is left in
 * the page direction. Exported for templates that draw their own stat tiles, so every stat renders the same way.
 */
export function StatValue({ value, lang, className }: { value: StatsData["items"][number]["value"] | null | undefined; lang: SiteContext["lang"]; className?: string }) {
  const v = t(value, lang).trim();
  if (lang === "ur") {
    if (/[؀-ۿ]/.test(v))
      return (
        <bdi dir="rtl" className={className}>
          {v}
        </bdi>
      );
    const m = /^([\d.,]+\s*[+%kKmM]?\+?)\s*(.+)$/.exec(v);
    const unit = m && STAT_UNITS_UR.find(([re]) => re.test(m[2].trim()))?.[1];
    if (m && unit)
      return (
        <bdi dir="rtl" className={className}>
          <bdi dir="ltr">{m[1].trim()}</bdi> {unit}
        </bdi>
      );
  }
  return (
    <bdi dir="ltr" className={className}>
      {v}
    </bdi>
  );
}

/* ---------------- Stats ---------------- */
/**
 * Row dividers: `divide-x` is already logical (an inline-end border on every item but the last), so it is right in
 * RTL as is (`rtl:divide-x-reverse` double-flipped it onto the outer edge). It only has to be cleared at the end of
 * each grid row (2 per row on phones, 3/4 wider). The row-end resets are wrapped in `:where()` so templates that draw
 * their own dividers (`[&_dl>div]:border-…`) still win.
 * Values: see StatValue (LTR-isolated numbers; "25 yrs" reads "25 سال" in Urdu instead of "yrs 25").
 * `<dt>` comes first in the DOM (valid dl grouping); the value is moved above the label visually with `order`.
 */
export function StatsBlock({ ctx, variant = "row", className, light, id = "stats", bare, data }: Common & { variant?: "row" | "cards"; data?: Partial<StatsData> }) {
  const d = sectionData<StatsData>(ctx, statsSection, data);
  if (!d || !d.items.length) return null;
  const wide = d.items.length >= 4;
  const rowDividers =
    variant === "row" &&
    cn(
      "divide-x",
      light ? "divide-white/10" : "divide-t-border",
      wide ? "max-lg:[&>:where(:nth-child(2n))]:border-e-0 lg:[&>:where(:nth-child(4n))]:border-e-0" : "max-sm:[&>:where(:nth-child(2n))]:border-e-0 sm:[&>:where(:nth-child(3n))]:border-e-0",
    );
  // On the dark band the value is accent-coloured, unless the accent is too close to the band (e.g. a black accent).
  const dark = themeColor(ctx, "dark");
  const valueColor = !light
    ? "text-t-primary"
    : contrast(themeColor(ctx, "accent"), dark) >= 3
      ? "text-t-accent"
      : contrast(themeColor(ctx, "primary"), dark) >= 3
        ? "text-t-primary"
        : "text-t-dark-fg";
  const body = (
    <dl className={cn("grid gap-6", wide ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2 sm:grid-cols-3", rowDividers)}>
      {d.items.map((it, i) => (
        <div key={i} className={cn("flex flex-col text-center", variant === "cards" && cn("t-card p-6", light && "border-white/10 bg-white/5"))}>
          <dt className={cn("mt-1 text-sm", light ? "text-t-dark-fg/70" : "text-t-muted-fg")}>{t(it.label, ctx.lang)}</dt>
          <dd className={cn("font-heading -order-1 text-3xl font-extrabold tracking-tight sm:text-4xl", valueColor)}>
            <StatValue value={it.value} lang={ctx.lang} />
          </dd>
        </div>
      ))}
    </dl>
  );
  if (bare) return <div className={className}>{body}</div>;
  return (
    <section id={id} className={cn("py-12 sm:py-16", light ? "bg-t-dark text-t-dark-fg" : "bg-t-muted", className)}>
      <Container>{body}</Container>
    </section>
  );
}

/* ---------------- Features ---------------- */
export function FeaturesBlock({
  ctx,
  variant = "grid",
  columns = 4,
  className,
  light,
  id = "features",
  bare,
  data,
}: Common & { variant?: "grid" | "list" | "alternating"; columns?: 2 | 3 | 4; data?: Partial<FeaturesData> }) {
  const d = sectionData<FeaturesData>(ctx, featuresSection, data);
  if (!d || !d.items.length) return null;
  const iconCls = cn("flex size-12 shrink-0 items-center justify-center rounded-[var(--t-radius)] [&_svg]:size-6", light ? "bg-white/10 text-t-accent" : "bg-t-primary/10 text-t-primary");
  let body: React.ReactNode;
  if (variant === "list") {
    // One narrow column in a centred box left half the band empty with short items: an even count of 4+ is
    // laid out 2 per row from md up (odd counts stay one column, which would otherwise leave an orphan).
    const twoCol = d.items.length >= 4 && d.items.length % 2 === 0;
    body = (
      <ul className={cn("mx-auto grid gap-6", twoCol ? "max-w-4xl md:grid-cols-2 md:gap-x-12 md:gap-y-8" : "max-w-3xl")}>
        {d.items.map((it, i) => (
          <li key={i} className="flex gap-4">
            <span className={iconCls}>
              <Icon name={it.icon} />
            </span>
            <div className="min-w-0">
              <h3 className="font-heading text-lg font-bold">{t(it.title, ctx.lang)}</h3>
              <p className={cn("mt-1 text-sm rtl:leading-[2.2]", light ? "text-t-dark-fg/70" : "text-t-muted-fg")}>{t(it.text, ctx.lang)}</p>
            </div>
          </li>
        ))}
      </ul>
    );
  } else if (variant === "alternating") {
    body = (
      // full-width cards left most of each card empty on desktop: a centred reading-width list
      <ol className="mx-auto max-w-3xl space-y-6">
        {d.items.map((it, i) => (
          <li key={i} className={cn("t-card flex flex-col gap-5 p-6 sm:items-center", i % 2 ? "sm:flex-row-reverse" : "sm:flex-row", light && "border-white/10 bg-white/5")}>
            <span className={cn(iconCls, "size-16 [&_svg]:size-8")}>
              <Icon name={it.icon} />
            </span>
            <div className={cn("flex-1", i % 2 ? "sm:text-end" : "")}>
              <h3 className="font-heading text-xl font-bold">{t(it.title, ctx.lang)}</h3>
              <p className={cn("mt-1 rtl:leading-[2.2]", light ? "text-t-dark-fg/70" : "text-t-muted-fg")}>{t(it.text, ctx.lang)}</p>
            </div>
          </li>
        ))}
      </ol>
    );
  } else {
    // 4 columns from lg (1024) gave ~220px cards, cramped for Nastaliq: Urdu waits for xl (2x2 at lg).
    const cols =
      columns === 2 ? "sm:grid-cols-2" : columns === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : ctx.lang === "ur" ? "sm:grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-4";
    // Phones: an even number of short cards (e.g. 4 one-line reasons) made a long, mostly empty single-column
    // stack. They go 2 per row from 360px with tighter padding; longer copy keeps the single column. Not in Urdu:
    // in ~140px Nastaliq columns the titles wrapped and the descriptions ran 3-4 lines.
    const compact =
      ctx.lang !== "ur" && d.items.length % 2 === 0 && d.items.every((it) => t(it.title, ctx.lang).length <= 24 && t(it.text, ctx.lang).length <= 70);
    body = (
      <ul className={cn("grid gap-6", compact && "min-[360px]:max-sm:grid-cols-2 min-[360px]:max-sm:gap-3", cols)}>
        {d.items.map((it, i) => (
          <li key={i} className={cn("t-card p-6", compact && "min-[360px]:max-sm:p-4 min-[360px]:max-sm:[&_h3]:text-base", light && "border-white/10 bg-white/5")}>
            <span className={iconCls}>
              <Icon name={it.icon} />
            </span>
            <h3 className="font-heading mt-4 text-lg font-bold">{t(it.title, ctx.lang)}</h3>
            <p className={cn("mt-2 text-sm rtl:leading-[2.2]", light ? "text-t-dark-fg/70" : "text-t-muted-fg")}>{t(it.text, ctx.lang)}</p>
          </li>
        ))}
      </ul>
    );
  }
  if (bare) return <div className={className}>{body}</div>;
  return (
    <section id={id} className={cn("py-16 sm:py-20", light && "bg-t-dark text-t-dark-fg", className)}>
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={ctx.lang} light={light} />
        {body}
      </Container>
    </section>
  );
}

/* ---------------- Process / how it works ---------------- */
export function ProcessBlock({ ctx, variant = "steps", className, light, id = "process", bare, data }: Common & { variant?: "steps" | "timeline"; data?: Partial<ProcessData> }) {
  const d = sectionData<ProcessData>(ctx, processSection, data);
  if (!d || !d.steps.length) return null;
  const ur = ctx.lang === "ur";
  // Timeline: the line is drawn per step (marker to next marker) so it ends at the last marker instead of running
  // down past the last step's text. Its colour is the ol's border colour (inherited), so `[&_ol]:border-…` still
  // recolours it. The marker is centred on the line, and the list is inset by half a marker so the markers stay
  // inside the container gutter on phones. From sm the list shrinks to its content (w-fit, at most 42rem) and is
  // centred under the centred heading: a start-aligned 42rem box left the end half of the band empty with short
  // steps. There the start padding also takes in the marker (which otherwise hangs ~1.125rem outside the box), so
  // the visible group of markers + text is what gets centred.
  const body =
    variant === "timeline" ? (
      <ol className="relative ms-[1.125rem] max-w-2xl space-y-8 border-t-primary/30 ps-[calc(2rem+2px)] sm:mx-auto sm:w-fit sm:ps-[calc(3.125rem+1px)]">
        {d.steps.map((s, i) => (
          <li
            key={i}
            className="relative [border-color:inherit] after:absolute after:-start-[calc(2rem+2px)] after:top-9 after:-bottom-8 after:border-s-2 after:[border-color:inherit] last:after:hidden"
          >
            <span className={cn("absolute -start-[calc(3.125rem+1px)] top-0 flex size-9 items-center justify-center bg-t-primary text-sm font-bold text-t-primary-fg ring-4 ring-t-bg", DISC)}>{i + 1}</span>
            <h3 className="font-heading flex items-center gap-2 text-lg font-bold">
              <Icon name={s.icon} className="size-5 text-t-primary" /> {t(s.title, ctx.lang)}
            </h3>
            <p className={cn("mt-1 text-sm", light ? "text-t-dark-fg/70" : "text-t-muted-fg")}>{t(s.text, ctx.lang)}</p>
          </li>
        ))}
      </ol>
    ) : (
      <ol className={cn("grid gap-8", d.steps.length >= 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3")}>
        {d.steps.map((s, i) => (
          <li key={i} className="relative text-center">
            <span className={cn("mx-auto flex size-16 items-center justify-center [&_svg]:size-7", DISC, light ? "bg-white/10 text-t-accent" : "bg-t-primary/10 text-t-primary")}>
              <Icon name={s.icon} />
            </span>
            {/* Nastaliq needs a taller line and no letter-spacing, or "مرحلہ N" sits on the title below */}
            <span className={cn("mt-4 block font-bold text-t-primary", ur ? "text-sm leading-loose" : "text-xs uppercase tracking-[0.2em]")}>{ur ? `مرحلہ ${i + 1}` : `Step ${i + 1}`}</span>
            <h3 className={cn("font-heading text-lg font-bold", ur ? "mt-3" : "mt-1")}>{t(s.title, ctx.lang)}</h3>
            <p className={cn("mt-2 text-sm", light ? "text-t-dark-fg/70" : "text-t-muted-fg")}>{t(s.text, ctx.lang)}</p>
          </li>
        ))}
      </ol>
    );
  if (bare) return <div className={className}>{body}</div>;
  return (
    <section id={id} className={cn("py-16 sm:py-20", light && "bg-t-dark text-t-dark-fg", className)}>
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} light={light} />
        {body}
      </Container>
    </section>
  );
}

/* ---------------- CTA ---------------- */
/**
 * Default wash over the CTA photo: the theme's dark surface tinted with a little primary, at 78%. The old neutral
 * `bg-black/60` read as a flat grey band on inner pages (which cannot pass their own overlay). Tinted dark keeps
 * white text above AA on a white photo (about 6:1) for any primary, including yellow.
 */
const CTA_OVERLAY = "bg-[color-mix(in_srgb,color-mix(in_srgb,var(--t-dark)_82%,var(--t-primary))_78%,transparent)]";
/** A light primary (yellow, lime) mixed into the dark wash reads as an olive/khaki band: plain dark wash instead. */
const CTA_OVERLAY_PLAIN = "bg-[color-mix(in_srgb,var(--t-dark)_78%,transparent)]";
/**
 * `t-cta-title`: a stable hook for the CTA heading (like SectionHeading's `t-section-title`), so templates restyle
 * it without `[&_h2]`. A separate name because some templates resize every `.t-section-title` on the page
 * (kitchen-02), which would shrink the closing band's larger heading.
 */
const CTA_TITLE = "t-cta-title font-heading font-bold";

/** HSL saturation (0–1) of a hex colour: separates neutral greys/whites from brand hues. */
function saturation(hex: string): number {
  let h = hex.replace("#", "");
  if (h.length <= 4) h = h.slice(0, 3).split("").map((c) => c + c).join("");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  return max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
}

/** Width of `.t-container` content (max 80rem, padding 1rem / 1.5rem from sm / 2rem from lg), as an image `sizes`. */
const CONTAINER_SIZES = "(min-width: 1280px) 1216px, (min-width: 1024px) calc(100vw - 64px), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)";

export function CtaBlock({
  ctx,
  variant = "banner",
  className,
  id = "cta",
  bare,
  data,
  buttonClassName,
  overlayClassName,
}: Omit<Common, "light"> & {
  variant?: "banner" | "card" | "split";
  data?: Partial<CtaData>;
  /** button classes (default: accent button; primary over a photo when the accent is too dark for the overlay) */
  buttonClassName?: string;
  /** wash over the background photo, e.g. "bg-t-secondary/80" or a gradient */
  overlayClassName?: string;
}) {
  const d = sectionData<CtaData>(ctx, ctaSection, data);
  if (!d) return null;
  const overlay = overlayClassName ?? (luminance(themeColor(ctx, "primary")) > 0.4 ? CTA_OVERLAY_PLAIN : CTA_OVERLAY);
  const title = t(d.title, ctx.lang);
  const text = t(d.text, ctx.lang);
  if (!title && !text) return null;
  // A photo that fails to load (dead URL, CDN timeout) is replaced by an empty, transparent box, so the dark band
  // under the wash shows instead of the browser's broken-image glyph (the card and split boxes get `bg-t-dark` too).
  const bg = d.image ? (
    <>
      <Img src={d.image} alt="" sizes={variant === "banner" ? "100vw" : CONTAINER_SIZES} className="absolute inset-0 h-full w-full bg-transparent object-cover" fallback={false} />
      <div className={cn("absolute inset-0", overlay)} />
    </>
  ) : null;
  // Over the darkened photo a dark accent (e.g. black) disappears, and a neutral near-white accent (e.g. stone on a
  // black-and-gold theme) shows as an off-brand white button: use the primary colour when it is a real brand hue
  // that stands out on the wash.
  const [accent, primary] = [themeColor(ctx, "accent"), themeColor(ctx, "primary")];
  const accentLost =
    !!d.image &&
    ((contrast(accent, "#000000") < 3 && contrast(primary, "#000000") > contrast(accent, "#000000")) ||
      (saturation(accent) < 0.15 && contrast(accent, "#ffffff") < 1.5 && saturation(primary) >= 0.3 && contrast(primary, "#000000") >= 3));
  const btn = <CtaButton value={d.cta} ctx={ctx} className={buttonClassName ?? cn("t-btn", accentLost ? "t-btn-primary" : "t-btn-accent")} />;
  let body: React.ReactNode;
  if (variant === "card") {
    body = (
      <div className={cn("relative overflow-hidden rounded-[var(--t-radius)] p-8 text-center sm:p-12", d.image ? "bg-t-dark text-white" : "bg-t-primary text-t-primary-fg")}>
        {bg}
        <div className="relative">
          <h2 className={cn(CTA_TITLE, "text-2xl sm:text-3xl")}>{title}</h2>
          {text ? <p className="mx-auto mt-3 max-w-xl opacity-85 rtl:leading-[2.2]">{text}</p> : null}
          <div className="mt-6">{btn}</div>
        </div>
      </div>
    );
  } else if (variant === "split") {
    body = (
      <div className={cn("relative flex flex-col items-start gap-6 overflow-hidden rounded-[var(--t-radius)] p-8 sm:flex-row sm:items-center sm:justify-between sm:p-10", d.image ? "bg-t-dark text-white" : "bg-t-secondary text-t-secondary-fg")}>
        {bg}
        <div className="relative">
          <h2 className={cn(CTA_TITLE, "text-2xl sm:text-3xl")}>{title}</h2>
          {text ? <p className="mt-2 max-w-xl opacity-85 rtl:leading-[2.2]">{text}</p> : null}
        </div>
        <div className="relative shrink-0">{btn}</div>
      </div>
    );
  } else {
    return (
      <section id={id} className={cn("relative overflow-hidden py-16 text-center sm:py-20", d.image ? "bg-t-dark text-white" : "bg-t-primary text-t-primary-fg", className)}>
        {bg}
        <Container className="relative">
          <h2 className={cn(CTA_TITLE, "text-3xl sm:text-4xl")}>{title}</h2>
          {text ? <p className="mx-auto mt-4 max-w-2xl text-lg opacity-85 rtl:leading-[2.2]">{text}</p> : null}
          <div className="mt-8">{btn}</div>
        </Container>
      </section>
    );
  }
  if (bare) return <div className={className}>{body}</div>;
  return (
    <section id={id} className={cn("py-12 sm:py-16", className)}>
      <Container>{body}</Container>
    </section>
  );
}

/* ---------------- About ---------------- */
export function AboutBlock({ ctx, variant = "split", className, light, id = "about", bare, data }: Common & { variant?: "split" | "centered" | "image-left"; data?: Partial<AboutData> }) {
  const d = sectionData<AboutData>(ctx, aboutSection, data);
  if (!d) return null;
  // 3 highlights in 2 columns left a half row: use 3 columns for exactly 3. Next to the image (split/image-left
  // from lg) the text column is only ~460-600px, so 3 cells of ~145-190px wrapped "Genuine medicines only" and most
  // Urdu items: there it is 2 columns (the odd last one spans the row), and 3 again from xl only when every item is
  // short English.
  const hl = d.highlights ?? [];
  const shortHl = ctx.lang !== "ur" && hl.every((h) => t(h.text, ctx.lang).length <= 16);
  const hlCols =
    hl.length !== 3
      ? "sm:grid-cols-2"
      : variant === "centered"
        ? "sm:grid-cols-3"
        : cn("sm:grid-cols-3 lg:grid-cols-2 lg:[&>li:last-child]:col-span-2", shortHl && "xl:grid-cols-3 xl:[&>li:last-child]:col-span-1");
  const highlights = hl.length ? (
    <ul className={cn("mt-6 grid gap-3", hlCols)}>
      {hl.map((h, i) => (
        <li key={i} className={cn("flex items-center gap-3 text-sm font-medium", ctx.lang === "ur" && "leading-loose")}>
          <span className={cn("flex size-9 shrink-0 items-center justify-center [&_svg]:size-4", DISC, light ? "bg-white/10 text-t-accent" : "bg-t-primary/10 text-t-primary")}>
            <Icon name={h.icon} />
          </span>
          {t(h.text, ctx.lang)}
        </li>
      ))}
    </ul>
  ) : null;
  const textCol = (
    <div>
      <SectionHeading eyebrow={d.eyebrow} title={d.title} align={variant === "centered" ? "center" : "left"} lang={ctx.lang} light={light} className="mb-4" />
      <RichText value={d.body} lang={ctx.lang} className={cn(light ? "text-t-dark-fg/80" : "text-t-muted-fg", variant === "centered" && "mx-auto max-w-2xl")} />
      {highlights}
      <div className={cn("mt-8", variant === "centered" && "text-center")}>
        <CtaButton value={d.cta} ctx={ctx} />
      </div>
    </div>
  );
  // centred: max-w-3xl column; split / image-left: half of the lg two-column grid (gap-10), full width below lg
  const imageSizes =
    variant === "centered"
      ? "(min-width: 832px) 768px, (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)"
      : "(min-width: 1280px) 588px, (min-width: 1024px) calc(50vw - 52px), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)";
  const image = d.image ? <Img src={d.image} alt="" sizes={imageSizes} className={cn("aspect-[4/3] w-full rounded-[var(--t-radius)] object-cover md:max-lg:aspect-video", PHOTO_SHADOW)} /> : null;
  const body =
    variant === "centered" ? (
      <div className="mx-auto max-w-3xl text-center">
        {image ? <div className="mb-10">{image}</div> : null}
        {textCol}
      </div>
    ) : (
      <div className="grid items-center gap-10 lg:grid-cols-2">
        {variant === "image-left" ? (
          <>
            {image ?? <div />}
            {textCol}
          </>
        ) : (
          <>
            {textCol}
            {image}
          </>
        )}
      </div>
    );
  if (bare) return <div className={className}>{body}</div>;
  return (
    <section id={id} className={cn("py-16 sm:py-20", light && "bg-t-dark text-t-dark-fg", className)}>
      <Container>{body}</Container>
    </section>
  );
}

/* ---------------- Brands marquee ---------------- */
export function BrandsMarquee({ ctx, className, light, id = "brands", bare, data, speed }: Common & { data?: Partial<BrandsData>; speed?: "slow" | "normal" }) {
  const d = sectionData<BrandsData>(ctx, brandsSection, data);
  if (!d || !d.logos.length) return null;
  const logos = [...d.logos, ...d.logos];
  // The scroller is always laid out LTR: `.t-marquee` slides the w-max track left by half its width, and in an RTL
  // box the track starts at the right edge, so it slid out of view (an empty strip in Urdu). `relative` keeps the
  // absolutely positioned sr-only list inside the box. Logos sit in fixed 8rem boxes; text-only names keep at
  // least that width (so the loop stays as long as before) but grow on one line instead of wrapping.
  const body = (
    <div dir="ltr" className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
      <ul className={cn("t-marquee flex w-max items-center gap-12", speed === "slow" && "[animation-duration:60s]")} aria-hidden="true">
        {logos.map((l, i) => (
          <li key={i} className={cn("flex h-12 items-center justify-center", l.image ? "w-32" : "min-w-32 whitespace-nowrap")}>
            {l.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={l.image} alt={l.name} className={cn("max-h-12 max-w-full object-contain opacity-70 transition hover:opacity-100", light && "brightness-0 invert")} loading="lazy" />
            ) : (
              <span dir="auto" className={cn("font-heading text-lg font-bold", light ? "text-t-dark-fg/70" : "text-t-muted-fg")}>
                {l.name}
              </span>
            )}
          </li>
        ))}
      </ul>
      <ul className="sr-only" dir={ctx.lang === "ur" ? "rtl" : undefined}>
        {d.logos.map((l, i) => (
          <li key={i}>{l.name}</li>
        ))}
      </ul>
    </div>
  );
  if (bare) return <div className={className}>{body}</div>;
  const title = t(d.title, ctx.lang);
  return (
    <section id={id} className={cn("border-y py-10", light ? "border-white/10 bg-t-dark text-t-dark-fg" : "border-t-border bg-t-card", className)}>
      <Container>
        {title ? <p className={cn("mb-6 text-center text-xs font-bold uppercase tracking-[0.2em]", light ? "text-t-dark-fg/60" : "text-t-muted-fg")}>{title}</p> : null}
        {body}
      </Container>
    </section>
  );
}

/* ---------------- Promo strip ---------------- */
export function PromoStrip({ ctx, className, id = "promo", data }: Omit<Common, "light" | "bare"> & { data?: Partial<PromoData> }) {
  const d = sectionData<PromoData>(ctx, promoSection, data);
  if (!d) return null;
  const text = t(d.text, ctx.lang);
  if (!text) return null;
  return (
    <section id={id} className={cn("bg-t-accent text-t-accent-fg", className)} style={d.bg ? { backgroundColor: d.bg } : undefined}>
      {/* phones: everything on one row when it fits (short Urdu offers); a longer text takes the first row and the
          code + link wrap together, centred, onto the second (never 3 stacked lines) */}
      <Container className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 py-3 text-center sm:flex-nowrap sm:gap-x-5">
        <p className="text-sm font-semibold [unicode-bidi:plaintext] sm:text-base">{text}</p>
        {d.code ? (
          <span className={cn("rounded-[var(--t-radius)] border border-current/30 px-3 py-1 font-mono text-sm font-bold tracking-wider", promoChipWash(ctx, className))}>
            {/* aria-label is ignored on a generic span; a localized visually-hidden prefix is announced reliably */}
            <span className="sr-only">{t(ui.couponCode, ctx.lang)}: </span>
            {d.code}
          </span>
        ) : null}
        <CtaButton value={d.cta} ctx={ctx} className="text-sm font-bold underline underline-offset-4 hover:no-underline" />
      </Container>
    </section>
  );
}
