"use client";

/**
 * travel-08 header: white bar, navy logo with a stamp icon, nav and the mint "Check visa requirements" CTA.
 * Client component so the phone/tablet dropdown closes on navigation, Escape and outside clicks (the old
 * no-JS <details> stayed open after following one of its links, because the layout persists across pages).
 */
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileCheck2, Menu, Stamp, X } from "lucide-react";
import type { HeaderCtx } from "@/templates/client-ctx";
import { t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Container } from "@/templates/ui/container";
import { Img } from "@/templates/ui/image";
import { LangSwitch } from "@/templates/ui/lang-switch";
import { HEADER_CTA } from "./strings";

export function VisaHeader({ ctx }: { ctx: HeaderCtx }) {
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

  return (
    <header className="sticky top-0 z-50 border-b border-t-border bg-t-bg/95 text-t-fg backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4 lg:h-20 xl:gap-6">
        <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label={ctx.tenant.name}>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--t-radius)] bg-t-primary text-t-primary-fg">
            <Stamp className="size-5" aria-hidden="true" />
          </span>
          {ctx.settings.branding.logoUrl ? (
            <Img src={ctx.settings.branding.logoUrl} alt={ctx.tenant.name} className="h-9 w-auto max-w-40 object-contain" />
          ) : (
            // one line at every width (it wrapped to "Visa Desk / Consultants" on phones next to the leaked CTA);
            // a step smaller below 360px, where text-lg cut the demo name to "Visa Desk Consultan…"
            <span className="font-heading truncate whitespace-nowrap text-base font-bold tracking-tight text-t-primary min-[360px]:text-lg sm:text-xl xl:text-2xl">
              {ctx.tenant.name}
            </span>
          )}
        </Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label={t(ui.mainNavigation, lang)}>
          {ctx.nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? "page" : undefined}
              className={cn(
                "whitespace-nowrap rounded-[var(--t-radius)] px-3 py-2 text-sm font-medium transition hover:bg-t-muted hover:text-t-primary",
                isActive(n.href) && "text-t-primary",
              )}
            >
              {t(n.label, lang)}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <LangSwitch ctx={ctx} currentPath={pathname} className="hidden whitespace-nowrap px-2 sm:inline-flex" />
          {/* `max-md:hidden!`: the unlayered `.t-btn` display beat `hidden md:inline-flex`, so the CTA leaked onto
              phones, wrapped onto 2 lines and pushed the menu button 23px off-screen. Also hidden at lg–xl, where the
              nav needs the room (the brand was cut to "Visa Desk Consult…" at 1024); the Services link is right there. */}
          <Link
            href={HEADER_CTA.href}
            className="t-btn shrink-0 whitespace-nowrap bg-t-accent px-4 py-2.5 text-sm text-t-accent-fg max-md:hidden! lg:max-xl:hidden!"
          >
            <FileCheck2 className="size-4" aria-hidden="true" /> {t(HEADER_CTA.label, lang)}
          </Link>
          <div ref={wrapRef} className="relative lg:hidden">
            <button
              type="button"
              onClick={() => setOpenAt(open ? null : pathname)}
              className="flex size-10 items-center justify-center rounded-[var(--t-radius)] hover:bg-t-muted"
              aria-label={t(open ? ui.closeMenu : ui.openMenu, lang)}
              aria-expanded={open}
              aria-controls="t08-mobile-nav"
            >
              {open ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
            </button>
            <nav
              id="t08-mobile-nav"
              hidden={!open}
              className="t-card absolute end-0 top-12 z-50 w-72 max-w-[calc(100vw-2rem)] p-3 shadow-xl"
              aria-label={t(ui.mainNavigation, lang)}
            >
              {ctx.nav.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={cn("block rounded-[var(--t-radius)] px-3 py-2.5 text-base font-medium hover:bg-t-muted", isActive(n.href) && "text-t-primary")}
                >
                  {t(n.label, lang)}
                </Link>
              ))}
              <div className="mt-3 flex flex-col gap-3 border-t border-t-border pt-3">
                <LangSwitch ctx={ctx} currentPath={pathname} className="self-start px-3" />
                <Link href={HEADER_CTA.href} className="t-btn w-full whitespace-nowrap bg-t-accent px-4 py-2.5 text-sm text-t-accent-fg">
                  <FileCheck2 className="size-4" aria-hidden="true" /> {t(HEADER_CTA.label, lang)}
                </Link>
              </div>
            </nav>
          </div>
        </div>
      </Container>
    </header>
  );
}
