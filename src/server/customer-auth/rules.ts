import "server-only";
import { PASSWORD_MAX, PASSWORD_MIN, passwordPolicy } from "@/server/auth/password";
import { normalizePkPhone } from "@/lib/utils";
import { cleanText } from "@/lib/clean-text";
import { CUSTOMER_LOCK_MINUTES, CUSTOMER_MAX_FAILS, RENEW_BELOW_DAYS, TOKEN_PURPOSE, type OrderLinkPurpose } from "./constants";
import type { AccountMessageKey } from "./messages";

/**
 * Pure rules of the customer accounts (no DB, no cookies): input validation, lockout, session / reset-token validity
 * and the "Add a past order" decision. Unit-tested in tests/unit/customer-auth.test.ts.
 */

export type FieldErrors = Record<string, AccountMessageKey>;
export type Checked<T> = { ok: true; data: T } | { ok: false; errors: FieldErrors };

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Pakistani MOBILE number (03xx…) in +923xxxxxxxxx form, or null (landlines are refused: accounts are mobile-first). */
export function pkMobile(raw: unknown): string | null {
  const n = normalizePkPhone(str(raw));
  return n && /^\+923\d{9}$/.test(n) ? n : null;
}

export function normalizeEmail(raw: unknown): string | null {
  const e = str(raw).trim().toLowerCase();
  return e.length <= 254 && EMAIL_RE.test(e) ? e : null;
}

/** Sign-in / reset identifier: an e-mail when it contains "@", otherwise a Pakistani mobile number. */
export type Identifier = { kind: "email"; email: string } | { kind: "phone"; phone: string };
export function parseIdentifier(raw: unknown): Identifier | null {
  const s = str(raw).trim();
  if (!s || s.length > 254) return null;
  if (s.includes("@")) {
    const email = normalizeEmail(s);
    return email ? { kind: "email", email } : null;
  }
  const phone = pkMobile(s);
  return phone ? { kind: "phone", phone } : null;
}

/** Stable, bounded rate-limit key for an identifier (no raw input in bucket names). */
export function identifierKey(id: Identifier): string {
  return id.kind === "email" ? `e:${id.email}` : `p:${id.phone}`;
}

/**
 * The platform password policy (src/server/auth/password.ts) mapped to a localised message key. A password that
 * contains the customer's mobile number (without the leading 0 / +92) is refused as well.
 */
export function passwordIssue(plain: unknown, phone?: string | null): AccountMessageKey | null {
  const p = str(plain);
  const local = phone ? phone.replace(/^\+92/, "") : null; // 3001234567
  const msg = passwordPolicy(p, { username: local });
  if (!msg) return null;
  if (p.length < PASSWORD_MIN) return "passwordShort";
  if (p.length > PASSWORD_MAX) return "passwordLong";
  if (!/[a-zA-Z]/.test(p) || !/\d/.test(p)) return "passwordMix";
  if (local && p.toLowerCase().includes(local)) return "passwordPersonal";
  return "passwordCommon";
}

function nameField(raw: unknown, errors: FieldErrors): string {
  const name = cleanText(str(raw)).trim();
  if (name.length < 2) errors.name = "nameRequired";
  else if (name.length > 80) errors.name = "nameTooLong";
  return name;
}

function optionalEmail(raw: unknown, errors: FieldErrors): string | null {
  const s = str(raw).trim();
  if (!s) return null;
  const e = normalizeEmail(s);
  if (!e) errors.email = "emailInvalid";
  return e;
}

export type RegisterInput = { name: string; phone: string; email: string | null; password: string };
export function checkRegister(input: Record<string, unknown>): Checked<RegisterInput> {
  const errors: FieldErrors = {};
  const name = nameField(input.name, errors);
  const phone = pkMobile(input.phone);
  if (!phone) errors.phone = "phoneInvalid";
  const email = optionalEmail(input.email, errors);
  const password = str(input.password);
  const issue = passwordIssue(password, phone);
  if (issue) errors.password = issue;
  if (!errors.password && str(input.confirm) !== password) errors.confirm = "confirmMismatch";
  const terms = input.terms === true || input.terms === "on" || input.terms === "true";
  if (!terms) errors.terms = "termsRequired";
  return Object.keys(errors).length || !phone ? { ok: false, errors } : { ok: true, data: { name, phone, email, password } };
}

export function checkLogin(input: Record<string, unknown>): Checked<{ id: Identifier; password: string }> {
  const errors: FieldErrors = {};
  const raw = str(input.identifier).trim();
  const id = parseIdentifier(raw);
  if (!raw) errors.identifier = "identifierRequired";
  else if (!id) errors.identifier = "identifierInvalid";
  const password = str(input.password);
  if (!password) errors.password = "passwordRequired";
  else if (password.length > PASSWORD_MAX) errors.password = "passwordLong";
  return Object.keys(errors).length || !id ? { ok: false, errors } : { ok: true, data: { id, password } };
}

