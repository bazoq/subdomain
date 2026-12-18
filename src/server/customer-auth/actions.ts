"use server";

/**
 * Storefront customer-account Server Actions (tenant host). Every action resolves the tenant from the request host,
 * answers in the visitor's language, and never trusts ids from the body for ownership: the customer comes from the
 * session, orders from the account's links.
 */
import { after } from "next/server";
import { cookies } from "next/headers";
import { db, isUniqueViolation } from "@/server/db";
import { env } from "@/config/env";
import { DUMMY_HASH, hashPassword, verifyPassword } from "@/server/auth/password";
import { safeRedirectPath } from "@/server/auth/redirect";
import { requireRequestTenant, currentLang } from "@/server/site";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { audit } from "@/server/audit";
import { sendEmail } from "@/server/notify";
import { hasModule } from "@/modules/shared/module-gate";
import { fail, success, type ActionResult } from "@/lib/action-result";
import { formatPkPhone } from "@/lib/utils";
import { t, type Lang, type LocalizedString } from "@/lib/i18n";
import { errorFields, log } from "@/lib/log";
import { orderLabel, effectivePrice, maxQtyFor } from "@/modules/ecommerce/pricing";
import { getHiddenCategoryIds } from "@/modules/ecommerce/queries";
import { productCategoryVisible } from "@/modules/ecommerce/product-visibility";
import { toProductDTO } from "@/modules/ecommerce/mappers";
import { CHECKOUT_CONSENT_VERSION } from "@/modules/ecommerce/consent";
import type { CartItem } from "@/modules/ecommerce/types";
import type { TenantContext } from "@/server/tenant";
import { ACCOUNT_PATHS, RESET_COOKIE, RESET_TOKEN_MINUTES, TOKEN_PURPOSE, orderLinkKey } from "./constants";
import { cm } from "./messages";
import {
  checkClaim,
  checkLogin,
  checkNewPassword,
  checkProfile,
  checkRegister,
  claimDecision,
  failedLoginUpdate,
  identifierKey,
  isLocked,
  parseIdentifier,
  resetTokenUsable,
  RESET_TOKEN_RE,
  type FieldErrors,
  type Identifier,
} from "./rules";
import { createCustomerSession, destroyCustomerSession, getCustomerSession, renewCustomerSession, revokeCustomerSessions, type CustomerSession } from "./session";
import { consumeResetToken, createResetToken, dropResetTokens, hashResetToken, linkOrderData } from "./tokens";
import { getAccountOrder } from "./orders";

type Ctx = { tc: TenantContext; lang: Lang };

/** Tenant + language for a customer action, or a localised failure (no shop module / suspended store). */
async function context(): Promise<{ ok: true; ctx: Ctx } | { ok: false; res: ActionResult<never> }> {
  const tc = await requireRequestTenant();
  const lang = await currentLang();
  if (!hasModule(tc, "ecommerce")) return { ok: false, res: fail(cm("unavailable", lang)) };
  if (tc.tenant.status === "SUSPENDED") return { ok: false, res: fail(cm("storeUnavailable", lang)) };
  return { ok: true, ctx: { tc, lang } };
}

function fieldFail(errors: FieldErrors, lang: Lang): ActionResult<never> {
  const fieldErrors: Record<string, string> = {};
  for (const [k, v] of Object.entries(errors)) fieldErrors[k] = cm(v, lang);
  return fail(cm("fixFields", lang), fieldErrors);
}

