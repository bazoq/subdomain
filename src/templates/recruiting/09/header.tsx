"use client";

/** recruiting-09 dark tech header with a green terminal-style ">_" logo mark. */
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages, Menu, X } from "lucide-react";
import type { HeaderCtx } from "@/templates/client-ctx";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Img } from "@/templates/ui/image";

export function TerminalHeader({ ctx, cta }: { ctx: HeaderCtx; cta: { label: string; href: string } }) {
  const pathname = usePathname() ?? "/";
  const [openAt, setOpenAt] = React.useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (v: boolean) => setOpenAt(v ? pathname : null);
  const menuBtn = React.useRef<HTMLButtonElement>(null);
  const drawerRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const panel = drawerRef.current;
    if (panel) {
      const first = panel.querySelector<HTMLElement>("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])");
      first?.focus();
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpenAt(null); return; }
      if (e.key !== "Tab" || !panel) return;
      const focusable = panel.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])");
      if (!focusable.length) return;
      const firstEl = focusable[0];
      const lastEl = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
      else if (!panel.contains(document.activeElement)) { e.preventDefault(); firstEl.focus(); }
    };
    document.addEventListener("keydown", onKey);
    const btn = menuBtn.current;
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      btn?.focus({ preventScroll: true });
    };
  }, [open]);
  const other = ctx.lang === "ur" ? "en" : "ur";
  const langHref = `/api/lang?to=${other}&back=${encodeURIComponent(pathname)}`;
  const ur = ctx.lang === "ur";
  // Latin brand names keep the Latin heading font in Urdu, where .font-heading switches to Nastaliq
  const latinBrand = /^[ -~]+$/.test(ctx.tenant.name);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  const brand = (
    <span className="flex items-center gap-2.5">
      {ctx.settings.branding.logoUrl ? (
        <Img src={ctx.settings.branding.logoUrl} alt={ctx.tenant.name} className="h-9 w-auto max-w-40 object-contain" />
      ) : (
        <>
          <span dir="ltr" className="rounded-[var(--t-radius)] border border-t-primary/50 bg-t-primary/10 px-2 py-1 font-mono text-base font-bold text-t-primary" aria-hidden="true">
            &gt;_
          </span>
          <span className="font-heading whitespace-nowrap text-xl font-bold tracking-tight" style={latinBrand ? { fontFamily: "var(--t-font-heading)", lineHeight: 1.5 } : undefined}>{ctx.tenant.name}</span>
        </>
      )}
    </span>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-t-border bg-t-dark text-t-dark-fg">
      <div className="t-container flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label={ctx.tenant.name} className="shrink-0">
          {brand}
        </Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label={ur ? "مرکزی مینو" : "Main"}>
          {ctx.nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined} className={cn("whitespace-nowrap rounded-[var(--t-radius)] px-3 py-2 font-mono text-sm transition hover:bg-t-dark-fg/5 hover:text-t-primary", isActive(n.href) && "text-t-primary")}>
              <span className="text-t-muted-fg">/</span>
              {t(n.label, ctx.lang).toLowerCase()}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {ctx.settings.languages.urduEnabled ? (
            <a href={langHref} className="hidden items-center gap-1 rounded-[var(--t-radius)] px-2.5 py-2 font-mono text-sm hover:bg-t-dark-fg/5 sm:inline-flex" title={ur ? "Switch to English" : "اردو میں دیکھیں"} lang={other}>
              <Languages className="size-4" aria-hidden="true" /> {other === "ur" ? "اردو" : "en"}
            </a>
          ) : null}
          <span className="hidden shrink-0 md:block">
            <Link href={cta.href} className="t-btn t-btn-primary whitespace-nowrap px-4 py-2 font-mono text-sm">
              {cta.label}
            </Link>
          </span>
          <button ref={menuBtn} type="button" onClick={() => setOpen(true)} className="inline-flex size-10 items-center justify-center rounded-[var(--t-radius)] hover:bg-t-dark-fg/5 lg:hidden" aria-label={ur ? "مینو کھولیں" : "Open menu"} aria-expanded={open} aria-controls="mobile-nav">
            <Menu className="size-6" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div id="mobile-nav" className={cn("fixed inset-0 z-[60] lg:hidden", open ? "" : "pointer-events-none")} aria-hidden={!open} inert={!open ? true : undefined}>
        <div className={cn("absolute inset-0 bg-black/60 transition-opacity", open ? "opacity-100" : "opacity-0")} onClick={() => setOpen(false)} />
        <div ref={drawerRef} className={cn("absolute inset-y-0 end-0 flex w-[85%] max-w-sm flex-col border-s border-t-border bg-t-dark text-t-dark-fg shadow-2xl transition-transform", open ? "translate-x-0" : "translate-x-full rtl:-translate-x-full")} role="dialog" aria-modal="true" aria-label={ur ? "مینو" : "Menu"}>
          <div className="flex items-center justify-between border-b border-t-border px-4 py-3">
            {brand}
            <button type="button" onClick={() => setOpen(false)} className="rounded-[var(--t-radius)] p-2 hover:bg-t-dark-fg/5" aria-label={ur ? "مینو بند کریں" : "Close menu"}>
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-2 py-3 font-mono" aria-label={ur ? "موبائل مینو" : "Mobile"}>
            {ctx.nav.map((n) => (
              <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined} className={cn("block rounded-[var(--t-radius)] px-3 py-3 text-base hover:bg-t-dark-fg/5", isActive(n.href) && "text-t-primary")}>
                <span className="text-t-muted-fg">/</span>
                {t(n.label, ctx.lang).toLowerCase()}
              </Link>
            ))}
            {ctx.settings.languages.urduEnabled ? (
              <a href={langHref} lang={other} className="mt-2 flex items-center gap-2 rounded-[var(--t-radius)] px-3 py-3 text-base hover:bg-t-dark-fg/5">
                <Languages className="size-5" aria-hidden="true" /> {other === "ur" ? "اردو" : "English"}
              </a>
            ) : null}
          </nav>
          <div className="border-t border-t-border p-4">
            <Link href={cta.href} className="t-btn t-btn-primary w-full font-mono">
              {cta.label}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
