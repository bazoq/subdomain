import "server-only";
import { isSealedSecret, secretBoxConfigured, secretContext, tryOpenSecret } from "@/server/crypto/secret-box";

/**
 * Server tokens of the marketing integrations, sealed with secret-box and stored in `Tenant.settings.marketingSecrets`
 * (a top-level key OUTSIDE `tenantSettingsSchema`, preserved by the settings store's `foreignKeys`). They never enter
 * `TenantSettings`, the site context or any client component; the admin only sees `TokenState`.
 *
 *   marketingSecrets: { metaCapi?: SealedToken, tiktokEvents?: SealedToken }
 */

export const MARKETING_SECRETS_KEY = "marketingSecrets";

export type MarketingTokenKind = "metaCapi" | "tiktokEvents";
export const MARKETING_TOKEN_KINDS: readonly MarketingTokenKind[] = ["metaCapi", "tiktokEvents"];

const PURPOSE: Record<MarketingTokenKind, string> = {
  metaCapi: "marketing.meta_capi",
  tiktokEvents: "marketing.tiktok_events",
};

export interface SealedToken {
  sealed: string;
  /** "…a1b2" (last 4 characters), shown in the admin */
  hint: string;
  updatedAt: string;
}

/** What the admin may know about a stored token. */
export interface TokenState {
  status: "unset" | "set" | "unreadable";
  hint?: string;
  updatedAt?: string;
}

export function tokenContext(tenantId: string, kind: MarketingTokenKind): string {
  return secretContext(tenantId, PURPOSE[kind]);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

/** The stored (sealed) tokens from a raw settings document; malformed entries are ignored. */
export function readSealedTokens(rawSettings: unknown): Partial<Record<MarketingTokenKind, SealedToken>> {
  const box = isRecord(rawSettings) ? rawSettings[MARKETING_SECRETS_KEY] : undefined;
  if (!isRecord(box)) return {};
  const out: Partial<Record<MarketingTokenKind, SealedToken>> = {};
  for (const kind of MARKETING_TOKEN_KINDS) {
    const entry = box[kind];
    if (isRecord(entry) && isSealedSecret(entry.sealed)) {
      out[kind] = { sealed: entry.sealed, hint: typeof entry.hint === "string" ? entry.hint.slice(0, 8) : "", updatedAt: typeof entry.updatedAt === "string" ? entry.updatedAt : "" };
    }
  }
  return out;
}

/** Admin view of the tokens: set / unset / unreadable (sealed with another key, or the key is missing). */
export function tokenStates(tenantId: string, rawSettings: unknown): Record<MarketingTokenKind, TokenState> {
  const sealed = readSealedTokens(rawSettings);
  const configured = secretBoxConfigured();
  const state = (kind: MarketingTokenKind): TokenState => {
    const s = sealed[kind];
    if (!s) return { status: "unset" };
    const readable = configured && tryOpenSecret(s.sealed, tokenContext(tenantId, kind)) !== null;
    return { status: readable ? "set" : "unreadable", hint: s.hint || undefined, updatedAt: s.updatedAt || undefined };
  };
  return { metaCapi: state("metaCapi"), tiktokEvents: state("tiktokEvents") };
}

/** Plaintext token for a server call, or null (unset / unreadable). Never log the result. */
export function openMarketingToken(tenantId: string, rawSettings: unknown, kind: MarketingTokenKind): string | null {
  const s = readSealedTokens(rawSettings)[kind];
  return s ? tryOpenSecret(s.sealed, tokenContext(tenantId, kind)) : null;
}
