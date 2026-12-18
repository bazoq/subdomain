/**
 * Pure tenant-provisioning helpers shared by the super admin actions and the
 * database seed. This file must stay free of "server-only" / Next.js imports so
 * `tsx prisma/seed.ts` can import it.
 */
import { domainToASCII } from "node:url";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { getTemplateMeta } from "@/templates/registry";
import type { TemplateMeta } from "@/templates/types";
import { tenantSettingsSchema, type TenantSettings } from "@/lib/tenant-settings";

/** Minimal client shape accepted by the helpers (works for the root client and `$transaction` clients). */
export type ProvisionDb = Pick<PrismaClient | Prisma.TransactionClient, "siteSection">;

function asJson<T>(value: T): Prisma.InputJsonValue {
  return value as unknown as Prisma.InputJsonValue;
}

export interface SectionRowInput {
  key: string;
  sortOrder: number;
  enabled: boolean;
  data: Prisma.InputJsonValue;
}

/** SiteSection rows a fresh tenant needs for a template: one row per section with the template's default content. */
export function sectionRowsForTemplate(meta: TemplateMeta): SectionRowInput[] {
  return meta.sections.map((s, i) => ({ key: s.key, sortOrder: i, enabled: true, data: asJson(s.defaults) }));
}

/** Insert default SiteSection rows for a template (idempotent: existing keys are left untouched). */
export async function provisionTenantSections(db: ProvisionDb, tenantId: string, templateId: string): Promise<number> {
  const meta = getTemplateMeta(templateId);
  if (!meta) throw new Error(`Unknown template "${templateId}". Run \`npm run gen:templates\` first.`);
  const rows = sectionRowsForTemplate(meta);
  if (rows.length === 0) return 0;
  const res = await db.siteSection.createMany({
    data: rows.map((r) => ({ tenantId, ...r })),
    skipDuplicates: true,
  });
  return res.count;
}

/**
 * Replace ALL of a tenant's SiteSection rows with the template's current defaults (content, order, enabled).
 * Destructive: any edit made in the page builder is lost. Only the demo seed uses it, when a demo's content
 * is stale, so changed section defaults (copy, footer links, order) reach existing demo sites.
 */
export async function resetTenantSections(db: ProvisionDb, tenantId: string, templateId: string): Promise<number> {
  const meta = getTemplateMeta(templateId);
  if (!meta) throw new Error(`Unknown template "${templateId}". Run \`npm run gen:templates\` first.`);
  await db.siteSection.deleteMany({ where: { tenantId } });
  const rows = sectionRowsForTemplate(meta);
  if (rows.length === 0) return 0;
  const res = await db.siteSection.createMany({ data: rows.map((r) => ({ tenantId, ...r })) });
  return res.count;
}

/**
 * Switch a tenant to another template. Rows whose keys also exist in the new
 * template are kept (content survives), rows for unknown keys are deleted, and
 * defaults are inserted for keys the tenant does not have yet.
 */
export async function migrateTenantSections(db: ProvisionDb, tenantId: string, newTemplateId: string): Promise<{ kept: number; removed: number; added: number }> {
  const meta = getTemplateMeta(newTemplateId);
  if (!meta) throw new Error(`Unknown template "${newTemplateId}".`);
  const validKeys = new Set(meta.sections.map((s) => s.key));
  const existing = await db.siteSection.findMany({ where: { tenantId }, select: { key: true } });
  const existingKeys = new Set(existing.map((r) => r.key));
  const toRemove = existing.filter((r) => !validKeys.has(r.key)).map((r) => r.key);
  const toAdd = sectionRowsForTemplate(meta).filter((r) => !existingKeys.has(r.key));

  if (toRemove.length) await db.siteSection.deleteMany({ where: { tenantId, key: { in: toRemove } } });
  // Re-align sort order with the new template so kept sections render in the template's order.
  for (const [i, s] of meta.sections.entries()) {
    if (existingKeys.has(s.key)) await db.siteSection.updateMany({ where: { tenantId, key: s.key }, data: { sortOrder: i } });
  }
  if (toAdd.length) await db.siteSection.createMany({ data: toAdd.map((r) => ({ tenantId, ...r })), skipDuplicates: true });
  return { kept: existing.length - toRemove.length, removed: toRemove.length, added: toAdd.length };
}

export interface ContactInput {
  phone?: string;
  phone2?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  city?: string;
  /** Urdu-script address / city for Urdu pages */
  addressUr?: string;
  cityUr?: string;
  mapEmbedUrl?: string;
}

/** Build a validated TenantSettings object: schema defaults <- template defaults <- contact + language. */
export function buildTenantSettings(meta: TemplateMeta | undefined, input: { contact: ContactInput; urduEnabled: boolean; hours?: TenantSettings["hours"]; seo?: TenantSettings["seo"] }): TenantSettings {
  const base = tenantSettingsSchema.parse(meta?.defaultSettings ?? {});
  const contact = Object.fromEntries(Object.entries(input.contact).filter(([, v]) => v !== undefined && v !== "")) as ContactInput;
  return tenantSettingsSchema.parse({
    ...base,
    contact: { ...base.contact, ...contact },
    languages: { ...base.languages, urduEnabled: input.urduEnabled },
    ...(input.hours ? { hours: input.hours } : {}),
    ...(input.seo ? { seo: { ...base.seo, ...input.seo } } : {}),
  });
}

