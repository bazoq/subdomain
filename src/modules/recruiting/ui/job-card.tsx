import Link from "next/link";
import { ArrowRight, Banknote, Briefcase, CalendarClock, MapPin, Users } from "lucide-react";
import type { Job } from "@/generated/prisma/client";
import type { SiteContext } from "@/templates/types";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn, formatDate } from "@/lib/utils";
import { isJobExpired, isNewJob, jobCountryLabel, jobExperience, jobPlace, jobSalary, jobTypeLabel } from "../helpers";
import { rs } from "../strings";

/** Tag chip: uppercase + tracking in English only (letter-spacing breaks Nastaliq joining). */
const TAG = "rounded-full px-2 py-0.5 rtl:tracking-normal";

export function JobCard({ job, ctx, className, compact }: { job: Job; ctx: SiteContext; className?: string; compact?: boolean }) {
  const lang = ctx.lang;
  const title = t(job.title as LocalizedString, lang);
  const salary = jobSalary(job, lang);
  const experience = jobExperience(job, lang);
  const expired = isJobExpired(job.deadline);
  const fresh = isNewJob(job.createdAt);
  const href = `/jobs/${job.slug}`;

  return (
    <article className={cn("t-card group relative flex flex-col gap-3 p-5 transition hover:shadow-lg", className)}>
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide">
        {job.isFeatured ? <span className={cn(TAG, "bg-t-accent text-t-accent-fg")}>{t(ui.featured, lang)}</span> : null}
        {fresh && !expired ? <span className={cn(TAG, "bg-t-primary text-t-primary-fg")}>{t(ui.new, lang)}</span> : null}
        <span className={cn(TAG, "bg-t-muted text-t-muted-fg")}>{jobTypeLabel(job.type, lang)}</span>
        {job.country && job.country !== "Pakistan" ? <span className={cn(TAG, "bg-t-muted text-t-muted-fg")}>{jobCountryLabel(job.country, lang)}</span> : null}
      </div>
      <div>
        <h3 className="font-heading text-lg leading-snug [font-weight:var(--t-heading-weight,700)]">
          <Link href={href} className="after:absolute after:inset-0 hover:text-t-primary">
            {title}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-t-muted-fg">
          {job.company ? <bdi className="font-medium text-t-fg">{job.company}</bdi> : null}
          {job.company ? " · " : null}
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            <bdi>{jobPlace(job)}</bdi>
          </span>
        </p>
      </div>
      {!compact ? (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
          <Meta icon={<Banknote className="size-4" />} label={t(rs.salary, lang)} value={salary ?? t(rs.salaryNegotiable, lang)} />
          {experience ? <Meta icon={<Briefcase className="size-4" />} label={t(rs.experience, lang)} value={experience} /> : null}
          {job.vacancies > 1 ? <Meta icon={<Users className="size-4" />} label={t(rs.vacancies, lang)} value={String(job.vacancies)} /> : null}
          {job.deadline ? (
            <Meta
              icon={<CalendarClock className="size-4" />}
              label={expired ? t(rs.closed, lang) : t(rs.deadline, lang)}
              value={expired ? "" : formatDate(job.deadline, false, lang)}
              muted={expired}
            />
          ) : null}
        </dl>
      ) : null}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-2 text-sm">
        <span className="text-xs text-t-muted-fg">
          {t(rs.posted, lang)} <bdi>{formatDate(job.createdAt, false, lang)}</bdi>
        </span>
        <span className="inline-flex items-center gap-1 font-semibold text-t-primary group-hover:underline">
          {expired ? t(ui.viewDetails, lang) : t(rs.applyNow, lang)}
          <ArrowRight className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

function Meta({ icon, label, value, muted }: { icon: React.ReactNode; label: string; value: string; muted?: boolean }) {
  return (
    <div className={cn("flex items-start gap-1.5", muted && "text-red-600")}>
      <span className="mt-0.5 shrink-0 text-t-muted-fg" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-[11px] uppercase tracking-wide text-t-muted-fg rtl:tracking-normal">{label}</dt>
        {/* wraps (up to three lines) so a salary range never loses its end; <bdi> keeps "PKR 60,000 – 90,000" / "3+ years" in order in Urdu */}
        {value ? (
          <dd className="line-clamp-3 font-medium [overflow-wrap:anywhere]">
            <bdi>{value}</bdi>
          </dd>
        ) : null}
      </div>
    </div>
  );
}
