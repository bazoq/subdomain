import type { NextConfig } from "next";

/**
 * Security headers. Everything here is static (no per-request state); the per-request nonce
 * and the strict report-only CSP for admin surfaces are produced by `src/proxy.ts`. Keep the two policies in sync.
 * Pure (env passed in) and exported for tests/unit/security-headers.test.ts.
 */
export interface SecurityEnv {
  rootDomain: string;
  isDev: boolean;
  r2Account?: string;
}

type Header = { key: string; value: string };
type HostMatch = { type: "host"; value: string };
export type HeaderRule = { source: string; headers: Header[]; has?: HostMatch[]; missing?: HostMatch[] };

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Third-party origins of the tracking tags a tenant can switch on in Admin → Marketing (src/modules/marketing; the
 * scripts load only after cookie consent and only when an ID is set). Sources: Google's tag CSP guide
 * (developers.google.com/tag-platform/security/guides/csp: GA, Ads conversion / remarketing, GTM + preview mode),
 * Meta Pixel (connect.facebook.net, www.facebook.com/tr) and TikTok Pixel (analytics.tiktok.com, *.tiktokw.us).
 * Only tenant public pages get them: platform pages and every admin surface keep the tight policy.
 * NB: tags that a GTM container injects from other hosts (Hotjar, Clarity …) stay blocked on purpose.
 */
const TRACKING = {
  script: [
    "https://www.googletagmanager.com",
    "https://tagmanager.google.com",
    "https://www.googleadservices.com",
    "https://www.google.com",
    "https://googleads.g.doubleclick.net",
    "https://connect.facebook.net",
    "https://analytics.tiktok.com",
  ],
  connect: [
    "https://*.googletagmanager.com",
    "https://*.google-analytics.com",
    "https://*.analytics.google.com",
    "https://*.g.doubleclick.net",
    "https://ad.doubleclick.net",
    "https://www.googleadservices.com",
    "https://pagead2.googlesyndication.com",
    "https://*.google.com",
    "https://*.google.com.pk",
    "https://www.facebook.com",
    "https://connect.facebook.net",
    "https://analytics.tiktok.com",
    "https://*.tiktokw.us",
  ],
  style: ["https://tagmanager.google.com"],
  frame: ["https://www.googletagmanager.com", "https://td.doubleclick.net"],
} as const;

/**
 * Enforced, pragmatic CSP.
 *
 * Why `script-src 'unsafe-inline'` stays: public pages are prerendered / ISR-cached, so one HTML response is served
 * to many visitors and cannot carry a per-request nonce, and Next's inline RSC payload scripts change with every
 * render (no stable hashes). Scripts are still limited to our own origin (+ the tracking hosts above on tenant pages),
 * and every dynamic value is rendered through React escaping / validated JSON-LD. Admin surfaces (always dynamic)
 * additionally get a strict nonce policy in report-only mode from proxy.ts (reports to /api/csp-report).
 * Everything else is locked down: no plugins, no foreign form targets, no <base> hijack, framing only by ourselves.
 */
