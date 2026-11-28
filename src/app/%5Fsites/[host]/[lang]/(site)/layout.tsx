import { getSiteContext, requireTenant, siteContentVisible, siteLang } from "@/server/site";
import { localBusinessJsonLd, webSiteJsonLd } from "@/server/site-seo";
import { loadTemplateComponents } from "@/templates/registry";
import { SkipLink } from "@/templates/ui";
import { SuspendedSite } from "@/components/site/suspended";
import { ComingSoon } from "@/components/site/coming-soon";
import { PreviewBanner } from "@/components/site/preview-banner";
import { JsonLd } from "@/components/site/json-ld";

/**
 * Public site shell for a tenant host.
 *  - SUSPENDED → neutral "temporarily unavailable" page (no template, no contact details).
 *  - DRAFT     → "coming soon" for visitors; tenant staff who opened the site through the admin's preview link
 *                (Next.js Draft Mode, see admin/preview/route.ts) see the real site with a preview banner.
 *  - otherwise → the template's Layout, preceded by the skip link and the business JSON-LD.
 * Both status pages are also `noindex` via the root layout metadata (see `tenantMetadata`).
 *
 * This layout is part of an ISR-cached page, so it reads no cookies in the normal path. Only in Draft Mode —
 * which bypasses every cache for that browser alone — is the staff session checked (`siteContentVisible`).
 * The pages use the same gate through `getSiteContext()`, so a hidden site's content is never rendered at all.
 */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const tc = await requireTenant();
  const lang = await siteLang();

  if (tc.tenant.status === "SUSPENDED") return <SuspendedSite name={tc.tenant.name} lang={lang} />;
  if (!(await siteContentVisible())) return <ComingSoon name={tc.tenant.name} lang={lang} phone={tc.settings.contact.phone} whatsapp={tc.settings.contact.whatsapp} />;
  const preview = tc.tenant.status === "DRAFT";

  const ctx = await getSiteContext();
  const { Layout } = await loadTemplateComponents(ctx.template.id);
  const heroImage = (ctx.sections.hero?.data as { image?: string } | undefined)?.image;

  return (
    <>
      <SkipLink lang={ctx.lang} />
      {preview ? <PreviewBanner lang={ctx.lang} /> : null}
      <JsonLd data={[localBusinessJsonLd(tc, { lang: ctx.lang, image: heroImage }), webSiteJsonLd(tc)]} />
      <Layout ctx={ctx}>{children}</Layout>
    </>
  );
}
