import { describe, expect, it } from "vitest";
import { z } from "zod";
import { TEMPLATES } from "@/templates/registry";
import { fieldsSchema, localizedOrString, type Field } from "@/templates/fields";
import { heroSection, aboutSection, statsSection } from "@/templates/shared/sections";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StatValue } from "@/modules/shared/ui/section-blocks";
import type { StatsData } from "@/modules/shared/ui/section-types";
import { destinationsSection, areasSection, dealsSection } from "@/templates/shared/packs";
import { badgeLabel } from "@/templates/ui";
import { t } from "@/lib/i18n";
import { formatPKR } from "@/lib/utils";

/**
 * Template i18n (wave-4): every user-visible section string — including the small `eyebrow` labels and the
 * destinations/areas `note` — is a LocalizedString with English and Urdu defaults, and the schema still accepts
 * the legacy plain-string rows tenants saved while those fields were `f.text` (otherwise `normaliseSectionData`
 * would throw the whole section away and fall back to defaults).
 */

type Localized = { en: string; ur?: string };
const isLocalized = (v: unknown): v is Localized => typeof v === "object" && v !== null && typeof (v as Localized).en === "string";

/** Every `{ en }` object anywhere inside `value`, with a path for the assertion message. */
function collectLocalized(value: unknown, path: string, out: { path: string; value: Localized }[] = []) {
  if (isLocalized(value)) {
    out.push({ path, value });
    return out;
  }
  if (Array.isArray(value)) value.forEach((v, i) => collectLocalized(v, `${path}[${i}]`, out));
  else if (typeof value === "object" && value !== null) for (const [k, v] of Object.entries(value)) collectLocalized(v, `${path}.${k}`, out);
  return out;
}

/** Every field (recursing into repeaters) with its dotted path. */
function walkFields(fields: Field[], prefix = ""): { path: string; field: Field }[] {
  return fields.flatMap((f) => {
    const path = prefix + f.key;
    return f.type === "repeater" ? [{ path, field: f }, ...walkFields(f.fields, path + ".")] : [{ path, field: f }];
  });
}

describe("template registry", () => {
  it("exposes all 84 templates across 16 categories", () => {
    expect(TEMPLATES).toHaveLength(84);
    expect(new Set(TEMPLATES.map((m) => m.category)).size).toBe(16);
  });
});

