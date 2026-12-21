"use client";

/**
 * Bakery custom cake request → Lead (formKey "custom_cake") via submitLead.
 * Extra fields use the x_ prefix and are collected into the `extra` JSON; the reference image is a private upload (Media id in `fileIds`).
 * Option values stay English (the owner's inbox reads the same in any site language); only the visible labels follow the page language.
 * With JS the form is submitted from onSubmit through a transition (the native `action=` stays for no-JS), so a server validation error does not clear what the visitor typed
 * (React 19 resets an uncontrolled form after every form action).
 */
import * as React from "react";
import { useActionState } from "react";
import { submitLead } from "@/modules/leads/actions";
import { FileField } from "@/components/admin/uploader";
import { idle } from "@/lib/action-result";
import { ls, t, ui, type LocalizedString } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { localizedValidityProps } from "@/lib/form-validity";
import { rs } from "../strings";
import type { RestaurantCtx } from "../types";
import { sizeLabel } from "./item-customizer";

const OCCASIONS: LocalizedString[] = [
  ls("Birthday", "سالگرہ"),
  ls("Wedding", "شادی"),
  ls("Anniversary", "شادی کی سالگرہ"),
  ls("Engagement", "منگنی"),
  ls("Baby shower", "بے بی شاور"),
  ls("Eid", "عید"),
  ls("Graduation", "گریجویشن"),
  ls("Corporate", "کارپوریٹ"),
  ls("Other", "دیگر"),
];
const FLAVOURS: LocalizedString[] = [
  ls("Chocolate fudge", "چاکلیٹ فج"),
  ls("Vanilla", "ونیلا"),
  ls("Red velvet", "ریڈ ویلویٹ"),
  ls("Black forest", "بلیک فاریسٹ"),
  ls("Pineapple", "پائن ایپل"),
  ls("Coffee", "کافی"),
  ls("Lotus biscoff", "لوٹس بسکوف"),
  ls("Strawberry", "اسٹرابیری"),
  ls("Other", "دیگر"),
];
const WEIGHTS = ["1 lb", "2 lb", "3 lb", "4 lb", "5 lb", "6 lb", "8 lb", "10 lb"];
const MULTI_TIER = ls("Multi-tier", "کئی منزلہ");

/** Bulk orders (Eid, weddings, events): the event occasions first, and what is wanted instead of flavour / weight / message. */
const BULK_OCCASIONS = ["Eid", "Wedding", "Engagement", "Corporate", "Birthday", "Anniversary", "Other"].map((en) => OCCASIONS.find((o) => o.en === en)!);
const BULK_ITEMS: LocalizedString[] = [
  ls("Mithai boxes", "مٹھائی کے ڈبے"),
  ls("Cakes", "کیک"),
  ls("Mithai and cakes", "مٹھائی اور کیک"),
  ls("Dessert table", "ڈیزرٹ ٹیبل"),
  ls("Other", "دیگر"),
];
/** "for 50 to 5,000 guests": the servings cap of a single cake (500) is far too low for a bulk order. */
const BULK_MAX = 5000;

const copy = {
  servingsPh: ls("e.g. 12", "مثلاً 12"),
  // no "!" in Urdu: the input is dir=auto, so the empty field (and its placeholder) resolves to LTR and the mark jumped to the wrong side
  messagePh: ls("Happy Birthday Ayesha!", "سالگرہ مبارک عائشہ"),
  send: ls("Send request", "درخواست بھیجیں"),
  chooseImage: ls("Choose an image", "تصویر منتخب کریں"),
  detailsPh: ls("Design, colours, theme, allergies, pickup or delivery…", "ڈیزائن، رنگ، تھیم، الرجی، پک اپ یا ڈیلیوری…"),
  items: ls("What do you need?", "آپ کو کیا چاہیے؟"),
  quantity: ls("Guests or boxes (approx.)", "مہمان یا ڈبے (تقریباً)"),
  quantityPh: ls("e.g. 200", "مثلاً 200"),
  bulkDetailsPh: ls("Items and box sizes, packing, delivery address, budget…", "آئٹمز اور ڈبوں کا سائز، پیکنگ، ڈیلیوری کا پتہ، بجٹ…"),
};

