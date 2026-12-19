import Link from "next/link";
import type { Metadata, Route } from "next";
import { getSiteTenant, siteLang } from "@/server/site";
import { getTemplateMeta } from "@/templates/registry";
import { t, ui, type Lang } from "@/lib/i18n";
import { safeLinkHref } from "@/lib/utils";
import { tenantNotFoundMetadata } from "@/server/site-seo";
import { statusPageMetadata } from "@/server/site-status";

/**
 * 404 head (`<title>Page not found | <name></title>`, noindex). Next takes a 404's metadata from the layouts and
 * this file, not from the page that called `notFound()`, so it must be declared here.
 * The same metadata is used when the `(site)` layout shows a status page instead of the page (its pages call
 * `notFound()` through getSiteContext): a suspended store is titled "temporarily unavailable", an unpublished one
 * "Coming soon", an unknown host "not set up yet" — never "Page not found" (statusPageMetadata).
 */
export async function generateMetadata(): Promise<Metadata> {
  return (await statusPageMetadata()) ?? tenantNotFoundMetadata();
}

/**
 * Branded 404 for public pages: renders inside the template layout (header/footer present), so it is a
 * `<section>`, not a `<main>`. Reached via `notFound()` from a page or the `[...rest]` catch-all.
 * No database access beyond the cached tenant lookup, so it cannot fail.
 */
export default async function SiteNotFound() {
  const tc = await getSiteTenant().catch(() => null);
  const lang: Lang = tc ? await siteLang() : "en";
  const nav = tc ? (getTemplateMeta(tc.tenant.templateId)?.nav ?? []) : [];
  const seen = new Set<string>();
  const popular = nav
    .map((item) => {
      const link = safeLinkHref(item.href);
      // Nav anchors like "#about" point at home-page sections; on the 404 page they must go back to "/#about".
      if (link && !link.external && (link.href.startsWith("#") || link.href.startsWith("?"))) link.href = `/${link.href}`;
      return { label: t(item.label, lang), link };
    })
    .filter((x): x is { label: string; link: { href: string; external: false } } => {
      if (!x.label || !x.link || x.link.external || x.link.href === "/" || x.link.href === "/#" || seen.has(x.link.href)) return false;
      seen.add(x.link.href);
      return true;
    })
    .slice(0, 5);

  return (
    <section className="t-container py-20 text-center sm:py-28">
      <p className="t-eyebrow">404</p>
      <h1 className="font-heading mt-3 text-3xl font-bold tracking-tight text-balance sm:text-4xl">{t(ui.pageNotFound, lang)}</h1>
      <p className="mx-auto mt-4 max-w-md text-pretty text-t-muted-fg">{t(ui.pageNotFoundText, lang)}</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className="t-btn t-btn-primary">
          {t(ui.backHome, lang)}
        </Link>
        <Link href="/contact" className="t-btn t-btn-outline text-t-fg">
          {t(ui.contactUs, lang)}
        </Link>
      </div>
      {popular.length ? (
        <nav aria-label={t(ui.popularPages, lang)} className="mt-12">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-t-muted-fg rtl:tracking-normal">{t(ui.popularPages, lang)}</h2>
          <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            {popular.map((p) => (
              <li key={p.link.href}>
                {/* AA ink (bright primaries were 2.8:1); the `text-t-primary` class stays as the template hook */}
                <Link href={p.link.href as Route} className="font-medium text-t-primary underline-offset-4 hover:underline [--t-primary:var(--t-ink,var(--t-primary-ink))]">
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </section>
  );
}
