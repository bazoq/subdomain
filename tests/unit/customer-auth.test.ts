import { beforeEach, describe, expect, it, vi } from "vitest";
import { CATEGORY_MAP } from "@/lib/categories";
import { parseSettings } from "@/lib/tenant-settings";
import type { TenantContext } from "@/server/tenant";

/**
 * Storefront customer accounts (C3): rules, sessions, lockout, reset tokens, enumeration-safe answers and the
 * "Add a past order" claim. No database: Prisma calls go to the small in-memory stand-in below.
 */

type Row = Record<string, unknown>;
const st = vi.hoisted(() => ({
  jar: new Map<string, { value: string; opts?: Record<string, unknown> }>(),
  customers: [] as Row[],
  sessions: [] as Row[],
  tokens: [] as Row[],
  orders: [] as Row[],
  products: [] as Row[],
  categories: [] as Row[],
  accountOrder: null as unknown,
  after: [] as (() => unknown)[],
  mails: [] as { to: string; subject: string; text: string }[],
  audits: [] as Row[],
  tenantId: "t_1",
  resend: true,
  rateOk: true,
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (st.jar.has(name) ? { name, value: st.jar.get(name)!.value } : undefined),
    set: (name: string, value: string, opts?: Record<string, unknown>) => void st.jar.set(name, { value, opts }),
    delete: (arg: string | { name: string }) => void st.jar.delete(typeof arg === "string" ? arg : arg.name),
  }),
  headers: async () => new Headers({ "x-forwarded-for": "1.2.3.4", "user-agent": "vitest" }),
}));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: (fn: () => unknown) => void st.after.push(fn) }));
vi.mock("@/config/env", async (orig) => {
  const real = await orig<typeof import("@/config/env")>();
  const env = { ...real.env };
  Object.defineProperty(env, "RESEND_API_KEY", { get: () => (st.resend ? "re_test" : undefined), enumerable: true });
  return { ...real, env };
});
vi.mock("@/server/auth/password", async (orig) => ({
  ...(await orig<typeof import("@/server/auth/password")>()),
  // bcrypt (cost 12) is slow; the flows only need "hash ↔ verify" semantics here
  hashPassword: async (p: string) => `hash:${p}`,
  verifyPassword: async (p: string, h: string) => h === `hash:${p}`,
}));

function ctx(): TenantContext {
  const cat = CATEGORY_MAP.clothing;
  return {
    tenant: { id: st.tenantId, slug: "acme", name: "Acme", category: cat.key, templateId: `${cat.key}-01`, status: "ACTIVE", isDemo: false } as unknown as TenantContext["tenant"],
    settings: parseSettings({}),
    category: cat,
    host: "acme.localhost",
  };
}
vi.mock("@/server/site", () => ({ requireRequestTenant: vi.fn(async () => ctx()), currentLang: vi.fn(async () => "en") }));
vi.mock("@/server/tenant", () => ({ getCurrentTenant: vi.fn(async () => ctx()) }));
vi.mock("@/server/rate-limit", () => ({ clientIp: vi.fn(async () => "1.2.3.4"), rateLimit: vi.fn(async () => ({ ok: st.rateOk, remaining: 1 })) }));
vi.mock("@/server/audit", () => ({ audit: vi.fn(async (a: Row) => void st.audits.push(a)) }));
// reorder reads the account's order through getAccountOrder (tested with the pages); here it returns a fixture
vi.mock("@/server/customer-auth/orders", () => ({ getAccountOrder: vi.fn(async () => st.accountOrder) }));
vi.mock("@/server/notify", () => ({ sendEmail: vi.fn(async (to: string, subject: string, text: string) => (st.mails.push({ to, subject, text }), true)) }));

