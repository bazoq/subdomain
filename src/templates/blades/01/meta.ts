import { buildMeta } from "@/templates/catalog";
import type { SectionDefinition, TemplateMeta } from "@/templates/types";
import { BLADES_01_SECTIONS } from "./sections";

/**
 * Home order (redesign 12-20, owner brief: easy for anyone to follow, shopping first, the brand story after):
 * hero → trust strip (features) → the three departments (collections) → bestsellers → swords row → made to order →
 * knives row → gift band → accessories row → how a blade is made → about (the nav's "/#about") → stats → reviews →
 * FAQ → offer strip → WhatsApp CTA. Footer and SEO keep their places at the end.
 */
export const BLADES_01_ORDER = ["hero", "features", "collections", "featuredProducts", "shelf", "commission", "shelf2", "banner", "shelf3", "craft", "about", "stats", "testimonials", "faq", "promo", "cta", "footer", "seo"];

const base = buildMeta("blades-01");
const byKey = new Map<string, SectionDefinition>([...base.sections, ...BLADES_01_SECTIONS].map((s) => [s.key, s]));
const ordered = BLADES_01_ORDER.map((k) => byKey.get(k)).filter((s): s is SectionDefinition => Boolean(s));

export const meta: TemplateMeta = {
  ...base,
  // any pack section not named above still follows (none today), so nothing the pack adds later is lost
  sections: [...ordered, ...base.sections.filter((s) => !BLADES_01_ORDER.includes(s.key))],
};