/**
 * `variant="bulk"`: the same lead form for bulk / event orders (a bakery that frames /custom-cake as "Bulk orders for Eid,
 * weddings & events"): occasion starts on Eid, an items choice (mithai boxes / cakes / dessert table), "Guests or boxes"
 * up to 5,000, and no flavour, weight or cake-message fields. The default ("cake") is the custom cake request.
 */
export function CustomCakeForm({ ctx, className, variant = "cake" }: { ctx: RestaurantCtx; className?: string; variant?: "cake" | "bulk" }) {
  const lang = ctx.lang;
  const bulk = variant === "bulk";
  const [state, action, pending] = useActionState(submitLead, idle);
  const [fileId, setFileId] = React.useState("");
  const formRef = React.useRef<HTMLFormElement>(null);
  const uid = React.useId();
  const fid = (k: string) => `${uid}-${k}`;

  // after a successful submission, clear the form (deferred so it runs as a callback, not synchronously in the effect)
  React.useEffect(() => {
    if (!state.ok) return;
    const id = window.setTimeout(() => {
      formRef.current?.reset();
      setFileId("");
    }, 0);
    return () => window.clearTimeout(id);
  }, [state]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const form = e.currentTarget;
    const extra: Record<string, string> = {};
    for (const el of Array.from(form.elements)) {
      const input = el as HTMLInputElement;
      if (input.name?.startsWith("x_") && input.value) extra[input.name.slice(2)] = input.value;
    }
    (form.elements.namedItem("extra") as HTMLInputElement).value = JSON.stringify(extra);
    const fd = new FormData(form);
    React.startTransition(() => action(fd));
  }

  const fieldError = (k: string) => (!state.ok && state.fieldErrors?.[k]) || null;
  const err = (k: string) => {
    const msg = fieldError(k);
    return msg ? (
      <p id={`${fid(k)}-err`} className="mt-1 text-xs text-red-600" role="alert">
        {msg}
      </p>
    ) : null;
  };
  const aria = (k: string) => ({ id: fid(k), "aria-invalid": fieldError(k) ? true : undefined, "aria-describedby": fieldError(k) ? `${fid(k)}-err` : undefined });
  const label = (k: string, text: string) => (
    <label htmlFor={fid(k)} className="mb-1 block text-sm font-medium">
      {text}
    </label>
  );
  const today = new Date();
  const minDate = new Date(today.getTime() + 86_400_000).toISOString().slice(0, 10);

  return (
    <form ref={formRef} action={action} onSubmit={onSubmit} className={cn("space-y-5", className)} dir={ctx.dir} {...localizedValidityProps(lang)}>
      <input type="hidden" name="formKey" value="custom_cake" />
      <input type="hidden" name="extra" value="" />
      <input type="hidden" name="subject" value={bulk ? "Bulk order request" : "Custom cake request"} />
      <input type="hidden" name="fileIds" value={fileId} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

      {state.message ? (
        <div role={state.ok ? "status" : "alert"} className={cn("rounded-[var(--t-radius)] border px-4 py-3 text-sm text-t-fg", state.ok ? "border-emerald-500/40 bg-emerald-500/10" : "border-red-500/40 bg-red-500/10")}>
          {state.message}
        </div>
      ) : null}

      {bulk ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            {label("occasion", t(rs.occasion, lang))}
            <select id={fid("occasion")} name="x_occasion" className="t-input" defaultValue="Eid">
              {BULK_OCCASIONS.map((o) => (
                <option key={o.en} value={o.en}>
                  {t(o, lang)}
                </option>
              ))}
            </select>
          </div>
          <div>
            {label("items", t(copy.items, lang))}
            <select id={fid("items")} name="x_items" className="t-input" defaultValue={BULK_ITEMS[0].en}>
              {BULK_ITEMS.map((o) => (
                <option key={o.en} value={o.en}>
                  {t(o, lang)}
                </option>
              ))}
            </select>
          </div>
          <div>
            {label("quantity", t(copy.quantity, lang))}
            <input id={fid("quantity")} name="x_quantity" type="number" min={1} max={BULK_MAX} className="t-input" placeholder={t(copy.quantityPh, lang)} />
          </div>
          <div>
            {label("dateNeeded", t(rs.dateNeeded, lang))}
            <input id={fid("dateNeeded")} name="x_dateNeeded" type="date" min={minDate} required className="t-input" />
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            {label("occasion", t(rs.occasion, lang))}
            <select id={fid("occasion")} name="x_occasion" className="t-input" defaultValue="Birthday">
              {OCCASIONS.map((o) => (
                <option key={o.en} value={o.en}>
                  {t(o, lang)}
                </option>
              ))}
            </select>
          </div>
          <div>
            {label("flavour", t(rs.flavour, lang))}
            <select id={fid("flavour")} name="x_flavour" className="t-input" defaultValue="Chocolate fudge">
              {FLAVOURS.map((o) => (
                <option key={o.en} value={o.en}>
                  {t(o, lang)}
                </option>
              ))}
            </select>
          </div>
          <div>
            {label("weight", t(rs.weight, lang))}
            {/* "2 lb" is shown as "2 پاؤنڈ" in Urdu (a plain "2 lb" run bidi-flipped to "lb 2" inside the RTL select) */}
            <select id={fid("weight")} name="x_weight" className="t-input" defaultValue="2 lb">
              {WEIGHTS.map((o) => (
                <option key={o} value={o}>
                  {sizeLabel(o, lang)}
                </option>
              ))}
              <option value={MULTI_TIER.en}>{t(MULTI_TIER, lang)}</option>
            </select>
          </div>
          <div>
            {label("servings", t(rs.servings, lang))}
            <input id={fid("servings")} name="x_servings" type="number" min={1} max={500} className="t-input" placeholder={t(copy.servingsPh, lang)} />
          </div>
          <div>
            {label("dateNeeded", t(rs.dateNeeded, lang))}
            <input id={fid("dateNeeded")} name="x_dateNeeded" type="date" min={minDate} required className="t-input" />
          </div>
          <div>
            {label("messageOnCake", t(rs.messageOnCake, lang))}
            {/* dir=auto: the message takes the direction of what is typed (an English message in an Urdu page no longer shows "!Happy…") */}
            <input id={fid("messageOnCake")} name="x_messageOnCake" maxLength={80} dir="auto" className="t-input" placeholder={t(copy.messagePh, lang)} />
          </div>
        </div>
      )}

      <div>
        <p className="mb-1 block text-sm font-medium">{t(rs.referenceImage, lang)}</p>
        <FileField value={fileId} onChange={(id) => setFileId(id)} folder="cake-refs" accept=".jpg,.jpeg,.png,.webp,.pdf" label={t(copy.chooseImage, lang)} lang={lang} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          {label("name", t(ui.name, lang))}
          <input {...aria("name")} name="name" required maxLength={80} className="t-input" autoComplete="name" />
          {err("name")}
        </div>
        <div>
          {label("phone", t(ui.phone, lang))}
          <input {...aria("phone")} name="phone" type="tel" required maxLength={20} inputMode="tel" className="t-input" placeholder="03XX-XXXXXXX" autoComplete="tel" />
          {err("phone")}
        </div>
      </div>
      <div>
        {label("message", t(rs.details, lang))}
        <textarea {...aria("message")} name="message" rows={4} maxLength={3000} className="t-input" placeholder={t(bulk ? copy.bulkDetailsPh : copy.detailsPh, lang)} />
        {err("message")}
      </div>
      <button type="submit" disabled={pending} className="t-btn t-btn-primary w-full sm:w-auto disabled:opacity-60">
        {pending ? t(ui.loading, lang) : t(copy.send, lang)}
      </button>
    </form>
  );
}
