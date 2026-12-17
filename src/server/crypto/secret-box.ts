import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Secret box: authenticated encryption (AES-256-GCM) for credentials a tenant types into the admin and the platform
 * must store (Meta Conversions API token, TikTok Events API token, payment gateway keys, …).
 *
 * Envelope (one ASCII string, safe in JSON):  `sb1.<kid>.<iv>.<tag>.<ciphertext>`
 *  - `sb1`  format version;
 *  - `kid`  first 8 hex chars of SHA-256(key): tells "sealed with another key" apart from "tampered";
 *  - `iv`   12 random bytes, `tag` 16-byte GCM tag, `ciphertext` — all base64url.
 *
 * `context` is bound as GCM additional authenticated data: a ciphertext sealed for
 * (`tenant:<id>`, `marketing.meta_capi`) cannot be opened for another tenant or purpose, so a copied database value
 * is useless anywhere else. Use `secretContext(tenantId, purpose)` to build it.
 *
 * Key: `SETTINGS_ENCRYPTION_KEY` = 32 random bytes, base64 (`openssl rand -base64 32`). Optional: without it the
 * admin disables the token fields (`secretBoxConfigured()` is false) and `sealSecret` throws. Losing or rotating the
 * key makes stored secrets unreadable (`openSecret` throws `SecretBoxError("wrong_key")`); the admin then shows them
 * as "needs re-entry". Rotation with a previous key can be added by trying a second key whose `kid` matches.
 *
 * Read process.env lazily (not via src/config/env.ts) so tests and scripts can create boxes with explicit keys;
 * env.ts still validates the variable's shape at boot.
 */

const VERSION = "sb1";
const IV_BYTES = 12;
const TAG_BYTES = 16;
const KEY_BYTES = 32;
/** Longest plaintext accepted (bytes): tokens and API keys are far below this. */
export const MAX_SECRET_BYTES = 4096;

export type SecretBoxErrorCode = "not_configured" | "bad_key" | "malformed" | "wrong_key" | "tampered" | "too_long";

export class SecretBoxError extends Error {
  constructor(public readonly code: SecretBoxErrorCode, message: string) {
    super(message);
    this.name = "SecretBoxError";
  }
}

export interface SecretBox {
  /** Key id embedded in every envelope sealed by this box. */
  readonly kid: string;
  seal(plaintext: string, context: string): string;
  /** Throws `SecretBoxError` (malformed / wrong_key / tampered). */
  open(envelope: string, context: string): string;
}

const b64url = (b: Buffer) => b.toString("base64url");
const B64URL_RE = /^[A-Za-z0-9_-]+$/;

/** Decode a base64 (or base64url) key; null unless it is exactly 32 bytes. */
export function decodeSecretKey(raw: string | undefined | null): Buffer | null {
  const s = (raw ?? "").trim();
  if (!s) return null;
  if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(s)) return null;
  const key = Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");
  return key.length === KEY_BYTES ? key : null;
}

function keyId(key: Buffer): string {
  return createHash("sha256").update(key).digest("hex").slice(0, 8);
}

/** A box for an explicit key (base64, 32 bytes). Throws `SecretBoxError("bad_key")` for anything else. */
export function createSecretBox(keyBase64: string): SecretBox {
  const key = decodeSecretKey(keyBase64);
  if (!key) throw new SecretBoxError("bad_key", "The encryption key must be 32 bytes, base64-encoded (openssl rand -base64 32).");
  const kid = keyId(key);

  return {
    kid,
    seal(plaintext, context) {
      const data = Buffer.from(plaintext, "utf8");
      if (data.length > MAX_SECRET_BYTES) throw new SecretBoxError("too_long", "Secret is too long.");
      const iv = randomBytes(IV_BYTES);
      const cipher = createCipheriv("aes-256-gcm", key, iv, { authTagLength: TAG_BYTES });
      cipher.setAAD(Buffer.from(context, "utf8"));
      const ct = Buffer.concat([cipher.update(data), cipher.final()]);
      return [VERSION, kid, b64url(iv), b64url(cipher.getAuthTag()), b64url(ct)].join(".");
    },
    open(envelope, context) {
      const parts = typeof envelope === "string" ? envelope.split(".") : [];
      if (parts.length !== 5 || parts[0] !== VERSION || !parts.slice(1).every((p) => B64URL_RE.test(p))) {
        throw new SecretBoxError("malformed", "Not a sealed secret.");
      }
      const [, envKid, ivS, tagS, ctS] = parts;
      if (envKid !== kid) throw new SecretBoxError("wrong_key", "Sealed with a different encryption key.");
      const iv = Buffer.from(ivS, "base64url");
      const tag = Buffer.from(tagS, "base64url");
      if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) throw new SecretBoxError("malformed", "Not a sealed secret.");
      try {
        const decipher = createDecipheriv("aes-256-gcm", key, iv, { authTagLength: TAG_BYTES });
        decipher.setAAD(Buffer.from(context, "utf8"));
        decipher.setAuthTag(tag);
        return Buffer.concat([decipher.update(Buffer.from(ctS, "base64url")), decipher.final()]).toString("utf8");
      } catch {
        throw new SecretBoxError("tampered", "Secret failed authentication (tampered, or sealed for another context).");
      }
    },
  };
}

/** AAD for a tenant-owned secret, e.g. `secretContext(tenant.id, "marketing.meta_capi")`. */
export function secretContext(tenantId: string, purpose: string): string {
  return `tenant:${tenantId}|${purpose}`;
}

let cached: { raw: string; box: SecretBox | null } | null = null;

/** Box built from `SETTINGS_ENCRYPTION_KEY`, or null when the variable is unset / invalid. */
function envBox(): SecretBox | null {
  const raw = process.env.SETTINGS_ENCRYPTION_KEY ?? "";
  if (cached && cached.raw === raw) return cached.box;
  let box: SecretBox | null = null;
  try {
    box = raw.trim() ? createSecretBox(raw) : null;
  } catch {
    box = null;
  }
  cached = { raw, box };
  return box;
}

/** True when `SETTINGS_ENCRYPTION_KEY` holds a valid key, i.e. secrets can be stored. */
export function secretBoxConfigured(): boolean {
  return envBox() !== null;
}

/** Seal with the platform key. Throws `SecretBoxError("not_configured")` when the key is missing. */
export function sealSecret(plaintext: string, context: string): string {
  const box = envBox();
  if (!box) throw new SecretBoxError("not_configured", "SETTINGS_ENCRYPTION_KEY is not set.");
  return box.seal(plaintext, context);
}

/** Open with the platform key. Throws `SecretBoxError` (not_configured / malformed / wrong_key / tampered). */
export function openSecret(envelope: string, context: string): string {
  const box = envBox();
  if (!box) throw new SecretBoxError("not_configured", "SETTINGS_ENCRYPTION_KEY is not set.");
  return box.open(envelope, context);
}

/** `openSecret` that returns null instead of throwing (callers that only skip work when a secret is unusable). */
export function tryOpenSecret(envelope: string | null | undefined, context: string): string | null {
  if (!envelope) return null;
  try {
    return openSecret(envelope, context);
  } catch {
    return null;
  }
}

/** True when `value` has the envelope shape (does not prove it opens). */
export function isSealedSecret(value: unknown): value is string {
  return typeof value === "string" && value.startsWith(`${VERSION}.`) && value.split(".").length === 5;
}

/** Non-secret hint for the admin ("…a1b2"): the last 4 characters of a secret, never more than a quarter of it. */
export function secretHint(plaintext: string): string {
  const s = plaintext.trim();
  if (s.length < 16) return "";
  return `…${s.slice(-4)}`;
}
