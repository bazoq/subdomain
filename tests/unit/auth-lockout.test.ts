import { beforeEach, describe, expect, it, vi } from "vitest";
import { LOCK_MINUTES, MAX_FAILS, failedLoginUpdate, isLocked } from "@/server/auth/lockout";

/**
 * Login lockout (tenant admin + super admin share src/server/auth/actions.ts):
 * 5 wrong passwords lock the account for 15 minutes; a lock that has EXPIRED starts a fresh count on the next attempt
 * (it used to re-arm at once: failedLogins 5 → 6 ≥ 5 → locked again on the first wrong password).
 */

const NOW = new Date("2026-12-18T10:00:00Z");
const mins = (m: number) => new Date(NOW.getTime() + m * 60_000);

describe("lockout helpers", () => {
  it("isLocked only while lockedUntil is in the future", () => {
    expect(isLocked(null, NOW)).toBe(false);
    expect(isLocked({ failedLogins: 0, lockedUntil: null }, NOW)).toBe(false);
    expect(isLocked({ failedLogins: 5, lockedUntil: mins(1) }, NOW)).toBe(true);
    expect(isLocked({ failedLogins: 5, lockedUntil: NOW }, NOW)).toBe(false);
    expect(isLocked({ failedLogins: 5, lockedUntil: mins(-1) }, NOW)).toBe(false);
  });

  it("counts up and locks at the fifth failure for 15 minutes", () => {
    let row = { failedLogins: 0, lockedUntil: null as Date | null };
    for (let i = 1; i < MAX_FAILS; i++) {
      row = failedLoginUpdate(row, NOW);
      expect(row).toEqual({ failedLogins: i, lockedUntil: null });
    }
    row = failedLoginUpdate(row, NOW);
    expect(row.failedLogins).toBe(MAX_FAILS);
    expect(row.lockedUntil?.getTime()).toBe(mins(LOCK_MINUTES).getTime());
  });

  it("an expired lock starts a fresh count instead of re-locking at once", () => {
    const expired = { failedLogins: 5, lockedUntil: mins(-1) };
    expect(failedLoginUpdate(expired, NOW)).toEqual({ failedLogins: 1, lockedUntil: null });
    // a lock ending exactly now counts as expired too
    expect(failedLoginUpdate({ failedLogins: 5, lockedUntil: NOW }, NOW)).toEqual({ failedLogins: 1, lockedUntil: null });
    // four more wrong passwords after the reset lock it again (5 in total), not earlier
    let row: { failedLogins: number; lockedUntil: Date | null } = { failedLogins: 1, lockedUntil: null };
    for (let i = 0; i < 3; i++) row = failedLoginUpdate(row, NOW);
    expect(row).toEqual({ failedLogins: 4, lockedUntil: null });
    expect(failedLoginUpdate(row, NOW).lockedUntil).not.toBeNull();
  });

  it("failures below the limit keep counting without a lock", () => {
    expect(failedLoginUpdate({ failedLogins: 2, lockedUntil: null }, NOW)).toEqual({ failedLogins: 3, lockedUntil: null });
  });
});

// ---- the server actions themselves (DB mocked) --------------------------------------------------------------------

type Row = { id: string; name: string; isActive: boolean; passwordHash: string; failedLogins: number; lockedUntil: Date | null };
const state = vi.hoisted(() => ({
  tenantUser: null as Row | null,
  superUser: null as Row | null,
  updates: [] as { model: string; data: Record<string, unknown> }[],
  audits: [] as Record<string, unknown>[],
  sessions: 0,
}));

