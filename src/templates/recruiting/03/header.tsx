"use client";

/** recruiting-03 floating glass header (client: mobile drawer). */
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages, Menu, X } from "lucide-react";
import type { HeaderCtx } from "@/templates/client-ctx";
import { t, ui } from "@/lib/i18n";
import { splitLangPrefix } from "@/lib/lang-url";
import { cn } from "@/lib/utils";
import { Img } from "@/templates/ui/image";

export function GlassHeader({ ctx, cta }: { ctx: HeaderCtx; cta: { label: string; href: string } }) {
  const rawPath = usePathname() ?? "/";
  // Urdu pages live under /ur (language in the URL): the active nav state compares the path without that prefix,
  // otherwise no link was marked current on /ur/jobs
  const pathname = splitLangPrefix(rawPath)?.rest ?? rawPath;
  // drawer state is keyed by the address-bar path so navigating closes it without an effect
  const [openAt, setOpenAt] = React.useState<string | null>(null);
  const open = openAt === rawPath;
  const setOpen = (v: boolean) => setOpenAt(v ? rawPath : null);
  const openBtn = React.useRef<HTMLButtonElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const closeBtn = React.useRef<HTMLButtonElement>(null);
  // Modal drawer: focus moves into it, Tab cycles inside it, the page behind does not scroll, and focus returns
  // to the menu button on close (before, focus stayed behind the aria-modal dialog and Tab walked the page).
  // A layout effect, so focus moves in the same commit that shows the drawer: the passive effect ran late on a busy
  // device (the dev sweep found focus still on the toggle 500ms after opening). focus() is a no-op while the drawer
  // is still `invisible`, so it is retried once after 200ms unless focus is inside by then.
  React.useLayoutEffect(() => {
    if (!open) return;
    const trigger = openBtn.current;
    const box = panel.current;
    const focusClose = () => closeBtn.current?.focus({ preventScroll: true });
    focusClose();
    const retry =
      document.activeElement === closeBtn.current
        ? 0
        : window.setTimeout(() => {
            if (!box?.contains(document.activeElement)) focusClose();
          }, 200);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return setOpenAt(null);
      if (e.key !== "Tab" || !box) return;
      const items = box.querySelectorAll<HTMLElement>("a[href], button");
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const inside = active instanceof Node && box.contains(active);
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
      // focus inside the (now inert) drawer or lost to body goes back to the menu button, also after a link navigated
      if (!document.activeElement || document.activeElement === document.body || box?.contains(document.activeElement)) trigger?.focus();
    };
  }, [open]);
  const lang = ctx.lang;
  const other = lang === "ur" ? "en" : "ur";
  const otherLabel = other === "ur" ? "اردو" : "English";
  // screen-reader labels follow the site language (the shared header's wording)
  const L = {
    open: t(ui.openMenu, lang),
    close: t(ui.closeMenu, lang),
    menu: t(ui.menu, lang),
    main: t(ui.mainNavigation, lang),
    lang: t(ui.switchLanguage, lang),
  };
  const langHref = `/api/lang?to=${other}&back=${encodeURIComponent(rawPath)}`;
  // usePathname() drops the query, so switching language on /jobs?q=sales came back to all jobs. The path + query is
  // read from the address bar when the link is used (pointerdown: mouse/touch/middle-click; click: keyboard);
  // SSR / no-JS keeps the path-only href. Same approach as the shared HeaderNav.
  const syncLangHref = (e: React.SyntheticEvent<HTMLAnchorElement>) => {
    e.currentTarget.href = `/api/lang?to=${other}&back=${encodeURIComponent(window.location.pathname + window.location.search)}`;
  };
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  // Drawer links close the drawer themselves: a link to the current path ("/" on the home page) does not change the
  // pathname, so the drawer stayed open over the page.
  const leave = () => setOpenAt(null);
  // A Latin brand name keeps the template's heading font in Urdu mode: the RTL rule switches .font-heading to
  // Nastaliq, which has no Latin glyphs, so an owner's English name fell back to a generic serif.
  const latinName = !/[؀-ۿ]/.test(ctx.tenant.name);
  const brand = ctx.settings.branding.logoUrl ? (
    <Img src={ctx.settings.branding.logoUrl} alt={ctx.tenant.name} className="h-8 w-auto max-w-36 object-contain" />
  ) : (
    // truncate: a long owner name must not push the language switch and menu button out of the 320px bar
    <span className={cn("font-heading block truncate bg-gradient-to-r from-t-primary to-t-accent bg-clip-text text-xl font-extrabold tracking-tight text-transparent", latinName && "[font-family:var(--t-font-heading)]!")}>
      {ctx.tenant.name}
    </span>
  );

  return (
    <header className="sticky top-0 z-50 -mb-[4.25rem] px-3 pt-3 sm:px-4">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-full border border-t-border/60 bg-t-bg/75 px-4 text-t-fg shadow-lg shadow-t-primary/10 backdrop-blur-xl sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-2" aria-label={ctx.tenant.name}>
          {brand}
        </Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label={L.main}>
          {ctx.nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined} className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium transition hover:bg-t-primary/10 hover:text-t-primary", isActive(n.href) && "bg-t-primary/10 text-t-primary")}>
              {t(n.label, lang)}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {ctx.settings.languages.urduEnabled ? (
            // In the bar at every width: on phones it was `hidden sm:inline-flex`, so switching language took the
            // drawer, and the closed drawer's (transparent) link was the only one on the page.
            <a
              href={langHref}
              onPointerDown={syncLangHref}
              onClick={syncLangHref}
              hrefLang={other}
              lang={other}
              title={L.lang}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm font-medium hover:bg-t-primary/10 sm:px-3"
            >
              <Languages className="size-4 shrink-0" aria-hidden="true" /> {otherLabel}
            </a>
          ) : null}
          <Link href={cta.href} className="hidden rounded-full bg-gradient-to-r from-t-primary to-t-secondary px-5 py-2 text-sm font-semibold text-t-primary-fg shadow-md transition hover:brightness-110 md:inline-flex">
            {cta.label}
          </Link>
          <button ref={openBtn} type="button" onClick={() => setOpen(true)} className="inline-flex size-10 items-center justify-center rounded-full hover:bg-t-primary/10 lg:hidden" aria-label={L.open} aria-expanded={open} aria-controls="mobile-nav">
            <Menu className="size-6" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Closed: `invisible` (after the 200ms fade), so the transparent drawer and its links are not hit-tested or
          announced; opening shows it at once. */}
      <div id="mobile-nav" className={cn("fixed inset-0 z-[60] lg:hidden", open ? "visible" : "pointer-events-none invisible [transition:visibility_0s_linear_200ms]")} aria-hidden={!open} inert={!open}>
        <div className={cn("absolute inset-0 bg-t-dark/50 backdrop-blur-sm transition-opacity", open ? "opacity-100" : "opacity-0")} onClick={() => setOpen(false)} />
        <div ref={panel} className={cn("absolute inset-x-3 top-3 rounded-3xl bg-t-bg p-4 text-t-fg shadow-2xl transition-all", open ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0")} role="dialog" aria-modal="true" aria-label={L.menu}>
          <div className="flex items-center justify-between px-2">
            {brand}
            <button ref={closeBtn} type="button" onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-t-muted" aria-label={L.close}>
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>
          <nav className="mt-3 flex flex-col" aria-label={L.menu}>
            {ctx.nav.map((n) => (
              <Link key={n.href} href={n.href} onClick={leave} aria-current={isActive(n.href) ? "page" : undefined} className={cn("rounded-full px-4 py-3 text-base font-medium hover:bg-t-muted", isActive(n.href) && "bg-t-primary/10 text-t-primary")}>
                {t(n.label, lang)}
              </Link>
            ))}
          </nav>
          <Link href={cta.href} onClick={leave} className="mt-3 flex justify-center rounded-full bg-gradient-to-r from-t-primary to-t-secondary px-5 py-3 font-semibold text-t-primary-fg">
            {cta.label}
          </Link>
        </div>
      </div>
    </header>
  );
}
