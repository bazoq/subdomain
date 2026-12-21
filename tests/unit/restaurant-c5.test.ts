import { describe, expect, it, vi } from "vitest";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// server actions (they import the database): never called while rendering
vi.mock("@/modules/restaurant/actions", () => ({ getFoodOrderStatus: vi.fn() }));
vi.mock("@/modules/leads/actions", () => ({ submitLead: vi.fn() }));

import { t } from "@/lib/i18n";
import { orderPayment } from "@/modules/restaurant/strings";
import { OrderTracker } from "@/modules/restaurant/ui/order-tracker";
import { TagBadges } from "@/modules/restaurant/ui/tag-badges";
import { CustomCakeForm } from "@/modules/restaurant/ui/custom-cake-form";
import type { RestaurantCtx } from "@/modules/restaurant/types";

const rctx = (lang: "en" | "ur") => ({ host: "x.test", lang, dir: lang === "ur" ? "rtl" : "ltr", tenantName: "Test", categoryKey: "bakery" }) as unknown as RestaurantCtx;

describe("orderPayment (checkout note + order page)", () => {
  it("delivery orders are cash on delivery", () => {
    const p = orderPayment("DELIVERY");
    expect(t(p.label, "en")).toBe("Cash on Delivery");
    expect(t(p.notice, "en")).toMatch(/rider/);
    expect(t(p.notice, "en")).not.toMatch(/counter/);
  });
  it.each(["PICKUP", "DINE_IN"] as const)("%s orders pay at the counter (EN + UR)", (type) => {
    const p = orderPayment(type);
    expect(t(p.label, "en")).toBe("Pay at the counter");
    expect(t(p.label, "ur")).toBe("کاؤنٹر پر ادائیگی");
    expect(t(p.notice, "en")).not.toMatch(/deliver/i);
    expect(t(p.notice, "ur")).not.toMatch(/ڈیلیوری/);
  });
});

describe("OrderTracker ETA", () => {
  const base = { number: 7, token: "tok", type: "PICKUP" as const, initialStatus: "NEW" as const, initialTimeline: [], estimatedMins: 20, createdAt: "2026-12-22T01:26:00.000Z" };
  it("an order for now shows the prep estimate and its clock time", () => {
    const html = renderToStaticMarkup(React.createElement(OrderTracker, { ctx: rctx("en"), ...base }));
    expect(html).toContain("Estimated");
    expect(html).toContain(">20<");
    expect(html).toMatch(/06:46/);
  });
  it("a scheduled order hides the estimate measured from the order time (EN + UR)", () => {
    for (const lang of ["en", "ur"] as const) {
      const html = renderToStaticMarkup(React.createElement(OrderTracker, { ctx: rctx(lang), ...base, scheduledFor: "2026-12-22T04:00:00.000Z" }));
      expect(html).not.toContain(lang === "ur" ? "متوقع" : "Estimated");
      expect(html).not.toMatch(/06:46/);
    }
  });
});

describe("TagBadges veg chip", () => {
  const veg = (lang: "en" | "ur") => {
    const html = renderToStaticMarkup(React.createElement(TagBadges, { tags: ["veg", "spicy"], lang }));
    return /<span[^>]*data-tag="veg"[^>]*>/.exec(html)?.[0] ?? "";
  };
  it("paints emerald-700 and keeps the bg-emerald-600 hook templates key on", () => {
    const span = veg("en");
    expect(span).toContain("bg-emerald-600");
    expect(span).toContain("[--color-emerald-600:var(--color-emerald-700)]");
    expect(span).toContain("text-white");
  });
  it("is not 10px uppercase tracked Nastaliq in Urdu", () => {
    const span = veg("ur");
    expect(span).toContain("rtl:text-xs");
    expect(span).toContain("rtl:tracking-normal");
    expect(span).toContain("rtl:normal-case");
  });
});

describe("CustomCakeForm variants", () => {
  const render = (variant?: "cake" | "bulk", lang: "en" | "ur" = "en") => renderToStaticMarkup(React.createElement(CustomCakeForm, { ctx: rctx(lang), variant }));
  /** the opening tag of the field named `name` (React may print `name` after the other attributes) */
  const tag = (html: string, name: string) => new RegExp(`<(?:input|select)[^>]*name="${name}"[^>]*>`).exec(html)?.[0] ?? "";
  it("the default cake form is unchanged", () => {
    const html = render();
    for (const n of ["x_occasion", "x_flavour", "x_weight", "x_servings", "x_dateNeeded", "x_messageOnCake"]) expect(html).toContain(`name="${n}"`);
    expect(html).toContain('value="Custom cake request"');
    expect(tag(html, "x_servings")).toContain('max="500"');
    expect(html).not.toContain('name="x_items"');
  });
  it("the bulk form: occasion on Eid, items choice, guests or boxes up to 5,000, no cake-only fields", () => {
    const html = render("bulk");
    for (const n of ["x_occasion", "x_items", "x_quantity", "x_dateNeeded"]) expect(html).toContain(`name="${n}"`);
    for (const n of ["x_flavour", "x_weight", "x_servings", "x_messageOnCake"]) expect(html).not.toContain(`name="${n}"`);
    expect(tag(html, "x_quantity")).toContain('max="5000"');
    expect(html).toMatch(/<option value="Eid" selected="">/);
    expect(html).toContain("Mithai boxes");
    expect(html).toContain('value="Bulk order request"');
    expect(html).not.toContain("Happy Birthday");
  });
  it("the bulk form is localized in Urdu", () => {
    const html = render("bulk", "ur");
    expect(html).toContain("مٹھائی کے ڈبے");
    expect(html).toContain("مہمان یا ڈبے (تقریباً)");
    // option values stay English (the owner's inbox); only the visible labels are Urdu
    expect(html).toContain('<option value="Mithai boxes" selected="">مٹھائی کے ڈبے</option>');
    expect(html).not.toContain(">Mithai boxes<");
  });
});
