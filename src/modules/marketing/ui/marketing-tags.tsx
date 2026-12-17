"use client";

import * as React from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import type { Lang } from "@/lib/i18n";
import type { MarketingConfig } from "../ids";
import {
  CONSENT_ALL,
  CONSENT_COOKIE,
  CONSENT_NONE,
  CONSENT_READY_EVENT,
  CONSENT_SETTINGS_EVENT,
  consentCookieString,
  effectiveConsent,
  googleConsent,
  parseConsent,
  serializeConsent,
  type ConsentChoice,
} from "../consent";
import { attachEventSink, toAdsConversion, toGa4, toMeta, toTikTok, type TrackedEvent } from "../events";
import { ConsentBanner } from "./consent-banner";

/**
 * Tag loader for tenant public pages (rendered by the (site) layout only — never admin / super).
 *
 * Order of operations (all client-side, after hydration, so nothing blocks rendering or shifts layout):
 *  1. Google (GA4 / Ads via gtag, or GTM): the `dataLayer` + `gtag` stub is created and Consent Mode v2 defaults are
 *     pushed FIRST (denied until the visitor chooses; granted in "implied" mode), then gtag.js / gtm.js load with
 *     `afterInteractive`. Before consent Google only receives cookieless consent-mode pings.
 *  2. Meta Pixel and TikTok Pixel are advertising tags: their scripts are not requested at all until ads consent.
 *     Events tracked on the current page before that are replayed (same event ids) once consent is given.
 *  3. Choices are stored in the first-party `sf_consent` cookie (6 months) and pushed to Google as a consent update.
 *
 * Soft navigations: GA4 counts them through Enhanced measurement ("page changes based on browser history events",
 * on by default), the Meta pixel tracks history changes itself, TikTok gets `ttq.page()` here.
 */

type Fn = (...args: unknown[]) => void;
type FbqStub = Fn & { callMethod?: Fn; queue: unknown[]; push: unknown; loaded: boolean; version: string };
type TtqQueue = unknown[] & { [key: string]: unknown };
type TtqStub = TtqQueue & { page: Fn; track: Fn; revokeConsent?: Fn; grantConsent?: Fn };

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Fn;
    fbq?: FbqStub;
    _fbq?: FbqStub;
    ttq?: TtqStub;
    TiktokAnalyticsObject?: string;
  }
}


function ensureGtag(): Fn {
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag() {
      // gtag.js expects the `arguments` object itself
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
  }
  return window.gtag;
}

/** Meta's documented base-code stub, without the script injection (next/script loads fbevents.js). */
function ensureFbq(pixelId: string): FbqStub {
  if (!window.fbq) {
    const n = function (...args: unknown[]) {
      if (n.callMethod) n.callMethod(...args);
      else n.queue.push(args);
    } as FbqStub;
    n.queue = [];
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    window.fbq = n;
    if (!window._fbq) window._fbq = n;
    n("init", pixelId);
    n("track", "PageView");
  }
  return window.fbq;
}

const TIKTOK_SDK = "https://analytics.tiktok.com/i18n/pixel/events.js";
const TTQ_METHODS = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie", "holdConsent", "revokeConsent", "grantConsent"];

/** TikTok's documented base-code stub, without the script injection (next/script loads the SDK). */
function ensureTtq(pixelId: string): void {
  if (window.ttq) return;
  window.TiktokAnalyticsObject = "ttq";
  const defer = (target: TtqQueue, method: string) => {
    target[method] = (...args: unknown[]) => {
      target.push([method, ...args]);
    };
  };
  const ttq = [] as unknown as TtqQueue;
  for (const m of TTQ_METHODS) defer(ttq, m);
  const instances: Record<string, TtqQueue> = {};
  const queue = [] as unknown as TtqQueue;
  queue._u = TIKTOK_SDK;
  instances[pixelId] = queue;
  ttq.methods = TTQ_METHODS;
  ttq.instance = (id: string) => {
    const inst = instances[id] ?? ([] as unknown as TtqQueue);
    for (const m of TTQ_METHODS) defer(inst, m);
    return inst;
  };
  ttq.load = () => undefined; // the SDK is loaded by next/script below
  ttq._i = instances;
  ttq._t = { [pixelId]: Date.now() };
  ttq._o = { [pixelId]: {} };
  window.ttq = ttq as TtqStub;
  window.ttq.page();
}

/* ───────────── stored choice (external store: cookie + in-memory fallback) ───────────── */

