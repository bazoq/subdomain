import { describe, expect, it, vi } from "vitest";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { themeVars } from "@/templates/theme";
import { BLUEPRINTS } from "@/templates/catalog";
import type { SiteContext } from "@/templates/types";
import type { Job, Property } from "@/generated/prisma/client";
import { contrast } from "@/modules/shared/ui/section-blocks";
import { t } from "@/lib/i18n";
import { rs } from "@/modules/recruiting/strings";

vi.mock("@/modules/recruiting/ui/islands", () => ({ ApplyForm: () => null, EmployerRequestForm: () => null, JobFilters: () => null }));
vi.mock("@/modules/realestate/ui/islands", () => ({ PropertyGallery: () => null, InquiryForm: () => null, PropertySearch: () => null }));
vi.mock("@/modules/realestate/queries", () => ({ getAgent: async () => null }));

const { JobCard } = await import("@/modules/recruiting/ui/job-card");
const { JobDetail } = await import("@/modules/recruiting/ui/job-detail");
const { PropertyDetail } = await import("@/modules/realestate/ui/property-detail");
const { dayCountClass, trainerAvatarProps } = await import("@/modules/gym/ui/class-timetable-client");
const { estimatorSoftText } = await import("@/modules/printing/ui/price-estimator-client");
const { default: GlobalError } = await import("@/app/global-error");

/**
 * Round-5 production-sweep errors in shared module code (cluster FU2): valid description lists on the job card, the
 * job sidebar and the property key facts (axe dlitem / definition-list), solid AA inks instead of opacity on the gym
 * day tabs and the printing estimator, and the global error page (alert role, button contrast).
 */

type Node = { tag: string; attrs: string; children: Node[] };
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

/** A tiny tag-tree parser for React's static markup (well-formed, quoted attributes). */
function parse(html: string): Node {
  const root: Node = { tag: "#root", attrs: "", children: [] };
  const stack = [root];
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*(\/?)>/g)) {
    const [, close, tag, attrs, self] = m;
    if (close) {
      while (stack.length > 1 && stack.pop()!.tag !== tag);
      continue;
    }
    const node: Node = { tag, attrs, children: [] };
    stack[stack.length - 1].children.push(node);
    if (!self && !VOID.has(tag)) stack.push(node);
  }
  return root;
}

function all(n: Node, tag: string, out: Node[] = []): Node[] {
  for (const c of n.children) {
    if (c.tag === tag) out.push(c);
    all(c, tag, out);
  }
  return out;
}

/** Every <dl> holds only <div> groups of dt…dd, and every dt / dd sits in such a group (axe definition-list + dlitem). */
function expectValidDescriptionLists(html: string) {
  const tree = parse(html);
  const lists = all(tree, "dl");
  expect(lists.length).toBeGreaterThan(0);
  let groups = 0;
  for (const dl of lists) {
    for (const group of dl.children) {
      expect(group.tag, "a <dl> child").toBe("div");
      const tags = group.children.map((c) => c.tag);
      expect(tags.every((x) => x === "dt" || x === "dd"), `group children: ${tags.join(",")}`).toBe(true);
      expect(tags.indexOf("dt")).toBe(0);
      expect(tags.lastIndexOf("dt")).toBeLessThan(tags.indexOf("dd"));
      groups++;
    }
  }
  expect(all(tree, "dt").length).toBe(groups);
  return lists;
}

const ctx = (lang: "en" | "ur") =>
  ({ lang, host: "demo-recruiting-01.localhost", settings: { contact: { whatsapp: "03001234567", phone: "" } } }) as unknown as SiteContext;

