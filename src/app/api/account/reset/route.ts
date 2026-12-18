import { NextResponse, type NextRequest } from "next/server";
import { isProd } from "@/config/env";
import { RESET_COOKIE, RESET_TOKEN_MINUTES, ACCOUNT_PATHS } from "@/server/customer-auth/constants";

const TOKEN_RE = /^[A-Za-z0-9_-]{40,48}$/;

/**
 * GET /api/account/reset?token=… — target of the password-reset e-mail link. Moves the token into a short-lived httpOnly
 * cookie and redirects to /account/reset, so the token is never part of a page URL that analytics / ad tags (page_view,
 * referrers) could read. Nothing is checked or consumed here: e-mail link scanners that open the link do no harm, and
 * the reset page / action validate the token (single use, 30 minutes, same tenant).
 */
export function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  // relative Location: the browser stays on the store host it asked (see api/lang)
  const res = new NextResponse(null, { status: 303, headers: { Location: ACCOUNT_PATHS.reset } });
  if (TOKEN_RE.test(token)) {
    res.cookies.set(RESET_COOKIE, token, { path: "/", sameSite: "lax", httpOnly: true, secure: isProd, maxAge: RESET_TOKEN_MINUTES * 60 });
  } else {
    res.cookies.delete({ name: RESET_COOKIE, path: "/" });
  }
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