/* ---------- hostnames ---------- */

const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;
/** Subdomain labels of the platform root that never go to a tenant. */
export const RESERVED_SUBDOMAINS = ["www", "api", "admin", "super", "mail", "ftp", "app"];

type HostResult = { ok: true; hostname: string } | { ok: false; error: string };

/** "https://www.shop.pk/" → "www.shop.pk"; null when the URL carries more than a host (path, query, port, login). */
function hostFromUrl(raw: string): string | null {
  try {
    const u = new URL(raw);
    if ((u.protocol !== "http:" && u.protocol !== "https:") || u.port || u.username || u.password || u.search || u.hash || (u.pathname && u.pathname !== "/")) return null;
    return u.hostname;
  } catch {
    return null;
  }
}

/**
 * Validate a fully-qualified hostname for a tenant and return it in the form the proxy and the `Domain` table use:
 * lowercase ASCII, no trailing dot, no scheme/port/path. A pasted URL is reduced to its host; an internationalised
 * name (e.g. `café.pk`) is converted to punycode (`xn--caf-dma.pk`), which is what browsers send in the Host header.
 * Refused: wildcards, IP addresses, the platform root / www.root / reserved root subdomains, hosts two or more levels
 * below the root (the platform wildcard certificate covers one level) and `*.vercel.app`.
 */
export function validateHostname(raw: string, rootDomain: string): HostResult {
  let input = String(raw ?? "").trim();
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) {
    const host = hostFromUrl(input);
    if (!host) return { ok: false, error: "Enter a hostname only (no http://, port or path), e.g. www.example.pk." };
    input = host;
  }
  let hostname = input.toLowerCase().replace(/\.$/, "");
  if (!hostname) return { ok: false, error: "Hostname is required." };
  if (hostname.includes("*")) return { ok: false, error: "Wildcard hostnames are not supported. Add each hostname separately, e.g. example.pk and www.example.pk." };
  if (hostname.includes("/") || hostname.includes("\\") || /\s/.test(hostname)) return { ok: false, error: "Enter a hostname only (no http:// or paths)." };
  if (hostname.includes(":")) return { ok: false, error: "Hostname must not include a port." };
  if (/[^\x00-\x7f]/.test(hostname)) {
    // Unicode (IDN) → punycode. domainToASCII returns "" for names that cannot be encoded.
    const ascii = domainToASCII(hostname);
    if (!ascii) return { ok: false, error: "This internationalised domain name is not valid." };
    hostname = ascii.toLowerCase();
  }
  if (hostname.length > 253) return { ok: false, error: "Hostname is too long." };
  const labels = hostname.split(".");
  if (labels.length < 2) return { ok: false, error: "Enter a full hostname, e.g. shop.example.pk." };
  for (const l of labels) if (!LABEL.test(l)) return { ok: false, error: `"${l}" is not a valid DNS label (letters, digits and hyphens only).` };
  if (IPV4.test(hostname) || /^\d+$/.test(labels[labels.length - 1])) return { ok: false, error: "Enter a domain name, not an IP address." };
  const root = rootDomain.toLowerCase();
  if (hostname === root || hostname === `www.${root}`) return { ok: false, error: "That hostname is reserved for the platform itself." };
  if (hostname.endsWith(`.${root}`)) {
    const sub = hostname.slice(0, -(root.length + 1));
    if (sub.includes(".")) return { ok: false, error: `Only one level below ${root} is served, e.g. shop.${root}.` };
    if (RESERVED_SUBDOMAINS.includes(sub)) return { ok: false, error: `"${sub}" is reserved.` };
  }
  if (hostname === "vercel.app" || hostname.endsWith(".vercel.app")) return { ok: false, error: "*.vercel.app hosts are reserved." };
  return { ok: true, hostname };
}

/** Validate a single subdomain label (the part before .ROOT_DOMAIN). A pasted `label.<root>` is accepted too. */
export function validateSubdomain(raw: string, rootDomain?: string): { ok: true; label: string } | { ok: false; error: string } {
  let label = String(raw ?? "").trim().toLowerCase().replace(/\.$/, "");
  const root = rootDomain?.toLowerCase();
  if (root && label.endsWith(`.${root}`)) label = label.slice(0, -(root.length + 1));
  if (!label) return { ok: false, error: "Subdomain is required." };
  if (!LABEL.test(label)) return { ok: false, error: "Use letters, digits and hyphens only." };
  if (RESERVED_SUBDOMAINS.includes(label)) return { ok: false, error: `"${label}" is reserved.` };
  return { ok: true, label };
}

export function isValidSlug(slug: string) {
  return /^[a-z0-9](?:[a-z0-9-]{1,62}[a-z0-9])?$/.test(slug);
}
