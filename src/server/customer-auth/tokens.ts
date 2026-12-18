import "server-only";
import { db } from "@/server/db";
import { hmacHex } from "@/server/auth/hmac";
import { LINK_EXPIRES_AT, ORDER_LINK_PREFIX, RESET_TOKEN_MINUTES, TOKEN_PURPOSE, orderLinkKey, type OrderLinkPurpose } from "./constants";
import { RESET_TOKEN_RE, resetTokenUsable } from "./rules";
import type { Prisma } from "@/generated/prisma/client";

/**
 * CustomerToken rows: password-reset tokens (single use, 30 minutes, only the keyed hash is stored) and the
 * account ↔ order links (see constants.ts TOKEN_PURPOSE for why links live in this table).
 */

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Keyed hash of a reset token: domain-separated from session hashes ("customer-reset" ≠ "session"). */
export function hashResetToken(token: string): Promise<string> {
  return hmacHex("customer-reset", token);
}

/**
 * New reset token for a customer. Any older unused reset token of that customer is deleted first, so only the latest
 * e-mail works. Returns the raw token (goes into the e-mail link only).
 */
export async function createResetToken(customerId: string, tenantId: string): Promise<string> {
  await db.customerToken.deleteMany({ where: { customerId, purpose: TOKEN_PURPOSE.passwordReset } });
  const token = randomToken();
  await db.customerToken.create({
    data: { tenantId, customerId, purpose: TOKEN_PURPOSE.passwordReset, tokenHash: await hashResetToken(token), expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60_000) },
  });
  return token;
}

/** Is this raw token a live reset token of the tenant? (no side effects; the reset page uses it to pick its view) */
export async function peekResetToken(token: string | null | undefined, tenantId: string): Promise<boolean> {
  if (!token || !RESET_TOKEN_RE.test(token)) return false;
  const row = await db.customerToken.findUnique({ where: { tokenHash: await hashResetToken(token) }, select: { tenantId: true, purpose: true, expiresAt: true, usedAt: true } });
  return resetTokenUsable(row, tenantId);
}

/**
 * Consume a reset token: one conditional UPDATE (unused, not expired, right tenant and purpose) marks it used, so two
 * concurrent submits can never both succeed. Returns the customer id, or null when the token is not usable.
 */
export async function consumeResetToken(token: string | null | undefined, tenantId: string, tx: Prisma.TransactionClient | typeof db = db): Promise<string | null> {
  if (!token || !RESET_TOKEN_RE.test(token)) return null;
  const tokenHash = await hashResetToken(token);
  const now = new Date();
  const r = await tx.customerToken.updateMany({ where: { tokenHash, tenantId, purpose: TOKEN_PURPOSE.passwordReset, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
  if (r.count !== 1) return null;
  const row = await tx.customerToken.findUnique({ where: { tokenHash }, select: { customerId: true } });
  return row?.customerId ?? null;
}

/** Drop every unused reset token of a customer (after a reset or a store-set temporary password). */
export async function dropResetTokens(customerId: string, tx: Prisma.TransactionClient | typeof db = db): Promise<void> {
  await tx.customerToken.deleteMany({ where: { customerId, purpose: TOKEN_PURPOSE.passwordReset } });
}

/**
 * Filter of the reset-token purge. Only purpose "password_reset" rows that expired or were used can match; a row whose
 * tokenHash carries the order-link prefix is excluded explicitly as well, so the account ↔ order link rows (purpose
 * "order_*", tokenHash "order:<id>", expiresAt 2999-12-31) survive every purge, whatever their dates.
 */
export function resetPurgeWhere(now: Date) {
  return {
    purpose: TOKEN_PURPOSE.passwordReset,
    NOT: { tokenHash: { startsWith: ORDER_LINK_PREFIX } },
    OR: [{ expiresAt: { lt: now } }, { usedAt: { not: null } }],
  } satisfies Prisma.CustomerTokenWhereInput;
}

/** Cron clean-up (GET /api/cron/maintenance): deletes expired or used password-reset tokens. Returns the count. */
export async function purgeExpiredResetTokens(now: Date = new Date()): Promise<number> {
  const res = await db.customerToken.deleteMany({ where: resetPurgeWhere(now) });
  return res.count;
}

/** Link an order to an account (inside the caller's transaction). The unique tokenHash keeps one account per order. */
export function linkOrderData(input: { tenantId: string; customerId: string; orderId: string; purpose: OrderLinkPurpose; at?: Date }) {
  return {
    tenantId: input.tenantId,
    customerId: input.customerId,
    purpose: input.purpose,
    tokenHash: orderLinkKey(input.orderId),
    expiresAt: LINK_EXPIRES_AT,
    usedAt: input.at ?? new Date(),
  };
}
