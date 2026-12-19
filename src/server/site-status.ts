import "server-only";
import type { Metadata } from "next";
import { getSiteTenant, siteContentVisible, siteLang } from "@/server/site";
import { t, ui } from "@/lib/i18n";
import { UNKNOWN_HOST_TITLE } from "@/components/site/unknown-host";

const STATUS_ROBOTS = { index: false, follow: false } as const;

/**
 * Head of a tenant page that shows a STATUS page instead of its content (public page rendering only):
 *  - unknown host            → "This site is not set up yet | Baxoq"
 *  - SUSPENDED store         → "This website is temporarily unavailable" + the matching text
 *  - unpublished (DRAFT) store, visitor not in staff preview → "Coming soon"
 * null when the store's content is visible (the page's own metadata applies).
 *
 * Needed because the `(site)` layout renders the status page while its pages call `notFound()` (getSiteContext), so
 * Next would otherwise title every such page "Page not found". Used by the tenant root layout (title default),
 * `(site)/not-found.tsx` and the `[...rest]` catch-all.
 */
export async function statusPageMetadata(): Promise<(Metadata & { title: string | { absolute: string } }) | null> {
  const tc = await getSiteTenant().catch(() => null);
  if (!tc) return { title: { absolute: UNKNOWN_HOST_TITLE }, robots: STATUS_ROBOTS };
  if (tc.tenant.status === "ACTIVE" || (await siteContentVisible())) return null;
  const lang = await siteLang();
  const suspended = tc.tenant.status === "SUSPENDED";
  return {
    title: t(suspended ? ui.siteSuspendedTitle : ui.comingSoonTitle, lang),
    description: t(suspended ? ui.siteSuspendedText : ui.comingSoonText, lang),
    robots: STATUS_ROBOTS,
  };
}
