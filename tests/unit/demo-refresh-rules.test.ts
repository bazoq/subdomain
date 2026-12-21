/**
 * Super admin "Refresh demo content": which websites it may rewrite, and when a demo counts as outdated.
 */
import { describe, expect, it } from "vitest";
import { demoIsOutdated, demoRefreshTarget } from "@/server/super/demo-refresh-rules";

const registered = (id: string) => ["pizza-01", "blades-01"].includes(id);
const tenant = (over: Partial<{ id: string; slug: string; templateId: string; isDemo: boolean }> = {}) => ({ id: "t1", slug: "demo-pizza-01", templateId: "pizza-01", isDemo: true, ...over });

describe("demoRefreshTarget", () => {
  it("accepts the platform's own demo of a registered template", () => {
    expect(demoRefreshTarget(tenant(), registered)).toEqual({ ok: true, tenantId: "t1", templateId: "pizza-01" });
  });

  it("refuses a missing website", () => {
    expect(demoRefreshTarget(null, registered)).toMatchObject({ ok: false, message: "Website not found." });
  });

  it("refuses a customer website, even with the demo slug", () => {
    expect(demoRefreshTarget(tenant({ isDemo: false }), registered).ok).toBe(false);
  });

  it("refuses a website marked demo whose slug is not demo-<its template>", () => {
    expect(demoRefreshTarget(tenant({ slug: "ali-pizza" }), registered).ok).toBe(false);
    // the template was switched: the slug names the old one
    expect(demoRefreshTarget(tenant({ templateId: "blades-01" }), registered).ok).toBe(false);
  });

  it("refuses a template that is not registered", () => {
    expect(demoRefreshTarget(tenant({ slug: "demo-gone-01", templateId: "gone-01" }), registered)).toMatchObject({ ok: false, message: "This template is not in the registry." });
  });
});

describe("demoIsOutdated", () => {
  it("compares the stored demo data version with the deployed one", () => {
    expect(demoIsOutdated({ demoDataVersion: 11 }, 12)).toBe(true);
    expect(demoIsOutdated({ demoDataVersion: 12 }, 12)).toBe(false);
    expect(demoIsOutdated({ demoDataVersion: 13 }, 12)).toBe(false);
  });

  it("treats a missing or non-numeric version as outdated", () => {
    expect(demoIsOutdated({}, 12)).toBe(true);
    expect(demoIsOutdated(null, 12)).toBe(true);
    expect(demoIsOutdated({ demoDataVersion: "12" }, 12)).toBe(true);
  });
});
