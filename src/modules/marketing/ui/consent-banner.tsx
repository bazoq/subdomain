"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { ls, t, dirFor, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ConsentChoice } from "../consent";

const s = {
  title: ls("Cookies on this website", "اس ویب سائٹ پر کوکیز"),
  text: ls(
    "We use cookies to count visits and to measure our ads, so we can show you relevant offers. Choose what you allow — you can change it any time under “Cookie settings”.",
    "ہم وزٹس گننے اور اپنے اشتہارات کی پیمائش کے لیے کوکیز استعمال کرتے ہیں تاکہ آپ کو متعلقہ آفرز دکھا سکیں۔ منتخب کریں کہ آپ کیا اجازت دیتے ہیں — آپ اسے کسی بھی وقت “کوکی سیٹنگز” میں بدل سکتے ہیں۔",
  ),
  accept: ls("Accept all", "سب قبول کریں"),
  reject: ls("Reject", "مسترد کریں"),
  prefs: ls("Preferences", "ترجیحات"),
  save: ls("Save choices", "انتخاب محفوظ کریں"),
  close: ls("Close", "بند کریں"),
  necessary: ls("Necessary — cart, language and security. Always on.", "ضروری — کارٹ، زبان اور سیکیورٹی۔ ہمیشہ فعال۔"),
  analytics: ls("Analytics — count visits and see which pages help visitors (Google Analytics).", "اینالیٹکس — وزٹس گننا اور یہ دیکھنا کہ کون سے صفحات مددگار ہیں (گوگل اینالیٹکس)۔"),
  ads: ls("Advertising — measure our ads and show you relevant offers (Google, Meta, TikTok).", "اشتہارات — ہمارے اشتہارات کی پیمائش اور آپ کو متعلقہ آفرز دکھانا (گوگل، میٹا، ٹک ٹاک)۔"),
};

/**
 * Form pages where a fixed bottom bar would sit over the fields and the submit button (checkout, restaurant checkout,
 * customer account forms): there the banner is rendered in the page flow at the end instead (C3; C1 saw the fixed bar
 * cover #co-city at 390px). The visitor has met the banner on the earlier pages; until they choose, tags stay denied.
 */
const INLINE_PATH_RE = /(?:^|\/)checkout(?:\/|$)|^\/account(?:\/|$)/;
export function bannerInline(pathname: string | null | undefined): boolean {
  return INLINE_PATH_RE.test(pathname ?? "");
}

/**
 * Non-modal consent banner at the bottom of the viewport: a labelled region (no focus trap, page stays usable),
 * buttons ≥ 44px. It sits below dialogs / drawers (z-40 < the cart drawer's z-50), lifts itself above fixed bottom
 * bars marked `data-fab-lift` (restaurant order bar) and pads the page by its own height so in-flow buttons
 * (checkout, place order) can always be scrolled above it — it never hides a cart / checkout control on 320px.
 * The root `scroll-padding-bottom` gets the same height, so a field reached with Tab / focus() is scrolled above the
 * bar rather than under it (WCAG 2.4.11). Marked `data-fab-lift` itself, so the WhatsApp float moves above it.
 * On checkout / account pages it is an in-flow block at the end of the page instead (`bannerInline`).
 */