const job = (over: Partial<Job> = {}) =>
  ({
    id: "j1",
    slug: "civil-engineer-jeddah",
    title: { en: "Civil Engineer", ur: "سول انجینئر" },
    company: "Al Rajhi Construction",
    department: "Projects",
    location: "Jeddah",
    country: "Saudi Arabia",
    type: "Overseas",
    salaryMin: 150000,
    salaryMax: 190000,
    salaryText: {},
    experience: { en: "5 years" },
    description: { en: "Site work." },
    requirements: { en: "B.Sc Civil." },
    vacancies: 4,
    deadline: new Date(Date.now() + 20 * 86400000),
    isFeatured: true,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...over,
  }) as unknown as Job;

describe("JobCard facts", () => {
  it("renders a valid <dl>: div groups of dt + dd only, the icon inside the dt (recruiting-01..10)", () => {
    for (const lang of ["en", "ur"] as const) {
      const html = renderToStaticMarkup(React.createElement(JobCard, { job: job(), ctx: ctx(lang) }));
      const [dl] = expectValidDescriptionLists(html);
      expect(dl.children.length).toBe(4); // salary, experience, vacancies, deadline
      const dt = dl.children[0].children[0];
      expect(dt.children[0].attrs).toContain('aria-hidden="true"');
      expect(all(dt, "svg").length).toBe(1);
    }
  });

  it("hangs the icon in the group's start padding with a float, never a positioned box over the card link", () => {
    const html = renderToStaticMarkup(React.createElement(JobCard, { job: job(), ctx: ctx("en") }));
    const [dl] = expectValidDescriptionLists(html);
    const group = dl.children[0];
    expect(group.attrs).toContain("ps-[1.375rem]");
    expect(group.attrs).not.toMatch(/\b(relative|absolute)\b/);
    expect(group.children[0].children[0].attrs).toContain("float-start -ms-[1.375rem]");
  });

  it("keeps a closed job's date for screen readers only, under the visible 'Applications closed'", () => {
    const html = renderToStaticMarkup(React.createElement(JobCard, { job: job({ deadline: new Date(Date.now() - 5 * 86400000) }), ctx: ctx("en") }));
    const [dl] = expectValidDescriptionLists(html);
    const last = dl.children[dl.children.length - 1];
    expect(last.children.map((c) => c.tag)).toEqual(["dt", "dd"]);
    expect(last.children[1].attrs).toContain('class="sr-only"');
    expect(html).toContain(`${t(rs.closed, "en")}</dt>`);
  });

  it("leaves the compact card without a list", () => {
    const html = renderToStaticMarkup(React.createElement(JobCard, { job: job(), ctx: ctx("en"), compact: true }));
    expect(html).not.toContain("<dl");
  });
});

describe("JobDetail sidebar facts", () => {
  it("renders a valid <dl> in both languages (every recruiting /jobs/<slug> page)", () => {
    for (const lang of ["en", "ur"] as const) {
      const html = renderToStaticMarkup(React.createElement(JobDetail, { job: job(), ctx: ctx(lang) }));
      const [dl] = expectValidDescriptionLists(html);
      expect(dl.children.length).toBe(6);
      expect(dl.children[0].attrs).toContain("ps-7");
      expect(dl.children[0].children[0].children[0].attrs).toContain("float-start -ms-7");
    }
  });
});

describe("PropertyDetail key facts", () => {
  const property = {
    id: "p1",
    slug: "1-kanal-house-dha-phase-6",
    title: { en: "1 Kanal House – DHA Phase 6", ur: "1 کنال گھر – ڈی ایچ اے فیز 6" },
    description: {},
    purpose: "SALE",
    type: "HOUSE",
    price: 95000000,
    priceUnit: null,
    areaValue: 1,
    areaUnit: "KANAL",
    bedrooms: 5,
    bathrooms: 6,
    city: "Lahore",
    location: "DHA Phase 6",
    images: [],
    features: [],
    mapUrl: null,
    videoUrl: null,
    agentId: null,
    isFeatured: false,
    createdAt: new Date("2026-10-01T00:00:00Z"),
  } as unknown as Property;

  it("renders a valid <dl> of fact cards (realestate-01..03 detail pages)", async () => {
    for (const lang of ["en", "ur"] as const) {
      const el = await PropertyDetail({ property, ctx: ctx(lang), agent: null });
      const html = renderToStaticMarkup(el);
      const [dl] = expectValidDescriptionLists(html);
      expect(dl.children.length % 2).toBe(0);
      expect(dl.children[0].attrs).toContain("t-card");
      expect(dl.children[0].children[0].children[0].attrs).toContain("float-start");
    }
  });
});

