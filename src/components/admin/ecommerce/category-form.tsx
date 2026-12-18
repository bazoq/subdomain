"use client";

/**
 * Category add / edit dialog: EN/UR name, slug, parent (any level up to 3 deep; never itself or its own
 * sub-categories), sort order, visibility, image, EN/UR intro text and SEO title / description.
 */
import * as React from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/input";
import { ImageField } from "@/components/admin/uploader";
import { useToast } from "@/components/ui/toast";
import { saveCategory } from "@/modules/ecommerce/admin-actions";
import { descendantIds, MAX_CATEGORY_DEPTH, categoryDepth, subtreeHeight } from "@/modules/ecommerce/category-tree";
import { SEO_LIMITS } from "@/modules/ecommerce/admin-helpers";
import type { LocalizedString } from "@/lib/i18n";
import { cn, slugify } from "@/lib/utils";

export interface CategoryFormValue {
  name: LocalizedString;
  slug: string;
  parentId: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
  description: LocalizedString;
  seoTitle: LocalizedString;
  seoDescription: LocalizedString;
}

/** One category for the parent picker (tree order, "Swords › Katana" label). */
export interface CategoryPick {
  id: string;
  parentId: string | null;
  sortOrder: number;
  label: string;
}

export const emptyCategory: CategoryFormValue = {
  name: { en: "" },
  slug: "",
  parentId: "",
  imageUrl: "",
  sortOrder: 0,
  isActive: true,
  description: { en: "" },
  seoTitle: { en: "" },
  seoDescription: { en: "" },
};

function Count({ n, ideal }: { n: number; ideal: number }) {
  return <span className={cn("tabular-nums", n > ideal ? "text-amber-700" : "text-slate-500")}>{n} / {ideal}</span>;
}

