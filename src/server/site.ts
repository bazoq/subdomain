import "server-only";
import { cookies, draftMode } from "next/headers";
import { notFound } from "next/navigation";
import { host as rootHostParam, lang as rootLangParam } from "next/root-params";
import { cache } from "react";
import { getCachedTenantByHost, getCurrentTenant, isValidHostname, type TenantContext } from "@/server/tenant";
import { buildSiteContext } from "@/server/site-content";
import type { SiteContext } from "@/templates/types";
import { isLang, resolveLang, type Lang } from "@/lib/i18n";
import { businessName } from "@/lib/tenant-settings";
import { getTenantSession } from "@/server/auth/session";
import { errorFields, log } from "@/lib/log";

export const LANG_COOKIE = "sf_lang";

/*
 * Two families of helpers — pick by WHERE the code runs:
 *
 *  Public page rendering (Server Components under app/%5Fsites/[host]/[lang]): `getSiteTenant`, `requireTenant`,
 *  `siteLang`, `getSiteContext`. They read the tenant tree's root params (`host`, `lang`, set by proxy.ts from the
 *  Host header and the `sf_lang` cookie) through `next/root-params` and the tagged data cache — never headers()
 *  or cookies() — so the pages can be ISR-cached per host + language.
 *
 *  Server Actions, Route Handlers (and admin pages): `getCurrentTenant` / `requireRequestTenant` (src/server/tenant.ts,
 *  from the proxy's `x-tenant-host` header, uncached) and `currentLang` (cookie). `next/root-params` throws there.
 */

/* ───────────── public page rendering ───────────── */

/**
 * Root params of the tenant tree (app/%5Fsites/[host]/[lang]/layout.tsx). Typed here explicitly: `next typegen`
 * decides root layouts with a heuristic that treats the `(super)` group's layout as "/" and so generates no
 * root-param types for this tree (the runtime loader walks the file system and does provide `host` and `lang`).
 * Values are validated below either way.
 */
const rootHost = rootHostParam as () => Promise<string | undefined>;
const rootLang = rootLangParam as () => Promise<string | undefined>;

/** Host of the tenant page being rendered (root param), or "" when it is not a plain hostname. */
const siteHost = cache(async (): Promise<string> => {
  const h = ((await rootHost()) ?? "").toLowerCase();
  return isValidHostname(h) ? h : "";
});

/** Tenant of the page being rendered (cached lookup), or null for an unknown host. */
export const getSiteTenant = cache(async (): Promise<TenantContext | null> => {
  const h = await siteHost();
  return h ? getCachedTenantByHost(h) : null;
});

/** Tenant of the page being rendered; `notFound()` for an unknown host. Public page rendering only. */
export const requireTenant = cache(async (): Promise<TenantContext> => {
  const tc = await getSiteTenant();
  if (!tc) notFound();
  return tc;
});

/**
 * Effective language of the page being rendered. The `lang` root param is the visitor's explicit choice
 * (`en` | `ur`) or `d` (none); `resolveLang` falls back to the tenant's `defaultLang` and only honours Urdu when
 * the tenant has enabled it.
 */
export const siteLang = cache(async (): Promise<Lang> => {
  const [tc, seg] = await Promise.all([getSiteTenant(), rootLang()]);
  const choice = isLang(seg) ? seg : undefined;
  if (!tc) return choice ?? "en";
  return resolveLang(choice, tc.settings.languages);
});

/**
 * May the page being rendered show the tenant's content? ACTIVE sites: yes. DRAFT sites: only to signed-in staff in
 * Draft Mode (entered via admin/preview). SUSPENDED: never. The `(site)` layout renders "coming soon" / "suspended"
 * instead of `children`, but App Router pages render in parallel with their layout — without this gate the page's
 * content (products, posts, …) was still serialized into the RSC payload of the cached "coming soon" page.
 * Draft Mode bypasses the ISR cache, so reading the session there never leaks into a cached page.
 */
export const siteContentVisible = cache(async (): Promise<boolean> => {
  const tc = await getSiteTenant();
  if (!tc) return false;
  if (tc.tenant.status === "ACTIVE") return true;
  if (tc.tenant.status !== "DRAFT") return false;
  const { isEnabled } = await draftMode();
  if (!isEnabled) return false;
  const staff = await getTenantSession(tc.tenant.id).catch((err: unknown) => {
    log.warn("draft preview: session lookup failed", { tenantId: tc.tenant.id, ...errorFields(err) });
    return null;
  });
  return Boolean(staff);
});

/**
 * Tenant + template + content for the page being rendered. Calls notFound() for unknown hosts and when the site is
 * not visible to this request (unpublished / suspended, see `siteContentVisible`), so a page never renders content
 * the layout is hiding.
 */
export const getSiteContext = cache(async (): Promise<SiteContext> => {
  const tc = await getSiteTenant();
  if (!tc) notFound();
  if (!(await siteContentVisible())) notFound();
  const ctx = await buildSiteContext(tc, await siteLang());
  if (!ctx) notFound();
  // Urdu pages show the Urdu business name (Settings › Business) in the header, footer and copy when one is set.
  const name = businessName(ctx.tenant.name, ctx.settings, ctx.lang);
  return name === ctx.tenant.name ? ctx : { ...ctx, tenant: { ...ctx.tenant, name } };
});

/* ───────────── Server Actions / Route Handlers / admin ───────────── */

/**
 * Effective language of the current request from the visitor's `sf_lang` cookie, then the tenant's
 * `settings.languages.defaultLang`; Urdu is only honoured when the tenant has enabled it (`resolveLang`).
 * Off a tenant host (no tenant resolved) only the cookie counts. For Server Actions, Route Handlers and admin
 * pages — public page rendering uses `siteLang()`.
 */
export const currentLang = cache(async (): Promise<Lang> => {
  const [jar, tc] = await Promise.all([cookies(), getCurrentTenant()]);
  const cookie = jar.get(LANG_COOKIE)?.value;
  if (!tc) return isLang(cookie) ? cookie : "en";
  return resolveLang(cookie, tc.settings.languages);
});

/** Tenant of the current Server Action / Route Handler request (proxy header, uncached); `notFound()` when unknown. */
export const requireRequestTenant = cache(async (): Promise<TenantContext> => {
  const tc = await getCurrentTenant();
  if (!tc) notFound();
  return tc;
});
