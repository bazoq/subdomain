import "server-only";
import { errorFields, log } from "@/lib/log";

/** True while `next build` prerenders pages (no visitor is waiting, the database may lag behind migrations). */
export const IS_BUILD_PHASE = process.env.NEXT_PHASE === "phase-production-build";

/**
 * Database read for an ISR-cached page.
 *
 *  - During `next build` a failing read returns `buildFallback` (logged), so a database blip can never fail a
 *    deploy. The page then self-heals on its next revalidation.
 *  - At runtime the error propagates. During a background revalidation Next keeps serving the last good page,
 *    which is far better than caching an empty fallback (e.g. "no articles") for the whole revalidate window.
 */
export async function isrRead<T>(label: string, read: () => Promise<T>, buildFallback: T): Promise<T> {
  try {
    return await read();
  } catch (err) {
    if (!IS_BUILD_PHASE) throw err;
    log.warn("isr.build_read_failed", { label, ...errorFields(err) });
    return buildFallback;
  }
}
