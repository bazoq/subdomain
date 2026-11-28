import { describe, expect, it } from "vitest";
import { DEMO_CACHE_TTL_SECONDS, HOST_CACHE_TTL_SECONDS, TENANT_CACHE_TTL_SECONDS, tenantDataTtl } from "@/server/cache-policy";

/**
 * src/server/cache-policy.ts — the data TTL decides how often an ISR tenant page re-renders (Next takes the
 * shortest lifetime of the cached data a page read). Demos must not re-render hourly; customers must not be
 * cached longer than an hour (scheduled posts, "new" badges).
 */
describe("tenant data cache policy", () => {
  it("keeps customer websites at one hour and demo websites at one week", () => {
    expect(tenantDataTtl(false)).toBe(3600);
    expect(TENANT_CACHE_TTL_SECONDS).toBe(3600);
    expect(tenantDataTtl(true)).toBe(7 * 24 * 3600);
    expect(DEMO_CACHE_TTL_SECONDS).toBe(604800);
  });

  it("never lets the host lookup shorten a demo page's lifetime", () => {
    expect(HOST_CACHE_TTL_SECONDS).toBeGreaterThanOrEqual(DEMO_CACHE_TTL_SECONDS);
  });
});
