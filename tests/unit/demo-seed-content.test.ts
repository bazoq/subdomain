import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TEMPLATES } from "@/templates/registry";
import { sectionRowsForTemplate } from "@/server/super/provision";
import { DEMO_DATA_VERSION, HERO_SLIDE_TEMPLATES, fillDemoSectionImages, galleryAlbumsFor, seedCategoryData } from "../../prisma/seed/demo-data";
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

/** Seeded tables per template (the tests only read them), so the loops over every template seed each one once. */
const seededCache = new Map<number, Promise<Record<string, Row[]>>>();
function seedTemplate(index: number, blank: string[] = []): Promise<Record<string, Row[]>> {
  if (blank.length) return seedFresh(index, blank);
  if (!seededCache.has(index)) seededCache.set(index, seedFresh(index, []));
  return seededCache.get(index)!;
}
/** `blank`: section keys whose top-level `image` default is emptied first (as if the catalog pinned no photo there). */
async function seedFresh(index: number, blank: string[]) {
  const meta = TEMPLATES[index];
  const sections = meta.sections.map((s) => (blank.includes(s.key) ? { ...s, defaults: { ...(s.defaults as object), image: "" } } : s));
  const { db, tables } = fakeDb();
  for (const r of sectionRowsForTemplate({ ...meta, sections } as never)) (tables.siteSection ??= []).push({ id: `s-${r.key}`, tenantId: "t1", ...r } as Row);
  await seedCategoryData(db, "t1", meta.category, { templateId: meta.id, city: meta.demo.city, albums: galleryAlbumsFor(meta.sections) });
  await fillDemoSectionImages(db, "t1", meta.category, sections as never, index, { templateId: meta.id });
  return tables;
}
const indexOf = (id: string) => TEMPLATES.findIndex((t) => t.id === id);
const sectionData = (tables: Record<string, Row[]>, key: string) => (tables.siteSection?.find((s) => s.key === key)?.data ?? {}) as Record<string, unknown>;
/** Photo ids of the products' first images (what a product card shows without hovering). */
const cardMains = (tables: Record<string, Row[]>) => new Set((tables.product ?? []).flatMap((p) => photoIds((p.images as string[])[0])));

