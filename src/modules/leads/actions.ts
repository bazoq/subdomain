"use server";

/**
 * REFERENCE public form action: any visitor on a tenant host can submit a lead.
 * Tenant from host -> honeypot -> rate limit -> zod -> per-form enrichment/verification
 * -> duplicate guard -> create -> best-effort owner notification.
 */
import { refreshAdmin } from "@/server/revalidate";
import { z } from "zod";
import { db, json } from "@/server/db";
import { requireTenantAdminAction } from "@/server/auth/guards";
import { audit } from "@/server/audit";
import type { TenantContext } from "@/server/tenant";
import { ls, t, ui, type Lang, type LocalizedString } from "@/lib/i18n";
import { formatPKR } from "@/lib/utils";
import { fail, success, type ActionResult } from "@/lib/action-result";
import { notifyNewLead } from "@/server/notify";
import { currentLang } from "@/server/site";
import { publicFailure, publicFormGuard, publicMessages, publicZodFailure } from "@/modules/shared/public-form";
import { rateLimit } from "@/server/rate-limit";
import { log, errorFields } from "@/lib/log";
import { LEAD_RATE_LIMITS, PHONE_LIMIT_MESSAGE, formKeyAllowed, leadPhoneBucket } from "./form-keys";
import { ISO_DATE, normalizeContactPhone, parseExtraFields, zEmailOptional, zPhone } from "@/modules/shared/validation";

const leadSchema = z.object({
  formKey: z.string().regex(/^[a-z][a-z0-9_]{1,39}$/, "Invalid form").default("contact"),
  name: z.string().trim().min(2, "Please enter your name").max(80),
  phone: zPhone,
  email: zEmailOptional,
  subject: z.string().trim().max(150).optional().or(z.literal("")),
  message: z.string().trim().max(3000).optional().or(z.literal("")),
  website: z.string().max(200).optional(), // honeypot (must be empty)
  /** extra form-specific fields as a JSON string (flat object) */
  extra: z.string().max(8000).optional(),
  fileIds: z.string().max(400).optional(), // comma separated Media ids (private uploads)
});

const DUPLICATE_WINDOW_MS = 2 * 60_000;
const MAX_FILES = 5;

type Enriched = { extra: Record<string, string>; subject?: string; error?: ActionResult<never> };

/**
 * Verify ids that public forms echo back (property, plan, service …) against the tenant and
 * replace client-supplied labels with the canonical DB values so admins never see spoofed data.
 */
async function enrichExtra(tc: TenantContext, formKey: string, extra: Record<string, string>, lang: "en" | "ur"): Promise<Enriched> {
  const out = { ...extra };
  const tenantId = tc.tenant.id;

  if (formKey === "property_inquiry" && out.propertyId) {
    const p = await db.property.findFirst({ where: { id: out.propertyId, tenantId, isActive: true }, select: { title: true, slug: true, price: true, purpose: true, priceUnit: true, location: true, city: true } });
    if (!p) return { extra: out, error: fail(t(publicMessages.unavailable, lang)) };
    const title = t(p.title as LocalizedString, "en");
    out.propertyTitle = title;
    out.slug = p.slug;
    out.price = `${formatPKR(p.price, { compact: true })}${p.priceUnit === "MONTHLY" || p.purpose === "RENT" ? "/month" : ""}`;
    out.location = `${p.location}, ${p.city}`;
    return { extra: out, subject: `Inquiry: ${title}` };
  }

  if (formKey === "gym_trial") {
    if (out.planId) {
      const plan = await db.membershipPlan.findFirst({ where: { id: out.planId, tenantId }, select: { name: true, price: true, period: true } });
      if (plan) out.plan = `${t(plan.name as LocalizedString, "en")} – ${formatPKR(plan.price)} / ${plan.period.toLowerCase()}`;
      else {
        delete out.planId;
        delete out.plan;
      }
    }
    return { extra: out };
  }

  if (formKey === "quote") {
    if (out.serviceId && out.serviceId !== "other") {
      const s = await db.service.findFirst({ where: { id: out.serviceId, tenantId }, select: { name: true } });
      if (s) out.service = t(s.name as LocalizedString, "en");
      else delete out.serviceId;
    }
    const qty = Number.parseInt(out.quantity ?? "", 10);
    if (!Number.isFinite(qty) || qty <= 0 || qty > 10_000_000) delete out.quantity;
    else out.quantity = String(qty);
    if (out.deadline && !ISO_DATE.test(out.deadline)) delete out.deadline;
    return { extra: out, subject: out.service ? `Quote: ${out.service}` : out.service_other || out.service ? `Quote: ${out.service_other ?? out.service}` : "Quote request" };
  }

  if (formKey === "consultation") {
    if (out.preferredDate && !ISO_DATE.test(out.preferredDate)) delete out.preferredDate;
    return { extra: out, subject: out.practiceArea ? `Consultation: ${out.practiceArea}` : "Consultation request" };
  }

  if (formKey === "employer_request") {
    const n = Number.parseInt(out.count ?? "", 10);
    if (!Number.isFinite(n) || n <= 0 || n > 100_000) delete out.count;
    else out.count = String(n);
    return { extra: out, subject: out.company ? `Employer request: ${out.company}` : "Employer request" };
  }

  return { extra: out };
}

