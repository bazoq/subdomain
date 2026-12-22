import Link from "next/link";
import { ArrowLeft, Banknote, Briefcase, Building2, CalendarClock, Globe, MapPin, MessageCircle, Share2, Users } from "lucide-react";
import type { Job } from "@/generated/prisma/client";
import type { SiteContext } from "@/templates/types";
import { RichText } from "@/templates/ui";
import { t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
import { cn, formatDate, whatsappLink } from "@/lib/utils";
import { isJobExpired, jobCountryLabel, jobExperience, jobSalary, jobTypeLabel, keepNumbersWithUnits } from "../helpers";
import { rs } from "../strings";
import { latinValueLang } from "@/modules/ecommerce/ui/spec-labels";
import { ApplyForm } from "./islands";
import { JOB_TAG, SalaryRange, jobPlaceLabel } from "./job-card";

export function JobDetail({ job, ctx, className }: { job: Job; ctx: SiteContext; className?: string }) {
  const lang = ctx.lang;
  const title = t(job.title as LocalizedString, lang);
  const description = job.description as LocalizedString;
  const requirements = job.requirements as LocalizedString;
  const expired = isJobExpired(job.deadline);
  const salary = jobSalary(job, lang);
  const url = `https://${ctx.host}/jobs/${job.slug}`;
  const place = jobPlaceLabel(job, lang);
  const shareText =
    lang === "ur" ? `${title}${job.company ? ` (${job.company})` : ""} — ${place}\n${url}` : `${title}${job.company ? ` at ${job.company}` : ""} — ${place}\n${url}`;
  const askText = lang === "ur" ? `السلام علیکم، میں اس نوکری کے بارے میں پوچھنا چاہتا ہوں: "${title}" (${url})` : `Assalam o Alaikum, I want to ask about the job "${title}" (${url})`;
  const waNumber = ctx.settings.contact.whatsapp || ctx.settings.contact.phone;

  return (
    <div className={cn("grid gap-8 lg:grid-cols-[1fr_340px]", className)}>
      <div className="min-w-0">
        <Link href="/jobs" className="inline-flex items-center gap-1 text-sm text-t-muted-fg hover:text-t-primary">
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
          {t(rs.backToJobs, lang)}
        </Link>
        <header className="mt-4">
          {/* Urdu: 13px (the RTL text-xs step) without caps; 11px Nastaliq was unreadable */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide rtl:text-xs rtl:normal-case rtl:tracking-normal">
            {job.isFeatured ? <span className={cn(JOB_TAG, "bg-t-accent text-t-accent-fg")}>{t(ui.featured, lang)}</span> : null}
            <span className={cn(JOB_TAG, "bg-t-muted text-t-muted-fg")}>{jobTypeLabel(job.type, lang)}</span>
            {expired ? <span className={cn(JOB_TAG, "bg-red-100 text-red-700")}>{t(rs.closed, lang)}</span> : null}
          </div>
          <h1 className="font-heading mt-3 text-3xl tracking-tight [font-weight:var(--t-heading-weight,700)] sm:text-4xl">{title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-t-muted-fg">
            {job.company ? (
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="size-4" aria-hidden="true" />
                <bdi lang={latinValueLang(job.company, lang)}>{job.company}</bdi>
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4" aria-hidden="true" />
              <bdi>{place}</bdi>
            </span>
            <span className="text-sm">
              {t(rs.posted, lang)} <bdi>{formatDate(job.createdAt, false, lang)}</bdi>
            </span>
          </p>
        </header>

        {t(description, lang) ? (
          <section className="mt-8">
            <h2 className="font-heading text-xl [font-weight:var(--t-heading-weight,700)]">{t(rs.description, lang)}</h2>
            <RichText value={description} lang={lang} className="mt-3" />
          </section>
        ) : null}
        {t(requirements, lang) ? (
          <section className="mt-8">
            <h2 className="font-heading text-xl [font-weight:var(--t-heading-weight,700)]">{t(rs.requirements, lang)}</h2>
            <RichText value={requirements} lang={lang} className="mt-3" />
          </section>
        ) : null}

        <section id="apply" className="t-card mt-10 scroll-mt-24 p-5 sm:p-8">
          <h2 className="font-heading text-2xl [font-weight:var(--t-heading-weight,700)]">{t(rs.applyForJob, lang)}</h2>
          {expired ? (
            <p className="mt-3 rounded-[var(--t-radius)] bg-red-50 px-4 py-3 text-sm text-red-700">{t(rs.closed, lang)}</p>
          ) : (
            <ApplyForm jobId={job.id} ctx={{ lang: ctx.lang }} className="mt-5" />
          )}
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="t-card p-5">
          <dl className="space-y-3 text-sm">
            <Fact icon={<Banknote className="size-4" />} label={t(rs.salary, lang)} value={salary ?? t(rs.salaryNegotiable, lang)} lang={lang} range />
            <Fact icon={<Briefcase className="size-4" />} label={t(rs.experience, lang)} value={keepNumbersWithUnits(jobExperience(job, lang)) || "—"} lang={lang} />
            <Fact icon={<Users className="size-4" />} label={t(rs.vacancies, lang)} value={String(job.vacancies)} lang={lang} />
            <Fact icon={<Globe className="size-4" />} label={t(rs.country, lang)} value={jobCountryLabel(job.country, lang)} lang={lang} />
            {job.department ? <Fact icon={<Building2 className="size-4" />} label={t(rs.department, lang)} value={job.department} lang={lang} /> : null}
            <Fact
              icon={<CalendarClock className="size-4" />}
              label={t(rs.deadline, lang)}
              // no deadline: "Open until filled" (a bare "—" read as missing data)
              value={job.deadline ? formatDate(job.deadline, false, lang) : t(rs.openUntilFilled, lang)}
              lang={lang}
              tone={expired ? "danger" : undefined}
            />
          </dl>
          {!expired ? (
            <a href="#apply" className="t-btn t-btn-primary mt-5 w-full">
              {t(rs.applyNow, lang)}
            </a>
          ) : null}
        </div>
        <div className="t-card flex flex-col gap-2 p-5">
          <a href={whatsappLink("", shareText)} target="_blank" rel="noreferrer" className="t-btn t-btn-outline w-full text-sm">
            <Share2 className="size-4" aria-hidden="true" />
            {t(rs.shareWhatsApp, lang)}
          </a>
          {waNumber ? (
            // an outlined button like "Share": `t-btn-ghost` has no border or fill in most templates and read as loose text
            <a href={whatsappLink(waNumber, askText)} target="_blank" rel="noreferrer" className="t-btn t-btn-outline w-full text-sm">
              <MessageCircle className="size-4" aria-hidden="true" />
              {t(rs.askWhatsApp, lang)}
            </a>
          ) : null}
        </div>
      </aside>
    </div>
  );
}

/**
 * One fact of the sidebar <dl>: a `<div>` group with only its `<dt>` and `<dd>` (axe dlitem / definition-list). The
 * icon floats inside the `<dt>` and hangs in the group's start padding (1rem icon + 0.75rem gap), as in JobCard.
 */
function Fact({ icon, label, value, lang, tone, range }: { icon: React.ReactNode; label: string; value: string; lang: Lang; tone?: "danger"; range?: boolean }) {
  return (
    <div className="flow-root ps-7">
      <dt className="text-[11px] uppercase tracking-wide text-t-muted-fg rtl:text-xs rtl:leading-[1.9] rtl:tracking-normal">
        <span className="float-start -ms-7 mt-0.5 text-t-primary rtl:mt-1.5" aria-hidden="true">
          {icon}
        </span>
        {label}
      </dt>
      {/* Urdu values are an RTL run: a bare <bdi> would lay "ACCA / CA انٹر، 2 سال" out left-to-right from "ACCA" */}
      <dd className={cn("font-medium [overflow-wrap:anywhere] rtl:mt-0.5 rtl:leading-[1.9]", tone === "danger" && "text-red-600")}>
        <bdi dir={lang === "ur" ? "rtl" : undefined}>{range ? <SalaryRange value={value} /> : value}</bdi>
      </dd>
    </div>
  );
}
