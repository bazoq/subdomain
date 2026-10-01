import { describe, expect, it } from "vitest";
import { optionLabel, variantLabel } from "@/modules/ecommerce/ui/strings";
import { propertySchema, emptyProperty } from "@/modules/realestate/schema";
import { employersCtaSection, areasSection } from "@/templates/shared/packs";
import { fieldsSchema } from "@/templates/fields";

const strip = (s: string) => s.replace(/[⁦-⁩]/g, "");

describe("variant option labels", () => {
  it("keeps English as stored", () => {
    expect(optionLabel("Size 3", "en")).toBe("Size 3");
    expect(variantLabel("Red / XL", "en")).toBe("Red / XL");
  });

  it("localizes values with numbers in Urdu, isolating the number", () => {
    expect(strip(optionLabel("Size 3", "ur"))).toBe("سائز 3");
    expect(strip(optionLabel("4-5Y", "ur"))).toBe("4–5 سال");
    expect(strip(optionLabel("10-11Y", "ur"))).toBe("10–11 سال");
    expect(strip(optionLabel("7.5 kg", "ur"))).toBe("7.5 کلو");
    expect(strip(optionLabel("500 ml", "ur"))).toBe("500 ملی لیٹر");
    expect(optionLabel("4-5Y", "ur")).toContain("⁦");
  });

  it("keeps known words and unknown values working", () => {
    expect(optionLabel("Black", "ur")).toBe("سیاہ");
    expect(optionLabel("Stitched M", "ur")).toBe("سلا ہوا M");
    expect(optionLabel("XL", "ur")).toBe("XL");
    expect(strip(variantLabel("Size 4 / Black", "ur"))).toBe("سائز 4 / سیاہ");
  });
});

describe("round-3 follow-up schemas", () => {
  it("property form accepts an optional Urdu location", () => {
    expect(emptyProperty.locationUr).toBe("");
    const v = propertySchema.parse({ title: { en: "House" }, price: 100, city: "Lahore", location: "DHA Phase 6" });
    expect(v.locationUr).toBe("");
    expect(propertySchema.parse({ title: { en: "House" }, price: 100, city: "Lahore", location: "DHA Phase 6", locationUr: " ڈی ایچ اے فیز 6 " }).locationUr).toBe("ڈی ایچ اے فیز 6");
  });

  it("area names are localized and legacy plain-string rows still parse", () => {
    const schema = fieldsSchema(areasSection.fields);
    const parsed = schema.parse({ ...areasSection.defaults, items: [{ name: "DHA Lahore", image: "", href: "/properties", note: { en: "" } }] }) as { items: { name: unknown }[] };
    expect(parsed.items[0].name).toEqual({ en: "DHA Lahore" });
    expect(schema.safeParse(areasSection.defaults).success).toBe(true);
  });

  it("employersCta keeps the /employers page copy (steps, examples) instead of dropping it", () => {
    const schema = fieldsSchema(employersCtaSection.fields);
    const parsed = schema.parse({
      ...employersCtaSection.defaults,
      steps: [{ icon: "Code", title: { en: "Share the stack" }, text: { en: "Languages and seniority." } }],
      positionsExample: { en: "e.g. React developers" },
    }) as { steps: unknown[]; positionsExample: { en: string } };
    expect(parsed.steps).toHaveLength(1);
    expect(parsed.positionsExample.en).toBe("e.g. React developers");
  });
});
