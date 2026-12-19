"use server";

import { AuthError, requireRole, requireTenantAdminAction } from "@/server/auth/guards";
import { audit } from "@/server/audit";
import { dbErrorMessage } from "@/server/db";
import { revalidateTenant } from "@/server/revalidate";
import { fail, success, type ActionResult } from "@/lib/action-result";
import { MODULE_UNAVAILABLE } from "@/modules/shared/module-gate";
import { isPolicySlug, POLICY_SLUGS } from "./meta";
import { LEGAL_MESSAGES, legalFieldErrors, legalSettingsWriteSchema, overrideText, toStoredLegal, type LegalSettings } from "./settings";
import { writeLegalSettings } from "./store";
import { policiesAvailable } from "./server";

/**
 * Admin › Policies. Same pattern as the settings save action: tenant admin guard, module gate, strict zod validation
 * with field errors for the form, a merge write of `settings.legal` only, an audit entry (no policy text in it) and a
 * tenant revalidation so every policy page, the footer links and the checkout note update at once.
 */

function failure(e: unknown): ActionResult<never> {
  return fail(e instanceof AuthError ? e.message : dbErrorMessage(e));
}

function summary(legal: LegalSettings) {
  return {
    enabled: POLICY_SLUGS.filter((s) => legal.policies[s].enabled),
    customText: POLICY_SLUGS.filter((s) => overrideText(legal, s, "en") || overrideText(legal, s, "ur")),
    returnDays: legal.returnDays,
    minAge: legal.minAge,
  };
}

export async function saveLegalSettings(input: unknown): Promise<ActionResult<{ legal: LegalSettings }>> {
  try {
    const ctx = await requireTenantAdminAction();
    // the store's legal terms (liability, returns) are the owner's: staff accounts cannot change them
    requireRole(ctx.user, ["OWNER", "ADMIN"]);
    if (!policiesAvailable(ctx)) return fail(MODULE_UNAVAILABLE);
    const parsed = legalSettingsWriteSchema.safeParse(input);
    if (!parsed.success) return fail(LEGAL_MESSAGES.fixFields, legalFieldErrors(parsed.error));
    const legal = await writeLegalSettings(ctx.tenant.id, () => toStoredLegal(parsed.data));
    await audit({ tenantId: ctx.tenant.id, actorKind: "TENANT", actorId: ctx.user.id, actorName: ctx.user.name, action: "legal.update", entity: "Tenant", entityId: ctx.tenant.id, meta: summary(legal) });
    revalidateTenant(ctx.tenant.id);
    return success("Policies saved.", { legal });
  } catch (e) {
    return failure(e);
  }
}

/** "Reset to default": drop the owner text of one policy (both languages); the switch and other settings stay. */
export async function resetPolicyText(slug: string): Promise<ActionResult<{ legal: LegalSettings }>> {
  try {
    const ctx = await requireTenantAdminAction();
    // the store's legal terms (liability, returns) are the owner's: staff accounts cannot change them
    requireRole(ctx.user, ["OWNER", "ADMIN"]);
    if (!policiesAvailable(ctx)) return fail(MODULE_UNAVAILABLE);
    if (!isPolicySlug(slug)) return fail("Unknown policy.");
    const legal = await writeLegalSettings(ctx.tenant.id, (current) => ({
      ...current,
      policies: { ...current.policies, [slug]: { enabled: current.policies[slug].enabled } },
      updatedAt: new Date().toISOString(),
    }));
    await audit({ tenantId: ctx.tenant.id, actorKind: "TENANT", actorId: ctx.user.id, actorName: ctx.user.name, action: "legal.reset", entity: "Tenant", entityId: ctx.tenant.id, meta: { policy: slug } });
    revalidateTenant(ctx.tenant.id);
    return success("The default text is back.", { legal });
  } catch (e) {
    return failure(e);
  }
}
