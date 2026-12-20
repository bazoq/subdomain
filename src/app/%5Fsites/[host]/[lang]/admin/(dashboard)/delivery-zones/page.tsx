import { MapPinned, Trash2 } from "lucide-react";
import { requireTenantAdmin } from "@/server/auth/guards";
import { db } from "@/server/db";
import { PageHeader, EmptyState } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ActionButton } from "@/components/admin/action-button";
import { DeliveryZoneDialogButton } from "@/components/admin/restaurant/delivery-zone-dialog";
import { deleteDeliveryZone } from "@/modules/restaurant/actions";
import { formatPKR } from "@/lib/utils";
import { asLocalized } from "@/modules/shared/content-types";

export default async function DeliveryZonesPage() {
  const ctx = await requireTenantAdmin();
  const rows = await db.deliveryZone.findMany({ where: { tenantId: ctx.tenant.id }, orderBy: [{ sortOrder: "asc" }, { fee: "asc" }, { id: "asc" }] });
  const defMin = ctx.settings.restaurant.minDeliveryOrder;
  const urdu = ctx.settings.languages.urduEnabled;
  return (
    <>
      <PageHeader
        title="Delivery zones"
        description={`Areas you deliver to with fee, minimum order and ETA. Default minimum order: ${formatPKR(defMin)} (Settings).`}
        actions={<DeliveryZoneDialogButton urduEnabled={urdu} />}
      />
      {rows.length === 0 ? (
        <EmptyState icon={<MapPinned />} title="No delivery zones" description="Add areas like DHA, Gulberg, Johar Town, Bahria Town with their delivery fee." action={<DeliveryZoneDialogButton urduEnabled={urdu} />} />
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Area</TH>
              <TH>Fee</TH>
              <TH>Min order</TH>
              <TH>ETA</TH>
              <TH>Status</TH>
              <TH className="text-right">Actions</TH>
            </tr>
          </THead>
          <TBody>
            {rows.map((z) => {
              const name = asLocalized(z.name);
              return (
                <TR key={z.id}>
                  <TD className="font-medium text-slate-900">
                    {name.en}
                    {urdu && name.ur ? <span className="font-urdu ms-2 text-xs font-normal text-slate-500" dir="rtl">{name.ur}</span> : null}
                  </TD>
                  <TD>{z.fee ? formatPKR(z.fee) : "Free"}</TD>
                  <TD>{z.minOrder ? formatPKR(z.minOrder) : <span className="text-slate-500">Default ({formatPKR(defMin)})</span>}</TD>
                  <TD>{z.etaMins ? `${z.etaMins} min` : "—"}</TD>
                  <TD>
                    <Badge tone={z.isActive ? "success" : "default"}>{z.isActive ? "Active" : "Inactive"}</Badge>
                  </TD>
                  <TD>
                    <div className="flex justify-end gap-2">
                      <DeliveryZoneDialogButton id={z.id} variant="outline" urduEnabled={urdu} initial={{ name, fee: z.fee, minOrder: z.minOrder, etaMins: z.etaMins, isActive: z.isActive, sortOrder: z.sortOrder }} />
                      <ActionButton size="sm" variant="ghost" className="text-red-600" aria-label={`Delete zone ${name.en}`} title={`Delete zone ${name.en}`} confirm={`Delete zone "${name.en}"?`} action={deleteDeliveryZone.bind(null, z.id)}>
                        <Trash2 />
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
