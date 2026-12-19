import { requireTenantAdmin } from "@/server/auth/guards";
import { PageHeader } from "@/components/ui/card";
import { SettingsForm } from "@/components/admin/shared/settings-form";
import { marketingAdminState } from "@/modules/marketing/admin";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const ctx = await requireTenantAdmin();
  const { tab } = await searchParams;
  // Settings › Marketing: token states (never the tokens), encryption-key status and feed URLs
  const marketing = await marketingAdminState(ctx);
  return (
    <>
      <PageHeader title="Settings" description="Branding, contact details, languages, marketing, opening hours and more. Each section saves separately." />
      <SettingsForm initial={ctx.settings} businessName={ctx.tenant.name} modules={ctx.category.modules} initialTab={tab} marketing={marketing} />
    </>
  );
}
