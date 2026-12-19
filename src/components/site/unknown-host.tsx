import { brand } from "@/config/brand";
import { rootUrl } from "@/config/site";
import { t, ui } from "@/lib/i18n";

/** `<title>` of the "not set up yet" page (set through the tenant root layout's metadata, see layout.tsx). */
export const UNKNOWN_HOST_TITLE = `${t(ui.siteNotSetUpTitle)} | ${brand.name}`;

/** `<body>` classes of the tenant root layout when the host maps to no tenant (no tenant theme to apply). */
export const UNKNOWN_HOST_BODY_CLASS = "min-h-screen bg-slate-950 text-slate-100 antialiased";

/**
 * "This site is not set up yet" — shown when the request host maps to no tenant. The tenant root layout renders a
 * plain document for such a host and every page / admin route calls `notFound()` (requireTenant,
 * requireRequestTenant, requireTenantAdmin) before anything streams, so this renders from `[lang]/not-found.tsx`
 * with an HTTP 404 (noindex added by Next). Kept dependency-free so it can never fail.
 */
export function UnknownHostContent() {
  return (
    <main id="main" className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-300">{brand.name}</p>
      <h1 className="mt-4 text-4xl font-bold text-balance sm:text-5xl">{t(ui.siteNotSetUpTitle)}</h1>
      <p className="mt-4 max-w-md text-pretty text-slate-300">{t(ui.siteNotSetUpText)}</p>
      <a
        href={rootUrl()}
        className="mt-8 rounded-full bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-400/50"
      >
        {t(ui.visit)} {brand.name}
      </a>
    </main>
  );
}
