import type { Metadata } from "next";
import { getSiteContext, requireTenant } from "@/server/site";
import { customSeoText, describeTenant, tenantPageMetadata } from "@/server/site-seo";
import { loadTemplateComponents } from "@/templates/registry";
import { aboutSection, heroSection } from "@/templates/shared/sections";
import { t, type Lang, type LocalizedString } from "@/lib/i18n";

type Text = string | LocalizedString | null | undefined;

/**
 * Home "SEO" section text in `lang`. A localized value uses its own language (no Urdu → the localized default
 * applies on Urdu pages); a plain string is one text for both languages, so on Urdu pages it counts only when
 * written in Urdu script (same rule as Settings › SEO).
 */
function seoText(value: Text, lang: Lang): string | undefined {
  if (value == null) return undefined;
  if (typeof value === "string") return customSeoText(value, lang);
  return customSeoText(lang === "ur" ? value.ur || "" : value.en, lang);
}

/** Section copy in `lang`, unless it is still the shared section default (placeholder text is not a description). */
function ownCopy(value: Text, placeholder: LocalizedString, lang: Lang): string | undefined {
  const v = t(value, lang).trim();
  if (!v || v === t(placeholder, lang).trim() || v === placeholder.en.trim()) return undefined;
  return v;
}

/** First sentence(s) of the about text (markup stripped), at most ~200 characters. */
function lead(text: string | undefined): string | undefined {
  const plain = text
    ?.replace(/<[^>]*>/g, " ")
    .replace(/[*_#>`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!plain) return undefined;
  const first = plain.match(/^.{20,200}?[.!?۔؟](?=\s|$)/u)?.[0];
  return first ?? (plain.length <= 200 ? plain : undefined);
}

/**
 * Home page metadata: the template's "Home page SEO" section first, then Settings › SEO (via `describeTenant`), then
 * a description built from the hero sub-headline or the about text. Share image: Settings › SEO, else the hero image,
 * else the logo, so every site has an og:image.
 */
export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  const lang = ctx.lang;
  const seo = ctx.sections.seo?.data as { title?: Text; description?: Text } | undefined;
  const hero = ctx.sections.hero?.data as { image?: string; slides?: string[]; subtitle?: Text } | undefined;
  const about = ctx.sections.about?.enabled ? (ctx.sections.about.data as { body?: Text } | undefined) : undefined;
  const intro = ownCopy(hero?.subtitle, heroSection.defaults.subtitle as LocalizedString, lang) ?? lead(ownCopy(about?.body, aboutSection.defaults.body as LocalizedString, lang));
  return tenantPageMetadata(tc, lang, {
    title: seoText(seo?.title, lang),
    // The home title from the SEO section is a complete title (the admin writes it with the business name).
    absoluteTitle: true,
    description: seoText(seo?.description, lang) || describeTenant(tc, lang, intro),
    path: "/",
    siteImage: hero?.image || hero?.slides?.[0] || null,
  });
}

export default async function HomePage() {
  const ctx = await getSiteContext();
  const { Home } = await loadTemplateComponents(ctx.template.id);
  return <Home ctx={ctx} />;
}
