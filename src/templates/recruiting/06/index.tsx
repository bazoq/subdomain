/**
 * recruiting-06 "Skyline Careers" (#706)
 * Dark premium executive search: black header with gold serif logo, typographic hero with a
 * gold rule and a single "Confidential enquiry" CTA, jobs as understated list rows,
 * prominent consultants (team) section. Square corners, generous margins, gold hairlines.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Lock } from "lucide-react";
import type { TemplateComponents, TemplateLayoutProps, TemplatePageProps } from "@/templates/types";
import { section } from "@/templates/types";
import { aboutSection, ctaSection, heroSection } from "@/templates/shared/sections";
import { employersCtaSection, featuredJobsSection, industriesSection } from "@/templates/shared/packs";
import { renderOrdered } from "@/templates/shared/render";
import { badgeLabel, Container, CtaButton, Icon, Img, SmartLink, WhatsAppFloat } from "@/templates/ui";
import { t, type LocalizedString } from "@/lib/i18n";
import {
  AboutBlock,
  AnnouncementBar,
  ContactBlock,
  FaqBlock,
  ProcessBlock,
  ServicesBlock,
  SiteFooter,
  SiteHeader,
  StatsBlock,
  TeamBlock,
  TestimonialsBlock,
} from "@/modules/shared/ui";
import { jobSalary, recruitingStrings as rs } from "@/modules/recruiting/ui";
import { jobPlaceLabel, SalaryRange } from "@/modules/recruiting/ui/job-card";
import { getFeaturedJobs } from "@/modules/recruiting/queries";
import { jobTypeLabel } from "@/modules/recruiting/helpers";

/* Letter-spacing is for Latin caps only: on Urdu Nastaliq it tore words apart ("آجروں کے  لیے"). */
const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <p className="flex items-center gap-4 text-xs font-semibold uppercase tracking-[0.35em] text-t-primary rtl:text-sm rtl:tracking-normal">
    <span className="h-px w-10 bg-t-primary" aria-hidden="true" /> {children}
  </p>
);

/* Employer CTA in the executive-search voice: "Request staff" read like a volume manpower agency. */
const HEADER_CTA: LocalizedString = { en: "Hire a leader", ur: "سینئر بھرتی کریں" };
const HERO_CTA: LocalizedString = { en: "Confidential enquiry", ur: "خفیہ رابطہ" };
const FOR_EMPLOYERS: LocalizedString = { en: "For employers", ur: "آجروں کے لیے" };

/* Header: the desktop CTA leaked onto phones (the unlayered .t-btn beats `hidden md:inline-flex`);
   the drawer keeps its own full-width CTA. */
const HEADER_CLS =
  "border-b border-t-border [&_.font-heading]:text-t-primary [&_nav_a]:tracking-wide rtl:[&_nav_a]:tracking-normal [&_nav_a]:whitespace-nowrap max-md:[&_.t-btn.hidden]:hidden! [&_.t-btn]:shrink-0 [&_.t-btn]:whitespace-nowrap";
/* A Latin brand name keeps the Playfair heading font in Urdu mode: the RTL rule switches .font-heading
   to Nastaliq, which has no Latin glyphs, so "Skyline Careers" fell back to a generic serif. */
const LATIN_BRAND_CLS = "rtl:[&>div>a_.font-heading]:[font-family:var(--t-font-heading)]!";
/* Same for the footer wordmark (it fell back to a generic serif in Urdu). */
const LATIN_FOOTER_BRAND_CLS = "rtl:[&_a>span.font-heading]:[font-family:var(--t-font-heading)]!";

/* Shared section blocks set bold h2/h3s; this template's own headings (job rows, industries) are medium-weight Playfair. */
const HEADINGS_CLS = "[&_h2]:font-medium [&_h3]:font-medium";

/* Inner pages (/jobs, job detail, /employers, /services …) are shared module pages. The recruiting module
   headings read `--t-heading-weight`; the /employers and /services headings (and the shared PageHero h1)
   hard-code font-bold, so page headings inside <main> are set to medium here as well. The same goes for
   non-heading Playfair text set bold there: the /employers step titles (600), the service-detail sidebar
   title (700), its price (800) and the "Other services" names (700). Regular-weight Playfair (the
   testimonial quote, the industry numbers) is left alone. */
