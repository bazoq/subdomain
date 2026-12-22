import * as React from "react";
import type { SiteContext } from "@/templates/types";
import { Container, Img } from "@/templates/ui";
import { cn } from "@/lib/utils";
import { Breadcrumbs, type Crumb } from "@/modules/shared/ui/breadcrumbs";
import { contrast, luminance, themeColor } from "@/modules/shared/ui/section-blocks";

/**
 * Gradient stops for the "gradient" band. They stay within the primary hue (a slightly deeper shade at the far
 * corner) so text-t-primary-fg keeps its contrast on every theme. When a light foreground sits on a bright primary
 * under 4.5:1 (white on bright red or coral), the whole band is darkened just enough for AA small text (the
 * breadcrumb and subtitle), rounded down to 5% steps so only a few distinct class strings exist.
 */
function gradientClass(ctx: SiteContext): string {
  const primary = themeColor(ctx, "primary");
  const fg = themeColor(ctx, "primaryFg");
  const base = "bg-gradient-to-br from-t-primary via-t-primary to-[color-mix(in_srgb,var(--t-primary)_82%,black)]";
  if (luminance(fg) < 0.5 || contrast(primary, fg) >= 4.5) return base;
  // Mixing with black scales the luminance by about p^2.3; the band needs luminance <= (L(fg)+0.05)/4.5 - 0.05.
  const target = (luminance(fg) + 0.05) / 4.5 - 0.05;
  const p = Math.min(95, Math.max(50, Math.floor((Math.pow(target / luminance(primary), 1 / 2.3) * 100) / 5) * 5));
  const deep = Math.round(p * 0.82);
  return `bg-gradient-to-br from-[color-mix(in_srgb,var(--t-primary)_${p}%,black)] via-[color-mix(in_srgb,var(--t-primary)_${p}%,black)] to-[color-mix(in_srgb,var(--t-primary)_${deep}%,black)]`;
}

/* Tailwind only generates classes it finds as literal text, so the darkened stops are listed here once. */
// prettier-ignore
export const PAGE_HERO_SAFELIST = [
  "from-[color-mix(in_srgb,var(--t-primary)_95%,black)] via-[color-mix(in_srgb,var(--t-primary)_95%,black)] to-[color-mix(in_srgb,var(--t-primary)_78%,black)]",
  "from-[color-mix(in_srgb,var(--t-primary)_90%,black)] via-[color-mix(in_srgb,var(--t-primary)_90%,black)] to-[color-mix(in_srgb,var(--t-primary)_74%,black)]",
  "from-[color-mix(in_srgb,var(--t-primary)_85%,black)] via-[color-mix(in_srgb,var(--t-primary)_85%,black)] to-[color-mix(in_srgb,var(--t-primary)_70%,black)]",
  "from-[color-mix(in_srgb,var(--t-primary)_80%,black)] via-[color-mix(in_srgb,var(--t-primary)_80%,black)] to-[color-mix(in_srgb,var(--t-primary)_66%,black)]",
  "from-[color-mix(in_srgb,var(--t-primary)_75%,black)] via-[color-mix(in_srgb,var(--t-primary)_75%,black)] to-[color-mix(in_srgb,var(--t-primary)_62%,black)]",
  "from-[color-mix(in_srgb,var(--t-primary)_70%,black)] via-[color-mix(in_srgb,var(--t-primary)_70%,black)] to-[color-mix(in_srgb,var(--t-primary)_57%,black)]",
  "from-[color-mix(in_srgb,var(--t-primary)_65%,black)] via-[color-mix(in_srgb,var(--t-primary)_65%,black)] to-[color-mix(in_srgb,var(--t-primary)_53%,black)]",
  "from-[color-mix(in_srgb,var(--t-primary)_60%,black)] via-[color-mix(in_srgb,var(--t-primary)_60%,black)] to-[color-mix(in_srgb,var(--t-primary)_49%,black)]",
  "from-[color-mix(in_srgb,var(--t-primary)_55%,black)] via-[color-mix(in_srgb,var(--t-primary)_55%,black)] to-[color-mix(in_srgb,var(--t-primary)_45%,black)]",
  "from-[color-mix(in_srgb,var(--t-primary)_50%,black)] via-[color-mix(in_srgb,var(--t-primary)_50%,black)] to-[color-mix(in_srgb,var(--t-primary)_41%,black)]",
] as const;

/**
 * Template-level opt-ins, set on an ancestor (e.g. the template's Layout wrapper), since the shared inner pages pick
 * the variant and a template cannot pass props to them:
 *  - `data-page-hero="dark"`: "gradient" heroes become the theme's dark surface with a gold (primary) title and a
 *    primary hairline (dark-gold templates).
 *  - `data-page-hero="muted"`: "gradient" heroes become the quiet muted band (as "simple"), for templates whose
 *    floating header is primary-coloured (the band would merge with it), where a full-bleed primary slab is too
 *    heavy, or to match pages that have no band (/jobs, /employers).
 *  - `data-page-hero-gap`: a gap between a floating/rounded header and the band, so the two never read as one block.
 * "image" heroes (a photo) are not changed by the band hooks.
 * The "gradient" band is a `data-surface="primary"` focus surface (globals.css; its darkened color-mix() stops are not
 * recognised by class), so the hooks also set the focus-ring and ink variables of the surface they turn it into.
 */