/** SHA-256 prefix of an identifier for rate-limit buckets (no raw phone / e-mail in bucket names). */
async function bucketKey(prefix: string, ident: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ident));
  const hex = Array.from(new Uint8Array(digest).slice(0, 12))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${prefix}:${hex}`;
}

const accountSelect = { id: true, tenantId: true, name: true, phone: true, email: true, passwordHash: true, isActive: true, failedLogins: true, lockedUntil: true } as const;

/** The ACCOUNT (customer row with a password) behind a phone / e-mail, or null. An e-mail shared by two accounts → null. */
async function findAccount(tenantId: string, id: Identifier) {
  if (id.kind === "phone") {
    const row = await db.customer.findUnique({ where: { tenantId_phone: { tenantId, phone: id.phone } }, select: accountSelect });
    return row?.passwordHash ? row : null;
  }
  const rows = await db.customer.findMany({ where: { tenantId, email: { equals: id.email, mode: "insensitive" }, passwordHash: { not: null } }, select: accountSelect, take: 2 });
  return rows.length === 1 ? rows[0] : null;
}

/** Another account of this tenant already uses this e-mail (e-mail sign-in must stay unambiguous). */
async function emailInUse(tenantId: string, email: string, exceptId?: string): Promise<boolean> {
  const hit = await db.customer.findFirst({
    where: { tenantId, email: { equals: email, mode: "insensitive" }, passwordHash: { not: null }, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { id: true },
  });
  return Boolean(hit);
}

async function requireSession(ctx: Ctx): Promise<CustomerSession | null> {
  return getCustomerSession(ctx.tc.tenant.id);
}

const nextPath = (raw: unknown) => safeRedirectPath(typeof raw === "string" ? raw : null, ACCOUNT_PATHS.home);
const asRecord = (input: unknown): Record<string, unknown> => (input && typeof input === "object" ? (input as Record<string, unknown>) : {});

/* ═══════════════════════════════ register / sign in / sign out ═══════════════════════════════ */

/**
 * Create an account. A guest CRM row that already exists for the phone (created by an earlier guest order) becomes the
 * account: its password is set and its name / e-mail / address / city are REPLACED by what the registrant typed, so
 * nothing a previous guest entered with that phone is shown to the new account. Its past orders are NOT linked: they
 * are added only through "Add a past order" (number + phone), because registration does not prove the phone.
 */
export async function registerCustomer(input: unknown): Promise<ActionResult<{ next: string }>> {
  const c = await context();
  if (!c.ok) return c.res;
  const { tc, lang } = c.ctx;
  const body = asRecord(input);
  if (typeof body.website === "string" && body.website) return success(cm("registered", lang), { next: ACCOUNT_PATHS.home });
  const checked = checkRegister(body);
  if (!checked.ok) return fieldFail(checked.errors, lang);
  const d = checked.data;
  const tid = tc.tenant.id;

  const ip = await clientIp();
  const [byIp, byPhone] = await Promise.all([
    rateLimit({ bucket: `acct:register:${ip}`, limit: 10, windowSec: 3600, tenantId: tid }),
    rateLimit({ bucket: await bucketKey("acct:register:id", d.phone), limit: 5, windowSec: 3600, tenantId: tid }),
  ]);
  if (!byIp.ok || !byPhone.ok) return fail(cm("tooMany", lang));

  // hash first: the response time does not depend on whether the phone / e-mail are taken
  const passwordHash = await hashPassword(d.password);
  if (d.email && (await emailInUse(tid, d.email))) return fail(cm("registerUnavailable", lang));

  try {
    const existing = await db.customer.findUnique({ where: { tenantId_phone: { tenantId: tid, phone: d.phone } }, select: { id: true, passwordHash: true, isActive: true } });
    let customerId: string;
    if (existing) {
      // an account already, or a customer the store deactivated
      if (existing.passwordHash || !existing.isActive) return fail(cm("registerUnavailable", lang));
      // conditional update: two registrations racing for the same guest row → only one wins
      const r = await db.customer.updateMany({
        where: { id: existing.id, tenantId: tid, passwordHash: null },
        data: { passwordHash, name: d.name, email: d.email, address: null, city: null, emailVerifiedAt: null, failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() },
      });
      if (!r.count) return fail(cm("registerUnavailable", lang));
      customerId = existing.id;
    } else {
      const created = await db.customer.create({ data: { tenantId: tid, phone: d.phone, name: d.name, email: d.email, passwordHash, lastLoginAt: new Date() }, select: { id: true } });
      customerId = created.id;
    }
    await createCustomerSession(customerId, tid);
    await audit({ tenantId: tid, actorKind: "CUSTOMER", actorId: customerId, actorName: d.name, action: "customer.register", entity: "customer", entityId: customerId, meta: { guestRow: Boolean(existing), termsVersion: CHECKOUT_CONSENT_VERSION } });
    return success(cm("registered", lang), { next: nextPath(body.next) });
  } catch (e) {
    if (isUniqueViolation(e)) return fail(cm("registerUnavailable", lang));
    log.error("account.register_failed", { tenantId: tid, ...errorFields(e) });
    return fail(cm("somethingWrong", lang));
  }
}

/**
 * Sign in with mobile number or e-mail + password. Unknown account, wrong password, locked or deactivated account: the
 * same message and a bcrypt compare in every case (DUMMY_HASH without an account), so neither wording nor timing tells
 * them apart. The 5th wrong password pauses sign-in for 15 minutes.
 */
export async function loginCustomer(input: unknown): Promise<ActionResult<{ next: string }>> {
  const c = await context();
  if (!c.ok) return c.res;
  const { tc, lang } = c.ctx;
  const body = asRecord(input);
  const checked = checkLogin(body);
  if (!checked.ok) return fieldFail(checked.errors, lang);
  const { id, password } = checked.data;
  const tid = tc.tenant.id;

  const ip = await clientIp();
  const [byIp, byAccount] = await Promise.all([
    rateLimit({ bucket: `acct:login:${ip}`, limit: 20, windowSec: 600, tenantId: tid }),
    rateLimit({ bucket: await bucketKey("acct:login:id", identifierKey(id)), limit: 10, windowSec: 900, tenantId: tid }),
  ]);
  if (!byIp.ok || !byAccount.ok) return fail(cm("tooMany", lang));

  const user = await findAccount(tid, id);
  const locked = isLocked(user?.lockedUntil);
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !user.isActive || locked || !ok) {
    if (user && user.isActive && !locked) {
      const next = failedLoginUpdate(user.failedLogins);
      await db.customer.update({ where: { id: user.id }, data: next });
      if (next.lockedUntil) await audit({ tenantId: tid, actorKind: "CUSTOMER", actorId: user.id, actorName: user.name, action: "customer.locked", entity: "customer", entityId: user.id, meta: { fails: next.failedLogins } });
    }
    return fail(cm("loginFailed", lang));
  }
  await db.customer.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  await createCustomerSession(user.id, tid);
  return success(undefined, { next: nextPath(body.next) });
}

export async function logoutCustomer(): Promise<ActionResult<{ next: string }>> {
  await destroyCustomerSession();
  return success(undefined, { next: "/" });
}

/* ═══════════════════════════════ password reset ═══════════════════════════════ */

function resetEmail(store: string, link: string, lang: Lang): { subject: string; text: string } {
  if (lang === "ur") {
    return {
      subject: `${store}: نیا پاس ورڈ چنیں`,
      text: [
        "السلام علیکم،",
        "",
        `کسی نے ${store} پر آپ کے اکاؤنٹ کا پاس ورڈ ری سیٹ کرنے کی درخواست کی ہے۔ نیا پاس ورڈ چننے کے لیے یہ لنک کھولیں:`,
        link,
        "",
        `یہ لنک ایک بار کام کرتا ہے اور ${RESET_TOKEN_MINUTES} منٹ میں ختم ہو جاتا ہے۔ اگر یہ درخواست آپ نے نہیں کی تو یہ ای میل نظر انداز کر دیں، آپ کا پاس ورڈ نہیں بدلے گا۔`,
      ].join("\n"),
    };
  }
  return {
    subject: `${store}: choose a new password`,
    text: [
      "Hello,",
      "",
      `Someone asked to reset the password of your account at ${store}. Open this link to choose a new password:`,
      link,
      "",
      `The link works once and expires in ${RESET_TOKEN_MINUTES} minutes. If you did not ask for this, ignore this email: your password stays the same.`,
    ].join("\n"),
  };
}

/**
 * "Forgot password": always the same answer. When the identifier belongs to an account that has an e-mail and e-mail
 * is configured (Resend), a single-use 30-minute link is sent — after the response (`after`), so the response time
 * does not reveal whether that happened.
 */
export async function requestPasswordReset(input: unknown): Promise<ActionResult> {
  const c = await context();
  if (!c.ok) return c.res;
  const { tc, lang } = c.ctx;
  const body = asRecord(input);
  const raw = typeof body.identifier === "string" ? body.identifier.trim() : "";
  const id = parseIdentifier(raw);
  if (!id) return fieldFail({ identifier: raw ? "identifierInvalid" : "identifierRequired" }, lang);
  const tid = tc.tenant.id;
  const ip = await clientIp();
  const [byIp, byAccount] = await Promise.all([
    rateLimit({ bucket: `acct:forgot:${ip}`, limit: 10, windowSec: 900, tenantId: tid }),
    rateLimit({ bucket: await bucketKey("acct:forgot:id", identifierKey(id)), limit: 3, windowSec: 3600, tenantId: tid }),
  ]);
  if (!byIp.ok || !byAccount.ok) return fail(cm("tooMany", lang));

  if (env.RESEND_API_KEY) {
    const proto = tc.host.includes("localhost") ? "http" : "https";
    const store = tc.tenant.name;
    after(async () => {
      try {
        const user = await findAccount(tid, id);
        if (!user || !user.isActive || !user.email) return;
        const token = await createResetToken(user.id, tid);
        const link = `${proto}://${tc.host}/api/account/reset?token=${encodeURIComponent(token)}`;
        const mail = resetEmail(store, link, lang);
        await sendEmail(user.email, mail.subject, mail.text, undefined, { trustedHosts: [tc.host] });
        await audit({ tenantId: tid, actorKind: "CUSTOMER", actorId: user.id, actorName: user.name, action: "customer.reset_requested", entity: "customer", entityId: user.id });
      } catch (e) {
        log.error("account.reset_mail_failed", { tenantId: tid, ...errorFields(e) });
      }
    });
  }
  return success(cm("resetRequested", lang));
}