export function buildCsp(env: SecurityEnv, opts: { frameAncestors: string; tracking: boolean }): string {
  const r2 = (env.r2Account ?? "").replace(/[^a-z0-9]/gi, "");
  const r2Api = r2 ? ` https://${r2}.r2.cloudflarestorage.com` : "";
  const extra = (list: readonly string[]) => (opts.tracking ? ` ${list.join(" ")}` : "");
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${env.isDev ? " 'unsafe-eval'" : ""}${extra(TRACKING.script)}`,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com${extra(TRACKING.style)}`,
    // Uploaded images are served from the platform root (`/media/*`); in dev that is http://localhost:3000.
    // `https:` also covers the tracking pixels (www.facebook.com/tr, google-analytics, doubleclick …).
    `img-src 'self' data: blob: https:${env.isDev ? " http://localhost:*" : ""}`,
    "font-src 'self' data: https://fonts.gstatic.com",
    "media-src 'self' blob: https:",
    // Browser uploads PUT straight to R2 with a presigned URL.
    `connect-src 'self'${r2Api}${extra(TRACKING.connect)}${env.isDev ? " ws: wss:" : ""}`,
    "worker-src 'self' blob:",
    `frame-src https://www.youtube-nocookie.com https://www.youtube.com https://www.google.com https://maps.google.com${extra(TRACKING.frame)}`,
    `frame-ancestors ${opts.frameAncestors}`,
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    "manifest-src 'self'",
    ...(env.isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

/**
 * The `headers()` rules. Host-dependent parts use `has` / `missing` host conditions (Next matches the value as
 * `^value$` against the lower-cased hostname without port; when several rules set the same key, the LAST one wins):
 *  - tenant public pages (any host that is not the platform host): CSP with the tracking hosts; framed only by
 *    themselves and the platform root (super-admin preview), not by every `*.ROOT_DOMAIN` tenant;
 *  - platform host (ROOT_DOMAIN, www.ROOT_DOMAIN): no tracking hosts, framed only by itself;
 *  - HSTS (production only): `includeSubDomains; preload` on ROOT_DOMAIN and its subdomains (we own that zone);
 *    tenant custom domains get a plain 1-year max-age, because includeSubDomains would force HTTPS on the tenant's
 *    other subdomains (mail., erp. …) and preload is a consent only the domain owner can give;
 *  - COOP `same-origin-allow-popups` on public pages (keeps wa.me / payment popups working), `same-origin` on admin;
 *  - admin / super: never framed, never indexed, no tracking hosts.
 */
export function securityHeaders(env: SecurityEnv): HeaderRule[] {
  const root = env.rootDomain.trim().toLowerCase().replace(/^www\./, "").replace(/\.$/, "") || "localhost";
  const rootRe = escapeRe(root);
  const platformHost: HostMatch = { type: "host", value: `(?:www\\.)?${rootRe}` };
  const rootFamily: HostMatch = { type: "host", value: `(?:[a-z0-9-]+\\.)*${rootRe}` };
  const platformOrigin = root === "localhost" || env.isDev ? "http://localhost:*" : `https://${root}`;

  const PUBLIC = "/((?!media/).*)"; // `/media/*` (uploaded files) sets its own sandboxing headers in its route handler
  const admin: Header[] = [
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    { key: "Content-Security-Policy", value: buildCsp(env, { frameAncestors: "'none'", tracking: false }) },
  ];

  return [
    {
      source: PUBLIC,
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "X-DNS-Prefetch-Control", value: "on" },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=(), browsing-topics=(), interest-cohort=()",
        },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        { key: "Content-Security-Policy", value: buildCsp(env, { frameAncestors: `'self' ${platformOrigin}`, tracking: true }) },
      ],
    },
    {
      source: PUBLIC,
      has: [platformHost],
      headers: [{ key: "Content-Security-Policy", value: buildCsp(env, { frameAncestors: "'self'", tracking: false }) }],
    },
    // HSTS only makes sense over TLS; sending it in dev would poison localhost for other projects.
    ...(env.isDev
      ? []
      : [
          { source: PUBLIC, missing: [rootFamily], headers: [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] },
          {
            source: PUBLIC,
            has: [rootFamily],
            headers: [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }],
          },
        ]),
    { source: "/admin", headers: admin },
    { source: "/admin/:path*", headers: admin },
    { source: "/super", headers: admin },
    { source: "/super/:path*", headers: admin },
    // Every API answer is no-store, except /api/lang/default: the proxy's language lookup (public data) sets its own
    // short CDN cache, which this rule would otherwise overwrite (one function call per proxy lookup instead of one
    // per host every few minutes).
    { source: "/api/:path((?!lang/default$).*)", headers: [{ key: "Cache-Control", value: "no-store" }] },
    // C2 payment gateway pages (src/app/api/pay/**): they post a form to the gateway, and card payments continue through
    // 3-D Secure pages on any bank's host, so `form-action` must allow https targets. The page content is ours (escaped
    // hidden fields); the only script is the auto-submit line, allowed by hash (AUTO_SUBMIT_SCRIPT in
    // src/server/payments/providers/http.ts, unit-tested). Being last, this rule's CSP replaces the tenant one.
    {
      source: "/api/pay/:path*",
      headers: [
        {
          key: "Content-Security-Policy",
          value: [
            "default-src 'none'",
            `script-src '${PAY_AUTO_SUBMIT_HASH}'`,
            "style-src 'unsafe-inline'",
            "img-src 'self' data:",
            "form-action 'self' https:",
            "frame-ancestors 'none'",
            "base-uri 'none'",
          ].join("; "),
        },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    },
  ];
}

/** CSP hash of the gateway pages' only inline script (must equal autoSubmitScriptHash(); tests/unit/gateways.test.ts). */
export const PAY_AUTO_SUBMIT_HASH = "sha256-q5KY1Db1o6naIOHsBG0+u+qQzRbGriOa/QOlmJqa0zs=";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  /**
   * `typedRoutes` is stable in Next 16 but OFF here on purpose: trialled 2026-09-27, it produced 343 type errors
   * (template nav/`href` props are plain strings). Turn it on once `Link`/`href` usages are migrated to `Route`.
   * `serverExternalPackages` is not needed: `pg`, `@prisma/client` and `@aws-sdk/client-s3` are already in
   * Next's built-in external list; `bcryptjs` and `jose` are pure JS.
   */
  typedRoutes: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return securityHeaders({
      rootDomain: process.env.ROOT_DOMAIN ?? process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost",
      isDev: process.env.NODE_ENV !== "production",
      r2Account: process.env.R2_ACCOUNT_ID ?? "",
    });
  },
};

export default nextConfig;