const PAGE_WEIGHT_CLS =
  "[--t-heading-weight:500] [&_main_.font-heading:is(h1,h2,h3,.font-semibold,.font-bold,.font-extrabold)]:font-medium";

/* Inner-page hero (/services, /contact …): the shared PageHero "gradient" variant painted a solid mustard band
   with dark text, which broke the black-and-gold-hairline look. Here it is dark, closed by a gold hairline.
   (Class strings are written out in full so Tailwind's scanner picks them up.) */
const PAGE_HERO_CLS =
  "[&_main>section.bg-gradient-to-br]:bg-none! [&_main>section.bg-gradient-to-br]:bg-t-bg! [&_main>section.bg-gradient-to-br]:text-t-fg! [&_main>section.bg-gradient-to-br]:border-b [&_main>section.bg-gradient-to-br]:border-t-primary/40 [&_main>section.bg-gradient-to-br>.blur-3xl]:hidden";

/* Shared section eyebrows ("SERVICES", "TEAM" …) get the template's wide Latin tracking so they match its own
   Eyebrow; Urdu keeps normal tracking (shared RTL rule). */
const EYEBROW_CLS = "ltr:[&_.t-eyebrow]:tracking-[0.35em] [&_.t-eyebrow]:font-semibold";

/* Outline buttons on the shared pages ("Talk to us on WhatsApp", "Share on WhatsApp", the 404 "Contact us")
   were white-bordered; the hero's outline CTA is gold. The border is currentColor, so gold text is enough.
   (The hero's own outline CTA is excluded: this selector would beat its hover:text-t-primary-fg.) */
const OUTLINE_CLS = "[&_main_.t-btn-outline:not(.text-t-primary)]:text-t-primary";

/* Square corners everywhere: the service-detail step icons ("How a search works") and its "What's included" ticks
   are hard-coded `rounded-full` discs, the only round shapes left in <main> on this radius-none theme (the home
   ProcessBlock markers are already square). Status dots have no icon inside, so they stay round. */
const SQUARE_CLS = "[&_main_span.rounded-full:has(>svg)]:rounded-none";

/* Black-and-white photography on every page, not only the home sections: the /services cards, the service-detail
   hero and the consultant portraits on /team/… were in full colour (stock offices, a bright orange backdrop).
   As on the home team cards, a hovered card brings its colour back. */
const PHOTO_CLS = "[&_main_img]:grayscale [&_main_article.group:hover_img]:grayscale-0";

/* Stats row: the shared `divide-x` put a divider at the end of the first phone row (2-column wrap), and in
   RTL it dropped the divider between the first two items and drew one at the page edge. Borders are set
   per item instead. Values ("15 yrs", "250+") are Latin data: kept LTR in the Latin heading font in Urdu. */
const STATS_CLS =
  "border-y border-t-border bg-t-bg [&_dd]:font-medium [&_dl>*]:border-0! [&_dl>*]:border-t-border max-lg:[&_dl>*:nth-child(even)]:border-s! lg:[&_dl>*:not(:first-child)]:border-s! [&_dd]:whitespace-nowrap rtl:[&_dd]:[direction:ltr] rtl:[&_dd]:[font-family:var(--t-font-heading)]!";

/* Team (consultants): 3 members in the 2-column wide layout left an orphan card with an empty half row.
   Cards now wrap in centred rows. On phones the full-width 4:5 portraits were ~450px tall each; they are
   square there, anchored to the face. Portraits are black-and-white like every other photo on the page
   (a bright orange backdrop broke the monochrome look); colour returns on hover. */
const TEAM_CLS =
  "border-y border-t-border bg-t-muted py-20 lg:py-28 lg:[&>div>.grid]:flex lg:[&>div>.grid]:flex-wrap lg:[&>div>.grid]:justify-center lg:[&>div>.grid>*]:w-[calc(50%-0.75rem)] max-sm:[&_article_img]:aspect-square max-sm:[&_article_img]:object-top [&_article_img]:grayscale [&_article_img]:transition [&_article:hover_img]:grayscale-0";

/* Contact split: the map box stretched to the full column height, leaving a tall empty panel under the form. */
const CONTACT_CLS = "py-20 lg:py-28 lg:[&_div:has(>iframe)]:h-auto! lg:[&_div:has(>iframe)]:aspect-video!";

