import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * GET /api/cron/maintenance wiring (C3): the customer reset-token purge runs behind CRON_SECRET next to the other
 * housekeeping tasks, its count is reported, and a failing task does not stop the others. The purge filter itself
 * (link rows survive) is tested in customer-auth.test.ts.
 */
const st = vi.hoisted(() => ({ secret: "cron-secret-for-tests" as string | undefined, resetFails: false }));

vi.mock("@/config/env", async (orig) => {
  const real = await orig<typeof import("@/config/env")>();
  const env = { ...real.env };
  Object.defineProperty(env, "CRON_SECRET", { get: () => st.secret, enumerable: true });
  return { ...real, env };
});
vi.mock("@/server/auth/session", () => ({ purgeExpiredSessions: vi.fn(async () => 4) }));
vi.mock("@/server/rate-limit", () => ({ purgeExpiredRateLimits: vi.fn(async () => 5) }));
vi.mock("@/server/storage/media", () => ({ purgeUnconfirmedMedia: vi.fn(async () => 0) }));
vi.mock("@/server/storage/public-uploads", () => ({ purgeOrphanPublicUploads: vi.fn(async () => 0) }));
vi.mock("@/server/customer-auth/tokens", () => ({
  purgeExpiredResetTokens: vi.fn(async () => {
    if (st.resetFails) throw new Error("db down");
    return 3;
  }),
}));

const { GET } = await import("@/app/api/cron/maintenance/route");
const tokens = await import("@/server/customer-auth/tokens");

const req = (auth?: string) => new NextRequest("https://internal.invalid/api/cron/maintenance", { headers: auth ? { authorization: auth } : {} });

beforeEach(() => {
  st.secret = "cron-secret-for-tests";
  st.resetFails = false;
});

describe("cron maintenance: customer reset tokens", () => {
  it("runs the reset-token purge with the other tasks and reports its count", async () => {
    const res = await GET(req("Bearer cron-secret-for-tests"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.results).toMatchObject({ sessions: 4, rateLimits: 5, customerResetTokens: 3 });
    expect(tokens.purgeExpiredResetTokens).toHaveBeenCalledTimes(1);
  });

  it("a failing purge is reported as an error without stopping the other tasks", async () => {
    st.resetFails = true;
    const body = await (await GET(req("Bearer cron-secret-for-tests"))).json();
    expect(body.results).toMatchObject({ sessions: 4, rateLimits: 5, customerResetTokens: "error" });
  });

  it("nothing runs without the right secret", async () => {
    expect((await GET(req("Bearer wrong"))).status).toBe(401);
    expect((await GET(req())).status).toBe(401);
    st.secret = undefined;
    expect((await GET(req("Bearer cron-secret-for-tests"))).status).toBe(404);
    expect(tokens.purgeExpiredResetTokens).not.toHaveBeenCalled();
  });
});
