import type { PolicySlug } from "../meta";

/**
 * Default policy texts are structured content: sections (id + title) made of paragraphs, lists and sub-headings, each
 * with its English and Urdu text side by side, so a translation can never go missing. Texts use the tokens of
 * ../meta.ts and `[[ … ]]` optional parts (see ../resolve.ts).
 *
 * `only` limits a block, list item or section to one store profile: "blades" (swords & knives stores) gets the
 * edged-product clauses, "general" (every other store) gets neutral wording instead.
 */

export type Profile = "blades" | "general";
export type Bi = { en: string; ur: string };

export type DefBlock =
  | { k: "p"; text: Bi; only?: Profile }
  | { k: "ul" | "ol"; items: Array<Bi & { only?: Profile }>; only?: Profile }
  | { k: "h3"; text: Bi; only?: Profile }
  | { k: "zones" };

export interface DefSection {
  id: string;
  title: Bi;
  blocks: DefBlock[];
  only?: Profile;
}

export interface PolicyDef {
  slug: PolicySlug;
  /** Meta description (tokens allowed, missing tokens drop the `[[ ]]` part they sit in). */
  summary: Bi;
  /** Untitled opening paragraphs, shown before the table of contents. */
  intro: DefBlock[];
  sections: DefSection[];
}

type Item = [en: string, ur: string] | [en: string, ur: string, only: Profile];

export const p = (en: string, ur: string, only?: Profile): DefBlock => ({ k: "p", text: { en, ur }, ...(only ? { only } : {}) });
export const h3 = (en: string, ur: string, only?: Profile): DefBlock => ({ k: "h3", text: { en, ur }, ...(only ? { only } : {}) });
const list =
  (k: "ul" | "ol") =>
  (items: Item[], only?: Profile): DefBlock => ({
    k,
    items: items.map(([en, ur, o]) => ({ en, ur, ...(o ? { only: o } : {}) })),
    ...(only ? { only } : {}),
  });
export const ul = list("ul");
export const ol = list("ol");
export const zones = (): DefBlock => ({ k: "zones" });
export const sec = (id: string, title: [en: string, ur: string], blocks: DefBlock[], only?: Profile): DefSection => ({
  id,
  title: { en: title[0], ur: title[1] },
  blocks,
  ...(only ? { only } : {}),
});

/** The contact section every policy ends with; each line disappears when its detail is not set. */
export const contactSection = (lead: [en: string, ur: string]): DefSection =>
  sec("contact", ["Contact us", "ہم سے رابطہ"], [
    p(lead[0], lead[1]),
    ul([
      ["**{legalName}**[[ (trading as {tradingName})]]", "**{legalName}**[[ (تجارتی نام: {tradingName})]]"],
      ["Address: {address}", "پتہ: {address}"],
      ["Phone: {phone}", "فون: {phone}"],
      ["WhatsApp: {whatsapp}", "واٹس ایپ: {whatsapp}"],
      ["Email: {email}", "ای میل: {email}"],
      ["Website: {domain}", "ویب سائٹ: {domain}"],
    ]),
  ]);
