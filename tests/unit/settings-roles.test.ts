/**
 * Store settings and legal terms are the owner's (G2 security finding): a STAFF account may run orders and content,
 * but cannot change the store identity, contacts, checkout rules or the policy texts. OWNER and ADMIN can.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const mem = vi.hoisted(() => {
  class AuthError extends Error {
    constructor(message: string) {
      super(message);
      this.name = "AuthError";
    }
  }
  return { role: "OWNER" as string, writes: 0, renames: [] as string[], AuthError };
});

vi.mock("server-only", () => ({}));
vi.mock("@/server/auth/guards", async () => {
  const real = await vi.importActual<typeof import("@/server/auth/guards")>("@/server/auth/guards");
  return {
    AuthError: mem.AuthError,
    requireRole: real.requireRole,
    requireTenantAdminAction: vi.fn(async () => ({
      tenant: { id: "t1", name: "Blade House", status: "ACTIVE" },
      category: { modules: ["ecommerce"] },
      user: { id: "u1", name: "Someone", role: mem.role },
      settings: {},
    })),
  };
});
vi.mock("@/server/revalidate", () => ({ revalidateTenant: vi.fn() }));
vi.mock("@/server/db", async () => {
  const real = await vi.importActual<typeof import("@/server/db")>("@/server/db");
  return {
    dbErrorMessage: real.dbErrorMessage,
    db: { tenant: { update: vi.fn(async ({ data }: { data: { name: string } }) => void mem.renames.push(data.name)) } },
  };
});
vi.mock("@/server/audit", () => ({ audit: vi.fn(async () => undefined) }));
vi.mock("@/server/settings/store", async () => {
  const { parseSettings } = await vi.importActual<typeof import("@/lib/tenant-settings")>("@/lib/tenant-settings");
  return {
    readTenantSettings: vi.fn(async () => parseSettings({})),
    updateTenantSettings: vi.fn(async (_id: string, fn: (s: unknown) => unknown) => {
      mem.writes++;
      return fn(parseSettings({}));
    }),
  };
});

const { saveSettings } = await import("@/server/settings/actions");

beforeEach(() => {
  mem.writes = 0;
  mem.renames = [];
});

describe("settings: owner and admin only", () => {
  it("STAFF cannot change the store details", async () => {
    mem.role = "STAFF";
    const r = await saveSettings("business", { name: "Hijacked" });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.message).toMatch(/permission/i);
    expect(mem.writes).toBe(0);
  });

  it.each(["OWNER", "ADMIN"])("%s can", async (role) => {
    mem.role = role;
    const r = await saveSettings("announcement", { enabled: false });
    expect(r.ok, !r.ok ? r.message : "").toBe(true);
    expect(mem.writes).toBe(1);
  });
});

describe("business name (Tenant.name) from the Business tab", () => {
  it("the owner renames the store; the name is cleaned", async () => {
    mem.role = "OWNER";
    const r = await saveSettings("business", { name: "  Wazirabad\tBlade   Works ", nameUr: "" });
    expect(r.ok, !r.ok ? r.message : "").toBe(true);
    expect(mem.renames).toEqual(["Wazirabad Blade Works"]);
  });

  it("an unchanged name writes nothing; a too-short name is a field error", async () => {
    mem.role = "ADMIN";
    expect((await saveSettings("business", { name: "Blade House" })).ok).toBe(true);
    expect(mem.renames).toEqual([]);
    const bad = await saveSettings("business", { name: " x " });
    expect(bad.ok).toBe(false);
    expect(!bad.ok && bad.fieldErrors?.name).toMatch(/2–80/);
    expect(mem.writes).toBe(1);
  });
});
