import "server-only";
import { db, json, type DbOrTx } from "@/server/db";
import { parseSettings, tenantSettingsSchema, type TenantSettings } from "@/lib/tenant-settings";

/**
 * The single place that reads and writes `Tenant.settings`.
 *
 * `Tenant.settings` is one JSON document validated by `tenantSettingsSchema`. Modules that flip a
 * flag (e.g. restaurant "accepting orders") must go through `updateTenantSettings()` so that the
 * whole document is re-validated, unknown keys are dropped, and concurrent edits to other sections
 * are not overwritten with a stale copy: the mutation runs against the freshly read row.
 */

export async function readTenantSettings(tenantId: string, client: DbOrTx = db): Promise<TenantSettings> {
  const row = await client.tenant.findUnique({ where: { id: tenantId }, select: { settings: true } });
  if (!row) throw new Error("Tenant not found.");
  return parseSettings(row.settings);
}

/**
 * Read → mutate → validate → write, inside a transaction so two admins saving different sections at
 * the same time cannot clobber each other. Returns the persisted, validated settings.
 */
export async function updateTenantSettings(tenantId: string, mutate: (current: TenantSettings) => TenantSettings | Record<string, unknown>): Promise<TenantSettings> {
  return db.$transaction(async (tx) => {
    const row = await tx.tenant.findUnique({ where: { id: tenantId }, select: { settings: true } });
    if (!row) throw new Error("Tenant not found.");
    const current = parseSettings(row.settings);
    const next = tenantSettingsSchema.parse(mutate(current));
    // Top-level keys this schema does not know (e.g. `legal`, written by src/modules/legal with its own schema) are
    // carried over untouched: a save of any section here must never erase another module's settings.
    await tx.tenant.update({ where: { id: tenantId }, data: { settings: json({ ...foreignKeys(row.settings), ...next }) } });
    return next;
  });
}

/** Top-level keys of a stored settings document that `tenantSettingsSchema` does not own. */
export function foreignKeys(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const own = tenantSettingsSchema.shape as Record<string, unknown>;
  return Object.fromEntries(Object.entries(raw as Record<string, unknown>).filter(([k]) => !Object.prototype.hasOwnProperty.call(own, k)));
}
