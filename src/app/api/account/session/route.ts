import { NextResponse } from "next/server";
import { getCurrentTenant } from "@/server/tenant";
import { getCustomerSession, renewCustomerSession, CUSTOMER_COOKIE } from "@/server/customer-auth/session";
import { ACCOUNT_HINT_COOKIE } from "@/server/customer-auth/constants";
import { errorFields, log } from "@/lib/log";

/**
 * POST /api/account/session — keep-alive for storefront customer sessions, called once per browser session from the
 * /account pages (cookies cannot be written while a page renders, and a Server Action that writes cookies would make
 * Next re-render the page). Renews the 30-day session once less than 15 days are left; clears stale cookies when the
 * session is gone (expired, revoked, other tenant). Answers `{ signedIn }` only.
 */
export async function POST() {
  try {
    const tc = await getCurrentTenant();
    const session = tc ? await getCustomerSession(tc.tenant.id) : null;
    if (session) {
      await renewCustomerSession(session);
      return json({ signedIn: true });
    }
    const res = json({ signedIn: false });
    res.cookies.delete({ name: CUSTOMER_COOKIE, path: "/" });
    res.cookies.delete({ name: ACCOUNT_HINT_COOKIE, path: "/" });
    return res;
  } catch (e) {
    log.warn("account.keepalive_failed", errorFields(e));
    return json({ signedIn: false }, 500);
  }
}

function json(body: unknown, status = 200) {
  const res = NextResponse.json(body, { status });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
