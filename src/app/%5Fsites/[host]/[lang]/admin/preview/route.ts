import { draftMode } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentTenant } from "@/server/tenant";
import { getTenantSession } from "@/server/auth/session";
import { safeRedirectPath } from "@/server/auth/redirect";

export const dynamic = "force-dynamic";

/**
 * GET /admin/preview?to=/shop — staff-only entry into the preview of a DRAFT (unpublished) website.
 *
 * Public tenant pages are ISR-cached, so they cannot check a session on every request. Instead this handler
 * checks the tenant staff session, then turns on Next.js Draft Mode for this browser (`__prerender_bypass`
 * cookie): that browser alone bypasses every cache and `(site)/layout.tsx` verifies the session again before
 * it shows the unpublished site. Everyone else keeps getting the cached "coming soon" page.
 * `?exit=1` turns Draft Mode off. `to` is restricted to a same-site path (no open redirect).
 */
export async function GET(req: NextRequest) {
  const to = safeRedirectPath(req.nextUrl.searchParams.get("to"), "/");
  const back = (location: string) => new NextResponse(null, { status: 303, headers: { Location: location, "Cache-Control": "no-store" } });

  if (req.nextUrl.searchParams.get("exit") === "1") {
    (await draftMode()).disable();
    return back(to);
  }

  const tc = await getCurrentTenant();
  if (!tc) return new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const session = await getTenantSession(tc.tenant.id);
  if (!session) return back(`/admin/login?next=${encodeURIComponent(`/admin/preview?to=${to}`)}`);

  (await draftMode()).enable();
  return back(to);
}
