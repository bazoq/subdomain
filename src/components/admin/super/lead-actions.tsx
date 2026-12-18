"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { ActionButton } from "@/components/admin/action-button";
import { deleteSuperLead, updateSuperLeadStatus } from "@/server/super/leads-actions";

const STATUSES = ["NEW", "CONTACTED", "IN_PROGRESS", "CLOSED", "SPAM"] as const;

export function LeadStatusSelect({ id, status, name }: { id: string; status: string; name?: string }) {
  const [busy, setBusy] = React.useState(false);
  const toast = useToast();
  const router = useRouter();
  return (
    <Select
      value={status}
      disabled={busy}
      aria-label={name ? `Status of lead from ${name}` : "Lead status"}
      className="h-8 w-36 text-xs"
      onChange={async (e) => {
        setBusy(true);
        const res = await updateSuperLeadStatus(id, e.target.value);
        setBusy(false);
        if (res.ok) router.refresh();
        else toast.push("error", res.message);
      }}
    >
      {STATUSES.map((s) => (
        <option key={s} value={s}>
          {s.replace(/_/g, " ")}
        </option>
      ))}
    </Select>
  );
}

export function LeadDeleteButton({ id, name }: { id: string; name?: string }) {
  return (
    <ActionButton size="sm" variant="ghost" className="text-red-600" aria-label={name ? `Delete lead from ${name}` : "Delete lead"} confirm={{ title: "Delete lead", message: "Delete this lead permanently?", confirmLabel: "Delete" }} action={() => deleteSuperLead(id)}>
      <Trash2 aria-hidden="true" />
    </ActionButton>
  );
}
