import { TicketPercent, Trash2 } from "lucide-react";
import { requireTenantAdmin } from "@/server/auth/guards";
import { db } from "@/server/db";
import { PageHeader, EmptyState } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ActionButton } from "@/components/admin/action-button";
import { CouponFormButton } from "@/components/admin/ecommerce/coupon-form";
import { deleteCoupon } from "@/modules/ecommerce/actions";
import { formatDate, formatPKR } from "@/lib/utils";

function isExpired(expiresAt: Date | null): boolean {
  return !!expiresAt && expiresAt.getTime() < Date.now();
}

export default async function CouponsPage() {
  const ctx = await requireTenantAdmin();
  const rows = await db.coupon.findMany({ where: { tenantId: ctx.tenant.id }, orderBy: { createdAt: "desc" } });

  return (
    <>
      <PageHeader title="Coupons" description="Discount codes customers can apply at checkout." actions={<CouponFormButton />} />
      {rows.length === 0 ? (
        <EmptyState icon={<TicketPercent />} title="No coupons yet" description="Create codes like EID10 (10% off) or FREESHIP500 to run promotions." action={<CouponFormButton />} />
      ) : (
        <Table responsive>
          <THead>
            <tr>
              <TH>Code</TH>
              <TH>Discount</TH>
              <TH>Min. order</TH>
              <TH>Used</TH>
              <TH>Expires</TH>
              <TH>Status</TH>
              <TH className="text-end">Actions</TH>
            </tr>
          </THead>
          <TBody>
            {rows.map((c) => {
              const expired = isExpired(c.expiresAt);
              const exhausted = c.maxUses != null && c.usedCount >= c.maxUses;
              const tone = !c.isActive ? "default" : expired || exhausted ? "danger" : "success";
              const label = !c.isActive ? "Inactive" : expired ? "Expired" : exhausted ? "Used up" : "Active";
              return (
                <TR key={c.id}>
                  <TD label="Code">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-sm font-semibold">{c.code}</span>
                  </TD>
                  <TD label="Discount" className="font-medium">{c.type === "PERCENT" ? `${c.value}% off` : `${formatPKR(c.value)} off`}</TD>
                  <TD label="Min. order">{c.minOrder ? formatPKR(c.minOrder) : <span className="text-slate-600">—</span>}</TD>
                  <TD label="Used">
                    {c.usedCount}
                    {c.maxUses != null ? <span className="text-slate-600"> / {c.maxUses}</span> : null}
                  </TD>
                  <TD label="Expires" className="text-slate-600">{c.expiresAt ? formatDate(c.expiresAt) : "Never"}</TD>
                  <TD label="Status">
                    <Badge tone={tone}>{label}</Badge>
                  </TD>
                  <TD label="Actions">
                    <div className="flex justify-end gap-2">
                      <CouponFormButton
                        id={c.id}
                        variant="outline"
                        initial={{
                          code: c.code,
                          type: c.type === "FIXED" ? "FIXED" : "PERCENT",
                          value: c.value,
                          minOrder: c.minOrder,
                          maxUses: c.maxUses,
                          expiresAt: c.expiresAt ? c.expiresAt.toISOString().slice(0, 10) : "",
                          isActive: c.isActive,
                        }}
                      />
                      <ActionButton size="sm" variant="ghost" className="text-red-700" aria-label={`Delete coupon ${c.code}`} confirm={`Delete coupon ${c.code}?`} action={deleteCoupon.bind(null, c.id)}>
                        <Trash2 aria-hidden="true" />
                      </ActionButton>
                    </div>
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      )}
    </>
  );
}
