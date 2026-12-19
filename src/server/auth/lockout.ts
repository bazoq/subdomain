/**
 * Login lockout rules shared by the tenant admin and super admin logins (src/server/auth/actions.ts).
 * Pure functions (no DB): the caller reads the account row, asks here, and writes the result.
 */

export const MAX_FAILS = 5;
export const LOCK_MINUTES = 15;

type LockFields = { failedLogins: number; lockedUntil: Date | null };

/** True while a lock is in force. An expired lock does not count. */
export function isLocked(user: LockFields | null | undefined, now: Date = new Date()): boolean {
  return Boolean(user?.lockedUntil && user.lockedUntil > now);
}

/**
 * The row update after one more wrong password on an active, not-locked account.
 * A lock that has already expired starts a fresh count: without this, the first wrong password after the
 * 15 minutes would make failedLogins 6 and lock the account again at once.
 */
export function failedLoginUpdate(user: LockFields, now: Date = new Date()): { failedLogins: number; lockedUntil: Date | null } {
  const expired = Boolean(user.lockedUntil && user.lockedUntil <= now);
  const failedLogins = (expired ? 0 : user.failedLogins) + 1;
  return { failedLogins, lockedUntil: failedLogins >= MAX_FAILS ? new Date(now.getTime() + LOCK_MINUTES * 60_000) : null };
}
