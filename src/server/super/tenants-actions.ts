"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, json } from "@/server/db";
import { requireSuperAction, requireSuperRole } from "@/server/auth/guards";
import { hashPassword, passwordPolicy, PASSWORD_MAX, PASSWORD_MIN } from "@/server/auth/password";
import { revokeSessions } from "@/server/auth/session";
import { audit } from "@/server/audit";
import { revalidateTenantContent } from "@/server/content/cache";
import { revalidateTenant } from "@/server/revalidate";
import { deleteObject } from "@/server/storage/r2";
import { r2Configured } from "@/config/env";
import { ROOT_DOMAIN } from "@/config/site";
import { getCategory } from "@/lib/categories";
import { getTemplateMeta } from "@/templates/registry";
import { parseSettings, tenantSettingsSchema } from "@/lib/tenant-settings";
import { foreignKeys } from "@/server/settings/store";
import { log, errorFields } from "@/lib/log";
import { normalizePkPhone } from "@/lib/utils";
import { fail, fromZod, success, type ActionResult } from "@/lib/action-result";
import { buildTenantSettings, isValidSlug, migrateTenantSections, sectionRowsForTemplate, validateHostname, validateSubdomain } from "@/server/super/provision";
import { checkDomainStatus, type DomainStatus } from "@/server/super/domain-status";
import { superFailure } from "@/server/super/errors";
import type { SuperUser } from "@/generated/prisma/client";

/* ---------------- schemas ---------------- */

const hostnameEntry = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("subdomain"), value: z.string().trim().max(63) }),
  z.object({ kind: z.literal("custom"), value: z.string().trim().max(253) }),
]);
export type HostnameEntry = z.infer<typeof hostnameEntry>;

/** Empty, or a syntactically valid e-mail address (checked after trimming). */
const optionalEmail = z
  .string()
  .trim()
  .max(120)
  .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email address")
  .default("");

const contactSchema = z.object({
  phone: z.string().trim().max(30).default(""),
  whatsapp: z.string().trim().max(30).default(""),
  email: optionalEmail,
  city: z.string().trim().max(60).default(""),
  address: z.string().trim().max(200).default(""),
});

