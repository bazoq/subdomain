import { NextResponse, type NextRequest } from "next/server";
import { getCachedTenantByHost, isValidHostname } from "@/server/tenant";
import { siteDefaultLang } from "@/lib/lang-url";
import { errorFields, log } from "@/lib/log";

/**
 * GET /api/lang/default?host=<hostname> — language settings of the website on `host`, for src/proxy.ts only: it needs
 * the tenant's default language to route language-prefixed URLs (`/en/…` on an English store redirects to `/…`).
 * The proxy has no database access, so it calls this handler (from the platform origin, memoised) instead.
 *
 * Answers public information only (what the site itself shows): `{ found, urduEnabled, defaultLang }`. The host comes
 * from the query (validated hostname; the proxy skips this path) and is read through the tagged data cache, so an
 * unknown host costs one cached lookup. CDN-cacheable for a few minutes: a changed default language reaches the
 * proxy within minutes.
 */
export async function GET(req: NextRequest) {
  const host = (req.nextUrl.searchParams.get("host") ?? "").trim().toLowerCase();
  if (!isValidHostname(host)) return NextResponse.json({ found: false }, { status: 400, headers: { "cache-control": "no-store" } });
  try {
    const tc = await getCachedTenantByHost(host);
    const body = tc
      ? { found: true, urduEnabled: Boolean(tc.settings.languages.urduEnabled), defaultLang: siteDefaultLang(tc.settings.languages) }
      : { found: false };
    return NextResponse.json(body, { headers: { "cache-control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600" } });
  } catch (err) {
    log.warn("lang.default lookup failed", { host, ...errorFields(err) });
    return NextResponse.json({ found: false }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