/** Extra fields each form marks as required (`*`), keyed by the `extra` key (input name without "x_"). */
const REQUIRED_EXTRA: Record<string, { key: string; msg: LocalizedString; ok?: (x: Record<string, string>) => boolean }[]> = {
  // not "fitness goal": yoga/wellness studios use the same form (their field label is "Your goal")
  gym_trial: [{ key: "goal", msg: ls("Please select your goal.", "براہ کرم اپنا مقصد منتخب کریں۔") }],
  quote: [
    { key: "service", msg: ls("Please choose what you need printed.", "براہ کرم منتخب کریں کہ کیا پرنٹ کروانا ہے۔"), ok: (x) => !!(x.serviceId || x.service) },
    { key: "quantity", msg: ls("Please enter the quantity.", "براہ کرم تعداد درج کریں۔"), ok: (x) => Number.parseInt(x.quantity ?? "", 10) > 0 },
  ],
  employer_request: [
    { key: "company", msg: ls("Please enter your company name.", "براہ کرم اپنی کمپنی کا نام درج کریں۔") },
    { key: "positions", msg: ls("Please enter the positions you need.", "براہ کرم مطلوبہ آسامیاں درج کریں۔") },
  ],
};

function requiredExtraErrors(formKey: unknown, rawExtra: unknown, lang: Lang): Record<string, string> {
  const rules = typeof formKey === "string" ? REQUIRED_EXTRA[formKey] : undefined;
  if (!rules) return {};
  const extra = parseExtraFields(typeof rawExtra === "string" ? rawExtra : undefined);
  const out: Record<string, string> = {};
  for (const r of rules) if (!(r.ok ? r.ok(extra) : !!extra[r.key]?.trim())) out[r.key] = t(r.msg, lang);
  return out;
}