const createTenantSchema = z.object({
  name: z.string().trim().min(2, "Business name is required").max(80),
  slug: z.string().trim().min(3, "Slug must be at least 3 characters").max(64),
  category: z.string().min(1, "Choose a category"),
  templateId: z.string().min(1, "Choose a template"),
  hostnames: z.array(hostnameEntry).min(1, "Add at least one hostname").max(10),
  status: z.enum(["DRAFT", "ACTIVE"]).default("DRAFT"),
  owner: z.object({
    name: z.string().trim().min(2, "Owner name is required").max(80),
    username: z.string().trim().min(3, "Username must be at least 3 characters").max(40),
    password: z.string().min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters`).max(PASSWORD_MAX),
    email: optionalEmail.optional(),
  }),
  contact: contactSchema.default({ phone: "", whatsapp: "", email: "", city: "", address: "" }),
  urduEnabled: z.boolean().default(false),
  /** language a first-time visitor sees; "ur" needs Urdu enabled */
  defaultLang: z.enum(["en", "ur"]).default("en"),
});
export type CreateTenantInput = z.infer<typeof createTenantSchema>;

const updateBasicsSchema = z.object({
  name: z.string().trim().min(2, "Business name is required").max(80),
  status: z.enum(["DRAFT", "ACTIVE", "SUSPENDED"]),
  /** omitted = keep the current flag (a client that does not send it must not turn a demo into a customer site) */
  isDemo: z.boolean().optional(),
  urduEnabled: z.boolean().default(false),
  /** omitted = keep the current default language */
  defaultLang: z.enum(["en", "ur"]).optional(),
  contact: contactSchema,
});
export type UpdateTenantBasicsInput = z.infer<typeof updateBasicsSchema>;

/* ---------------- helpers ---------------- */

function superAudit(user: SuperUser, input: { tenantId?: string | null; action: string; entity?: string; entityId?: string; meta?: Record<string, unknown> }) {
  return audit({ actorKind: "SUPER", actorId: user.id, actorName: user.name, ...input });
}

/**
 * Every tenant mutation (create, status, domains, template, users, delete) is SUPERADMIN-only.
 * EDITORs manage blog posts and leads; they must not be able to suspend or delete a customer's website.
 */
async function requireTenantManager(): Promise<SuperUser> {
  const user = await requireSuperAction();
  requireSuperRole(user, ["SUPERADMIN"]);
  return user;
}

/** Suspending a website must also end every admin session on it, so nobody keeps working in a suspended admin. */
async function onSuspended(tenantId: string, previous: string | undefined, next: string) {
  if (next !== "SUSPENDED" || previous === "SUSPENDED") return 0;
  const revoked = await revokeSessions({ tenantId });
  log.info("tenant.suspended", { tenantId, revoked });
  return revoked;
}

function resolveHostname(entry: HostnameEntry): { ok: true; hostname: string } | { ok: false; error: string } {
  if (entry.kind === "subdomain") {
    const r = validateSubdomain(entry.value, ROOT_DOMAIN);
    if (!r.ok) return r;
    return validateHostname(`${r.label}.${ROOT_DOMAIN}`, ROOT_DOMAIN);
  }
  return validateHostname(entry.value, ROOT_DOMAIN);
}

function normalisePhones<T extends { phone: string; whatsapp: string }>(c: T): T {
  return {
    ...c,
    phone: c.phone ? (normalizePkPhone(c.phone) ?? c.phone) : "",
    whatsapp: c.whatsapp ? (normalizePkPhone(c.whatsapp) ?? c.whatsapp) : "",
  };
}

const USERNAME = /^[a-z0-9][a-z0-9._-]{2,39}$/;

/* ---------------- create ---------------- */

export async function createTenant(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireTenantManager();
    const parsed = createTenantSchema.safeParse(input);
    if (!parsed.success) return fromZod(parsed.error);
    const d = parsed.data;

    const slug = d.slug.toLowerCase();
    if (!isValidSlug(slug)) return fail("Invalid slug.", { slug: "Use lowercase letters, digits and hyphens." });
    if (!getCategory(d.category)) return fail("Unknown category.", { category: "Unknown category." });
    const meta = getTemplateMeta(d.templateId);
    if (!meta) return fail("Unknown template.", { templateId: "Template not found in the registry." });
    if (meta.category !== d.category) return fail("Template does not belong to the selected category.", { templateId: "Choose a template from this category." });

    const username = d.owner.username.toLowerCase();
    if (!USERNAME.test(username)) return fail("Invalid username.", { "owner.username": "Use lowercase letters, digits, dots, dashes or underscores." });
    const pw = passwordPolicy(d.owner.password, { username });
    if (pw) return fail(pw, { "owner.password": pw });

    const hostnames: string[] = [];
    for (const [i, entry] of d.hostnames.entries()) {
      const r = resolveHostname(entry);
      if (!r.ok) return fail(r.error, { [`hostnames.${i}`]: r.error });
      if (hostnames.includes(r.hostname)) return fail("Duplicate hostname.", { [`hostnames.${i}`]: "This hostname is listed twice." });
      hostnames.push(r.hostname);
    }

    const [slugTaken, domainTaken] = await Promise.all([
      db.tenant.findUnique({ where: { slug }, select: { id: true } }),
      db.domain.findFirst({ where: { hostname: { in: hostnames } }, select: { hostname: true } }),
    ]);
    if (slugTaken) return fail("Slug already in use.", { slug: "This slug is already taken." });
    if (domainTaken) {
      const idx = hostnames.indexOf(domainTaken.hostname);
      return fail(`${domainTaken.hostname} is already assigned to another website.`, { [`hostnames.${idx}`]: "Already in use." });
    }

    const built = buildTenantSettings(meta, { contact: normalisePhones(d.contact), urduEnabled: d.urduEnabled });
    const settings = { ...built, languages: { ...built.languages, defaultLang: d.urduEnabled ? d.defaultLang : ("en" as const) } };
    const passwordHash = await hashPassword(d.owner.password);

    const tenant = await db.$transaction(async (tx) => {
      const t = await tx.tenant.create({
        data: { slug, name: d.name, category: d.category, templateId: meta.id, status: d.status, settings: json(settings) },
      });
      await tx.domain.createMany({ data: hostnames.map((hostname, i) => ({ tenantId: t.id, hostname, isPrimary: i === 0 })) });
      await tx.tenantUser.create({
        data: { tenantId: t.id, username, passwordHash, name: d.owner.name, email: d.owner.email || null, role: "OWNER" },
      });
      const rows = sectionRowsForTemplate(meta);
      if (rows.length) await tx.siteSection.createMany({ data: rows.map((r) => ({ tenantId: t.id, ...r })) });
      return t;
    });

    // The section rows were written outside src/server/content/actions.ts: expire the tenant's content cache now.
    revalidateTenantContent(tenant.id);
    await superAudit(user, { tenantId: tenant.id, action: "tenant.create", entity: "Tenant", entityId: tenant.id, meta: { slug, templateId: meta.id, hostnames } });
    revalidateTenant(tenant.id, { hosts: hostnames }); // a host may have been cached as "not set up"
    revalidatePath("/super/tenants");
    return success("Website created.", { id: tenant.id });
  } catch (e) {
    return superFailure(e, "tenant.create");
  }
}

/* ---------------- basics / status ---------------- */

export async function updateTenantBasics(id: string, input: unknown): Promise<ActionResult> {
  try {
    const user = await requireTenantManager();
    const parsed = updateBasicsSchema.safeParse(input);
    if (!parsed.success) return fromZod(parsed.error);
    const tenant = await db.tenant.findUnique({ where: { id } });
    if (!tenant) return fail("Website not found.");
    const current = parseSettings(tenant.settings);
    const contact = normalisePhones(parsed.data.contact);
    const settings = tenantSettingsSchema.parse({
      ...current,
      contact: { ...current.contact, ...contact },
      languages: {
        ...current.languages,
        urduEnabled: parsed.data.urduEnabled,
        // Urdu can be the default language only while Urdu is enabled
        defaultLang: parsed.data.urduEnabled ? (parsed.data.defaultLang ?? current.languages.defaultLang) : "en",
      },
    });
    // tenantSettingsSchema.parse drops keys it does not know (settings.legal, marketing drafts …): carry them over
    await db.tenant.update({
      where: { id },
      data: { name: parsed.data.name, status: parsed.data.status, isDemo: parsed.data.isDemo ?? tenant.isDemo, settings: json({ ...foreignKeys(tenant.settings), ...settings }) },
    });
    const revoked = await onSuspended(id, tenant.status, parsed.data.status);
    await superAudit(user, { tenantId: id, action: "tenant.update", entity: "Tenant", entityId: id, meta: { status: parsed.data.status, ...(revoked ? { revokedSessions: revoked } : {}) } });
    revalidateTenant(id);
    return success(revoked ? `Website updated and suspended; ${revoked} admin session(s) signed out.` : "Website updated.");
  } catch (e) {
    return superFailure(e, "tenant.updateBasics");
  }
}

export async function setTenantStatus(id: string, status: "DRAFT" | "ACTIVE" | "SUSPENDED"): Promise<ActionResult> {
  try {
    const user = await requireTenantManager();
    if (!["DRAFT", "ACTIVE", "SUSPENDED"].includes(status)) return fail("Invalid status.");
    const tenant = await db.tenant.findUnique({ where: { id }, select: { status: true } });
    if (!tenant) return fail("Website not found.");
    await db.tenant.update({ where: { id }, data: { status } });
    const revoked = await onSuspended(id, tenant.status, status);
    await superAudit(user, { tenantId: id, action: `tenant.status.${status.toLowerCase()}`, entity: "Tenant", entityId: id, meta: { from: tenant.status, ...(revoked ? { revokedSessions: revoked } : {}) } });
    revalidateTenant(id);
    return success(revoked ? `Website suspended; ${revoked} admin session(s) signed out.` : `Website is now ${status.toLowerCase()}.`);
  } catch (e) {
    return superFailure(e, "tenant.status");
  }
}

/* ---------------- domains ---------------- */

export async function addDomain(tenantId: string, entry: unknown): Promise<ActionResult> {
  try {
    const user = await requireTenantManager();
    const parsed = hostnameEntry.safeParse(entry);
    if (!parsed.success) return fromZod(parsed.error);
    const r = resolveHostname(parsed.data);
    if (!r.ok) return fail(r.error, { value: r.error });
    const tenant = await db.tenant.findUnique({ where: { id: tenantId }, select: { id: true, _count: { select: { domains: true } } } });
    if (!tenant) return fail("Website not found.");
    const taken = await db.domain.findUnique({ where: { hostname: r.hostname }, select: { tenantId: true } });
    if (taken) return fail(taken.tenantId === tenantId ? "This hostname is already attached." : "Hostname is assigned to another website.", { value: "Already in use." });
    await db.domain.create({ data: { tenantId, hostname: r.hostname, isPrimary: tenant._count.domains === 0 } });
    await superAudit(user, { tenantId, action: "domain.add", entity: "Domain", entityId: r.hostname });
    revalidateTenant(tenantId, { hosts: [r.hostname] }); // drop a cached "unknown host" for the new name
    return success(`${r.hostname} added.`);
  } catch (e) {
    return superFailure(e, "tenant.domainAdd");
  }
}

export async function removeDomain(tenantId: string, domainId: string): Promise<ActionResult> {
  try {
    const user = await requireTenantManager();
    const domains = await db.domain.findMany({ where: { tenantId }, orderBy: { createdAt: "asc" } });
    const target = domains.find((d) => d.id === domainId);
    if (!target) return fail("Domain not found.");
    if (domains.length <= 1) return fail("A website must keep at least one hostname.");
    await db.$transaction(async (tx) => {
      await tx.domain.delete({ where: { id: domainId } });
      if (target.isPrimary) {
        const next = domains.find((d) => d.id !== domainId)!;
        await tx.domain.update({ where: { id: next.id }, data: { isPrimary: true } });
      }
    });
    await superAudit(user, { tenantId, action: "domain.remove", entity: "Domain", entityId: target.hostname });
    revalidateTenant(tenantId, { hosts: [target.hostname] }); // the removed name must stop serving this site
    return success(`${target.hostname} removed.`);
  } catch (e) {
    return superFailure(e, "tenant.domainRemove");
  }
}

export async function setPrimaryDomain(tenantId: string, domainId: string): Promise<ActionResult> {
  try {
    const user = await requireTenantManager();
    const target = await db.domain.findFirst({ where: { id: domainId, tenantId } });
    if (!target) return fail("Domain not found.");
    await db.$transaction([
      db.domain.updateMany({ where: { tenantId }, data: { isPrimary: false } }),
      db.domain.update({ where: { id: domainId }, data: { isPrimary: true } }),
    ]);
    await superAudit(user, { tenantId, action: "domain.primary", entity: "Domain", entityId: target.hostname });
    revalidateTenant(tenantId); // admin links, feed URLs and the super panel use the primary hostname
    return success(`${target.hostname} is now the primary hostname.`);
  } catch (e) {
    return superFailure(e, "tenant.domainPrimary");
  }
}

/**
 * Live status of one hostname (DNS records + HTTPS health probe), for the "Check" button of the Domains panel.
 * Read-only: nothing is stored or audited. See src/server/super/domain-status.ts.
 */
export async function checkDomain(tenantId: string, domainId: string): Promise<ActionResult<DomainStatus>> {
  try {
    await requireTenantManager();
    if (typeof tenantId !== "string" || typeof domainId !== "string") return fail("Domain not found.");
    const target = await db.domain.findFirst({ where: { id: domainId, tenantId }, select: { hostname: true } });
    if (!target) return fail("Domain not found.");
    const status = await checkDomainStatus(target.hostname, ROOT_DOMAIN);
    return success(status.advice, status);
  } catch (e) {
    return superFailure(e, "tenant.domainCheck");
  }
}

/* ---------------- template ---------------- */

export async function changeTemplate(tenantId: string, templateId: string): Promise<ActionResult> {
  try {
    const user = await requireTenantManager();
    const tenant = await db.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) return fail("Website not found.");
    const meta = getTemplateMeta(templateId);
    if (!meta) return fail("Template not found.");
    if (meta.category !== tenant.category) return fail("Only templates from the same category can be applied.");
    if (meta.id === tenant.templateId) return fail("This template is already active.");
    const result = await db.$transaction(async (tx) => {
      await tx.tenant.update({ where: { id: tenantId }, data: { templateId: meta.id } });
      return migrateTenantSections(tx, tenantId, meta.id);
    });
    // migrateTenantSections rewrote SiteSection rows: the public site must not serve the old template's sections.
    revalidateTenantContent(tenantId);
    await superAudit(user, { tenantId, action: "tenant.template", entity: "Tenant", entityId: tenantId, meta: { from: tenant.templateId, to: meta.id, ...result } });
    revalidateTenant(tenantId);
    return success(`Template changed to ${meta.name}. Kept ${result.kept}, added ${result.added}, removed ${result.removed} section(s).`);
  } catch (e) {
    return superFailure(e, "tenant.template");
  }
}

/* ---------------- users ---------------- */

const addUserSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  username: z.string().trim().min(3, "Username must be at least 3 characters").max(40),
  email: z.string().trim().max(120).optional().or(z.literal("")),
  password: z.string().min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters`).max(PASSWORD_MAX),
  role: z.enum(["OWNER", "ADMIN", "STAFF"]).default("ADMIN"),
});
export type AddTenantUserInput = z.infer<typeof addUserSchema>;

export async function addTenantUser(tenantId: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireTenantManager();
    const parsed = addUserSchema.safeParse(input);
    if (!parsed.success) return fromZod(parsed.error);
    const username = parsed.data.username.toLowerCase();
    if (!USERNAME.test(username)) return fail("Invalid username.", { username: "Use lowercase letters, digits, dots, dashes or underscores." });
    const pw = passwordPolicy(parsed.data.password, { username });
    if (pw) return fail(pw, { password: pw });
    const tenant = await db.tenant.findUnique({ where: { id: tenantId }, select: { id: true } });
    if (!tenant) return fail("Website not found.");
    const exists = await db.tenantUser.findUnique({ where: { tenantId_username: { tenantId, username } }, select: { id: true } });
    if (exists) return fail("Username already exists for this website.", { username: "Already taken." });
    const row = await db.tenantUser.create({
      data: { tenantId, username, name: parsed.data.name, email: parsed.data.email || null, role: parsed.data.role, passwordHash: await hashPassword(parsed.data.password) },
    });
    await superAudit(user, { tenantId, action: "tenantUser.create", entity: "TenantUser", entityId: row.id, meta: { username, role: row.role } });
    return success("User added.", { id: row.id });
  } catch (e) {
    return superFailure(e, "tenant.userAdd");
  }
}

