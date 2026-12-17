"use server";

import { z } from "zod";
import { db, json } from "@/server/db";
import { requireRole, requireTenantAdminAction } from "@/server/auth/guards";
import { audit } from "@/server/audit";
import { revalidateTenant } from "@/server/revalidate";
import { foreignKeys } from "@/server/settings/store";
import { sealSecret, secretBoxConfigured, secretHint } from "@/server/crypto/secret-box";
import { fail, success, type ActionResult } from "@/lib/action-result";
import { errorFields, log } from "@/lib/log";
import { parseSettings, settingsFieldErrors, SETTINGS_MESSAGES, tenantSettingsSchema, tenantSettingsWriteSchema, type TenantSettings } from "@/lib/tenant-settings";
import { splitAdsConversion } from "./ids";
import { MARKETING_SECRETS_KEY, MARKETING_TOKEN_KINDS, readSealedTokens, tokenContext, tokenStates, type MarketingTokenKind, type SealedToken, type TokenState } from "./secrets";
import { MARKETING_TEXT as T } from "./admin-text";

/**
 * Settings › Marketing (tenant admin). Public IDs go to `settings.marketing` (validated by the write schema, bilingual
 * field errors); the two server tokens are sealed with secret-box into `settings.marketingSecrets` and never returned.
 * Token inputs: `{ action: "keep" }`, `{ action: "set", value }` or `{ action: "remove" }`.
 */

const tokenInput = z
  .discriminatedUnion("action", [
    z.object({ action: z.literal("keep") }),
    z.object({ action: z.literal("remove") }),
    z.object({ action: z.literal("set"), value: z.string() }),
  ])
  .catch({ action: "keep" });

const TOKEN_RE = /^[A-Za-z0-9_\-.|=+/]{20,1024}$/;

export interface MarketingSaveResult {
  marketing: TenantSettings["marketing"];
  tokens: Record<MarketingTokenKind, TokenState>;
}

function normaliseIds(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) out[k] = typeof v === "string" ? v.trim() : v;
  // "AW-123456789/AbCdEf" pasted into the Ads ID field: split into ID + purchase label
  if (typeof out.adsId === "string") {
    const split = splitAdsConversion(out.adsId);
    if (split) {
      out.adsId = split.adsId;
      if (!out.adsPurchaseLabel) out.adsPurchaseLabel = split.label;
    }
  }
  for (const [k, v] of Object.entries(out)) if (v === "") out[k] = undefined;
  return out;
}

export async function saveMarketingSettings(input: unknown): Promise<ActionResult<MarketingSaveResult>> {
  try {
    const ctx = await requireTenantAdminAction();
    requireRole(ctx.user, ["OWNER", "ADMIN"]);
    const body = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
    const ids = normaliseIds(body.marketing && typeof body.marketing === "object" ? (body.marketing as Record<string, unknown>) : {});

    const parsed = tenantSettingsWriteSchema.shape.marketing.safeParse(ids);
    const errors: Record<string, string> = parsed.success ? {} : settingsFieldErrors("marketing", parsed.error);

    // tokens: validate before touching the database
    const tokens = (body.tokens && typeof body.tokens === "object" ? body.tokens : {}) as Record<string, unknown>;
    const actions = Object.fromEntries(MARKETING_TOKEN_KINDS.map((k) => [k, tokenInput.parse(tokens[k] ?? { action: "keep" })])) as Record<MarketingTokenKind, z.infer<typeof tokenInput>>;
    const pixelFor: Record<MarketingTokenKind, "metaPixelId" | "tiktokPixelId"> = { metaCapi: "metaPixelId", tiktokEvents: "tiktokPixelId" };
    for (const kind of MARKETING_TOKEN_KINDS) {
      const a = actions[kind];
      if (a.action !== "set") continue;
      const v = a.value.trim();
      if (!secretBoxConfigured()) errors[kind] = T.noKey;
      else if (!TOKEN_RE.test(v)) errors[kind] = T.tokenFormat;
      else if (parsed.success && !parsed.data[pixelFor[kind]]) errors[kind] = kind === "metaCapi" ? T.tokenNeedsMetaPixel : T.tokenNeedsTikTokPixel;
    }
    if (!parsed.success || Object.keys(errors).length) return fail(SETTINGS_MESSAGES.fixFields, errors);
    const marketing = parsed.data;

    const changes: Record<string, string> = {};
    const now = new Date().toISOString();
    const saved = await db.$transaction(async (tx) => {
      const row = await tx.tenant.findUnique({ where: { id: ctx.tenant.id }, select: { settings: true } });
      if (!row) throw new Error("Tenant not found.");
      const current = parseSettings(row.settings);
      // one source of truth: the legacy SEO-tab fields are superseded by this section
      const next = tenantSettingsSchema.parse({ ...current, marketing, seo: { ...current.seo, googleAnalyticsId: undefined, facebookPixelId: undefined } });
      const sealed: Partial<Record<MarketingTokenKind, SealedToken>> = { ...readSealedTokens(row.settings) };
      for (const kind of MARKETING_TOKEN_KINDS) {
        const a = actions[kind];
        if (a.action === "set") {
          const value = a.value.trim();
          sealed[kind] = { sealed: sealSecret(value, tokenContext(ctx.tenant.id, kind)), hint: secretHint(value), updatedAt: now };
          changes[kind] = "set";
        } else if (a.action === "remove" && sealed[kind]) {
          delete sealed[kind];
          changes[kind] = "removed";
        }
      }
      const doc = { ...foreignKeys(row.settings), ...next, [MARKETING_SECRETS_KEY]: sealed };
      await tx.tenant.update({ where: { id: ctx.tenant.id }, data: { settings: json(doc) } });
      return doc;
    });

    await audit({
      tenantId: ctx.tenant.id,
      actorKind: "TENANT",
      actorId: ctx.user.id,
      actorName: ctx.user.name,
      action: "settings.update",
      entity: "Tenant",
      entityId: ctx.tenant.id,
      meta: { section: "marketing", ...(Object.keys(changes).length ? { tokens: changes } : {}) },
    });
    revalidateTenant(ctx.tenant.id);
    return success(T.saved, { marketing, tokens: tokenStates(ctx.tenant.id, saved) });
  } catch (e) {
    log.error("marketing.save_failed", errorFields(e));
    return fail(e instanceof Error && e.name === "AuthError" ? e.message : T.saveFailed);
  }
}