export function ConsentBanner({
  lang,
  current,
  prefsOpen,
  onPrefs,
  onAcceptAll,
  onReject,
  onSave,
  onClose,
  vendors,
}: {
  lang: Lang;
  current: ConsentChoice | null;
  prefsOpen: boolean;
  onPrefs: () => void;
  onAcceptAll: () => void;
  onReject: () => void;
  onSave: (c: ConsentChoice) => void;
  /** only once a choice exists (reopened from "Cookie settings") */
  onClose?: () => void;
  vendors: { analytics: boolean; ads: boolean };
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const titleId = React.useId();
  const [analytics, setAnalytics] = React.useState(current?.analytics ?? false);
  const [ads, setAds] = React.useState(current?.ads ?? false);
  const [bottom, setBottom] = React.useState(0);
  const inline = bannerInline(usePathname());

  // keep in-flow content reachable: pad the page by the banner height; sit above fixed bottom bars
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el || inline) return;
    const body = document.body;
    const root = document.documentElement;
    const before = body.style.paddingBottom;
    const beforeScroll = root.style.scrollPaddingBottom;
    const measure = () => {
      let lift = 0;
      for (const bar of document.querySelectorAll<HTMLElement>("[data-fab-lift]")) {
        if (bar === el || el.contains(bar)) continue;
        const r = bar.getBoundingClientRect();
        if (r.height && r.top < window.innerHeight && getComputedStyle(bar).position === "fixed") lift = Math.max(lift, window.innerHeight - r.top);
      }
      setBottom(lift);
      const h = `${Math.ceil(el.offsetHeight + lift)}px`;
      body.style.paddingBottom = h;
      root.style.scrollPaddingBottom = h;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      body.style.paddingBottom = before;
      root.style.scrollPaddingBottom = beforeScroll;
    };
  }, [inline]);

  React.useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const btn = "t-btn min-h-11 px-4 py-2 text-sm";
  return (
    <div
      ref={ref}
      role="region"
      aria-labelledby={titleId}
      data-fab-lift={inline ? undefined : ""}
      lang={lang === "ur" ? "ur" : "en"}
      dir={dirFor(lang)}
      style={inline ? undefined : { bottom }}
      className={cn(
        "border-t border-t-border bg-t-card text-t-fg print:hidden",
        inline ? "relative" : "fixed inset-x-0 z-40 shadow-[0_-8px_30px_rgba(0,0,0,0.12)]",
      )}
    >
      <div className={cn("mx-auto max-w-5xl px-4 py-3 sm:py-4", !inline && "max-h-[60vh] overflow-y-auto")} style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-6">
          <div className="min-w-0 flex-1">
            <p id={titleId} className={cn("font-heading text-sm font-semibold", lang === "ur" && "font-urdu leading-loose")}>
              {t(s.title, lang)}
            </p>
            <p className={cn("mt-1 text-xs text-t-muted-fg sm:text-sm", lang === "ur" ? "font-urdu leading-loose" : "leading-relaxed")}>{t(s.text, lang)}</p>
          </div>
          <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <button type="button" onClick={onAcceptAll} className={cn(btn, "t-btn-primary col-span-2 sm:col-span-1")}>
              {t(s.accept, lang)}
            </button>
            <button type="button" onClick={onReject} className={cn(btn, "t-btn-outline")}>
              {t(s.reject, lang)}
            </button>
            <button type="button" onClick={onPrefs} aria-expanded={prefsOpen} className={cn(btn, "t-btn-outline")}>
              {t(s.prefs, lang)}
            </button>
            {onClose ? (
              <button type="button" onClick={onClose} className={cn(btn, "t-btn-ghost col-span-2 sm:col-span-1")}>
                {t(s.close, lang)}
              </button>
            ) : null}
          </div>
        </div>
        {prefsOpen ? (
          <form
            className="mt-3 space-y-1 border-t border-t-border pt-3"
            onSubmit={(e) => {
              e.preventDefault();
              onSave({ analytics, ads });
            }}
          >
            <label className={cn("flex min-h-11 items-center gap-3 text-sm text-t-muted-fg", lang === "ur" && "font-urdu")}>
              <input type="checkbox" checked disabled className="size-5 shrink-0" />
              <span>{t(s.necessary, lang)}</span>
            </label>
            {vendors.analytics ? (
              <label className={cn("flex min-h-11 cursor-pointer items-center gap-3 text-sm", lang === "ur" && "font-urdu")}>
                <input type="checkbox" className="size-5 shrink-0 accent-[var(--t-primary)]" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} />
                <span>{t(s.analytics, lang)}</span>
              </label>
            ) : null}
            {vendors.ads ? (
              <label className={cn("flex min-h-11 cursor-pointer items-center gap-3 text-sm", lang === "ur" && "font-urdu")}>
                <input type="checkbox" className="size-5 shrink-0 accent-[var(--t-primary)]" checked={ads} onChange={(e) => setAds(e.target.checked)} />
                <span>{t(s.ads, lang)}</span>
              </label>
            ) : null}
            <div className="pt-1">
              <button type="submit" className={cn(btn, "t-btn-primary w-full sm:w-auto")}>
                {t(s.save, lang)}
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </div>
  );
}
