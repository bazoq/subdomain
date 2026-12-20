"use client";

/**
 * Product create / edit form (client state + JSON server action `upsertProduct`).
 * Sections: details · pricing & stock · payment & availability (COD, made to order, advance) · images · variants ·
 * specifications · attributes · medical (medical stores) · SEO; sidebar: visibility + organisation; sticky save bar.
 * Validation runs the server's own zod schema (productInputSchema) before sending, so the form shows the same errors.
 */
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Copy, ExternalLink, ListPlus, Plus, Save, Trash2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Field, Input, Textarea, Select, Switch, Help } from "@/components/ui/input";
import { useConfirm } from "@/components/ui/dialog";
import { ImageField, ImagesField } from "@/components/admin/uploader";
import { ActionButton } from "@/components/admin/action-button";
import { useToast } from "@/components/ui/toast";
import { deleteProduct, upsertProduct } from "@/modules/ecommerce/actions";
import { duplicateProduct } from "@/modules/ecommerce/admin-actions";
import { advancePreview, BLADE_SPEC_PRESETS, productFormErrors, SEO_LIMITS } from "@/modules/ecommerce/admin-helpers";
import type { AdvanceTypeValue } from "@/modules/ecommerce/quote";
import type { KeyValue, VariantOptions } from "@/modules/ecommerce/types";
import type { LocalizedString } from "@/lib/i18n";
import { cn, formatPKR, slugify } from "@/lib/utils";

export interface VariantRow {
  id?: string;
  name: string;
  options: VariantOptions;
  price: number | null;
  sku: string;
  stock: number;
  imageUrl: string;
  isActive: boolean;
}

export interface ProductFormValue {
  name: LocalizedString;
  slug: string;
  categoryId: string;
  shortDesc: LocalizedString;
  description: LocalizedString;
  price: number;
  comparePrice: number | null;
  costPrice: number | null;
  sku: string;
  stock: number;
  trackStock: boolean;
  images: string[];
  tags: string[];
  attributes: KeyValue[];
  specs: KeyValue[];
  variants: VariantRow[];
  requiresPrescription: boolean;
  genericName: string;
  manufacturer: string;
  dosageForm: string;
  strength: string;
  isFeatured: boolean;
  isActive: boolean;
  seoTitle: string;
  seoDescription: string;
  /* payment & availability (quote.ts) */
  codAllowed: boolean;
  madeToOrder: boolean;
  leadTimeDays: number | null;
  advanceType: AdvanceTypeValue;
  advanceValue: number;
}

export interface CategoryOption {
  id: string;
  label: string;
}

export const emptyProduct: ProductFormValue = {
  name: { en: "" },
  slug: "",
  categoryId: "",
  shortDesc: { en: "" },
  description: { en: "" },
  price: 0,
  comparePrice: null,
  costPrice: null,
  sku: "",
  stock: 0,
  trackStock: true,
  images: [],
  tags: [],
  attributes: [],
  specs: [],
  variants: [],
  requiresPrescription: false,
  genericName: "",
  manufacturer: "",
  dosageForm: "",
  strength: "",
  isFeatured: false,
  isActive: true,
  seoTitle: "",
  seoDescription: "",
  codAllowed: true,
  madeToOrder: false,
  leadTimeDays: null,
  advanceType: "NONE",
  advanceValue: 0,
};

const ADVANCE_OPTIONS: { value: AdvanceTypeValue; label: string }[] = [
  { value: "NONE", label: "No advance" },
  { value: "PERCENT", label: "Percent of the price" },
  { value: "FIXED", label: "Fixed amount per unit" },
  { value: "FULL", label: "Full payment in advance" },
];

type OptionDef = { name: string; values: string };

function defsFromVariants(variants: VariantRow[]): OptionDef[] {
  const names: string[] = [];
  for (const v of variants) for (const k of Object.keys(v.options)) if (!names.includes(k)) names.push(k);
  return names.map((name) => {
    const vals: string[] = [];
    for (const v of variants) {
      const val = v.options[name];
      if (val && !vals.includes(val)) vals.push(val);
    }
    return { name, values: vals.join(", ") };
  });
}