const CONSENT_CHANGED_EVENT = "sf:consent-changed";
/** the last choice of this page view, for browsers that refuse the cookie */
let memoryChoice = "";

function cookieValue(): string {
  try {
    for (const part of document.cookie.split(";")) {
      const i = part.indexOf("=");
      if (i > 0 && part.slice(0, i).trim() === CONSENT_COOKIE) return decodeURIComponent(part.slice(i + 1).trim());
    }
  } catch {
    /* cookies disabled */
  }
  return "";
}

/** raw stored value ("" = no choice yet); a string, so the snapshot is stable between reads */
const readRaw = () => cookieValue() || memoryChoice;
/** null on the server and during hydration: nothing consent-dependent renders before the cookie was read */
const serverRaw = () => null;
function subscribeConsent(onChange: () => void) {
  window.addEventListener(CONSENT_CHANGED_EVENT, onChange);
  return () => window.removeEventListener(CONSENT_CHANGED_EVENT, onChange);
}

function storeChoice(c: ConsentChoice) {
  memoryChoice = serializeConsent(c);
  try {
    document.cookie = consentCookieString(c, window.location.protocol === "https:");
  } catch {
    /* cookies disabled: the in-memory choice holds for this page view */
  }
  window.dispatchEvent(new Event(CONSENT_CHANGED_EVENT));
}

