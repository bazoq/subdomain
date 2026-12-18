import "server-only";
import { db } from "@/server/db";
import { t, type Lang, type LocalizedString } from "@/lib/i18n";
import { toOrderDTO, toPublicOrderDTO } from "@/modules/ecommerce/mappers";
import type { OrderDTO } from "@/modules/ecommerce/types";
import { ORDER_LINK_PURPOSES, orderIdFromLinkKey, type OrderLinkPurpose } from "./constants";
import { showsFullDetails } from "./rules";

/**
 * Orders of a signed-in customer = the orders LINKED to the account (placed while signed in, or added through
 * "Add a past order"), never "every order with the account's phone": registration does not prove the phone, so guest
 * orders stay private until their number + phone are shown (claim). See accounts.md, decision "order visibility".
 */

export type AccountOrder = OrderDTO & { linkPurpose: OrderLinkPurpose; fullDetails: boolean };

async function linkedOrderIds(tenantId: string, customerId: string): Promise<Map<string, OrderLinkPurpose>> {
  const rows = await db.customerToken.findMany({
    where: { tenantId, customerId, purpose: { in: [...ORDER_LINK_PURPOSES] } },
    select: { tokenHash: true, purpose: true },
  });
  const out = new Map<string, OrderLinkPurpose>();
  for (const r of rows) {
    const id = orderIdFromLinkKey(r.tokenHash);
    if (id) out.set(id, r.purpose as OrderLinkPurpose);
  }
  return out;
}

const orderInclude = {
  items: { include: { product: { select: { slug: true, name: true } } } },
  payments: { orderBy: [{ createdAt: "asc" as const }, { id: "asc" as const }] },
};

function present(row: Parameters<typeof toOrderDTO>[0], purpose: OrderLinkPurpose, names: Map<string, string>): AccountOrder {
  const full = showsFullDetails(purpose);
  const base = toOrderDTO(row);
  const dto = full ? base : toPublicOrderDTO(base);
  return { ...dto, items: dto.items.map((i) => ({ ...i, name: names.get(i.id) || i.name })), linkPurpose: purpose, fullDetails: full };
}

function localNames(row: { items: { id: string; product: { name: unknown } | null }[] }, lang: Lang): Map<string, string> {
  // item names are snapshotted in the checkout language; show the product's current name in the page language
  return new Map(row.items.map((i) => [i.id, i.product ? t(i.product.name as LocalizedString, lang) : ""]));
}

export async function listAccountOrders(tenantId: string, customerId: string, lang: Lang, opts: { take?: number; skip?: number } = {}): Promise<{ orders: AccountOrder[]; total: number }> {
  const links = await linkedOrderIds(tenantId, customerId);
  if (!links.size) return { orders: [], total: 0 };
  const where = { tenantId, id: { in: Array.from(links.keys()) } };
  const [rows, total] = await Promise.all([
    db.order.findMany({ where, include: orderInclude, orderBy: [{ createdAt: "desc" }, { number: "desc" }], take: opts.take ?? 20, skip: opts.skip ?? 0 }),
    db.order.count({ where }),
  ]);
  return { orders: rows.map((r) => present(r, links.get(r.id) ?? "order_claimed", localNames(r, lang))), total };
}

/** One linked order by number, or null (not linked to this account / other tenant / unknown). */
export async function getAccountOrder(tenantId: string, customerId: string, number: number, lang: Lang): Promise<AccountOrder | null> {
  if (!Number.isInteger(number) || number <= 0) return null;
  const row = await db.order.findFirst({ where: { tenantId, number }, include: orderInclude });
  if (!row) return null;
  const links = await linkedOrderIds(tenantId, customerId);
  const purpose = links.get(row.id);
  if (!purpose) return null;
  return present(row, purpose, localNames(row, lang));
}

/** Counts for the overview page. */
export async function accountOrderStats(tenantId: string, customerId: string): Promise<{ total: number; open: number }> {
  const links = await linkedOrderIds(tenantId, customerId);
  if (!links.size) return { total: 0, open: 0 };
  const ids = Array.from(links.keys());
  const [total, open] = await Promise.all([
    db.order.count({ where: { tenantId, id: { in: ids } } }),
    db.order.count({ where: { tenantId, id: { in: ids }, status: { in: ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"] } } }),
  ]);
  return { total, open };
}
