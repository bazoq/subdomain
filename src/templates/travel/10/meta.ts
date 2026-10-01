import { buildMeta } from "@/templates/catalog";
import { brandsSection, withDefaults } from "@/templates/shared/sections";

/**
 * Client-logo strip (brief: "client logos (brands section)"). The travel pack has no brands section, so it is added
 * here, right after the hero, which makes it editable in the admin (Content > sections) and seeded with the demo.
 * The names are fictional placeholder companies shown as text wordmarks until the tenant uploads real logos.
 */
export const clientsSection = withDefaults(brandsSection, {
  title: { en: "Trusted by travel teams at", ur: "ان کمپنیوں کی ٹیمیں ہمارے ساتھ سفر کرتی ہیں" },
  logos: ["Indus Textiles", "Margalla Telecom", "Karakoram Logistics", "Ravi Pharma", "Kirthar Engineering", "Seaview Capital"].map((name) => ({ name, image: "" })),
});

const base = buildMeta("travel-10");
const heroAt = base.sections.findIndex((s) => s.key === "hero");

export const meta = {
  ...base,
  sections: [...base.sections.slice(0, heroAt + 1), clientsSection, ...base.sections.slice(heroAt + 1)],
};
