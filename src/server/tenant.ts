import "server-only";
import { headers } from "next/headers";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { db } from "@/server/db";
import { hostTag, tenantTag } from "@/server/revalidate";
import { CACHE_EPOCH, HOST_CACHE_TTL_SECONDS, tenantDataTtl } from "@/server/cache-policy";
import { parseSettings, type TenantSettings } from "@/lib/tenant-settings";
import { getCategory, type BusinessCategory } from "@/lib/categories";
import type { Tenant } from "@/generated/prisma/client";

export interface TenantContext {
  tenant: Tenant;
  settings: TenantSettings;
  category: BusinessCategory;
  host: string;
}

/** Resolve the tenant for a hostname (no caching across requests; Vercel functions are short-lived). */
export const getTenantByHost = cache(async (host: string): Promise<TenantContext | null> => {
  const hostname = host.toLowerCase().split(":")[0];
  const domain = await db.domain.findUnique({ where: { hostname }, include: { tenant: true } });
  if (!domain) return null;
  const category = getCategory(domain.tenant.category);
  if (!category) return null;
  return {
    tenant: domain.tenant,
    settings: parseSettings(domain.tenant.settings),
    category,
    host: hostname,
  };
});

/* ───────────── cached lookup for PUBLIC page rendering (ISR) ─────────────
 *
 * Public tenant pages are ISR-cached per host + language, so the data they render is read through the
 * Next.js data cache with tags (see src/server/revalidate.ts). Two entries, so each is invalidated by the
 * event that actually changes it:
 *   host → tenant id     tagged `host:<hostname>`  (domain added / removed; a "no tenant" result is cached too)
 *   tenant id → row      tagged `tenant:<id>`      (any save that changes the tenant or its public content)
 * Because unstable_cache adds its tags to the page being rendered, every cached tenant page carries
 * `tenant:<id>`, and `revalidateTenant(id)` refreshes exactly that website.
 *
 * Admin pages, Server Actions and Route Handlers keep the uncached `getTenantByHost` / `getCurrentTenant`
 * above: authorization and suspension checks always read the database.
 */

/** JSON-safe form of a Tenant row (the data cache stores JSON: BigInt would throw, Date would become a string). */
type CachedTenantRow = Omit<Tenant, "storageUsed" | "storageQuota" | "createdAt" | "updatedAt"> & {
  storageUsed: string;
  storageQuota: string;
  createdAt: string;
  updatedAt: string;
};

function toCachedRow(t: Tenant): CachedTenantRow {
  return { ...t, storageUsed: t.storageUsed.toString(), storageQuota: t.storageQuota.toString(), createdAt: t.createdAt.toISOString(), updatedAt: t.updatedAt.toISOString() };
}

function fromCachedRow(r: CachedTenantRow): Tenant {
  return { ...r, storageUsed: BigInt(r.storageUsed), storageQuota: BigInt(r.storageQuota), createdAt: new Date(r.createdAt), updatedAt: new Date(r.updatedAt) };
}

/** Host → tenant id + demo flag (the flag picks the data TTL below). A "no tenant" answer is cached too. */
function cachedTenantForHost(hostname: string): Promise<{ id: string; isDemo: boolean } | null> {
  return unstable_cache(
    async (h: string) => {
      const d = await db.domain.findUnique({ where: { hostname: h }, select: { tenantId: true, tenant: { select: { isDemo: true } } } });
      return d ? { id: d.tenantId, isDemo: d.tenant.isDemo } : null;
    },
    ["tenant-for-host", CACHE_EPOCH],
    { tags: [hostTag(hostname)], revalidate: HOST_CACHE_TTL_SECONDS },
  )(hostname);
}

function cachedTenantRow(tenantId: string, ttlSeconds: number): Promise<CachedTenantRow | null> {
  return unstable_cache(
    async (id: string) => {
      const t = await db.tenant.findUnique({ where: { id } });
      return t ? toCachedRow(t) : null;
    },
    ["tenant-row", CACHE_EPOCH],
    { tags: [tenantTag(tenantId)], revalidate: ttlSeconds },
  )(tenantId);
}

/**
 * Tenant for a hostname, served from the tagged data cache. For PUBLIC page rendering only (see above).
 * `hostname` must already be validated (root param checked by src/server/site.ts). Demo websites get the long
 * data TTL (src/server/cache-policy.ts), which also sets how often their ISR pages re-render.
 */
export const getCachedTenantByHost = cache(async (hostname: string): Promise<TenantContext | null> => {
  const hit = await cachedTenantForHost(hostname);
  if (!hit) return null;
  const row = await cachedTenantRow(hit.id, tenantDataTtl(hit.isDemo));
  if (!row) return null;
  const tenant = fromCachedRow(row);
  const category = getCategory(tenant.category);
  if (!category) return null;
  return { tenant, settings: parseSettings(tenant.settings), category, host: hostname };
});

const HOSTNAME_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/;

/** True for a plain lowercase hostname (RFC 1123), the only shape that may reach a tenant lookup. */
export function isValidHostname(host: string): boolean {
  return host.length > 0 && host.length <= 253 && HOSTNAME_RE.test(host);
}

/**
 * Host of the current request as forwarded by proxy.ts (`x-tenant-host` / `x-request-host` are
 * stripped from inbound requests and re-set there, so they are trustworthy). The raw `Host`
 * header is only a fallback for code paths the proxy did not cover; anything that is not a
 * plain hostname collapses to "" so it can never reach a database lookup.
 */
export async function currentHost(): Promise<string> {
  const h = await headers();
  const raw = (h.get("x-tenant-host") ?? h.get("x-request-host") ?? h.get("host") ?? "").trim().toLowerCase();
  const host = raw.replace(/:\d{1,5}$/, "").replace(/\.$/, "");
  return HOSTNAME_RE.test(host) && host.length <= 253 ? host : "";
}

/** Resolve the tenant from the current request (server components / actions / route handlers). */
export const getCurrentTenant = cache(async (): Promise<TenantContext | null> => {
  const host = await currentHost();
  if (!host) return null;
  return getTenantByHost(host);
});

export async function getTenantById(id: string): Promise<TenantContext | null> {
  const tenant = await db.tenant.findUnique({ where: { id }, include: { domains: true } });
  if (!tenant) return null;
  const category = getCategory(tenant.category);
  if (!category) return null;
  const primary = tenant.domains.find((d) => d.isPrimary) ?? tenant.domains[0];
  return { tenant, settings: parseSettings(tenant.settings), category, host: primary?.hostname ?? "" };
}
