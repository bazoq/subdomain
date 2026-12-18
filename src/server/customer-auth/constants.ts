/**
 * Storefront customer accounts (workstream C3): shared constants. Pure: safe for client components, server code and
 * unit tests (no Next / DB imports).
 */

/** Session lifetime; the session is renewed (sliding) once less than RENEW_BELOW_DAYS are left. */
export const CUSTOMER_SESSION_DAYS = 30;
export const RENEW_BELOW_DAYS = 15;

/** Failed sign-ins before the account is paused, and for how long. */
export const CUSTOMER_MAX_FAILS = 5;
export const CUSTOMER_LOCK_MINUTES = 15;

/** Password reset links: single use, 30 minutes. */
export const RESET_TOKEN_MINUTES = 30;

/**
 * Non-sensitive, JS-readable cookie ("1") set next to the httpOnly session cookie. The ISR-cached header reads it in
 * the browser to show a signed-in hint; it grants nothing (every server check uses the session cookie).
 */
export const ACCOUNT_HINT_COOKIE = "sf_account";

/** Short-lived httpOnly cookie that carries a password-reset token from the e-mail link to the reset form. */
export const RESET_COOKIE = "sf_reset";

/**
 * CustomerToken purposes. `password_reset` rows are real single-use tokens (HMAC hash in tokenHash).
 *
 * The two ORDER_LINK purposes are NOT tokens: they are the account ↔ order links (no schema change was allowed for
 * C3, see docs/work-log/blades-01-production/accounts.md). One row per linked order, `tokenHash` = "order:<orderId>"
 * (the column is unique, so an order belongs to at most one account), `expiresAt` = LINK_EXPIRES_AT (never purged),
 * `usedAt` = when it was linked. Never delete these rows in token clean-ups: filter by purpose.
 *  - order_placed:  placed while signed in to the account → full order details.
 *  - order_claimed: added through "Add a past order" (order number + phone, the same proof the public tracker accepts)
 *    → the same masked personal details as the order link.
 */
export const TOKEN_PURPOSE = {
  passwordReset: "password_reset",
  orderPlaced: "order_placed",
  orderClaimed: "order_claimed",
} as const;
export const ORDER_LINK_PURPOSES = [TOKEN_PURPOSE.orderPlaced, TOKEN_PURPOSE.orderClaimed] as const;
export type OrderLinkPurpose = (typeof ORDER_LINK_PURPOSES)[number];

export const LINK_EXPIRES_AT = new Date("2999-12-31T00:00:00.000Z");
export const ORDER_LINK_PREFIX = "order:";

export function orderLinkKey(orderId: string): string {
  return `${ORDER_LINK_PREFIX}${orderId}`;
}

export function orderIdFromLinkKey(key: string): string | null {
  return key.startsWith(ORDER_LINK_PREFIX) && key.length > ORDER_LINK_PREFIX.length ? key.slice(ORDER_LINK_PREFIX.length) : null;
}

/** Account pages (all under /account). */
export const ACCOUNT_PATHS = {
  home: "/account",
  login: "/account/login",
  register: "/account/register",
  forgot: "/account/forgot",
  reset: "/account/reset",
  orders: "/account/orders",
  profile: "/account/profile",
} as const;
