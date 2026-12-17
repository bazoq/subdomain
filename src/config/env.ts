import "server-only";
import { z } from "zod";

/**
 * Validated server environment. Imported only from server code (`server-only` guards against a
 * client bundle ever pulling secrets in). Anything the browser needs is a separate NEXT_PUBLIC_*
 * variable read in `src/config/site.ts`.
 *
 * Production rules apply when the app is RUNNING as a real production deployment:
 * NODE_ENV=production, not during `next build` (NEXT_PHASE=phase-production-build, where only the
 * dummy build-time env exists) and not on Vercel preview/development deployments (VERCEL_ENV != production).
 * Rules:
 *  - SESSION_SECRET: >= 32 chars, not a placeholder, reasonable entropy.
 *  - ROOT_DOMAIN must be a real domain (not localhost) and must equal NEXT_PUBLIC_ROOT_DOMAIN.
 *  - R2_* is all-or-nothing (public files are served by the app at /media/*, so no public bucket URL).
 * Failing validation throws at startup with every problem listed, never a partial boot.
 */

const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";
const isProdEnv =
  process.env.NODE_ENV === "production" &&
  !isBuildPhase &&
  (process.env.VERCEL_ENV === undefined || process.env.VERCEL_ENV === "production");

const hostname = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/, "must be a bare hostname (no scheme, port or path)");

const PLACEHOLDER_SECRET = /(change|replace|example|sample|secret|password|your[-_ ]?|xxx|1234|abcd|todo)/i;

function weakSecret(s: string): string | null {
  if (s.length < 32) return "must be at least 32 characters";
  if (PLACEHOLDER_SECRET.test(s)) return "looks like a placeholder — generate one with `openssl rand -base64 48`";
  if (new Set(s).size < 12) return "has too little variety (needs at least 12 distinct characters)";
  return null;
}

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    VERCEL: z.string().optional(),
    VERCEL_ENV: z.enum(["production", "preview", "development"]).optional(),

    ROOT_DOMAIN: hostname.default("localhost"),
    NEXT_PUBLIC_ROOT_DOMAIN: hostname.optional(),

    DATABASE_URL: z.string().min(1, "is required").regex(/^postgres(ql)?:\/\//, "must be a postgres:// URL"),
    DIRECT_URL: z.string().regex(/^postgres(ql)?:\/\//, "must be a postgres:// URL").optional(),

    SESSION_SECRET: z.string().min(32, "must be at least 32 characters"),

    R2_ACCOUNT_ID: z.string().regex(/^[a-f0-9]{32}$|^[a-z0-9]{8,64}$/i, "must be the Cloudflare account id").optional(),
    R2_ACCESS_KEY_ID: z.string().min(8).optional(),
    R2_SECRET_ACCESS_KEY: z.string().min(16).optional(),
    R2_BUCKET: z.string().regex(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/, "must be a valid bucket name").optional(),

    RESEND_API_KEY: z.string().optional(),
    // Either a bare address or the RFC 5322 display form `Name <address>` (as in .env.example).
    NOTIFY_FROM_EMAIL: z
      .string()
      .trim()
      .regex(/^(?:[^<>\r\n"]{1,80}\s)?<?[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+>?$/, "must be an email address or `Name <address>`")
      .optional(),
    /** Shared secret for scheduled maintenance calls (Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`). */
    CRON_SECRET: z.string().min(16, "must be at least 16 characters").optional(),
    /**
     * Key for secrets tenants store in their settings (Meta / TikTok server tokens, payment gateway keys): 32 random
     * bytes, base64 (`openssl rand -base64 32`). Optional: unset disables those fields. See src/server/crypto/secret-box.ts.
     */
    SETTINGS_ENCRYPTION_KEY: z.preprocess(
      (v) => (typeof v === "string" && v.trim() === "" ? undefined : v), // `KEY=` copied from .env.example = unset
      z
        .string()
        .trim()
        .refine((v) => {
          if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(v)) return false;
          return Buffer.from(v.replace(/-/g, "+").replace(/_/g, "/"), "base64").length === 32;
        }, "must be 32 random bytes, base64-encoded (openssl rand -base64 32)")
        .optional(),
    ),
  })
  .superRefine((e, ctx) => {
    const prod = isProdEnv;

    if (e.NEXT_PUBLIC_ROOT_DOMAIN && e.NEXT_PUBLIC_ROOT_DOMAIN !== e.ROOT_DOMAIN) {
      ctx.addIssue({ code: "custom", path: ["NEXT_PUBLIC_ROOT_DOMAIN"], message: `must equal ROOT_DOMAIN (${e.ROOT_DOMAIN})` });
    }

    if (prod) {
      if (e.ROOT_DOMAIN === "localhost" || e.ROOT_DOMAIN.endsWith(".localhost")) {
        ctx.addIssue({ code: "custom", path: ["ROOT_DOMAIN"], message: "must be the real platform domain in production" });
      }
      const weak = weakSecret(e.SESSION_SECRET);
      if (weak) ctx.addIssue({ code: "custom", path: ["SESSION_SECRET"], message: weak });
    }

    const r2 = [e.R2_ACCOUNT_ID, e.R2_ACCESS_KEY_ID, e.R2_SECRET_ACCESS_KEY, e.R2_BUCKET];
    const set = r2.filter(Boolean).length;
    if (set > 0 && set < r2.length) {
      ctx.addIssue({
        code: "custom",
        path: ["R2_ACCOUNT_ID"],
        message: "R2 is half-configured: set all of R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET (or none)",
      });
    }

    if (e.RESEND_API_KEY && !e.NOTIFY_FROM_EMAIL) {
      ctx.addIssue({ code: "custom", path: ["NOTIFY_FROM_EMAIL"], message: "is required when RESEND_API_KEY is set" });
    }
  });

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".") || "(env)"}: ${i.message}`).join("\n");
  throw new Error(
    `Invalid environment variables${isProdEnv ? " (production rules apply)" : ""}:\n${issues}\n` +
      "See .env.example and docs/DEPLOY.md.",
  );
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === "production";
export const isVercel = Boolean(env.VERCEL);
export const r2Configured = Boolean(env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.R2_BUCKET);
