import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import type { TeamMember } from "@/generated/prisma/client";
import type { SiteContext } from "@/templates/types";
import { Container, Img, SectionHeading } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { gridSizes } from "@/lib/responsive-image";
import { getTeam } from "@/modules/shared/queries";
import { asSocials, localizedText, localizedTexts } from "@/modules/shared/content-types";
import { SocialLinks } from "@/modules/shared/ui/social-links";
import { primaryHoverText } from "@/modules/shared/ui/section-blocks";
import { orphanFreeGrid } from "@/modules/shared/ui/services-block";

type HeadingData = { eyebrow?: LocalizedString | string; title?: LocalizedString; subtitle?: LocalizedString };

/** Pill radius that follows the theme: a pill on rounded themes, square when `--t-radius` is 0 (square-corner briefs). */
const PILL = "rounded-[calc(var(--t-radius,9999px)*1000)]";

/**
 * Phone-size `card` TeamCard for grids that put two cards in a row below `sm` (/team, the team-detail "more"
 * grid): tighter body padding and smaller type, so two cards fit a 320–390px row.
 */
export const TEAM_CARD_COMPACT = "max-sm:[&>div]:p-3.5 max-sm:[&_h3]:text-base max-sm:[&_p]:text-xs";

/**
 * Centres an odd last card at column width while a card grid is two columns wide (phones and the sm–lg step), for
 * grids with `grid-cols-2 gap-3 sm:gap-6` below `lg`: the half-width orphan otherwise sat alone at the start edge.
 */
export const TEAM_GRID_ORPHAN =
  "max-lg:[&>:last-child:nth-child(odd)]:col-span-2 max-lg:[&>:last-child:nth-child(odd)]:mx-auto max-sm:[&>:last-child:nth-child(odd)]:w-[calc((100%-0.75rem)/2)] sm:max-lg:[&>:last-child:nth-child(odd)]:w-[calc((100%-1.5rem)/2)]";

/**
 * Title of the /team page (its h1 and breadcrumb, and the team-detail breadcrumb). A one-advocate practice gets the
 * singular ("The advocate", as law-06's nav says) instead of "Our Attorneys"; a yoga/wellness studio has teachers,
 * not gym trainers (the wording /classes already uses).
 */
export function teamPageTitle(ctx: SiteContext, memberCount: number): string {
  const k = ctx.category.key;
  if (k === "law") return memberCount === 1 ? t({ en: "The advocate", ur: "ایڈووکیٹ" }, ctx.lang) : t(ui.attorneys, ctx.lang);
  if (k === "gym") return ctx.template.style.includes("wellness") ? t({ en: "Teachers", ur: "اساتذہ" }, ctx.lang) : t(ui.trainers, ctx.lang);
  if (k === "realestate") return ctx.lang === "ur" ? "ہمارے ایجنٹس" : "Our agents";
  return t(ui.team, ctx.lang);
}

/** Portrait card photo: up to 4 columns from lg, 2 from sm, full width on phones (erring large: never upscaled). */
const TEAM_CARD_SIZES = "(min-width: 1280px) 400px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, calc(100vw - 32px)";

/**
 * `sizes` for `card` TeamCards in the compact grids of /team and the team-detail "more" grid (inside `.t-container`,
 * two cards per phone row, `gap-3 sm:gap-6`). TEAM_CARD_SIZES assumes one full-width card per phone row, so those
 * grids loaded ~2x the pixels (law-05: 480×600 files in 171×214 boxes at 390).
 * - `{ lg, xl }`: the full-width grid, 2 columns up to lg, then `lg` (and `xl`) columns;
 * - "pair": two cards in a `max-w-3xl` row (48rem: 372px cells from 816px);
 * - "single-pair": one card in a `max-w-sm` grid, half of it on phones (186px from 416px) and all of it from sm (384px);
 * - "single": one card in a `max-w-sm` grid (384px from 416px).
 */
export function teamGridSizes(layout: { lg: number; xl?: number } | "pair" | "single-pair" | "single"): string {
  if (layout === "pair") return "(min-width: 816px) 372px, (min-width: 640px) calc((100vw - 72px) / 2), calc((100vw - 44px) / 2)";
  if (layout === "single-pair") return "(min-width: 640px) 384px, (min-width: 416px) 186px, calc((100vw - 44px) / 2)";
  if (layout === "single") return "(min-width: 416px) 384px, calc(100vw - 32px)";
  return gridSizes({ base: 2, lg: layout.lg, xl: layout.xl, gap: 12, gapSm: 24 });
}

