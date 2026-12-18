import { describe, expect, it, vi } from "vitest";

/**
 * Super admin "Edit basics" must not wipe settings it does not edit: `tenantSettingsSchema.parse` drops unknown keys
 * (settings.legal from workstream D), so the action carries foreign keys over; schema sections (payments) survive too.
 */

const state = vi.hoisted(() => ({
  written: null as Record<string, unknown> | null,
  writtenData: null as Record<string, unknown> | null,
  settings: {} as Record<string, unknown>,
  isDemo: false,
  throwOnUpdate: null as Error | null,
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), updateTag: vi.fn(), refresh: vi.fn() }));
vi.mock("@/server/db", () => ({
  db: {
    tenant: {
      findUnique: vi.fn(async () => ({ id: "t_1", status: "ACTIVE", isDemo: state.isDemo, settings: state.settings })),
      update: vi.fn(async ({ data }: { data: { settings: Record<string, unknown> } }) => {
        if (state.throwOnUpdate) throw state.throwOnUpdate;
        state.written = data.settings;
        state.writtenData = data;
        return {};
      }),
    },
  },
  json: (v: unknown) => v,
  dbErrorMessage: () => "Something went wrong while saving. Please try again.",
}));
vi.mock("@/server/auth/guards", () => {
  class AuthError extends Error {}
  return { AuthError, requireSuperAction: vi.fn(async () => ({ id: "s_1", name: "Owner", role: "SUPERADMIN" })), requireSuperRole: vi.fn() };
});
vi.mock("@/server/auth/session", () => ({ revokeSessions: vi.fn(async () => 0) }));
vi.mock("@/server/audit", () => ({ audit: vi.fn() }));
vi.mock("@/server/revalidate", () => ({ revalidateTenant: vi.fn() }));
vi.mock("@/server/content/cache", () => ({ revalidateTenantContent: vi.fn() }));
vi.mock("@/server/storage/r2", () => ({ deleteObject: vi.fn() }));

const { updateTenantBasics } = await import("@/server/super/tenants-actions");

describe("updateTenantBasics keeps settings it does not edit", () => {
  it("legal (foreign key) and payments (schema section) survive a basics save", async () => {
    const legal = { policies: { terms: { enabled: true } }, updatedAt: "2026-12-16T00:00:00.000Z" };
    const payments = {
      cod: { note: "Keep cash ready", shippingInAdvance: false },
      bank: { enabled: true, accounts: [{ bank: "Meezan", accountTitle: "Acme", accountNumber: "0123456789", iban: "PK36SCBL0000001123456702" }], instructions: "" },
      jazzcash: { enabled: true, number: "+923001234567", title: "Acme" },
    };
    state.settings = { legal, payments, marketing: { draft: true } };
    const res = await updateTenantBasics("t_1", { name: "Acme Blades", status: "ACTIVE", urduEnabled: true, contact: { phone: "0300 1234567" } });
    expect(res).toMatchObject({ ok: true });
    expect(state.written?.legal).toEqual(legal);
    expect(state.written?.payments).toMatchObject({ bank: { enabled: true, accounts: [{ iban: "PK36SCBL0000001123456702" }] }, jazzcash: { enabled: true } });
    expect(state.written?.languages).toMatchObject({ urduEnabled: true });
    expect(state.written).toHaveProperty("marketing");
  });

  it("keeps sealed marketing secrets and the demo flag when the client does not send it", async () => {
    const marketingSecrets = { metaCapi: { v: 1, iv: "x", ct: "y", tag: "z" } };
    state.settings = { marketingSecrets, marketing: { metaPixelId: "123456789012345", consentMode: "ask" }, legal: { minAge: 18 } };
    state.isDemo = true;
    const res = await updateTenantBasics("t_1", { name: "Damascus Forge", status: "ACTIVE", urduEnabled: false, contact: {} });
    expect(res).toMatchObject({ ok: true });
    expect(state.written?.marketingSecrets).toEqual(marketingSecrets);
    expect(state.written?.legal).toEqual({ minAge: 18 });
    expect(state.written?.marketing).toMatchObject({ metaPixelId: "123456789012345" });
    expect(state.writtenData?.isDemo).toBe(true);
    state.isDemo = false;
  });

  it("stores the default language only while Urdu is enabled", async () => {
    state.settings = { languages: { urduEnabled: true, defaultLang: "ur" } };
    await updateTenantBasics("t_1", { name: "Damascus Forge", status: "ACTIVE", urduEnabled: true, contact: {} });
    expect(state.written?.languages).toEqual({ urduEnabled: true, defaultLang: "ur" });
    await updateTenantBasics("t_1", { name: "Damascus Forge", status: "ACTIVE", urduEnabled: false, defaultLang: "ur", contact: {} });
    expect(state.written?.languages).toEqual({ urduEnabled: false, defaultLang: "en" });
  });

  it("validates input server-side (bad status, bad email) and never returns raw exception text", async () => {
    expect(await updateTenantBasics("t_1", { name: "X", status: "DELETED", contact: {} })).toMatchObject({ ok: false });
    const bad = await updateTenantBasics("t_1", { name: "Damascus Forge", status: "ACTIVE", contact: { email: "not-an-email" } });
    expect(bad).toMatchObject({ ok: false, fieldErrors: { "contact.email": expect.any(String) } });
    state.throwOnUpdate = new Error("Invalid `prisma.tenant.update()` invocation in C:\\app\\src\\server\\super\\tenants-actions.ts");
    const res = await updateTenantBasics("t_1", { name: "Damascus Forge", status: "ACTIVE", contact: {} });
    state.throwOnUpdate = null;
    expect(res).toEqual({ ok: false, message: "Something went wrong while saving. Please try again.", fieldErrors: undefined });
  });
});
