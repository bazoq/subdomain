import type { SiteContext } from "@/templates/types";
import type { TenantSettings } from "@/lib/tenant-settings";

/**
 * What a Client Component may receive from the site context.
 *
 * A Client Component's props are written into the page (RSC payload), so the whole `SiteContext` must never be passed
 * to one: it carries every store setting (incl. the owner's private order-alert email / WhatsApp in
 * `settings.notifications`) and the content of every section, on every page that renders the component.
 * Pass `{ lang: ctx.lang }` (`LangCtx`), or `headerCtx(ctx)` to a Client Component header.
 * tests/unit/client-boundaries.test.ts fails the build when template or page code passes `ctx` itself.
 */
export type LangCtx = Pick<SiteContext, "lang">;

/** Public header data: store name, nav, logo / colours, language switch, contact numbers and social links. */
export interface HeaderCtx {
  lang: SiteContext["lang"];
  nav: SiteContext["nav"];
  tenant: Pick<SiteContext["tenant"], "name">;
  settings: Pick<TenantSettings, "branding" | "languages" | "contact" | "social">;
}

export function headerCtx(ctx: SiteContext): HeaderCtx {
  const { branding, languages, contact, social } = ctx.settings;
  return { lang: ctx.lang, nav: ctx.nav, tenant: { name: ctx.tenant.name }, settings: { branding, languages, contact, social } };
}
