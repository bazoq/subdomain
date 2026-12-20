"use client";

/** recruiting-05 clinical header with teal cross logo mark (client: mobile drawer). */
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages, Menu, Plus, X } from "lucide-react";
import type { HeaderCtx } from "@/templates/client-ctx";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Img } from "@/templates/ui/image";

export function ClinicHeader({ ctx, cta }: { ctx: HeaderCtx; cta: { label: string; href: string } }) {
  const pathname = usePathname() ?? "/";
  // drawer state is keyed by pathname so navigating closes it without an effect
  const [openAt, setOpenAt] = React.useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (v: boolean) => setOpenAt(v ? pathname : null);
  const menuBtn = React.useRef<HTMLButtonElement>(null);
  const closeBtn = React.useRef<HTMLButtonElement>(null);
  const openedOn = React.useRef<string | null>(null);
  // Open drawer: Escape closes it, focus moves into the dialog and the page behind stops scrolling.
  // Closed on the same page (X, backdrop, Escape): focus returns to the menu button. Closed by
  // navigating to another page: focus is left to the router.
  React.useEffect(() => {
    if (!open) {
      if (openedOn.current === pathname) menuBtn.current?.focus({ preventScroll: true });
      openedOn.current = null;
      return;
    }
    openedOn.current = pathname;
    closeBtn.current?.focus({ preventScroll: true });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenAt(null);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, pathname]);
  const other = ctx.lang === "ur" ? "en" : "ur";
  const ur = ctx.lang === "ur";
  // screen-reader labels follow the site language
  const L = {
    open: ur ? "مینو کھولیں" : "Open menu",
    close: ur ? "مینو بند کریں" : "Close menu",
    menu: ur ? "مینو" : "Menu",
    main: ur ? "مرکزی" : "Main",
    lang: ur ? "زبان تبدیل کریں" : "Switch language",
  };
  // A Latin brand name keeps the template's heading font in Urdu mode (the RTL rule switches
  // .font-heading to Nastaliq, which has no Latin glyphs, so it fell back to a generic serif).
  const latinName = !/[؀-ۿ]/.test(ctx.tenant.name);
  const langHref = `/api/lang?to=${other}&back=${encodeURIComponent(pathname)}`;
  // usePathname() drops the query, so switching language on /jobs?q=nurse came back to all jobs. The path + query
  // is read from the address bar when the link is used (pointerdown: mouse/touch/middle-click; click: keyboard);
  // SSR / no-JS keeps the path-only href. Same approach as the shared HeaderNav.
  const syncLangHref = (e: React.SyntheticEvent<HTMLAnchorElement>) => {
    e.currentTarget.href = `/api/lang?to=${other}&back=${encodeURIComponent(window.location.pathname + window.location.search)}`;
  };
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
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
            <a href={langHref} onPointerDown={syncLangHref} onClick={syncLangHref} className="hidden items-center gap-1 rounded-[var(--t-radius)] px-2.5 py-2 text-sm font-medium hover:bg-t-muted sm:inline-flex" title={L.lang}>
              <Languages className="size-4" aria-hidden="true" /> <span lang={other}>{other === "ur" ? "اردو" : "English"}</span>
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
        <div className={cn("absolute inset-y-0 end-0 flex w-[85%] max-w-sm flex-col bg-t-bg text-t-fg shadow-2xl transition-transform", open ? "translate-x-0" : "translate-x-full rtl:-translate-x-full")} role="dialog" aria-modal="true" aria-label={L.menu}>
          <div className="flex items-center justify-between border-b border-t-border px-4 py-3">
            {brand}
            <button ref={closeBtn} type="button" onClick={() => setOpen(false)} className="rounded-[var(--t-radius)] p-2 hover:bg-t-muted" aria-label={L.close}>
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label={L.menu}>
            {ctx.nav.map((n) => (
              <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined} className={cn("block rounded-[var(--t-radius)] px-3 py-3 text-base font-medium hover:bg-t-muted", isActive(n.href) && "text-t-primary")}>
                {t(n.label, ctx.lang)}
              </Link>
            ))}
            {ctx.settings.languages.urduEnabled ? (
              <a href={langHref} onPointerDown={syncLangHref} onClick={syncLangHref} className="mt-2 flex items-center gap-2 rounded-[var(--t-radius)] px-3 py-3 text-base font-medium hover:bg-t-muted">
                <Languages className="size-5" aria-hidden="true" /> <span lang={other}>{other === "ur" ? "اردو" : "English"}</span>
              </a>
            ) : null}
          </nav>
          <div className="border-t border-t-border p-4">
            <Link href={cta.href} className="t-btn t-btn-primary w-full">
              {cta.label}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
