import { describe, expect, it, vi } from "vitest";

/**
 * Super admin "Edit basics" must not wipe settings it does not edit: `tenantSettingsSchema.parse` drops unknown keys
 * (settings.legal from workstream D), so the action carries foreign keys over; schema sections (payments) survive too.
 */

const state = vi.hoisted(() => ({ written: null as Record<string, unknown> | null, settings: {} as Record<string, unknown> }));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), updateTag: vi.fn(), refresh: vi.fn() }));
vi.mock("@/server/db", () => ({
  db: {
    tenant: {
      findUnique: vi.fn(async () => ({ id: "t_1", status: "ACTIVE", settings: state.settings })),
      update: vi.fn(async ({ data }: { data: { settings: Record<string, unknown> } }) => {
        state.written = data.settings;
        return {};
      }),
    },
  },
  json: (v: unknown) => v,
}));
vi.mock("@/server/auth/guards", () => ({ requireSuperAction: vi.fn(async () => ({ id: "s_1", name: "Owner", role: "SUPERADMIN" })), requireSuperRole: vi.fn() }));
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
});