export function MarketingTags({ config, lang }: { config: MarketingConfig; lang: Lang }) {
  const pathname = usePathname();
  const google = Boolean(config.ga4Id || config.adsId);
  const gtm = Boolean(config.gtmId);
  const raw = React.useSyncExternalStore(subscribeConsent, readRaw, serverRaw);
  /** undefined until read on the client; null = no choice yet */
  const stored: ConsentChoice | null | undefined = raw === null ? undefined : parseConsent(raw);
  const known = stored !== undefined;
  const consent = known ? effectiveConsent(config.consentMode, stored) : null;
  const adsAllowed = Boolean(consent?.ads);
  /** reopened through "Cookie settings" (or #cookie-settings in the URL) */
  const [reopened, setReopened] = React.useState(() => typeof window !== "undefined" && window.location.hash === "#cookie-settings");
  const [prefsOpen, setPrefsOpen] = React.useState(reopened);
  const bannerOpen = known && config.consentMode === "ask" && (stored === null || reopened);
  /** events of the current page that Meta / TikTok could not receive yet (no ads consent) */
  const pending = React.useRef<TrackedEvent[]>([]);
  const adsLoaded = React.useRef(false);

  // 1. Google stub + Consent Mode defaults, before any Google script (the scripts render only once `known`, i.e. in
  //    the render after this effect has run)
  React.useEffect(() => {
    if (!google && !gtm) return;
    const gtag = ensureGtag();
    gtag("consent", "default", { ...googleConsent(effectiveConsent(config.consentMode, parseConsent(readRaw()))), wait_for_update: 500 });
    // without ad_storage consent, ad click identifiers are redacted from Google requests
    gtag("set", "ads_data_redaction", true);
    gtag("js", new Date());
    if (config.ga4Id) gtag("config", config.ga4Id);
    if (config.adsId) gtag("config", config.adsId);
    if (gtm) window.dataLayer!.push({ "gtm.start": Date.now(), event: "gtm.js" });
  }, [config.consentMode, config.ga4Id, config.adsId, google, gtm]);

  const sendToAds = React.useCallback(
    (ev: TrackedEvent) => {
      if (config.metaPixelId && window.fbq) {
        const call = toMeta(ev);
        if (call) window.fbq("track", call.name, call.params, { eventID: call.eventId });
      }
      if (config.tiktokPixelId && window.ttq) {
        for (const call of toTikTok(ev)) window.ttq.track(call.name, call.params, { event_id: call.eventId });
      }
    },
    [config.metaPixelId, config.tiktokPixelId],
  );

  // 2. ads consent → create the Meta / TikTok stubs (scripts render below) and replay this page's events
  React.useEffect(() => {
    if (!adsAllowed || adsLoaded.current) return;
    if (!config.metaPixelId && !config.tiktokPixelId) return;
    adsLoaded.current = true;
    if (config.metaPixelId) ensureFbq(config.metaPixelId);
    if (config.tiktokPixelId) ensureTtq(config.tiktokPixelId);
    for (const ev of pending.current.splice(0)) sendToAds(ev);
  }, [adsAllowed, config.metaPixelId, config.tiktokPixelId, sendToAds]);

  // 3. events → vendors (reads the latest consent at delivery time)
  const deliver = React.useEffectEvent((ev: TrackedEvent) => {
    if (google || gtm) {
      const g = toGa4(ev);
      if (google) {
        const gtag = ensureGtag();
        gtag("event", g.name, config.ga4Id ? { ...g.params, send_to: config.ga4Id } : g.params);
        const conv = toAdsConversion(ev, config.adsId, config.adsPurchaseLabel);
        if (conv) gtag("event", "conversion", conv);
      }
      if (gtm) {
        window.dataLayer!.push({ ecommerce: null });
        window.dataLayer!.push({ event: g.name, event_id: ev.eventId, ecommerce: g.params });
      }
    }
    if (config.metaPixelId || config.tiktokPixelId) {
      if (adsAllowed && adsLoaded.current) sendToAds(ev);
      else {
        pending.current.push(ev);
        if (pending.current.length > 20) pending.current.shift();
      }
    }
  });
  React.useEffect(() => {
    if (!known) return; // attach once consent is known so queued events are routed correctly
    return attachEventSink((ev) => deliver(ev));
  }, [known]);

  // soft navigation: new page → drop events that were never sent; TikTok page view
  const firstPath = React.useRef(true);
  React.useEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    pending.current = [];
    if (adsLoaded.current && config.tiktokPixelId && window.ttq) window.ttq.page();
  }, [pathname, config.tiktokPixelId]);

  const choose = (c: ConsentChoice) => {
    storeChoice(c);
    setReopened(false);
    setPrefsOpen(false);
    if (google || gtm) ensureGtag()("consent", "update", googleConsent(effectiveConsent(config.consentMode, c)));
    if (!c.ads && adsLoaded.current) {
      // withdrawn: stop sending; the pixels' own cookies expire on their schedule
      if (window.fbq) window.fbq("consent", "revoke");
      window.ttq?.revokeConsent?.();
    } else if (c.ads && adsLoaded.current) {
      if (window.fbq) window.fbq("consent", "grant");
      window.ttq?.grantConsent?.();
    }
  };

  // "Cookie settings" link anywhere on the page
  React.useEffect(() => {
    const open = () => {
      setReopened(true);
      setPrefsOpen(true);
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href="#cookie-settings"]');
      if (!a) return;
      e.preventDefault();
      open();
    };
    window.addEventListener(CONSENT_SETTINGS_EVENT, open);
    document.addEventListener("click", onClick);
    const g = (window.__sfMarketing ??= { q: [] });
    g.consentUi = config.consentMode === "ask";
    window.dispatchEvent(new Event(CONSENT_READY_EVENT));
    return () => {
      window.removeEventListener(CONSENT_SETTINGS_EVENT, open);
      document.removeEventListener("click", onClick);
      g.consentUi = false;
    };
  }, [config.consentMode]);

  const tiktokSrc = adsAllowed && config.tiktokPixelId ? `${TIKTOK_SDK}?sdkid=${encodeURIComponent(config.tiktokPixelId)}&lib=ttq` : null;

  return (
    <>
      {known && google ? <Script id="sf-gtag" src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent((config.ga4Id ?? config.adsId)!)}`} strategy="afterInteractive" /> : null}
      {known && gtm ? <Script id="sf-gtm" src={`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(config.gtmId!)}`} strategy="afterInteractive" /> : null}
      {adsAllowed && config.metaPixelId ? <Script id="sf-meta-pixel" src="https://connect.facebook.net/en_US/fbevents.js" strategy="lazyOnload" /> : null}
      {tiktokSrc ? <Script id="sf-tiktok-pixel" src={tiktokSrc} strategy="lazyOnload" /> : null}
      {bannerOpen ? (
        <ConsentBanner
          lang={lang}
          current={stored ?? null}
          prefsOpen={prefsOpen}
          onPrefs={() => setPrefsOpen((v) => !v)}
          onAcceptAll={() => choose(CONSENT_ALL)}
          onReject={() => choose(CONSENT_NONE)}
          onSave={choose}
          onClose={stored ? () => setReopened(false) : undefined}
          vendors={{ analytics: Boolean(config.ga4Id || config.gtmId), ads: Boolean(config.adsId || config.gtmId || config.metaPixelId || config.tiktokPixelId) }}
        />
      ) : null}
    </>
  );
}
