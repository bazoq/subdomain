"use server";

/**
 * Store-assisted password recovery (tenant admin). For customers without an e-mail (or stores without e-mail sending):
 * the customer contacts the store on WhatsApp, the owner / admin sets a temporary password here and sends it to the
 * customer, who changes it under Account › Profile. The UI button lives on the admin customers page (workstream C4).
 */
import { db } from "@/server/db";
import { generatePassword, hashPassword } from "@/server/auth/password";
import { AuthError, requireRole, requireTenantAdminAction } from "@/server/auth/guards";
import { audit } from "@/server/audit";
import { hasModule, moduleUnavailable } from "@/modules/shared/module-gate";
import { fail, success, type ActionResult } from "@/lib/action-result";
import { dropResetTokens } from "./tokens";
import { revokeCustomerSessions } from "./session";

/**
 * Give a customer of this store a new random temporary password (12 characters, platform policy). Works for an
 * existing account and for a guest customer row (that row becomes an account: the owner has verified the customer
 * on WhatsApp / phone). Every session of the customer is signed out and pending reset links stop working. The
 * password is returned ONCE for the owner to send; it is never stored or logged in clear.
 *
 * OWNER / ADMIN only. Past guest orders are not linked by this (the customer adds them with "Add a past order").
 */
export async function setCustomerTemporaryPassword(customerId: unknown): Promise<ActionResult<{ password: string; phone: string; name: string }>> {
  try {
    const ctx = await requireTenantAdminAction();
    requireRole(ctx.user, ["OWNER", "ADMIN"]);
    if (!hasModule(ctx, "ecommerce")) return moduleUnavailable();
    if (typeof customerId !== "string" || !customerId || customerId.length > 64) return fail("Customer not found.");
    const customer = await db.customer.findFirst({ where: { id: customerId, tenantId: ctx.tenant.id }, select: { id: true, name: true, phone: true, isActive: true, passwordHash: true } });
    if (!customer) return fail("Customer not found.");
    if (!customer.isActive) return fail("This customer is deactivated. Activate the customer first.");
    const password = generatePassword(12);
    await db.customer.update({ where: { id: customer.id }, data: { passwordHash: await hashPassword(password), failedLogins: 0, lockedUntil: null } });
    await dropResetTokens(customer.id);
    await revokeCustomerSessions(customer.id);
    await audit({
      tenantId: ctx.tenant.id,
      actorKind: "TENANT",
      actorId: ctx.user.id,
      actorName: ctx.user.name,
      action: "customer.temporary_password",
      entity: "customer",
      entityId: customer.id,
      meta: { hadAccount: Boolean(customer.passwordHash) },
    });
    return success("Temporary password set. Send it to the customer and ask them to change it under Account › Profile.", { password, phone: customer.phone, name: customer.name });
  } catch (e) {
    if (e instanceof AuthError) return fail(e.message);
    throw e;
  }
}
