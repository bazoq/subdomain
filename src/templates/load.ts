import type { TemplateComponents } from "@/templates/types";
import { TEMPLATE_LOADERS } from "@/templates/loaders";

/**
 * Loads one template's React implementation (public pages only: the tenant layout, home page and the
 * product / section slots). Code that only needs template metadata uses `@/templates/registry`, which has
 * no import edge to the 84 implementations, so their Client Components stay out of that code's bundles.
 */
export async function loadTemplateComponents(id: string): Promise<TemplateComponents> {
  const loader = TEMPLATE_LOADERS[id];
  if (!loader) throw new Error(`Unknown template: ${id}`);
  const mod = await loader();
  return mod.components;
}
