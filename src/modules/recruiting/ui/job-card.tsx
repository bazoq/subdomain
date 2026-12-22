import Link from "next/link";
import { ArrowRight, Banknote, Briefcase, CalendarClock, MapPin, Users } from "lucide-react";
import type { Job } from "@/generated/prisma/client";
import type { SiteContext } from "@/templates/types";
import { t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
import { cn, formatDate } from "@/lib/utils";
import { isJobExpired, isNewJob, jobCountryLabel, jobExperience, jobPlace, jobSalary, jobTypeLabel, keepNumbersWithUnits } from "../helpers";
import { rs } from "../strings";
import { latinValueLang } from "@/modules/ecommerce/ui/spec-labels";

/**
 * Tag chip: uppercase + tracking in English only (letter-spacing breaks Nastaliq joining). The corners follow the
 * template radius (square templates get square chips, pill templates pills). Shared with JobDetail.
 */
export const JOB_TAG = "rounded-[var(--t-radius)] px-2 py-0.5 rtl:tracking-normal";

/** Urdu names of the cities job boards list most; anything else is shown as stored. */
const PLACE_UR: Record<string, string> = {
  lahore: "لاہور",
  karachi: "کراچی",
  islamabad: "اسلام آباد",
  rawalpindi: "راولپنڈی",
  faisalabad: "فیصل آباد",
  multan: "ملتان",
  peshawar: "پشاور",
  quetta: "کوئٹہ",
  sialkot: "سیالکوٹ",
  gujranwala: "گوجرانوالہ",
  hyderabad: "حیدرآباد",
  riyadh: "ریاض",
  jeddah: "جدہ",
  dammam: "دمام",
  makkah: "مکہ",
  madinah: "مدینہ",
  dubai: "دبئی",
  "abu dhabi": "ابوظہبی",
  sharjah: "شارجہ",
  doha: "دوحہ",
  muscat: "مسقط",
  manama: "منامہ",
  "kuwait city": "کویت سٹی",
  "kuala lumpur": "کوالالمپور",
  london: "لندن",
  manchester: "مانچسٹر",
  miami: "میامی",
  remote: "ریموٹ",
};

/**
 * A stored place ("Riyadh, Saudi Arabia", "Abu Dhabi") in the page language ("ریاض، سعودی عرب"): known cities and
 * countries are translated, anything else (a tenant's own spelling, an area name) stays as stored. Also labels the
 * /jobs location filter options (the option value stays the stored text the filter matches).
 */
export function placeLabel(place: string, lang: Lang): string {
  if (lang !== "ur") return place;
  return place
    .split(/\s*,\s*/)
    .map((part) => PLACE_UR[part.toLowerCase()] ?? jobCountryLabel(part, lang))
    .join("، ");
}

/** The job's place (city, plus the country when abroad) in the page language. */
export function jobPlaceLabel(job: Pick<Job, "location" | "country">, lang: Lang): string {
  return placeLabel(jobPlace(job), lang);
}

export function JobCard({ job, ctx, className, compact }: { job: Job; ctx: SiteContext; className?: string; compact?: boolean }) {
  const lang = ctx.lang;
  const title = t(job.title as LocalizedString, lang);
  const salary = jobSalary(job, lang);
  // a number stays with its unit: the half-width Urdu value "CA / ACCA + 12 سال" broke between "12" and "سال" at 390
  const experience = keepNumbersWithUnits(jobExperience(job, lang));
  const expired = isJobExpired(job.deadline);
  const fresh = isNewJob(job.createdAt);
  const href = `/jobs/${job.slug}`;

  return (
    <article className={cn("t-card group relative flex flex-col gap-3 p-5 transition hover:shadow-lg", className)}>
      {/* Urdu: 13px (the RTL text-xs step) without caps; 11px Nastaliq was unreadable */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide rtl:text-xs rtl:normal-case rtl:tracking-normal">
        {job.isFeatured ? <span className={cn(JOB_TAG, "bg-t-accent text-t-accent-fg")}>{t(ui.featured, lang)}</span> : null}
        {fresh && !expired ? <span className={cn(JOB_TAG, "bg-t-primary text-t-primary-fg")}>{t(ui.new, lang)}</span> : null}
        <span className={cn(JOB_TAG, "bg-t-muted text-t-muted-fg")}>{jobTypeLabel(job.type, lang)}</span>
        {job.country && job.country !== "Pakistan" ? <span className={cn(JOB_TAG, "bg-t-muted text-t-muted-fg")}>{jobCountryLabel(job.country, lang)}</span> : null}
      </div>
      <div>
        <h3 className="font-heading text-lg leading-snug [font-weight:var(--t-heading-weight,700)]">
          <Link href={href} className="after:absolute after:inset-0 hover:text-t-primary">
            {title}
          </Link>
        </h3>
        {/* company and place are flex items: the map pin separates them, so a wrapped line never starts with a "·" */}
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-t-muted-fg">
          {job.company ? (
            <bdi lang={latinValueLang(job.company, lang)} className="font-medium text-t-fg">
              {job.company}
            </bdi>
          ) : null}
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            <bdi>{jobPlaceLabel(job, lang)}</bdi>
          </span>
        </p>
      </div>
      {!compact ? (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm rtl:gap-y-2">
          {/* full row: a range such as "Rs 150,000 – Rs 190,000" does not fit half of a 3-column card */}
          <Meta icon={<Banknote className="size-4" />} label={t(rs.salary, lang)} value={salary ?? t(rs.salaryNegotiable, lang)} lang={lang} range className="col-span-2" />
          {experience ? <Meta icon={<Briefcase className="size-4" />} label={t(rs.experience, lang)} value={experience} lang={lang} /> : null}
          {job.vacancies > 1 ? <Meta icon={<Users className="size-4" />} label={t(rs.vacancies, lang)} value={String(job.vacancies)} lang={lang} /> : null}
          {job.deadline ? (
            <Meta
              icon={<CalendarClock className="size-4" />}
              label={expired ? t(rs.closed, lang) : t(rs.deadline, lang)}
              // a closed job shows only "Closed"; the date stays for screen readers (a <dt> needs its <dd>)
              value={formatDate(job.deadline, false, lang)}
              lang={lang}
              muted={expired}
              hideValue={expired}
            />
          ) : null}
        </dl>
      ) : null}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-2 text-sm">
        <span className="text-xs text-t-muted-fg">
          {t(rs.posted, lang)} <bdi>{formatDate(job.createdAt, false, lang)}</bdi>
        </span>
        {/* data-fab-avoid: the CTA is a span inside the whole-card link, so the WhatsApp float cannot detect it as a control.
            It takes the template's button case (`--t-btn-case`, e.g. uppercase) like the .t-btn CTAs, and the AA ink
            (raw primary is under 4.5:1 on some themes); the `text-t-primary` hook stays for template recolours. */}
        <span data-fab-avoid className="inline-flex items-center gap-1 font-semibold text-t-primary [--t-primary:var(--t-ink,var(--t-primary-ink))] [text-transform:var(--t-btn-case)] group-hover:underline">
          {expired ? t(ui.viewDetails, lang) : t(rs.applyNow, lang)}
          <ArrowRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

/**
 * A salary range breaks only at its dash, never inside an amount ("Rs 150,000 – Rs / 190,000"). A tenant's
 * free-text salary (anything that is not two short parts) wraps normally.
 */
export function SalaryRange({ value }: { value: string }) {
  const parts = value.split(" – ");
  if (parts.length !== 2 || parts.some((p) => p.length > 20)) return <>{value}</>;
  return (
    <>
      <span className="whitespace-nowrap">{parts[0]}</span> – <span className="whitespace-nowrap">{parts[1]}</span>
    </>
  );
}

/**
 * One fact of a <dl>: a `<div>` group that holds only its `<dt>` and `<dd>` (axe dlitem / definition-list; the icon
 * column and the inner wrapper made every card's list invalid). The icon floats inside the `<dt>` and hangs in the
 * group's start padding (1rem icon + 0.375rem gap), where the old flex row put it. A float, not `absolute`: a
 * positioned group would paint over the card's stretched title link and swallow its clicks.
 */
function Meta({
  icon,
  label,
  value,
  lang,
  muted,
  range,
  hideValue,
  className,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  lang: Lang;
  muted?: boolean;
  range?: boolean;
  /** Keep the value for screen readers only (a closed job's deadline under "Closed"). */
  hideValue?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flow-root ps-[1.375rem]", muted && "text-red-600", className)}>
      {/* Urdu: 12px Nastaliq (11px is unreadable) on its own line box, so the label does not sit on the value */}
      <dt className="text-[11px] uppercase tracking-wide text-t-muted-fg rtl:text-xs rtl:leading-[1.9] rtl:tracking-normal">
        <span className="float-start -ms-[1.375rem] mt-0.5 text-t-muted-fg rtl:mt-1.5" aria-hidden="true">
          {icon}
        </span>
        {label}
      </dt>
      {/* wraps (up to three lines) so a long value never loses its end. In Urdu the value is an RTL run, so a mixed
          string such as "ACCA / CA انٹر، 2 سال" keeps its word order (a bare <bdi> takes LTR from "ACCA"). */}
      {value ? (
        <dd className={hideValue ? "sr-only" : "line-clamp-3 font-medium [overflow-wrap:anywhere] rtl:mt-0.5 rtl:leading-[1.9]"}>
          <bdi dir={lang === "ur" ? "rtl" : undefined}>{range ? <SalaryRange value={value} /> : value}</bdi>
        </dd>
      ) : null}
    </div>
  );
}
