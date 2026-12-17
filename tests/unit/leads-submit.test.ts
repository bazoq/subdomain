import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * submitLead (finding 2-A): one rate-limit budget for every form key, refuse form keys the tenant does not render,
 * and a per-phone budget. Database, request tenant and rate limiter are mocked; nothing here touches a real DB.
 */
const h = vi.hoisted(() => ({
  guard: vi.fn(),
  rateLimit: vi.fn(),
  leadCreate: vi.fn(),
  leadFindFirst: vi.fn(),
  tenant: { tenant: { id: "t1", status: "ACTIVE" }, category: { key: "blades", modules: ["ecommerce", "faq"] }, settings: {}, host: "x" },
}));

vi.mock("@/server/db", () => ({
  db: { lead: { create: h.leadCreate, findFirst: h.leadFindFirst }, media: { findMany: vi.fn(async () => []) } },
  json: (v: unknown) => v,
}));
vi.mock("@/server/rate-limit", () => ({ rateLimit: h.rateLimit, clientIp: vi.fn(async () => "10.9.8.2") }));
vi.mock("@/server/site", () => ({ currentLang: vi.fn(async () => "en"), requireRequestTenant: vi.fn(async () => h.tenant) }));
vi.mock("@/server/notify", () => ({ notifyNewLead: vi.fn(async () => undefined) }));
vi.mock("@/server/revalidate", () => ({ refreshAdmin: vi.fn() }));
vi.mock("@/server/auth/guards", () => ({ requireTenantAdminAction: vi.fn() }));
vi.mock("@/server/audit", () => ({ audit: vi.fn() }));
vi.mock("@/modules/shared/public-form", async (orig) => ({
  ...(await orig<typeof import("@/modules/shared/public-form")>()),
  publicFormGuard: h.guard,
}));

const { submitLead } = await import("@/modules/leads/actions");
const { publicMessages } = await import("@/modules/shared/public-form");
const UNAVAILABLE = publicMessages.unavailable.en;

function form(fields: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries({ name: "Sec Check", phone: "0300 1234567", message: "Hello", ...fields })) fd.set(k, v);
  return fd;
}
const submit = (fields: Record<string, string>) => submitLead({ ok: true, message: "" } as never, form(fields));

beforeEach(() => {
  h.guard.mockImplementation(async () => ({ ok: true, tc: h.tenant, lang: "en", ip: "10.9.8.2" }));
  h.rateLimit.mockImplementation(async () => ({ ok: true }));
  h.leadFindFirst.mockImplementation(async () => null);
  h.leadCreate.mockImplementation(async ({ data }: { data: unknown }) => ({ id: "lead1", ...(data as object) }));
});

describe("submitLead rate limits and form keys", () => {
  it("uses one IP bucket for every form key", async () => {
    await submit({ formKey: "contact" });
    await submit({ formKey: "sec_check_a" });
    expect(h.guard).toHaveBeenCalledTimes(2);
    for (const [opts] of h.guard.mock.calls) expect(opts).toMatchObject({ bucket: "form", limit: 5, windowSec: 600 });
  });

  it("refuses form keys this tenant does not render (nothing stored)", async () => {
    for (const formKey of ["sec_check_a", "quote", "custom_cake", "consultation"]) {
      const res = await submit({ formKey });
      expect(res.ok, formKey).toBe(false);
      // forms with required extra fields (quote) are refused by validation first; either way nothing is stored
      expect([UNAVAILABLE, publicMessages.fixFields.en], formKey).toContain(res.message);
      if (formKey === "sec_check_a" || formKey === "consultation") expect(res.message, formKey).toBe(UNAVAILABLE);
    }
    expect(h.leadCreate).not.toHaveBeenCalled();
  });

  it("stores a contact lead after the per-phone limit check on the normalised number", async () => {
    const res = await submit({ formKey: "contact" });
    expect(res.ok).toBe(true);
    expect(h.rateLimit).toHaveBeenCalledWith(expect.objectContaining({ bucket: "form:phone:+923001234567", limit: 5, windowSec: 3600, tenantId: "t1" }));
    expect(h.leadCreate).toHaveBeenCalledTimes(1);
    expect(h.leadCreate.mock.calls[0][0].data).toMatchObject({ formKey: "contact", phone: "+923001234567", tenantId: "t1" });
  });

  it("blocks a phone number over its budget, whatever the IP", async () => {
    h.rateLimit.mockImplementation(async () => ({ ok: false }));
    const res = await submit({ formKey: "contact" });
    expect(res.ok).toBe(false);
    expect(res.message).toMatch(/phone number/);
    expect(h.leadCreate).not.toHaveBeenCalled();
  });

  it("the phone limit fails open when the limiter is down", async () => {
    h.rateLimit.mockImplementation(async () => {
      throw new Error("db down");
    });
    expect((await submit({ formKey: "contact" })).ok).toBe(true);
  });

  it("an IP over budget is refused before anything else", async () => {
    h.guard.mockImplementation(async () => ({ ok: false, result: { ok: false, message: "Too many submissions" } }));
    const res = await submit({ formKey: "contact" });
    expect(res).toMatchObject({ ok: false, message: "Too many submissions" });
    expect(h.rateLimit).not.toHaveBeenCalled();
  });

  it("a bakery accepts custom_cake, a pizza shop does not", async () => {
    h.tenant.category = { key: "bakery", modules: ["restaurant"] };
    expect((await submit({ formKey: "custom_cake", extra: JSON.stringify({ occasion: "Birthday", date: "2027-01-10", size: "2 lb", flavour: "Chocolate" }) })).message).not.toBe(UNAVAILABLE);
    h.tenant.category = { key: "pizza", modules: ["restaurant"] };
    expect((await submit({ formKey: "custom_cake" })).message).toBe(UNAVAILABLE);
    h.tenant.category = { key: "blades", modules: ["ecommerce", "faq"] };
  });
});
