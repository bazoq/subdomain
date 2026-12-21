/**
 * Which websites the super admin's "Refresh demo content" may rewrite (pure, unit tested): demo websites only, and only
 * the platform's own demo of a template (`demo-<templateId>`), so a customer website that someone marked as a demo is
 * still never replaced with sample data.
 */
export type DemoRefreshTarget = { ok: true; tenantId: string; templateId: string } | { ok: false; message: string };

export function demoRefreshTarget(
  tenant: { id: string; slug: string; templateId: string; isDemo: boolean } | null,
  isRegistered: (templateId: string) => boolean,
): DemoRefreshTarget {
  if (!tenant) return { ok: false, message: "Website not found." };
  if (!tenant.isDemo) return { ok: false, message: "Only demo websites can be refreshed." };
  if (tenant.slug !== `demo-${tenant.templateId}`) return { ok: false, message: "Only the platform's own demo of a template (demo-<template>) can be refreshed." };
  if (!isRegistered(tenant.templateId)) return { ok: false, message: "This template is not in the registry." };
  return { ok: true, tenantId: tenant.id, templateId: tenant.templateId };
}

/** A demo whose content was seeded with an older demo-data version than the deployed one (no version = outdated). */
export function demoIsOutdated(settings: unknown, latest: number): boolean {
  const v = (settings as { demoDataVersion?: unknown } | null)?.demoDataVersion;
  return typeof v !== "number" || v < latest;
}