describe("section defaults", () => {
  it("parse through their own schema for every template and section", () => {
    for (const meta of TEMPLATES) {
      for (const s of meta.sections) {
        const r = fieldsSchema(s.fields).safeParse(s.defaults);
        expect(r.success, `${meta.id}/${s.key}: ${r.success ? "" : r.error.issues.map((i) => i.path.join(".") + " " + i.message).join("; ")}`).toBe(true);
      }
    }
  });

  it("declare every eyebrow and destination/area note as a localized field", () => {
    for (const meta of TEMPLATES) {
      for (const s of meta.sections) {
        for (const { path, field } of walkFields(s.fields)) {
          if (field.key === "eyebrow") expect(field.type, `${meta.id}/${s.key}.${path}`).toBe("localized");
          if (field.key === "note" && (s.key === "destinations" || s.key === "areas")) expect(field.type, `${meta.id}/${s.key}.${path}`).toBe("localized");
          // hero trust badges and deal badges
          if (path === "badges.text" || path === "items.badge") expect(field.type, `${meta.id}/${s.key}.${path}`).toBe("localized");
        }
      }
    }
  });

  it("give every hero an English and an Urdu eyebrow, title and subtitle", () => {
    for (const meta of TEMPLATES) {
      const hero = meta.sections.find((s) => s.key === "hero");
      expect(hero, meta.id).toBeDefined();
      const d = hero!.defaults as Record<string, unknown>;
      for (const key of ["eyebrow", "title", "subtitle"] as const) {
        const v = d[key];
        expect(isLocalized(v), `${meta.id}/hero.${key} is not localized`).toBe(true);
        expect(t(v as Localized, "en").trim(), `${meta.id}/hero.${key}.en`).not.toBe("");
        expect((v as Localized).ur?.trim() ?? "", `${meta.id}/hero.${key}.ur`).not.toBe("");
        // Urdu must be real Urdu, not a copy of the English
        expect((v as Localized).ur, `${meta.id}/hero.${key}.ur === en`).not.toBe((v as Localized).en);
      }
    }
  });

  it("give every hero trust badge and deal badge an English and a real Urdu default", () => {
    let seen = 0;
    for (const meta of TEMPLATES) {
      for (const s of meta.sections) {
        const d = s.defaults as { badges?: { text: unknown }[]; items?: { badge?: unknown }[] };
        const values = [
          ...(s.key === "hero" ? (d.badges ?? []).map((b, i) => [`badges[${i}].text`, b.text] as const) : []),
          ...(d.items ?? []).flatMap((it, i) => ("badge" in it ? [[`items[${i}].badge`, it.badge] as const] : [])),
        ];
        for (const [path, v] of values) {
          seen++;
          const where = `${meta.id}/${s.key}.${path}`;
          expect(isLocalized(v), `${where} is not localized`).toBe(true);
          const l = v as Localized;
          if (!l.en.trim()) continue;
          expect(l.ur?.trim() ?? "", `${where}.ur`).not.toBe("");
          expect(l.ur, `${where}.ur === en`).not.toBe(l.en);
          expect(badgeLabel(l, "ur"), where).toBe(l.ur);
          expect(badgeLabel(l, "en"), where).toBe(l.en);
        }
      }
    }
    // every hero ships badges and every pizza template ships deal badges
    expect(seen).toBeGreaterThan(84);
  });

  it("ship Urdu for every non-empty localized default in every section", () => {
    const missing: string[] = [];
    for (const meta of TEMPLATES) {
      for (const s of meta.sections) {
        for (const { path, value } of collectLocalized(s.defaults, `${meta.id}/${s.key}`)) {
          if (value.en.trim() && !value.ur?.trim()) missing.push(path);
        }
      }
    }
    expect(missing, `localized defaults without Urdu:\n${missing.join("\n")}`).toEqual([]);
  });

  it("format rupee amounts in destination notes with formatPKR in both languages", () => {
    const hunza = destinationsSection.defaults.items[1];
    expect(hunza.note.en).toBe(`5 days from ${formatPKR(38_000)}`);
    expect(hunza.note.en).toContain("Rs 38,000");
    expect(hunza.note.ur).toContain(formatPKR(38_000, { lang: "ur" }));
    expect(hunza.note.ur).toContain("روپے");
    // the northern-areas blueprint overrides the destinations repeater with its own priced notes
    type Dest = typeof destinationsSection.defaults;
    const northern = TEMPLATES.map((m) => ({ id: m.id, d: m.sections.find((s) => s.key === "destinations")?.defaults as Dest | undefined })).find(
      ({ d }) => d?.items.some((it) => it.name.en === "Swat & Kalam"),
    );
    expect(northern, "a travel blueprint overriding destinations with Swat & Kalam").toBeDefined();
    for (const it of northern!.d!.items) {
      expect(it.note.en, `${northern!.id} ${it.name.en}`).toMatch(/^(\d days|Umrah) from Rs [\d,]+$/);
      expect(it.note.ur, `${northern!.id} ${it.name.en}`).toMatch(/روپے/);
    }
  });
});

