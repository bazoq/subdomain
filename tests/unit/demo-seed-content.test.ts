import { describe, expect, it } from "vitest";
import { TEMPLATES } from "@/templates/registry";
import { sectionRowsForTemplate } from "@/server/super/provision";
import { DEMO_DATA_VERSION, fillDemoSectionImages, galleryAlbumsFor, seedCategoryData } from "../../prisma/seed/demo-data";
import { forgeDemoPayments } from "../../prisma/seed/blades-01";
import { enabledManualMethods, paymentSettingsSchema } from "@/server/payments/settings";

/**
 * Demo seed content checks against an in-memory stand-in for the Prisma client (no database): the payment FAQ
 * promises only what the checkout offers, and section photos (above all band backgrounds) are not repeated.
 */
type Row = Record<string, unknown> & { id: string };
function fakeDb() {
  const tables: Record<string, Row[]> = {};
  let id = 0;
  const model = (name: string) => {
    const t = (tables[name] ??= []);
    const match = (r: Row, where: Record<string, unknown> = {}) => Object.entries(where).every(([k, v]) => (typeof v === "object" && v !== null ? true : r[k] === v));
    return {
      count: async ({ where }: { where?: Record<string, unknown> } = {}) => t.filter((r) => match(r, where)).length,
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const r = { id: `id${++id}`, ...data };
        t.push(r);
        return r;
      },
      createMany: async ({ data }: { data: Record<string, unknown>[] }) => {
        for (const d of data) t.push({ id: `id${++id}`, ...d });
        return { count: data.length };
      },
      findMany: async ({ where }: { where?: Record<string, unknown> } = {}) => t.filter((r) => match(r, where)),
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => Object.assign(t.find((r) => r.id === where.id) ?? {}, data),
      updateMany: async () => ({ count: 0 }),
      delete: async ({ where }: { where: { id: string } }) => {
        const k = t.findIndex((r) => r.id === where.id);
        if (k >= 0) t.splice(k, 1);
        return {};
      },
      deleteMany: async ({ where }: { where?: Record<string, unknown> } = {}) => {
        const keep = t.filter((r) => !match(r, where));
        const n = t.length - keep.length;
        t.splice(0, t.length, ...keep);
        return { count: n };
      },
    };
  };
  return { db: new Proxy({}, { get: (_, p: string) => model(p) }) as never, tables };
}

const photoIds = (v: unknown) => [...JSON.stringify(v ?? null).matchAll(/photo-([0-9a-f]+-[0-9a-f]+)/g)].map((m) => m[1]);
const BANDS = ["cta", "banner", "umrah", "employersCta", "customCake"];
const ECOMMERCE = new Set(["kitchen", "clothing", "shoes", "gifts", "blades", "sports", "electronics", "medical"]);

async function seedTemplate(index: number) {
  const meta = TEMPLATES[index];
  const { db, tables } = fakeDb();
  for (const r of sectionRowsForTemplate(meta)) (tables.siteSection ??= []).push({ id: `s-${r.key}`, tenantId: "t1", ...r } as Row);
  await seedCategoryData(db, "t1", meta.category, { templateId: meta.id, city: meta.demo.city, albums: galleryAlbumsFor(meta.sections) });
  await fillDemoSectionImages(db, "t1", meta.category, meta.sections as never, index, { templateId: meta.id });
  return tables;
}