export function TeamCard({
  ctx,
  member,
  variant = "card",
  showSpecialties = true,
  showSocials = true,
  light,
  className,
  sizes,
}: {
  ctx: SiteContext;
  member: TeamMember;
  variant?: "card" | "circle" | "wide";
  showSpecialties?: boolean;
  showSocials?: boolean;
  light?: boolean;
  className?: string;
  /** `card` photo `sizes` for the grid it sits in (`teamGridSizes`); default: one card per phone row, up to 4 columns */
  sizes?: string;
}) {
  const href = `/team/${member.slug}`;
  // light primaries (yellow, lime) fail as hover text on a light card: primaryHoverText mixes them with the text colour
  const hover = primaryHoverText(ctx);
  const name = localizedText(member.name, ctx.lang);
  const role = t(member.role as LocalizedString, ctx.lang);
  const bio = t(member.bio as LocalizedString, ctx.lang);
  const socials = asSocials(member.socials);
  const hasSocials = showSocials && Object.values(socials).some(Boolean);
  const specialties = showSpecialties ? localizedTexts(member.specialties, ctx.lang) : [];
  const chips = specialties.length ? (
    <ul className="mt-3 flex flex-wrap gap-1.5">
      {specialties.slice(0, 4).map((s) => (
        // Urdu: 11px Nastaliq is unreadable; the RTL `text-xs` token is 13px with room for the descenders
        <li key={s} className={cn(PILL, "px-2 py-0.5 text-[11px] font-medium rtl:text-xs rtl:tracking-normal rtl:normal-case", light ? "bg-white/10 text-t-dark-fg/80" : "bg-t-muted text-t-muted-fg")}>
          {s}
        </li>
      ))}
    </ul>
  ) : null;

  if (variant === "circle") {
    return (
      <div className={cn("text-center", className)}>
        <Link href={href} className="group block">
          {/* alt="": the name is printed right below inside the same link (a repeated alt is axe image-redundant-alt).
              A fluid square: two 4-column circles per phone row are 132px wide at 320, so a fixed 144px portrait was
              squeezed into an oval. */}
          <Img src={member.imageUrl ?? ""} alt="" sizes="(min-width: 640px) 160px, 144px" crop={1} className="mx-auto aspect-square h-auto w-36 max-w-full rounded-full object-cover ring-4 ring-t-primary/10 transition group-hover:ring-t-primary/40 sm:w-40" />
          <h3 className={cn("font-heading mt-4 text-lg font-bold", light ? "text-t-dark-fg" : cn("text-t-fg", primaryHoverText(ctx, true)))}>{name}</h3>
        </Link>
        {role ? (
          // Urdu: the tall Nastaliq role touched the name above it
          <p className={cn("mt-0.5 text-sm text-t-primary", ctx.lang === "ur" && "mt-1 leading-7")} dir="auto">
            {role}
          </p>
        ) : null}
        {showSocials ? <SocialLinks social={socials} size="sm" light={light} className="mt-2 justify-center" lang={ctx.lang} /> : null}
      </div>
    );
  }
  if (variant === "wide") {
    return (
      // phones: no gap under the photo (the text block's own p-5 is the spacing; gap + padding made a 40px gap)
      <article className={cn("t-card flex flex-col overflow-hidden sm:flex-row sm:gap-5", light && "border-white/10 bg-white/5", className)}>
        {/* The name link below goes to the same page: the photo link stays clickable but out of the tab order and
            hidden from AT, so each member is one tab stop with one announced name. */}
        <Link href={href} tabIndex={-1} aria-hidden="true" className="block sm:w-56 sm:shrink-0">
          {/* phones: a full-width 4:5 portrait made each card ~575px tall, a square still ~360px (/team ~3,800px long at
              390); a 4:3 crop anchored near the top keeps the face in frame */}
          <Img src={member.imageUrl ?? ""} alt="" sizes="(min-width: 640px) 224px, calc(100vw - 34px)" className="aspect-[4/5] h-full w-full object-cover max-sm:aspect-[4/3] max-sm:object-[center_20%]" />
        </Link>
        {/* sm+: short content sits centred beside the photo instead of hugging its top edge. */}
        <div className="flex flex-1 flex-col p-5 sm:justify-center sm:ps-0">
          <h3 className={cn("font-heading text-xl font-bold", light ? "text-t-dark-fg" : "text-t-fg")}>
            <Link href={href} className={light ? "hover:text-t-primary-ink" : hover}>
              {name}
            </Link>
          </h3>
          {role ? (
            <p className="text-sm font-medium text-t-primary rtl:text-right" dir="auto">
              {role}
            </p>
          ) : null}
          {/* `dir="auto"`: English seed bios keep their punctuation order on Urdu pages (still right-aligned there).
              `text-sm` sets 20px lines, too tight for Nastaliq: Urdu gets 2x lines plus room under the last line's descenders. */}
          {bio ? (
            <p dir="auto" className={cn("mt-3 line-clamp-3 text-sm rtl:text-right", ctx.lang === "ur" && "pb-[0.25em] leading-7", light ? "text-t-dark-fg/75" : "text-t-muted-fg")}>
              {bio}
            </p>
          ) : null}
          {chips}
          {member.phone || member.email || hasSocials ? (
            // light: `text-t-dark-fg` (the band's own text colour) switches `--t-ink` back to the dark-band shade for the
            // hover ink; the `.t-card` around it resets it to the page shade
            <div className={cn("mt-auto flex flex-wrap items-center gap-3 pt-4 text-sm", light && "text-t-dark-fg")}>
              {member.phone ? (
                <a href={`tel:${member.phone}`} className={cn("inline-flex items-center gap-1.5", light ? "hover:text-t-primary-ink" : hover)} dir="ltr">
                  <Phone className="size-4" /> {member.phone}
                </a>
              ) : null}
              {member.email ? (
                <a href={`mailto:${member.email}`} className={cn("inline-flex items-center gap-1.5", light ? "hover:text-t-primary-ink" : hover)}>
                  <Mail className="size-4" /> {member.email}
                </a>
              ) : null}
              {hasSocials ? <SocialLinks social={socials} size="sm" light={light} className="ms-auto" lang={ctx.lang} /> : null}
            </div>
          ) : null}
        </div>
      </article>
    );
  }
  return (
    <article className={cn("t-card group flex h-full flex-col overflow-hidden", light && "border-white/10 bg-white/5", className)}>
      {/* one tab stop per member: the photo link duplicates the name link (see the `wide` variant) */}
      <Link href={href} tabIndex={-1} aria-hidden="true" className="block overflow-hidden">
        <Img src={member.imageUrl ?? ""} alt="" sizes={sizes ?? TEAM_CARD_SIZES} crop={4 / 5} className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-105" />
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <h3 className={cn("font-heading text-lg font-bold", light ? "text-t-dark-fg" : "text-t-fg")}>
          <Link href={href} className={light ? "hover:text-t-primary-ink" : hover}>
            {name}
          </Link>
        </h3>
        {role ? (
          <p className="text-sm font-medium text-t-primary rtl:text-right" dir="auto">
            {role}
          </p>
        ) : null}
        {chips}
        {showSocials ? <SocialLinks social={socials} size="sm" light={light} className="mt-auto pt-3" lang={ctx.lang} /> : null}
      </div>
    </article>
  );
}

