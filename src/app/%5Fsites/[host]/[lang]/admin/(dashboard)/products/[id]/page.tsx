import { notFound } from "next/navigation";
import { requireTenantAdmin } from "@/server/auth/guards";
import { db } from "@/server/db";
import { PageHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProductForm, type ProductFormValue } from "@/components/admin/ecommerce/product-form";
import { categoryOptions } from "@/components/admin/ecommerce/category-options";
import { asLocalized, asOptions, parseAttributes, toPaymentRules } from "@/modules/ecommerce/mappers";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const [ctx, { id }] = await Promise.all([requireTenantAdmin(), params]);
  const [product, cats, orderLines] = await Promise.all([
    db.product.findFirst({ where: { id, tenantId: ctx.tenant.id }, include: { variants: { orderBy: { id: "asc" } } } }),
    db.productCategory.findMany({ where: { tenantId: ctx.tenant.id }, select: { id: true, parentId: true, sortOrder: true, isActive: true, name: true } }),
    db.orderItem.count({ where: { tenantId: ctx.tenant.id, productId: id } }),
  ]);
  if (!product) notFound();
  const { attributes, specs } = parseAttributes(product.attributes);
  const seo = (product.seo && typeof product.seo === "object" && !Array.isArray(product.seo) ? product.seo : {}) as { title?: string; description?: string };
  const rules = toPaymentRules(product);

  const initial: ProductFormValue = {
    name: asLocalized(product.name),
    slug: product.slug,
    categoryId: product.categoryId ?? "",
    shortDesc: asLocalized(product.shortDesc),
    description: asLocalized(product.description),
    price: product.price,
    comparePrice: product.comparePrice,
    costPrice: product.costPrice,
    sku: product.sku ?? "",
    stock: product.stock,
    trackStock: product.trackStock,
    images: product.images,
    tags: product.tags,
    attributes,
    specs,
    variants: product.variants.map((v) => ({ id: v.id, name: v.name, options: asOptions(v.options), price: v.price, sku: v.sku ?? "", stock: v.stock, imageUrl: v.imageUrl ?? "", isActive: v.isActive })),
    requiresPrescription: product.requiresPrescription,
    genericName: product.genericName ?? "",
    manufacturer: product.manufacturer ?? "",
    dosageForm: product.dosageForm ?? "",
    strength: product.strength ?? "",
    isFeatured: product.isFeatured,
    isActive: product.isActive,
    seoTitle: typeof seo.title === "string" ? seo.title : "",
    seoDescription: typeof seo.description === "string" ? seo.description : "",
    codAllowed: rules.codAllowed,
    madeToOrder: rules.madeToOrder,
    leadTimeDays: rules.leadTimeDays,
    advanceType: rules.advanceType,
    advanceValue: rules.advanceValue,
  };

  return (
    <>
      <PageHeader
        title={initial.name.en || "Edit product"}
        description={`/shop/${product.slug}${orderLines ? ` · in ${orderLines} order line${orderLines === 1 ? "" : "s"}` : ""}`}
        backHref="/admin/products"
        actions={
          <>
            {!product.isActive ? <Badge tone="default">Hidden</Badge> : <Badge tone="success">Active</Badge>}
            {rules.madeToOrder ? <Badge tone="purple">Made to order</Badge> : null}
            {!rules.codAllowed ? <Badge tone="warning">No COD</Badge> : null}
          </>
        }
      />
      <ProductForm
        key={product.updatedAt.toISOString()}
        id={product.id}
        initial={initial}
        categories={categoryOptions(cats)}
        urduEnabled={ctx.settings.languages.urduEnabled}
        isMedical={ctx.category.modules.includes("medical")}
        lowStockThreshold={ctx.settings.commerce.lowStockThreshold}
        storeCodEnabled={ctx.settings.commerce.codEnabled}
        showBladePresets={ctx.category.key === "blades"}
      />
    </>
  );
}