/* ---- tiny Prisma stand-in: equality + a few operators, enough for the queries under test ---- */
function matches(row: Row, where: Row = {}): boolean {
  for (const [k, cond] of Object.entries(where)) {
    if (k === "NOT") {
      if (matches(row, cond as Row)) return false;
      continue;
    }
    if (k === "OR") {
      if (!(cond as Row[]).some((w) => matches(row, w))) return false;
      continue;
    }
    if (k === "tenantId_phone") {
      const c = cond as Row;
      if (row.tenantId !== c.tenantId || row.phone !== c.phone) return false;
      continue;
    }
    const v = row[k];
    if (cond && typeof cond === "object" && !(cond instanceof Date)) {
      const c = cond as Row;
      if ("not" in c && (c.not === null ? v == null : v === c.not)) return false;
      if ("gt" in c && !((v as Date) > (c.gt as Date))) return false;
      if ("lt" in c && !((v as Date) < (c.lt as Date))) return false;
      if ("in" in c && !(c.in as unknown[]).includes(v)) return false;
      if ("equals" in c && String(v ?? "").toLowerCase() !== String(c.equals).toLowerCase()) return false;
      if ("startsWith" in c && !String(v ?? "").startsWith(String(c.startsWith))) return false;
      continue;
    }
    if (cond === null ? v != null : v !== cond) return false;
  }
  return true;
}
function table(rows: () => Row[], prefix: string, unique: string[] = []) {
  let n = 0;
  return {
    findUnique: vi.fn(async ({ where }: { where: Row }) => rows().find((r) => matches(r, where)) ?? null),
    findFirst: vi.fn(async ({ where }: { where: Row }) => rows().find((r) => matches(r, where)) ?? null),
    findMany: vi.fn(async ({ where, take }: { where: Row; take?: number }) => rows().filter((r) => matches(r, where)).slice(0, take ?? 1000)),
    count: vi.fn(async ({ where }: { where: Row }) => rows().filter((r) => matches(r, where)).length),
    create: vi.fn(async ({ data }: { data: Row }) => {
      for (const u of unique) if (rows().some((r) => r[u] === data[u])) throw Object.assign(new Error("unique"), { code: "P2002" });
      const row = { id: `${prefix}_${++n}`, createdAt: new Date(), ...data };
      rows().push(row);
      return row;
    }),
    update: vi.fn(async ({ where, data }: { where: Row; data: Row }) => {
      const row = rows().find((r) => matches(r, where));
      if (!row) throw Object.assign(new Error("not found"), { code: "P2025" });
      Object.assign(row, data);
      return row;
    }),
    updateMany: vi.fn(async ({ where, data }: { where: Row; data: Row }) => {
      const hit = rows().filter((r) => matches(r, where));
      for (const r of hit) Object.assign(r, data);
      return { count: hit.length };
    }),
    deleteMany: vi.fn(async ({ where }: { where: Row }) => {
      const keep = rows().filter((r) => !matches(r, where));
      const count = rows().length - keep.length;
      rows().splice(0, rows().length, ...keep);
      return { count };
    }),
  };
}
vi.mock("@/server/db", () => {
  const db: Record<string, unknown> = {
    customer: table(() => st.customers, "cus"),
    session: table(() => st.sessions, "ses", ["tokenHash"]),
    customerToken: table(() => st.tokens, "tok", ["tokenHash"]),
    order: table(() => st.orders, "ord"),
    product: table(() => st.products, "prd"),
    productCategory: table(() => st.categories, "cat"),
  };
  // findUnique on session / token include the related customer (select shape is ignored by the stand-in)
  const withCustomer = (t: ReturnType<typeof table>, rows: () => Row[]) => {
    t.findUnique = vi.fn(async ({ where }: { where: Row }) => {
      const r = rows().find((x) => matches(x, where));
      return r ? { ...r, customer: st.customers.find((c) => c.id === r.customerId) ?? null } : null;
    });
  };
  withCustomer(db.session as ReturnType<typeof table>, () => st.sessions);
  withCustomer(db.customerToken as ReturnType<typeof table>, () => st.tokens);
  db.$transaction = vi.fn(async (fn: (tx: unknown) => unknown) => fn(db));
  return { db, isUniqueViolation: (e: unknown) => (e as { code?: string })?.code === "P2002", json: (v: unknown) => v };
});

const rules = await import("@/server/customer-auth/rules");
const session = await import("@/server/customer-auth/session");
const tokens = await import("@/server/customer-auth/tokens");
const actions = await import("@/server/customer-auth/actions");
const { cm } = await import("@/server/customer-auth/messages");
const { hashToken } = await import("@/server/auth/session");

const PASSWORD = "Sword-maker-2026";

function account(over: Row = {}): Row {
  const row = { id: `cus_${st.customers.length + 1}`, tenantId: "t_1", phone: "+923001234567", name: "C3 Test", email: "c3@example.com", address: null, city: null, passwordHash: `hash:${PASSWORD}`, isActive: true, failedLogins: 0, lockedUntil: null, ...over };
  st.customers.push(row);
  return row;
}

beforeEach(() => {
  st.jar.clear();
  st.customers.length = 0;
  st.sessions.length = 0;
  st.tokens.length = 0;
  st.orders.length = 0;
  st.products.length = 0;
  st.categories.length = 0;
  st.accountOrder = null;
  st.after.length = 0;
  st.mails.length = 0;
  st.audits.length = 0;
  st.tenantId = "t_1";
  st.resend = true;
  st.rateOk = true;
});

