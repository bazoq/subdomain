"use client";

/**
 * Products list with selection + bulk actions (activate / deactivate / move to category / delete) and quick
 * active / featured toggles. Rows collapse into cards on phones (Table responsive).
 */
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Eye, EyeOff, FolderInput, Hammer, Trash2 } from "lucide-react";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { useConfirm } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { ProductFlagToggle } from "@/components/admin/ecommerce/product-row-actions";
import { bulkUpdateProducts } from "@/modules/ecommerce/admin-actions";
import type { BulkProductOp } from "@/modules/ecommerce/admin-schemas";
import { cn, formatPKR } from "@/lib/utils";

export interface ProductListRow {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  image: string | null;
  category: string | null;
  price: number;
  comparePrice: number | null;
  stock: number;
  variantCount: number;
  trackStock: boolean;
  low: boolean;
  isActive: boolean;
  isFeatured: boolean;
  madeToOrder: boolean;
  leadTimeDays: number | null;
  codAllowed: boolean;
  advance: string | null;
  rx: boolean;
}

export function ProductsTable({ rows, categories }: { rows: ProductListRow[]; categories: { id: string; label: string }[] }) {
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [target, setTarget] = React.useState("");
  const [busy, setBusy] = React.useState<BulkProductOp | null>(null);
  const toast = useToast();
  const router = useRouter();
  const { confirm, confirmDialog } = useConfirm();

  const ids = rows.map((r) => r.id);
  const allOn = ids.length > 0 && ids.every((id) => selected.has(id));
  const someOn = !allOn && ids.some((id) => selected.has(id));
  const count = ids.filter((id) => selected.has(id)).length;
  const toggle = (id: string, on: boolean) =>
    setSelected((s) => {
      const n = new Set(s);
      if (on) n.add(id);
      else n.delete(id);
      return n;
    });

  async function run(op: BulkProductOp) {
    const chosen = ids.filter((id) => selected.has(id));
    if (!chosen.length) return;
    if (op === "delete" && !(await confirm({ title: `Delete ${chosen.length} product${chosen.length === 1 ? "" : "s"}?`, message: "Products that appear in past orders are hidden (archived) instead, so order history is kept. The others are removed for good.", confirmLabel: "Delete" }))) return;
    if (op === "move" && !(await confirm({ title: `Move ${chosen.length} product${chosen.length === 1 ? "" : "s"}?`, message: `They will be listed under "${categories.find((c) => c.id === target)?.label ?? "Uncategorised"}".`, confirmLabel: "Move", danger: false }))) return;
    setBusy(op);
    const res = await bulkUpdateProducts({ ids: chosen, op, categoryId: op === "move" ? target || null : undefined });
    setBusy(null);
    if (res.ok) {
      toast.push("success", res.message ?? "Done");
      setSelected(new Set());
      router.refresh();
    } else toast.push("error", res.message);
  }

  const checkAllRef = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (checkAllRef.current) checkAllRef.current.indeterminate = someOn;
  }, [someOn]);

  return (
    <div className="space-y-3">
      <div className={cn("flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2", count ? "border-brand-200 bg-brand-50" : "border-slate-200 bg-white")} role="region" aria-label="Bulk actions">
        <label className="me-1 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-slate-700">
          <input ref={checkAllRef} type="checkbox" className="size-4 rounded border-slate-300" checked={allOn} onChange={(e) => setSelected(e.target.checked ? new Set(ids) : new Set())} />
          {count ? `${count} selected` : "Select all on this page"}
        </label>
        {count ? (
          <>
            <Button type="button" size="sm" variant="outline" onClick={() => void run("activate")} loading={busy === "activate"}>
              <Eye /> Activate
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => void run("deactivate")} loading={busy === "deactivate"}>
              <EyeOff /> Hide
            </Button>
            <span className="inline-flex items-center gap-1">
              <Select aria-label="Move selected products to category" value={target} onChange={(e) => setTarget(e.target.value)} className="h-8 max-w-52 py-0 text-xs">
                <option value="">Uncategorised</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </Select>
              <Button type="button" size="sm" variant="outline" onClick={() => void run("move")} loading={busy === "move"}>
                <FolderInput /> Move
              </Button>
            </span>
            <Button type="button" size="sm" variant="ghost" className="text-red-600" onClick={() => void run("delete")} loading={busy === "delete"}>
              <Trash2 /> Delete
            </Button>
          </>
        ) : null}
      </div>

      <Table responsive>
        <THead>
          <tr>
            <TH className="w-10">
              <span className="sr-only">Select</span>
            </TH>
            <TH>Product</TH>
            <TH>Category</TH>
            <TH>Price</TH>
            <TH>Stock</TH>
            <TH>Payment</TH>
            <TH>Active</TH>
            <TH>Featured</TH>
          </tr>
        </THead>
        <TBody>
          {rows.map((p) => (
            <TR key={p.id} className={cn(p.low && "bg-amber-50/60", selected.has(p.id) && "bg-brand-50/60")}>
              <TD className="max-sm:!justify-start">
                <input type="checkbox" className="size-4 rounded border-slate-300" checked={selected.has(p.id)} onChange={(e) => toggle(p.id, e.target.checked)} aria-label={`Select ${p.name}`} />
              </TD>
              <TD className="max-sm:!text-start">
                <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                  <span className="size-11 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-50">
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : null}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-slate-900">{p.name || "(untitled)"}</span>
                    <span className="block truncate text-xs text-slate-500" dir="ltr">
                      {p.sku ? `${p.sku} · ` : ""}
                      {p.slug}
                      {p.rx ? " · Rx" : ""}
                    </span>
                  </span>
                </Link>
              </TD>
              <TD label="Category" className="text-slate-600">
                {p.category ?? <span className="text-slate-500">Uncategorised</span>}
              </TD>
              <TD label="Price">
                <p className="font-medium">{formatPKR(p.price)}</p>
                {p.comparePrice ? <p className="text-xs text-slate-500 line-through">{formatPKR(p.comparePrice)}</p> : null}
              </TD>
              <TD label="Stock">
                {p.madeToOrder ? (
                  <Badge tone="purple">
                    <Hammer className="size-3" aria-hidden="true" /> Made to order{p.leadTimeDays ? ` · ${p.leadTimeDays} d` : ""}
                  </Badge>
                ) : !p.trackStock ? (
                  <Badge>Not tracked</Badge>
                ) : (
                  <span className={cn("inline-flex items-center gap-1 font-medium", p.stock <= 0 ? "text-red-700" : p.low ? "text-amber-800" : "text-slate-700")}>
                    {p.low || p.stock <= 0 ? <AlertTriangle className="size-3.5" aria-hidden="true" /> : null}
                    {p.stock <= 0 ? "Out of stock" : p.stock}
                    {p.variantCount ? <span className="text-xs font-normal text-slate-500">({p.variantCount} variants)</span> : null}
                  </span>
                )}
              </TD>
              <TD label="Payment">
                <span className="flex flex-wrap gap-1">
                  {p.codAllowed ? <Badge tone="success">COD</Badge> : <Badge tone="warning">No COD</Badge>}
                  {p.advance ? <Badge tone="info">{p.advance}</Badge> : null}
                </span>
              </TD>
              <TD label="Active">
                <ProductFlagToggle id={p.id} flag="isActive" value={p.isActive} label={`Active: ${p.name}`} srOnlyLabel />
              </TD>
              <TD label="Featured">
                <ProductFlagToggle id={p.id} flag="isFeatured" value={p.isFeatured} label={`Featured: ${p.name}`} srOnlyLabel />
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>
      {confirmDialog}
    </div>
  );
}