describe("demo seed content", () => {
  it("is version 10 or later (this round changed seed copy and photos)", () => {
    expect(DEMO_DATA_VERSION).toBeGreaterThanOrEqual(10);
  });

  it("ecommerce FAQs offer cash on delivery only (their demo checkout has no other payment method)", async () => {
    for (const [i, meta] of TEMPLATES.entries()) {
      if (!ECOMMERCE.has(meta.category) || meta.id === "blades-01") continue;
      const tables = await seedTemplate(i);
      const text = JSON.stringify(tables.faqItem ?? []);
      expect(text, meta.id).not.toMatch(/JazzCash|EasyPaisa|bank transfer|by card|جاز کیش|ایزی پیسہ|بینک ٹرانسفر/i);
      expect(text, meta.id).toMatch(/cash on delivery/i);
    }
  });

  it("blades-01 FAQ names only what its demo checkout offers: COD + the placeholder bank account", async () => {
    const tables = await seedTemplate(TEMPLATES.findIndex((t) => t.id === "blades-01"));
    const text = JSON.stringify(tables.faqItem ?? []);
    expect(text).toMatch(/cash on delivery/i);
    expect(text).toMatch(/bank transfer/i);
    // wallets, payment links and cards are not switched on in the demo, so the FAQ must not promise them
    expect(text).not.toMatch(/JazzCash|EasyPaisa|payment link|by card|card payment|جاز کیش|ایزی پیسہ|پیمنٹ لنک|کارڈ/i);
    const payments = paymentSettingsSchema.parse(forgeDemoPayments());
    expect(enabledManualMethods(payments)).toEqual(["BANK_TRANSFER"]);
    // a placeholder that tells visitors not to pay: never a real-looking account
    expect(payments.bank.accounts[0].accountNumber).toMatch(/DEMO/);
    expect(payments.bank.instructions).toMatch(/do not send money/i);
    expect(payments.bank.instructionsUr).toBeTruthy();
  });

  it("blades-01 catalogue: category tree, products per leaf, unique main photos, valid payment rules", async () => {
    const tables = await seedTemplate(TEMPLATES.findIndex((t) => t.id === "blades-01"));
    const cats = (tables.productCategory ?? []) as Row[];
    const products = (tables.product ?? []) as Row[];
    const roots = cats.filter((c) => !c.parentId);
    expect(roots.length).toBeGreaterThanOrEqual(3);
    const leaves = cats.filter((c) => !cats.some((x) => x.parentId === c.id));
    expect(leaves.length).toBeGreaterThanOrEqual(10);
    // every leaf (sword type, knife family, accessory group) has at least two products to show
    for (const leaf of leaves) expect(products.filter((p) => p.categoryId === leaf.id).length, String(JSON.stringify(leaf.name))).toBeGreaterThanOrEqual(2);
    // every product sits in a leaf, so the parent pages list them through the tree
    for (const p of products) expect(leaves.some((l) => l.id === p.categoryId), String(p.slug)).toBe(true);
    expect(products.length).toBeGreaterThanOrEqual(32);
    expect(products.length).toBeLessThanOrEqual(40);
    const mains = products.map((p) => photoIds((p.images as string[])[0])[0]);
    expect(new Set(mains).size).toBe(mains.length);
    for (const p of products) {
      const price = Number(p.price);
      if (p.madeToOrder) {
        expect(Number(p.leadTimeDays), String(p.slug)).toBeGreaterThan(0);
        expect(["PERCENT", "FIXED", "FULL"], String(p.slug)).toContain(p.advanceType);
        if (p.advanceType === "PERCENT") expect(Number(p.advanceValue)).toBeGreaterThan(0);
        if (p.advanceType === "PERCENT") expect(Number(p.advanceValue)).toBeLessThanOrEqual(100);
        if (p.advanceType === "FIXED") expect(Number(p.advanceValue)).toBeGreaterThan(0);
        if (p.advanceType === "FIXED") expect(Number(p.advanceValue)).toBeLessThan(price);
      } else {
        expect(p.advanceType ?? "NONE", String(p.slug)).toBe("NONE");
      }
    }
    expect(products.filter((p) => p.madeToOrder).length).toBeGreaterThanOrEqual(5);
    // COD is switched off only on the expensive in-stock swords; they need the prepaid method of forgeDemoPayments
    const codOff = products.filter((p) => p.codAllowed === false);
    expect(codOff.length).toBeGreaterThan(0);
    for (const p of codOff) expect(Number(p.price), String(p.slug)).toBeGreaterThanOrEqual(30000);
  });

  it("blades-01 sections show every photo once; only the hero may show a product (the home links it and leaves it out of its rows)", async () => {
    const tables = await seedTemplate(TEMPLATES.findIndex((t) => t.id === "blades-01"));
    const ids = (tables.siteSection ?? []).flatMap((s) => photoIds(s.data));
    expect(ids.length).toBeGreaterThan(8);
    expect(new Set(ids).size).toBe(ids.length);
    const mains = new Set((tables.product ?? []).flatMap((p) => photoIds((p.images as string[])[0])));
    const hero = photoIds((tables.siteSection?.find((s) => s.key === "hero")?.data as Record<string, unknown> | undefined)?.image);
    expect(hero).toHaveLength(1);
    expect(ids.filter((id) => mains.has(id) && !hero.includes(id))).toEqual([]);
    const cta = tables.siteSection?.find((s) => s.key === "cta");
    expect(photoIds(cta?.data)).toHaveLength(1);
  });

  it("no template's band background (CTA, banner …) repeats a photo of another section", async () => {
    for (const [i, meta] of TEMPLATES.entries()) {
      const tables = await seedTemplate(i);
      const rows = tables.siteSection ?? [];
      for (const band of rows.filter((s) => BANDS.includes(s.key as string))) {
        const [id] = photoIds((band.data as Record<string, unknown>)?.image);
        if (!id) continue;
        const elsewhere = rows.filter((o) => o !== band).flatMap((o) => photoIds(o.data));
        expect(elsewhere, `${meta.id} ${band.key}`).not.toContain(id);
      }
    }
  }, 60_000);
});
