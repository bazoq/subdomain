import "server-only";
import { db } from "@/server/db";
import { secretBoxConfigured } from "@/server/crypto/secret-box";
import { GATEWAY_CATALOG } from "./catalog";
import { gatewayFactories } from "./index";
import { configComplete, openGatewaySecrets, readPublic } from "./config";

/**
 * Browser-safe view of a tenant's gateway configs for /admin/payments. Never contains a secret: only "set" flags and
 * the non-secret hint ("…a1b2", only for secrets of 16+ characters).
 */
export interface GatewayView {
  provider: string;
  enabled: boolean;
  sandbox: boolean;
  fields: Record<string, string>;
  secrets: Record<string, { set: boolean; hint: string }>;
  /** secrets are stored but cannot be opened (encryption key missing / changed): owner must re-enter them */
  unreadable: boolean;
  complete: boolean;
  exists: boolean;
  callbackUrl: string;
  returnUrl: string;
  updatedAt: string | null;
}

export async function listGatewayViews(tenantId: string, origin: string): Promise<GatewayView[]> {
  const rows = await db.paymentGatewayConfig.findMany({ where: { tenantId } });
  const box = secretBoxConfigured();
  return GATEWAY_CATALOG.filter((g) => g.key in gatewayFactories).map((g) => {
    const row = rows.find((r) => r.provider === g.key);
    const pub = readPublic(row?.publicConfig);
    const secrets: GatewayView["secrets"] = {};
    for (const f of g.fields.filter((x) => x.secret)) secrets[f.key] = { set: pub.secretsSet.includes(f.key), hint: pub.hints[f.key] ?? "" };
    const unreadable = !!row?.secretCipher && openGatewaySecrets(tenantId, g.key, row.secretCipher) === null;
    const fields: Record<string, string> = {};
    for (const f of g.fields.filter((x) => !x.secret)) fields[f.key] = pub.fields[f.key] ?? "";
    return {
      provider: g.key,
      enabled: !!row?.enabled,
      sandbox: row ? row.sandbox : true,
      fields,
      secrets,
      unreadable,
      complete: configComplete(g.key, pub, box) && !unreadable,
      exists: !!row,
      callbackUrl: `${origin}/api/pay/${g.key}/callback`,
      returnUrl: `${origin}/api/pay/${g.key}/return`,
      updatedAt: row ? row.updatedAt.toISOString() : null,
    };
  });
}
