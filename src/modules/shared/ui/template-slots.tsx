import type { SiteContext, TemplateComponents } from "@/templates/types";
import { CtaBlock } from "./section-blocks";

/**
 * The site template's optional section renderers (`TemplateComponents.Cta`, `.Plans`, …) for the shared inner pages.
 * Loaded lazily: the template module is already loaded for the page, and a static import of the registry would be
 * circular (templates import these shared blocks).
 */
export async function templateSlots(ctx: SiteContext): Promise<Partial<TemplateComponents>> {
  try {
    const { loadTemplateComponents } = await import("@/templates/registry");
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
