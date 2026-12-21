"use server";

/**
 * Super admin: refresh the content of a DEMO website from the deployed code's demo data (prisma/seed/demo-tenant.ts,
 * the same function `prisma db seed` runs). One demo per request, so a refresh fits the function time limit; the
 * "Refresh all" button calls this once per outdated demo.
 *
 * Safety: SUPERADMIN only; only tenants marked `isDemo` whose slug is `demo-<their templateId>` (a customer website can
 * never be touched, even if someone ticked "demo" on it); the owner login keeps its password; the platform owner's
 * `marketing` and `notifications` settings on the demo are kept. One refresh per demo at a time.
 */
import { db } from "@/server/db";
import { requireSuperAction, requireSuperRole } from "@/server/auth/guards";
import { audit } from "@/server/audit";
import { revalidateTenantContent } from "@/server/content/cache";
import { revalidateTenant } from "@/server/revalidate";
import { rateLimit } from "@/server/rate-limit";
import { ROOT_DOMAIN } from "@/config/site";
import { getTemplateMeta } from "@/templates/registry";
import { fail, success, type ActionResult } from "@/lib/action-result";
import { superFailure } from "@/server/super/errors";
import { log } from "@/lib/log";
import { DEMO_DATA_VERSION } from "../../../prisma/seed/demo-data";
import { upsertDemoTenant } from "../../../prisma/seed/demo-tenant";
import { demoRefreshTarget } from "./demo-refresh-rules";

export async function refreshDemoContent(tenantId: string): Promise<ActionResult<{ version: number; seconds: number }>> {
  try {
    const user = await requireSuperAction();
    requireSuperRole(user, ["SUPERADMIN"]);
    const tenant = await db.tenant.findUnique({ where: { id: String(tenantId) }, select: { id: true, slug: true, templateId: true, isDemo: true } });
    const target = demoRefreshTarget(tenant, (id) => Boolean(getTemplateMeta(id)));
    if (!target.ok) return fail(target.message);
    const meta = getTemplateMeta(target.templateId);
    if (!meta) return fail("This template is not in the registry.");

    // one refresh per demo at a time (a double click would run two resets into each other)
    const lock = await rateLimit({ bucket: `super:demo-refresh:${target.tenantId}`, limit: 1, windowSec: 30 }).catch(() => ({ ok: true }));
    if (!lock.ok) return fail("A refresh of this demo is already running. Try again in half a minute.");

    const started = Date.now();
    const r = await upsertDemoTenant(db, meta, { rootDomain: ROOT_DOMAIN, force: true, keepSettingsKeys: ["marketing", "notifications"] });
    const seconds = Math.round((Date.now() - started) / 100) / 10;
    revalidateTenantContent(r.tenantId);
    revalidateTenant(r.tenantId);
    await audit({ actorKind: "SUPER", actorId: user.id, actorName: user.name, tenantId: r.tenantId, action: "tenant.demo_refresh", entity: "Tenant", entityId: r.tenantId, meta: { templateId: meta.id, version: DEMO_DATA_VERSION, seconds } });
    log.info("super.demo_refresh", { tenantId: r.tenantId, templateId: meta.id, seconds });
    return success(`Demo content of ${meta.id} refreshed (version ${DEMO_DATA_VERSION}, ${seconds}s).`, { version: DEMO_DATA_VERSION, seconds });
  } catch (e) {
    return superFailure(e, "demo_refresh");
  }
}