export function checkNewPassword(input: Record<string, unknown>, phone?: string | null): Checked<{ password: string }> {
  const errors: FieldErrors = {};
  const password = str(input.password);
  const issue = passwordIssue(password, phone);
  if (issue) errors.password = issue;
  if (!errors.password && str(input.confirm) !== password) errors.confirm = "confirmMismatch";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data: { password } };
}

export type ProfileInput = { name: string; email: string | null; address: string | null; city: string | null };
export function checkProfile(input: Record<string, unknown>): Checked<ProfileInput> {
  const errors: FieldErrors = {};
  const name = nameField(input.name, errors);
  const email = optionalEmail(input.email, errors);
  const address = cleanText(str(input.address), { multiline: true }).trim();
  if (address.length > 300) errors.address = "addressTooLong";
  const city = cleanText(str(input.city)).trim();
  if (city.length > 60) errors.city = "cityTooLong";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data: { name, email, address: address || null, city: city || null } };
}

/** "ORD-1024", "#1024", "1024" → 1024 (same parsing as the public order tracker). */
export function parseOrderNumber(raw: unknown): number | null {
  const n = parseInt(str(raw).replace(/\D/g, ""), 10);
  return Number.isFinite(n) && n > 0 && n <= 1_000_000_000 ? n : null;
}

export function checkClaim(input: Record<string, unknown>): Checked<{ number: number; phone: string }> {
  const errors: FieldErrors = {};
  const number = parseOrderNumber(input.number);
  if (!number) errors.number = "orderNumberInvalid";
  const phone = pkMobile(input.phone);
  if (!phone) errors.phone = "phoneInvalid";
  return Object.keys(errors).length || !number || !phone ? { ok: false, errors } : { ok: true, data: { number, phone } };
}

/* ───────────── lockout ───────────── */

export function isLocked(lockedUntil: Date | null | undefined, now = new Date()): boolean {
  return Boolean(lockedUntil && lockedUntil > now);
}

/** Counter update after a wrong password: the 5th failure pauses sign-in for 15 minutes. */
export function failedLoginUpdate(previousFails: number, now = new Date()): { failedLogins: number; lockedUntil: Date | null } {
  const failedLogins = previousFails + 1;
  return { failedLogins, lockedUntil: failedLogins >= CUSTOMER_MAX_FAILS ? new Date(now.getTime() + CUSTOMER_LOCK_MINUTES * 60_000) : null };
}

/* ───────────── sessions ───────────── */

export type SessionRow = {
  kind: string;
  tenantId: string | null;
  expiresAt: Date;
  customer: { tenantId: string; isActive: boolean; passwordHash: string | null } | null;
};

/**
 * A storefront session counts only when it is a CUSTOMER session, not expired, issued on this tenant, for an active
 * customer of this tenant that still has an account (password). Checked on every request.
 */
export function sessionUsable(s: SessionRow | null | undefined, tenantId: string, now = new Date()): boolean {
  if (!s || s.kind !== "CUSTOMER" || !s.customer) return false;
  if (s.expiresAt <= now) return false;
  if (!tenantId || s.tenantId !== tenantId || s.customer.tenantId !== tenantId) return false;
  return s.customer.isActive && Boolean(s.customer.passwordHash);
}

/** Sliding renewal: extend once less than RENEW_BELOW_DAYS are left. */
export function shouldRenew(expiresAt: Date, now = new Date()): boolean {
  return expiresAt.getTime() - now.getTime() < RENEW_BELOW_DAYS * 86_400_000;
}

/* ───────────── reset tokens ───────────── */

export type TokenRow = { tenantId: string; purpose: string; expiresAt: Date; usedAt: Date | null };
export function resetTokenUsable(row: TokenRow | null | undefined, tenantId: string, now = new Date()): boolean {
  return Boolean(row && row.purpose === TOKEN_PURPOSE.passwordReset && row.tenantId === tenantId && !row.usedAt && row.expiresAt > now);
}

export const RESET_TOKEN_RE = /^[A-Za-z0-9_-]{40,48}$/;

/* ───────────── "Add a past order" ───────────── */

export type ClaimOrder = { id: string; tenantId: string; number: number; customerPhone: string };
export type ClaimLink = { customerId: string; purpose: string } | null;
export type ClaimDecision = "link" | "already" | "not_found";

/**
 * Ownership proof for a past (guest) order: the order number AND the full mobile number it was placed with, i.e. the
 * same proof the public order tracker accepts (getOrderStatus). Anything else — unknown number, other tenant, phone
 * mismatch, or an order already linked to ANOTHER account — is the same generic "not_found", so the form never
 * reveals whether an order exists or who holds it.
 */
export function claimDecision(input: { order: ClaimOrder | null; link: ClaimLink; tenantId: string; customerId: string; phone: string }): ClaimDecision {
  const { order, link } = input;
  if (!order || order.tenantId !== input.tenantId || order.customerPhone !== input.phone) return "not_found";
  if (link) return link.customerId === input.customerId ? "already" : "not_found";
  return "link";
}

/** Personal details of a linked order are shown in full only for orders placed while signed in. */
export function showsFullDetails(purpose: OrderLinkPurpose | string): boolean {
  return purpose === TOKEN_PURPOSE.orderPlaced;
}
