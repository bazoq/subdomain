import { randomBytes } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SecretBoxError,
  createSecretBox,
  decodeSecretKey,
  isSealedSecret,
  openSecret,
  sealSecret,
  secretBoxConfigured,
  secretContext,
  secretHint,
  tryOpenSecret,
} from "@/server/crypto/secret-box";

const key = () => randomBytes(32).toString("base64");
const ctx = secretContext("tenant_1", "marketing.meta_capi");

function code(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (e) {
    return e instanceof SecretBoxError ? e.code : "other";
  }
  return undefined;
}

describe("secret-box", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("round-trips UTF-8 and uses a fresh IV every time", () => {
    const box = createSecretBox(key());
    const a = box.seal("EAAG-token-ü-اردو", ctx);
    const b = box.seal("EAAG-token-ü-اردو", ctx);
    expect(a).not.toBe(b);
    expect(isSealedSecret(a)).toBe(true);
    expect(a.startsWith(`sb1.${box.kid}.`)).toBe(true);
    expect(box.open(a, ctx)).toBe("EAAG-token-ü-اردو");
    expect(box.open(b, ctx)).toBe("EAAG-token-ü-اردو");
  });

  it("never contains the plaintext", () => {
    const box = createSecretBox(key());
    expect(box.seal("SUPERSECRETVALUE1234", ctx)).not.toContain("SUPERSECRET");
  });

  it("binds the ciphertext to its context (tenant + purpose)", () => {
    const box = createSecretBox(key());
    const sealed = box.seal("tok", ctx);
    expect(code(() => box.open(sealed, secretContext("tenant_2", "marketing.meta_capi")))).toBe("tampered");
    expect(code(() => box.open(sealed, secretContext("tenant_1", "marketing.tiktok_events")))).toBe("tampered");
  });

  it("detects tampering of iv, tag and ciphertext", () => {
    const box = createSecretBox(key());
    const sealed = box.seal("a-secret-token", ctx);
    const parts = sealed.split(".");
    for (const i of [2, 3, 4]) {
      const p = [...parts];
      const chars = p[i].split("");
      chars[0] = chars[0] === "A" ? "B" : "A";
      p[i] = chars.join("");
      expect(code(() => box.open(p.join("."), ctx))).toMatch(/tampered|malformed/);
    }
  });

  it("reports a different key as wrong_key, not as tampering", () => {
    const sealed = createSecretBox(key()).seal("tok", ctx);
    expect(code(() => createSecretBox(key()).open(sealed, ctx))).toBe("wrong_key");
  });

  it("rejects malformed envelopes", () => {
    const box = createSecretBox(key());
    for (const bad of ["", "plain-token", "sb1.a.b.c", "sb2.x.y.z.w", "sb1.kid.iv.tag.ct!", `sb1.${box.kid}.AAAA.AAAA.AAAA`]) {
      expect(code(() => box.open(bad, ctx))).toBe("malformed");
    }
  });

  it("validates keys: exactly 32 bytes of base64 / base64url", () => {
    expect(decodeSecretKey(randomBytes(32).toString("base64"))).not.toBeNull();
    expect(decodeSecretKey(randomBytes(32).toString("base64url"))).not.toBeNull();
    expect(decodeSecretKey(randomBytes(16).toString("base64"))).toBeNull();
    expect(decodeSecretKey("not base64 !!")).toBeNull();
    expect(decodeSecretKey("")).toBeNull();
    expect(code(() => createSecretBox("short"))).toBe("bad_key");
  });

  it("refuses oversized secrets", () => {
    expect(code(() => createSecretBox(key()).seal("x".repeat(5000), ctx))).toBe("too_long");
  });

  it("env helpers follow SETTINGS_ENCRYPTION_KEY", () => {
    vi.stubEnv("SETTINGS_ENCRYPTION_KEY", "");
    expect(secretBoxConfigured()).toBe(false);
    expect(code(() => sealSecret("x", ctx))).toBe("not_configured");
    expect(tryOpenSecret("sb1.a.b.c.d", ctx)).toBeNull();

    vi.stubEnv("SETTINGS_ENCRYPTION_KEY", "too-short");
    expect(secretBoxConfigured()).toBe(false);

    const k = key();
    vi.stubEnv("SETTINGS_ENCRYPTION_KEY", k);
    expect(secretBoxConfigured()).toBe(true);
    const sealed = sealSecret("token-123", ctx);
    expect(openSecret(sealed, ctx)).toBe("token-123");
    expect(tryOpenSecret(sealed, secretContext("other", "x"))).toBeNull();
    expect(tryOpenSecret(null, ctx)).toBeNull();

    // the key changed: old secrets cannot be opened
    vi.stubEnv("SETTINGS_ENCRYPTION_KEY", key());
    expect(code(() => openSecret(sealed, ctx))).toBe("wrong_key");
  });

  it("hints show at most the last 4 characters of long secrets only", () => {
    expect(secretHint("EAAGabcdefghijklmnop1234")).toBe("…1234");
    expect(secretHint("short")).toBe("");
  });
});
