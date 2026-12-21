import type { Metadata, Viewport } from "next";
import { Noto_Nastaliq_Urdu } from "next/font/google";
import "@/app/globals.css";
import { getSiteTenant, siteLang } from "@/server/site";
import { googleFontsCss } from "@/server/google-fonts";
import { siteShareImage, tenantMetadata, tenantViewport } from "@/server/site-seo";
import { getTemplateMeta } from "@/templates/registry";
import { DEFAULT_THEME, DEFAULT_URDU_FONT, googleFontsHref, safeFontName, themeVars } from "@/templates/theme";
import { dirFor, htmlLang } from "@/lib/i18n";
import { UNKNOWN_HOST_BODY_CLASS, UNKNOWN_HOST_TITLE } from "@/components/site/unknown-host";

/**
 * Tenant pages are ISR-cached per host + language (`host` and `lang` are this tree's root params, set by proxy.ts).
 * Nothing in this layout reads headers() or cookies(): the tenant comes from the tagged data cache, so the page is
 * refreshed on demand by `revalidateTenant()` whenever the tenant saves anything. The time-based lifetime is only
 * a safety net: Next uses the SHORTEST lifetime of the cached data a page read, so customer websites re-render at
 * most hourly and demo websites weekly (src/server/cache-policy.ts); the value here is the upper bound.
 * Pages that must render per request (order tracking, admin, filtered listings) opt out themselves
 * (`dynamic = "force-dynamic"`, or they read searchParams / cookies, which Next detects).
 */
export const revalidate = 604800;

/** No host/language is prerendered at build time; every page is rendered on its first visit, then cached. */
export function generateStaticParams() {
  return [];
}

/**
 * Urdu is self-hosted through next/font (no Google Fonts request, no layout shift). `preload: false`
 * because most tenants are English-only; the browser fetches the file only when Urdu text renders.
 * The variable is placed first in `--t-font-urdu` by `themeVars()`. Latin text in Urdu pages does not use this
 * face's metric fallback (local Times New Roman): themeVars() puts the template's Latin family and a Latin-only
 * system sans before the Urdu stack, so brand names and prices do not flash serif while the template font loads.
 */
const nastaliq = Noto_Nastaliq_Urdu({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-nastaliq", display: "swap", preload: false });
const URDU_FONT_VAR = "--font-nastaliq";

export async function generateMetadata(): Promise<Metadata> {
  const tc = await getSiteTenant();
  if (!tc) return { title: UNKNOWN_HOST_TITLE, robots: { index: false, follow: false } };
  // default share image for pages that set none: Settings › SEO, else the hero photo, else the logo
  const [lang, siteImage] = await Promise.all([siteLang(), siteShareImage(tc)]);
  return tenantMetadata(tc, lang, undefined, siteImage);
}

export async function generateViewport(): Promise<Viewport> {
  const tc = await getSiteTenant();
  return tc ? tenantViewport(tc) : { width: "device-width", initialScale: 1, colorScheme: "dark" };
}

/**
 * Root layout for every tenant host (public site + tenant admin). Sets language/direction, validated
 * theme variables and fonts. Unknown hosts get a plain document whose children call `notFound()` (the (site)
 * layout, the admin guards and the login page all require a tenant), so `[lang]/not-found.tsx` renders the
 * "not set up yet" page with an HTTP 404 before anything streams. Never `notFound()` from this root layout
 * itself: Next would answer with an empty error shell.
 */
export default async function TenantRootLayout({ children }: { children: React.ReactNode }) {
  const tc = await getSiteTenant();
  if (!tc) {
    return (
      <html lang="en" dir="ltr">
        <body className={UNKNOWN_HOST_BODY_CLASS}>{children}</body>
      </html>
    );
  }

  const theme = getTemplateMeta(tc.tenant.templateId)?.theme ?? DEFAULT_THEME;
  const vars = themeVars(theme, tc.settings.branding, { urduFontVar: URDU_FONT_VAR, templateId: tc.tenant.templateId });
  // Only a template-specific (non-default) Urdu family still comes from Google Fonts.
  const customUrdu = safeFontName(theme.fonts.urdu);
  const fontsHref = googleFontsHref(theme, Boolean(tc.settings.languages.urduEnabled && customUrdu && customUrdu !== DEFAULT_URDU_FONT));
  // the template fonts' @font-face rules inlined (no render-blocking cross-origin stylesheet); null keeps the <link>
  const [lang, fontCss] = await Promise.all([siteLang(), googleFontsCss(fontsHref)]);

  return (
    // data-scroll-behavior: globals.css sets `scroll-behavior: smooth`; this tells Next to switch it off
    // during route changes (no smooth scroll to the top on navigation, no dev warning).
    <html lang={htmlLang(lang)} dir={dirFor(lang)} data-scroll-behavior="smooth" className={nastaliq.variable} style={vars as React.CSSProperties}>
      <head>
        {fontCss ? (
          <>
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            {/* validated by safeFontFaceCss: only @font-face blocks with https://fonts.gstatic.com sources, no < > */}
            <style dangerouslySetInnerHTML={{ __html: fontCss }} />
          </>
        ) : fontsHref ? (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link rel="stylesheet" href={fontsHref} />
          </>
        ) : null}
      </head>
      <body className="min-h-screen bg-t-bg text-t-fg antialiased">{children}</body>
    </html>
  );
}
