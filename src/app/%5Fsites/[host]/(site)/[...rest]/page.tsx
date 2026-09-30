import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCurrentTenant } from "@/server/tenant";
import { currentLang } from "@/server/site";
import { t, ui, type Lang } from "@/lib/i18n";

/**
 * Head for an unknown URL: a localized "Page not found" title instead of the inherited home title, never indexed.
 * `openGraph` is replaced (child metadata overrides the parent's object), so the home `og:url`/title do not leak onto the 404.
 */
export async function generateMetadata(): Promise<Metadata> {
  const tc = await getCurrentTenant().catch(() => null);
  const lang: Lang = tc?.settings.languages.urduEnabled ? await currentLang() : "en";
  const title = t(ui.pageNotFound, lang);
  const description = t(ui.pageNotFoundText, lang);
  return {
    title,
    description,
    robots: { index: false, follow: true },
    openGraph: { title, description, ...(tc ? { siteName: tc.tenant.name } : {}) },
    twitter: { title, description },
  };
}

/**
 * Catch-all for URLs on a tenant host that match no public route. Without it Next would serve its
 * unstyled default 404; with it the branded `(site)/not-found.tsx` renders inside the template layout.
 * Static and dynamic sibling segments (`/shop/[slug]`, `/sitemap.xml`, `/admin/**`) always win over this.
 * `(site)` deliberately has no `loading.tsx`: a segment-level Suspense fallback would start streaming before
 * `notFound()` and turn every 404 into a soft 404 (HTTP 200).
 */
export default function CatchAllNotFound(): never {
  notFound();
}
