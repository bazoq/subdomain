import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { tenantNotFoundMetadata } from "@/server/site-seo";

/**
 * Head for an unknown URL: a localized "Page not found" title instead of the inherited home title, never indexed.
 * Next uses the not-found file's metadata once `notFound()` throws (see `(site)/not-found.tsx`); this copy only
 * keeps the head right if the catch-all ever renders without throwing.
 */
export async function generateMetadata(): Promise<Metadata> {
  return tenantNotFoundMetadata();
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