vi.mock("next/headers", () => ({ draftMode: async () => ({ disable: () => undefined }) }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { to });
  },
}));
vi.mock("@/server/auth/password", () => ({ DUMMY_HASH: "dummy", verifyPassword: async (p: string, h: string) => h === `hash:${p}` }));
vi.mock("@/server/auth/session", () => ({
  createSession: async () => {
    state.sessions++;
  },
  destroySession: async () => null,
  purgeExpiredSessions: async () => 0,
}));
vi.mock("@/server/tenant", () => ({ getCurrentTenant: async () => ({ tenant: { id: "t1", status: "ACTIVE" } }) }));
vi.mock("@/server/rate-limit", () => ({ clientIp: async () => "127.0.0.1", rateLimit: async () => ({ ok: true, remaining: 5 }) }));
vi.mock("@/server/audit", () => ({
  audit: async (a: Record<string, unknown>) => {
    state.audits.push(a);
  },
}));
vi.mock("@/server/db", () => {
  const model = (key: "tenantUser" | "superUser") => ({
    update: async ({ data }: { data: Record<string, unknown> }) => {
      state.updates.push({ model: key, data });
      const row = state[key];
      if (row) Object.assign(row, data);
      return row;
    },
  });
  return {
    db: {
      tenantUser: { ...model("tenantUser"), findUnique: async () => state.tenantUser },
      superUser: { ...model("superUser"), findFirst: async () => state.superUser },
    },
  };
});

const { tenantLogin, superLogin } = await import("@/server/auth/actions");

function form(password: string) {
  const f = new FormData();
  f.set("username", "owner");
  f.set("password", password);
  return f;
}
const idle = { ok: false as const, message: "" };
const row = (over: Partial<Row> = {}): Row => ({ id: "u1", name: "Owner", isActive: true, passwordHash: "hash:Right-pass-1", failedLogins: 0, lockedUntil: null, ...over });

beforeEach(() => {
  state.updates = [];
  state.audits = [];
  state.sessions = 0;
  vi.useRealTimers();
});

for (const [label, login, key] of [
  ["tenant admin", tenantLogin, "tenantUser"],
  ["super admin", superLogin, "superUser"],
] as const) {
  describe(`${label} login lockout`, () => {
    it("five wrong passwords lock the account; the right password is refused while locked", async () => {
      state[key] = row();
      for (let i = 0; i < 5; i++) expect(await login(idle, form("wrong"))).toMatchObject({ ok: false, message: "Invalid username or password." });
      expect(state[key]?.failedLogins).toBe(5);
      expect(state[key]?.lockedUntil).toBeInstanceOf(Date);
      expect(state.audits.filter((a) => a.action === "auth.locked")).toHaveLength(1);
      const before = state.updates.length;
      expect(await login(idle, form("Right-pass-1"))).toMatchObject({ ok: false, message: "Invalid username or password." });
      expect(state.updates.length).toBe(before); // a locked account is not counted further
      expect(state.sessions).toBe(0);
    });

    it("after the lock expires, one wrong password does not lock again (count restarts at 1)", async () => {
      state[key] = row({ failedLogins: 5, lockedUntil: new Date(Date.now() - 60_000) });
      expect(await login(idle, form("wrong"))).toMatchObject({ ok: false });
      expect(state[key]).toMatchObject({ failedLogins: 1, lockedUntil: null });
      expect(state.audits.some((a) => a.action === "auth.locked")).toBe(false);
    });

    it("after the lock expires, the right password signs in and clears the counter", async () => {
      state[key] = row({ failedLogins: 5, lockedUntil: new Date(Date.now() - 60_000) });
      await expect(login(idle, form("Right-pass-1"))).rejects.toMatchObject({ message: "NEXT_REDIRECT" });
      expect(state[key]).toMatchObject({ failedLogins: 0, lockedUntil: null });
      expect(state.sessions).toBe(1);
    });

    it("unknown or inactive accounts never get a counter update", async () => {
      state[key] = null;
      expect(await login(idle, form("wrong"))).toMatchObject({ ok: false, message: "Invalid username or password." });
      state[key] = row({ isActive: false });
      expect(await login(idle, form("Right-pass-1"))).toMatchObject({ ok: false, message: "Invalid username or password." });
      expect(state.updates).toHaveLength(0);
    });
  });
}