describe("solid AA inks instead of opacity", () => {
  it("gives the active day tab's count line the primary-fg ink (gym-01..03 were 3.53:1 at opacity-80)", () => {
    expect(dayCountClass(true)).toContain("text-t-primary-fg");
    expect(dayCountClass(true)).not.toContain("opacity");
    expect(dayCountClass(false)).toContain("text-t-muted-fg");
    expect(dayCountClass(false, true)).toContain("text-t-dark-fg/60");
    const gyms = BLUEPRINTS.filter((b) => b.id.startsWith("gym-"));
    expect(gyms.length).toBeGreaterThan(0);
    for (const b of gyms) {
      const v = themeVars(b.theme);
      expect(contrast(v["--t-primary-fg"], v["--t-primary"]), b.id).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("prints the estimator's small print in the AA muted ink (printing-01/03 were 3.3-3.5:1 at opacity-70)", () => {
    expect(estimatorSoftText()).toBe("text-t-muted-fg");
    expect(estimatorSoftText(true)).not.toContain("opacity");
    for (const b of BLUEPRINTS.filter((x) => x.id.startsWith("printing-"))) {
      const v = themeVars(b.theme);
      expect(contrast(v["--t-muted-fg"], v["--t-muted"]), b.id).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v["--t-muted-fg"], v["--t-card"]), b.id).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("timetable trainer avatar", () => {
  it("offers square 48-96px crops for the 20px avatar instead of the 600px team photo (gym-03 img-oversized)", () => {
    const p = trainerAvatarProps("https://images.unsplash.com/photo-1567013127542-490d757e51fc?w=600&q=80&auto=format&fit=crop");
    expect(p.sizes).toBe("20px");
    const candidates = p.srcSet!.split(", ");
    expect(candidates[0]).toBe("https://images.unsplash.com/photo-1567013127542-490d757e51fc?w=48&q=80&auto=format&fit=crop&h=48 48w");
    expect(candidates.map((c) => c.split(" ")[1])).toEqual(["48w", "64w", "96w", "600w"]);
  });

  it("leaves an owner upload (no resizer) with its plain src", () => {
    expect(trainerAvatarProps("/media/t1/trainers/ali.webp")).toEqual({});
  });
});

describe("global error page", () => {
  const html = renderToStaticMarkup(React.createElement(GlobalError, { error: Object.assign(new Error("boom"), { digest: "abc123" }), retry: () => {} }));

  it("keeps <main> a landmark and puts the alert role on the message only", () => {
    expect(html).toMatch(/<main id="main" style="[^"]*">/);
    expect(html).not.toMatch(/<main[^>]*role=/);
    expect(html).toMatch(/<div role="alert"><h1/);
    expect(html.indexOf('role="alert"')).toBeLessThan(html.indexOf("<button"));
    expect(html.slice(html.indexOf('role="alert"'), html.indexOf("<button"))).toContain("Please try again");
  });

  it("uses AA colours on the slate-900 page (the indigo-500 button was 4.47:1)", () => {
    expect(html).toContain("background:#4f46e5");
    expect(contrast("#ffffff", "#4f46e5")).toBeGreaterThanOrEqual(4.5);
    expect(html).not.toContain("#64748b");
    for (const ink of ["#94a3b8", "#a5b4fc", "#f8fafc"]) expect(contrast(ink, "#0f172a")).toBeGreaterThanOrEqual(4.5);
  });
});
