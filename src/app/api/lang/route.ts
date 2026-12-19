import { NextResponse, type NextRequest } from "next/server";
import { safeRedirectPath } from "@/server/auth/redirect";
import { currentHost, getCachedTenantByHost } from "@/server/tenant";
import { switchLangTarget, type SiteLanguages } from "@/lib/lang-url";
import { errorFields, log } from "@/lib/log";

const COOKIE = "sf_lang";

/**
 * GET /api/lang?to=ur&back=/shop — sets the language cookie for this host and redirects to `back` in that language
 * (`/ur/shop` on an English-default store, `/shop` for its default language). `back` is restricted to a same-origin
 * path (see safeRedirectPath), so this can never be used as an open redirect. The cookie is not HttpOnly on purpose:
 * the client toggle reads it. The tenant's language settings come from the cached host lookup.
 */
export async function GET(req: NextRequest) {
  const to = req.nextUrl.searchParams.get("to") === "ur" ? "ur" : "en";
  const back = safeRedirectPath(req.nextUrl.searchParams.get("back"), "/");
  let site: SiteLanguages | null = null;
  try {
    const host = await currentHost();
    const tc = host ? await getCachedTenantByHost(host) : null;
    site = tc ? tc.settings.languages : null;
  } catch (err) {
    log.warn("lang switch: tenant lookup failed", errorFields(err));
  }
  // Re-checked after localizing: the result is built from a safe path, but the Location must stay a same-origin path.
  const target = safeRedirectPath(switchLangTarget(back, to, site), "/");
  // Relative Location: the browser resolves it against the host it asked (demo-x.localhost, a custom domain).
  // `new URL(back, req.nextUrl.origin)` used the server's own origin (localhost:3000), which left the tenant.
  const res = new NextResponse(null, { status: 303, headers: { Location: target } });
  res.cookies.set(COOKIE, to, {
    path: "/",
    sameSite: "lax",
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
