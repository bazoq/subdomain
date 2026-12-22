"use client";

/** recruiting-05 clinical header with teal cross logo mark (client: mobile drawer). */
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages, Menu, Plus, X } from "lucide-react";
import type { HeaderCtx } from "@/templates/client-ctx";
import { t, ui } from "@/lib/i18n";
import { splitLangPrefix } from "@/lib/lang-url";
import { cn } from "@/lib/utils";
import { Img } from "@/templates/ui/image";

export function ClinicHeader({ ctx, cta }: { ctx: HeaderCtx; cta: { label: string; href: string } }) {
  const rawPath = usePathname() ?? "/";
  // Urdu pages live under /ur (language in the URL): the active nav state compares the path without that prefix
  const pathname = splitLangPrefix(rawPath)?.rest ?? rawPath;
  // drawer state is keyed by the address-bar path so navigating closes it without an effect
  const [openAt, setOpenAt] = React.useState<string | null>(null);
  const open = openAt === rawPath;
  const setOpen = (v: boolean) => setOpenAt(v ? rawPath : null);
  const menuBtn = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const closeBtn = React.useRef<HTMLButtonElement>(null);
  const openedOn = React.useRef<string | null>(null);
  // Open drawer (`role=dialog aria-modal`): focus moves into it, Tab / Shift+Tab cycle inside it, Escape closes it and
  // the page behind stops scrolling. Closed on the same page (X, backdrop, Escape): focus returns to the menu button.
  // Closed by navigating to another page: focus is left to the router.
  // A layout effect, so focus moves in the same commit that shows the drawer: the passive effect ran late on a busy
  // phone (the production sweep found focus still on the toggle 500ms after opening), and Tab then left the open
  // menu into the page behind it.
  React.useLayoutEffect(() => {
    if (!open) {
      if (openedOn.current === rawPath) menuBtn.current?.focus({ preventScroll: true });
      openedOn.current = null;
      return;
    }
    openedOn.current = rawPath;
    const focusClose = () => closeBtn.current?.focus({ preventScroll: true });
    focusClose();
    // focus() is a no-op while the drawer is still hidden: retry once unless focus is inside by then
    const retry =
      document.activeElement === closeBtn.current
        ? 0
        : window.setTimeout(() => {
            if (!panelRef.current?.contains(document.activeElement)) focusClose();
          }, 200);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenAt(null);
        return;
      }
      const panel = panelRef.current;
      if (e.key !== "Tab" || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")).filter((el) => el.getClientRects().length > 0);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const inside = active instanceof Node && panel.contains(active);
      // focus outside the dialog (e.g. still on the toggle) enters it; the first / last item wraps around
      if (e.shiftKey ? !inside || active === first : !inside || active === last) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(retry);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, rawPath]);
  const lang = ctx.lang;
  const other = lang === "ur" ? "en" : "ur";
  const otherLabel = other === "ur" ? "اردو" : "English";
  // screen-reader labels follow the site language (the shared header's wording)
  const L = {
    open: t(ui.openMenu, lang),
    close: t(ui.closeMenu, lang),
    menu: lang === "ur" ? "مینیو" : "Menu",
    main: t(ui.mainNavigation, lang),
    lang: t(ui.switchLanguage, lang),
  };
  // A Latin brand name keeps the template's heading font in Urdu mode (the RTL rule switches
  // .font-heading to Nastaliq, which has no Latin glyphs, so it fell back to a generic serif).
  const latinName = !/[؀-ۿ]/.test(ctx.tenant.name);
  const langHref = `/api/lang?to=${other}&back=${encodeURIComponent(rawPath)}`;
  // usePathname() drops the query, so switching language on /jobs?q=nurse came back to all jobs. The path + query
  // is read from the address bar when the link is used (pointerdown: mouse/touch/middle-click; click: keyboard);
  // SSR / no-JS keeps the path-only href. Same approach as the shared HeaderNav.
  const syncLangHref = (e: React.SyntheticEvent<HTMLAnchorElement>) => {
    e.currentTarget.href = `/api/lang?to=${other}&back=${encodeURIComponent(window.location.pathname + window.location.search)}`;
  };
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  // Drawer links and the CTA close the drawer themselves: a link to the same path ("/jobs?q=nurse" on /jobs, "/" on
  // the home page) does not change the pathname, so the drawer stayed open over the page. Focus is left to the router.
  const leave = () => {
    openedOn.current = null;
    setOpenAt(null);
  };
  const brand = (
    <span className="flex items-center gap-2.5">
      {ctx.settings.branding.logoUrl ? (
        <Img src={ctx.settings.branding.logoUrl} alt={ctx.tenant.name} className="h-9 w-auto max-w-40 object-contain" />
      ) : (
        <>
          <span className="flex size-9 items-center justify-center rounded-[var(--t-radius)] bg-t-primary text-t-primary-fg" aria-hidden="true">
            <Plus className="size-6" strokeWidth={3} />
          </span>
          <span className={cn("font-heading whitespace-nowrap text-lg font-bold tracking-tight sm:text-xl", latinName && "[font-family:var(--t-font-heading)]!")}>{ctx.tenant.name}</span>
        </>
      )}
    </span>
  );

  // Opaque, no backdrop-blur: a blurred header becomes the containing block of the fixed drawer,
  // which then adds horizontal overflow on phones.
  return (
    <header className="sticky top-0 z-50 border-b border-t-border bg-t-bg text-t-fg">
      <div className="t-container flex h-16 items-center justify-between gap-4 lg:h-20">
        <Link href="/" aria-label={ctx.tenant.name} className="min-w-0 shrink-0">
          {brand}
        </Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label={L.main}>
          {ctx.nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined} className={cn("whitespace-nowrap rounded-[var(--t-radius)] px-3 py-2 text-sm font-medium transition hover:bg-t-muted hover:text-t-primary", isActive(n.href) && "text-t-primary")}>
              {t(n.label, ctx.lang)}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          {ctx.settings.languages.urduEnabled ? (
            // Phones get a compact label ("اردو" / "EN") so the switch is reachable without opening the drawer; below
            // 360px the bar has no room next to the brand, and the drawer keeps the switch.
            <a
              href={langHref}
              onPointerDown={syncLangHref}
              onClick={syncLangHref}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[var(--t-radius)] px-2 py-2 text-sm font-medium hover:bg-t-muted max-[359px]:hidden sm:px-2.5"
              title={L.lang}
              aria-label={otherLabel}
              hrefLang={other}
              lang={other}
            >
              <Languages className="hidden size-4 sm:block" aria-hidden="true" />
              <span className="sm:hidden">{other === "ur" ? "اردو" : "EN"}</span>
              <span className="hidden sm:inline">{otherLabel}</span>
            </a>
          ) : null}
          <Link href={cta.href} className="t-btn t-btn-primary shrink-0 whitespace-nowrap px-4! py-2.5! text-sm max-md:hidden!">
            {cta.label}
          </Link>
          <button ref={menuBtn} type="button" onClick={() => setOpen(true)} className="inline-flex size-10 items-center justify-center rounded-[var(--t-radius)] hover:bg-t-muted lg:hidden" aria-label={L.open} aria-expanded={open} aria-controls="mobile-nav">
            <Menu className="size-6" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div id="mobile-nav" className={cn("fixed inset-0 z-[60] lg:hidden", open ? "" : "pointer-events-none invisible")} aria-hidden={!open} inert={!open}>
        <div className={cn("absolute inset-0 bg-black/40 transition-opacity", open ? "opacity-100" : "opacity-0")} onClick={() => setOpen(false)} />
        <div ref={panelRef} className={cn("absolute inset-y-0 end-0 flex w-[85%] max-w-sm flex-col bg-t-bg text-t-fg shadow-2xl transition-transform", open ? "translate-x-0" : "translate-x-full rtl:-translate-x-full")} role="dialog" aria-modal="true" aria-label={L.menu}>
          <div className="flex items-center justify-between border-b border-t-border px-4 py-3">
            {brand}
            <button ref={closeBtn} type="button" onClick={() => setOpen(false)} className="rounded-[var(--t-radius)] p-2 hover:bg-t-muted" aria-label={L.close}>
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label={L.menu}>
            {ctx.nav.map((n) => (
              <Link key={n.href} href={n.href} onClick={leave} aria-current={isActive(n.href) ? "page" : undefined} className={cn("block rounded-[var(--t-radius)] px-3 py-3 text-base font-medium hover:bg-t-muted", isActive(n.href) && "text-t-primary")}>
                {t(n.label, ctx.lang)}
              </Link>
            ))}
            {ctx.settings.languages.urduEnabled ? (
              <a href={langHref} onPointerDown={syncLangHref} onClick={syncLangHref} className="mt-2 flex items-center gap-2 rounded-[var(--t-radius)] px-3 py-3 text-base font-medium hover:bg-t-muted" title={L.lang} hrefLang={other} lang={other}>
                <Languages className="size-5" aria-hidden="true" /> {otherLabel}
              </a>
            ) : null}
          </nav>
          <div className="border-t border-t-border p-4">
            <Link href={cta.href} onClick={leave} className="t-btn t-btn-primary w-full">
              {cta.label}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