/**
 * Set a new password with the reset token that /api/account/reset moved from the e-mail link into the httpOnly
 * `sf_reset` cookie (the token never sits in a page URL that analytics tags could read). The token is consumed with
 * one conditional update (single use); all sessions of the customer are revoked and a fresh one is started.
 */
export async function resetPassword(input: unknown): Promise<ActionResult<{ next: string }>> {
  const c = await context();
  if (!c.ok) return c.res;
  const { tc, lang } = c.ctx;
  const tid = tc.tenant.id;
  const ip = await clientIp();
  const rl = await rateLimit({ bucket: `acct:reset:${ip}`, limit: 10, windowSec: 900, tenantId: tid });
  if (!rl.ok) return fail(cm("tooMany", lang));

  const jar = await cookies();
  const token = jar.get(RESET_COOKIE)?.value ?? "";
  if (!RESET_TOKEN_RE.test(token)) return fail(cm("resetInvalid", lang));
  const row = await db.customerToken.findUnique({
    where: { tokenHash: await hashResetToken(token) },
    select: { tenantId: true, purpose: true, expiresAt: true, usedAt: true, customerId: true, customer: { select: { phone: true, name: true, isActive: true } } },
  });
  if (!row || !resetTokenUsable(row, tid) || !row.customer.isActive) return fail(cm("resetInvalid", lang));
  const checked = checkNewPassword(asRecord(input), row.customer.phone);
  if (!checked.ok) return fieldFail(checked.errors, lang);
  const passwordHash = await hashPassword(checked.data.password);

  const customerId = await db.$transaction(async (tx) => {
    const consumed = await consumeResetToken(token, tid, tx);
    if (!consumed || consumed !== row.customerId) return null;
    await tx.customer.update({ where: { id: consumed }, data: { passwordHash, failedLogins: 0, lockedUntil: null } });
    await dropResetTokens(consumed, tx);
    return consumed;
  });
  if (!customerId) return fail(cm("resetInvalid", lang));
  jar.delete({ name: RESET_COOKIE, path: "/" });
  await revokeCustomerSessions(customerId);
  await createCustomerSession(customerId, tid);
  await audit({ tenantId: tid, actorKind: "CUSTOMER", actorId: customerId, actorName: row.customer.name, action: "customer.password_reset", entity: "customer", entityId: customerId });
  return success(cm("passwordChanged", lang), { next: ACCOUNT_PATHS.home });
}

