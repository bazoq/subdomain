import Link from "next/link";
import { Clock } from "lucide-react";
import type { SiteContext } from "@/templates/types";
import { footerSection } from "@/templates/shared/sections";
import { Container, isOpenNow, PoweredBy, SmartLink } from "@/templates/ui";
import { t, ui } from "@/lib/i18n";
import { cn, karachiNow } from "@/lib/utils";
import { ContactInfo } from "@/modules/shared/ui/contact-info";
import { TimeRange } from "@/modules/shared/ui/hours-table";
import { SocialLinks } from "@/modules/shared/ui/social-links";
import { sectionData } from "@/modules/shared/ui/section-blocks";
import type { FooterData } from "@/modules/shared/ui/section-types";
import { hasModule } from "@/modules/shared/module-gate";

type FooterColumn = FooterData["columns"][number];

/**
 * Static class names (Tailwind must see them literally), chosen from the number of link columns (0-2) so no
 * breakpoint leaves a cell alone in its row:
 * - phones: brand and contact take the full row, two link columns sit side by side (one column takes the row);
 * - sm: one link column sits beside contact; with two, contact takes its own row under them;
 * - md: two link columns + contact share one row of three under the brand;
 * - lg: brand + N link columns + contact in one row. With a single link column it takes only its content
 *   width, so brand and contact share the rest instead of leaving a wide empty middle third.
 */
const GRID = [
  { grid: "grid-cols-1 sm:grid-cols-2", brand: "", nav: "", contact: "" },
  {
    grid: "grid-cols-2 lg:grid-cols-[minmax(0,5fr)_minmax(10rem,3fr)_minmax(0,6fr)]",
    brand: "col-span-2 lg:col-span-1",
    nav: "col-span-2 sm:col-span-1",
    contact: "col-span-2 sm:col-span-1",
  },
  { grid: "grid-cols-2 md:grid-cols-3 lg:grid-cols-4", brand: "col-span-2 md:col-span-3 lg:col-span-1", nav: "", contact: "col-span-2 md:col-span-1" },
] as const;

/**
 * Stores and restaurants must always link their catalogue from the footer. Older / custom
 * footer data often only has Home / About / Contact, so the Shop (ecommerce) or Menu
 * (restaurant) link is added to the first column when no column links to it already.
 */
function withModuleLinks(ctx: SiteContext, columns: FooterColumn[]): FooterColumn[] {
  if (!columns.length) return columns;
  const extra: FooterColumn["links"] = [];
  const has = (path: string) => columns.some((c) => c.links.some((l) => l.href === path || l.href.startsWith(`${path}?`) || l.href.startsWith(`${path}/`)));
  if (hasModule(ctx, "ecommerce") && !has("/shop")) extra.push({ label: { en: "Shop", ur: "شاپ" }, href: "/shop" });
  if (hasModule(ctx, "restaurant") && !has("/menu")) extra.push({ label: { en: "Menu", ur: "مینیو" }, href: "/menu" });
  if (!extra.length) return columns;
  const [first, ...rest] = columns;
  const at = first.links[0]?.href === "/" ? 1 : 0;
  return [{ ...first, links: [...first.links.slice(0, at), ...extra, ...first.links.slice(at)] }, ...rest];
}

/**
 * One compact "Today 10:00 AM – 10:00 PM" row with an open / closed status, styled like the contact rows.
 * The full 7-day table made the contact column far taller than the others and repeated the hours that the
 * home Hours section, ContactBlock and the contact page already show.
 */
function TodayHours({ ctx, light }: { ctx: SiteContext; light: boolean }) {
  const hours = ctx.settings.hours;
  if (!hours.length) return null;
  const ur = ctx.lang === "ur";
  const today = hours.find((h) => h.day === karachiNow().day);
  const open = isOpenNow(hours);
  return (
    <div className="mt-3 flex items-start gap-4 text-sm">
      <Clock className={cn("size-5 shrink-0", light ? "text-t-dark-fg/80" : "text-t-primary")} aria-hidden="true" />
      <p className="min-w-0">
        <span className={cn("block font-medium", light ? "text-t-dark-fg" : "text-t-fg")}>
          {ur ? "آج" : "Today"}{" "}
          {today && !today.closed ? <TimeRange open={today.open} close={today.close} lang={ctx.lang} /> : ur ? "بند" : "closed"}
        </span>
        {open !== null ? (
          <span className={cn("mt-1 flex items-center gap-1.5 text-xs", light ? "text-t-dark-fg/80" : "text-t-muted-fg")}>
            <span className={cn("size-2 shrink-0 rounded-full", open ? "bg-emerald-500" : "bg-red-500")} aria-hidden="true" />
            {open ? t(ui.openNow, ctx.lang) : t(ui.closedNow, ctx.lang)}
          </span>
        ) : null}
      </p>
    </div>
  );
}

/**
 * Generic default footer: about + link columns (footer section) + contact + today's hours + powered-by.
 * Column titles stay h3 elements (templates style them with `[&_h3]` selectors) but are exposed as level-2
 * headings, so a short page (h1, then the footer) does not skip a heading level.
 */
