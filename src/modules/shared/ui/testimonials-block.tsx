import type { SiteContext } from "@/templates/types";
import { Container, SectionHeading } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getTestimonials } from "@/modules/shared/queries";
import { localizedText } from "@/modules/shared/content-types";
import { TestimonialCard, TestimonialsCarousel, type TestimonialItem } from "@/modules/shared/ui/testimonials-carousel";

/** Same avatar shape as TestimonialCard (kept here: a value imported from a "use client" module is a client reference on the server). */
const AVATAR_RADIUS = "rounded-[calc(var(--t-radius,9999px)*999)]";

/**
 * Centres an odd last card at column width where the grid is 2 columns wide (from sm for `columns={2}`, sm–lg
 * for 3/4), like `orphanFreeGrid` in services-block but with this grid's gap-5 (1.25rem) in the width calc.
 * A caller className that restyles the grid or its last card is left alone.
 */
const TABLET_ORPHAN =
  "sm:max-lg:[&>:last-child:nth-child(odd)]:col-span-2 sm:max-lg:[&>:last-child:nth-child(odd)]:mx-auto sm:max-lg:[&>:last-child:nth-child(odd)]:w-[calc((100%-1.25rem)/2)]";
const TWO_COL_ORPHAN =
  "sm:[&>:last-child:nth-child(odd)]:col-span-2 sm:[&>:last-child:nth-child(odd)]:mx-auto sm:[&>:last-child:nth-child(odd)]:w-[calc((100%-1.25rem)/2)]";

function orphanFreeGrid(columns: 2 | 3 | 4, callerClassName?: string): string | undefined {
  if (/grid|last-child/.test(callerClassName ?? "")) return undefined;
  return columns === 2 ? TWO_COL_ORPHAN : TABLET_ORPHAN;
}

type HeadingData ={ eyebrow?: LocalizedString | string; title?: LocalizedString; subtitle?: LocalizedString };

/**
 * Testimonials section. Fetches active reviews; heading comes from the `testimonials`
 * section data (or the `heading` prop). Renders nothing when there are no reviews.
 */
export async function TestimonialsBlock({
  ctx,
  variant = "grid",
  light,
  take = 12,
  heading,
  columns = 3,
  className,
  id = "testimonials",
  bare,
}: {
  ctx: SiteContext;
  variant?: "grid" | "carousel" | "masonry" | "single";
  light?: boolean;
  take?: number;
  heading?: HeadingData;
  columns?: 2 | 3 | 4;
  className?: string;
  id?: string;
  /** render only the list (no section wrapper / heading) */
  bare?: boolean;
}) {
  const rows = await getTestimonials(ctx.tenant.id, take);
  if (!rows.length) return null;
  const h = heading ?? ((ctx.sections.testimonials?.data as HeadingData | undefined) ?? {});
  const items: TestimonialItem[] = rows.map((r) => ({ id: r.id, name: localizedText(r.name, ctx.lang), role: localizedText(r.role, ctx.lang) || null, text: t(r.text as LocalizedString, ctx.lang), rating: r.rating, imageUrl: r.imageUrl }));
  const cols = columns === 2 ? "sm:grid-cols-2" : columns === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-3";

  let body: React.ReactNode;
  if (variant === "carousel") body = <TestimonialsCarousel items={items} light={light} lang={ctx.lang} />;
  else if (variant === "single") {
    const it = items[0];
    // Quote glyphs are not bidi-mirrored, so in RTL swap them (start mark on the right reads ” , end mark “)
    // and set them in the Latin body face, vertically centred, so they do not float at Nastaliq line heights.
    const rtl = ctx.lang === "ur";
    const mark = "inline-block align-middle font-sans leading-none";
    body = (
      <figure className="mx-auto max-w-3xl text-center">
        <p className={cn("font-heading text-2xl leading-snug sm:text-3xl", light ? "text-t-dark-fg" : "text-t-fg")}>
          <span className={mark} aria-hidden="true">{rtl ? "”" : "“"}</span>
          {it.text}
          <span className={mark} aria-hidden="true">{rtl ? "“" : "”"}</span>
        </p>
        {/* phones: photo above a centred name/role (a wrapped start-aligned block sat off-centre under the quote) */}
        <figcaption className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {it.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={it.imageUrl} alt="" className={cn("size-12 object-cover", AVATAR_RADIUS)} loading="lazy" />
          ) : null}
          <span className="text-center sm:text-start">
            <span className="block font-semibold">{it.name}</span>
            {it.role ? <span className={cn("block text-sm", light ? "text-t-dark-fg/60" : "text-t-muted-fg")}>{it.role}</span> : null}
          </span>
        </figcaption>
      </figure>
    );
  } else if (variant === "masonry" && items.length % columns === 0) {
    // Item spacing via `mb-5` (not `space-y-5`, whose margin-top on a column's first card breaks the top line).
    body = (
      <div className={cn("-mb-5 columns-1 gap-5", columns === 2 ? "sm:columns-2" : columns === 4 ? "sm:columns-2 lg:columns-4" : "sm:columns-2 lg:columns-3")}>
        {items.map((it) => (
          <div key={it.id} className="mb-5 break-inside-avoid">
            <TestimonialCard item={it} light={light} lang={ctx.lang} />
          </div>
        ))}
      </div>
    );
  } else if (variant === "masonry") {
    // Count not divisible by the column count: CSS columns would always leave one short column (5 in 3 → 2/2/1),
    // so fall back to centred rows (e.g. 3 + 2 centred) with equal-height cards per row.
    const w =
      columns === 2
        ? "sm:w-[calc((100%-1.25rem)/2)]"
        : columns === 4
          ? "sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-3.75rem)/4)]"
          : "sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]";
    body = (
      <div className="flex flex-wrap justify-center gap-5">
        {items.map((it) => (
          <TestimonialCard key={it.id} item={it} light={light} lang={ctx.lang} className={cn("w-full", w)} />
        ))}
      </div>
    );
  } else {
    body = (
      <div className={cn("grid gap-5", cols, orphanFreeGrid(columns, className))}>
        {items.map((it) => (
          <TestimonialCard key={it.id} item={it} light={light} lang={ctx.lang} />
        ))}
      </div>
    );
  }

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
