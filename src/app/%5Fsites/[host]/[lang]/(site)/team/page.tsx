import type { Metadata } from "next";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { Container } from "@/templates/ui";
import { t, ui, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getTeam } from "@/modules/shared/queries";
import { localizedText } from "@/modules/shared/content-types";
import { PageHero } from "@/modules/shared/ui/page-hero";
import { TEAM_CARD_COMPACT, TEAM_GRID_ORPHAN, TeamCard, teamGridSizes, teamPageTitle } from "@/modules/shared/ui/team-block";
import { PageCta } from "@/modules/shared/ui/template-slots";

/**
 * Columns follow the member count so the last row is never left with empty slots (3 agents in 4 columns did).
 * Phones get two compact cards per row (one full-width 4:5 card per row made the gym /team page ~2,900px tall at
 * 390); an odd last card is centred while the grid is two columns wide.
 */
function gridClass(variant: "wide" | "card", n: number) {
  if (variant === "wide") return n === 1 ? "mx-auto grid max-w-3xl gap-6" : "grid gap-6 lg:grid-cols-2";
  if (n === 1) return "mx-auto grid max-w-sm gap-6";
  if (n === 2) return "mx-auto grid max-w-3xl grid-cols-2 gap-3 sm:gap-6";
  if (n % 4 === 0) return "grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4";
  if (n % 3 === 0) return cn("grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3", TEAM_GRID_ORPHAN);
  return cn("grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4", TEAM_GRID_ORPHAN);
}

/** Photo `sizes` of the `card` grid above (TeamCard's default assumed one full-width card per phone row). */
function gridSizesFor(n: number): string {
  if (n === 1) return teamGridSizes("single");
  if (n === 2) return teamGridSizes("pair");
  if (n % 4 === 0) return teamGridSizes({ lg: 4 });
  if (n % 3 === 0) return teamGridSizes({ lg: 3 });
  return teamGridSizes({ lg: 3, xl: 4 });
}

export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  const rows = await getTeam(ctx.tenant.id, 100);
  const ur = ctx.lang === "ur";
  // A one-member team (a solo advocate) is described by that person, not as "the people behind …".
  const solo = rows.length === 1 ? rows[0] : null;
  const soloName = solo ? localizedText(solo.name, ctx.lang) : "";
  const soloRole = solo ? t(solo.role as LocalizedString, ctx.lang) : "";
  const description = solo
    ? ur
      ? `${ctx.tenant.name} میں ${soloName} سے ملیں${soloRole ? ` — ${soloRole}` : ""}۔`
      : `Meet ${soloName}${soloRole ? `, ${soloRole},` : ""} at ${ctx.tenant.name}.`
    : ur
      ? `${ctx.tenant.name} کی ٹیم سے ملیں۔`
      : `Meet the people behind ${ctx.tenant.name}.`;
  return tenantPageMetadata(tc, ctx.lang, { title: teamPageTitle(ctx, rows.length), description, path: "/team" });
}

export default async function TeamPage() {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  const rows = await getTeam(ctx.tenant.id, 100);
  const title = teamPageTitle(ctx, rows.length);
  const variant = ctx.category.key === "law" ? "wide" : "card";
  const ur = ctx.lang === "ur";
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(tc, [{ name: t(ui.home, ctx.lang), path: "/" }, { name: title, path: "/team" }], tc.host, ctx.lang)} />
      <PageHero ctx={ctx} title={title} breadcrumbs={[{ label: title }]} variant="gradient" />
      <section className="py-14 sm:py-20">
        <Container>
          {rows.length === 0 ? (
            <p className="t-card px-6 py-16 text-center text-t-muted-fg">{ur ? "ابھی کوئی ممبر شامل نہیں۔" : "No team members have been added yet."}</p>
          ) : (
            <>
              {/* The member names are h3 (TeamCard): without an h2 the outline jumped h1 → h3 (axe heading-order). */}
              <h2 className="sr-only">{rows.length === 1 ? (ur ? "پروفائل" : "Profile") : ur ? "ٹیم کے ارکان" : "Team members"}</h2>
              <div className={gridClass(variant, rows.length)}>
                {rows.map((m) => (
                  <TeamCard
                    key={m.id}
                    ctx={ctx}
                    member={m}
                    variant={variant}
                    className={variant === "card" && rows.length > 1 ? TEAM_CARD_COMPACT : undefined}
                    sizes={variant === "card" ? gridSizesFor(rows.length) : undefined}
                  />
                ))}
              </div>
            </>
          )}
        </Container>
      </section>
      <PageCta ctx={ctx} />
    </>
  );
}