/* ═══════════════════════════════ signed-in: profile, password ═══════════════════════════════ */

export async function updateProfile(input: unknown): Promise<ActionResult> {
  const c = await context();
  if (!c.ok) return c.res;
  const { tc, lang } = c.ctx;
  const session = await requireSession(c.ctx);
  if (!session) return fail(cm("signInFirst", lang));
  const checked = checkProfile(asRecord(input));
  if (!checked.ok) return fieldFail(checked.errors, lang);
  const d = checked.data;
  const tid = tc.tenant.id;
  const rl = await rateLimit({ bucket: `acct:profile:${session.customer.id}`, limit: 20, windowSec: 3600, tenantId: tid });
  if (!rl.ok) return fail(cm("tooMany", lang));
  if (d.email && (await emailInUse(tid, d.email, session.customer.id))) return fail(cm("fixFields", lang), { email: cm("emailTaken", lang) });
  const emailChanged = (d.email ?? "") !== (session.customer.email ?? "").toLowerCase();
  await db.customer.update({
    where: { id: session.customer.id },
    data: { name: d.name, email: d.email, address: d.address, city: d.city, ...(emailChanged ? { emailVerifiedAt: null } : {}) },
  });
  await renewCustomerSession(session).catch(() => false);
  return success(cm("profileSaved", lang));
}

