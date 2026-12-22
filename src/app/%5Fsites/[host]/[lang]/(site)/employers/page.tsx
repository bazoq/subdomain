import type { Metadata } from "next";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { requireModulePage } from "@/modules/shared/module-gate";
import { Container, Icon } from "@/templates/ui";
import type { SiteContext } from "@/templates/types";
import { employersCtaSection } from "@/templates/shared/packs";
import { ls, t, ui, type LocalizedString } from "@/lib/i18n";
import { whatsappLink } from "@/lib/utils";
import { EmployerRequestForm, recruitingStrings as rs } from "@/modules/recruiting/ui";
import { PageHero } from "@/modules/shared/ui/page-hero";

export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  requireModulePage(ctx, "recruiting");
  return tenantPageMetadata(tc, ctx.lang, {
    title: t(employersCopy(ctx).pageTitle, ctx.lang),
    description:
      ctx.lang === "ur"
        ? `${ctx.tenant.name} کے ذریعے بھرتی کریں۔ اپنی ضرورت بھیجیں اور ہم جانچے گئے امیدواروں کی فہرست دیں گے۔`
        : `Hire through ${ctx.tenant.name}. Send us your requirement and we will share a shortlist of screened candidates.`,
    path: "/employers",
  });
}

interface Step {
  icon?: string;
  title: LocalizedString;
  text: LocalizedString;
}

/** Employer-side steps that fit every recruiting agency (local or overseas, blue- or white-collar). */
const DEFAULT_STEPS: Step[] = [
  { icon: "ClipboardList", title: ls("Share your requirement", "اپنی ضرورت بتائیں"), text: ls("Tell us the roles, headcount, location and salary range.", "عہدے، تعداد، مقام اور تنخواہ کی حد بتائیں۔") },
  { icon: "UserSearch", title: ls("We shortlist candidates", "ہم امیدوار منتخب کرتے ہیں"), text: ls("Screened, interviewed candidates who match your brief.", "آپ کی ضرورت کے مطابق جانچے اور انٹرویو کیے گئے امیدوار۔") },
  { icon: "CalendarCheck", title: ls("Interviews & selection", "انٹرویو اور انتخاب"), text: ls("We arrange the interviews and help with the offer and paperwork.", "ہم انٹرویو طے کرتے ہیں اور آفر اور کاغذی کارروائی میں مدد کرتے ہیں۔") },
  { icon: "Handshake", title: ls("Joining & follow-up", "جوائننگ اور فالو اپ"), text: ls("We stay in touch after your new staff join.", "نئے عملے کی جوائننگ کے بعد بھی ہم رابطے میں رہتے ہیں۔") },
];

/**
 * /employers copy from the template's employersCta section (catalog overrides or the tenant's own edits), so an IT,
 * hospital, executive-search or Gulf-manpower agency each reads right: `pageIntro`, `steps` ({icon,title,text}[]),
 * `positionsExample`, `locationExample`. The band's `text` is the intro unless it is still the pack default
 * (labour-export wording: "medical and document processing … visa"). The h1 and the form heading default to neutral
 * copy ("Hire through us", "Send your requirement"); the section's `pageTitle` / `formTitle` override them when
 * filled in (blank by default in packs.ts employersCtaSection).
 */
function employersCopy(ctx: SiteContext) {
  const d = (ctx.sections.employersCta?.data ?? {}) as Record<string, unknown>;
  const loc = (v: unknown): LocalizedString | null => (v && typeof v === "object" && typeof (v as LocalizedString).en === "string" && (v as LocalizedString).en.trim() ? (v as LocalizedString) : null);
  const text = loc(d.text);
  const bandText = text && text.en !== employersCtaSection.defaults.text.en ? text : null;
  const steps = Array.isArray(d.steps) ? (d.steps as Step[]).filter((s) => loc(s?.title)) : [];
  return {
    pageTitle: loc(d.pageTitle) ?? rs.employerTitle,
    formTitle: loc(d.formTitle) ?? rs.employerFormTitle,
    intro: loc(d.pageIntro) ?? bandText,
    steps: steps.length ? steps : DEFAULT_STEPS,
    positionsExample: loc(d.positionsExample),
    locationExample: loc(d.locationExample),
  };
}

export default async function EmployersPage() {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  requireModulePage(ctx, "recruiting");
  const lang = ctx.lang;
  const wa = ctx.settings.contact.whatsapp || ctx.settings.contact.phone;
  const copy = employersCopy(ctx);
  const replyNote = lang === "ur" ? "فارم بھریں اور ہماری ٹیم ایک کاروباری دن میں آپ سے رابطہ کرے گی۔" : "Send us your requirement and our team will get back within one working day.";
  const title = t(copy.pageTitle, lang);
  const intro = copy.intro
    ? `${t(copy.intro, lang)} ${replyNote}`
    : lang === "ur"
      ? `${ctx.tenant.name} پاکستان اور بیرونِ ملک کے آجروں کو ایک ماہر سے لے کر پوری ٹیم تک، موزوں عملہ تلاش کرنے میں مدد دیتا ہے۔ ${replyNote}`
      : `${ctx.tenant.name} helps employers in Pakistan and abroad hire the right people, from a single specialist to a full team. ${replyNote}`;
  const crumb = lang === "ur" ? "آجروں کے لیے" : "For employers";
  // the same PageHero band as /services and /contact (templates switch it with data-page-hero on their layout);
  // Urdu phones get a 26px h1 with a small inline inset: 30px Nastaliq overhung the 16px gutter at 390
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(tc, [{ name: t(ui.home, lang), path: "/" }, { name: crumb, path: "/employers" }], tc.host, lang)} />
      <PageHero
        ctx={ctx}
        title={title}
        subtitle={intro}
        breadcrumbs={[{ label: crumb }]}
        variant="gradient"
        className="rtl:[&_h1]:px-1 max-sm:rtl:[&_h1]:text-[1.625rem]"
      />
      <Container className="py-10 sm:py-14">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
          <div>
            <h2 className="font-heading text-xl font-bold">{lang === "ur" ? "بھرتی کیسے ہوتی ہے" : "How hiring works"}</h2>
            <ol className="mt-6 space-y-5">
              {copy.steps.map((s, i) => (
                <li key={i} className="flex gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--t-radius)] bg-t-primary/10 text-t-primary">
                    <Icon name={s.icon} fallback="CircleCheck" className="size-5" />
                  </span>
                  <div>
                    <p className="font-heading font-semibold">
                      {i + 1}. {t(s.title, lang)}
                    </p>
                    {s.text ? <p className="text-sm text-t-muted-fg rtl:leading-7">{t(s.text, lang)}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
            {wa ? (
              <a href={whatsappLink(wa, `Assalam o Alaikum ${ctx.tenant.name}, we need staff for our company.`)} target="_blank" rel="noreferrer" className="t-btn t-btn-outline mt-8 text-sm">
                {lang === "ur" ? "واٹس ایپ پر بات کریں" : "Talk to us on WhatsApp"}
              </a>
            ) : null}
          </div>
          <div className="t-card p-5 sm:p-8">
            <h2 className="font-heading text-xl font-bold">{t(copy.formTitle, lang)}</h2>
            <EmployerRequestForm
              ctx={{ lang: ctx.lang }}
              className="mt-5"
              positionsExample={copy.positionsExample ? t(copy.positionsExample, lang) : undefined}
              locationExample={copy.locationExample ? t(copy.locationExample, lang) : undefined}
            />
          </div>
        </div>
      </Container>
    </>
  );
}
