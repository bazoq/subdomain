/**
 * Lead statuses, shared by server pages, client forms and server actions. Kept out of the "use client" form module:
 * a constant exported from a client module reaches Server Components as a client reference, not as the array
 * (`/admin/leads` crashed with "LEAD_STATUSES.map is not a function").
 */
export const LEAD_STATUSES = ["NEW", "CONTACTED", "IN_PROGRESS", "CLOSED", "SPAM"] as const;

export type LeadStatusValue = (typeof LEAD_STATUSES)[number];
