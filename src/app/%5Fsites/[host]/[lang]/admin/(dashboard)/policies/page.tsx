import { notFound } from "next/navigation";
import { requireTenantAdmin } from "@/server/auth/guards";
import { db } from "@/server/db";
import { PageHeader } from "@/components/ui/card";
import { LEGAL_PAGE_ALIASES, POLICY_SLUGS, policyPath, type PolicySlug } from "@/modules/legal/meta";
import { DEFAULT_POLICIES, profileFor } from "@/modules/legal/content";
import { selectDefault, toMarkdown } from "@/modules/legal/resolve";
import { legalOf, policiesAvailable, tokenValues } from "@/modules/legal/server";
import { LegalAdminForm } from "@/modules/legal/ui/admin-form";

/** Admin › Policies: legal details, per-policy switch, optional custom text (EN/UR) with the same live tokens. */
export default async function PoliciesAdminPage() {
  const ctx = await requireTenantAdmin();
  if (!policiesAvailable(ctx)) notFound();

  const legal = legalOf(ctx);
  const profile = profileFor(ctx.category.key);
  const defaults = {} as Record<PolicySlug, { en: string; ur: string }>;
  const previewHref = {} as Record<PolicySlug, string>;
  for (const slug of POLICY_SLUGS) {
    defaults[slug] = {
      en: toMarkdown(selectDefault(DEFAULT_POLICIES[slug], "en", profile)),
      ur: toMarkdown(selectDefault(DEFAULT_POLICIES[slug], "ur", profile)),
    };
    // a draft site is only visible to staff in Draft Mode, which /admin/preview switches on
    previewHref[slug] = ctx.tenant.status === "DRAFT" ? `/admin/preview?to=${encodeURIComponent(policyPath(slug))}` : policyPath(slug);
  }

  const pages = await db.sitePage.findMany({ where: { tenantId: ctx.tenant.id, slug: { in: Object.keys(LEGAL_PAGE_ALIASES) } }, select: { slug: true } });
  const aliasPages = pages
    .map((p) => ({ slug: p.slug, policy: LEGAL_PAGE_ALIASES[p.slug] }))
    .filter((a) => legal.policies[a.policy].enabled);

  return (
    <>
      <PageHeader
        title="Policies"
        description="Terms, Privacy, Returns, Shipping and the Product Use Disclaimer. They always show your current store name and contact details, and are linked in the footer and at checkout."
      />
      <LegalAdminForm
        key={legal.updatedAt ?? "default"}
        initial={legal}
        defaults={defaults}
        tokens={{ en: tokenValues(ctx, "en", legal), ur: tokenValues(ctx, "ur", legal) }}
        urduEnabled={ctx.settings.languages.urduEnabled}
        previewHref={previewHref}
        aliasPages={aliasPages}
      />
    </>
  );
}