export async function resetTenantUserPassword(tenantId: string, userId: string, password: string): Promise<ActionResult> {
  try {
    const user = await requireTenantManager();
    const target = await db.tenantUser.findFirst({ where: { id: userId, tenantId } });
    if (!target) return fail("User not found.");
    if (typeof password !== "string") return fail("Invalid request.");
    const pw = passwordPolicy(password, { username: target.username });
    if (pw) return fail(pw);
    await db.$transaction([
      db.tenantUser.update({ where: { id: userId }, data: { passwordHash: await hashPassword(password), failedLogins: 0, lockedUntil: null } }),
      db.session.deleteMany({ where: { tenantUserId: userId } }),
    ]);
    await superAudit(user, { tenantId, action: "tenantUser.resetPassword", entity: "TenantUser", entityId: userId });
    return success(`Password reset for ${target.username}. Existing sessions were signed out.`);
  } catch (e) {
    return superFailure(e, "tenant.userReset");
  }
}

export async function toggleTenantUser(tenantId: string, userId: string, isActive: boolean): Promise<ActionResult> {
  try {
    const user = await requireTenantManager();
    if (typeof isActive !== "boolean") return fail("Invalid request.");
    const target = await db.tenantUser.findFirst({ where: { id: userId, tenantId } });
    if (!target) return fail("User not found.");
    if (!isActive && target.role === "OWNER" && target.isActive) {
      const owners = await db.tenantUser.count({ where: { tenantId, role: "OWNER", isActive: true } });
      if (owners <= 1) return fail("Cannot deactivate the last active owner.");
    }
    await db.$transaction([
      db.tenantUser.update({ where: { id: userId }, data: { isActive } }),
      ...(isActive ? [] : [db.session.deleteMany({ where: { tenantUserId: userId } })]),
    ]);
    await superAudit(user, { tenantId, action: isActive ? "tenantUser.activate" : "tenantUser.deactivate", entity: "TenantUser", entityId: userId });
    return success(isActive ? "User activated." : "User deactivated.");
  } catch (e) {
    return superFailure(e, "tenant.userToggle");
  }
}