describe("demo seed content", () => {
  it("is version 13 or later (round 5 changed seed photos, catalogues and copy)", () => {
    expect(DEMO_DATA_VERSION).toBeGreaterThanOrEqual(13);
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

  it("HERO_SLIDE_TEMPLATES lists exactly the templates whose sources read `.slides`", () => {
    for (const meta of TEMPLATES) {
      const [category, nn] = [meta.category, meta.id.split("-").at(-1)!];
      const dir = join(process.cwd(), "src", "templates", category, nn);
      const source = readdirSync(dir, { recursive: true })
        .map(String)
        .filter((f) => f.endsWith(".tsx") || f.endsWith(".ts"))
        .map((f) => readFileSync(join(dir, f), "utf8"))
        .join("\n");
      expect(HERO_SLIDE_TEMPLATES.has(meta.id), meta.id).toBe(/\.slides\b/.test(source));
    }
    // reads every template folder: allow for a busy machine (it hit the 5 s default once under full CPU)
  }, 30_000);

  it("only heroes that render their slides get slide photos (hidden slides took travel-02's Umrah and printing-04's sign photos)", async () => {
    for (const [i, meta] of TEMPLATES.entries()) {
      const slides = sectionData(await seedTemplate(i), "hero").slides;
      const count = Array.isArray(slides) ? slides.length : 0;
      // blades-01 is finished and live: its seed output stays as v12 wrote it (three hidden slides included)
      if (HERO_SLIDE_TEMPLATES.has(meta.id) || meta.id === "blades-01") expect(count, meta.id).toBeGreaterThan(0);
      else expect(count, meta.id).toBe(0);
    }
  }, 60_000);

  it("a refresh drops the hidden slides an older seed wrote, and keeps the catalog's empty icon chips (medical-01)", async () => {
    const meta = TEMPLATES[indexOf("printing-04")];
    const { db, tables } = fakeDb();
    for (const r of sectionRowsForTemplate(meta)) (tables.siteSection ??= []).push({ id: `s-${r.key}`, tenantId: "t1", ...r } as Row);
    const hero = tables.siteSection.find((s) => s.key === "hero")!;
    hero.data = { ...(hero.data as object), slides: ["https://images.unsplash.com/photo-1693031630146-568e2f72db0e?w=1600&q=80&auto=format&fit=crop"] };
    await fillDemoSectionImages(db, "t1", meta.category, meta.sections as never, 0, { templateId: meta.id, refresh: true });
    expect(sectionData(tables, "hero").slides).toEqual([]);

    const med = TEMPLATES[indexOf("medical-01")];
    const items = (sectionData(await seedTemplate(indexOf("medical-01")), "collections").items ?? []) as { image?: string }[];
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) expect(item.image ?? "").toBe("");
    // an older seed's photos in those chips are dropped on a refresh
    const fake = fakeDb();
    for (const r of sectionRowsForTemplate(med)) (fake.tables.siteSection ??= []).push({ id: `s-${r.key}`, tenantId: "t1", ...r } as Row);
    const coll = fake.tables.siteSection.find((s) => s.key === "collections")!;
    const old = "https://images.unsplash.com/photo-1624362772755-4d5843e67047?w=800&q=80&auto=format&fit=crop";
    coll.data = { ...(coll.data as object), items: ((coll.data as { items: object[] }).items ?? []).map((it) => ({ ...it, image: old })) };
    await fillDemoSectionImages(fake.db, "t1", med.category, med.sections as never, 0, { templateId: med.id, refresh: true });
    for (const item of (sectionData(fake.tables, "collections").items ?? []) as { image?: string }[]) expect(item.image).toBe("");
  });

  it("medical-03 (60-minute delivery): checkout ETA is the same day, and the category tiles are not the product cards below them", async () => {
    const tables = await seedTemplate(indexOf("medical-03"));
    const own = (tables.shippingZone ?? []).find((z) => z.sortOrder === 0);
    expect(own?.etaDays).toBe("0");
    const mains = cardMains(tables);
    const tiles = ((sectionData(tables, "collections").items ?? []) as { image?: string }[]).flatMap((t) => photoIds(t.image));
    expect(tiles.length).toBeGreaterThan(2);
    expect(tiles.filter((id) => mains.has(id))).toEqual([]);
    // a same-day city store keeps "0-1", a nationwide store "1-2"
    expect((await seedTemplate(indexOf("medical-01"))).shippingZone?.find((z) => z.sortOrder === 0)?.etaDays).toBe("0-1");
    expect((await seedTemplate(indexOf("kitchen-01"))).shippingZone?.find((z) => z.sortOrder === 0)?.etaDays).toBe("1-2");
  });

  it("a non-own profile's own photos come before the category's: blades-02's hero is a sword, not a chef knife", async () => {
    // T.swords; the hero pin removed, the only sword photo no other card shows first is a katana card's hover photo
    const SWORDS = ["1689493720779-f762ab7bb5ae", "1635517006593-cd753762f253", "1662826321315-c72a74f871c0", "1542403764-19e1bb75cc75", "1671015522549-e7aa41ded44f"];
    const tables = await seedTemplate(indexOf("blades-02"), ["hero"]);
    expect(SWORDS).toContain(photoIds(sectionData(tables, "hero").image)[0]);
  });

  it("no portrait with a bindi / sindoor on any demo team or review (law 'Advocate Sadia Nawaz')", async () => {
    for (const [i, meta] of TEMPLATES.entries()) {
      const tables = await seedTemplate(i);
      const ids = photoIds([tables.teamMember ?? [], tables.testimonial ?? [], tables.siteSection ?? []]);
      expect(ids, meta.id).not.toContain("1645540161186-cf8ae8efbfd7");
    }
  }, 60_000);

  it("per-template photo pools fit the brief (round 5)", async () => {
    const gallery = (t: Record<string, Row[]>, album = "general") => (t.galleryItem ?? []).filter((g) => g.album === album).flatMap((g) => photoIds(g.imageUrl));
    // blades-03 (outdoor knives): no swords or kitchen knives in its gallery
    const b3 = await seedTemplate(indexOf("blades-03"));
    for (const id of ["1689493720779-f762ab7bb5ae", "1635517006593-cd753762f253", "1662826321315-c72a74f871c0", "1717126763826-77696b14d5ca", "1593618998160-e34014e67546", "1602063238855-524c4d8b9b18"]) expect(gallery(b3)).not.toContain(id);
    // sports-02 (home gym): no cricket or football in its gallery
    const s2 = await seedTemplate(indexOf("sports-02"));
    for (const id of ["1531415074968-036ba1b575da", "1624526267942-ab0ff8a3e972", "1614632537190-23e4146777db", "1552667466-07770ae110d0", "1579952363873-27f3bade9f55", "1593766821405-f605e0f9535f", "1551958219-acbc608c6377"]) expect(gallery(s2)).not.toContain(id);
    expect(gallery(s2).length).toBeGreaterThanOrEqual(6);
    // bakery-05 (morning cafe): no mithai counter or imarti stall; bakery-04 (mithai): no samosa photos
    const b5 = await seedTemplate(indexOf("bakery-05"));
    for (const id of ["1782033032439-a2c656ca2f59", "1760263217152-009971f0bccc"]) expect(gallery(b5)).not.toContain(id);
    const b4 = await seedTemplate(indexOf("bakery-04"));
    for (const id of ["1601050690597-df0568f70950", "1601050690117-94f5f6fa8bd7"]) expect([...gallery(b4), ...photoIds(b4.siteSection)]).not.toContain(id);
    // gifts-01: no dark gift box on charred logs, no "empty frame" photo
    const g1 = await seedTemplate(indexOf("gifts-01"));
    const g1ids = [...gallery(g1), ...photoIds(g1.siteSection)];
    expect(g1ids).not.toContain("1638460392258-27e2283cfafb");
    expect(g1ids).not.toContain("1625552187571-7ee60ac43d2b");
    // law-04 (corporate): a conference room as the hero; no law template shows the bookshelf with a readable spine
    const BOARDROOM = ["1764810815228-b7f9432eec5c", "1431540015161-0bf868a2d407", "1779700210487-a01758a3c55a"];
    expect(BOARDROOM).toContain(photoIds(sectionData(await seedTemplate(indexOf("law-04")), "hero").image)[0]);
    for (const meta of TEMPLATES.filter((t) => t.category === "law")) {
      const t = await seedTemplate(indexOf(meta.id));
      expect([...gallery(t), ...photoIds(t.siteSection)], meta.id).not.toContain("1479142506502-19b3a3b7ff33");
    }
    // realestate-01: hero and About are no listing photo
    const r1 = await seedTemplate(indexOf("realestate-01"));
    const listing = new Set(photoIds(r1.property));
    for (const key of ["hero", "about"]) expect(listing.has(photoIds(sectionData(r1, key).image)[0]), key).toBe(false);
    // medical-03: a pharmacist as the About photo
    expect(["1580281657527-47f249e8f4df", "1576091358783-a212ec293ff3", "1603706580932-6befcf7d8521"]).toContain(photoIds(sectionData(await seedTemplate(indexOf("medical-03")), "about").image)[0]);
    // shoes-04: the bridal banner is a gold or ivory pair
    const BRIDAL = ["1784821926157-ba6162adcf2b", "1698265026614-a49b250850bf", "1743012842733-6dd307ce3de7", "1784821926301-400ec420e621", "1678924722426-d10bb7f61526", "1562616441-69265b948285"];
    expect(BRIDAL).toContain(photoIds(sectionData(await seedTemplate(indexOf("shoes-04")), "banner").image)[0]);
    // galleries that were mostly product / package cards: now at least 6 photos no card shows
    for (const id of ["shoes-02", "printing-04", "travel-02", "travel-09"]) {
      const t = await seedTemplate(indexOf(id));
      const cards = new Set(photoIds([t.product ?? [], t.travelPackage ?? [], t.service ?? [], t.menuItem ?? []]));
      expect(gallery(t).filter((p) => !cards.has(p)).length, id).toBeGreaterThanOrEqual(6);
    }
  }, 60_000);

  it("catalogue and copy fixes of round 5 (menus, FAQ, jobs, product photos and lines)", async () => {
    type L = { en: string; ur?: string };
    const named = (t: Record<string, Row[]>, table: string, en: string) => (t[table] ?? []).find((r) => (r.name as L).en === en);
    // pizza reviews promise no delivery time (the checkout quotes its own)
    for (const meta of TEMPLATES.filter((t) => t.category === "pizza")) {
      const text = JSON.stringify((await seedTemplate(indexOf(meta.id))).testimonial ?? []);
      expect(text, meta.id).not.toMatch(/\d+\s*min|منٹ/i);
    }
    // bakery-02: the sourdough, croissant and milk bread its copy names lead the menu and the chalkboard
    const b2 = await seedTemplate(indexOf("bakery-02"));
    for (const en of ["Sourdough Loaf", "Butter Croissant", "Milk Bread"]) {
      const item = named(b2, "menuItem", en);
      expect(item?.isFeatured, en).toBe(true);
      expect((item?.sizes as unknown[]).length, en).toBeGreaterThan(1);
    }
    const featured = (b2.menuItem ?? []).filter((r) => r.isFeatured).sort((a, b) => Number(a.sortOrder) - Number(b.sortOrder));
    expect((featured[0].name as L).en).toBe("Sourdough Loaf");
    expect(Number(named(b2, "menuItem", "Chicken Patties")?.sortOrder)).toBeGreaterThan(Number(named(b2, "menuItem", "Milk Bread")?.sortOrder));
    // electronics-03: six appliance FAQs, installation and the solar survey first
    const faq = (await seedTemplate(indexOf("electronics-03"))).faqItem ?? [];
    expect(faq).toHaveLength(6);
    expect(JSON.stringify(faq)).toMatch(/installation/i);
    expect(JSON.stringify(faq)).toMatch(/warranty/i);
    expect(JSON.stringify(faq)).toMatch(/survey/i);
    // kitchen: sentence-case category, featured products on one (dark) background
    const k4 = await seedTemplate(indexOf("kitchen-04"));
    expect((k4.productCategory ?? []).map((c) => (c.name as L).en)).toContain("Kitchen tools");
    const k4mains = [...cardMains(k4)];
    for (const white of ["1592156328697-079f6ee0cfa5", "1587302108992-20648821725d"]) expect(k4mains).not.toContain(white);
    // recruiting-06: a senior role overseas is a single hire with professional requirements, not "… staff" + GAMCA
    const gm = ((await seedTemplate(indexOf("recruiting-06"))).job ?? []).find((j) => (j.title as L).en === "Hotel General Manager");
    expect((gm?.description as L).en).toMatch(/is hiring a Hotel General Manager for Dubai/);
    expect(JSON.stringify(gm)).not.toMatch(/staff for|GAMCA|گامکا|police/i);
    // shoes-04: the silver pumps show silver, not a magenta pair
    const silver = named(await seedTemplate(indexOf("shoes-04")), "product", "Glitter Bridal Pumps – Silver");
    expect(photoIds(silver?.images)).not.toContain("1632793039179-8d97795d20c6");
    // sports-05: every product leads with its own photo (racket bag, socks)
    const s5mains = ((await seedTemplate(indexOf("sports-05"))).product ?? []).map((p) => photoIds((p.images as string[])[0])[0]);
    expect(new Set(s5mains).size).toBe(s5mains.length);
    // medical: the Urdu card line is Urdu (generic name, strength and maker stay in Latin script)
    for (const id of ["medical-01", "medical-03"]) {
      for (const p of (await seedTemplate(indexOf(id))).product ?? []) {
        if (!p.genericName) continue;
        const short = p.shortDesc as L;
        expect(short.ur, String(p.slug)).toMatch(/[؀-ۿ]/);
        expect(short.ur).not.toBe(short.en);
      }
    }
    // sports: a card line of its own on every product (one store line was on all of them)
    for (const meta of TEMPLATES.filter((t) => t.category === "sports")) {
      const lines = ((await seedTemplate(indexOf(meta.id))).product ?? []).map((p) => (p.shortDesc as L).en);
      expect(lines.length, meta.id).toBeGreaterThan(0);
      expect(lines.filter((l) => /Tested gear with cash on delivery/.test(l)), meta.id).toEqual([]);
      expect(new Set(lines).size, meta.id).toBe(lines.length);
    }
  }, 60_000);

  it("tennis and padel tiles get tennis photos, badminton tiles badminton photos", async () => {
    const TENNIS = ["1545151414-8a948e1ea54f", "1614743758466-e569f4791116", "1770230901556-4e1c0bacfb09", "1767128890583-b3f8dc30bdbc", "1711290453815-43c5651e8ac8"];
    const BADMINTON = ["1785488802921-39ce9353e77d", "1722087642932-9b070e9a066e", "1733141732294-f7bbadfa2541", "1776923563156-78ed1e0121a1", "1748323850805-5d6e76e59639", "1748323850888-9ca0943cbd0b"];
    const meta = TEMPLATES[indexOf("sports-01")];
    const { db, tables } = fakeDb();
    const tile = (en: string, href: string) => ({ title: { en, ur: "" }, href, image: "" });
    tables.siteSection = [{ id: "s-c", tenantId: "t1", key: "collections", sortOrder: 0, data: { items: [tile("Tennis & padel", "/shop/c/tennis"), tile("Badminton", "/shop/c/badminton")] } }];
    const def = [{ key: "collections", fields: [{ type: "repeater", key: "items", fields: [{ type: "localized", key: "title" }, { type: "text", key: "href" }, { type: "image", key: "image" }] }] }];
    await fillDemoSectionImages(db, "t1", meta.category, def as never, 0, { templateId: meta.id });
    const [tennis, badminton] = ((sectionData(tables, "collections").items ?? []) as { image?: string }[]).map((t) => photoIds(t.image)[0]);
    expect(TENNIS).toContain(tennis);
    expect(BADMINTON).toContain(badminton);
  });
});
