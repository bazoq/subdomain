import { feedHandler } from "@/modules/marketing/feeds/handler";

export const dynamic = "force-dynamic";

/** `/feeds/google.xml` on a tenant host (proxy.ts rewrites it here); see src/modules/marketing/feeds. */
export const GET = feedHandler("google");
