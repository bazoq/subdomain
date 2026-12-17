import "server-only";
import { db } from "@/server/db";
import { tenantUrl } from "@/server/site-seo";
import { secretBoxConfigured } from "@/server/crypto/secret-box";
import type { TenantAdminContext } from "@/server/auth/guards";
import { FEED_PATHS, type FeedKind } from "./ids";
import { tokenStates, type MarketingTokenKind, type TokenState } from "./secrets";

/** What Settings › Marketing needs besides the public settings (serialisable, no secrets). */
export interface MarketingAdminState {
  /** SETTINGS_ENCRYPTION_KEY is set: server tokens can be stored */
  keyConfigured: boolean;
  /** owners / admins may change tokens (staff see their state only) */
  canEditTokens: boolean;
  tokens: Record<MarketingTokenKind, TokenState>;
  /** product feed URLs on the primary domain (ecommerce tenants only) */
  feeds: Record<FeedKind, string> | null;
}

export async function marketingAdminState(ctx: TenantAdminContext): Promise<MarketingAdminState> {
  let feeds: MarketingAdminState["feeds"] = null;
  if (ctx.category.modules.includes("ecommerce")) {
    const primary = await db.domain.findFirst({ where: { tenantId: ctx.tenant.id, isPrimary: true }, select: { hostname: true } });
    const host = primary?.hostname ?? ctx.host;
    feeds = { google: tenantUrl(ctx, FEED_PATHS.google, host), meta: tenantUrl(ctx, FEED_PATHS.meta, host), tiktok: tenantUrl(ctx, FEED_PATHS.tiktok, host) };
  }
  return {
    keyConfigured: secretBoxConfigured(),
    canEditTokens: ctx.user.role === "OWNER" || ctx.user.role === "ADMIN",
    tokens: tokenStates(ctx.tenant.id, ctx.tenant.settings),
    feeds,
  };
}
