import { requireTenantAdmin } from "@/server/auth/guards";
import { db } from "@/server/db";
import { PageHeader } from "@/components/ui/card";
import { ProductForm } from "@/components/admin/ecommerce/product-form";
import { categoryOptions } from "@/components/admin/ecommerce/category-options";

export default async function NewProductPage() {
  const ctx = await requireTenantAdmin();
  const cats = await db.productCategory.findMany({ where: { tenantId: ctx.tenant.id }, select: { id: true, parentId: true, sortOrder: true, isActive: true, name: true } });
  return (
    <>
      <PageHeader title="Add product" backHref="/admin/products" />
      <ProductForm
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
