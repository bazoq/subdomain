import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Mail, MessageCircle, Phone } from "lucide-react";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { personJsonLd } from "@/modules/shared/jsonld";
import { Container, Img, RichText } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn, whatsappLink } from "@/lib/utils";
import { getTeam, getTeamMember } from "@/modules/shared/queries";
import { asSocials, localizedText, localizedTexts } from "@/modules/shared/content-types";
import { PageHero } from "@/modules/shared/ui/page-hero";
import { SocialLinks } from "@/modules/shared/ui/social-links";
import { TEAM_CARD_COMPACT, TEAM_GRID_ORPHAN, TeamCard, teamGridSizes, teamPageTitle } from "@/modules/shared/ui/team-block";
import { TimeRange } from "@/modules/shared/ui/hours-table";
import { ContactForm } from "@/modules/leads/ui/contact-form";
import { db } from "@/server/db";
import { memberWhatsappText, otherMembersHeading } from "./member-copy";

type Props = { params: Promise<{ slug: string }> };

const HONORIFIC = /^(adv|advocate|barrister|dr|mr|mrs|ms|miss|prof|engr|coach|sir|justice|hafiz|syed|mian|ch|chaudhry)\.?$/i;

/** First name for a friendly heading, skipping honorifics ("Adv. Ahmed Raza" → "Ahmed"); the full name when nothing is left. */
function firstName(name: string): string {
  const words = name.trim().split(/\s+/);
  return words.find((w) => !HONORIFIC.test(w)) ?? name;
}

/**
 * Related-members grid: columns follow the count, so 3 cards never sit in 4 columns. Phones get two smaller cards
 * per row: one full-width 4:5 portrait per row made the gym trainer page ~5,100px tall at 390. The odd last card
 * of 3 (two columns below lg) is centred at column width instead of sitting alone at the start edge.
 */
function othersGridClass(n: number): string {
  if (n === 1) return "grid max-w-sm grid-cols-2 gap-3 sm:grid-cols-1 sm:gap-6";
  if (n === 2) return "grid max-w-3xl grid-cols-2 gap-3 sm:gap-6";
  if (n === 3) return cn("grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3", TEAM_GRID_ORPHAN);
  return "grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4";
}

/** Photo `sizes` that match othersGridClass (TeamCard's default assumed one full-width card per phone row). */
function othersGridSizes(n: number): string {
  if (n === 1) return teamGridSizes("single-pair");
  if (n === 2) return teamGridSizes("pair");
  return teamGridSizes({ lg: n === 3 ? 3 : 4 });
}

/** ISR: rendered on its first visit per host + language, then cached (nothing at build time). */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [ctx, tc, { slug }] = await Promise.all([getSiteContext(), requireTenant(), params]);
  const m = await getTeamMember(ctx.tenant.id, slug);
  if (!m) return {};
  const role = t(m.role as LocalizedString, ctx.lang);
  const name = localizedText(m.name, ctx.lang);
  return tenantPageMetadata(tc, ctx.lang, {
    title: name,
    description: role ? (ctx.lang === "ur" ? `${name} — ${role}، ${ctx.tenant.name}۔` : `${name} — ${role}, ${ctx.tenant.name}.`) : undefined,
    path: `/team/${m.slug}`,
    image: m.imageUrl,
  });
}