export function CategoryFormButton({
  id,
  initial,
  tree,
  urduEnabled,
  variant = "default",
  size,
  label,
  parentId,
  icon,
  ariaLabel,
}: {
  id?: string;
  initial?: CategoryFormValue;
  /** every category of the store (for the parent picker) */
  tree: CategoryPick[];
  urduEnabled: boolean;
  variant?: "default" | "outline" | "ghost" | "secondary";
  size?: "sm" | "default";
  label?: string;
  /** new sub-category: pre-selected parent */
  parentId?: string;
  icon?: "plus" | "edit";
  /** accessible name when the visible text is short ("Edit", "Sub") */
  ariaLabel?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const fresh = React.useCallback(() => (initial ? initial : { ...emptyCategory, parentId: parentId ?? "" }), [initial, parentId]);
  const [value, setValue] = React.useState<CategoryFormValue>(fresh);
  const [slugTouched, setSlugTouched] = React.useState(!!id);
  const [saving, setSaving] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const toast = useToast();
  const router = useRouter();

  // parents that keep the tree valid: not itself, not below itself, not deeper than the limit
  const excluded = React.useMemo(() => (id ? descendantIds(tree, id) : new Set<string>()), [id, tree]);
  const height = id ? subtreeHeight(tree, id) : 0;
  const parents = tree.filter((p) => p.id !== id && !excluded.has(p.id) && categoryDepth(tree, p.id) + 1 + height <= MAX_CATEGORY_DEPTH - 1);

  function openDialog() {
    setValue(fresh());
    setSlugTouched(!!id);
    setErrors({});
    setOpen(true);
  }

  const setLoc = (k: "name" | "description" | "seoTitle" | "seoDescription", lang: "en" | "ur", v: string) => setValue((p) => ({ ...p, [k]: { ...p[k], [lang]: v } }));

  async function save() {
    setSaving(true);
    const res = await saveCategory(id ?? null, { ...value, parentId: value.parentId || null, slug: slugify(value.slug) || value.slug });
    setSaving(false);
    if (res.ok) {
      toast.push("success", res.message ?? "Saved");
      setOpen(false);
      router.refresh();
    } else {
      setErrors(res.fieldErrors ?? {});
      toast.push("error", res.message);
    }
  }

  const err = (k: string) => errors[k] ?? errors[`${k}.en`];

  return (
    <>
      <Button type="button" variant={variant} size={size ?? (id ? "sm" : "default")} onClick={openDialog} aria-label={ariaLabel}>
        {icon === "edit" ? <Pencil /> : !id ? <Plus /> : null}
        {icon === "edit" ? <span className="max-sm:sr-only">Edit</span> : (label ?? (id ? "Edit" : "Add category"))}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={id ? "Edit category" : parentId ? "Add sub-category" : "Add category"}
        className="sm:max-w-2xl"
        footer={
          <>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={() => void save()} loading={saving}>
              Save
            </Button>
          </>
        }
      >
        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <div className={cn("grid gap-4", urduEnabled && "sm:grid-cols-2")}>
            <Field label="Name" error={err("name")} required>
              <Input
                value={value.name.en}
                maxLength={120}
                onChange={(e) => {
                  const v = e.target.value;
                  setValue((p) => ({ ...p, name: { ...p.name, en: v }, slug: slugTouched ? p.slug : slugify(v) }));
                }}
                placeholder="e.g. Katana"
              />
            </Field>
            {urduEnabled ? (
              <div dir="rtl" lang="ur">
                <Field label="Name (اردو)" error={errors["name.ur"]}>
                  <Input className="font-urdu" value={value.name.ur ?? ""} onChange={(e) => setLoc("name", "ur", e.target.value)} placeholder="مثلاً کٹانا" />
                </Field>
              </div>
            ) : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Slug" error={errors.slug} help={`/shop/c/${value.slug || "…"}`} required>
              <Input
                dir="ltr"
                value={value.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setValue({ ...value, slug: e.target.value.toLowerCase() });
                }}
                onBlur={(e) => setValue({ ...value, slug: slugify(e.target.value) })}
              />
            </Field>
            <Field label="Parent category" error={errors.parentId} help={`Up to ${MAX_CATEGORY_DEPTH} levels, e.g. Swords › Japanese › Katana.`}>
              <Select value={value.parentId} onChange={(e) => setValue({ ...value, parentId: e.target.value })}>
                <option value="">None (top level)</option>
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <Field label="Sort order" error={errors.sortOrder} help="Lower numbers come first. The arrows in the list do this for you.">
              <Input type="number" min={0} max={9999} inputMode="numeric" value={value.sortOrder} onChange={(e) => setValue({ ...value, sortOrder: Math.max(0, Math.floor(Number(e.target.value)) || 0) })} />
            </Field>
            <div className="sm:pt-7">
              <Switch checked={value.isActive} onChange={(v) => setValue({ ...value, isActive: v })} label="Visible in shop" description="Off = paused: this category, its sub-categories and all their products are hidden from the store (shop, search, product pages, sitemap, feeds, checkout). Uncategorised products stay visible." />
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-700">Image (optional)</p>
            <ImageField label="Category image" value={value.imageUrl} onChange={(url) => setValue({ ...value, imageUrl: url })} folder="categories" aspect="aspect-square" className="max-w-[160px]" />
          </div>
          <fieldset className="space-y-4 rounded-lg border border-slate-200 p-3">
            <legend className="px-1 text-sm font-medium text-slate-700">Category page text</legend>
            <div className={cn("grid gap-4", urduEnabled && "sm:grid-cols-2")}>
              <Field label="Intro text" error={err("description")} help="Shown under the title on the category page; also used for Google when the SEO description is empty.">
                <Textarea className="min-h-[90px]" maxLength={2000} value={value.description.en} onChange={(e) => setLoc("description", "en", e.target.value)} />
              </Field>
              {urduEnabled ? (
                <div dir="rtl" lang="ur">
                  <Field label="Intro text (اردو)" error={errors["description.ur"]}>
                    <Textarea className="font-urdu min-h-[90px]" maxLength={2000} value={value.description.ur ?? ""} onChange={(e) => setLoc("description", "ur", e.target.value)} />
                  </Field>
                </div>
              ) : null}
            </div>
          </fieldset>
          <fieldset className="space-y-4 rounded-lg border border-slate-200 p-3">
            <legend className="px-1 text-sm font-medium text-slate-700">SEO (optional)</legend>
            <div className={cn("grid gap-4", urduEnabled && "sm:grid-cols-2")}>
              <Field label="SEO title" error={err("seoTitle")} help={<Count n={value.seoTitle.en.length} ideal={SEO_LIMITS.title.ideal} />}>
                <Input maxLength={SEO_LIMITS.title.max} value={value.seoTitle.en} onChange={(e) => setLoc("seoTitle", "en", e.target.value)} placeholder={value.name.en ? `${value.name.en} · Shop` : ""} />
              </Field>
              {urduEnabled ? (
                <div dir="rtl" lang="ur">
                  <Field label="SEO title (اردو)" error={errors["seoTitle.ur"]} help={<Count n={(value.seoTitle.ur ?? "").length} ideal={SEO_LIMITS.title.ideal} />}>
                    <Input className="font-urdu" maxLength={SEO_LIMITS.title.max} value={value.seoTitle.ur ?? ""} onChange={(e) => setLoc("seoTitle", "ur", e.target.value)} />
                  </Field>
                </div>
              ) : null}
              <Field label="SEO description" error={err("seoDescription")} help={<Count n={value.seoDescription.en.length} ideal={SEO_LIMITS.description.ideal} />}>
                <Textarea className="min-h-[70px]" maxLength={SEO_LIMITS.description.max} value={value.seoDescription.en} onChange={(e) => setLoc("seoDescription", "en", e.target.value)} />
              </Field>
              {urduEnabled ? (
                <div dir="rtl" lang="ur">
                  <Field label="SEO description (اردو)" error={errors["seoDescription.ur"]} help={<Count n={(value.seoDescription.ur ?? "").length} ideal={SEO_LIMITS.description.ideal} />}>
                    <Textarea className="font-urdu min-h-[70px]" maxLength={SEO_LIMITS.description.max} value={value.seoDescription.ur ?? ""} onChange={(e) => setLoc("seoDescription", "ur", e.target.value)} />
                  </Field>
                </div>
              ) : null}
            </div>
          </fieldset>
        </form>
      </Dialog>
    </>
  );
}
