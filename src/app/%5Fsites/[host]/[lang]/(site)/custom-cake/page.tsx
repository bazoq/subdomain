import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteContext, requireTenant } from "@/server/site";
import { breadcrumbJsonLd, tenantPageMetadata } from "@/server/site-seo";
import { JsonLd } from "@/components/site/json-ld";
import { requireModulePage } from "@/modules/shared/module-gate";
import { t, ui, type Lang } from "@/lib/i18n";
import { section, type SiteContext } from "@/templates/types";
import { customCakeSection } from "@/templates/shared/packs";
import { rs } from "@/modules/restaurant/strings";
import { toRestaurantCtx } from "@/modules/restaurant/types";
import { CustomCakeForm } from "@/modules/restaurant/ui/custom-cake-form";

const fallbackIntro = (lang: Lang) =>
  lang === "ur"
    ? "اپنے موقع کے لیے کیک ڈیزائن کروائیں۔ تفصیلات بھیجیں، ہم قیمت اور دستیابی کی تصدیق کے لیے رابطہ کریں گے۔ کم از کم 24 گھنٹے پہلے آرڈر کریں۔"
    : "Tell us about your occasion and we will call you to confirm the design, price and pickup time. Please order at least 24 hours in advance.";

const confirmNote = (lang: Lang) =>
  lang === "ur" ? "ہم ڈیزائن، قیمت اور وقت کی تصدیق کے لیے آپ کو کال کریں گے۔" : "We will call you to confirm the design, price and pickup time.";

/**
 * The notice period ("24 hours", "3 days"…) is the owner's copy in the home page's custom-cake section, so the page
 * reuses that text instead of a hard-coded figure that contradicted it. Falls back when the section is off or empty.
 */
function intro(ctx: SiteContext): string {
  const text = t(section(ctx, customCakeSection)?.text, ctx.lang).trim();
  return text ? `${text} ${confirmNote(ctx.lang)}` : fallbackIntro(ctx.lang);
}

/**
 * Page heading: a template that frames the flow differently (bakery-04 "Bulk orders for Eid, weddings & events") or an
 * owner who renamed the home custom-cake section gets that title; the stock section headline falls back to
 * "Custom cake request".
 */
function pageTitle(ctx: SiteContext): string {
  const title = section(ctx, customCakeSection)?.title;
  const custom = t(title, ctx.lang).trim();
  if (!custom || t(title, "en").trim() === t(customCakeSection.defaults.title, "en")) return t(rs.customCake, ctx.lang);
  return custom;
}

/** Bakeries only. `bakery` is a business category, not a module, so the gate is the restaurant module plus the category key. */
function requireBakery(ctx: SiteContext): void {
  requireModulePage(ctx, "restaurant");
  if (ctx.category.key !== "bakery") notFound();
}

export async function generateMetadata(): Promise<Metadata> {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  return tenantPageMetadata(tc, ctx.lang, { title: pageTitle(ctx), description: intro(ctx), path: "/custom-cake" });
}

export default async function CustomCakePage() {
  const [ctx, tc] = await Promise.all([getSiteContext(), requireTenant()]);
  requireBakery(ctx);
  const lang = ctx.lang;
  const title = pageTitle(ctx);
  return (
    <div className="t-container py-8 sm:py-12">
      <JsonLd data={breadcrumbJsonLd(tc, [{ name: t(ui.home, lang), path: "/" }, { name: title, path: "/custom-cake" }])} />
      <div className="mx-auto max-w-2xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 text-t-muted-fg">{intro(ctx)}</p>
        <CustomCakeForm ctx={toRestaurantCtx(ctx)} variant={section(ctx, customCakeSection)?.form === "bulk" ? "bulk" : "cake"} className="mt-8" />
      </div>
    </div>
  );
}
