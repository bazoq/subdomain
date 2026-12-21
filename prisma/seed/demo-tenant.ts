/**
 * One demo website (`demo-<templateId>.<rootDomain>`): the tenant row, its hostname and owner login, then its demo
 * content. Shared by `prisma/seed.ts` (all demos, from a developer machine) and the super admin's "Refresh demo
 * content" (one demo per request, on the deployed app), so both always write exactly the same demo.
 *
 * The template's index in the registry (not its position in the current selection) picks the demo phone and the
 * category photo offset, so seeding one template alone or all of them gives the same result.
 */
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { getCategory } from "@/lib/categories";
import { DEFAULT_HOURS } from "@/lib/tenant-settings";
import { buildTenantSettings } from "@/server/super/provision";
import { TEMPLATES } from "@/templates/registry";
import type { TemplateMeta } from "@/templates/types";
import { forgeDemoPayments } from "./blades-01";
import {
  DEMO_DATA_VERSION,
  demoAddress,
  demoAddressUr,
  demoCityUr,
  demoHoursFor,
  demoMapEmbed,
  demoNameUr,
  demoSocialFor,
  fillDemoSectionImages,
  galleryAlbumsFor,
  repairDemoMenuSizes,
  repairDemoVariantPrices,
  resetDemoContent,
  seedCategoryData,
} from "./demo-data";
import { seedInboxData } from "./inbox";
import { provisionTenantSections, resetTenantSections } from "./sections";

const json = <T,>(v: T) => v as unknown as Prisma.InputJsonValue;

export const DEMO_PHONES = ["+923001234567", "+923211234567", "+923331234567", "+923451234567", "+923121234567", "+923041234567"];

export interface DemoTenantOptions {
  rootDomain: string;
  /**
   * Owner password hash. Given (the seed): the `demo` owner is created with it, or an existing one gets it back.
   * Omitted (super admin refresh): an existing owner keeps its password (it is only unlocked); a missing owner is not
   * created, so no account with an unknown password appears.
   */
  ownerHash?: string;
  /** Replace the demo content even when the tenant is already at DEMO_DATA_VERSION. */
  force?: boolean;
  /**
   * Settings keys taken over from the tenant's current settings instead of the demo defaults (the super refresh keeps
   * `marketing` and `notifications`, which only the platform owner sets on a demo).
   */
  keepSettingsKeys?: readonly string[];
}

export interface DemoTenantResult {
  tenantId: string;
  hostname: string;
  existed: boolean;
  /** the demo content was replaced (stale version, or `force`) */
  reseeded: boolean;
}

