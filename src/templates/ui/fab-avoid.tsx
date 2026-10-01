"use client";

import * as React from "react";

/**
 * Keeps the WhatsApp float (`.t-fab`) off the controls it would cover on phones:
 * - fixed bottom bars marked `data-fab-lift` (the restaurant order bar) raise the float above them
 *   via its `--t-fab-offset` hook, when the two overlap horizontally;
 * - in-flow controls (`data-fab-avoid`, and every quantity stepper row — a `role="group"` of buttons and its
 *   sibling add-to-cart / buy-now buttons) fade the float out while they pass underneath it.
 * Pure geometry, so wide screens (where the float sits in the page margin) are unaffected.
 */
const AVOID = '[data-fab-avoid], main [role="group"]:has(> button)';
const GAP = 8;

export function FabAvoid() {
  React.useEffect(() => {
    const fab = document.querySelector<HTMLElement>(".t-fab");
    if (!fab) return;
    let avoid: HTMLElement[] = [];
    let lift: HTMLElement[] = [];
    let frame = 0;

    const collect = () => {
      // a stepper's buy box (its row + that row's parent) also holds the add-to-cart / buy-now / order-on-WhatsApp buttons
      avoid = Array.from(document.querySelectorAll<HTMLElement>(AVOID), (el) => (el.matches("[data-fab-avoid]") ? el : (el.parentElement?.parentElement ?? el.parentElement ?? el)));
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
      const covered = avoid.some((el) => {
        if (el.closest('[role="dialog"]')) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.bottom > base.top - GAP && r.top < base.bottom + GAP && r.right > base.left - GAP && r.left < base.right + GAP;
      });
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
