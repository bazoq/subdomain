import "server-only";
import { refresh, revalidatePath, revalidateTag, updateTag } from "next/cache";

/**
 * Targeted cache invalidation. Never call `revalidatePath("/", "layout")`: it expires EVERY cached page and
 * data entry of the deployment (all tenants + the marketing site), and each of them is then rebuilt on its
 * next visit (ISR writes + function CPU).
 *
 * Tenant scope: everything a tenant's public pages read at render time is cached with `tenantTag(id)` (and the
 * host → tenant lookup also with `hostTag(hostname)`), so expiring that tag refreshes exactly one website.
 *
 * Marketing scope: Next derives implicit cache tags from the route pattern, route groups included
 * (`/(super)/(site)/layout`, …), so a layout-type revalidation of the group path reaches exactly its pages.
 */

/** Cache tag carried by every cached read (and therefore every cached page) of one tenant. */
export function tenantTag(tenantId: string): string {
  return `tenant:${tenantId}`;
}

/** Cache tag of the host → tenant lookup for one hostname (also for hostnames that resolve to no tenant). */
export function hostTag(hostname: string): string {
  return `host:${hostname.toLowerCase()}`;
}

/**
 * A tenant's public content changed (admin save, status/domain/template change). SERVER ACTIONS ONLY.
 * Read-your-own-writes: the tag expires immediately and the current route is re-rendered in the action's
 * response, so the admin sees the change at once. Pass `hosts` when hostnames were added or removed, so their
 * host lookup (including a cached "unknown host") is dropped too.
 */
export function revalidateTenant(tenantId: string, opts: { hosts?: readonly string[] } = {}): void {
  updateTag(tenantTag(tenantId));
  for (const h of opts.hosts ?? []) updateTag(hostTag(h));
}

/**
 * A visitor's action changed public content of a tenant (e.g. an order changed product stock). Stale-while-
 * revalidate: pages refresh in the background on their next visit; the visitor's own response is not delayed.
 */
export function revalidateTenantSoon(tenantId: string): void {
  revalidateTag(tenantTag(tenantId), "max");
}

/**
 * Same as `revalidateTenant` for code that is not a Server Action (Route Handlers, cron, scripts): the next
 * request renders fresh data instead of serving stale content.
 */
export function expireTenant(tenantId: string, opts: { hosts?: readonly string[] } = {}): void {
  revalidateTag(tenantTag(tenantId), { expire: 0 });
  for (const h of opts.hosts ?? []) revalidateTag(hostTag(h), { expire: 0 });
}

/**
 * An admin changed data that no public page shows (lead / application / booking status, kitchen queue). SERVER
 * ACTIONS ONLY. Re-renders the admin's current route; leaves every cached public page alone.
 */
export function refreshAdmin(): void {
  refresh();
}

/** Marketing site (home, templates, blog, …) after a super-admin change to templates or blog posts. */
export function revalidateMarketingSite(): void {
  revalidatePath("/(super)/(site)", "layout");
}
