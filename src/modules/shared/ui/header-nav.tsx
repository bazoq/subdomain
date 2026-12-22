"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { splitLangPrefix } from "@/lib/lang-url";
import { ArrowRight, ChevronDown, Languages, Menu, User, X } from "lucide-react";
import { t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { resizeImageUrl } from "@/lib/responsive-image";
import { aui } from "@/modules/accounts/strings";
import { ACCOUNT_HINT_COOKIE } from "@/server/customer-auth/constants";

export type HeaderNavItem = { label: string; href: string; children?: { label: string; href: string }[] };

export type MegaMenuLink = { label: string; href: string };
/** One mega-menu column: a top category ("Swords"), its sub-categories and an optional photo. */
export type MegaMenuColumn = { label: string; href: string; allLabel: string; image?: string | null; links: MegaMenuLink[] };
/**
 * Opt-in mega menu (templates pass it through SiteHeader): the nav item whose href is `href` ("/shop") opens a
 * full-width panel of columns on desktop, and accordion groups in the mobile drawer. `links` = a row under the columns.
 */
export type MegaMenu = { href: string; columns: MegaMenuColumn[]; links?: MegaMenuLink[] };

/** hover intent: open after a short rest on the trigger, close after the pointer has really left */
const MEGA_OPEN_MS = 120;
const MEGA_CLOSE_MS = 200;

/**
 * "Signed in" hint for the account link: a JS-readable, non-sensitive cookie set next to the httpOnly customer session
 * (C3). The header is part of ISR-cached pages, so it never asks the server; the hint only changes the label / dot.
 */
const noSubscribe = () => () => undefined;
const readAccountHint = () => document.cookie.split(";").some((c) => c.trim() === `${ACCOUNT_HINT_COOKIE}=1`);
const serverAccountHint = () => false;

/** WCAG contrast ratio of two sRGB colours (0–255 channels). */
function contrastRatio(a: readonly number[], b: readonly number[]): number {
  const lum = ([r, g, bl]: readonly number[]) =>
    [r, g, bl].reduce((sum, c, i) => {
      const s = c / 255;
      return sum + [0.2126, 0.7152, 0.0722][i] * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
    }, 0);
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Hover tint of the items on a dark bar. A white tint shows on near-black bars, but on a mid-tone bar (white text on a
 * primary green or teal, ~5:1) it took the text under AA (~4.2:1); there a black tint keeps it. `text` / `bar` are
 * sRGB channels. Exported for tests.
 */
export function darkBarHoverTint(text: readonly number[], bar: readonly number[]): "light" | "dark" {
  const light = contrastRatio(text, bar.slice(0, 3).map((c) => c + (255 - c) * 0.1));
  return light >= 4.5 || light >= contrastRatio(text, bar.slice(0, 3).map((c) => c * 0.9)) ? "light" : "dark";
}

/** sRGB channels + alpha (0–1) of a computed CSS colour, whatever its syntax (rgb(), oklab(), color-mix results). */
function paintedRgba(css: string): number[] | null {
  const g = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!g) return null;
  g.fillStyle = css;
  g.fillRect(0, 0, 1, 1);
  const [r, gr, b, a] = g.getImageData(0, 0, 1, 1).data;
  return [r, gr, b, a / 255];
}

export function HeaderNav({
  items,
  brand,
  cta,
  rightSlot,
  account,
  mega,
  lang,
  urduEnabled,
  variant = "light",
  sticky = true,
  className,
}: {
  items: HeaderNavItem[];
  brand: { name: string; logoUrl?: string; tagline?: string };
  cta?: { label: string; href: string; external?: boolean };
  rightSlot?: React.ReactNode;
  /** customer-account link (shop tenants): icon in the bar + entry in the drawer */
  account?: { href: string; className?: string };
  /** opt-in mega menu (see MegaMenu); without it the nav is unchanged */
  mega?: MegaMenu;
  lang: "en" | "ur";
  urduEnabled: boolean;
  variant?: "light" | "dark" | "transparent";
  sticky?: boolean;
  className?: string;
}) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = React.useState(false);
  const signedIn = React.useSyncExternalStore(noSubscribe, readAccountHint, serverAccountHint);
  const accountLabel = t(signedIn ? aui.accountSignedIn : aui.myAccount, lang);
  const [scrolled, setScrolled] = React.useState(false);
  // close the drawer on navigation (state adjustment during render, no effect needed); same-page hash links
  // (/#about) keep the pathname, so the drawer links and CTA also close it on click
  const [prevPath, setPrevPath] = React.useState(pathname);
  const [megaOpen, setMegaOpen] = React.useState(false);
  // the column photos load on the first open only (the closed panel stays in the HTML for its links)
  const [megaSeen, setMegaSeen] = React.useState(false);
  const [drawerGroup, setDrawerGroup] = React.useState<string | null>(null);
  if (pathname !== prevPath) {
    setPrevPath(pathname);
    setOpen(false);
    setMegaOpen(false);
  }
  React.useEffect(() => {
    if (variant !== "transparent") return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [variant]);
  // Dark bar: the hover tint (white/10) turns black/10 when white would drop the bar text under AA (darkBarHoverTint).
  // The bar colour is known only here: templates repaint `--t-dark` with their primary or give the bar their own bg.
  // Measured once, after paint; set as a CSS variable, so a template's own `hover:bg-*` (merged by cn) still wins.
  const headerRef = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    const el = headerRef.current;
    if (variant !== "dark" || !el) return;
    const cs = getComputedStyle(el);
    const bar = paintedRgba(cs.backgroundColor);
    const text = paintedRgba(cs.color);
    if (!bar || !text || bar[3] < 0.5) return;
    if (darkBarHoverTint(text, bar) === "dark") el.style.setProperty("--t-bar-tint", "rgb(0 0 0 / 0.1)");
    else el.style.removeProperty("--t-bar-tint");
  }, [variant]);
  // Drawer title below 360px: a name cut at 18px that fits at 16px is set at 16px ("Corporate Counsel LLP" was cut by
  // 4px on 320 phones). Names that fit at 18px, or are cut at 16px too, keep 18px. Checked on open, before paint.
  const drawerBrandRef = React.useRef<HTMLSpanElement>(null);
  React.useLayoutEffect(() => {
    const el = drawerBrandRef.current;
    if (!open || !el) return;
    el.style.removeProperty("font-size");
    if (window.innerWidth >= 360 || el.scrollWidth <= el.clientWidth) return;
    el.style.fontSize = "1rem";
    if (el.scrollWidth > el.clientWidth) el.style.removeProperty("font-size");
  }, [open]);
  const toggleRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  // Closing without navigating (Escape, close button, backdrop) hands focus back to the hamburger. Drawer links and
  // the CTA navigate, so they only close it (closeDrawer below).
  const dismiss = React.useCallback(() => {
    setOpen(false);
    toggleRef.current?.focus({ preventScroll: true });
  }, []);
  React.useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // `role=dialog aria-modal`: focus moves into the drawer and Tab / Shift+Tab cycle inside it. preventScroll: the
    // panel is still sliding in, and scrolling it into view would shift the overflow-hidden overlay. A template that
    // re-adds a visibility transition on open keeps the drawer hidden for 150ms (focus() on a hidden element is a
    // no-op), so it is retried after that unless focus is in the drawer by then.
    const focusClose = () => closeRef.current?.focus({ preventScroll: true });
    focusClose();
    const retry =
      document.activeElement === closeRef.current
        ? 0
        : window.setTimeout(() => {
            if (!panelRef.current?.contains(document.activeElement)) focusClose();
          }, 200);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        dismiss();
        return;
      }
      const panel = panelRef.current;
      if (e.key !== "Tab" || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(
        (el) => el.getClientRects().length > 0,
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const inside = active instanceof Node && panel.contains(active);
      if (e.shiftKey ? !inside || active === first : !inside || active === last) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(retry);
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, dismiss]);

  /* ---- mega menu (desktop): disclosure button + panel, hover intent, Esc / outside click / focus-out close ---- */
  const hasMega = !!mega?.columns.length;
  const megaId = React.useId();
  const megaBtnRef = React.useRef<HTMLButtonElement>(null);
  const megaPanelRef = React.useRef<HTMLDivElement>(null);
  const megaTimer = React.useRef(0);
  const showMega = React.useCallback((next: boolean) => {
    window.clearTimeout(megaTimer.current);
    setMegaOpen(next);
    if (next) setMegaSeen(true);
  }, []);
  // hover intent (mouse only; touch and pen use the click): plain handlers, no factory called during render
  const megaEnter = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(megaTimer.current);
    megaTimer.current = window.setTimeout(() => showMega(true), MEGA_OPEN_MS);
  };
  const megaLeave = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(megaTimer.current);
    megaTimer.current = window.setTimeout(() => showMega(false), MEGA_CLOSE_MS);
  };
  const inMega = React.useCallback((node: EventTarget | null) => node instanceof Node && (!!megaPanelRef.current?.contains(node) || !!megaBtnRef.current?.contains(node)), []);
  const megaBlur = (e: React.FocusEvent) => {
    if (e.relatedTarget && !inMega(e.relatedTarget)) showMega(false);
  };
  React.useEffect(() => () => window.clearTimeout(megaTimer.current), []);
  React.useEffect(() => {
    if (!megaOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const hadFocus = inMega(document.activeElement);
      showMega(false);
      if (hadFocus) megaBtnRef.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!inMega(e.target)) showMega(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [megaOpen, showMega, inMega]);

  // Urdu pages live under /ur (language in the URL): compare paths without the language prefix, or no nav link was
  // marked current on /ur/... pages
  const bare = (p: string) => splitLangPrefix(p)?.rest ?? p;
  const here = bare(pathname);
  const isActive = (href: string) => {
    const h = bare(href);
    return h === "/" ? here === "/" : here === h || here.startsWith(`${h}/`);
  };
  const dark = variant === "dark" || (variant === "transparent" && !scrolled);
  const other = lang === "ur" ? "en" : "ur";
  const otherLabel = other === "ur" ? "اردو" : "English";
  const langHref = `/api/lang?to=${other}&back=${encodeURIComponent(pathname)}`;
  // usePathname() drops the query (/shop?q=x came back as /shop). useSearchParams() would need a Suspense
  // boundary on every tenant page, so the path + query is read from the address bar when the link is used
  // (pointerdown covers mouse/touch/middle-click, click covers the keyboard). SSR/no-JS keeps the path-only href.
  const syncLangHref = (e: React.SyntheticEvent<HTMLAnchorElement>) => {
    e.currentTarget.href = `/api/lang?to=${other}&back=${encodeURIComponent(window.location.pathname + window.location.search)}`;
  };
  // Active desktop link: the primary colour is invisible on dark/primary surfaces, so dark bars get an underline only
  // (the former bg-white/10 tint stacked on top of templates' own active markers). Light bars keep `text-t-primary`:
  // several templates restyle the active item through that class hook (e.g. `nav_a.text-t-primary`).
  const activeCls = dark ? "underline decoration-2 underline-offset-4" : "text-t-primary";
  const closeDrawer = () => setOpen(false);
  // The blur lives on a pseudo-element, never on <header> itself: a backdrop-filter on the header makes it the
  // containing block of the `fixed inset-0` drawer below (drawer clipped to header height, off-canvas overflow).
  const blurCls = "before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:backdrop-blur";
  // Transparent header: absolute over the hero; once scrolled it is pinned with `fixed` (not in-flow `sticky`,
  // which inserted the bar into the flow and made the page jump by its height).
  const transparentPos = sticky && scrolled ? "fixed inset-x-0 top-0" : "absolute inset-x-0 top-0";
  // hover tint of the bar items: white/10 on dark bars unless the measured bar needs black/10 (see headerRef above)
  const barHover = dark ? "hover:bg-[var(--t-bar-tint,rgb(255_255_255/0.1))]" : "hover:bg-t-muted";

  return (
    <header
      ref={headerRef}
      className={cn(
        "z-50 w-full transition-colors",
        sticky ? "sticky top-0" : "relative",
        variant === "light" && cn("border-b border-t-border bg-t-bg/95 text-t-fg", blurCls),
        variant === "dark" && "bg-t-dark text-t-dark-fg",
        variant === "transparent" && transparentPos,
        // Unscrolled, the transparent bar sits on a photo or a dark band: the default primary focus ring was 2.4:1 there
        // (sage on #1f2937), so it takes the dark-surface ring. Only the ring: `data-surface="dark"` would also recolour
        // the cart-count badge (--t-pop) between the two states. The drawer and mega panels are `bg-t-bg` and reset it.
        variant === "transparent" &&
          (scrolled ? cn("border-b border-t-border bg-t-bg/95 text-t-fg shadow-sm", blurCls) : "bg-transparent text-white [--t-focus:var(--t-dark-fg)] [--t-focus-strong:var(--t-dark-fg)]"),
        className,
      )}
    >
      <div className="t-container flex h-16 items-center justify-between gap-4 lg:h-20">
        <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label={brand.name}>
          {brand.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brand.logoUrl} alt={brand.name} className="h-9 w-auto max-w-[160px] object-contain lg:h-11" />
          ) : (
            <span dir="auto" className="font-heading truncate text-xl font-extrabold tracking-tight rtl:tracking-normal lg:text-2xl">
              {brand.name}
            </span>
          )}
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label={t(ui.mainNavigation, lang)}>
          {items.map((it) =>
            hasMega && it.href === mega?.href ? (
              <button
                key={it.href}
                ref={megaBtnRef}
                type="button"
                aria-expanded={megaOpen}
                aria-controls={megaId}
                data-current={isActive(it.href) || undefined}
                onClick={() => showMega(!megaOpen)}
                onPointerEnter={megaEnter}
                onPointerLeave={megaLeave}
                onBlur={megaBlur}
                className={cn("inline-flex items-center gap-1 rounded-[var(--t-radius)] px-3 py-2 text-sm font-medium transition", barHover, isActive(it.href) && activeCls)}
              >
                {it.label} <ChevronDown className={cn("size-3.5 motion-safe:transition-transform", megaOpen && "rotate-180")} aria-hidden="true" />
              </button>
            ) : it.children?.length ? (
              <div key={it.href} className="group relative">
                <Link
                  href={it.href}
                  aria-current={isActive(it.href) ? "page" : undefined}
                  className={cn("inline-flex items-center gap-1 rounded-[var(--t-radius)] px-3 py-2 text-sm font-medium transition", barHover, isActive(it.href) && activeCls)}
                >
                  {it.label} <ChevronDown className="size-3.5" aria-hidden="true" />
                </Link>
                <div className="invisible absolute start-0 top-full pt-2 opacity-0 transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <ul className="t-card min-w-48 py-2 text-t-fg shadow-lg">
                    {it.children.map((c) => (
                      <li key={c.href}>
                        <Link href={c.href} className="block px-4 py-2 text-sm hover:bg-t-muted hover:text-t-primary">
                          {c.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <Link
                key={it.href}
                href={it.href}
                aria-current={isActive(it.href) ? "page" : undefined}
                className={cn("rounded-[var(--t-radius)] px-3 py-2 text-sm font-medium transition", barHover, isActive(it.href) && activeCls)}
              >
                {it.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex items-center gap-2">
          {urduEnabled ? (
            <a
              href={langHref}
              onPointerDown={syncLangHref}
              onClick={syncLangHref}
              // below 360px the brand was truncated ("Voltify Electr…"): the bar drops the toggle there, the drawer keeps it.
              // Dark bars hover with a black tint: white/10 lightened a mid-tone primary bar under white text (~5:1 → 4.2:1)
              className={cn("inline-flex shrink-0 items-center gap-1 rounded-[var(--t-radius)] px-2 py-2 text-sm font-medium whitespace-nowrap max-[359px]:hidden sm:px-2.5", dark ? "hover:bg-black/10" : "hover:bg-t-muted")}
              title={t(ui.switchLanguage, lang)}
              // one accessible name (the phone and desktop labels both sit in the DOM: "اردواردو" as text content)
              aria-label={otherLabel}
              hrefLang={other}
              lang={other}
            >
              <Languages className="hidden size-4 sm:block" aria-hidden="true" />
              {/* compact label on phones so the switch is reachable without opening the drawer */}
              <span className="sm:hidden">{other === "ur" ? "اردو" : "EN"}</span>
              <span className="hidden sm:inline">{otherLabel}</span>
            </a>
          ) : null}
          {account ? (
            <Link
              href={account.href}
              aria-label={accountLabel}
              title={accountLabel}
              aria-current={isActive(account.href) ? "page" : undefined}
              className={cn("relative inline-flex size-10 shrink-0 items-center justify-center rounded-[var(--t-radius)]", barHover, account.className)}
            >
              <User className="size-5" aria-hidden="true" />
              {signedIn ? <span aria-hidden="true" className="absolute end-1.5 top-1.5 size-2 rounded-full bg-emerald-500" /> : null}
            </Link>
          ) : null}
          {rightSlot}
          {cta ? (
            cta.external ? (
              <a href={cta.href} target="_blank" rel="noreferrer" className="t-btn t-btn-primary hidden px-4 py-2.5 text-sm md:inline-flex">
                {cta.label}
              </a>
            ) : (
              <Link href={cta.href} className="t-btn t-btn-primary hidden px-4 py-2.5 text-sm md:inline-flex">
                {cta.label}
              </Link>
            )
          ) : null}
          <button
            ref={toggleRef}
            type="button"
            // a toggle: its name follows the state ("Close menu" while expanded; it sits under the drawer's backdrop then)
            onClick={() => (open ? dismiss() : setOpen(true))}
            className={cn("inline-flex size-10 items-center justify-center rounded-[var(--t-radius)] lg:hidden", barHover)}
            aria-label={t(open ? ui.closeMenu : ui.openMenu, lang)}
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            <Menu className="size-6" />
          </button>
        </div>
      </div>

      {hasMega && mega ? (
        <div
          id={megaId}
          ref={megaPanelRef}
          inert={!megaOpen}
          onPointerEnter={megaEnter}
          onPointerLeave={megaLeave}
          onBlur={megaBlur}
          className={cn(
            "absolute inset-x-0 top-full z-40 hidden border-b border-t-border bg-t-bg text-t-fg shadow-2xl lg:block",
            "motion-safe:transition-[opacity,transform,visibility] motion-safe:duration-150",
            megaOpen ? "visible translate-y-0 opacity-100" : "pointer-events-none invisible -translate-y-1 opacity-0",
          )}
        >
          <div className="t-container grid gap-8 py-8" style={{ gridTemplateColumns: `repeat(${Math.min(mega.columns.length, 4)}, minmax(0, 1fr))` }}>
            {mega.columns.map((col) => (
              <div key={col.href} className="min-w-0">
                {col.image ? (
                  <Link href={col.href} tabIndex={-1} aria-hidden="true" onClick={() => showMega(false)} className="group/img mb-4 block aspect-[16/9] overflow-hidden rounded-[var(--t-radius)] bg-t-muted">
                    {megaSeen ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={resizeImageUrl(col.image, 480, { ratio: 16 / 9 }) ?? col.image} alt="" width={480} height={270} loading="lazy" decoding="async" className="size-full object-cover motion-safe:transition-transform motion-safe:duration-500 group-hover/img:scale-105" />
                    ) : null}
                  </Link>
                ) : null}
                <Link href={col.href} onClick={() => showMega(false)} className="font-heading text-base font-semibold hover:text-t-primary">
                  {col.label}
                </Link>
                {col.links.length ? (
                  <ul className="mt-3 space-y-1.5 text-sm">
                    {col.links.map((l) => (
                      <li key={l.href}>
                        <Link href={l.href} onClick={() => showMega(false)} aria-current={here === bare(l.href) ? "page" : undefined} className="text-t-muted-fg hover:text-t-fg aria-[current=page]:text-t-primary">
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <Link href={col.href} onClick={() => showMega(false)} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-t-primary hover:underline">
                  {col.allLabel} <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
          {mega.links?.length ? (
            <div className="border-t border-t-border">
              <div className="t-container flex flex-wrap gap-x-6 gap-y-2 py-3 text-sm">
                {mega.links.map((l) => (
                  <Link key={l.href} href={l.href} onClick={() => showMega(false)} className="font-medium hover:text-t-primary">
                    {l.label}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* mobile drawer. Visible at once on open (focus can move in right away); on close `visibility` waits 150ms
          so the panel can slide out. */}
      <div
        id="mobile-nav"
        className={cn("fixed inset-0 z-[60] overflow-hidden lg:hidden", open ? "visible" : "pointer-events-none invisible transition-[visibility] duration-150")}
        aria-hidden={!open}
        inert={!open}
      >
        <div className={cn("absolute inset-0 bg-black/50 transition-opacity", open ? "opacity-100" : "opacity-0")} onClick={dismiss} />
        <div ref={panelRef} className={cn("absolute inset-y-0 end-0 flex w-[85%] max-w-sm flex-col bg-t-bg text-t-fg transition-transform", open ? "translate-x-0 shadow-2xl" : "translate-x-full shadow-none rtl:-translate-x-full")} role="dialog" aria-modal="true" aria-label={t(ui.menu, lang)}>
          <div className="flex items-center justify-between gap-3 border-b border-t-border px-4 py-3">
            {/* no letter-spacing in Urdu: it breaks the Nastaliq joins. Font size: see drawerBrandRef */}
            <span ref={drawerBrandRef} dir="auto" className="font-heading min-w-0 truncate text-lg font-bold rtl:tracking-normal">
              {brand.name}
            </span>
            <button ref={closeRef} type="button" onClick={dismiss} className="shrink-0 rounded-[var(--t-radius)] p-2 hover:bg-t-muted" aria-label={t(ui.closeMenu, lang)}>
              <X className="size-6" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label={t(ui.mainNavigation, lang)}>
            {items.map((it) => (
              <div key={it.href}>
                <Link
                  href={it.href}
                  onClick={closeDrawer}
                  aria-current={isActive(it.href) ? "page" : undefined}
                  className={cn("block rounded-[var(--t-radius)] px-3 py-3 text-base font-medium hover:bg-t-muted", isActive(it.href) && "text-t-primary")}
                >
                  {it.label}
                </Link>
                {it.children?.map((c) => (
                  <Link key={c.href} href={c.href} onClick={closeDrawer} aria-current={pathname === c.href ? "page" : undefined} className="block rounded-[var(--t-radius)] px-3 py-2 ps-7 text-sm text-t-muted-fg hover:bg-t-muted">
                    {c.label}
                  </Link>
                ))}
                {/* mega menu as accordion groups; a closed group is display:none, so the focus trap skips its links */}
                {hasMega && mega && it.href === mega.href ? (
                  <>
                    {mega.columns.map((col, i) => {
                      const expanded = drawerGroup === col.href;
                      const listId = `${megaId}-g${i}`;
                      return (
                        <div key={col.href}>
                          <button
                            type="button"
                            aria-expanded={expanded}
                            aria-controls={listId}
                            onClick={() => setDrawerGroup(expanded ? null : col.href)}
                            className="flex w-full items-center justify-between gap-2 rounded-[var(--t-radius)] px-3 py-2.5 ps-7 text-start text-sm font-medium hover:bg-t-muted"
                          >
                            {col.label}
                            <ChevronDown className={cn("size-4 shrink-0 motion-safe:transition-transform", expanded && "rotate-180")} aria-hidden="true" />
                          </button>
                          <ul id={listId} hidden={!expanded} className="pb-1">
                            <li>
                              <Link href={col.href} onClick={closeDrawer} aria-current={pathname === col.href ? "page" : undefined} className="block rounded-[var(--t-radius)] px-3 py-2 ps-11 text-sm font-medium text-t-primary hover:bg-t-muted">
                                {col.allLabel}
                              </Link>
                            </li>
                            {col.links.map((l) => (
                              <li key={l.href}>
                                <Link href={l.href} onClick={closeDrawer} aria-current={pathname === l.href ? "page" : undefined} className="block rounded-[var(--t-radius)] px-3 py-2 ps-11 text-sm text-t-muted-fg hover:bg-t-muted">
                                  {l.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                    {mega.links?.map((l) => (
                      <Link key={l.href} href={l.href} onClick={closeDrawer} className="block rounded-[var(--t-radius)] px-3 py-2.5 ps-7 text-sm font-medium hover:bg-t-muted">
                        {l.label}
                      </Link>
                    ))}
                  </>
                ) : null}
              </div>
            ))}
            {account ? (
              <Link
                href={account.href}
                onClick={closeDrawer}
                aria-current={isActive(account.href) ? "page" : undefined}
                className={cn("mt-2 flex items-center gap-2 rounded-[var(--t-radius)] px-3 py-3 text-base font-medium hover:bg-t-muted", isActive(account.href) && "text-t-primary")}
              >
                <User className="size-5" aria-hidden="true" /> {accountLabel}
              </Link>
            ) : null}
            {urduEnabled ? (
              <a href={langHref} onPointerDown={syncLangHref} onClick={syncLangHref} className="mt-2 flex items-center gap-2 rounded-[var(--t-radius)] px-3 py-3 text-base font-medium hover:bg-t-muted" title={t(ui.switchLanguage, lang)} hrefLang={other} lang={other}>
                <Languages className="size-5" aria-hidden="true" /> {otherLabel}
              </a>
            ) : null}
          </nav>
          {cta ? (
            <div className="border-t border-t-border p-4">
              {cta.external ? (
                <a href={cta.href} target="_blank" rel="noreferrer" onClick={closeDrawer} className="t-btn t-btn-primary w-full">
                  {cta.label}
                </a>
              ) : (
                <Link href={cta.href} onClick={closeDrawer} className="t-btn t-btn-primary w-full">
                  {cta.label}
                </Link>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