describe("legacy plain-string rows", () => {
  const heroSchema = fieldsSchema(heroSection.fields);

  it("coerce a plain-string eyebrow to { en } instead of failing the whole section", () => {
    const stored = { ...heroSection.defaults, eyebrow: "Since 2012 · Lahore", title: { en: "Tenant headline", ur: "سرخی" } };
    const r = heroSchema.safeParse(stored);
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.eyebrow).toEqual({ en: "Since 2012 · Lahore" });
    // nothing else the tenant saved is lost
    expect(r.data.title).toEqual({ en: "Tenant headline", ur: "سرخی" });
    expect(t(r.data.eyebrow as Localized, "ur")).toBe("Since 2012 · Lahore"); // falls back to English
  });

  it("coerce plain-string link labels and rich text too", () => {
    const aboutSchema = fieldsSchema(aboutSection.fields);
    const r = aboutSchema.safeParse({ ...aboutSection.defaults, body: "Plain about text", cta: { label: "Call us", href: "/contact" } });
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.body).toEqual({ en: "Plain about text" });
    expect(r.data.cta).toEqual({ label: { en: "Call us" }, href: "/contact" });
  });

  it("coerce plain-string destination and area notes inside repeaters", () => {
    const dest = fieldsSchema(destinationsSection.fields).safeParse({
      ...destinationsSection.defaults,
      items: [{ name: { en: "Hunza" }, image: "", href: "/packages", note: "5 days from Rs 45,000" }],
    });
    expect(dest.success).toBe(true);
    if (dest.success) expect((dest.data as { items: { note: unknown }[] }).items[0].note).toEqual({ en: "5 days from Rs 45,000" });

    const areas = fieldsSchema(areasSection.fields).safeParse({
      ...areasSection.defaults,
      items: [{ name: "DHA", image: "", href: "/properties", note: "Plots" }],
    });
    expect(areas.success).toBe(true);
    if (areas.success) expect((areas.data as { items: { note: unknown }[] }).items[0].note).toEqual({ en: "Plots" });
  });

  it("coerce plain-string hero badges and deal badges (rows saved before they were localized)", () => {
    const hero = heroSchema.safeParse({ ...heroSection.defaults, badges: [{ text: "Cash on Delivery", icon: "Truck" }, { text: "Open till 2am", icon: "Clock" }] });
    expect(hero.success).toBe(true);
    if (!hero.success) return;
    const badges = (hero.data as { badges: { text: Localized }[] }).badges;
    expect(badges.map((b) => b.text)).toEqual([{ en: "Cash on Delivery" }, { en: "Open till 2am" }]);
    // stock English is still translated for Urdu pages; custom text falls back to English
    expect(badges.map((b) => badgeLabel(b.text, "ur"))).toEqual(["کیش آن ڈیلیوری", "Open till 2am"]);

    const deals = fieldsSchema(dealsSection.fields).safeParse({ ...dealsSection.defaults, items: [{ ...dealsSection.defaults.items[0], badge: "Save Rs 300" }] });
    expect(deals.success).toBe(true);
    if (!deals.success) return;
    const badge = (deals.data as { items: { badge: Localized }[] }).items[0].badge;
    expect(badge).toEqual({ en: "Save Rs 300" });
    expect(badgeLabel(badge, "ur")).toBe("300 روپے کی بچت");
    expect(badgeLabel(badge, "en")).toBe("Save Rs 300");
  });

  it("badgeLabel: tenant Urdu first, then stock translation, then English", () => {
    expect(badgeLabel({ en: "Cash on delivery", ur: "نقد ادائیگی" }, "ur")).toBe("نقد ادائیگی");
    expect(badgeLabel({ en: "Cash on delivery", ur: "  " }, "ur")).toBe("کیش آن ڈیلیوری");
    expect(badgeLabel({ en: "Cash on delivery", ur: "نقد ادائیگی" }, "en")).toBe("Cash on delivery");
    expect(badgeLabel("45-min delivery", "ur")).toBe("45 منٹ میں ڈیلیوری");
    expect(badgeLabel("Save Rs. 1,200", "ur")).toBe("1,200 روپے کی بچت");
    expect(badgeLabel("Most popular", "en")).toBe("Most popular");
    expect(badgeLabel({ en: "Chef's pick" }, "ur")).toBe("Chef's pick");
    expect(badgeLabel(null, "ur")).toBe("");
    expect(badgeLabel(undefined, "en")).toBe("");
  });

  it("still accepts proper localized objects and rejects other shapes", () => {
    expect(localizedOrString.parse({ en: "Hi", ur: "ہیلو" })).toEqual({ en: "Hi", ur: "ہیلو" });
    expect(localizedOrString.parse("Hi")).toEqual({ en: "Hi" });
    expect(localizedOrString.safeParse(42).success).toBe(false);
    expect(localizedOrString.safeParse({ ur: "only urdu" }).success).toBe(false);
    expect(z.object({ eyebrow: localizedOrString }).parse({ eyebrow: "" })).toEqual({ eyebrow: { en: "" } });
  });
});