export default async function TeamMemberPage({ params }: Props) {
  const [ctx, tc, { slug }] = await Promise.all([getSiteContext(), requireTenant(), params]);
  const m = await getTeamMember(ctx.tenant.id, slug);
  if (!m) notFound();
  const role = t(m.role as LocalizedString, ctx.lang);
  const name = localizedText(m.name, ctx.lang);
  const team = await getTeam(ctx.tenant.id, 5);
  const others = team.filter((x) => x.id !== m.id).slice(0, 4);
  const listLabel = teamPageTitle(ctx, team.length);
  const specialties = localizedTexts(m.specialties, ctx.lang);
  const isGym = ctx.category.key === "gym";
  const classes = isGym ? await db.classSchedule.findMany({ where: { tenantId: ctx.tenant.id, trainerId: m.id, isActive: true }, orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] }) : [];
  const days = ctx.lang === "ur" ? ["اتوار", "پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const wa = m.phone || ctx.settings.contact.whatsapp || ctx.settings.contact.phone;

  return (
    <>
      <JsonLd
        data={[
          personJsonLd(tc, m, ctx.lang),
          // item URLs in the page language (/ur/… on Urdu pages), like the other breadcrumb lists
          breadcrumbJsonLd(
            tc,
            [
              { name: t(ui.home, ctx.lang), path: "/" },
              { name: listLabel, path: "/team" },
              { name, path: `/team/${m.slug}` },
            ],
            tc.host,
            ctx.lang,
          ),
        ]}
      />
      <PageHero ctx={ctx} title={name} subtitle={role} variant="gradient" breadcrumbs={[{ label: listLabel, href: "/team" }, { label: name }]} />
      <section className="py-14 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-3">
          <aside className="space-y-6">
            {/* sm–lg: the aside is full width there, so the card turns sideways (13rem portrait beside the contact
                links) instead of a ~720×900px photo at 768 */}
            <div className="t-card overflow-hidden sm:max-lg:grid sm:max-lg:grid-cols-[13rem_1fr] sm:max-lg:items-center">
              {/* a third of the lg grid (gap-10), the 13rem column at sm–lg, full width on phones; 4:5 throughout */}
              <Img
                src={m.imageUrl ?? ""}
                alt={name}
                sizes="(min-width: 1280px) 379px, (min-width: 1024px) calc((100vw - 144px) / 3), (min-width: 640px) 208px, calc(100vw - 32px)"
                crop={4 / 5}
                className="aspect-[4/5] w-full object-cover"
              />
              <div className="space-y-3 p-5 text-sm sm:max-lg:p-6">
                {m.phone ? (
                  <a href={`tel:${m.phone}`} className="flex items-center gap-2 hover:text-t-primary" dir="ltr">
                    <Phone className="size-4 text-t-primary" /> {m.phone}
                  </a>
                ) : null}
                {m.email ? (
                  <a href={`mailto:${m.email}`} className="flex items-center gap-2 break-all hover:text-t-primary">
                    <Mail className="size-4 text-t-primary" /> {m.email}
                  </a>
                ) : null}
                <SocialLinks social={asSocials(m.socials)} size="sm" variant="outline" lang={ctx.lang} />
                {wa ? (
                  <a href={whatsappLink(wa, memberWhatsappText(name, ctx.tenant.name, ctx.lang))} target="_blank" rel="noreferrer" className="t-btn t-btn-primary w-full sm:max-lg:w-auto">
                    <MessageCircle className="size-4" /> {t(ui.whatsapp, ctx.lang)}
                  </a>
                ) : null}
              </div>
            </div>
          </aside>
          <div className="lg:col-span-2">
            {specialties.length ? (
              <ul className="mb-6 flex flex-wrap gap-2">
                {specialties.map((s) => (
                  // pill radius follows the theme (square on square-corner themes)
                  <li key={s} className="rounded-[calc(var(--t-radius,9999px)*1000)] bg-t-primary/10 px-3 py-1 text-sm font-medium text-t-primary">
                    {s}
                  </li>
                ))}
              </ul>
            ) : null}
            <RichText value={m.bio as LocalizedString} lang={ctx.lang} className="text-base leading-relaxed" />
            {classes.length ? (
              <div className="mt-10">
                <h2 className="font-heading text-xl font-bold">{ctx.lang === "ur" ? "کلاسز" : "Classes"}</h2>
                <ul className="t-card mt-4 divide-y divide-t-border overflow-hidden">
                  {classes.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                      <span className="font-semibold">{t(c.name as LocalizedString, ctx.lang)}</span>
                      <span className="shrink-0 text-t-muted-fg">
                        {/* 12-hour, like the timetable and opening hours (Urdu: "صبح 9:00 – صبح 10:00") */}
                        <bdi>{days[c.dayOfWeek]}</bdi> · <TimeRange open={c.startTime} close={c.endTime} lang={ctx.lang} />
                      </span>
                    </li>
                  ))}
                </ul>
                <Link href="/classes" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-t-primary hover:underline">
                  {ctx.lang === "ur" ? "پورا ٹائم ٹیبل دیکھیں" : "See the full timetable"} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </div>
            ) : null}
            <div className="mt-10 rounded-[var(--t-radius)] bg-t-muted p-6 sm:p-8">
              {/* law: the full display name ("Contact Adv. Ahmed Raza"); a first name alone read too informal for counsel */}
              <h2 className="font-heading text-xl font-bold">{ctx.lang === "ur" ? `${name} سے رابطہ کریں` : `Contact ${ctx.category.key === "law" ? name : firstName(name)}`}</h2>
              <ContactForm lang={ctx.lang} formKey="contact" subjectOptions={[ctx.lang === "ur" ? `${name} کے لیے` : `For ${name}`]} className="mt-5" />
            </div>
          </div>
        </Container>
      </section>
      {others.length ? (
        <section className="border-t border-t-border py-14">
          <Container>
            <h2 className="font-heading mb-6 text-2xl font-bold">{otherMembersHeading(listLabel, ctx.lang)}</h2>
            <div className={othersGridClass(others.length)}>
              {others.map((o) => (
                <TeamCard key={o.id} ctx={ctx} member={o} variant="card" showSpecialties={false} className={TEAM_CARD_COMPACT} sizes={othersGridSizes(others.length)} />
              ))}
            </div>
          </Container>
        </section>
      ) : null}
    </>
  );
}
