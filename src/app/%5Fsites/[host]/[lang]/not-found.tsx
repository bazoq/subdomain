import Link from "next/link";
import type { Metadata } from "next";
import { getSiteTenant, siteLang } from "@/server/site";
import { t, ui, type Lang } from "@/lib/i18n";
import { StatusPage } from "@/components/site/status-page";
import { UNKNOWN_HOST_TITLE, UnknownHostContent } from "@/components/site/unknown-host";

/**
 * Head of this boundary. An unknown host keeps the "not set up yet" title (the root layout's metadata would be
 * overridden by a not-found title otherwise); a known tenant gets the plain "Page not found" title. noindex either
 * way (Next adds it to every 404 too).
 */
export async function generateMetadata(): Promise<Metadata> {
  const tc = await getSiteTenant().catch(() => null);
  if (!tc) return { title: { absolute: UNKNOWN_HOST_TITLE }, robots: { index: false, follow: false } };
  return { title: t(ui.pageNotFound, await siteLang()), robots: { index: false, follow: true } };
}

/**
 * Not-found boundary directly under the tenant root layout. Public pages have their own branded
 * `(site)/not-found.tsx`; this one serves `notFound()` thrown by the `(site)` layout itself and by admin routes
 * without a closer boundary. For a host that maps to no tenant (the root layout renders a plain document) it shows
 * "This site is not set up yet" — answered with HTTP 404 because the `notFound()` runs before anything streams.
 * Body-level only — the root layout owns `<html>`/`<body>`.
 */
export default async function TenantNotFound() {
  const tc = await getSiteTenant().catch(() => null);
  if (!tc) return <UnknownHostContent />;
  const lang: Lang = await siteLang();
  return (
    <StatusPage eyebrow="404" title={t(ui.pageNotFound, lang)} text={t(ui.pageNotFoundText, lang)} lang={lang}>
      <Link href="/" className="t-btn t-btn-primary">
        {t(ui.backHome, lang)}
      </Link>
    </StatusPage>
  );
}