export async function TeamBlock({
  ctx,
  variant = "card",
  columns = 3,
  take = 8,
  heading,
  light,
  className,
  id = "team",
  bare,
  showSpecialties,
  cardSizes,
}: {
  ctx: SiteContext;
  variant?: "card" | "circle" | "wide";
  columns?: 2 | 3 | 4;
  take?: number;
  heading?: HeadingData;
  light?: boolean;
  className?: string;
  id?: string;
  bare?: boolean;
  showSpecialties?: boolean;
  /**
   * `card` photo `sizes` when a template changes the grid (e.g. two cards per phone row: `teamGridSizes({ lg: 4 })`);
   * default: one card per phone row, 2 columns from sm, up to 4 from lg.
   */
  cardSizes?: string;
}) {
  const rows = await getTeam(ctx.tenant.id, take);
  if (!rows.length) return null;
  const h = heading ?? ((ctx.sections.team?.data as HeadingData | undefined) ?? {});
  const cols =
    variant === "wide"
      ? "lg:grid-cols-2"
      : columns === 2
        ? "sm:grid-cols-2"
        : columns === 4
          ? // Small circle portraits fit two per phone row; the 4:5 portrait cards need the full phone width.
            variant === "circle"
            ? "grid-cols-2 lg:grid-cols-4"
            : "sm:grid-cols-2 lg:grid-cols-4"
          : "sm:grid-cols-2 lg:grid-cols-3";
  const body = (
    <div className={cn("grid gap-6", cols, variant !== "wide" && orphanFreeGrid(columns, className))}>
      {rows.map((m) => (
        <TeamCard key={m.id} ctx={ctx} member={m} variant={variant} light={light} showSpecialties={showSpecialties} sizes={cardSizes} />
      ))}
    </div>
  );
  if (bare) return <div className={className}>{body}</div>;
  return (
    <section id={id} className={cn("py-16 sm:py-20", light && "bg-t-dark text-t-dark-fg", className)}>
      <Container>
        <SectionHeading eyebrow={h.eyebrow} title={h.title} subtitle={h.subtitle} lang={ctx.lang} light={light} />
        {body}
      </Container>
    </section>
  );
}