export function SiteFooter({
  ctx,
  variant = "dark",
  showHours = true,
  showNav = true,
  className,
}: {
  ctx: SiteContext;
  variant?: "dark" | "light" | "primary";
  /** today's hours + open status under the contact rows */
  showHours?: boolean;
  /** add main navigation as a column when the footer section defines no columns */
  showNav?: boolean;
  className?: string;
}) {
  const d = sectionData<FooterData>(ctx, footerSection) ?? (footerSection.defaults as unknown as FooterData);
  const light = variant !== "light";
  const about = t(d.about, ctx.lang);
  const columns = withModuleLinks(ctx, (d.columns?.length ? d.columns : showNav ? [{ title: { en: "Quick links", ur: "فوری لنکس" }, links: ctx.nav.map((n) => ({ label: n.label, href: n.href })) }] : []).slice(0, 2));
  const cols = GRID[columns.length];
  const ur = ctx.lang === "ur";
  const year = new Date().getFullYear();
  // 80%: 65% fell below 4.5:1 on mid-dark theme `dark` colours (e.g. #1b5e20)
  const muted = light ? "text-t-dark-fg/80" : "text-t-muted-fg";
  // letter-spacing breaks Urdu (Nastaliq) joining and uppercase is meaningless there
  const heading = cn("font-heading mb-4 text-sm font-bold", ur ? "tracking-normal" : "uppercase tracking-[0.15em]", light ? "text-t-dark-fg" : "text-t-fg");

  return (
    <footer
      className={cn(
        variant === "dark" && "bg-t-dark text-t-dark-fg",
        variant === "primary" && "bg-t-secondary text-t-secondary-fg",
        variant === "light" && "border-t border-t-border bg-t-muted text-t-fg",
        className,
      )}
    >
      <Container className={cn("grid gap-x-6 gap-y-10 py-14 sm:gap-x-10", cols.grid)}>
        <div className={cols.brand || undefined}>
          <Link href="/" className="inline-flex items-center gap-2">
            {ctx.settings.branding.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={ctx.settings.branding.logoUrl} alt={ctx.tenant.name} className={cn("h-10 w-auto max-w-[180px] object-contain", light && "brightness-0 invert")} />
            ) : (
              <span dir="auto" className="font-heading text-2xl font-extrabold">{ctx.tenant.name}</span>
            )}
          </Link>
          {/* Urdu: Nastaliq needs a taller line, and its swash overhangs the line end by a few px */}
          {about ? <p className={cn("mt-4 max-w-xs text-sm", ur ? "pe-1 leading-[1.9]" : "leading-relaxed", muted)}>{about}</p> : null}
          <SocialLinks social={ctx.settings.social} light={light} className="mt-5" variant="outline" />
        </div>

        {columns.map((col, i) => (
          <nav key={i} aria-label={t(col.title, ctx.lang)} className={cols.nav || undefined}>
            <h3 aria-level={2} className={heading}>{t(col.title, ctx.lang)}</h3>
            <ul className={cn("text-sm", ur ? "space-y-3.5 leading-loose" : "space-y-2.5")}>
              {col.links.map((l, j) => (
                <li key={j}>
                  <SmartLink href={l.href} ctx={ctx} className={cn("transition hover:underline", muted, light ? "hover:text-t-dark-fg" : "hover:text-t-fg")}>
                    {t(l.label, ctx.lang)}
                  </SmartLink>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div className={cols.contact || undefined}>
          <h3 aria-level={2} className={heading}>{t(ui.contact, ctx.lang)}</h3>
          <ContactInfo ctx={ctx} light={light} iconStyle="plain" mergeWhatsapp className="space-y-3 text-sm [&_span.block:first-child]:hidden" />
          {showHours ? <TodayHours ctx={ctx} light={light} /> : null}
        </div>
      </Container>
      <div className={cn("border-t", light ? "border-white/10" : "border-t-border")}>
        {/* no extra bottom room here: WhatsAppFloat already pads this footer by the button height (4rem) below
            1400px, and the restaurant CartBar adds its own height while it shows */}
        <Container className={cn("flex flex-col items-center justify-between gap-2 py-5 text-center text-xs sm:flex-row sm:text-start", muted)}>
          <p>
            {/* "© 2026 Brand" is its own isolate (LTR for a Latin brand) followed by the localized sentence; in
                Urdu a "·" separator instead of "۔" glued to the Latin name; no double full stop for "Co." */}
            <bdi dir="auto">
              © {year} {ctx.tenant.name.replace(/[.۔\s]+$/u, "")}
            </bdi>
            {ur ? " · " : ". "}
            {t(ui.allRightsReserved, ctx.lang)}
            {d.bottomNote ? (
              <>
                {" "}
                <bdi dir="auto">{d.bottomNote}</bdi>
              </>
            ) : null}
          </p>
          <PoweredBy ctx={ctx} />
        </Container>
      </div>
    </footer>
  );
}
