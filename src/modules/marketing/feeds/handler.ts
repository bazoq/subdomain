import "server-only";
import { NextResponse } from "next/server";
import { getCurrentTenant } from "@/server/tenant";
import { log, errorFields } from "@/lib/log";
import type { FeedKind } from "../ids";
import { parseGroups } from "./build";
import { feedsAvailable, renderFeed } from "./data";

const CONTENT_TYPE: Record<FeedKind, string> = {
  google: "application/xml; charset=utf-8",
  tiktok: "application/xml; charset=utf-8",
  meta: "text/csv; charset=utf-8",
};

/**
 * GET handler of `/feeds/{google.xml,meta.csv,tiktok.xml}` on a tenant host (proxy.ts rewrites them to
 * `/_sites/<host>/feeds/…`). `?groups=kitchen,accessory` limits the feed to ad-policy groups (see build.ts).
 * Unknown hosts and tenants without a live shop get 404; failures 503 (the platforms retry later).
 */
export function feedHandler(kind: FeedKind) {
  return async function GET(request: Request): Promise<NextResponse> {
    try {
      const tc = await getCurrentTenant();
      if (!tc || !feedsAvailable(tc)) return new NextResponse("Not found", { status: 404, headers: { "cache-control": "no-store" } });
      const groups = parseGroups(new URL(request.url).searchParams.get("groups"));
      const body = await renderFeed(tc, kind, { groups });
      return new NextResponse(body, {
        headers: {
          "content-type": CONTENT_TYPE[kind],
          "cache-control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
          "x-robots-tag": "noindex",
        },
      });
    } catch (err) {
      log.error("marketing feed failed", { kind, ...errorFields(err) });
      return new NextResponse("Service unavailable", { status: 503, headers: { "cache-control": "no-store", "retry-after": "300" } });
    }
  };
}
