import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { getClasses } from "@/modules/gym/queries";
import { PageHero } from "@/modules/shared/ui/page-hero";
import { ClassTimetable } from "@/modules/gym/ui/class-timetable";
import { TeamBlock } from "@/modules/shared/ui/team-block";
import { PageCta } from "@/modules/shared/ui/template-slots";
import { gymVariant } from "@/modules/gym/ui/trial-form";

export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  return tenantPageMetadata(tc, ctx.lang, { title: t(ui.classes, ctx.lang), description: ctx.lang === "ur" ? `${ctx.tenant.name} کا ہفتہ وار کلاس ٹائم ٹیبل۔` : `Weekly class timetable at ${ctx.tenant.name}.`, path: "/classes" });
}

export default async function ClassesPage() {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  if (!ctx.category.modules.includes("gym")) notFound();
  const ur = ctx.lang === "ur";
  const title = t(ui.classes, ctx.lang);
  // same cached query as ClassTimetable (it renders nothing without classes)
  const hasClasses = (await getClasses(ctx.tenant.id)).length > 0;
  // The home team section's own heading ("Meet your teachers" on gym-03) when it has one. Fallback: a yoga studio
  // has teachers, not gym trainers.
  const teamSection = ctx.sections.team?.data as { title?: LocalizedString } | undefined;
  const teamHeading = t(teamSection?.title, ctx.lang)
    ? undefined
    : gymVariant(ctx) === "yoga"
      ? { eyebrow: ur ? "اساتذہ" : "Teachers", title: { en: "Meet our teachers", ur: "ہمارے اساتذہ" } }
      : { eyebrow: ur ? "کوچز" : "Coaches", title: { en: "Meet the trainers", ur: "ہمارے ٹرینرز" } };
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(tc, [{ name: t(ui.home, ctx.lang), path: "/" }, { name: title, path: "/classes" }], tc.host, ctx.lang)} />
      <PageHero ctx={ctx} title={title} subtitle={ur ? "ہفتہ وار ٹائم ٹیبل – دن منتخب کریں" : "Weekly timetable – pick a day to see what's on."} breadcrumbs={[{ label: title }]} variant="gradient" />
      {/* The timetable renders without a visible title here (the hero names the page) and its class cards are h3:
          a hidden h2 keeps the outline h1 → h2 → h3 (axe heading-order). */}
      {hasClasses ? <h2 className="sr-only">{ur ? "ہفتہ وار ٹائم ٹیبل" : "Weekly timetable"}</h2> : null}
      <ClassTimetable ctx={ctx} heading={{ eyebrow: undefined, title: undefined }} className="pt-10" />
      {/* no `heading`: TeamBlock then uses the team section's eyebrow/title/subtitle */}
      <TeamBlock ctx={ctx} variant="circle" columns={4} className="bg-t-muted" heading={teamHeading} />
      <PageCta ctx={ctx} />
    </>
  );
}
