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
import { splitLangPrefix } from "@/lib/lang-url";
import { cn } from "@/lib/utils";
import { Img } from "@/templates/ui/image";
import { LangSwitch } from "@/templates/ui/lang-switch";
import { useDialogFocus } from "@/modules/shared/ui/use-dialog-focus";

const CTA: { label: LocalizedString; href: string } = { label: { en: "Plan my trip", ur: "میرا سفر پلان کریں" }, href: "/contact" };

/** Path without the /ur (or /en) language prefix: Urdu pages live under /ur, the nav hrefs do not carry it. */
const bare = (p: string) => splitLangPrefix(p)?.rest ?? p;

export function LuxuryHeader({ ctx }: { ctx: HeaderCtx }) {
  const lang = ctx.lang;
  const pathname = usePathname() ?? "/";
  // open state is keyed by pathname, so following a link closes the panel without an effect
  const [openAt, setOpenAt] = React.useState<string | null>(null);
  const open = openAt === pathname;
  const close = React.useCallback(() => setOpenAt(null), []);
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const panelRef = React.useRef<HTMLElement>(null);
  const toggleRef = React.useRef<HTMLButtonElement>(null);

  // keyboard contract of the open panel: focus moves to its first link, Tab / Shift+Tab stay inside it, Escape
  // closes it and focus returns to the toggle (before, Tab walked out into the hero behind the open panel and
  // Escape left focus on <body>)
  useDialogFocus(open, panelRef, close, undefined, () => toggleRef.current);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpenAt(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // compare without the language prefix, or no link was marked current on /ur/... pages
  const here = bare(pathname);
  const isActive = (href: string) => {
    const h = bare(href);
    return h === "/" ? here === "/" : here === h || here.startsWith(`${h}/`);
  };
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
            // one line at every width: it wrapped to two lines on phones and at 1024. Below 360 it is a little smaller,
            // so "Safar Luxury Travel" still fits next to the language switch at 320 (it was cut to "…TRAV…")
            <span className={cn("font-heading truncate whitespace-nowrap text-base font-semibold uppercase tracking-[0.12em] text-t-primary max-[359px]:text-[15px] max-[359px]:tracking-[0.06em] sm:text-xl lg:text-xl xl:text-2xl xl:tracking-[0.15em]", latinName && "[font-family:var(--t-font-heading)]!")}>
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
        <div className="flex shrink-0 items-center gap-3 sm:gap-4">
          {/* visible at every width: on phones it was only inside the closed menu panel, so a visitor had to open the
              menu to find اردو / English. The globe icon is dropped on phones to keep the brand on one line at 320. */}
          <LangSwitch ctx={ctx} currentPath={pathname} className="min-h-10 min-w-6 justify-center whitespace-nowrap text-t-fg/80 hover:text-t-primary max-sm:[&>svg]:hidden" />
          {/* hidden at lg–xl, where the nav needs the room (it wrapped to "Plan / my trip" at 1024) */}
          <Link href={CTA.href} className={cn("hidden shrink-0 whitespace-nowrap border border-t-primary px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.3em] text-t-primary transition hover:bg-t-primary hover:text-t-primary-fg md:inline-flex lg:hidden xl:inline-flex", rtlText)}>
            {t(CTA.label, lang)}
          </Link>
          <div ref={wrapRef} className="relative lg:hidden">
            <button
              ref={toggleRef}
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
              ref={panelRef}
              id="t05-mobile-nav"
              hidden={!open}
              className="absolute end-0 top-12 z-50 w-72 max-w-[calc(100vw-2rem)] border border-t-primary/30 bg-t-dark p-4 shadow-2xl"
              aria-label={t(ui.mainNavigation, lang)}
            >
              {ctx.nav.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  // the link to the page already shown does not change the pathname, so close the panel here too
                  onClick={close}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={cn("block border-b border-t-border py-3 text-xs font-semibold uppercase tracking-[0.3em] text-t-fg/90 transition hover:text-t-primary rtl:text-base rtl:font-normal rtl:tracking-normal", isActive(n.href) && "text-t-primary")}
                >
                  {t(n.label, lang)}
                </Link>
              ))}
              {/* the language switch sits in the bar at every width now, so the panel ends with the one CTA */}
              <Link href={CTA.href} onClick={close} className={cn("mt-4 flex justify-center whitespace-nowrap border border-t-primary px-4 py-3 text-[11px] font-bold uppercase tracking-[0.3em] text-t-primary", rtlText)}>
                {t(CTA.label, lang)}
              </Link>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