/* ---------- Layout ---------- */
function Layout({ ctx, children }: TemplateLayoutProps) {
  const latinBrand = !/[؀-ۿ]/.test(ctx.tenant.name);
  return (
    <div className={`flex min-h-screen flex-col overflow-x-clip bg-t-bg text-t-fg ${PAGE_WEIGHT_CLS} ${PAGE_HERO_CLS} ${EYEBROW_CLS} ${OUTLINE_CLS} ${PHOTO_CLS} ${SQUARE_CLS}`}>
      <AnnouncementBar ctx={ctx} variant="dark" />
      <SiteHeader ctx={ctx} variant="dark" className={latinBrand ? `${HEADER_CLS} ${LATIN_BRAND_CLS}` : HEADER_CLS} cta={{ label: HEADER_CTA, href: "/employers" }} />
      <main id="main" className="flex-1">{children}</main>
      <div className="h-px w-full bg-t-primary/60" aria-hidden="true" />
      <SiteFooter ctx={ctx} variant="dark" className={latinBrand ? LATIN_FOOTER_BRAND_CLS : undefined} />
      <WhatsAppFloat ctx={ctx} />
    </div>
  );
}

/* ---------- Hero: typographic, gold rule, single CTA ---------- */
function Hero({ ctx }: TemplatePageProps) {
  const h = section(ctx, heroSection);
  if (!h) return null;
  const lang = ctx.lang;
  const ctaHref = h.primaryCta?.href || "/contact";
  /* The lock suits the confidential enquiry; a jobs link ("Browse jobs") gets an arrow instead. */
  const CtaIcon = ctaHref.startsWith("/jobs") ? ArrowUpRight : Lock;
  // skip badges emptied in the editor ({ en: "" } is truthy) so no lone icon renders
  const badges = (h.badges ?? []).filter((b) => badgeLabel(b.text, lang));
  return (
    <section className="relative bg-t-bg">
      <Container className="py-24 lg:py-40">
        <div className="mx-auto max-w-4xl">
          {t(h.eyebrow, lang) ? <Eyebrow>{t(h.eyebrow, lang)}</Eyebrow> : null}
          {/* text-balance: at 768 the title broke as "Senior talent, placed with / discretion" (a lone last word) */}
          <h1 className="font-heading mt-8 text-balance text-5xl font-medium leading-[1.05] tracking-tight rtl:leading-[1.45] sm:text-6xl lg:text-7xl xl:text-8xl">{t(h.title, lang)}</h1>
          <div className="mt-10 h-px w-32 bg-t-primary" aria-hidden="true" />
          <p className="mt-8 max-w-2xl text-lg leading-8 text-t-muted-fg rtl:leading-10 lg:text-xl">{t(h.subtitle, lang)}</p>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <SmartLink href={ctaHref} ctx={ctx} className="t-btn t-btn-outline whitespace-nowrap border-t-primary px-8! py-4! text-t-primary hover:bg-t-primary hover:text-t-primary-fg">
              <CtaIcon className={CtaIcon === Lock ? "size-4" : "size-4 rtl:-scale-x-100"} aria-hidden="true" /> {t(h.primaryCta?.label, lang) || t(HERO_CTA, lang)}
            </SmartLink>
            {badges.length ? (
              <ul className="flex flex-wrap gap-6 text-sm text-t-muted-fg">
                {badges.map((b, i) => (
                  <li key={i} className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:text-t-primary">
                    <Icon name={b.icon} aria-hidden="true" />
                    {/* <bdi>: Urdu showed "placed +10,000" */}
                    <bdi>{badgeLabel(b.text, lang)}</bdi>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </Container>
      {/* object-[50%_25%]: the centred crop of this wide strip cut the seeded interview photo through the eyes
          (1440: only nose and chin left); people photos keep their heads in the upper third */}
      {h.image ? <Img src={h.image} loading="eager" fetchPriority="high" alt="" className="h-72 w-full object-cover object-[50%_25%] opacity-60 grayscale lg:h-96" /> : null}
    </section>
  );
}

/* ---------- Signature: jobs as understated list rows ---------- */
async function JobRows({ ctx }: TemplatePageProps) {
  const d = section(ctx, featuredJobsSection);
  if (!d) return null;
  const jobs = await getFeaturedJobs(ctx.tenant.id, d.count || 6);
  if (!jobs.length) return null;
  const lang = ctx.lang;
  return (
    <section id="jobs" className="py-20 lg:py-28">
      <Container>
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            {t(d.eyebrow, lang) ? <Eyebrow>{t(d.eyebrow, lang)}</Eyebrow> : null}
            <h2 className="font-heading mt-4 text-4xl font-medium tracking-tight rtl:mt-6 rtl:leading-[1.7] sm:text-5xl">{t(d.title, lang)}</h2>
          </div>
          <CtaButton value={d.cta} ctx={ctx} className="text-sm font-semibold uppercase tracking-[0.2em] text-t-primary hover:underline rtl:tracking-normal" />
        </div>
        <ul className="border-t border-t-primary/40">
          {jobs.map((job) => (
            <li key={job.id} className="border-b border-t-border">
              <Link href={`/jobs/${job.slug}`} className="group grid items-center gap-2 py-6 transition hover:bg-t-muted sm:grid-cols-[1fr_auto_auto] sm:gap-8 sm:px-4">
                <div>
                  <h3 className="font-heading text-xl font-medium group-hover:text-t-primary sm:text-2xl">{t(job.title as LocalizedString, lang)}</h3>
                  {/* <bdi>: in Urdu "ibex." showed as ".ibex" and the Latin parts were reordered. The space before each
                      "·" is a no-break space, so a wrapped line ends with the dot instead of starting with it
                      (390px Urdu: "· بیرون ملک" on its own line). */}
                  <p className="mt-1 text-sm text-t-muted-fg">
                    {job.company ? (
                      <>
                        <bdi>{job.company}</bdi>
                        {" · "}
                      </>
                    ) : null}
                    {/* place in the page language: Urdu showed "Karachi", "Dubai, UAE" in English */}
                    <bdi>{jobPlaceLabel(job, lang)}</bdi>
                    {" · "}
                    {jobTypeLabel(job.type, lang)}
                  </p>
                </div>
                {/* SalaryRange breaks only at the dash, never inside an amount; Urdu ranges are an RTL run (as on /jobs) */}
                <span className="text-sm text-t-muted-fg sm:text-end">
                  <bdi dir={lang === "ur" ? "rtl" : undefined}>
                    <SalaryRange value={jobSalary(job, lang) ?? t(rs.salaryNegotiable, lang)} />
                  </bdi>
                </span>
                {/* hidden on phones: in the 1-column grid it only added an empty row */}
                <ArrowUpRight className="hidden size-5 text-t-primary opacity-0 sm:block transition group-hover:opacity-100 rtl:-scale-x-100" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function Industries({ ctx }: TemplatePageProps) {
  const d = section(ctx, industriesSection);
  if (!d || !d.items.length) return null;
  return (
    <section id="industries" className="border-y border-t-border bg-t-muted py-20 lg:py-28">
      <Container>
        {t(d.eyebrow, ctx.lang) ? <Eyebrow>{t(d.eyebrow, ctx.lang)}</Eyebrow> : null}
        {/* Nastaliq runs wider: at max-w-2xl the Urdu title left a lone last word ("ہیں"); its tall letters touched the eyebrow at mt-4 */}
        <h2 className="font-heading mt-4 max-w-2xl text-4xl font-medium tracking-tight rtl:mt-6 rtl:max-w-4xl rtl:leading-[1.7] sm:text-5xl">{t(d.title, ctx.lang)}</h2>
        <ol className="mt-12 grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
          {d.items.map((it, i) => (
            <li key={i} className="border-t border-t-primary/30">
              <SmartLink href={it.href || "/jobs"} ctx={ctx} className="group flex items-baseline gap-4 py-5">
                <span className="font-heading text-sm text-t-primary">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-heading text-xl font-medium transition group-hover:text-t-primary">{t(it.title, ctx.lang)}</span>
              </SmartLink>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

/* Unsplash URLs of one photo differ only in their size params (?w=…): compare the photo itself. */
const samePhoto = (a?: string, b?: string) => Boolean(a && b && a.split("?")[0] === b.split("?")[0]);

function EmployersCta({ ctx }: TemplatePageProps) {
  const d = section(ctx, employersCtaSection);
  if (!d) return null;
  /* The demo seed gave this box the About photo too (the same picture twice, one section apart). When the About
     section shows that photo, the box drops it and becomes a full-width typographic band. Without a photo it
     used to keep an empty grey half-panel. */
  const about = section(ctx, aboutSection);
  const image = d.image && !samePhoto(d.image, about?.image) ? d.image : "";
  const copy = (
    <>
      <Eyebrow>{t(FOR_EMPLOYERS, ctx.lang)}</Eyebrow>
      <h2 className="font-heading mt-6 text-3xl font-medium rtl:leading-[1.7] sm:text-4xl">{t(d.title, ctx.lang)}</h2>
      <p className="mt-6 max-w-lg rtl:mt-8 rtl:leading-10 leading-8 text-t-muted-fg">{t(d.text, ctx.lang)}</p>
    </>
  );
  const button = <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary whitespace-nowrap px-8!" />;
  return (
    <section id="employers" className="py-20 lg:py-28">
      <Container>
        {image ? (
          <div className="grid border border-t-primary lg:grid-cols-2">
            <div className="p-7 sm:p-10 lg:p-16">
              {copy}
              <div className="mt-10">{button}</div>
            </div>
            <Img src={image} alt="" className="min-h-64 w-full object-cover grayscale lg:h-full" />
          </div>
        ) : (
          <div className="flex flex-col gap-10 border border-t-primary p-7 sm:p-10 lg:flex-row lg:items-end lg:justify-between lg:p-16">
            <div className="max-w-2xl">{copy}</div>
            <div className="shrink-0">{button}</div>
          </div>
        )}
      </Container>
    </section>
  );
}

function QuietCta({ ctx }: TemplatePageProps) {
  const d = section(ctx, ctaSection);
  if (!d) return null;
  const title = t(d.title, ctx.lang);
  if (!title) return null;
  return (
    <section id="cta" className="border-y border-t-primary/60 bg-t-dark py-20 text-center text-t-dark-fg">
      <Container>
        <h2 className="font-heading mx-auto max-w-3xl text-3xl font-medium rtl:leading-[1.7] sm:text-5xl">{title}</h2>
        {t(d.text, ctx.lang) ? <p className="mx-auto mt-6 max-w-xl text-t-dark-fg/70">{t(d.text, ctx.lang)}</p> : null}
        <div className="mt-10">
          <CtaButton value={d.cta} ctx={ctx} className="t-btn t-btn-primary whitespace-nowrap px-8!" />
        </div>
      </Container>
    </section>
  );
}

/* ---------- Home ---------- */
function Home({ ctx }: TemplatePageProps) {
  return (
    <>
      <Hero ctx={ctx} />
      {renderOrdered(ctx, {
        stats: () => <StatsBlock ctx={ctx} variant="row" className={STATS_CLS} />,
        featuredJobs: () => <JobRows ctx={ctx} />,
        industries: () => <Industries ctx={ctx} />,
        /* the list variant sets service names as bold span.font-heading, not h3 */
        services: () => <ServicesBlock ctx={ctx} variant="list" className={`py-20 lg:py-28 ${HEADINGS_CLS} [&_a_.font-heading]:font-medium`} />,
        process: () => <ProcessBlock ctx={ctx} variant="timeline" className={`border-y border-t-border bg-t-muted py-20 lg:py-28 ${HEADINGS_CLS}`} />,
        employersCta: () => <EmployersCta ctx={ctx} />,
        about: () => <AboutBlock ctx={ctx} variant="split" className={`py-20 lg:py-28 [&_img]:grayscale [&_img]:rounded-none ${HEADINGS_CLS}`} />,
        team: () => <TeamBlock ctx={ctx} variant="wide" take={6} className={`${TEAM_CLS} ${HEADINGS_CLS}`} />,
        testimonials: () => <TestimonialsBlock ctx={ctx} variant="single" className={`py-20 lg:py-28 ${HEADINGS_CLS}`} />,
        faq: () => <FaqBlock ctx={ctx} variant="accordion" className={`border-t border-t-border py-20 lg:py-28 ${HEADINGS_CLS}`} />,
        cta: () => <QuietCta ctx={ctx} />,
        contact: () => <ContactBlock ctx={ctx} layout="split" formKey="contact" className={`${CONTACT_CLS} ${HEADINGS_CLS}`} />,
      })}
    </>
  );
}

export const components: TemplateComponents = { Layout, Home };