export async function changePassword(input: unknown): Promise<ActionResult> {
  const c = await context();
  if (!c.ok) return c.res;
  const { tc, lang } = c.ctx;
  const session = await requireSession(c.ctx);
  if (!session) return fail(cm("signInFirst", lang));
  const body = asRecord(input);
  const tid = tc.tenant.id;
  const rl = await rateLimit({ bucket: `acct:password:${session.customer.id}`, limit: 10, windowSec: 3600, tenantId: tid });
  if (!rl.ok) return fail(cm("tooMany", lang));
  const row = await db.customer.findUnique({ where: { id: session.customer.id }, select: { passwordHash: true } });
  const current = typeof body.current === "string" ? body.current : "";
  const errors: FieldErrors = {};
  if (!current) errors.current = "passwordRequired";
  const checked = checkNewPassword(body, session.customer.phone);
  if (!checked.ok) Object.assign(errors, checked.errors);
  if (Object.keys(errors).length || !checked.ok) return fieldFail(errors, lang);
  if (!(await verifyPassword(current, row?.passwordHash ?? DUMMY_HASH))) return fail(cm("fixFields", lang), { current: cm("currentPasswordWrong", lang) });
  await db.customer.update({ where: { id: session.customer.id }, data: { passwordHash: await hashPassword(checked.data.password), failedLogins: 0, lockedUntil: null } });
  await dropResetTokens(session.customer.id);
  // other browsers / devices are signed out; this one stays signed in
  await revokeCustomerSessions(session.customer.id, session.sessionId);
  await audit({ tenantId: tid, actorKind: "CUSTOMER", actorId: session.customer.id, actorName: session.customer.name, action: "customer.password_changed", entity: "customer", entityId: session.customer.id });
  return success(cm("passwordChanged", lang));
}

/* ═══════════════════════════════ signed-in: orders ═══════════════════════════════ */

/**
 * "Add a past order": order number + the mobile number used for it (the public tracker's proof). On success the order
 * is linked to the account (link row + Order.customerId). Rate-limited per account, IP and order number; every failure
 * is the same message (see claimDecision).
 */
export async function claimOrder(input: unknown): Promise<ActionResult<{ number: number }>> {
  const c = await context();
  if (!c.ok) return c.res;
  const { tc, lang } = c.ctx;
  const session = await requireSession(c.ctx);
  if (!session) return fail(cm("signInFirst", lang));
  const checked = checkClaim(asRecord(input));
  if (!checked.ok) return fieldFail(checked.errors, lang);
  const { number, phone } = checked.data;
  const tid = tc.tenant.id;
  const customerId = session.customer.id;
  const ip = await clientIp();
  const [byCustomer, byIp, byOrder] = await Promise.all([
    rateLimit({ bucket: `acct:claim:c:${customerId}`, limit: 10, windowSec: 3600, tenantId: tid }),
    rateLimit({ bucket: `acct:claim:ip:${ip}`, limit: 20, windowSec: 3600, tenantId: tid }),
    rateLimit({ bucket: `acct:claim:n:${number}`, limit: 5, windowSec: 3600, tenantId: tid }),
  ]);
  if (!byCustomer.ok || !byIp.ok || !byOrder.ok) return fail(cm("tooMany", lang));

  const label = orderLabel(tc.settings.commerce.orderPrefix, number);
  const order = await db.order.findFirst({ where: { tenantId: tid, number }, select: { id: true, tenantId: true, number: true, customerPhone: true } });
  const link = order ? await db.customerToken.findUnique({ where: { tokenHash: orderLinkKey(order.id) }, select: { customerId: true, purpose: true } }) : null;
  const decision = claimDecision({ order, link, tenantId: tid, customerId, phone });
  if (decision === "already") return success(cm("claimAlready", lang, { label }), { number });
  if (decision !== "link" || !order) return fail(cm("claimNotFound", lang));
  try {
    await db.$transaction(async (tx) => {
      await tx.customerToken.create({ data: linkOrderData({ tenantId: tid, customerId, orderId: order.id, purpose: TOKEN_PURPOSE.orderClaimed }) });
      await tx.order.updateMany({ where: { id: order.id, tenantId: tid }, data: { customerId } });
    });
  } catch (e) {
    // another account linked it a moment earlier: same answer as any other failure
    if (isUniqueViolation(e)) return fail(cm("claimNotFound", lang));
    throw e;
  }
  await audit({ tenantId: tid, actorKind: "CUSTOMER", actorId: customerId, actorName: session.customer.name, action: "customer.order_claimed", entity: "order", entityId: order.id, meta: { number } });
  return success(cm("claimAdded", lang, { label }), { number });
}

