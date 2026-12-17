import "server-only";
import { db } from "@/server/db";
import { deleteObject } from "@/server/storage/r2";
import { r2Configured } from "@/config/env";
import type { TenantContext } from "@/server/tenant";
import { log } from "@/lib/log";
import { CV_FOLDER } from "@/modules/recruiting/constants";
import { enabledManualMethods } from "@/server/payments/settings";
import { PAYMENT_PROOF_FOLDER } from "@/server/payments/constants";

/**
 * Anonymous visitor uploads (security review 8-A).
 *
 * 1. Purpose gate: a visitor may only upload into a folder that one of the tenant's own public forms uses. A knife
 *    shop without a prescription, CV, print-file or cake form gets 403 for those, and a store without any manual
 *    payment method cannot receive payment screenshots.
 * 2. Orphan purge (cron /api/cron/maintenance): confirmed PRIVATE visitor files that no lead, job application,
 *    prescription or payment points to after 24 h are deleted with their R2 object and refunded from the tenant quota,
 *    so abandoned uploads can no longer fill the store's storage.
 */

type UploadTenant = Pick<TenantContext, "category" | "settings">;

const PURPOSES: Record<string, (tc: UploadTenant) => boolean> = {
  prescriptions: (tc) => tc.category.modules.includes("medical"),
  [CV_FOLDER]: (tc) => tc.category.modules.includes("recruiting"),
  "print-files": (tc) => tc.category.modules.includes("printing"),
  "cake-refs": (tc) => tc.category.modules.includes("restaurant") && tc.category.key === "bakery",
  [PAYMENT_PROOF_FOLDER]: (tc) => tc.category.modules.includes("ecommerce") && enabledManualMethods(tc.settings.payments).length > 0,
};

export function publicUploadAllowed(tc: UploadTenant, folder: string): boolean {
  const gate = Object.prototype.hasOwnProperty.call(PURPOSES, folder) ? PURPOSES[folder] : undefined;
  return !!gate && gate(tc);
}

export const ORPHAN_TTL_MS = 24 * 60 * 60 * 1000;

/** Delete confirmed visitor uploads that nothing references after `olderThanMs` (default 24 h). Returns the count. */
export async function purgeOrphanPublicUploads(opts: { olderThanMs?: number; batch?: number } = {}): Promise<number> {
  const cutoff = new Date(Date.now() - (opts.olderThanMs ?? ORPHAN_TTL_MS));
  const rows = await db.media.findMany({
    where: { confirmed: true, visibility: "PRIVATE", createdBy: "public", createdAt: { lt: cutoff } },
    select: { id: true, key: true, size: true, tenantId: true },
    orderBy: { createdAt: "asc" },
    take: Math.min(opts.batch ?? 200, 1000),
  });
  if (!rows.length) return 0;
  const ids = rows.map((r) => r.id);
  const [leads, apps, rxs, pays] = await Promise.all([
    db.lead.findMany({ where: { fileIds: { hasSome: ids } }, select: { fileIds: true } }),
    db.application.findMany({ where: { cvMediaId: { in: ids } }, select: { cvMediaId: true } }),
    db.prescription.findMany({ where: { mediaId: { in: ids } }, select: { mediaId: true } }),
    db.payment.findMany({ where: { proofMediaId: { in: ids } }, select: { proofMediaId: true } }),
  ]);
  const used = new Set<string>([...leads.flatMap((l) => l.fileIds), ...apps.map((a) => a.cvMediaId ?? ""), ...rxs.map((r) => r.mediaId), ...pays.map((p) => p.proofMediaId ?? "")]);
  const orphans = rows.filter((r) => !used.has(r.id));
  if (!orphans.length) return 0;
  if (r2Configured) await Promise.allSettled(orphans.map((r) => deleteObject(r.key)));
  const perTenant = new Map<string, number>();
  for (const r of orphans) if (r.tenantId) perTenant.set(r.tenantId, (perTenant.get(r.tenantId) ?? 0) + r.size);
  const [deleted] = await db.$transaction([
    db.media.deleteMany({ where: { id: { in: orphans.map((r) => r.id) }, confirmed: true, createdBy: "public" } }),
    ...Array.from(perTenant, ([tenantId, size]) => db.tenant.updateMany({ where: { id: tenantId, storageUsed: { gte: size } }, data: { storageUsed: { decrement: size } } })),
  ]);
  if (deleted.count) log.info("media.orphans_purged", { count: deleted.count });
  return deleted.count;
}
