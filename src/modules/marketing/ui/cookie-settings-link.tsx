"use client";

import * as React from "react";
import { ls, t, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CONSENT_READY_EVENT, CONSENT_SETTINGS_EVENT } from "../consent";

const label = ls("Cookie settings", "کوکی سیٹنگز");

function subscribe(cb: () => void) {
  window.addEventListener(CONSENT_READY_EVENT, cb);
  return () => window.removeEventListener(CONSENT_READY_EVENT, cb);
}
const visible = () => Boolean(window.__sfMarketing?.consentUi);
const hidden = () => false;

/**
 * "Cookie settings" footer link: reopens the consent preferences. Renders nothing unless the tenant has tracking tags
 * in "ask" mode (the tag loader announces itself), so stores without tags show no dead link. Workstreams D / F place it
 * in the footer's legal row. A plain `<a href="#cookie-settings">` works too (handled by the tag loader).
 */
export function CookieSettingsLink({ lang, className }: { lang: Lang; className?: string }) {
  const show = React.useSyncExternalStore(subscribe, visible, hidden);
  if (!show) return null;
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(CONSENT_SETTINGS_EVENT))} className={cn("inline-flex min-h-6 items-center underline-offset-4 hover:underline", className)}>
      {t(label, lang)}
    </button>
  );
}
