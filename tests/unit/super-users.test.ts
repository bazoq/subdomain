import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Super user management: last-active-SUPERADMIN protection, self-protection, input checks, and the own-password change
 * that signs out every OTHER session of the account (the current one, identified by its cookie, stays).
 */

type Row = { id: string; username: string; role: "SUPERADMIN" | "EDITOR"; isActive: boolean; passwordHash: string };
const state = vi.hoisted(() => ({
  me: { id: "s_me", username: "owner", name: "Owner", role: "SUPERADMIN", passwordHash: "hash:OldPassw0rd1" } as Record<string, unknown>,
  users: [] as Row[],
  deletedSessions: null as Record<string, unknown> | null,
  updated: [] as Record<string, unknown>[],
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (n: string) => (n === "sf_super" ? { value: "current-token" } : undefined) }) }));
vi.mock("@/server/auth/session", () => ({ SUPER_COOKIE: "sf_super", hashToken: async (t: string) => `h(${t})`, revokeSessions: vi.fn(async () => 2) }));
vi.mock("@/server/auth/password", () => ({
  PASSWORD_MIN: 10,
  PASSWORD_MAX: 200,
  passwordPolicy: (p: string) => (typeof p !== "string" || p.length < 10 || !/\d/.test(p) ? "Password must be at least 10 characters." : null),
  hashPassword: async (p: string) => `hash:${p}`,
  verifyPassword: async (p: string, h: string) => h === `hash:${p}`,
}));
vi.mock("@/server/audit", () => ({ audit: vi.fn() }));
vi.mock("@/server/auth/guards", () => {
  class AuthError extends Error {}
  return { AuthError, requireSuperAction: vi.fn(async () => state.me), requireSuperRole: vi.fn() };
});
vi.mock("@/server/db", () => ({
  dbErrorMessage: () => "Something went wrong while saving. Please try again.",
  db: {
    superUser: {
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => state.users.find((u) => u.id === where.id) ?? null),
      count: vi.fn(async ({ where }: { where: { role: string; isActive: boolean } }) => state.users.filter((u) => u.role === where.role && u.isActive === where.isActive).length),
      update: vi.fn(async (args: Record<string, unknown>) => {
        state.updated.push(args);
        return {};
      }),
    },
    session: {
      deleteMany: vi.fn(async (args: { where: Record<string, unknown> }) => {
        state.deletedSessions = args.where;
        return { count: 3 };
      }),
    },
    $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
  },
}));

const { toggleSuperUser, setSuperUserRole, changeOwnPassword, resetSuperUserPassword } = await import("@/server/super/users-actions");

function fd(o: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
}

beforeEach(() => {
  state.updated = [];
  state.deletedSessions = null;
  state.users = [
    { id: "s_me", username: "owner", role: "SUPERADMIN", isActive: true, passwordHash: "x" },
    { id: "s_ed", username: "editor", role: "EDITOR", isActive: true, passwordHash: "x" },
  ];
});

describe("last active SUPERADMIN protection", () => {
  it("cannot deactivate yourself", async () => {
    expect(await toggleSuperUser("s_me", false)).toMatchObject({ ok: false, message: "You cannot deactivate your own account." });
  });

  it("cannot deactivate or downgrade the last active SUPERADMIN, can once a second one exists", async () => {
    state.users.push({ id: "s_2", username: "admin2", role: "SUPERADMIN", isActive: false, passwordHash: "x" });
    // only s_me is active → s_2 is inactive already; make s_2 the target after activating it
    state.users = state.users.map((u) => (u.id === "s_me" ? { ...u, isActive: false } : u.id === "s_2" ? { ...u, isActive: true } : u));
    expect(await toggleSuperUser("s_2", false)).toMatchObject({ ok: false, message: "Cannot deactivate the last active SUPERADMIN." });
    expect(await setSuperUserRole("s_2", "EDITOR")).toMatchObject({ ok: false, message: "Cannot downgrade the last active SUPERADMIN." });
    state.users = state.users.map((u) => ({ ...u, isActive: true }));
    expect(await toggleSuperUser("s_2", false)).toMatchObject({ ok: true });
  });

  it("refuses malformed arguments sent straight to the action", async () => {
    expect(await toggleSuperUser("s_ed", "false" as unknown as boolean)).toMatchObject({ ok: false, message: "Invalid request." });
    expect(await setSuperUserRole("s_ed", "ROOT")).toMatchObject({ ok: false, message: "Invalid role." });
    expect(await resetSuperUserPassword("s_ed", 12345 as unknown as string)).toMatchObject({ ok: false, message: "Invalid request." });
    expect(await setSuperUserRole("s_me", "EDITOR")).toMatchObject({ ok: false, message: "You cannot change your own role." });
  });
});

describe("changeOwnPassword", () => {
  it("checks confirm, current password and reuse; then signs out the other sessions only", async () => {
    const idle = { ok: false as const, message: "" };
    expect(await changeOwnPassword(idle, fd({ current: "OldPassw0rd1", password: "NewPassw0rd22", confirm: "nope" }))).toMatchObject({ fieldErrors: { confirm: expect.any(String) } });
    expect(await changeOwnPassword(idle, fd({ current: "wrong", password: "NewPassw0rd22", confirm: "NewPassw0rd22" }))).toMatchObject({ fieldErrors: { current: "Incorrect password." } });
    expect(await changeOwnPassword(idle, fd({ current: "OldPassw0rd1", password: "OldPassw0rd1", confirm: "OldPassw0rd1" }))).toMatchObject({ ok: false });
    const res = await changeOwnPassword(idle, fd({ current: "OldPassw0rd1", password: "NewPassw0rd22", confirm: "NewPassw0rd22" }));
    expect(res).toMatchObject({ ok: true, message: "Password changed. 3 other session(s) were signed out." });
    expect(state.deletedSessions).toEqual({ superUserId: "s_me", NOT: { tokenHash: "h(current-token)" } });
    expect(state.updated[0]).toMatchObject({ where: { id: "s_me" }, data: { passwordHash: "hash:NewPassw0rd22", failedLogins: 0, lockedUntil: null } });
  });
});
