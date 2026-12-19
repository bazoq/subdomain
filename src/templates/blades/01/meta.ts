import { buildMeta } from "@/templates/catalog";
import type { SectionDefinition, TemplateMeta } from "@/templates/types";
import { BLADES_01_SECTIONS } from "./sections";

/**
 * Home order (blades-01 production program, workstream F; reasons in docs/work-log/blades-01-production/design.md):
 * hero → trust bar (features) → shop by category → bestsellers → commission a blade → craft process → knives &
 * accessories shelf → gift band → about (the nav's "/#about") → stats → reviews → FAQ → offer strip → WhatsApp CTA.
 * Footer and SEO keep their places at the end.
 */
export const BLADES_01_ORDER = ["hero", "features", "collections", "featuredProducts", "commission", "craft", "shelf", "banner", "about", "stats", "testimonials", "faq", "promo", "cta", "footer", "seo"];

const base = buildMeta("blades-01");
const byKey = new Map<string, SectionDefinition>([...base.sections, ...BLADES_01_SECTIONS].map((s) => [s.key, s]));
const ordered = BLADES_01_ORDER.map((k) => byKey.get(k)).filter((s): s is SectionDefinition => Boolean(s));

export const meta: TemplateMeta = {
  ...base,
  // any pack section not named above still follows (none today), so nothing the pack adds later is lost
  sections: [...ordered, ...base.sections.filter((s) => !BLADES_01_ORDER.includes(s.key))],
};
