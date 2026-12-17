import "server-only";
import type { MetadataRoute } from "next";
import type { Lang } from "@/lib/i18n";
import { getCachedTenantByHost, type TenantContext } from "@/server/tenant";
import { tenantIsIndexable, tenantUrl } from "@/server/site-seo";
import { aliasPolicy, LEGAL_PAGE_ALIASES, POLICY_SLUGS, policyPath, type PolicySlug } from "./meta";
import { legalFromSettingsDocument, type LegalSettings } from "./settings";
import { buildTokenValues, type TokenValues } from "./tokens";
import { DEFAULT_POLICIES, profileFor } from "./content";
import { resolvePolicy, type ResolvedPolicy } from "./resolve";

/**
 * Server helpers that read the live tenant row: which policies a store publishes, their token values, the resolved
 * documents, the sitemap entries and the redirects from older /p/<slug> pages. All values come from `tc` (the cached
 * tenant row on public pages), so a change of store name, contacts or legal settings shows on the next render after
 * the save revalidates the tenant.
 */

type WithModules = { category: { modules: readonly string[] } };

/** Policies exist for stores (tenants with the ecommerce module). */
export function policiesAvailable(tc: WithModules): boolean {
  return tc.category.modules.includes("ecommerce");
}

export function legalOf(tc: Pick<TenantContext, "tenant">): LegalSettings {
  return legalFromSettingsDocument(tc.tenant.settings);
}

/** Published policies, in display order ([] when the store has none). */
export function enabledPolicies(tc: Pick<TenantContext, "tenant" | "category">): PolicySlug[] {
  if (!policiesAvailable(tc)) return [];
  const legal = legalOf(tc);
  return POLICY_SLUGS.filter((s) => legal.policies[s].enabled);
}

/** Published policies of the site being rendered (footer); uses the same cached tenant lookup as the page. */
export async function enabledPoliciesForHost(host: string): Promise<PolicySlug[]> {
  const tc = host ? await getCachedTenantByHost(host) : null;
  return tc ? enabledPolicies(tc) : [];
}

export function tokenValues(tc: TenantContext, lang: Lang, legal: LegalSettings = legalOf(tc)): TokenValues {
  return buildTokenValues({ tenantName: tc.tenant.name, settings: tc.settings, legal, lang, host: tc.host, createdAt: tc.tenant.createdAt });
}

/** The resolved policy in `lang`, or null when the store does not publish it. */
export function resolveTenantPolicy(tc: TenantContext, slug: PolicySlug, lang: Lang, opts: { hasZones?: boolean } = {}): ResolvedPolicy | null {
  if (!enabledPolicies(tc).includes(slug)) return null;
  const legal = legalOf(tc);
  return resolvePolicy({
    def: DEFAULT_POLICIES[slug],
    lang,
    profile: profileFor(tc.category.key),
    legal,
    values: (l) => tokenValues(tc, l, legal),
    hasZones: opts.hasZones,
  });
}

/** `/policies/<slug>` for an older /p/<pageSlug> page that a published policy replaces, else null. */
export function legalAliasTarget(tc: Pick<TenantContext, "tenant" | "category">, pageSlug: string): string | null {
  const slug = aliasPolicy(pageSlug);
  return slug && enabledPolicies(tc).includes(slug) ? policyPath(slug) : null;
}

/**
 * Tenant sitemap + the published policy pages, minus the /p/<alias> pages that now redirect to them. Non-indexable
 * tenants (demo / draft / suspended) keep their empty sitemap.
 */
export function withPolicySitemap(tc: TenantContext, entries: MetadataRoute.Sitemap, host: string = tc.host): MetadataRoute.Sitemap {
  const slugs = enabledPolicies(tc);
  if (!tenantIsIndexable(tc) || !slugs.length) return entries;
  const redirected = new Set(
    Object.entries(LEGAL_PAGE_ALIASES)
      .filter(([, target]) => slugs.includes(target))
      .map(([alias]) => tenantUrl(tc, `/p/${alias}`, host)),
  );
  const have = new Set(entries.map((e) => e.url));
  const policies = slugs
    .map((s) => tenantUrl(tc, policyPath(s), host))
    .filter((url) => !have.has(url))
    .map((url): MetadataRoute.Sitemap[number] => ({ url, lastModified: tc.tenant.updatedAt, changeFrequency: "yearly", priority: 0.3 }));
  return [...entries.filter((e) => !redirected.has(e.url)), ...policies];
}