/** Create or refresh the demo website of one template. Throws on an unknown category. */
export async function upsertDemoTenant(db: PrismaClient, meta: TemplateMeta, opts: DemoTenantOptions): Promise<DemoTenantResult> {
  const category = getCategory(meta.category);
  if (!category) throw new Error(`Template ${meta.id} has unknown category ${meta.category}`);
  const i = Math.max(0, TEMPLATES.findIndex((t) => t.id === meta.id));
  const slug = `demo-${meta.id}`;
  const hostname = `${slug}.${opts.rootDomain}`;
  const city = meta.demo.city || "Lahore";
  const phone = DEMO_PHONES[i % DEMO_PHONES.length];
  // a separate WhatsApp line, so the contact block and footer do not list the same number twice
  const whatsapp = DEMO_PHONES[(i + 3) % DEMO_PHONES.length];
  // No SEO title/description: the category description is platform feature copy (English only, e.g. "live
  // kitchen order board"), so the site falls back to the localized describeTenant / defaultTitle, or to the
  // template's own customer-facing `defaultSettings.seo`.
  const built = buildTenantSettings(meta, {
    // the address has no city: the contact block and footer append the city themselves (Urdu pages: addressUr / cityUr)
    contact: {
      phone,
      whatsapp,
      email: `hello@${slug}.pk`,
      address: demoAddress(city, meta.category),
      city,
      addressUr: demoAddressUr(city, meta.category),
      cityUr: demoCityUr(city),
      mapEmbedUrl: demoMapEmbed(city),
    },
    urduEnabled: true,
    hours: demoHoursFor(meta.id) ?? DEFAULT_HOURS,
  });
  const hasSocial = Object.values(built.social ?? {}).some(Boolean);
  // profile links named after the business (not the bare platform home pages) and the Urdu business name
  const nameUr = demoNameUr(meta.demo.name);
  const settings: Record<string, unknown> = {
    ...built,
    social: hasSocial ? built.social : demoSocialFor(meta.demo.name),
    business: { ...built.business, ...(nameUr && !built.business?.nameUr ? { nameUr } : {}) },
    // blades-01 sells COD-off swords and made-to-order pieces with advances: its demo needs a prepaid method
    // (a placeholder bank account that says "do not send money"; see forgeDemoPayments)
    ...(meta.id === "blades-01" ? { payments: forgeDemoPayments() } : {}),
  };

  // tenant + hostname + owner in one transaction; content afterwards (idempotent, may be large)
  const { tenant, existed, stale, current } = await db.$transaction(
    async (tx) => {
      const existing = await tx.tenant.findUnique({ where: { slug }, select: { id: true, settings: true } });
      const prev = (existing?.settings ?? null) as Record<string, unknown> | null;
      const prevVersion = prev?.demoDataVersion;
      for (const k of opts.keepSettingsKeys ?? []) if (prev && prev[k] !== undefined) settings[k] = prev[k];
      // `demoDataVersion` is stored next to the settings (the app's read schema ignores unknown keys): the version of
      // prisma/seed/demo-data.ts the content was seeded with. It is bumped only after the content is written.
      const data = { name: meta.demo.name, category: meta.category, templateId: meta.id, isDemo: true, status: "ACTIVE" as const, settings: json(prevVersion === undefined ? settings : { ...settings, demoDataVersion: prevVersion }) };
      const t = existing ? await tx.tenant.update({ where: { id: existing.id }, data }) : await tx.tenant.create({ data: { slug, ...data } });

      // hostname (re-point if another tenant somehow owns it)
      const domain = await tx.domain.findUnique({ where: { hostname } });
      if (!domain) await tx.domain.create({ data: { tenantId: t.id, hostname, isPrimary: true } });
      else if (domain.tenantId !== t.id) await tx.domain.update({ where: { id: domain.id }, data: { tenantId: t.id, isPrimary: true } });

      if (opts.ownerHash) {
        await tx.tenantUser.upsert({
          where: { tenantId_username: { tenantId: t.id, username: "demo" } },
          create: { tenantId: t.id, username: "demo", name: "Demo Owner", email: `owner@${slug}.pk`, role: "OWNER", passwordHash: opts.ownerHash },
          update: { passwordHash: opts.ownerHash, isActive: true, failedLogins: 0, lockedUntil: null },
        });
      } else {
        await tx.tenantUser.updateMany({ where: { tenantId: t.id, username: "demo" }, data: { isActive: true, failedLogins: 0, lockedUntil: null } });
      }
      return { tenant: t, existed: Boolean(existing), stale: Boolean(existing) && (opts.force || prevVersion !== DEMO_DATA_VERSION), current: prevVersion === DEMO_DATA_VERSION };
      // The seed runs from a developer machine against a remote database: each round trip can take
      // hundreds of ms, so Prisma's 5 s default for interactive transactions is far too tight.
    },
    { maxWait: 30_000, timeout: 120_000 },
  );

  // demo content from an older version of prisma/seed/demo-data.ts is replaced (idempotent: once per version)
  // The section rows are part of that content: they are re-provisioned from the template's current defaults
  // (copy, order, footer links; provisionTenantSections alone never updates an existing row), and
  // fillDemoSectionImages then picks their photos again.
  if (stale) {
    await resetDemoContent(db, tenant.id);
    await resetTenantSections(db, tenant.id, meta.id);
  } else {
    await provisionTenantSections(db, tenant.id, meta.id);
  }
  await seedCategoryData(db, tenant.id, meta.category, { templateId: meta.id, city, albums: galleryAlbumsFor(meta.sections) });
  await fillDemoSectionImages(db, tenant.id, meta.category, meta.sections, i, { templateId: meta.id, refresh: stale });
  await repairDemoMenuSizes(db, tenant.id);
  await repairDemoVariantPrices(db, tenant.id);
  const restaurant = (settings.restaurant ?? {}) as { dineIn?: boolean };
  await seedInboxData(db, tenant.id, meta.category, meta.demo.name, { dineIn: restaurant.dineIn });
  if (!current || stale) await db.tenant.update({ where: { id: tenant.id }, data: { settings: json({ ...settings, demoDataVersion: DEMO_DATA_VERSION }) } });
  return { tenantId: tenant.id, hostname, existed, reseeded: stale };
}
