import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { db } from "@/server/db";
import { isProd } from "@/config/env";
import { hashToken } from "@/server/auth/session";
import { getCurrentTenant } from "@/server/tenant";
import { ACCOUNT_HINT_COOKIE, CUSTOMER_SESSION_DAYS } from "./constants";
import { sessionUsable, shouldRenew } from "./rules";

/**
 * Storefront customer sessions (SessionKind CUSTOMER), mirroring the tenant-admin sessions in src/server/auth/session.ts:
 *  - opaque 256-bit token in the cookie; the database keeps only HMAC-SHA256(SESSION_SECRET, token) (same `hashToken`);
 *  - cookie `sf_customer` (`__Host-sf_customer` in production: Secure, Path=/, no Domain → bound to exactly one host),
 *    HttpOnly, SameSite=Lax, 30 days, renewed (sliding) once less than 15 days are left;
 *  - every request re-checks the row: kind CUSTOMER, not expired, same tenant as the host, active customer with a password
 *    (`sessionUsable`). An admin cookie / session can never pass for a customer one and vice versa (separate cookie names,
 *    kind check on both sides).
 *  - signing in rotates the session; signing out deletes the row; password changes / resets revoke the other sessions.
 *
 * Reading the session reads cookies(): only /account pages, Server Actions and Route Handlers may call it — never the
 * ISR-cached public pages. The header's signed-in hint uses the JS-readable ACCOUNT_HINT_COOKIE instead.
 */

export const CUSTOMER_COOKIE = isProd ? "__Host-sf_customer" : "sf_customer";
const TOKEN_RE = /^[A-Za-z0-9_-]{40,48}$/;

export interface CustomerSession {
  sessionId: string;
  expiresAt: Date;
  customer: {
    id: string;
    tenantId: string;
    name: string;
    phone: string;
    email: string | null;
    address: string | null;
    city: string | null;
  };
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function requestMeta() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? h.get("x-real-ip") ?? "").split(",")[0].trim().slice(0, 64) || null;
  const userAgent = h.get("user-agent")?.slice(0, 255) ?? null;
  return { ip, userAgent };
}

function sessionCookieOptions(expires: Date) {
  return { httpOnly: true, secure: isProd, sameSite: "lax" as const, path: "/", expires };
}

/** The hint cookie grants nothing; it only lets cached pages show "signed in" without a server round trip. */
function hintCookieOptions(expires: Date) {
  return { httpOnly: false, secure: isProd, sameSite: "lax" as const, path: "/", expires };
}

async function currentToken(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(CUSTOMER_COOKIE)?.value;
  return token && TOKEN_RE.test(token) ? token : null;
}

async function setCookies(token: string, expiresAt: Date) {
  const jar = await cookies();
  jar.set(CUSTOMER_COOKIE, token, sessionCookieOptions(expiresAt));
  jar.set(ACCOUNT_HINT_COOKIE, "1", hintCookieOptions(expiresAt));
}

/** Sign a customer in (Server Actions only): rotates any session the browser held, sets both cookies. */
export async function createCustomerSession(customerId: string, tenantId: string): Promise<void> {
  const previous = await currentToken();
  if (previous) await db.session.deleteMany({ where: { tokenHash: await hashToken(previous), kind: "CUSTOMER" } }).catch(() => undefined);
  const token = randomToken();
  const expiresAt = new Date(Date.now() + CUSTOMER_SESSION_DAYS * 86_400_000);
  await db.session.create({ data: { kind: "CUSTOMER", tokenHash: await hashToken(token), customerId, tenantId, expiresAt, ...(await requestMeta()) } });
  await setCookies(token, expiresAt);
}

/** Sign out (Server Actions / Route Handlers): deletes the row and clears both cookies. Returns the customer id. */
export async function destroyCustomerSession(): Promise<string | null> {
  const token = await currentToken();
  let customerId: string | null = null;
  if (token) {
    const tokenHash = await hashToken(token);
    const s = await db.session.findUnique({ where: { tokenHash }, select: { customerId: true, kind: true } });
    if (s?.kind === "CUSTOMER") {
      customerId = s.customerId;
      await db.session.deleteMany({ where: { tokenHash, kind: "CUSTOMER" } });
    }
  }
  const jar = await cookies();
  jar.delete({ name: CUSTOMER_COOKIE, path: "/" });
  jar.delete({ name: ACCOUNT_HINT_COOKIE, path: "/" });
  return customerId;
}

/** Revoke every session of a customer, optionally keeping the current one (password change). */
export async function revokeCustomerSessions(customerId: string, keepSessionId?: string): Promise<number> {
  const res = await db.session.deleteMany({ where: { customerId, kind: "CUSTOMER", ...(keepSessionId ? { id: { not: keepSessionId } } : {}) } });
  return res.count;
}

/**
 * The signed-in customer of the current request, or null. The session must belong to the tenant of the host
 * (defence in depth: the cookie is host-only anyway). `tenantId` defaults to the tenant of the request host.
 * Cached per request.
 */
export const getCustomerSession = cache(async (tenantId?: string): Promise<CustomerSession | null> => {
  const token = await currentToken();
  if (!token) return null;
  const tid = tenantId ?? (await getCurrentTenant())?.tenant.id;
  if (!tid) return null;
  const s = await db.session.findUnique({
    where: { tokenHash: await hashToken(token) },
    select: {
      id: true,
      kind: true,
      tenantId: true,
      expiresAt: true,
      customer: { select: { id: true, tenantId: true, name: true, phone: true, email: true, address: true, city: true, isActive: true, passwordHash: true } },
    },
  });
  if (!s || !sessionUsable(s, tid) || !s.customer) return null;
  const c = s.customer;
  return { sessionId: s.id, expiresAt: s.expiresAt, customer: { id: c.id, tenantId: c.tenantId, name: c.name, phone: c.phone, email: c.email, address: c.address, city: c.city } };
});

/**
 * Sliding renewal (Server Actions / Route Handlers only — cookies cannot be set while a page renders): once less than
 * 15 days are left, the row and both cookies get a fresh 30 days. Returns true when renewed.
 */
export async function renewCustomerSession(session: CustomerSession): Promise<boolean> {
  if (!shouldRenew(session.expiresAt)) return false;
  const token = await currentToken();
  if (!token) return false;
  const expiresAt = new Date(Date.now() + CUSTOMER_SESSION_DAYS * 86_400_000);
  const r = await db.session.updateMany({ where: { id: session.sessionId, kind: "CUSTOMER" }, data: { expiresAt } });
  if (!r.count) return false;
  await setCookies(token, expiresAt);
  return true;
}

/** Clear stale cookies (a session that no longer passes the checks). Server Actions / Route Handlers only. */
export async function clearCustomerCookies(): Promise<void> {
  const jar = await cookies();
  if (jar.get(CUSTOMER_COOKIE)) jar.delete({ name: CUSTOMER_COOKIE, path: "/" });
  if (jar.get(ACCOUNT_HINT_COOKIE)) jar.delete({ name: ACCOUNT_HINT_COOKIE, path: "/" });
}
