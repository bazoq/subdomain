"use client";

/** clothing-01 editorial header: tiny uppercase nav left, centred serif logotype, icons right; hides on scroll down, returns on scroll up. */
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages, Menu, X } from "lucide-react";
import type { HeaderCtx } from "@/templates/client-ctx";
import { ls, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** chrome labels for assistive tech (the platform ui dictionary has no menu strings) */
const A11Y = { open: ls("Open menu", "مینیو کھولیں"), close: ls("Close menu", "مینیو بند کریں"), menu: ls("Menu", "مینیو"), main: ls("Main navigation", "مرکزی نیویگیشن"), lang: ls("Switch language", "زبان بدلیں") };
import { Img } from "@/templates/ui/image";
import { CartButton } from "@/modules/ecommerce/ui/cart-button";

export function EditorialHeader({ ctx }: { ctx: HeaderCtx }) {
  const pathname = usePathname() ?? "/";
  // drawer state is keyed by pathname so navigating closes it without an effect
  const [openAt, setOpenAt] = React.useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (v: boolean) => setOpenAt(v ? pathname : null);
  const [hidden, setHidden] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) > 8) {
        setHidden(y > last && y > 120);
        last = y;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const trigger = triggerRef.current;
    // move focus into the dialog, keep Tab inside it, and hand focus back to the menu button on close
    panel?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenAt(null);
      if (e.key !== "Tab" || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>("a[href], button"));
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      trigger?.focus({ preventScroll: true });
    };
  }, [open]);

  const lang = ctx.lang;
  const other = lang === "ur" ? "en" : "ur";
  const langHref = `/api/lang?to=${other}&back=${encodeURIComponent(pathname)}`;
  // keep the query and hash (e.g. /shop?sort=newest) when switching language; the server href is the no-JS fallback
  const keepQuery = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const back = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    e.currentTarget.href = `/api/lang?to=${other}&back=${encodeURIComponent(back)}`;
  };
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  // Urdu: larger and untracked, 10px letter-spaced Nastaliq is unreadable. Gold text on the white header is 2.2:1, so
  // hover uses the deeper gold ink (--z-gold, set on the layout) and the current page keeps the ink with a gold underline
  const navLink = "text-[10px] font-semibold uppercase tracking-[0.28em] transition hover:text-[var(--z-gold)] rtl:text-sm rtl:tracking-normal";
  // the other language's name, set in its own script: "اردو" as 10px tracked caps was a smudge in the EN header
  const langLabel = other === "ur" ? <span lang="ur" className="text-[13px] font-normal normal-case tracking-normal">اردو</span> : "English";

  return (
    <>
      <header className={cn("sticky top-0 z-50 border-b border-t-border bg-t-bg/95 backdrop-blur transition-transform duration-300", hidden && "-translate-y-full")}>
        <div className="t-container grid h-16 grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-4 lg:h-20">
          <nav className="hidden items-center gap-6 lg:flex" aria-label={t(A11Y.main, lang)}>
            {ctx.nav.map((n) => (
              <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined} className={cn(navLink, isActive(n.href) && "underline decoration-t-accent decoration-1 underline-offset-[6px]")}>
                {t(n.label, lang)}
              </Link>
            ))}
          </nav>
          <button ref={triggerRef} type="button" onClick={() => setOpen(true)} className="inline-flex size-10 items-center justify-center justify-self-start hover:text-[var(--z-gold)] lg:hidden" aria-label={t(A11Y.open, lang)} aria-expanded={open} aria-controls="mobile-nav">
            <Menu className="size-5" />
          </button>
  
          <Link href="/" className="min-w-0 max-w-full justify-self-center" aria-label={ctx.tenant.name}>
            {ctx.settings.branding.logoUrl ? (
              <Img src={ctx.settings.branding.logoUrl} alt={ctx.tenant.name} loading="eager" className="h-8 w-auto max-w-48 object-contain lg:h-10" />
            ) : (
              // one line always: tighter tracking on phones so two-word names do not wrap under the icons
              <span className="font-heading block truncate whitespace-nowrap text-base font-normal uppercase tracking-[0.18em] text-t-fg sm:text-xl sm:tracking-[0.3em] lg:text-2xl lg:tracking-[0.35em]">{ctx.tenant.name}</span>
            )}
          </Link>
  
          <div className="flex items-center justify-end gap-1">
            {ctx.settings.languages.urduEnabled ? (
              <a href={langHref} onClick={keepQuery} className="hidden items-center gap-1.5 px-2 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] hover:text-[var(--z-gold)] sm:inline-flex" title={t(A11Y.lang, lang)}>
                <Languages className="size-4" aria-hidden="true" /> {langLabel}
              </a>
            ) : null}
            <CartButton ctx={{ lang }} mode="drawer" className="rounded-none hover:bg-transparent hover:text-[var(--z-gold)]" />
          </div>
        </div>
      </header>

      {/* mobile drawer: a sibling of <header>, because the header's backdrop-filter/transform would make it the
          containing block of this fixed overlay and clip the drawer to the 64px header strip */}
      <div id="mobile-nav" className={cn("fixed inset-0 z-[60] lg:hidden", open ? "" : "pointer-events-none")} aria-hidden={!open} inert={!open}>
        <div className={cn("absolute inset-0 bg-black/50 transition-opacity", open ? "opacity-100" : "opacity-0")} onClick={() => setOpen(false)} />
        <div className={cn("absolute inset-y-0 start-0 flex w-[85%] max-w-sm flex-col bg-t-bg text-t-fg transition-transform", open ? "translate-x-0" : "-translate-x-full rtl:translate-x-full")} ref={panelRef} role="dialog" aria-modal="true" aria-label={t(A11Y.menu, lang)}>
          <div className="flex items-center justify-between border-b border-t-border px-5 py-4">
            <span className="font-heading min-w-0 truncate text-base uppercase tracking-[0.3em]">{ctx.tenant.name}</span>
            <button type="button" onClick={() => setOpen(false)} className="p-2 hover:text-[var(--z-gold)]" aria-label={t(A11Y.close, lang)}>
              <X className="size-5" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-5 py-6" aria-label={t(A11Y.menu, lang)}>
            {ctx.nav.map((n) => (
              // current page: ink text with a short gold rule at the start (gold text on white is 2.2:1)
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} aria-current={isActive(n.href) ? "page" : undefined} className={cn("block border-b border-t-border py-4 text-xs font-semibold uppercase tracking-[0.25em] hover:text-[var(--z-gold)] rtl:text-base rtl:tracking-normal", isActive(n.href) && "border-s-2 border-s-t-accent ps-3")}>
                {t(n.label, lang)}
              </Link>
            ))}
            {ctx.settings.languages.urduEnabled ? (
              <a href={langHref} onClick={keepQuery} className="mt-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] hover:text-[var(--z-gold)]">
                <Languages className="size-4" aria-hidden="true" /> {langLabel}
              </a>
            ) : null}
          </nav>
        </div>
      </div>
    </>
  );
}
