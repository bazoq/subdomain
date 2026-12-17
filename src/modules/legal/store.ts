import "server-only";
import { db, json, type DbOrTx } from "@/server/db";
import { legalFromSettingsDocument, type LegalSettings } from "./settings";

/**
 * Safe read / merge-write of `Tenant.settings.legal`.
 *
 * The general settings store (src/server/settings/store.ts) re-validates the whole document with the settings schema,
 * which does not know this key. So the legal settings are written here instead: inside a transaction, the raw
 * document is read fresh and only its `legal` key is replaced; every other key is written back exactly as read.
 */

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

export async function readLegalSettings(tenantId: string, client: DbOrTx = db): Promise<LegalSettings> {
  const row = await client.tenant.findUnique({ where: { id: tenantId }, select: { settings: true } });
  if (!row) throw new Error("Tenant not found.");
  return legalFromSettingsDocument(row.settings);
}

/** Read → mutate → write `settings.legal` only. Returns the stored value. */
export async function writeLegalSettings(tenantId: string, mutate: (current: LegalSettings) => LegalSettings): Promise<LegalSettings> {
  return db.$transaction(async (tx) => {
    const row = await tx.tenant.findUnique({ where: { id: tenantId }, select: { settings: true } });
    if (!row) throw new Error("Tenant not found.");
    const raw = isRecord(row.settings) ? row.settings : {};
    const next = mutate(legalFromSettingsDocument(raw));
    await tx.tenant.update({ where: { id: tenantId }, data: { settings: json({ ...raw, legal: next }) } });
    return next;
  });
}
