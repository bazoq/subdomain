import { describe, expect, it } from "vitest";
import { allowedFormKeys, formKeyAllowed, LEAD_RATE_LIMITS, leadPhoneBucket } from "@/modules/leads/form-keys";
import type { ModuleKey } from "@/lib/categories";

const tenant = (key: string, modules: ModuleKey[]) => ({ category: { key, modules } });
const blades = tenant("blades", ["ecommerce", "faq", "gallery"] as ModuleKey[]);

describe("lead form keys (finding 2-A)", () => {
  it("a knife shop accepts the contact form only", () => {
    expect(allowedFormKeys(blades)).toEqual(["contact"]);
    for (const k of ["quote", "consultation", "gym_trial", "custom_cake", "property_inquiry", "employer_request", "sec_check_a", "__proto__", "constructor", "toString"])
      expect(formKeyAllowed(blades, k), k).toBe(false);
  });
  it("module forms only on tenants with the module (custom_cake: bakeries only)", () => {
    expect(formKeyAllowed(tenant("law", ["law", "services"] as ModuleKey[]), "consultation")).toBe(true);
    expect(formKeyAllowed(tenant("gym", ["gym"] as ModuleKey[]), "gym_trial")).toBe(true);
    expect(formKeyAllowed(tenant("printing", ["printing"] as ModuleKey[]), "quote")).toBe(true);
    expect(formKeyAllowed(tenant("realestate", ["realestate"] as ModuleKey[]), "property_inquiry")).toBe(true);
    expect(formKeyAllowed(tenant("recruiting", ["recruiting"] as ModuleKey[]), "employer_request")).toBe(true);
    expect(formKeyAllowed(tenant("bakery", ["restaurant"] as ModuleKey[]), "custom_cake")).toBe(true);
    expect(formKeyAllowed(tenant("pizza", ["restaurant"] as ModuleKey[]), "custom_cake")).toBe(false);
  });
  it("one rate-limit budget for every form key (IP) plus a per-phone budget", () => {
    expect(LEAD_RATE_LIMITS.ip).toEqual({ bucket: "form", limit: 5, windowSec: 600 });
    expect(LEAD_RATE_LIMITS.ip.bucket).not.toContain("contact");
    expect(LEAD_RATE_LIMITS.phone).toEqual({ limit: 5, windowSec: 3600 });
    expect(leadPhoneBucket("923001234567")).toBe("form:phone:923001234567");
  });
});
