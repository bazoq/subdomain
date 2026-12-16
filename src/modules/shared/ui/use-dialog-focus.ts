"use client";

import * as React from "react";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Keyboard-reachable elements inside `root`, in DOM order (hidden ones, e.g. `display:none` or inside `inert`, are skipped). */
export function focusableIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0 && !el.closest("[inert]"));
}

/**
 * Focus trap step: which of `items` a Tab (or Shift+Tab with `shift`) press should move to, or `null` to let the
 * browser move focus as usual. Focus outside the dialog (`active` not in `items` and not `inside`) is pulled back in.
 */
export function trapTarget<T>(items: readonly T[], active: T | null, shift: boolean, inside: boolean): T | null {
  if (!items.length) return null;
  const first = items[0];
  const last = items[items.length - 1];
  if (!inside) return shift ? last : first;
  if (shift && active === first) return last;
  if (!shift && active === last) return first;
  return null;
}

/**
 * Modal keyboard contract for a slide-over dialog (`role="dialog" aria-modal="true"`), e.g. the cart drawers:
 * while `open`, focus moves into `panelRef` (to `initialFocusRef`, else the first focusable element), Tab and
 * Shift+Tab cycle inside it, Escape calls `onClose`, and when it closes focus returns to the element that opened it
 * (the header cart button). Call the returned `skipFocusReturn()` before closing for a link that navigates away.
 * `fallbackFocus` names where focus goes when the opener left the page meanwhile (a cart bar that hides while the
 * drawer is open and comes back as a new element).
 */
export function useDialogFocus(
  open: boolean,
  panelRef: React.RefObject<HTMLElement | null>,
  onClose: () => void,
  initialFocusRef?: React.RefObject<HTMLElement | null>,
  fallbackFocus?: () => HTMLElement | null,
): { skipFocusReturn: () => void } {
  const onCloseRef = React.useRef(onClose);
  const fallbackRef = React.useRef(fallbackFocus);
  React.useEffect(() => {
    onCloseRef.current = onClose;
    fallbackRef.current = fallbackFocus;
  });
  const restore = React.useRef(true);

  React.useEffect(() => {
    if (!open) return;
    restore.current = true;
    const opener = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    const panel = panelRef.current;
    const target = initialFocusRef?.current ?? (panel ? (focusableIn(panel)[0] ?? panel) : null);
    target?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      const root = panelRef.current;
      if (e.key !== "Tab" || !root) return;
      const items = focusableIn(root);
      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const inside = !!active && root.contains(active);
      if (!items.length) {
        e.preventDefault();
        return;
      }
      const next = trapTarget(items, active, e.shiftKey, inside);
      if (next) {
        e.preventDefault();
        next.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      // The panel is gone by now, so focus that was inside it fell back to <body>: hand it to the opener. A visitor
      // who meanwhile focused something else on the page keeps it.
      const active = document.activeElement;
      const lost = !active || active === document.body || (panel?.contains(active) ?? false);
      if (!restore.current || !lost) return;
      const back = opener?.isConnected ? opener : fallbackRef.current?.();
      back?.focus({ preventScroll: true });
    };
  }, [open, panelRef, initialFocusRef]);

  return React.useMemo(
    () => ({
      skipFocusReturn: () => {
        restore.current = false;
      },
    }),
    [],
  );
}
