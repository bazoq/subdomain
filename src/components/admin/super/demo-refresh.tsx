"use client";

/**
 * Super admin: refresh demo websites from the deployed demo data. One demo per server request (refreshDemoContent);
 * "Refresh all outdated demos" walks the list one by one, shows progress, and can be stopped between demos.
 */
import * as React from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { ActionButton } from "@/components/admin/action-button";
import { refreshDemoContent } from "@/server/super/demo-actions";

const WHAT =
  "Replaces this demo's sample content (products, menus, services, sections, sample orders and leads) with the current demo data of its template. The demo owner login keeps its password; tracking IDs and notification settings set on the demo are kept.";

export function DemoRefreshButton({ tenantId, outdated }: { tenantId: string; outdated: boolean }) {
  return (
    <ActionButton
      size="sm"
      variant={outdated ? "default" : "outline"}
      confirm={{ title: "Refresh demo content?", message: WHAT, confirmLabel: "Refresh demo", danger: false }}
      action={() => refreshDemoContent(tenantId)}
    >
      <RefreshCw aria-hidden="true" /> Refresh demo content
    </ActionButton>
  );
}

export function RefreshAllDemos({ demos }: { demos: { id: string; label: string }[] }) {
  const router = useRouter();
  const toast = useToast();
  const { confirm, confirmDialog } = useConfirm();
  const [state, setState] = React.useState<{ done: number; current?: string; failed: string[] } | null>(null);
  const stop = React.useRef(false);
  const running = state !== null && state.current !== undefined;

  async function run() {
    if (!(await confirm({ title: `Refresh ${demos.length} demo website(s)?`, message: `${WHAT} The demos are refreshed one after another; keep this page open until it finishes.`, confirmLabel: "Refresh all", danger: false }))) return;
    stop.current = false;
    const failed: string[] = [];
    for (const [i, d] of demos.entries()) {
      if (stop.current) break;
      setState({ done: i, current: d.label, failed: [...failed] });
      let ok = false;
      try {
        const res = await refreshDemoContent(d.id);
        ok = res.ok;
        if (!res.ok) toast.push("error", `${d.label}: ${res.message}`);
      } catch (err) {
        toast.push("error", `${d.label}: ${(err as Error).message || "failed"}`);
      }
      if (!ok) failed.push(d.label);
    }
    const done = demos.length;
    setState({ done, failed });
    if (failed.length) toast.push("error", `${failed.length} demo(s) were not refreshed: ${failed.join(", ")}`);
    else if (!stop.current) toast.push("success", `${done} demo website(s) refreshed.`);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {running ? (
        <>
          <p className="text-sm text-slate-700" role="status" aria-live="polite">
            Refreshing {state.current} ({state.done + 1} of {demos.length})…
          </p>
          <Button size="sm" variant="outline" onClick={() => (stop.current = true)}>
            Stop after this one
          </Button>
        </>
      ) : (
        <Button size="sm" onClick={run} disabled={!demos.length}>
          <RefreshCw aria-hidden="true" /> Refresh {demos.length} outdated demo{demos.length === 1 ? "" : "s"}
        </Button>
      )}
      {!running && state?.failed.length ? <p className="text-sm text-red-700">Not refreshed: {state.failed.join(", ")}</p> : null}
      {confirmDialog}
    </div>
  );
}
