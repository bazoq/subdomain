import "server-only";

/**
 * How long cached tenant data may live before it is re-read (safety net only — every write through the app
 * expires the tenant's tags at once, see src/server/revalidate.ts).
 *
 * A page's ISR lifetime is the SHORTEST lifetime of the cached data it rendered (Next.js lowers the page
 * `revalidate` to the smallest `unstable_cache` revalidate), so the data TTL decides how often a page re-renders:
 *  - customer websites: 1 hour — covers time-based content (scheduled posts, "new" badges) and out-of-band edits;
 *  - demo websites (84 template demos): 1 week — their content only changes through the demo admin (which
 *    revalidates) or a seed run, so hourly re-renders of every demo page were pure cost.
 */
export const TENANT_CACHE_TTL_SECONDS = 60 * 60;
export const DEMO_CACHE_TTL_SECONDS = 7 * 24 * 60 * 60;
/** Host → tenant lookups: only domain changes alter them, and those expire the `host:` tag. */
export const HOST_CACHE_TTL_SECONDS = DEMO_CACHE_TTL_SECONDS;

export function tenantDataTtl(isDemo: boolean): number {
  return isDemo ? DEMO_CACHE_TTL_SECONDS : TENANT_CACHE_TTL_SECONDS;
}

/**
 * Part of every tenant data-cache key. On Vercel the data cache (Runtime Cache) outlives deployments, while ISR
 * pages do not; scoping the keys to the deployment makes "redeploy" a complete refresh — e.g. after a production
 * `prisma db seed`, which the app's tags cannot know about.
 */
export const CACHE_EPOCH = process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || "local";
