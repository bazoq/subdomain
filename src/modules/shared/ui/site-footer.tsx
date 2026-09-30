import Link from "next/link";
import type { SiteContext } from "@/templates/types";
import { footerSection } from "@/templates/shared/sections";
import { Container, PoweredBy, SmartLink, whatsappNumber } from "@/templates/ui";
import { t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ContactInfo } from "@/modules/shared/ui/contact-info";
import { HoursTable } from "@/modules/shared/ui/hours-table";
import { SocialLinks } from "@/modules/shared/ui/social-links";
import { sectionData } from "@/modules/shared/ui/section-blocks";
import type { FooterData } from "@/modules/shared/ui/section-types";
import { hasModule } from "@/modules/shared/module-gate";

type FooterColumn = FooterData["columns"][number];

/**
 * Static class names (Tailwind must see them literally): brand + N link columns + contact. With a single
 * link column it takes only its content width, so brand and contact share the rest instead of leaving a
 * wide empty middle third.
 */
const LG_COLS = ["lg:grid-cols-2", "lg:grid-cols-[minmax(0,5fr)_minmax(10rem,3fr)_minmax(0,6fr)]", "lg:grid-cols-4"] as const;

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

/** Generic default footer: about + link columns (footer section) + contact + hours + powered-by. */
export function SiteFooter({
  ctx,
  variant = "dark",
  showHours = true,
  showNav = true,
  className,
}: {
  ctx: SiteContext;
  variant?: "dark" | "light" | "primary";
  showHours?: boolean;
  /** add main navigation as a column when the footer section defines no columns */
  showNav?: boolean;
  className?: string;
}) {
  const d = sectionData<FooterData>(ctx, footerSection) ?? (footerSection.defaults as unknown as FooterData);
  const light = variant !== "light";
  const about = t(d.about, ctx.lang);
  const columns = withModuleLinks(ctx, (d.columns?.length ? d.columns : showNav ? [{ title: { en: "Quick links", ur: "فوری لنکس" }, links: ctx.nav.map((n) => ({ label: n.label, href: n.href })) }] : []).slice(0, 2));
  const ur = ctx.lang === "ur";
  const year = new Date().getFullYear();
  const muted = light ? "text-t-dark-fg/65" : "text-t-muted-fg";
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
      <Container className={cn("grid gap-10 py-14 sm:grid-cols-2", LG_COLS[columns.length])}>
        <div className="sm:col-span-2 lg:col-span-1">
          <Link href="/" className="inline-flex items-center gap-2">
            {ctx.settings.branding.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={ctx.settings.branding.logoUrl} alt={ctx.tenant.name} className={cn("h-10 w-auto max-w-[180px] object-contain", light && "brightness-0 invert")} />
            ) : (
              <span dir="auto" className="font-heading text-2xl font-extrabold">{ctx.tenant.name}</span>
            )}
          </Link>
          {about ? <p className={cn("mt-4 max-w-xs text-sm leading-relaxed", muted)}>{about}</p> : null}
          <SocialLinks social={ctx.settings.social} light={light} className="mt-5" variant="outline" />
        </div>

        {columns.map((col, i) => (
          <nav key={i} aria-label={t(col.title, ctx.lang)}>
            <h3 className={heading}>{t(col.title, ctx.lang)}</h3>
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

        <div>
          <h3 className={heading}>{t(ui.contact, ctx.lang)}</h3>
          <ContactInfo ctx={ctx} light={light} iconStyle="plain" mergeWhatsapp className="space-y-3 text-sm [&_span.block:first-child]:hidden" />
          {showHours && ctx.settings.hours.length ? (
            <div className="mt-6">
              <h3 className={heading}>{ctx.lang === "ur" ? "اوقات کار" : "Opening hours"}</h3>
              <HoursTable ctx={ctx} light={light} compact showStatus={false} />
            </div>
          ) : null}
        </div>
      </Container>
      <div className={cn("border-t", light ? "border-white/10" : "border-t-border")}>
        {/* phones: the fixed WhatsApp button (bottom corner) covered the credit line, so leave room under it */}
        <Container className={cn("flex flex-col items-center justify-between gap-2 py-5 text-center text-xs sm:flex-row sm:text-start", whatsappNumber(ctx) && "pb-24 sm:pb-5", muted)}>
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
