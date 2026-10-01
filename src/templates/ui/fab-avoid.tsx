"use client";

import * as React from "react";

/**
 * Keeps the WhatsApp float (`.t-fab`) off the controls it would cover on phones:
 * - fixed bottom bars marked `data-fab-lift` (the restaurant order bar) raise the float above them
 *   via its `--t-fab-offset` hook, when the two overlap horizontally;
 * - in-flow controls (`data-fab-avoid`, and every quantity stepper row — a `role="group"` of buttons and its
 *   sibling add-to-cart / buy-now buttons) fade the float out while they pass underneath it;
 * - so do the page's CTAs and form controls (`.t-btn` hero / card buttons, other buttons and links, inputs, selects,
 *   textareas, checkbox / radio labels): at 390 the float sat on travel-09's hero CTA, recruiting-03's card
 *   buttons and law-03's /consultation "urgent" checkbox label. Buttons and links only count while control-sized (at most
 *   CONTROL_MAX tall), so image tiles / whole cards rendered as links or buttons don't hide the float for whole screens;
 *   form fields always count (a textarea is typed into right under the float).
 * Pure geometry, so wide screens (where the float sits in the page margin) are unaffected.
 */
const AVOID = '[data-fab-avoid], main [role="group"]:has(> button)';
const CONTROLS = "main :is(.t-btn, button, a[href])";
const FIELDS = 'main :is(input:not([type="hidden"]), select, textarea, label:has(input[type="checkbox"], input[type="radio"]))';
const CONTROL_MAX = 120;
const GAP = 8;

export function FabAvoid() {
  React.useEffect(() => {
    const fab = document.querySelector<HTMLElement>(".t-fab");
    if (!fab) return;
    let avoid: HTMLElement[] = [];
    let controls: HTMLElement[] = [];
    let lift: HTMLElement[] = [];
    let frame = 0;

    const collect = () => {
      // a stepper's buy box (its row + that row's parent) also holds the add-to-cart / buy-now / order-on-WhatsApp buttons
      avoid = Array.from(document.querySelectorAll<HTMLElement>(AVOID), (el) => (el.matches("[data-fab-avoid]") ? el : (el.parentElement?.parentElement ?? el.parentElement ?? el)));
      controls = Array.from(document.querySelectorAll<HTMLElement>(CONTROLS));
      avoid.push(...document.querySelectorAll<HTMLElement>(FIELDS));
      lift = Array.from(document.querySelectorAll<HTMLElement>("[data-fab-lift]"));
    };

    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      let base = fab.getBoundingClientRect();
      // 1. lift above fixed bars that share the float's column
      let offset = 0;
      for (const el of lift) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || r.top >= vh) continue;
        if (r.right <= base.left || r.left >= base.right) continue;
        const current = parseFloat(fab.style.getPropertyValue("--t-fab-offset")) || 0;
        const baseBottom = vh - base.bottom - current; // the float's own distance from the bottom edge
        offset = Math.max(offset, vh - r.top + GAP - baseBottom);
      }
      if (offset > 0) fab.style.setProperty("--t-fab-offset", `${Math.ceil(offset)}px`);
      else fab.style.removeProperty("--t-fab-offset"); // keep a template's own wrapper value (pizza-03)
      base = fab.getBoundingClientRect();
      // 2. hide while an in-flow control is underneath
      const under = (el: HTMLElement, maxHeight = Infinity) => {
        if (el.closest('[role="dialog"]')) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height <= maxHeight && r.bottom > base.top - GAP && r.top < base.bottom + GAP && r.right > base.left - GAP && r.left < base.right + GAP;
      };
      const covered = avoid.some((el) => under(el)) || controls.some((el) => under(el, CONTROL_MAX));
      if (covered) fab.setAttribute("data-fab-hidden", "");
      else fab.removeAttribute("data-fab-hidden");
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const refresh = () => {
      collect();
      schedule();
    };

    refresh();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", refresh);
    // steppers / bars mount and unmount on the client (cart bar after hydration, cart lines on remove)
    const mo = new MutationObserver(refresh);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", refresh);
      mo.disconnect();
      fab.removeAttribute("data-fab-hidden");
      fab.style.removeProperty("--t-fab-offset");
    };
  }, []);
  return null;
}

/**
 * Client anchor behind `LangSwitch` (lives here because it is this folder's client module). Templates pass
 * `usePathname()` as `currentPath`, which drops the query (/shop?sort=newest came back as /shop), so — like
 * HeaderNav — the `back` path + query is re-read from the address bar when the link is used (pointerdown covers
 * mouse / touch / middle-click, click covers the keyboard). SSR / no-JS keeps the path-only href.
 */
export function LangSwitchLink({ to, href, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: "en" | "ur"; href: string }) {
  const sync = (e: React.SyntheticEvent<HTMLAnchorElement>) => {
    e.currentTarget.href = `/api/lang?to=${to}&back=${encodeURIComponent(window.location.pathname + window.location.search)}`;
  };
  return <a {...rest} href={href} onPointerDown={sync} onClick={sync} />;
}
