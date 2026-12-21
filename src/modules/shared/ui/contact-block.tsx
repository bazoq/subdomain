import type { SiteContext } from "@/templates/types";
import { Container, SectionHeading } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ContactForm } from "@/modules/leads/ui/islands";
import { ContactInfo, sitePlace } from "@/modules/shared/ui/contact-info";
import { MapEmbed } from "@/modules/shared/ui/map-embed";
import { HoursTable } from "@/modules/shared/ui/hours-table";
import { SocialLinks } from "@/modules/shared/ui/social-links";

type ContactData = { eyebrow?: LocalizedString | string; title?: LocalizedString; subtitle?: LocalizedString; showForm?: boolean; showMap?: boolean };

/**
 * Contact-form subjects stored on the tenant's `contact` section (`data.subjects`, localized). When present
 * they win over the caller's list, so the home contact block and /contact always offer the same subjects.
 */
export function sectionSubjects(ctx: SiteContext): string[] | undefined {
  const raw = (ctx.sections.contact?.data as { subjects?: unknown } | undefined)?.subjects;
  if (!Array.isArray(raw)) return undefined;
  const list = raw
    .filter((s): s is LocalizedString | string => typeof s === "string" || (!!s && typeof s === "object" && "en" in s))
    .map((s) => t(s, ctx.lang).trim())
    .filter(Boolean);
  return list.length ? list : undefined;
}

/**
 * Default submit text of the ContactBlock form: the consultation form says what /consultation says (law
 * ConsultationForm), every other form keeps ContactForm's own "Send" (undefined).
 */
export function contactSubmitLabel(formKey: string, lang: "en" | "ur"): string | undefined {
  if (formKey !== "consultation") return undefined;
  return lang === "ur" ? "مشاورت کی درخواست بھیجیں" : "Request consultation";
}

/** Heading from the `contact` section + ContactInfo + ContactForm + MapEmbed. */
export function ContactBlock({
  ctx,
  layout = "split",
  light,
  className,
  id = "contact",
  formKey = "contact",
  subjectOptions,
  showHours = true,
  showSocial = true,
  heading,
  bare,
  defaultSubject,
  submitLabel,
  showLabels,
}: {
  ctx: SiteContext;
  layout?: "split" | "stacked";
  light?: boolean;
  className?: string;
  id?: string;
  formKey?: string;
  subjectOptions?: string[];
  showHours?: boolean;
  showSocial?: boolean;
  heading?: ContactData;
  bare?: boolean;
  /** preselected form subject (see ContactForm; without it the form reads `?subject=` from the page URL) */
  defaultSubject?: string;
  /**
   * Submit button text. Default: "Send" / "بھیجیں", or for `formKey="consultation"` the /consultation page's own
   * "Request consultation" (a law home form said "Send" while /consultation said "Request consultation").
   */
  submitLabel?: string;
  /** visible labels above the fields instead of placeholders only (see ContactForm) */
  showLabels?: boolean;
}) {
  const d = heading ?? ((ctx.sections.contact?.data as ContactData | undefined) ?? {});
  const showForm = d.showForm !== false;
  const showMap = d.showMap !== false;
  const mapUrl = ctx.settings.contact.mapEmbedUrl;
  const subjects = sectionSubjects(ctx) ?? subjectOptions;
  const info = (
    <div className="space-y-8">
      <ContactInfo ctx={ctx} light={light} />
      {showSocial ? <SocialLinks social={ctx.settings.social} light={light} variant="outline" lang={ctx.lang} /> : null}
      {showHours && ctx.settings.hours.length ? <HoursTable ctx={ctx} light={light} compact title={ctx.lang === "ur" ? "اوقات کار" : "Opening hours"} /> : null}
    </div>
  );
  const form = showForm ? (
    <div className={cn("t-card p-6 sm:p-8", layout === "stacked" && "md:self-start", light && "border-white/10 bg-white/5")}>
      {/* stacked: from md the card is half the row, so the fields pair by the card's own width, not the viewport's */}
      <ContactForm
        lang={ctx.lang}
        formKey={formKey}
        subjectOptions={subjects}
        defaultSubject={defaultSubject}
        fluid={layout === "stacked"}
        submitLabel={submitLabel ?? contactSubmitLabel(formKey, ctx.lang)}
        showLabels={showLabels}
      />
    </div>
  ) : null;
  const place = sitePlace(ctx);
  // Split layout: the right column is a flex column, so the map takes only the height left under the form
  // (never the full column height, which overflowed into the next section); below lg the map spans the full width,
  // so it stays a 16:9 band (4:3 was about 540px tall at 768).
  const ur = ctx.lang === "ur";
  const map = showMap ? (
    <MapEmbed
      url={mapUrl}
      title={ur ? `${ctx.tenant.name} کا نقشہ` : `${ctx.tenant.name} map`}
      aspect={layout === "split" ? "aspect-video lg:aspect-auto lg:min-h-64 lg:flex-1" : "aspect-[21/9]"}
      fallbackQuery={place.fullEn || place.full || null}
      fallbackText={place.full || null}
      fallbackLabel={ctx.lang === "ur" ? "گوگل میپس پر دیکھیں" : "View on Google Maps"}
    />
  ) : null;

  const body =
    layout === "split" ? (
      <div className="grid gap-10 lg:grid-cols-5">
        <div className="lg:col-span-2">{info}</div>
        <div className="flex flex-col gap-6 lg:col-span-3">
          {form}
          {map}
        </div>
      </div>
    ) : (
      <div className="space-y-10">
        <div className="grid gap-10 md:grid-cols-2">
          {info}
          {form}
        </div>
        {map}
      </div>
    );

  if (bare) return <div className={className}>{body}</div>;
  return (
    <section id={id} className={cn("py-16 sm:py-20", light && "bg-t-dark text-t-dark-fg", className)}>
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} subtitle={d.subtitle} lang={ctx.lang} light={light} />
        {/* no visible title (e.g. /contact, where the page hero is the h1): keep the outline h1 > h2 > h3 */}
        {t(d.title, ctx.lang) ? null : <h2 className="sr-only">{ur ? "رابطے کی تفصیلات" : "Contact details"}</h2>}
        {body}
      </Container>
    </section>
  );
}
