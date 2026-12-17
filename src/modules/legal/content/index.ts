import type { PolicySlug } from "../meta";
import type { PolicyDef, Profile } from "./dsl";
import { disclaimer } from "./disclaimer";
import { privacy } from "./privacy";
import { returns } from "./returns";
import { shipping } from "./shipping";
import { terms } from "./terms";

export type { PolicyDef, Profile } from "./dsl";

/** Default texts of the five policies (structured, EN + UR). */
export const DEFAULT_POLICIES: Record<PolicySlug, PolicyDef> = { terms, privacy, returns, shipping, disclaimer };

/** Swords & knives stores get the edged-product clauses; every other store gets the neutral wording. */
export function profileFor(categoryKey: string): Profile {
  return categoryKey === "blades" ? "blades" : "general";
}
