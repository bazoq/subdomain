"use client";

/**
 * travel-05 header: black bar, gold serif logo, spaced uppercase nav and a small dropdown panel on
 * phones/tablets. Client component so the dropdown closes on navigation, Escape and outside clicks
 * (the old no-JS <details> stayed open after following one of its links).
 */
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import type { HeaderCtx } from "@/templates/client-ctx";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Img } from "@/templates/ui/image";
import { LangSwitch } from "@/templates/ui/lang-switch";

const CTA: { label: LocalizedString; href: string } = { label: { en: "Plan my trip", ur: "میرا سفر پلان کریں" }, href: "/contact" };

export function LuxuryHeader({ ctx }: { ctx: HeaderCtx }) {
  const lang = ctx.lang;
  const pathname = usePathname() ?? "/";
  // open state is keyed by pathname, so following a link closes the panel without an effect
  const [openAt, setOpenAt] = React.useState<string | null>(null);
  const open = openAt === pathname;
  const wrapRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenAt(null);
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpenAt(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  // A Latin brand keeps Cormorant in Urdu mode (the RTL rule swaps .font-heading to Nastaliq, which
  // has no Latin glyphs, so the name fell back to a heavy generic serif).
  const latinName = !/[؀-ۿ]/.test(ctx.tenant.name);
  // Urdu labels drop the letter-spacing (it pulls Nastaliq glyphs apart) and get a readable size (11px Nastaliq was tiny)
  const rtlText = "rtl:text-sm rtl:font-normal rtl:tracking-normal";
  const navLink = cn("whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.25em] text-t-fg/80 transition hover:text-t-primary xl:tracking-[0.3em]", rtlText);

  return (
    <header className="sticky top-0 z-50 border-b border-t-primary/30 bg-t-dark/95 text-t-fg backdrop-blur">
      <div className="t-container flex h-20 items-center justify-between gap-4 xl:gap-6">
        <Link href="/" className="flex min-w-0 shrink items-center gap-2" aria-label={ctx.tenant.name}>
          {ctx.settings.branding.logoUrl ? (
            <Img src={ctx.settings.branding.logoUrl} alt={ctx.tenant.name} className="h-10 w-auto max-w-40 object-contain" />
          ) : (
            // one line at every width: it wrapped to two lines on phones and at 1024
            <span className={cn("font-heading truncate whitespace-nowrap text-base font-semibold uppercase tracking-[0.12em] text-t-primary sm:text-xl lg:text-xl xl:text-2xl xl:tracking-[0.15em]", latinName && "[font-family:var(--t-font-heading)]!")}>
              {ctx.tenant.name}
            </span>
          )}
        </Link>
        <nav className="hidden items-center gap-6 lg:flex xl:gap-8" aria-label={t(ui.mainNavigation, lang)}>
          {ctx.nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined} className={cn(navLink, isActive(n.href) && "text-t-primary")}>
              {t(n.label, lang)}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-4">
          <LangSwitch ctx={ctx} currentPath={pathname} className="hidden whitespace-nowrap text-t-fg/80 hover:text-t-primary sm:inline-flex" />
          {/* hidden at lg–xl, where the nav needs the room (it wrapped to "Plan / my trip" at 1024) */}
          <Link href={CTA.href} className={cn("hidden shrink-0 whitespace-nowrap border border-t-primary px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.3em] text-t-primary transition hover:bg-t-primary hover:text-t-primary-fg md:inline-flex lg:hidden xl:inline-flex", rtlText)}>
            {t(CTA.label, lang)}
          </Link>
          <div ref={wrapRef} className="relative lg:hidden">
            <button
              type="button"
              onClick={() => setOpenAt(open ? null : pathname)}
              className="flex size-10 items-center justify-center text-t-fg"
              aria-label={t(open ? ui.closeMenu : ui.openMenu, lang)}
              aria-expanded={open}
              aria-controls="t05-mobile-nav"
            >
              {open ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
            </button>
            <nav
              id="t05-mobile-nav"
              hidden={!open}
              className="absolute end-0 top-12 z-50 w-72 max-w-[calc(100vw-2rem)] border border-t-primary/30 bg-t-dark p-4 shadow-2xl"
              aria-label={t(ui.mainNavigation, lang)}
            >
              {ctx.nav.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={cn("block border-b border-t-border py-3 text-xs font-semibold uppercase tracking-[0.3em] text-t-fg/90 last:border-0 rtl:text-base rtl:font-normal rtl:tracking-normal", isActive(n.href) && "text-t-primary")}
                >
                  {t(n.label, lang)}
                </Link>
              ))}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <LangSwitch ctx={ctx} currentPath={pathname} className="text-t-fg/80" />
                <Link href={CTA.href} className={cn("whitespace-nowrap border border-t-primary px-4 py-2 text-[11px] font-bold uppercase tracking-[0.3em] text-t-primary", rtlText)}>
                  {t(CTA.label, lang)}
                </Link>
              </div>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
