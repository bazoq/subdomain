import "server-only";
import { db } from "@/server/db";
import { log } from "@/lib/log";
import { secretBoxConfigured, secretContext, tryOpenSecret } from "@/server/crypto/secret-box";
import { gatewayEntry, gatewayFieldError } from "./catalog";
import { gatewayFactories } from "./index";
import type { GatewayAdapter, GatewayConfigInput } from "./adapter";

/**
 * PaymentGatewayConfig storage (C2).
 *  - publicConfig = { fields: { merchantId … }, secretsSet: ["password", …], hints: { secretKey: "…a1b2" } }
 *  - secretCipher = sealSecret(JSON of the secret fields, secretContext(tenantId, "gateway:<provider>"))
 * Decrypted secrets stay inside this module and the adapters.
 */

export interface StoredPublic {
  fields: Record<string, string>;
  secretsSet: string[];
  hints: Record<string, string>;
}

export function gatewaySecretContext(tenantId: string, provider: string): string {
  return secretContext(tenantId, `gateway:${provider}`);
}

const strMap = (v: unknown): Record<string, string> =>
  v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([, x]) => typeof x === "string") as [string, string][]) : {};

export function readPublic(raw: unknown): StoredPublic {
  const o = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  return {
    fields: strMap(o.fields),
    secretsSet: Array.isArray(o.secretsSet) ? o.secretsSet.filter((x): x is string => typeof x === "string") : [],
    hints: strMap(o.hints),
  };
}

/** All required fields valid and all required secrets stored (and the secret box usable when secrets are needed). */
export function configComplete(provider: string, pub: StoredPublic, boxReady = secretBoxConfigured()): boolean {
  const entry = gatewayEntry(provider);
  if (!entry || !(provider in gatewayFactories)) return false;
  for (const f of entry.fields) {
    if (f.secret) {
      if (f.required && !pub.secretsSet.includes(f.key)) return false;
    } else if (gatewayFieldError(f, pub.fields[f.key] ?? "")) return false;
  }
  if (entry.fields.some((f) => f.secret) && !boxReady) return false;
  return true;
}

/** Decrypt a stored secret map; null when it cannot be opened (no key / other key / tampered). */
export function openGatewaySecrets(tenantId: string, provider: string, cipher: string | null): Record<string, string> | null {
  if (!cipher) return {};
  const plain = tryOpenSecret(cipher, gatewaySecretContext(tenantId, provider));
  if (plain === null) return null;
  try {
    return strMap(JSON.parse(plain));
  } catch {
    return null;
  }
}

/** Decrypted config for one provider, or null (no row / disabled when `requireEnabled` / secrets unreadable). */
export async function loadGatewayInput(tenantId: string, host: string, provider: string, requireEnabled: boolean): Promise<GatewayConfigInput | null> {
  if (!(provider in gatewayFactories)) return null;
  const row = await db.paymentGatewayConfig.findUnique({ where: { tenantId_provider: { tenantId, provider } } });
  if (!row || (requireEnabled && !row.enabled)) return null;
  const pub = readPublic(row.publicConfig);
  if (requireEnabled && !configComplete(provider, pub)) return null;
  const secrets = openGatewaySecrets(tenantId, provider, row.secretCipher);
  if (secrets === null) {
    log.warn("payment.gateway_secrets_unreadable", { tenantId, provider });
    return null;
  }
  return { tenantId, host, sandbox: row.sandbox, publicConfig: pub.fields, secrets };
}

/** Adapter for a tenant's gateway (null when not configured). Callbacks pass requireEnabled=false: a payment made
 *  before the owner switched the gateway off must still be recorded. */
export async function gatewayAdapter(tenantId: string, host: string, provider: string, requireEnabled: boolean): Promise<GatewayAdapter | null> {
  const input = await loadGatewayInput(tenantId, host, provider, requireEnabled);
  const factory = gatewayFactories[provider];
  return input && factory ? factory(input) : null;
}
