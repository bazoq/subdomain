"use client";

/** recruiting-07 green community header: crescent logo mark, big type, prominent language switch. */
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages, Menu, Moon, Phone, X } from "lucide-react";
import type { HeaderCtx } from "@/templates/client-ctx";
import { t, ui } from "@/lib/i18n";
import { cn, formatPkPhone } from "@/lib/utils";
import { Img } from "@/templates/ui/image";

export function CommunityHeader({ ctx, cta }: { ctx: HeaderCtx; cta: { label: string; href: string } }) {
  const pathname = usePathname() ?? "/";
  // drawer state is keyed by pathname so navigating closes it without an effect
  const [openAt, setOpenAt] = React.useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (v: boolean) => setOpenAt(v ? pathname : null);
  const menuBtnRef = React.useRef<HTMLButtonElement>(null);
  const closeBtnRef = React.useRef<HTMLButtonElement>(null);
  const drawerRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const menuBtn = menuBtnRef.current;
    const drawer = drawerRef.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => closeBtnRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpenAt(null); return; }
      if (e.key !== "Tab" || !drawer) return;
      const focusable = drawer.querySelectorAll<HTMLElement>(
        'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (menuBtn?.isConnected && document.activeElement?.closest("#mobile-nav")) menuBtn.focus();
    };
  }, [open]);
  const other = ctx.lang === "ur" ? "en" : "ur";
  const langHref = `/api/lang?to=${other}&back=${encodeURIComponent(pathname)}`;
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  const phone = ctx.settings.contact.phone;
  // A Latin tenant name keeps the Nunito heading font in Urdu mode: the RTL rule switches .font-heading
  // to the Nastaliq stack, whose Latin glyphs are a wide serif ("Apna Rozgar Centre" wrapped onto 2 lines).
  const latinBrand = !/[؀-ۿ]/.test(ctx.tenant.name);
  const brand = (
    <span className="flex min-w-0 items-center gap-2.5 sm:gap-3">
      {ctx.settings.branding.logoUrl ? (
        <Img src={ctx.settings.branding.logoUrl} alt={ctx.tenant.name} className="h-10 w-auto max-w-40 object-contain brightness-0 invert" />
      ) : (
        <>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-t-accent text-t-accent-fg sm:size-11" aria-hidden="true">
            <Moon className="size-6 -rotate-45 fill-current" />
          </span>
          <span className={cn("font-heading truncate whitespace-nowrap text-lg font-extrabold tracking-tight min-[390px]:text-xl sm:text-2xl", latinBrand && "rtl:[font-family:var(--t-font-heading)]! rtl:leading-normal!")}>{ctx.tenant.name}</span>
        </>
      )}
    </span>
  );
  // the server-rendered href only knows the path; keep the query too (e.g. /jobs?q=nurse filters) when switching
  const keepQuery = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const { search } = window.location;
    if (search) e.currentTarget.href = `/api/lang?to=${other}&back=${encodeURIComponent(pathname + search)}`;
  };
  // Text in the header's own foreground colour, with the accent kept on the border: yellow text on the green
  // header measured 3.0:1 for 16px text (AA needs 4.5:1).
  const langBtn = (cls: string, iconCls?: string) =>
    ctx.settings.languages.urduEnabled ? (
      <a href={langHref} onClick={keepQuery} lang={other} className={cn("inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border-2 border-t-accent px-4 py-2 text-base font-bold text-t-primary-fg transition hover:bg-t-accent hover:text-t-accent-fg", cls)} title={t(ui.switchLanguage, ctx.lang)}>
        <Languages className={cn("size-5", iconCls)} aria-hidden="true" /> {other === "ur" ? "اردو" : "English"}
      </a>
    ) : null;

  return (
    <header className="sticky top-0 z-50 bg-t-primary text-t-primary-fg shadow-md">
      <div className="t-container flex h-[4.5rem] items-center justify-between gap-2 sm:gap-4 lg:h-20">
        <Link href="/" aria-label={ctx.tenant.name} className="min-w-0">
          {brand}
        </Link>
        <nav className="hidden shrink-0 items-center gap-1 xl:flex" aria-label={t(ui.mainNavigation, ctx.lang)}>
          {ctx.nav.map((n) => (
            // Hover/active pill darkens the green: the white /15 tint lowered white-on-green to 3.8:1 (7:1 now).
            <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined} className={cn("whitespace-nowrap rounded-full px-4 py-2 text-lg font-bold transition hover:bg-black/20", isActive(n.href) && "bg-black/20 underline decoration-t-accent decoration-4 underline-offset-8")}>
              {t(n.label, ctx.lang)}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* The brief asks for a prominent language switch: phones (the demo opens in Urdu) had it only inside the
              drawer. Below sm it is a compact text pill without the icon, so the brand still fits from 360px (below
              that the drawer keeps it). */}
          {langBtn("max-[359px]:hidden max-sm:px-2.5 max-sm:py-1.5", "max-sm:hidden")}
          {/* .t-btn is in the components layer now, so `hidden` on the link itself hides it on phones */}
          <Link href={cta.href} className="t-btn t-btn-accent hidden whitespace-nowrap px-5 py-2.5 text-base md:inline-flex">
            {cta.label}
          </Link>
          <button ref={menuBtnRef} type="button" onClick={() => setOpen(true)} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-t-primary-fg/15 sm:size-12 xl:hidden" aria-label={t(ui.openMenu, ctx.lang)} aria-expanded={open} aria-controls="mobile-nav">
            <Menu className="size-7" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Closed: `invisible` (applied after the slide-out via the visibility transition) keeps the off-screen
          drawer's links out of the Tab order, and the panel shadow only exists while open; the shadow-2xl
          of the parked panel otherwise leaked a grey band along the viewport edge on every phone page. */}
      <div id="mobile-nav" className={cn("fixed inset-0 z-[60] xl:hidden", open ? "visible" : "pointer-events-none invisible transition-[visibility] duration-300")} aria-hidden={!open}>
        <div className={cn("absolute inset-0 bg-black/50 transition-opacity duration-300", open ? "opacity-100" : "opacity-0")} onClick={() => setOpen(false)} />
        <div ref={drawerRef} className={cn("absolute inset-y-0 end-0 flex w-[88%] max-w-sm flex-col bg-t-bg text-t-fg transition-[translate,box-shadow] duration-300", open ? "translate-x-0 shadow-2xl" : "translate-x-full shadow-none rtl:-translate-x-full")} role="dialog" aria-modal="true" aria-label={t(ui.menu, ctx.lang)}>
          <div className="flex items-center justify-between bg-t-primary px-4 py-3 text-t-primary-fg">
            {brand}
            <button ref={closeBtnRef} type="button" onClick={() => setOpen(false)} className="shrink-0 rounded-full p-2 hover:bg-t-primary-fg/15" aria-label={t(ui.closeMenu, ctx.lang)}>
              <X className="size-7" aria-hidden="true" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label={t(ui.mainNavigation, ctx.lang)}>
            {ctx.nav.map((n) => (
              <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined} className={cn("block rounded-[var(--t-radius)] px-4 py-4 text-xl font-bold hover:bg-t-muted", isActive(n.href) && "text-t-primary")}>
                {t(n.label, ctx.lang)}
              </Link>
            ))}
            <div className="mt-4 px-4">{langBtn("text-t-primary border-t-primary hover:bg-t-primary hover:text-t-primary-fg")}</div>
          </nav>
          <div className="space-y-3 border-t border-t-border p-4">
            {phone ? (
              <a href={`tel:${phone}`} className="t-btn t-btn-outline w-full text-lg text-t-primary">
                <Phone className="size-5" aria-hidden="true" /> <span dir="ltr">{formatPkPhone(phone)}</span>
              </a>
            ) : null}
            <Link href={cta.href} className="t-btn t-btn-primary w-full text-lg">
              {cta.label}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