const DARK_HOOK =
  "in-data-[page-hero=dark]:bg-none in-data-[page-hero=dark]:bg-t-dark in-data-[page-hero=dark]:text-t-dark-fg in-data-[page-hero=dark]:border-b in-data-[page-hero=dark]:border-t-primary/40 in-data-[page-hero=dark]:[&_h1]:text-t-primary in-data-[page-hero=dark]:[&>.blur-3xl]:hidden in-data-[page-hero=dark]:[--t-focus:var(--t-dark-fg)] in-data-[page-hero=dark]:[--t-focus-strong:var(--t-dark-fg)]";
const MUTED_HOOK =
  "in-data-[page-hero=muted]:bg-none in-data-[page-hero=muted]:bg-t-muted in-data-[page-hero=muted]:text-t-fg in-data-[page-hero=muted]:border-b in-data-[page-hero=muted]:border-t-border in-data-[page-hero=muted]:[&>.blur-3xl]:hidden in-data-[page-hero=muted]:[&_nav]:text-t-muted-fg in-data-[page-hero=muted]:[&_[aria-current]]:text-t-fg in-data-[page-hero=muted]:[&_h1+p]:text-t-muted-fg in-data-[page-hero=muted]:[--t-focus:initial] in-data-[page-hero=muted]:[--t-focus-strong:initial] in-data-[page-hero=muted]:[--t-ink:initial] in-data-[page-hero=muted]:[--t-outline:initial]";
const GAP_HOOK = "in-data-[page-hero-gap]:mt-3 sm:in-data-[page-hero-gap]:mt-4";

/** Hero for inner pages (services, team, blog …). */
export function PageHero({
  ctx,
  title,
  subtitle,
  image,
  breadcrumbs,
  variant = "simple",
  align = "left",
  className,
  children,
}: {
  ctx: SiteContext;
  title: string;
  subtitle?: string;
  image?: string;
  breadcrumbs?: Crumb[];
  /**
   * "dark": the theme's dark surface with a primary-coloured title and a primary hairline (dark-gold templates).
   * "muted" is an alias of "simple" (the muted band). Templates switch the shared "gradient" heroes with the data
   * attributes above.
   */
  variant?: "simple" | "muted" | "image" | "gradient" | "dark";
  align?: "left" | "center";
  className?: string;
  children?: React.ReactNode;
}) {
  const v = image ? "image" : variant === "muted" ? "simple" : variant;
  const light = v !== "simple";
  return (
    <section
      data-surface={v === "gradient" ? "primary" : undefined}
      className={cn(
        "relative overflow-hidden",
        GAP_HOOK,
        v === "simple" && "border-b border-t-border bg-t-muted",
        v === "gradient" && cn(gradientClass(ctx), "text-t-primary-fg", DARK_HOOK, MUTED_HOOK),
        v === "dark" && "border-b border-t-primary/40 bg-t-dark text-t-dark-fg",
        v === "image" && "bg-t-dark text-t-dark-fg",
        className,
      )}
    >
      {v === "image" && image ? (
        <>
          {/* The band is short and wide, so a centred crop of a portrait or people photo showed only a chin: the
              crop sits a quarter of the way down, where faces and the subject usually are. Full-bleed, so the CDN
              candidate follows the viewport width (no box-ratio crop: the band's height follows its text); it is the
              page's LCP image. A photo that fails to load leaves the dark band (transparent box, no broken glyph). */}
          <Img src={image} alt="" sizes="100vw" priority fallback={false} className="absolute inset-0 h-full w-full bg-transparent object-cover object-[center_25%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/50 to-black/30" />
        </>
      ) : null}
      {v === "gradient" ? <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-white/10 blur-3xl" /> : null}
      <Container className={cn("relative py-12 sm:py-16 lg:py-20", align === "center" && "text-center")}>
        {/* Urdu: the Nastaliq ascenders (ک, ط) of the h1 rise well above its 1.9 line box and reached the breadcrumb
            at mb-6 once the h1 is text-4xl/5xl, so the RTL gap grows with the h1 size. */}
        {breadcrumbs ? (
          <Breadcrumbs
            items={breadcrumbs}
            lang={ctx.lang}
            tone={v === "gradient" ? "inherit" : light ? "light" : "default"}
            className={cn("mb-4 rtl:mb-7 sm:rtl:mb-9 lg:rtl:mb-11", align === "center" && "justify-center [&_ol]:justify-center")}
          />
        ) : null}
        <h1 className={cn("font-heading text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl", v === "dark" ? "text-t-primary" : light ? "text-inherit" : "text-t-fg")}>{title}</h1>
        {/* The gradient subtitle keeps full opacity: 85% dropped white on bright primaries to about 3.2:1.
            `min-w-0 [overflow-wrap:anywhere]` + `rtl:pe-2`: a long Urdu line (its last Nastaliq glyph overhangs the
            box) stays clear of the container edge; `rtl:leading-loose` keeps two-line Urdu subtitles apart. */}
        {subtitle ? (
          <p
            className={cn(
              "mt-3 max-w-2xl min-w-0 text-base [overflow-wrap:anywhere] sm:text-lg rtl:pe-2 rtl:leading-loose",
              align === "center" && "mx-auto",
              v === "gradient" ? "" : light ? "opacity-85" : "text-t-muted-fg",
            )}
          >
            {subtitle}
          </p>
        ) : null}
        {children ? <div className="mt-6">{children}</div> : null}
      </Container>
    </section>
  );
}
