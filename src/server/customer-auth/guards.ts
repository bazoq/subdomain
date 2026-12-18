import "server-only";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSiteContext, requireTenant } from "@/server/site";
import { tenantPageMetadata } from "@/server/site-seo";
import { requireModulePage } from "@/modules/shared/module-gate";
import type { SiteContext } from "@/templates/types";
import type { TenantContext } from "@/server/tenant";
import { ACCOUNT_PATHS } from "./constants";
import { getCustomerSession, type CustomerSession } from "./session";

/**
 * Page helpers of the /account tree. Every account page is dynamic (it reads the session cookie) and noindex; the
 * shop module must be on (other business types get the 404).
 */

export async function accountPageContext(): Promise<{ ctx: SiteContext; tc: TenantContext }> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  requireModulePage(ctx, "ecommerce");
  return { ctx, tc };
}

/** Signed-in account pages: no valid session of THIS tenant → sign-in page, coming back here afterwards. */
export async function requireCustomerPage(path: string): Promise<{ ctx: SiteContext; tc: TenantContext; session: CustomerSession }> {
  const { ctx, tc } = await accountPageContext();
  const session = await getCustomerSession(tc.tenant.id);
  if (!session) redirect(`${ACCOUNT_PATHS.login}?next=${encodeURIComponent(path)}`);
  return { ctx, tc, session };
}

/** Sign-in / register pages: an already signed-in customer goes straight on. */
export async function redirectIfSignedIn(tenantId: string, next: string): Promise<void> {
  const session = await getCustomerSession(tenantId);
  if (session) redirect(next);
}

export async function accountMetadata(title: string, path: string): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  return tenantPageMetadata(tc, ctx.lang, { title, path, noIndex: true });
}
