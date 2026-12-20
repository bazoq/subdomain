import type { SiteContext, TemplateComponents } from "@/templates/types";
import { CtaBlock } from "./section-blocks";
import { TestimonialsBlock } from "./testimonials-block";

/**
 * The site template's optional section renderers (`TemplateComponents.Cta`, `.Plans`, …) for the shared inner pages.
 * Loaded lazily: the template module is already loaded for the page, and a static import of the template loaders would be
 * circular (templates import these shared blocks).
 */
export async function templateSlots(ctx: SiteContext): Promise<Partial<TemplateComponents>> {
  try {
    const { loadTemplateComponents } = await import("@/templates/load");
    return await loadTemplateComponents(ctx.template.id);
  } catch {
    return {};
  }
}

/** The CTA band of a shared inner page: the template's own `Cta` when it has one, else the stock banner. */
export async function PageCta({ ctx }: { ctx: SiteContext }) {
  const { Cta } = await templateSlots(ctx);
  return Cta ? <Cta ctx={ctx} /> : <CtaBlock ctx={ctx} />;
}

/** The reviews section of a shared inner page: the template's own `Testimonials` when it has one, else the stock carousel. */
export async function PageTestimonials({ ctx }: { ctx: SiteContext }) {
  const { Testimonials } = await templateSlots(ctx);
  return Testimonials ? <Testimonials ctx={ctx} /> : <TestimonialsBlock ctx={ctx} variant="carousel" className="bg-t-muted" take={8} />;
}
