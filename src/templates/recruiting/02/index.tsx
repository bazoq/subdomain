/**
 * recruiting-02 "GulfGate" (#702)
 * Gulf-focused green & gold: skyline photo hero with gold serif headline and country chips,
 * featured jobs grouped by country with flags, gold-numbered process steps, gold hairlines.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowRight, Globe, MessageCircle } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { heroSection, processSection } from "@/templates/shared/sections";
import { employersCtaSection, featuredJobsSection, industriesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SectionHeading, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, ui } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  ServicesBlock,
  SiteFooter,
  SiteHeader,
  StatsBlock,
  TeamBlock,
  TestimonialsBlock,
} from "@/modules/shared/ui";
import { JobCard, jobsHref } from "@/modules/recruiting/ui";
import { jobCountryLabel } from "@/modules/recruiting/helpers";
import { getFeaturedJobs, getJobs } from "@/modules/recruiting/queries";
import { getTeam } from "@/modules/shared/queries";

/*
 * Countries. `aliases` lists the spellings found in job data ("UAE" vs "United Arab Emirates", "KSA"), so the
 * hero chips link to the value the jobs really use (a clean `?country=UAE` URL whose filter select shows the
 * chosen option), job groups merge spellings and get an Urdu label, and groups can be ordered Gulf-first.
 * Flags are small inline SVGs: Windows has no flag emoji, so the emoji showed as plain "SA" / "AE" letters.
 */
type CountryKey = "sa" | "ae" | "qa" | "om" | "kw" | "bh" | "pk";
const COUNTRY_INFO: Record<CountryKey, { en: string; ur: string; aliases: string[] }> = {
  sa: { en: "Saudi Arabia", ur: "سعودی عرب", aliases: ["saudi arabia", "ksa", "saudi", "kingdom of saudi arabia"] },
  ae: { en: "United Arab Emirates", ur: "متحدہ عرب امارات", aliases: ["united arab emirates", "uae", "u.a.e", "u.a.e."] },
  qa: { en: "Qatar", ur: "قطر", aliases: ["qatar"] },
  om: { en: "Oman", ur: "عمان", aliases: ["oman"] },
  kw: { en: "Kuwait", ur: "کویت", aliases: ["kuwait"] },
  bh: { en: "Bahrain", ur: "بحرین", aliases: ["bahrain"] },
  pk: { en: "Pakistan", ur: "پاکستان", aliases: ["pakistan"] },
};
const HERO_COUNTRIES: CountryKey[] = ["sa", "ae", "qa", "om"];
const COUNTRIES_LABEL = { en: "Countries", ur: "ممالک" };
/* Home contact-form subjects: the same recruiting list /contact offers, so both forms show one subject select
   (without it the home block fell back to a free-text "Subject" box). Subjects saved on the contact section win. */
const CONTACT_SUBJECTS = [
  { en: "General enquiry", ur: "عمومی معلومات" },
  { en: "Job application", ur: "نوکری کی درخواست" },
  { en: "Hiring enquiry (employers)", ur: "بھرتی کی درخواست (آجر)" },
  { en: "Complaint", ur: "شکایت" },
  { en: "Other", ur: "دیگر" },
];
const VIEW_ALL = { en: "View all", ur: "سب دیکھیں" };
const countryKey = (country: string): CountryKey | undefined => {
  const c = country.trim().toLowerCase();
  return (Object.keys(COUNTRY_INFO) as CountryKey[]).find((k) => COUNTRY_INFO[k].aliases.includes(c));
};

