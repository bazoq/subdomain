import type { SiteContext } from "@/templates/types";
import { Container, SectionHeading } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getFaqs } from "@/modules/shared/queries";
import { FaqAccordion } from "@/modules/shared/ui/islands";
import type { FaqEntry } from "@/modules/shared/ui/faq-accordion";

type HeadingData = { eyebrow?: LocalizedString | string; title?: LocalizedString; subtitle?: LocalizedString };

export async function FaqBlock({
  ctx,
  variant = "accordion",
  light,
  heading,
  className,
  id = "faq",
  bare,
  withHeading,
  take,
}: {
  ctx: SiteContext;
  variant?: "accordion" | "two-column";
  light?: boolean;
  heading?: HeadingData;
  className?: string;
  id?: string;
  /** Render only the FAQ list, without the section wrapper, padding and heading (the caller owns them). */
  bare?: boolean;
  /** With `bare`: keep the SectionHeading above the list (still without the section wrapper). */
  withHeading?: boolean;
  take?: number;
}) {
  const rows = await getFaqs(ctx.tenant.id);
  const list = take ? rows.slice(0, take) : rows;
  if (!list.length) return null;
  const h = heading ?? ((ctx.sections.faq?.data as HeadingData | undefined) ?? {});
  const items: FaqEntry[] = list.map((r) => ({ id: r.id, q: t(r.question as LocalizedString, ctx.lang), a: t(r.answer as LocalizedString, ctx.lang) }));

  const body =
    variant === "two-column" ? (
      // min-w-0 lets each column shrink below its content width, so long questions wrap inside the grid. All
      // items start closed: an open first item made the left column (which also gets the odd item) end ~120px
      // below the right one at lg.
      <div className="grid gap-x-10 lg:grid-cols-2 [&>*]:min-w-0">
        <FaqAccordion items={items.filter((_, i) => i % 2 === 0)} light={light} defaultOpen={null} />
        <FaqAccordion items={items.filter((_, i) => i % 2 === 1)} light={light} defaultOpen={null} />
      </div>
    ) : (
      <FaqAccordion items={items} light={light} className="mx-auto max-w-3xl" />
    );

  const headingEl = <SectionHeading eyebrow={h.eyebrow} title={h.title} subtitle={h.subtitle} lang={ctx.lang} light={light} />;
  if (bare)
    return (
      <div className={className}>
        {withHeading && headingEl}
        {body}
      </div>
    );
  return (
    <section id={id} className={cn("py-16 sm:py-20", light && "bg-t-dark text-t-dark-fg", className)}>
      <Container>
        {headingEl}
        {body}
      </Container>
    </section>
  );
}