describe("stats values", () => {
  /** A trailing thousand/million multiplier ("1M+", "5k") is not a word. */
  const MULTIPLIER = /(\d)[kKmM]\+?$/;
  const statsOf = () => TEMPLATES.flatMap((meta) => meta.sections.filter((s) => s.key === "stats").map((s) => ({ id: meta.id, s })));

  it("declare the stat value as a localized field in every template", () => {
    const all = statsOf();
    expect(all.length).toBeGreaterThan(20);
    for (const { id, s } of all) {
      const value = walkFields(s.fields).find((w) => w.path === "items.value");
      expect(value?.field.type, `${id}/stats.items.value`).toBe("localized");
    }
    expect(walkFields(statsSection.fields).find((w) => w.path === "items.value")?.field.type).toBe("localized");
  });

  it("ship plain-string defaults only for pure numbers; worded values are localized with Urdu", () => {
    for (const { id, s } of statsOf()) {
      for (const [i, it] of (s.defaults as StatsData).items.entries()) {
        const where = `${id}/stats.items[${i}].value`;
        // "10,000+", "4.9", "1:1", "1M+": no words that would stay English on Urdu pages
        if (typeof it.value === "string") expect(it.value.replace(MULTIPLIER, "$1"), where).not.toMatch(/[A-Za-z]/);
        else if (/[A-Za-z]/.test(it.value.en.replace(MULTIPLIER, "$1"))) expect(it.value.ur?.trim() ?? "", `${where}.ur`).not.toBe("");
      }
    }
  });

  it("coerce legacy plain-string values to { en } and keep localized ones", () => {
    const r = fieldsSchema(statsSection.fields).safeParse({
      items: [
        { value: "15 yrs", label: { en: "Experience", ur: "تجربہ" } },
        { value: { en: "25+ years", ur: "25+ سال" }, label: { en: "In practice", ur: "پریکٹس" } },
      ],
    });
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect((r.data as StatsData).items.map((it) => it.value)).toEqual([{ en: "15 yrs" }, { en: "25+ years", ur: "25+ سال" }]);
  });

  it("render through StatValue: numbers isolated LTR, Urdu side on Urdu pages, legacy units translated", () => {
    const html = (value: StatsData["items"][number]["value"], lang: "en" | "ur") => renderToStaticMarkup(createElement(StatValue, { value, lang }));
    expect(html("10,000+", "ur")).toBe('<bdi dir="ltr">10,000+</bdi>');
    expect(html({ en: "10,000+" }, "ur")).toBe('<bdi dir="ltr">10,000+</bdi>');
    expect(html({ en: "25+ years", ur: "25+ سال" }, "en")).toBe('<bdi dir="ltr">25+ years</bdi>');
    expect(html({ en: "25+ years", ur: "25+ سال" }, "ur")).toBe('<bdi dir="rtl">25+ سال</bdi>');
    // empty Urdu side / legacy string: the English unit is swapped, the number stays LTR
    expect(html({ en: "15 yrs", ur: "" }, "ur")).toBe('<bdi dir="rtl"><bdi dir="ltr">15</bdi> سال</bdi>');
    expect(html("12,000 sq ft", "ur")).toBe('<bdi dir="rtl"><bdi dir="ltr">12,000</bdi> مربع فٹ</bdi>');
  });
});