/* ---------------- delete ---------------- */

export async function deleteTenant(id: string, confirmName: string): Promise<ActionResult> {
  try {
    const user = await requireTenantManager();
    const tenant = await db.tenant.findUnique({ where: { id }, select: { id: true, name: true, slug: true, domains: { select: { hostname: true } } } });
    if (!tenant) return fail("Website not found.");
    if ((confirmName ?? "").trim() !== tenant.name) return fail("Type the website name exactly to confirm.");

    // Collect the uploaded files first, delete the rows (everything cascades from Tenant), then remove the files:
    // a failed database delete must never leave a live website without its images.
    const keys = r2Configured ? (await db.media.findMany({ where: { tenantId: id }, select: { key: true } })).map((m) => m.key) : [];
    await db.tenant.delete({ where: { id } });
    // Best effort, 8 at a time; a failure is logged and never fails the delete. Without R2 (local dev) nothing runs.
    let objectsDeleted = 0;
    for (let i = 0; i < keys.length; i += 8) {
      const batch = await Promise.allSettled(keys.slice(i, i + 8).map((k) => deleteObject(k)));
      batch.forEach((r, j) => {
        if (r.status === "fulfilled") objectsDeleted++;
        else log.warn("tenant.delete.r2Failed", { key: keys[i + j], ...errorFields(r.reason) });
      });
    }
    // Sections cascaded away with the tenant; drop the cached copy so a re-created host never sees stale rows.
    revalidateTenantContent(id);
    // Its cached pages and host lookups must stop serving the deleted website at once.
    revalidateTenant(id, { hosts: tenant.domains.map((d) => d.hostname) });
    await superAudit(user, { tenantId: null, action: "tenant.delete", entity: "Tenant", entityId: id, meta: { slug: tenant.slug, name: tenant.name, hostnames: tenant.domains.map((d) => d.hostname), objectsDeleted } });
    revalidatePath("/super/tenants");
    return success(`"${tenant.name}" was deleted.`);
  } catch (e) {
    return superFailure(e, "tenant.delete");
  }
}