const FLAG_ART: Record<CountryKey, React.ReactNode> = {
  sa: (
    <>
      <rect width="30" height="20" fill="#006c35" />
      <rect x="9" y="6.5" width="12" height="3" rx="1.5" fill="#fff" opacity=".9" />
      <rect x="8" y="13" width="14" height="1.3" rx=".6" fill="#fff" />
    </>
  ),
  ae: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <rect width="30" height="6.67" fill="#00732f" />
      <rect y="13.33" width="30" height="6.67" fill="#000" />
      <rect width="8" height="20" fill="#ff0000" />
    </>
  ),
  qa: (
    <>
      <rect width="30" height="20" fill="#8a1538" />
      <path d="M0 0h9l3 1.11-3 1.11 3 1.11-3 1.11 3 1.11-3 1.11 3 1.11-3 1.11 3 1.11-3 1.11 3 1.11-3 1.11 3 1.11-3 1.11 3 1.11-3 1.11 3 1.11-3 1.11L9 20H0z" fill="#fff" />
    </>
  ),
  om: (
    <>
      <rect width="30" height="20" fill="#db161b" />
      <rect x="8" width="22" height="6.67" fill="#fff" />
      <rect x="8" y="13.33" width="22" height="6.67" fill="#008000" />
    </>
  ),
  kw: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <rect width="30" height="6.67" fill="#007a3d" />
      <rect y="13.33" width="30" height="6.67" fill="#ce1126" />
      <path d="M0 0l7.5 6.67v6.66L0 20z" fill="#000" />
    </>
  ),
  bh: (
    <>
      <rect width="30" height="20" fill="#ce1126" />
      <path d="M0 0h8l3 2-3 2 3 2-3 2 3 2-3 2 3 2-3 2 3 2-3 2H0z" fill="#fff" />
    </>
  ),
  pk: (
    <>
      <rect width="30" height="20" fill="#01411c" />
      <rect width="7.5" height="20" fill="#fff" />
      <circle cx="19" cy="10.4" r="5.2" fill="#fff" />
      <circle cx="20.7" cy="9" r="4.6" fill="#01411c" />
      <circle cx="22.4" cy="7.3" r="1.2" fill="#fff" />
    </>
  ),
};
function Flag({ code, className }: { code: CountryKey; className?: string }) {
  return (
    <svg viewBox="0 0 30 20" className={cn("h-3.5 w-[21px] shrink-0 rounded-[2px] ring-1 ring-black/20", className)} aria-hidden="true" focusable="false">
      {FLAG_ART[code]}
    </svg>
  );
}

const GoldRule = ({ className }: { className?: string }) => <div className={cn("h-px w-full bg-gradient-to-r from-transparent via-t-accent to-transparent", className)} aria-hidden="true" />;

/* ---------- Layout: green header, gold logotype, WhatsApp button ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const wa = ctx.settings.contact.whatsapp || ctx.settings.contact.phone;
  return (
    // overflow-x-clip: the closed mobile drawer sits off-canvas inside the header; `clip` keeps sticky working.
    // data-page-hero="muted": inner-page heroes (/services, /contact, /jobs …) are the quiet muted band; the primary
    // gradient read as a lighter green than the header
    <div data-page-hero="muted" className="flex min-h-screen flex-col overflow-x-clip">
      <AnnouncementBar ctx={ctx} variant="accent" />
      {/* Header styling:
          - gold logotype only on the header brand, not on the white mobile drawer's title;
          - below 390px the Cinzel brand drops to 18px (at 20px it was truncated to "GulfGate Recruitme…" at 320-375px);
          - the active nav link is gold (the shared dark variant only tints it);
          - the desktop CTA is a gold button: the default green t-btn-primary nearly vanished on the green bar.
            `>div>div>.t-btn` matches only the bar's CTA, not the drawer's full-width one (inside #mobile-nav). */}
      <SiteHeader
        ctx={ctx}
        variant="dark"
        className="[&>div>a_.font-heading]:text-t-accent max-[389px]:[&>div>a_.font-heading]:text-lg [&_nav_a[aria-current=page]]:text-t-accent [&>div>div>.t-btn]:bg-t-accent [&>div>div>.t-btn]:text-t-accent-fg"
        cta={{ label: { en: "Submit your CV", ur: "اپنا سی وی جمع کریں" }, href: "/jobs" }}
        rightSlot={
          wa ? (
            // hidden on phones: the floating WhatsApp button is always there, and the Cinzel brand needs the room
            // (it was truncated to "GulfGate Recruit…" at 390px)
            <SmartLink href="whatsapp" ctx={ctx} className="hidden size-10 items-center justify-center rounded-[var(--t-radius)] border border-t-accent/50 text-t-accent hover:bg-t-primary-fg/10 sm:inline-flex" aria-label={t(ui.whatsapp, ctx.lang)}>
              <MessageCircle className="size-5" aria-hidden="true" />
            </SmartLink>
          ) : null
        }
      />
      <div className="h-px w-full bg-t-accent" aria-hidden="true" />
      <main id="main" className="flex-1">{children}</main>
      <div className="h-px w-full bg-t-accent" aria-hidden="true" />
      <SiteFooter ctx={ctx} variant="dark" />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: skyline photo, gold serif headline, country chips ---------- */