export async function submitLead(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const raw = Object.fromEntries(fd);
  const parsed = leadSchema.safeParse(raw);
  // Validation runs before the rate limiter (as before), in the page language, and reports every missing field
  // at once. `currentLang` is request-cached, so the guard below reuses the same lookup.
  const vLang = await currentLang();
  const extraErrors = requiredExtraErrors(parsed.success ? parsed.data.formKey : raw.formKey, raw.extra, vLang);
  if (!parsed.success) {
    const res = publicZodFailure(parsed.error, vLang, { formKey: t(publicMessages.unavailable, vLang) });
    return res.ok ? res : fail(res.message, { ...extraErrors, ...res.fieldErrors });
  }
  const extraMsgs = Object.values(extraErrors);
  // a single missing extra field names itself in the banner (forms that do not render extra-field errors inline)
  if (extraMsgs.length) return fail(extraMsgs.length === 1 && extraMsgs[0] ? extraMsgs[0] : t(publicMessages.fixFields, vLang), extraErrors);
  const d = parsed.data;

  // One budget per IP for ALL lead forms of the tenant (finding 2-A: a per-form-key bucket was reset by rotating the key).
  const guard = await publicFormGuard({ ...LEAD_RATE_LIMITS.ip, honeypot: d.website });
  if (!guard.ok) return guard.result;
  const { tc, lang } = guard;

  // Only the forms this tenant actually renders (contact + its modules' forms; custom_cake for bakeries only). Any other
  // key is a forged request: answer with the bilingual "unavailable" message instead of storing it.
  if (!formKeyAllowed(tc, d.formKey)) return fail(t(publicMessages.unavailable, lang));

  try {
    const phone = normalizeContactPhone(d.phone);
    if (!phone) return fail(t(publicMessages.fixFields, lang), { phone: t(publicMessages.invalidPhone, lang) });

    // ...and per phone number (rotating IPs does not flood one number's inbox entries either); fails open like the IP limit
    try {
      const rl = await rateLimit({ bucket: leadPhoneBucket(phone), limit: LEAD_RATE_LIMITS.phone.limit, windowSec: LEAD_RATE_LIMITS.phone.windowSec, tenantId: tc.tenant.id });
      if (!rl.ok) return fail(t(PHONE_LIMIT_MESSAGE, lang));
    } catch (err) {
      log.error("public_form.ratelimit_unavailable", { bucket: "form:phone", tenantId: tc.tenant.id, ...errorFields(err) });
    }

    const enriched = await enrichExtra(tc, d.formKey, parseExtraFields(d.extra), lang);
    if (enriched.error) return enriched.error;
    const subject = (d.subject || enriched.subject || "").slice(0, 150) || null;
    const message = d.message || null;

    // only accept private files uploaded for this tenant
    let fileIds = d.fileIds ? d.fileIds.split(",").map((s) => s.trim()).filter(Boolean).slice(0, MAX_FILES) : [];
    if (fileIds.length) {
      const owned = await db.media.findMany({ where: { id: { in: fileIds }, tenantId: tc.tenant.id, visibility: "PRIVATE", confirmed: true }, select: { id: true } });
      fileIds = owned.map((m) => m.id);
    }

    // duplicate-submit guard (double click / retry): same form, phone and message within 2 minutes
    const dup = await db.lead.findFirst({
      where: { tenantId: tc.tenant.id, formKey: d.formKey, phone, message, createdAt: { gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) } },
      select: { id: true },
    });
    if (dup) return success(t(ui.thankYou, lang));

    const lead = await db.lead.create({
      data: {
        tenantId: tc.tenant.id,
        formKey: d.formKey,
        name: d.name,
        phone,
        email: d.email || null,
        subject,
        message,
        data: json({ ...enriched.extra, lang }),
        fileIds,
        source: "website",
      },
    });
    void notifyNewLead(tc, { kind: "lead", id: lead.id, formKey: d.formKey, name: d.name, phone, email: d.email || null, subject, message, fields: enriched.extra, fileCount: fileIds.length });
    return success(t(ui.thankYou, lang));
  } catch (e) {
    return publicFailure(lang, e);
  }
}

/* ---------------- admin ---------------- */

const statusSchema = z.enum(["NEW", "CONTACTED", "IN_PROGRESS", "CLOSED", "SPAM"]);

export async function updateLeadStatus(id: string, status: string, notes?: string): Promise<ActionResult> {
  try {
    const ctx = await requireTenantAdminAction();
    const s = statusSchema.safeParse(status);
    if (!s.success) return fail("Invalid status.");
    const { count } = await db.lead.updateMany({
      where: { id, tenantId: ctx.tenant.id },
      data: { status: s.data, ...(notes !== undefined ? { notes: notes.slice(0, 2000) || null } : {}) },
    });
    if (!count) return fail("Not found.");
    await audit({ tenantId: ctx.tenant.id, actorKind: "TENANT", actorId: ctx.user.id, actorName: ctx.user.name, action: "lead.status", entity: "Lead", entityId: id, meta: { status: s.data } });
    refreshAdmin(); // inbox data only: re-render the admin page, keep public pages cached
    return success("Updated.");
  } catch (e) {
    return fail((e as Error).message);
  }
}

export async function deleteLead(id: string): Promise<ActionResult> {
  try {
    const ctx = await requireTenantAdminAction();
    const { count } = await db.lead.deleteMany({ where: { id, tenantId: ctx.tenant.id } });
    if (!count) return fail("Not found.");
    await audit({ tenantId: ctx.tenant.id, actorKind: "TENANT", actorId: ctx.user.id, actorName: ctx.user.name, action: "lead.delete", entity: "Lead", entityId: id });
    refreshAdmin(); // inbox data only: re-render the admin page, keep public pages cached
    return success("Deleted.");
  } catch (e) {
    return fail((e as Error).message);
  }
}
