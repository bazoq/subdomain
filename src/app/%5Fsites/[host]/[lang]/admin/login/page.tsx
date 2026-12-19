import { redirect } from "next/navigation";
import { requireRequestTenant } from "@/server/site";
import { getTenantSession } from "@/server/auth/session";
import { tenantLogin } from "@/server/auth/actions";
import { LoginForm } from "@/components/admin/login-form";
import { AdminDocumentLang } from "@/components/admin/admin-document-lang";
import { brand } from "@/config/brand";

export const metadata = { title: "Admin login", robots: { index: false } };

/** Admin is always rendered per request (session check, no-store); never part of the public ISR cache. */
export const dynamic = "force-dynamic";

export default async function TenantLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const tc = await requireRequestTenant();
  const existing = await getTenantSession(tc.tenant.id);
  if (existing) redirect("/admin");
  const { next } = await searchParams;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-white to-brand-50 px-4 py-8 text-slate-900">
      {/* the admin is English / LTR whatever the storefront language cookie says (components/admin/admin-lang.ts) */}
      <AdminDocumentLang />
      <div className="mb-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-700">Admin panel</p>
        <p className="mt-1 text-lg font-semibold text-slate-800">{tc.tenant.name}</p>
      </div>
      <LoginForm action={tenantLogin} title="Sign in" subtitle="Manage your website, orders and content." next={next} />
      <p className="mt-8 max-w-sm text-center text-xs text-slate-600">Forgot your password? The website owner can reset it under Users; owners, please contact {brand.name} support.</p>
      <p className="mt-2 text-xs text-slate-600">Powered by {brand.name}</p>
    </main>
  );
}