async function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  // skip badges emptied in the editor ({ en: "" } is truthy) so no lone icon renders
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  // Country values actually used by this tenant's open jobs (the /jobs filter matches them exactly).
  const { facets } = await getJobs(ctx.tenant.id, { take: 1 });
  const chipHref = (k: CountryKey) => {
    const hit = facets.countries.find((c) => countryKey(c.value) === k);
    // no job carries that country yet: fall back to a keyword search, which also matches "Doha, Qatar" locations
    return hit ? jobsHref({ country: hit.value }) : jobsHref({ q: COUNTRY_INFO[k].en });
  };
  return (
    <section className="relative overflow-hidden bg-t-dark text-t-dark-fg">
      {h.image ? (
        // the LCP image: fetched first (fetchpriority=high)
        <Img src={h.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" priority />
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-t from-t-dark via-t-dark/70 to-t-dark/30" aria-hidden="true" />
      {/* Text over the photo, measured per pixel on the skyline (390 + 1440, EN + UR): the gold eyebrow was 2.8:1
          (12px, needs 4.5) and the gold h1 2.8-3.0:1 (needs 3). A brighter photo only lowered both, so the photo
          keeps its green duotone; the eyebrow is light (5.1:1+) and the headline a lighter gold (3.3:1+), with a soft
          shadow for brighter photos an owner may upload. The gold rule and the gold buttons keep the gold accent. */}
      <Container className="relative py-24 text-center lg:py-36">
        {t(h.eyebrow, lang) ? <p className="text-xs font-bold uppercase tracking-[0.35em] text-t-dark-fg/90 rtl:text-sm rtl:tracking-normal">{t(h.eyebrow, lang)}</p> : null}
        <GoldRule className="mx-auto mt-4 max-w-xs" />
        {/* text-balance: the Urdu title left "نوکریاں" alone on its last line at 390 */}
        <h1 className="font-heading mx-auto mt-6 max-w-4xl text-balance text-4xl font-bold leading-[1.15] text-[color-mix(in_srgb,var(--t-accent)_80%,white)] [text-shadow:0_1px_18px_rgb(0_0_0/0.35)] sm:text-5xl lg:text-6xl rtl:leading-[2] rtl:lg:text-5xl">{t(h.title, lang)}</h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-t-dark-fg/80">{t(h.subtitle, lang)}</p>
        {/* Phones: the two CTAs did not fit one row (361px in 358px at 390) and stacked at different widths; they
            now stack as one equal-width column (the shared outline button is as tall as the filled one). */}
        <div className="mt-8 flex flex-wrap justify-center gap-3 max-sm:mx-auto max-sm:max-w-xs max-sm:flex-col">
          <CtaButton value={h.primaryCta} ctx={ctx} className="t-btn t-btn-accent" icon={<ArrowRight className="size-4 rtl:rotate-180" />} />
          <CtaButton value={h.secondaryCta} ctx={ctx} className="t-btn t-btn-outline text-t-accent" />
        </div>
        <ul className="mt-12 flex flex-wrap justify-center gap-3" aria-label={t(COUNTRIES_LABEL, lang)}>
          {HERO_COUNTRIES.map((k) => (
            <li key={k}>
              <Link href={chipHref(k)} className="inline-flex items-center gap-2 rounded-[var(--t-radius)] border border-t-accent/40 bg-t-dark-fg/5 px-4 py-2 text-sm font-semibold backdrop-blur transition hover:border-t-accent hover:bg-t-accent hover:text-t-accent-fg">
                <Flag code={k} /> {t(COUNTRY_INFO[k], lang)}
              </Link>
            </li>
          ))}
        </ul>
        {badges.length ? (
          <ul className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm text-t-dark-fg/80">
            {badges.map((b, i) => (
              // <bdi>: keeps "10,000+ placed" in order in Urdu (it rendered as "placed +10,000")
              <li key={i} className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:text-t-accent">
                <Icon name={b.icon} /> <bdi>{badgeLabel(b.text, lang)}</bdi>
              </li>
            ))}
          </ul>
        ) : null}
      </Container>
    </section>
  );
}

/* ---------- Signature: featured jobs grouped by country ---------- */
async function JobsByCountry({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredJobsSection);
  if (!d) return null;
  const jobs = await getFeaturedJobs(ctx.tenant.id, d.count || 6);
  if (!jobs.length) return null;
  // Group by canonical country so "UAE" and "United Arab Emirates" jobs share one heading.
  const groups = new Map<string, { value: string; code?: CountryKey; list: typeof jobs }>();
  for (const j of jobs) {
    const value = j.country || "Pakistan";
    const code = countryKey(value);
    const k = code ?? value.trim().toLowerCase();
    const g = groups.get(k);
    if (g) g.list.push(j);
    else groups.set(k, { value, code, list: [j] });
  }
  // Gulf-first agency: Gulf groups lead (Saudi, UAE, Qatar, Oman, Kuwait, Bahrain), other countries follow and
  // Pakistan comes last (it led the section before, only because its jobs were posted first).
  const rank = (code?: CountryKey) => (code === "pk" ? 99 : code ? (Object.keys(COUNTRY_INFO) as CountryKey[]).indexOf(code) : 50);
  const ordered = Array.from(groups.entries()).sort(([, a], [, b]) => rank(a.code) - rank(b.code));
  return (
    <section id="jobs" className="bg-t-bg py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        {/* Groups are packed: a group spans as many columns as it has jobs (capped by the breakpoint's columns),
            so single-job countries sit side by side instead of each leaving 2/3 of a row empty.
            `grid-flow-dense` back-fills a gap left by a 2-job group with a following 1-job group. */}
        <div className="grid gap-x-4 gap-y-12 md:grid-flow-dense md:grid-cols-2 xl:grid-cols-3">
          {ordered.map(([k, { value, code, list }]) => (
            <div key={k} className={cn("flex min-w-0 flex-col", list.length >= 3 ? "md:col-span-2 xl:col-span-3" : list.length === 2 && "md:col-span-2")}>
              {/* Narrow phones: the name was cut to "Saudi Ara…" (EN, 320px) and "متحدہ عرب ا…" (UR, 320-360px).
                  Below 390px the heading is 18px and the gold hairline may shrink to nothing; a name that still
                  does not fit wraps instead of being truncated. */}
              <div className="mb-5 flex items-center gap-3 sm:gap-4">
                <h3 className="font-heading flex min-w-0 items-center gap-2 text-xl font-bold text-t-secondary max-[389px]:text-lg">
                  {code ? <Flag code={code} className="h-4 w-6" /> : <Globe className="size-5 shrink-0 text-t-accent" aria-hidden="true" />}
                  {/* the data keeps short forms like "UAE"; in Urdu show the Urdu country name */}
                  <span className="min-w-0 text-balance [overflow-wrap:anywhere]">{code && ctx.lang === "ur" ? COUNTRY_INFO[code].ur : jobCountryLabel(value, ctx.lang)}</span>
                  {/* body face: Cinzel's "1" reads as a Roman "I" ("UAE I") */}
                  <span className="font-body shrink-0 rounded-[var(--t-radius)] bg-t-accent px-2 py-0.5 text-xs tabular-nums text-t-accent-fg">{list.length}</span>
                </h3>
                <div className="h-px min-w-0 flex-1 bg-t-accent/50 sm:min-w-6" aria-hidden="true" />
                <Link href={jobsHref({ country: value })} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-t-primary hover:underline">
                  {t(VIEW_ALL, ctx.lang)} <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </div>
              <div className={cn("grid flex-1 gap-4", list.length >= 3 ? "md:grid-cols-2 xl:grid-cols-3" : list.length === 2 && "md:grid-cols-2")}>
                {list.map((job) => (
                  // The group heading already names the country (with its flag), so the card's own country tag (the
                  // last tag, shown for any country but Pakistan) is hidden here: it was said twice per card.
                  <JobCard
                    key={job.id}
                    job={job}
                    ctx={ctx}
                    className={cn("border-t-accent/30 hover:border-t-accent", job.country && job.country !== "Pakistan" && "[&>div:first-child>span:last-child]:hidden")}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary" />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Signature: gold-numbered process ---------- */
function GoldProcess({ ctx }: TemplatePageProps) {
  const d = section(ctx, processSection);
  if (!d || !d.steps.length) return null;
  return (
    <section id="process" className="bg-t-dark py-16 text-t-dark-fg sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} light />
        <ol className="grid gap-px overflow-hidden border border-t-accent/30 bg-t-accent/30 sm:grid-cols-2 lg:grid-cols-4">
          {d.steps.map((s, i) => (
            <li key={i} className="bg-t-dark p-8">
              <span className="font-heading block text-5xl font-bold leading-none text-t-accent">{String(i + 1).padStart(2, "0")}</span>
              <GoldRule className="my-5" />
              <h3 className="font-heading flex items-center gap-2 text-lg font-bold">
                <Icon name={s.icon} className="size-5 text-t-accent" /> {t(s.title, ctx.lang)}
              </h3>
              <p className="mt-2 text-sm leading-6 text-t-dark-fg/70">{t(s.text, ctx.lang)}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

function Industries({ ctx }: TemplatePageProps) {
  const d = section(ctx, industriesSection);
  if (!d || !d.items.length) return null;
  return (
    <section id="industries" className="bg-t-muted py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={d.eyebrow} title={d.title} lang={ctx.lang} />
        <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {d.items.map((it, i) => (
            <li key={i} className="border-b border-t-accent/40">
              <SmartLink href={it.href || "/jobs"} ctx={ctx} className="group flex items-center gap-4 py-5">
                <span className="flex size-11 shrink-0 items-center justify-center border border-t-accent/50 text-t-primary transition group-hover:bg-t-accent group-hover:text-t-accent-fg [&_svg]:size-5">
                  <Icon name={it.icon} />
                </span>
                <span className="font-heading flex-1 text-base font-bold">{t(it.title, ctx.lang)}</span>
                {/* hover-only reveal; touch screens (no hover) and keyboard focus always show the arrow */}
                <ArrowRight className="size-4 text-t-accent opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100 rtl:rotate-180 [@media(hover:none)]:opacity-100" aria-hidden="true" />
              </SmartLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function EmployersCta({ ctx }: TemplatePageProps) {
  const d = section(ctx, employersCtaSection);
  if (!d) return null;
  return (
    <section id="employers" className="bg-t-bg py-12 sm:py-16">
      <Container>
        <div className="grid items-stretch border border-t-accent lg:grid-cols-[1fr_1.1fr]">
          {/* The photo fills a sized box (3:2 when stacked, the text column's height from lg), so it cannot shift the
              layout while loading. `sizes`: the stacked box is the container minus the 2px border; from lg it is the
              1fr of `1fr_1.1fr` (578px in the 1280px container), so phones and tablets no longer load the 1200px file. */}
          <div className="relative aspect-[3/2] min-h-56 lg:aspect-auto">
            <Img
              src={d.image}
              alt=""
              sizes="(min-width: 1280px) 578px, (min-width: 1024px) calc((100vw - 66px) / 2.1), (min-width: 640px) calc(100vw - 50px), calc(100vw - 34px)"
              className="absolute inset-0 h-full w-full object-cover"
              fallback={<Globe className="size-14 opacity-30" aria-hidden="true" />}
            />
          </div>
          <div className="bg-t-secondary p-8 text-t-secondary-fg sm:p-12">
            <h2 className="font-heading text-3xl font-bold text-t-accent rtl:text-2xl rtl:leading-[2] sm:rtl:text-3xl">{t(d.title, ctx.lang)}</h2>
            <GoldRule className="my-5 max-w-xs" />
            <p className="max-w-lg leading-7 opacity-85">{t(d.text, ctx.lang)}</p>
            <div className="mt-8">
              <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-accent" />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
async function Home({ ctx }: TemplatePageProps) {
  // 3 team members in 4 columns left an empty slot: 4 or 8 members use 4 columns, 2 use 2, otherwise 3
  const teamCount = (await getTeam(ctx.tenant.id, 8)).length;
  const teamCols: 2 | 3 | 4 = teamCount === 4 || teamCount === 8 ? 4 : teamCount === 2 ? 2 : 3;
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        stats: () => <StatsBlock ctx={ctx} variant="row" light className="bg-t-secondary" />,
        featuredJobs: () => <JobsByCountry ctx={ctx} />,
        industries: () => <Industries ctx={ctx} />,
        services: () => <ServicesBlock ctx={ctx} variant="icon" columns={3} />,
        process: () => <GoldProcess ctx={ctx} />,
        employersCta: () => <EmployersCta ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="split" className="bg-t-muted" />,
        team: () => <TeamBlock ctx={ctx} variant="circle" columns={teamCols} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="carousel" className="bg-t-muted" />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" />,
        cta: () => <CtaBlock ctx={ctx} variant="banner" />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" subjectOptions={CONTACT_SUBJECTS.map((s) => t(s, ctx.lang))} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