/* ═══════════════════════════════ rules ═══════════════════════════════ */

describe("customer-auth rules", () => {
  it("accepts Pakistani mobile numbers only, normalised to +923…", () => {
    expect(rules.pkMobile("0300-1234567")).toBe("+923001234567");
    expect(rules.pkMobile("+92 300 1234567")).toBe("+923001234567");
    expect(rules.pkMobile("042-35761234")).toBeNull(); // landline
    expect(rules.pkMobile("12345")).toBeNull();
  });

  it("reads a sign-in identifier as e-mail or mobile number", () => {
    expect(rules.parseIdentifier(" C3@Example.com ")).toEqual({ kind: "email", email: "c3@example.com" });
    expect(rules.parseIdentifier("03001234567")).toEqual({ kind: "phone", phone: "+923001234567" });
    expect(rules.parseIdentifier("not-an-id")).toBeNull();
    expect(rules.parseIdentifier("a@b")).toBeNull();
  });

  it("maps the platform password policy to localised keys", () => {
    expect(rules.passwordIssue("short1")).toBe("passwordShort");
    expect(rules.passwordIssue("onlyletterslong")).toBe("passwordMix");
    expect(rules.passwordIssue("password123")).toBe("passwordCommon");
    expect(rules.passwordIssue("pass3001234567x", "+923001234567")).toBe("passwordPersonal");
    expect(rules.passwordIssue(PASSWORD, "+923001234567")).toBeNull();
  });

  it("validates registration: phone, password confirmation and terms", () => {
    const bad = rules.checkRegister({ name: "A", phone: "123", password: PASSWORD, confirm: "other", terms: false });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors).toEqual({ name: "nameRequired", phone: "phoneInvalid", confirm: "confirmMismatch", terms: "termsRequired" });
    const good = rules.checkRegister({ name: " C3 Test ", phone: "0300 1234567", email: "", password: PASSWORD, confirm: PASSWORD, terms: true });
    expect(good).toEqual({ ok: true, data: { name: "C3 Test", phone: "+923001234567", email: null, password: PASSWORD } });
  });

  it("parses order numbers like the public tracker", () => {
    expect(rules.parseOrderNumber("ORD-1024")).toBe(1024);
    expect(rules.parseOrderNumber("#17")).toBe(17);
    expect(rules.parseOrderNumber("abc")).toBeNull();
    expect(rules.checkClaim({ number: "ORD-1", phone: "0300-1234567" })).toEqual({ ok: true, data: { number: 1, phone: "+923001234567" } });
  });
});

/* ═══════════════════════════════ lockout ═══════════════════════════════ */

describe("lockout", () => {
  it("the 5th failure pauses sign-in for 15 minutes", () => {
    const now = new Date("2026-12-17T10:00:00Z");
    expect(rules.failedLoginUpdate(3, now)).toEqual({ failedLogins: 4, lockedUntil: null });
    const locked = rules.failedLoginUpdate(4, now);
    expect(locked.failedLogins).toBe(5);
    expect(locked.lockedUntil?.toISOString()).toBe("2026-12-17T10:15:00.000Z");
    expect(rules.isLocked(locked.lockedUntil, new Date("2026-12-17T10:14:59Z"))).toBe(true);
    expect(rules.isLocked(locked.lockedUntil, new Date("2026-12-17T10:15:01Z"))).toBe(false);
  });

  it("loginCustomer: 5 wrong passwords lock the account; then even the right password fails with the same message", async () => {
    const acc = account();
    for (let i = 0; i < 5; i++) {
      const res = await actions.loginCustomer({ identifier: "0300-1234567", password: "Wrong-password-1" });
      expect(res).toEqual({ ok: false, message: cm("loginFailed", "en"), fieldErrors: undefined });
    }
    expect(acc.failedLogins).toBe(5);
    expect(acc.lockedUntil).toBeInstanceOf(Date);
    expect(st.audits.map((a) => a.action)).toContain("customer.locked");
    const right = await actions.loginCustomer({ identifier: "0300-1234567", password: PASSWORD });
    expect(right.ok).toBe(false);
    expect(right.ok ? "" : right.message).toBe(cm("loginFailed", "en"));
    expect(st.sessions).toHaveLength(0);
    // lock over → the right password works and resets the counter
    acc.lockedUntil = new Date(Date.now() - 1000);
    const later = await actions.loginCustomer({ identifier: "c3@example.com", password: PASSWORD });
    expect(later.ok).toBe(true);
    expect(acc.failedLogins).toBe(0);
    expect(st.sessions).toHaveLength(1);
  });
});

