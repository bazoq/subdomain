import type { ReactNode } from "react";
import type { Field, InferFields } from "@/templates/fields";
import type { CategoryKey } from "@/lib/categories";
import type { Lang, LocalizedString } from "@/lib/i18n";
import type { TenantSettings } from "@/lib/tenant-settings";
import type { BusinessCategory } from "@/lib/categories";
import type { SitePage, TenantStatus } from "@/generated/prisma/client";
import type { ProductCardProps } from "@/modules/ecommerce/ui/product-card";

/** Serialisable tenant subset (safe to pass to client components). */
export interface SiteTenant {
  id: string;
  slug: string;
  name: string;
  category: string;
  templateId: string;
  status: TenantStatus;
  isDemo: boolean;
}

/* ---------- sections ---------- */
export interface SectionDefinition<Fs extends Field[] = Field[]> {
  key: string;
  label: string;
  description?: string;
  fields: Fs;
  defaults: InferFields<Fs>;
  /** false for structural sections (hero, footer) that must always render */
  canDisable?: boolean;
}

export function defineSection<const Fs extends Field[]>(def: SectionDefinition<Fs>): SectionDefinition<Fs> {
  return { canDisable: true, ...def };
}

export type SectionContent<S> = S extends SectionDefinition<infer Fs> ? InferFields<Fs> : never;

/* ---------- theme ---------- */
export interface TemplateTheme {
  colors: {
    primary: string;
    primaryFg: string;
    secondary: string;
    secondaryFg: string;
    accent: string;
    accentFg: string;
    bg: string;
    fg: string;
    muted: string;
    mutedFg: string;
    card: string;
    border: string;
  };
  fonts: {
    /** Google Fonts family names, e.g. "Playfair Display" */
    heading: string;
    body: string;
    /** optional Urdu font (defaults to Noto Nastaliq Urdu) */
    urdu?: string;
    headingWeights?: number[];
    bodyWeights?: number[];
  };
  radius: "none" | "sm" | "md" | "lg" | "xl" | "full";
  /** optional dark surface for headers/footers */
  dark?: string;
  darkFg?: string;
}

/* ---------- navigation ---------- */
export interface NavItem {
  label: LocalizedString;
  href: string;
  children?: NavItem[];
}

/* ---------- template meta (static, importable by super site) ---------- */
export interface TemplateMeta {
  id: string; // "pizza-01"
  /** human-facing serial code (category series + number), e.g. 901 */
  code: number;
  category: CategoryKey;
  name: string; // "Slice House"
  tagline: string;
  description: string;
  /** feature bullets shown on super site and in category blogs */
  features: string[];
  style: string[]; // ["dark", "bold", "playful"]
  theme: TemplateTheme;
  sections: SectionDefinition[];
  nav: NavItem[];
  /** default settings overrides for freshly created tenants (e.g. dineIn true) */
  defaultSettings?: Partial<TenantSettings>;
  /**
   * Kind of business when the category name does not fit the template's niche (a chef-knife store in
   * "Swords & Knives", a yoga studio in "Gym & Fitness"). Used in the default SEO title/description.
   */
  businessType?: LocalizedString;
  /** the demo tenant name/slug used when seeding */
  demo: { name: string; city: string };
}

/* ---------- runtime context passed to template components ---------- */
export interface SectionState<T = Record<string, unknown>> {
  enabled: boolean;
  sortOrder: number;
  data: T;
}

/**
 * Everything a template needs (plain JSON: no BigInt, Date or functions). Server Components only: never pass it whole
 * to a Client Component, whose props are written into the page: it holds every store setting (incl. the owner's
 * private order-alert contacts) and all section content. Pass `{ lang: ctx.lang }` or `headerCtx(ctx)` instead
 * (src/templates/client-ctx.ts; tests/unit/client-boundaries.test.ts enforces it).
 */
export interface SiteContext {
  tenant: SiteTenant;
  settings: TenantSettings;
  category: BusinessCategory;
  host: string;
  lang: Lang;
  dir: "ltr" | "rtl";
  template: TemplateMeta;
  /** keyed by section key, already merged with defaults and validated */
  sections: Record<string, SectionState>;
  /** enabled sections in display order */
  orderedSections: { key: string; data: Record<string, unknown> }[];
  nav: NavItem[];
  pages: Pick<SitePage, "slug" | "title" | "showInNav">[];
}

export interface TemplateLayoutProps {
  ctx: SiteContext;
  children: ReactNode;
}

export interface TemplatePageProps {
  ctx: SiteContext;
}

export interface TemplateComponents {
  Layout: (props: TemplateLayoutProps) => ReactNode | Promise<ReactNode>;
  Home: (props: TemplatePageProps) => ReactNode | Promise<ReactNode>;
  /**
   * Optional product card for ecommerce templates. Every `ProductGrid` on the site (/shop, /shop/c/*, the product
   * page's "You may also like", `FeaturedProducts`) renders it instead of the shared card, so the inner pages match the
   * home page. It gets the shared card's props (`layout`, `showQuickAdd`, `hideFeaturedBadge`, …) and can wrap the
   * shared `ProductCard` with a className.
   */
  ProductCard?: (props: ProductCardProps) => ReactNode | Promise<ReactNode>;
  /**
   * Optional CTA band in the template's own style. The shared inner pages (/plans, /classes, /services, /team, /faq,
   * blog posts) render it in place of the stock `CtaBlock` banner, so they end like the home page.
   */
  Cta?: (props: TemplatePageProps) => ReactNode | Promise<ReactNode>;
  /**
   * Optional membership-plans grid for the gym /plans page, in the template's own style (e.g. the dark band with light
   * cards, or a signature pill above the grid). Render it without a heading: the page hero already names the page.
   */
  Plans?: (props: TemplatePageProps) => ReactNode | Promise<ReactNode>;
  /**
   * Optional reviews section in the template's own style (e.g. light stars on a dark band, or borderless serif
   * quotes) for shared inner pages that end with reviews (gym /join), so they match the home page. Render the
   * full section with its heading (h2). Without it those pages use the stock `TestimonialsBlock` carousel.
   */
  Testimonials?: (props: TemplatePageProps) => ReactNode | Promise<ReactNode>;
}

export interface TemplateModule {
  meta: TemplateMeta;
  components: TemplateComponents;
}

/** Helper for typed access to a section's data inside a template. */
export function section<S extends SectionDefinition>(ctx: SiteContext, def: S): (SectionContent<S> & { __enabled: boolean }) | null {
  const s = ctx.sections[def.key];
  if (!s || !s.enabled) return null;
  return { ...(s.data as SectionContent<S>), __enabled: true };
}
