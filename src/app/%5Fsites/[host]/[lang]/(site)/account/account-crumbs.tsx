import { JsonLd } from "@/components/site/json-ld";
import { t, ui, type Lang } from "@/lib/i18n";
import { breadcrumbJsonLd } from "@/server/site-seo";
import type { TenantContext } from "@/server/tenant";

/** One step of an account page's trail: its label and its page (the last one is the page itself). */
export type AccountCrumb = { label: string; path: string };

/** The visible PageTitle crumbs: every step links to its page except the last (the page itself). */
export function accountCrumbs(items: AccountCrumb[]): { label: string; href?: string }[] {
  return items.map((c, i) => (i === items.length - 1 ? { label: c.label } : { label: c.label, href: c.path }));
}

/**
 * BreadcrumbList JSON-LD of an account page (Home › the visible crumbs), like the shop and content pages. The pages
 * are noindex, so this is for consistency (structured-data checks, rich results tools), not ranking.
 */
export function AccountCrumbsLd({ tc, lang, items }: { tc: TenantContext; lang: Lang; items: AccountCrumb[] }) {
  return <JsonLd data={breadcrumbJsonLd(tc, [{ name: t(ui.home, lang), path: "/" }, ...items.map((c) => ({ name: c.label, path: c.path }))], tc.host, lang)} />;
}