/* ═══════════════════════════════ sessions ═══════════════════════════════ */

describe("customer sessions", () => {
  it("create: stores only the keyed hash, sets the httpOnly session cookie + the JS-readable hint (30 days)", async () => {
    const acc = account();
    await session.createCustomerSession(acc.id as string, "t_1");
    const cookie = st.jar.get(session.CUSTOMER_COOKIE)!;
    expect(cookie.value).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(cookie.opts).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
    expect(cookie.opts).not.toHaveProperty("domain");
    const days = ((cookie.opts!.expires as Date).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(29.9);
    expect(days).toBeLessThanOrEqual(30);
    expect(st.jar.get("sf_account")).toMatchObject({ value: "1", opts: { httpOnly: false } });
    expect(st.sessions).toHaveLength(1);
    expect(st.sessions[0]).toMatchObject({ kind: "CUSTOMER", customerId: acc.id, tenantId: "t_1", tokenHash: await hashToken(cookie.value) });
    expect(st.sessions[0].tokenHash).not.toBe(cookie.value);
  });

  it("verify: valid on its tenant only; expired, other tenant, deactivated or admin sessions are ignored", async () => {
    const acc = account();
    await session.createCustomerSession(acc.id as string, "t_1");
    expect((await session.getCustomerSession("t_1"))?.customer).toMatchObject({ id: acc.id, phone: "+923001234567" });
    expect(await session.getCustomerSession("t_2")).toBeNull();
    st.sessions[0].expiresAt = new Date(Date.now() - 1);
    expect(await session.getCustomerSession("t_1")).toBeNull();
    st.sessions[0].expiresAt = new Date(Date.now() + 86_400_000);
    acc.isActive = false;
    expect(await session.getCustomerSession("t_1")).toBeNull();
    acc.isActive = true;
    st.sessions[0].kind = "TENANT";
    expect(await session.getCustomerSession("t_1")).toBeNull();
  });

  it("sessionUsable / shouldRenew", () => {
    const now = new Date("2026-12-17T00:00:00Z");
    const s = { kind: "CUSTOMER", tenantId: "t_1", expiresAt: new Date("2026-12-20T00:00:00Z"), customer: { tenantId: "t_1", isActive: true, passwordHash: "x" } };
    expect(rules.sessionUsable(s, "t_1", now)).toBe(true);
    expect(rules.sessionUsable({ ...s, customer: { ...s.customer, tenantId: "t_2" } }, "t_1", now)).toBe(false);
    expect(rules.sessionUsable({ ...s, customer: { ...s.customer, passwordHash: null } }, "t_1", now)).toBe(false);
    expect(rules.sessionUsable(s, "", now)).toBe(false);
    expect(rules.shouldRenew(new Date("2026-12-31T00:00:00Z"), now)).toBe(true); // 14 days left
    expect(rules.shouldRenew(new Date("2027-01-10T00:00:00Z"), now)).toBe(false); // 24 days left
  });

  it("renew: extends row and cookies once less than 15 days are left; destroy deletes the row and both cookies", async () => {
    const acc = account();
    await session.createCustomerSession(acc.id as string, "t_1");
    const s = (await session.getCustomerSession("t_1"))!;
    expect(await session.renewCustomerSession(s)).toBe(false);
    st.sessions[0].expiresAt = new Date(Date.now() + 5 * 86_400_000);
    const old = (await session.getCustomerSession("t_1"))!;
    expect(await session.renewCustomerSession(old)).toBe(true);
    expect((st.sessions[0].expiresAt as Date).getTime()).toBeGreaterThan(Date.now() + 29 * 86_400_000);
    await session.destroyCustomerSession();
    expect(st.sessions).toHaveLength(0);
    expect(st.jar.has(session.CUSTOMER_COOKIE)).toBe(false);
    expect(st.jar.has("sf_account")).toBe(false);
  });

  it("signing in rotates the session; a password change keeps only the current one", async () => {
    const acc = account();
    await session.createCustomerSession(acc.id as string, "t_1");
    await session.createCustomerSession(acc.id as string, "t_1"); // same browser signs in again
    expect(st.sessions).toHaveLength(1);
    st.sessions.push({ id: "ses_other", kind: "CUSTOMER", customerId: acc.id, tenantId: "t_1", tokenHash: "x", expiresAt: new Date(Date.now() + 1e9) });
    const res = await actions.changePassword({ current: PASSWORD, password: "New-blade-2027", confirm: "New-blade-2027" });
    expect(res.ok).toBe(true);
    expect(acc.passwordHash).toBe("hash:New-blade-2027");
    expect(st.sessions.map((s) => s.id)).not.toContain("ses_other");
    expect(st.sessions).toHaveLength(1);
  });
});

/* ═══════════════════════════════ reset tokens ═══════════════════════════════ */

describe("password reset tokens", () => {
  it("stores only the hash, expires in 30 minutes, and a new request replaces the old token", async () => {
    const acc = account();
    const first = await tokens.createResetToken(acc.id as string, "t_1");
    const second = await tokens.createResetToken(acc.id as string, "t_1");
    expect(st.tokens).toHaveLength(1);
    expect(st.tokens[0].tokenHash).toBe(await tokens.hashResetToken(second));
    expect(st.tokens[0].tokenHash).not.toBe(second);
    const minutes = ((st.tokens[0].expiresAt as Date).getTime() - Date.now()) / 60_000;
    expect(minutes).toBeGreaterThan(29.9);
    expect(minutes).toBeLessThanOrEqual(30);
    expect(await tokens.peekResetToken(first, "t_1")).toBe(false);
    expect(await tokens.peekResetToken(second, "t_1")).toBe(true);
    expect(await tokens.peekResetToken(second, "t_2")).toBe(false);
  });

  it("single use: the second consume of the same token fails; an expired token never works", async () => {
    const acc = account();
    const tok = await tokens.createResetToken(acc.id as string, "t_1");
    expect(await tokens.consumeResetToken(tok, "t_1")).toBe(acc.id);
    expect(await tokens.consumeResetToken(tok, "t_1")).toBeNull();
    const tok2 = await tokens.createResetToken(acc.id as string, "t_1");
    st.tokens[0].expiresAt = new Date(Date.now() - 1);
    expect(await tokens.consumeResetToken(tok2, "t_1")).toBeNull();
    expect(await tokens.consumeResetToken("bad token", "t_1")).toBeNull();
  });

  it("resetPassword: reads the token from the httpOnly cookie, sets the password once, revokes sessions, signs in", async () => {
    const acc = account({ failedLogins: 5, lockedUntil: new Date(Date.now() + 600_000) });
    st.sessions.push({ id: "ses_old", kind: "CUSTOMER", customerId: acc.id, tenantId: "t_1", tokenHash: "old", expiresAt: new Date(Date.now() + 1e9) });
    const tok = await tokens.createResetToken(acc.id as string, "t_1");
    st.jar.set("sf_reset", { value: tok });
    const weak = await actions.resetPassword({ password: "short", confirm: "short" });
    expect(weak.ok).toBe(false);
    const res = await actions.resetPassword({ password: "Fresh-steel-2027", confirm: "Fresh-steel-2027" });
    expect(res).toMatchObject({ ok: true, data: { next: "/account" } });
    expect(acc).toMatchObject({ passwordHash: "hash:Fresh-steel-2027", failedLogins: 0, lockedUntil: null });
    expect(st.sessions.map((s) => s.id)).not.toContain("ses_old");
    expect(st.sessions).toHaveLength(1);
    expect(st.jar.has("sf_reset")).toBe(false);
    // replay with the same token: refused
    st.jar.set("sf_reset", { value: tok });
    const again = await actions.resetPassword({ password: "Other-steel-2028", confirm: "Other-steel-2028" });
    expect(again).toEqual({ ok: false, message: cm("resetInvalid", "en"), fieldErrors: undefined });
    expect(acc.passwordHash).toBe("hash:Fresh-steel-2027");
  });
});

/* ═══════════════════════════════ enumeration safety ═══════════════════════════════ */

describe("enumeration-safe answers", () => {
  it("sign-in: unknown account, wrong password, deactivated and guest rows all get the same message", async () => {
    account();
    account({ phone: "+923005550000", email: null, passwordHash: null }); // guest CRM row
    account({ phone: "+923006660000", email: null, isActive: false });
    const answers = await Promise.all([
      actions.loginCustomer({ identifier: "0311-0000000", password: PASSWORD }),
      actions.loginCustomer({ identifier: "0300-1234567", password: "Wrong-password-9" }),
      actions.loginCustomer({ identifier: "0300-5550000", password: PASSWORD }),
      actions.loginCustomer({ identifier: "0300-6660000", password: PASSWORD }),
      actions.loginCustomer({ identifier: "nobody@example.com", password: PASSWORD }),
    ]);
    for (const a of answers) expect(a).toEqual({ ok: false, message: cm("loginFailed", "en"), fieldErrors: undefined });
  });

  it("forgot password: the same answer whether or not an account / e-mail exists; mail only for a real account", async () => {
    account();
    account({ phone: "+923007770000", email: null });
    const a = await actions.requestPasswordReset({ identifier: "c3@example.com" });
    const b = await actions.requestPasswordReset({ identifier: "ghost@example.com" });
    const c = await actions.requestPasswordReset({ identifier: "0300-7770000" });
    expect(a).toEqual(b);
    expect(b).toEqual(c);
    expect(a).toMatchObject({ ok: true, message: cm("resetRequested", "en") });
    // the lookup + mail run after the response
    expect(st.mails).toHaveLength(0);
    for (const fn of st.after) await fn();
    expect(st.mails).toHaveLength(1);
    expect(st.mails[0].to).toBe("c3@example.com");
    expect(st.mails[0].text).toMatch(/http:\/\/acme\.localhost\/api\/account\/reset\?token=[A-Za-z0-9_-]{43}/);
    expect(st.tokens).toHaveLength(1);
  });

  it("forgot password without e-mail sending configured: same answer, nothing created", async () => {
    st.resend = false;
    account();
    const res = await actions.requestPasswordReset({ identifier: "c3@example.com" });
    expect(res).toMatchObject({ ok: true, message: cm("resetRequested", "en") });
    expect(st.after).toHaveLength(0);
    expect(st.tokens).toHaveLength(0);
  });

  it("register: an existing account and an e-mail used by another account get the same generic message", async () => {
    account();
    const dupPhone = await actions.registerCustomer({ name: "C3 Test", phone: "0300-1234567", password: PASSWORD, confirm: PASSWORD, terms: true });
    const dupEmail = await actions.registerCustomer({ name: "C3 Test", phone: "0300-9990000", email: "C3@example.com", password: PASSWORD, confirm: PASSWORD, terms: true });
    expect(dupPhone).toEqual({ ok: false, message: cm("registerUnavailable", "en"), fieldErrors: undefined });
    expect(dupEmail).toEqual(dupPhone);
    expect(st.customers).toHaveLength(1);
  });
});

/* ═══════════════════════════════ registration over a guest row ═══════════════════════════════ */

describe("registration over a guest CRM row", () => {
  it("sets the password, replaces the guest's details, links no past order", async () => {
    const guest = account({ passwordHash: null, name: "Previous Guest", email: "guest@old.pk", address: "Guest address", city: "Multan" });
    st.orders.push({ id: "ord_g", tenantId: "t_1", number: 1001, customerId: guest.id, customerPhone: "+923001234567" });
    const res = await actions.registerCustomer({ name: "C3 Test", phone: "0300-1234567", password: PASSWORD, confirm: PASSWORD, terms: "on" });
    expect(res).toMatchObject({ ok: true, data: { next: "/account" } });
    expect(st.customers).toHaveLength(1);
    expect(guest).toMatchObject({ passwordHash: `hash:${PASSWORD}`, name: "C3 Test", email: null, address: null, city: null });
    expect(st.tokens).toHaveLength(0); // no order link: past guest orders need "Add a past order"
    expect(st.sessions).toHaveLength(1);
  });
});

/* ═══════════════════════════════ "Add a past order" ═══════════════════════════════ */

describe("order claim rules", () => {
  const order = { id: "ord_1", tenantId: "t_1", number: 1015, customerPhone: "+923001234567" };
  const base = { order, link: null, tenantId: "t_1", customerId: "cus_me", phone: "+923001234567" };
  it("links only with the right number + phone of this tenant, once", () => {
    expect(rules.claimDecision(base)).toBe("link");
    expect(rules.claimDecision({ ...base, order: null })).toBe("not_found");
    expect(rules.claimDecision({ ...base, phone: "+923009999999" })).toBe("not_found");
    expect(rules.claimDecision({ ...base, tenantId: "t_2" })).toBe("not_found");
    expect(rules.claimDecision({ ...base, link: { customerId: "cus_me", purpose: "order_claimed" } })).toBe("already");
    // held by another account: indistinguishable from "no such order"
    expect(rules.claimDecision({ ...base, link: { customerId: "cus_other", purpose: "order_placed" } })).toBe("not_found");
  });

  it("claimOrder: links the order to the signed-in account; another customer then cannot take it", async () => {
    const me = account();
    const other = account({ phone: "+923008887777", email: "other@example.com" });
    st.orders.push({ id: "ord_1", tenantId: "t_1", number: 1015, customerId: "cus_guestrow", customerPhone: "+923001112222" });
    await session.createCustomerSession(me.id as string, "t_1");
    const wrong = await actions.claimOrder({ number: "ORD-1015", phone: "0300-1234567" });
    expect(wrong).toEqual({ ok: false, message: cm("claimNotFound", "en"), fieldErrors: undefined });
    const ok = await actions.claimOrder({ number: "ORD-1015", phone: "0300-1112222" });
    expect(ok).toMatchObject({ ok: true, data: { number: 1015 } });
    expect(st.tokens).toEqual([expect.objectContaining({ customerId: me.id, purpose: "order_claimed", tokenHash: "order:ord_1" })]);
    expect(st.orders[0].customerId).toBe(me.id);
    expect(await actions.claimOrder({ number: "1015", phone: "03001112222" })).toMatchObject({ ok: true, message: expect.stringContaining("already") });

    await session.createCustomerSession(other.id as string, "t_1");
    const theft = await actions.claimOrder({ number: "1015", phone: "0300-1112222" });
    expect(theft).toEqual({ ok: false, message: cm("claimNotFound", "en"), fieldErrors: undefined });
    expect(st.tokens).toHaveLength(1);
  });

  it("claimOrder without a session or over the rate limit does nothing", async () => {
    st.orders.push({ id: "ord_1", tenantId: "t_1", number: 1015, customerId: null, customerPhone: "+923001112222" });
    expect(await actions.claimOrder({ number: "1015", phone: "0300-1112222" })).toMatchObject({ ok: false, message: cm("signInFirst", "en") });
    const me = account();
    await session.createCustomerSession(me.id as string, "t_1");
    st.rateOk = false;
    expect(await actions.claimOrder({ number: "1015", phone: "0300-1112222" })).toMatchObject({ ok: false, message: cm("tooMany", "en") });
    expect(st.tokens).toHaveLength(0);
  });
});

/* ═══════════════════════════════ token purge (cron) ═══════════════════════════════ */

describe("reset-token purge", () => {
  const day = 86_400_000;
  function seed() {
    const now = Date.now();
    const at = new Date(now - 40 * day);
    st.tokens.push(
      { id: "r_expired", tenantId: "t_1", customerId: "cus_1", purpose: "password_reset", tokenHash: "h1", expiresAt: new Date(now - 60_000), usedAt: null },
      { id: "r_used", tenantId: "t_1", customerId: "cus_1", purpose: "password_reset", tokenHash: "h2", expiresAt: new Date(now + 600_000), usedAt: new Date(now - 1000) },
      { id: "r_live", tenantId: "t_1", customerId: "cus_2", purpose: "password_reset", tokenHash: "h3", expiresAt: new Date(now + 600_000), usedAt: null },
      // account ↔ order links: usedAt is always set; even a link whose expiry lies in the past must survive
      { id: "l_placed", ...tokens.linkOrderData({ tenantId: "t_1", customerId: "cus_1", orderId: "ord_1", purpose: "order_placed", at }) },
      { id: "l_claimed", ...tokens.linkOrderData({ tenantId: "t_2", customerId: "cus_9", orderId: "ord_2", purpose: "order_claimed", at }) },
      { id: "l_old", ...tokens.linkOrderData({ tenantId: "t_1", customerId: "cus_1", orderId: "ord_3", purpose: "order_placed", at }), expiresAt: new Date(now - day) },
      // a mislabelled row carrying an order-link key is never treated as a reset token
      { id: "l_mislabelled", tenantId: "t_1", customerId: "cus_1", purpose: "password_reset", tokenHash: "order:ord_4", expiresAt: new Date(now - day), usedAt: at },
    );
  }

  it("deletes only expired or used password-reset tokens; every order link row survives", async () => {
    seed();
    expect(await tokens.purgeExpiredResetTokens()).toBe(2);
    expect(st.tokens.map((t) => t.id).sort()).toEqual(["l_claimed", "l_mislabelled", "l_old", "l_placed", "r_live"]);
    // a second run finds nothing more
    expect(await tokens.purgeExpiredResetTokens()).toBe(0);
  });

  it("the filter is scoped to the reset purpose and excludes order-link keys", () => {
    const now = new Date("2026-12-18T00:00:00Z");
    expect(tokens.resetPurgeWhere(now)).toEqual({
      purpose: "password_reset",
      NOT: { tokenHash: { startsWith: "order:" } },
      OR: [{ expiresAt: { lt: now } }, { usedAt: { not: null } }],
    });
  });

  it("links made by the real flows (claim) survive a purge run", async () => {
    const me = account();
    st.orders.push({ id: "ord_7", tenantId: "t_1", number: 1007, customerId: null, customerPhone: "+923001112222" });
    await session.createCustomerSession(me.id as string, "t_1");
    expect((await actions.claimOrder({ number: "1007", phone: "0300-1112222" })).ok).toBe(true);
    await tokens.createResetToken(me.id as string, "t_1");
    st.tokens.find((t) => t.purpose === "password_reset")!.expiresAt = new Date(Date.now() - 1);
    expect(await tokens.purgeExpiredResetTokens()).toBe(1);
    expect(st.tokens).toEqual([expect.objectContaining({ purpose: "order_claimed", tokenHash: "order:ord_7", customerId: me.id })]);
  });
});

/* ═══════════════════════════════ reorder (paused categories) ═══════════════════════════════ */

describe("reorderItems", () => {
  const cat = (id: string, over: Row = {}) => ({ id, tenantId: "t_1", slug: id, parentId: null, sortOrder: 0, isActive: true, ...over });
  const prod = (id: string, categoryId: string | null, over: Row = {}): Row => ({
    id,
    tenantId: "t_1",
    slug: id,
    categoryId,
    isActive: true,
    isFeatured: false,
    name: { en: `Blade ${id}`, ur: `بلیڈ ${id}` },
    shortDesc: null,
    description: null,
    price: 1800,
    comparePrice: null,
    sku: null,
    stock: 5,
    trackStock: true,
    images: [],
    attributes: {},
    tags: [],
    requiresPrescription: false,
    genericName: null,
    manufacturer: null,
    dosageForm: null,
    strength: null,
    seo: null,
    codAllowed: true,
    madeToOrder: false,
    leadTimeDays: null,
    advanceType: "NONE",
    advanceValue: 0,
    category: null,
    variants: [],
    createdAt: new Date("2026-12-01T00:00:00Z"),
    ...over,
  });
  const orderWith = (items: [productId: string, quantity: number][]) => ({
    number: 1040,
    items: items.map(([productId, quantity]) => ({ productId, variantId: null, quantity, name: productId })),
  });
  async function signIn() {
    const me = account();
    await session.createCustomerSession(me.id as string, "t_1");
  }
  beforeEach(() => {
    // knives active; swords PAUSED › katana active (hidden through its parent)
    st.categories.push(cat("knives"), cat("swords", { isActive: false }), cat("katana", { parentId: "swords" }));
    st.products.push(prod("p_chef", "knives"), prod("p_scimitar", "swords"), prod("p_tanto", "katana"), prod("p_plain", null));
  });

  it("skips products of a paused category (and under a paused parent) and reports how many", async () => {
    await signIn();
    st.accountOrder = orderWith([["p_chef", 2], ["p_scimitar", 1], ["p_tanto", 1], ["p_plain", 1]]);
    const res = await actions.reorderItems(1040);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data!.lines.map((l) => [l.productId, l.qty])).toEqual([["p_chef", 2], ["p_plain", 1]]);
    expect(res.data!.skipped).toBe(2);
    expect(res.message).toBe(cm("reorderPartial", "en", { n: 2 }));
    expect(res.message).toMatch(/^2 items are no longer available/);
  });

  it("one skipped item: singular message; Urdu answer in Urdu", async () => {
    await signIn();
    st.accountOrder = orderWith([["p_chef", 1], ["p_scimitar", 1]]);
    expect((await actions.reorderItems(1040)).message).toBe(cm("reorderPartialOne", "en"));
    const site = await import("@/server/site");
    vi.mocked(site.currentLang).mockResolvedValueOnce("ur");
    const ur = await actions.reorderItems(1040);
    expect(ur.message).toBe(cm("reorderPartialOne", "ur"));
    expect(ur.message).toContain("دستیاب نہیں");
  });

  it("only paused-category items: nothing to add; all visible: no skip", async () => {
    await signIn();
    st.accountOrder = orderWith([["p_scimitar", 1], ["p_tanto", 2]]);
    expect(await actions.reorderItems(1040)).toEqual({ ok: false, message: cm("reorderNone", "en"), fieldErrors: undefined });
    st.accountOrder = orderWith([["p_chef", 1], ["p_plain", 3]]);
    const all = await actions.reorderItems(1040);
    expect(all).toMatchObject({ ok: true, message: cm("reorderDone", "en"), data: { skipped: 0 } });
    // un-pausing the category brings its products back
    st.categories.find((c) => c.id === "swords")!.isActive = true;
    st.accountOrder = orderWith([["p_scimitar", 1], ["p_tanto", 1]]);
    expect(await actions.reorderItems(1040)).toMatchObject({ ok: true, data: { skipped: 0 } });
  });
});
