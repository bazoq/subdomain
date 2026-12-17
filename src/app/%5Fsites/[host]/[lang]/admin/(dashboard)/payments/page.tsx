import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { requireTenantAdmin } from "@/server/auth/guards";
import { PageHeader } from "@/components/ui/card";
import { PaymentsForm } from "@/components/admin/ecommerce/payments-form";
import { PaymentGateways } from "@/components/admin/ecommerce/payment-gateways";
import { enabledOnlineMethods } from "@/server/payments/registry";
import { listGatewayViews } from "@/server/payments/providers/views";
import { secretBoxConfigured } from "@/server/crypto/secret-box";

/** Admin › Payments (ecommerce only): cash on delivery rules, bank accounts, wallets / Raast, payment link, online gateways (C2). */
export default async function PaymentsAdminPage() {
  const ctx = await requireTenantAdmin();
  if (!ctx.category.modules.includes("ecommerce")) notFound();
  // origin for the callback URLs the owner pastes into gateway portals (keeps the port on local dev hosts)
  const rawHost = ((await headers()).get("host") ?? ctx.host).toLowerCase();
  const host = rawHost.replace(/:\d{1,5}$/, "") === ctx.host ? rawHost : ctx.host;
  const origin = `${ctx.host.endsWith("localhost") ? "http" : "https"}://${host}`;
  const [online, views] = await Promise.all([enabledOnlineMethods(ctx.tenant.id), listGatewayViews(ctx.tenant.id, origin)]);
  const canEdit = ctx.user.role === "OWNER" || ctx.user.role === "ADMIN";
  return (
    <>
      <PageHeader title="Payments" description="Choose how customers pay: cash on delivery, bank transfer, mobile wallets, Raast, a payment link or an online gateway. Advance payments are set per product." />
      <PaymentsForm
        initialCodEnabled={ctx.settings.commerce.codEnabled}
        initial={ctx.settings.payments}
        urduEnabled={ctx.settings.languages.urduEnabled}
        canEdit={canEdit}
        onlineGateways={online.map((o) => o.label.en)}
      />
      <div id="gateways" className="mt-6 scroll-mt-20">
        <PaymentGateways views={views} canEdit={canEdit} encryptionReady={secretBoxConfigured()} />
      </div>
    </>
  );
}