/** Cart lines to put an account order's items back in the cart, at today's prices; unavailable items are skipped. */
export async function reorderItems(number: unknown): Promise<ActionResult<{ lines: CartItem[]; skipped: number }>> {
  const c = await context();
  if (!c.ok) return c.res;
  const { tc, lang } = c.ctx;
  const session = await requireSession(c.ctx);
  if (!session) return fail(cm("signInFirst", lang));
  const n = typeof number === "number" ? number : parseInt(String(number ?? ""), 10);
  const order = await getAccountOrder(tc.tenant.id, session.customer.id, n, lang);
  if (!order) return fail(cm("reorderNone", lang));
  const ids = Array.from(new Set(order.items.map((i) => i.productId).filter((x): x is string => !!x)));
  const [products, hiddenIds] = ids.length
    ? await Promise.all([db.product.findMany({ where: { tenantId: tc.tenant.id, id: { in: ids }, isActive: true }, include: { variants: true } }), getHiddenCategoryIds(tc.tenant.id)])
    : [[], []];
  // a product of a paused category is not sold (product-visibility.ts): skipped like a paused product, as checkout would refuse it
  const hidden = new Set(hiddenIds);
  const byId = new Map(products.filter((p) => productCategoryVisible(p.categoryId, hidden)).map((p) => [p.id, toProductDTO(p)]));
  const lines: CartItem[] = [];
  let skipped = 0;
  for (const item of order.items) {
    const p = item.productId ? byId.get(item.productId) : undefined;
    const variant = p && item.variantId ? p.variants.find((v) => v.id === item.variantId && v.isActive) : null;
    // the product is gone / paused, the variant is gone, or a product that now has options lost its option
    if (!p || (item.variantId && !variant) || (!item.variantId && p.variants.some((v) => v.isActive))) {
      skipped++;
      continue;
    }
    const maxQty = maxQtyFor(p, variant);
    if (maxQty <= 0) {
      skipped++;
      continue;
    }
    lines.push({
      productId: p.id,
      ...(variant ? { variantId: variant.id, variantName: variant.name } : {}),
      slug: p.slug,
      name: t(p.name as LocalizedString, lang) || (p.name as { en: string }).en,
      imageUrl: variant?.imageUrl || p.images[0] || undefined,
      unitPrice: effectivePrice(p, variant),
      qty: Math.min(item.quantity, maxQty),
      requiresPrescription: p.requiresPrescription,
      maxQty,
    });
  }
  if (!lines.length) return fail(cm("reorderNone", lang));
  const message = skipped === 0 ? cm("reorderDone", lang) : skipped === 1 ? cm("reorderPartialOne", lang) : cm("reorderPartial", lang, { n: skipped });
  return success(message, { lines, skipped });
}

/* ═══════════════════════════════ checkout prefill ═══════════════════════════════ */

export type CheckoutPrefill = { signedIn: boolean; name: string; phone: string; email: string; address: string; city: string };

/**
 * Called by the (ISR-cached) checkout form after it mounts, only when the JS-readable account hint cookie is present:
 * the signed-in customer's details to pre-fill empty fields. Reads the session, never sets a cookie (a cookie write in a
 * Server Action would make Next re-render the checkout route).
 */
export async function getCheckoutPrefill(): Promise<CheckoutPrefill> {
  const none: CheckoutPrefill = { signedIn: false, name: "", phone: "", email: "", address: "", city: "" };
  try {
    const tc = await requireRequestTenant();
    if (!hasModule(tc, "ecommerce")) return none;
    const s = await getCustomerSession(tc.tenant.id);
    if (!s) return none;
    const cu = s.customer;
    return { signedIn: true, name: cu.name, phone: formatPkPhone(cu.phone).replace(" ", ""), email: cu.email ?? "", address: cu.address ?? "", city: cu.city ?? "" };
  } catch (e) {
    log.warn("account.prefill_failed", errorFields(e));
    return none;
  }
}
