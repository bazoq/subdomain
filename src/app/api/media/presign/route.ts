import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertSameOrigin, resolveActor } from "@/server/api-auth";
import { MediaError, requestUpload } from "@/server/storage/media";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { cookies } from "next/headers";
import { getCurrentTenant } from "@/server/tenant";
import { ls, resolveLang, t, type Lang } from "@/lib/i18n";
import { log, errorFields } from "@/lib/log";
import { publicUploadAllowed } from "@/server/storage/public-uploads";

const MAX_BODY = 4 * 1024;

/** What a website visitor sees when the upload cannot start for a server-side reason (storage down or unset, quota). */
const UPLOAD_UNAVAILABLE = ls(
  "File upload is not available right now. Please try again later, or contact us on WhatsApp.",
  "فی الحال فائل اپ لوڈ نہیں ہو سکتی۔ براہ کرم بعد میں کوشش کریں یا واٹس ایپ پر رابطہ کریں۔",
);
const TOO_MANY = ls("Too many uploads. Try again later.", "بہت زیادہ اپ لوڈز۔ براہ کرم کچھ دیر بعد کوشش کریں۔");
/** A visitor upload into a folder no form of this store uses (security 8-A). */
const NOT_HERE = ls("File upload is not available on this website.", "اس ویب سائٹ پر فائل اپ لوڈ دستیاب نہیں۔");
const FAILED = ls("Upload failed. Please try again.", "اپ لوڈ ناکام رہا۔ براہ کرم دوبارہ کوشش کریں۔");

const bodySchema = z.object({
  mime: z.string().min(3).max(100),
  size: z.number().int().positive().max(1024 * 1024 * 1024),
  visibility: z.enum(["PUBLIC", "PRIVATE"]).default("PUBLIC"),
  folder: z.string().regex(/^[a-z0-9_-]{1,32}$/).default("general"),
  alt: z.string().max(200).optional(),
  /** super admin may upload on behalf of a tenant */
  tenantId: z.string().regex(/^[a-z0-9]{1,64}$/i).optional(),
});

export async function POST(req: NextRequest) {
  const cross = assertSameOrigin(req);
  if (cross) return cross;
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return NextResponse.json({ error: "Invalid request" }, { status: 413 });
  const actor = await resolveActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  // visitors (job applicants, prescription and quote uploads) get messages in the page language; admins keep English
  const lang = actor.kind === "PUBLIC" ? await visitorLang() : "en";

  const ip = await clientIp();
  const rl = await rateLimit({
    bucket: `upload:${actor.kind}:${ip}`,
    limit: actor.kind === "PUBLIC" ? 10 : 120,
    windowSec: 600,
    tenantId: "tenantId" in actor ? actor.tenantId : null,
  });
  if (!rl.ok) {
    return NextResponse.json({ error: t(TOO_MANY, lang) }, { status: 429, headers: { "Retry-After": String(rl.retryAfterSec ?? 60) } });
  }
  if (actor.kind === "PUBLIC") {
    // visitors: also a daily budget per IP, so one address cannot keep uploading 25 MB files all day
    const daily = await rateLimit({ bucket: `upload:PUBLIC:day:${ip}`, limit: 30, windowSec: 86_400, tenantId: actor.tenantId });
    if (!daily.ok) return NextResponse.json({ error: t(TOO_MANY, lang) }, { status: 429, headers: { "Retry-After": String(daily.retryAfterSec ?? 3600) } });
  }

  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (actor.kind === "PUBLIC") {
    // only the upload purposes of this store's own public forms (prescriptions, CVs, print files, payment proofs …)
    const tc = await getCurrentTenant();
    if (!tc || tc.tenant.id !== actor.tenantId || !publicUploadAllowed(tc, parsed.data.folder)) return NextResponse.json({ error: t(NOT_HERE, lang) }, { status: 403 });
  }

  try {
    const result = await requestUpload(actor, parsed.data);
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof MediaError) {
      if (actor.kind !== "PUBLIC") return NextResponse.json({ error: e.message }, { status: e.status });
      // server-side causes ("File storage is not configured", quota) stay in the log, not on the visitor's screen
      if (e.status >= 500 || e.status === 413) {
        log.warn("media.presign.unavailable", { tenantId: actor.tenantId, status: e.status, reason: e.message });
        return NextResponse.json({ error: t(UPLOAD_UNAVAILABLE, lang) }, { status: e.status });
      }
      return NextResponse.json({ error: lang === "ur" && e.ur ? e.ur : e.message }, { status: e.status });
    }
    log.error("media.presign.failed", errorFields(e));
    return NextResponse.json({ error: actor.kind === "PUBLIC" ? t(FAILED, lang) : "Upload failed" }, { status: 500 });
  }
}

/** The visitor's page language (same rule as `currentLang` in server/site, without loading the site renderer). */
async function visitorLang(): Promise<Lang> {
  const [jar, tc] = await Promise.all([cookies(), getCurrentTenant()]);
  return tc ? resolveLang(jar.get("sf_lang")?.value, tc.settings.languages) : "en";
}