function sameOptions(a: VariantOptions, b: VariantOptions): boolean {
  const ak = Object.keys(a);
  const bk = Object.keys(b);
  return ak.length === bk.length && ak.every((k) => a[k] === b[k]);
}

function cartesian(defs: { name: string; values: string[] }[]): VariantOptions[] {
  return defs.reduce<VariantOptions[]>((acc, d) => acc.flatMap((combo) => d.values.map((v) => ({ ...combo, [d.name]: v }))), [{}]);
}

const numOrNull = (s: string): number | null => (s.trim() === "" ? null : Math.max(0, Math.floor(Number(s)) || 0));
const num = (s: string): number => Math.max(0, Math.floor(Number(s)) || 0);

function move<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

/** "52 / 60" counter: amber above the recommended length, red at the hard limit. */
function Counter({ length, ideal, max }: { length: number; ideal: number; max: number }) {
  return (
    <span className={cn("tabular-nums", length > ideal ? (length >= max ? "text-red-600" : "text-amber-700") : "text-slate-500")}>
      {length} / {ideal}
      {length > ideal ? ` (max ${max})` : ""}
    </span>
  );
}

export function ProductForm({
  id,
  initial,
  categories,
  urduEnabled,
  isMedical,
  lowStockThreshold = 5,
  storeCodEnabled = true,
  showBladePresets = false,
}: {
  id?: string;
  initial?: ProductFormValue;
  categories: CategoryOption[];
  urduEnabled: boolean;
  isMedical: boolean;
  lowStockThreshold?: number;
  /** store-wide COD switch (Payments page): when off every order is prepaid */
  storeCodEnabled?: boolean;
  /** offer the knife / sword specification rows (blade length, steel, HRC …) */
  showBladePresets?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const { confirm, confirmDialog } = useConfirm();
  const start = initial ?? emptyProduct;
  const [value, setValue] = React.useState<ProductFormValue>(start);
  const [slugTouched, setSlugTouched] = React.useState(!!id);
  const [tagsText, setTagsText] = React.useState(start.tags.join(", "));
  const [defs, setDefs] = React.useState<OptionDef[]>(() => defsFromVariants(start.variants));
  const [saving, setSaving] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [dirty, setDirty] = React.useState(false);
  const formRef = React.useRef<HTMLFormElement>(null);

  const set = <K extends keyof ProductFormValue>(k: K, v: ProductFormValue[K]) => {
    setDirty(true);
    setValue((p) => ({ ...p, [k]: v }));
  };
  const setLoc = (k: "name" | "shortDesc" | "description", lang: "en" | "ur", v: string) => {
    setDirty(true);
    setValue((p) => ({ ...p, [k]: { ...p[k], [lang]: v } }));
  };

  // warn before leaving with unsaved changes (tab close / reload)
  React.useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function onNameEn(v: string) {
    setDirty(true);
    setValue((p) => ({ ...p, name: { ...p.name, en: v }, slug: slugTouched ? p.slug : slugify(v) }));
  }

  async function generateVariants() {
    const clean = defs
      .map((d) => ({ name: d.name.trim(), values: Array.from(new Set(d.values.split(",").map((s) => s.trim()).filter(Boolean))) }))
      .filter((d) => d.name && d.values.length);
    if (!clean.length) {
      set("variants", []);
      return;
    }
    const combos = cartesian(clean);
    if (combos.length > 100) {
      toast.push("error", `Too many combinations (${combos.length}). Maximum is 100 variants.`);
      return;
    }
    const next: VariantRow[] = combos.map((options) => {
      const existing = value.variants.find((v) => sameOptions(v.options, options));
      return existing ? { ...existing, options } : { name: clean.map((d) => options[d.name]).join(" / "), options, price: null, sku: "", stock: 0, imageUrl: "", isActive: true };
    });
    const dropped = value.variants.filter((v) => !next.some((n) => sameOptions(n.options, v.options))).length;
    if (dropped && !(await confirm({ title: "Replace variants?", message: `${dropped} existing variant(s) do not match the new options and will be removed when you save.`, confirmLabel: "Replace" }))) return;
    set("variants", next);
  }

  const updateVariant = (i: number, patch: Partial<VariantRow>) => set("variants", value.variants.map((v, k) => (k === i ? { ...v, ...patch } : v)));

  /** what is sent to the server (also what the client-side check validates) */
  function payload() {
    const tags = Array.from(new Set(tagsText.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)));
    return {
      ...value,
      tags,
      categoryId: value.categoryId || null,
      leadTimeDays: value.madeToOrder ? value.leadTimeDays : null,
      advanceValue: value.advanceType === "PERCENT" || value.advanceType === "FIXED" ? value.advanceValue : 0,
    };
  }

  function focusFirstError() {
    requestAnimationFrame(() => {
      const el = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (el) {
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        el.focus({ preventScroll: true });
      } else window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  async function save() {
    const data = payload();
    const local = productFormErrors(data);
    if (Object.keys(local).length) {
      setErrors(local);
      toast.push("error", `Please fix the highlighted field${Object.keys(local).length === 1 ? "" : "s"}.`);
      focusFirstError();
      return;
    }
    setSaving(true);
    setErrors({});
    const res = await upsertProduct(id ?? null, data);
    setSaving(false);
    if (res.ok) {
      setDirty(false);
      toast.push("success", res.message ?? "Saved");
      if (!id && res.data?.id) router.push(`/admin/products/${res.data.id}`);
      else router.refresh();
    } else {
      setErrors(res.fieldErrors ?? {});
      toast.push("error", res.message);
      focusFirstError();
    }
  }

  const hasVariants = value.variants.length > 0;
  const variantStock = value.variants.reduce((n, v) => n + (v.isActive ? v.stock : 0), 0);
  const margin = value.costPrice != null && value.price > 0 ? value.price - value.costPrice : null;
  const preview = advancePreview(value, value.price, storeCodEnabled);
  const fieldErr = (k: string) => errors[k];

  const kvEditor = (key: "attributes" | "specs", label: string, help: string, keyPlaceholder: string, valuePlaceholder: string, presets?: { key: string; placeholder: string }[]) => {
    const rows = value[key];
    const setRows = (next: KeyValue[]) => set(key, next);
    const missing = presets?.filter((p) => !rows.some((r) => r.key.trim().toLowerCase() === p.key.toLowerCase())) ?? [];
    const placeholderFor = (k: string) => presets?.find((p) => p.key.toLowerCase() === k.trim().toLowerCase())?.placeholder ?? valuePlaceholder;
    return (
      <div>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-slate-700">{label}</p>
          <div className="flex flex-wrap gap-2">
            {missing.length ? (
              <Button type="button" size="sm" variant="secondary" onClick={() => setRows([...rows, ...missing.map((p) => ({ key: p.key, value: "" }))])}>
                <ListPlus /> Add sword / knife specs
              </Button>
            ) : null}
            <Button type="button" size="sm" variant="outline" onClick={() => setRows([...rows, { key: "", value: "" }])}>
              <Plus /> Add row
            </Button>
          </div>
        </div>
        <Help>{help}</Help>
        {errors[key] ? <p className="mt-1 text-xs font-medium text-red-600">{errors[key]}</p> : null}
        <ol className="mt-2 space-y-2">
          {rows.map((r, i) => {
            const rowErr = fieldErr(`${key}.${i}.key`) ?? fieldErr(`${key}.${i}.value`) ?? fieldErr(`${key}.${i}.valueUr`);
            return (
              <li key={i} className="rounded-lg border border-slate-200 bg-slate-50/60 p-2">
                <div className={cn("grid gap-2", urduEnabled ? "sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_minmax(0,3fr)_auto]" : "sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]")}>
                  <Input aria-label={`${label} ${i + 1}: name`} aria-invalid={fieldErr(`${key}.${i}.key`) ? true : undefined} placeholder={keyPlaceholder} value={r.key} maxLength={60} onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, key: e.target.value } : x)))} />
                  <Input aria-label={`${label} ${i + 1}: value (English)`} aria-invalid={fieldErr(`${key}.${i}.value`) ? true : undefined} placeholder={placeholderFor(r.key)} value={r.value} maxLength={500} onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)))} />
                  {urduEnabled ? (
                    <Input aria-label={`${label} ${i + 1}: value (Urdu)`} dir="rtl" lang="ur" className="font-urdu" placeholder="اردو" value={r.valueUr ?? ""} maxLength={500} onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, valueUr: e.target.value } : x)))} />
                  ) : null}
                  <div className="flex items-center justify-end gap-0.5">
                    <button type="button" onClick={() => setRows(move(rows, i, -1))} disabled={i === 0} className="flex size-9 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 disabled:opacity-30" aria-label={`Move ${label.toLowerCase()} row ${i + 1} up`}>
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => setRows(move(rows, i, 1))} disabled={i === rows.length - 1} className="flex size-9 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 disabled:opacity-30" aria-label={`Move ${label.toLowerCase()} row ${i + 1} down`}>
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => setRows(rows.filter((_, k) => k !== i))} className="flex size-9 items-center justify-center rounded-md text-red-600 hover:bg-red-50" aria-label={`Remove ${label.toLowerCase()} row ${i + 1}`}>
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {rowErr ? <p className="mt-1 text-xs font-medium text-red-600">{rowErr}</p> : null}
              </li>
            );
          })}
        </ol>
        {rows.length === 0 ? <p className="py-2 text-center text-xs text-slate-500">None yet.</p> : null}
      </div>
    );
  };

  const seoTitleLen = value.seoTitle.length;
  const seoDescLen = value.seoDescription.length;

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="space-y-6"
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {/* details */}
          <Card>
            <CardHeader>
              <CardTitle>Product details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className={cn("grid gap-4", urduEnabled && "md:grid-cols-2")}>
                <Field label="Product name" error={errors["name.en"] ?? errors.name} required>
                  <Input value={value.name.en} maxLength={200} onChange={(e) => onNameEn(e.target.value)} placeholder="e.g. Damascus Katana, hand-forged" />
                </Field>
                {urduEnabled ? (
                  <div dir="rtl" lang="ur">
                    <Field label="Product name (اردو)">
                      <Input className="font-urdu" value={value.name.ur ?? ""} onChange={(e) => setLoc("name", "ur", e.target.value)} />
                    </Field>
                  </div>
                ) : null}
              </div>
              <Field label="URL slug" error={errors.slug} help={`/shop/${value.slug || "…"}`} required>
                <Input
                  value={value.slug}
                  dir="ltr"
                  onChange={(e) => {
                    setSlugTouched(true);
                    set("slug", slugify(e.target.value).replace(/-+$/, "") || e.target.value.toLowerCase());
                  }}
                  onBlur={(e) => set("slug", slugify(e.target.value))}
                />
              </Field>
              <div className={cn("grid gap-4", urduEnabled && "md:grid-cols-2")}>
                <Field label="Short description" help="One or two lines shown on product cards and under the title.">
                  <Textarea className="min-h-[70px]" value={value.shortDesc.en} onChange={(e) => setLoc("shortDesc", "en", e.target.value)} />
                </Field>
                {urduEnabled ? (
                  <div dir="rtl" lang="ur">
                    <Field label="Short description (اردو)">
                      <Textarea className="font-urdu min-h-[70px]" value={value.shortDesc.ur ?? ""} onChange={(e) => setLoc("shortDesc", "ur", e.target.value)} />
                    </Field>
                  </div>
                ) : null}
              </div>
              <div className={cn("grid gap-4", urduEnabled && "md:grid-cols-2")}>
                <Field label="Full description" help='Plain text or simple markdown (blank line = paragraph, "- " = bullet, **bold**).'>
                  <Textarea className="min-h-[160px]" value={value.description.en} onChange={(e) => setLoc("description", "en", e.target.value)} />
                </Field>
                {urduEnabled ? (
                  <div dir="rtl" lang="ur">
                    <Field label="Full description (اردو)">
                      <Textarea className="font-urdu min-h-[160px]" value={value.description.ur ?? ""} onChange={(e) => setLoc("description", "ur", e.target.value)} />
                    </Field>
                  </div>
                ) : null}
              </div>
            </CardContent>
          </Card>

          {/* pricing & stock */}
          <Card>
            <CardHeader>
              <CardTitle>Pricing & stock</CardTitle>
              <CardDescription>All amounts in PKR (whole rupees).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Selling price" error={errors.price} required>
                  <Input type="number" min={0} inputMode="numeric" value={value.price} onChange={(e) => set("price", num(e.target.value))} />
                </Field>
                <Field label="Compare-at price" error={errors.comparePrice} help="Shown struck-through; must be higher than the price.">
                  <Input type="number" min={0} inputMode="numeric" value={value.comparePrice ?? ""} onChange={(e) => set("comparePrice", numOrNull(e.target.value))} />
                </Field>
                <Field label="Cost price" error={errors.costPrice} help={margin != null ? `Margin ${formatPKR(margin)}` : "Private; used for margins."}>
                  <Input type="number" min={0} inputMode="numeric" value={value.costPrice ?? ""} onChange={(e) => set("costPrice", numOrNull(e.target.value))} />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="SKU" error={errors.sku}>
                  <Input value={value.sku} dir="ltr" onChange={(e) => set("sku", e.target.value)} placeholder="e.g. KAT-DAM-01" />
                </Field>
                <Field
                  label="Stock quantity"
                  error={errors.stock}
                  help={hasVariants ? `Managed per variant (total ${variantStock}).` : value.madeToOrder ? "Made to order: orders are taken at stock 0 and stock is not reduced." : value.trackStock ? `Low-stock alert at ${lowStockThreshold}.` : "Ignored when stock is not tracked."}
                >
                  <Input type="number" min={0} inputMode="numeric" value={value.stock} disabled={hasVariants} onChange={(e) => set("stock", num(e.target.value))} />
                </Field>
                <div className="sm:pt-7">
                  <Switch checked={value.trackStock} onChange={(v) => set("trackStock", v)} label="Track stock" />
                  <Help>Untracked products never show out of stock.</Help>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* payment & availability */}
          <Card>
            <CardHeader>
              <CardTitle>Payment & availability</CardTitle>
              <CardDescription>How customers pay for this product and whether it is made after the order.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Switch checked={value.codAllowed} onChange={(v) => set("codAllowed", v)} label="Cash on delivery allowed" description="Off: an order with this product is paid in full before dispatch." />
                  {!storeCodEnabled ? <p className="mt-2 rounded-md bg-amber-50 px-2 py-1.5 text-xs text-amber-900">Cash on delivery is switched off for the whole store (Payments page).</p> : null}
                </div>
                <div className="space-y-3">
                  <Switch checked={value.madeToOrder} onChange={(v) => set("madeToOrder", v)} label="Made to order (prepare on order)" description="Orderable at stock 0; stock is not reduced. Customers see the preparation time." />
                  {value.madeToOrder ? (
                    <Field label="Preparation time (days)" error={errors.leadTimeDays} help="Days to make it after the order is confirmed (0–365). Shipping time is added at checkout.">
                      <Input type="number" min={0} max={365} inputMode="numeric" value={value.leadTimeDays ?? ""} onChange={(e) => set("leadTimeDays", numOrNull(e.target.value))} className="max-w-40" />
                    </Field>
                  ) : null}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Advance payment" error={errors.advanceType}>
                  <Select
                    value={value.advanceType}
                    onChange={(e) => {
                      const next = e.target.value as AdvanceTypeValue;
                      setDirty(true);
                      setValue((p) => ({ ...p, advanceType: next, advanceValue: next === "PERCENT" ? (p.advanceType === "PERCENT" ? p.advanceValue : 30) : next === "FIXED" ? (p.advanceType === "FIXED" ? p.advanceValue : 0) : 0 }));
                    }}
                  >
                    {ADVANCE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                {value.advanceType === "PERCENT" || value.advanceType === "FIXED" ? (
                  <Field label={value.advanceType === "PERCENT" ? "Advance (%)" : "Advance per unit (Rs)"} error={errors.advanceValue} help={value.advanceType === "PERCENT" ? "1–100, rounded up to whole rupees." : "At most the selling price."} required>
                    <Input type="number" min={1} max={value.advanceType === "PERCENT" ? 100 : undefined} inputMode="numeric" value={value.advanceValue || ""} onChange={(e) => set("advanceValue", num(e.target.value))} />
                  </Field>
                ) : null}
              </div>
              <p className="rounded-lg border border-brand-100 bg-brand-50 px-3 py-2 text-sm text-brand-900" aria-live="polite">
                <span className="font-medium">For one unit at {formatPKR(value.price)}: </span>
                {preview.text}
                <span className="block text-xs text-brand-800">Shipping is added at checkout by city. A cart with other products adds their rules.</span>
              </p>
            </CardContent>
          </Card>

          {/* images */}
          <Card>
            <CardHeader>
              <CardTitle>Images</CardTitle>
              <CardDescription>The first image is the main one (cards, sharing, Google). Square images (1000×1000) look best. Photos are resized and their location data is removed on upload.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <ImagesField label="Product images" value={value.images} onChange={(urls) => set("images", urls)} folder="products" max={12} />
              {errors.images ? <p className="text-xs font-medium text-red-600">{errors.images}</p> : null}
              {value.images.length > 1 ? (
                <Field label="Main image" help="Or use the arrows on each photo to change the order.">
                  <Select
                    value="0"
                    onChange={(e) => {
                      const i = Number(e.target.value);
                      if (i > 0) set("images", [value.images[i], ...value.images.filter((_, k) => k !== i)]);
                    }}
                    className="max-w-60"
                  >
                    {value.images.map((_, i) => (
                      <option key={i} value={i}>
                        {i === 0 ? "Image 1 (current main)" : `Image ${i + 1}`}
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : null}
            </CardContent>
          </Card>

          {/* variants */}
          <Card>
            <CardHeader>
              <CardTitle>Variants</CardTitle>
              <CardDescription>Options such as Size, Finish or Blade length; generate the combinations, then set price / stock per variant. Leave empty for a simple product.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {defs.map((d, i) => (
                  <div key={i} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]">
                    <Input aria-label={`Option ${i + 1} name`} placeholder="Option, e.g. Finish" value={d.name} onChange={(e) => setDefs(defs.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
                    <Input aria-label={`Option ${i + 1} values`} placeholder="Values, comma separated: Polished, Black" value={d.values} onChange={(e) => setDefs(defs.map((x, k) => (k === i ? { ...x, values: e.target.value } : x)))} />
                    <button type="button" onClick={() => setDefs(defs.filter((_, k) => k !== i))} className="flex size-10 items-center justify-center justify-self-end rounded-md text-red-600 hover:bg-red-50" aria-label={`Remove option ${i + 1}`}>
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" disabled={defs.length >= 3} onClick={() => setDefs([...defs, { name: "", values: "" }])}>
                    <Plus /> Add option
                  </Button>
                  <Button type="button" size="sm" variant="secondary" onClick={() => void generateVariants()} disabled={!defs.length && !value.variants.length}>
                    <Wand2 /> Generate variants
                  </Button>
                </div>
              </div>
              {errors.variants ? <p className="text-xs font-medium text-red-600">{errors.variants}</p> : null}
              {value.variants.length ? (
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead className="bg-slate-50 text-start text-xs font-semibold uppercase text-slate-500">
                      <tr>
                        <th scope="col" className="sticky start-0 z-[1] bg-slate-50 px-3 py-2 text-start">
                          Variant
                        </th>
                        <th scope="col" className="px-3 py-2 text-start">
                          Price
                        </th>
                        <th scope="col" className="px-3 py-2 text-start">
                          Stock
                        </th>
                        <th scope="col" className="px-3 py-2 text-start">
                          SKU
                        </th>
                        <th scope="col" className="px-3 py-2 text-start">
                          Image
                        </th>
                        <th scope="col" className="px-3 py-2 text-start">
                          Active
                        </th>
                        <th scope="col" className="px-3 py-2">
                          <span className="sr-only">Remove</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {value.variants.map((v, i) => (
                        <tr key={v.id ?? i} className="align-top">
                          <td className="sticky start-0 z-[1] bg-white px-3 py-2">
                            <Input aria-label={`Variant ${i + 1} name`} value={v.name} onChange={(e) => updateVariant(i, { name: e.target.value })} className="min-w-32" />
                            <p className="mt-1 text-xs text-slate-500">
                              {Object.entries(v.options)
                                .map(([k, val]) => `${k}: ${val}`)
                                .join(" · ")}
                            </p>
                            {errors[`variants.${i}.name`] ? <p className="text-xs text-red-600">{errors[`variants.${i}.name`]}</p> : null}
                          </td>
                          <td className="px-3 py-2">
                            <Input aria-label={`Variant ${i + 1} price`} type="number" min={0} placeholder={String(value.price)} value={v.price ?? ""} onChange={(e) => updateVariant(i, { price: numOrNull(e.target.value) })} className="w-28" />
                          </td>
                          <td className="px-3 py-2">
                            <Input aria-label={`Variant ${i + 1} stock`} type="number" min={0} value={v.stock} onChange={(e) => updateVariant(i, { stock: num(e.target.value) })} className={cn("w-20", value.trackStock && !value.madeToOrder && v.stock <= lowStockThreshold && "border-amber-400 bg-amber-50")} />
                          </td>
                          <td className="px-3 py-2">
                            <Input aria-label={`Variant ${i + 1} SKU`} value={v.sku} onChange={(e) => updateVariant(i, { sku: e.target.value })} className="w-28" />
                          </td>
                          <td className="px-3 py-2">
                            <ImageField label={`Variant ${i + 1} image`} value={v.imageUrl} onChange={(url) => updateVariant(i, { imageUrl: url })} folder="products" aspect="aspect-square" className="w-16" />
                          </td>
                          <td className="px-3 py-3">
                            <Switch checked={v.isActive} onChange={(val) => updateVariant(i, { isActive: val })} label={`Variant ${i + 1} active`} />
                          </td>
                          <td className="px-3 py-2">
                            <button type="button" onClick={() => set("variants", value.variants.filter((_, k) => k !== i))} className="flex size-9 items-center justify-center rounded-md text-red-600 hover:bg-red-50" aria-label={`Remove variant ${i + 1}`}>
                              <Trash2 className="size-4" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* specifications & attributes */}
          <Card>
            <CardHeader>
              <CardTitle>Specifications & attributes</CardTitle>
              <CardDescription>Shown on the product page in English and Urdu. Use the arrows to change the order.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {kvEditor("specs", "Specifications", "The spec table on the product page, e.g. Blade length, Blade steel, Hardness (HRC).", "Blade length", "70 cm", showBladePresets ? BLADE_SPEC_PRESETS : undefined)}
              {kvEditor("attributes", "Attributes", "Short facts shown under the price, e.g. Brand, Material, Warranty.", "Material", "Damascus steel")}
            </CardContent>
          </Card>

          {/* medical */}
          {isMedical ? (
            <Card>
              <CardHeader>
                <CardTitle>Medicine information</CardTitle>
                <CardDescription>Shown on the product page. Prescription-only medicines require the customer to upload a prescription at checkout.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Switch checked={value.requiresPrescription} onChange={(v) => set("requiresPrescription", v)} label="Requires prescription (Rx)" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Generic name" error={errors.genericName}>
                    <Input value={value.genericName} onChange={(e) => set("genericName", e.target.value)} placeholder="e.g. Paracetamol" />
                  </Field>
                  <Field label="Manufacturer" error={errors.manufacturer}>
                    <Input value={value.manufacturer} onChange={(e) => set("manufacturer", e.target.value)} placeholder="e.g. GSK Pakistan" />
                  </Field>
                  <Field label="Dosage form" error={errors.dosageForm}>
                    <Input value={value.dosageForm} onChange={(e) => set("dosageForm", e.target.value)} placeholder="Tablet, Syrup, Capsule…" />
                  </Field>
                  <Field label="Strength" error={errors.strength}>
                    <Input value={value.strength} onChange={(e) => set("strength", e.target.value)} placeholder="e.g. 500 mg" />
                  </Field>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {/* seo */}
          <Card>
            <CardHeader>
              <CardTitle>SEO</CardTitle>
              <CardDescription>Optional. Empty fields fall back to the product name and short description.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Meta title" error={errors.seoTitle} help={<Counter length={seoTitleLen} ideal={SEO_LIMITS.title.ideal} max={SEO_LIMITS.title.max} />}>
                <Input maxLength={SEO_LIMITS.title.max} value={value.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} placeholder={value.name.en || "Product name"} />
              </Field>
              <Field label="Meta description" error={errors.seoDescription} help={<Counter length={seoDescLen} ideal={SEO_LIMITS.description.ideal} max={SEO_LIMITS.description.max} />}>
                <Textarea maxLength={SEO_LIMITS.description.max} className="min-h-[70px]" value={value.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} placeholder={value.shortDesc.en || "One or two sentences that make people click."} />
              </Field>
              <div className="rounded-lg border border-slate-200 bg-white p-3" aria-label="Search result preview">
                <p className="text-xs text-slate-500">Search result preview</p>
                <p className="mt-1 truncate text-base text-[#1a0dab]">{value.seoTitle || value.name.en || "Product name"}</p>
                <p className="truncate text-xs text-emerald-800" dir="ltr">
                  /shop/{value.slug || "…"}
                </p>
                <p className="line-clamp-2 text-sm text-slate-600">{value.seoDescription || value.shortDesc.en || "Description shown by Google."}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* sidebar */}
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Visibility</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Switch checked={value.isActive} onChange={(v) => set("isActive", v)} label="Active (visible in shop)" />
              <Switch checked={value.isFeatured} onChange={(v) => set("isFeatured", v)} label="Featured on home page" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Organisation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Category" error={errors.categoryId} help={<Link href="/admin/products/categories" className="inline-flex min-h-6 items-center text-brand-700 underline">Manage categories</Link>}>
                <Select value={value.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
                  <option value="">Uncategorised</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </Field>
              {!isMedical ? (
                <Field label="Maker / brand" error={errors.manufacturer}>
                  <Input value={value.manufacturer} onChange={(e) => set("manufacturer", e.target.value)} />
                </Field>
              ) : null}
              <Field label="Tags" help="Comma separated, e.g. new, bestseller, eid-sale" error={errors.tags}>
                <Input
                  value={tagsText}
                  onChange={(e) => {
                    setDirty(true);
                    setTagsText(e.target.value);
                  }}
                />
              </Field>
            </CardContent>
          </Card>
          {id ? (
            <Card>
              <CardHeader>
                <CardTitle>More actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <a href={`/shop/${value.slug}`} target="_blank" rel="noreferrer" className="flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm text-brand-700 hover:bg-slate-50">
                  <ExternalLink className="size-4" aria-hidden="true" /> View on website<span className="sr-only"> (opens in a new tab)</span>
                </a>
                <ActionButton
                  type="button"
                  variant="outline"
                  className="w-full justify-start"
                  confirm={dirty ? { title: "Duplicate without your changes?", message: "The copy is made from the last saved version. Save first to include your changes.", confirmLabel: "Duplicate", danger: false } : undefined}
                  action={() => duplicateProduct(id)}
                  onDone={(res) => {
                    const newId = res.ok ? (res.data as { id?: string } | undefined)?.id : undefined;
                    if (newId) router.push(`/admin/products/${newId}`);
                  }}
                >
                  <Copy /> Duplicate product
                </ActionButton>
                <ActionButton
                  type="button"
                  variant="ghost"
                  className="w-full justify-start text-red-600"
                  confirm={{ title: "Delete this product?", message: "If it appears in any past order it is hidden from the shop (archived) instead, so order history is kept.", confirmLabel: "Delete product" }}
                  action={() => deleteProduct(id)}
                  redirectTo="/admin/products"
                >
                  <Trash2 /> Delete product
                </ActionButton>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>

      <div data-savebar className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <p className="min-w-0 text-xs text-slate-600" aria-live="polite">
          {dirty ? <span className="font-medium text-amber-700">Unsaved changes</span> : id ? "All changes saved" : "New product"}
        </p>
        <div className="flex items-center gap-2">
          <Link href="/admin/products" className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm text-slate-600 hover:bg-slate-100">
            {id ? "Back to list" : "Cancel"}
          </Link>
          <Button type="submit" loading={saving}>
            <Save /> {id ? "Save changes" : "Create product"}
          </Button>
        </div>
      </div>
      {confirmDialog}
    </form>
  );
}
