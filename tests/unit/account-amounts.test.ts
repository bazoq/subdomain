import { describe, expect, it, vi } from "vitest";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { accountOrderAmounts } from "@/modules/accounts/amounts";
import type { AccountOrder } from "@/server/customer-auth/orders";

/**
 * Account order card (C3): closed orders (cancelled / returned) show no amount due and no pay prompt, and the payment
 * chip gets amountPaid so a refunded order whose store kept money reads "Partly refunded" (C2 ledger).
 */
// the card's client siblings import Server Actions (database); they render nothing that matters here
vi.mock("@/modules/accounts/ui/member-forms", () => ({ SessionKeepAlive: () => null, SignOutButton: () => null }));
vi.mock("@/modules/ecommerce/actions", () => ({}));
vi.mock("@/server/db", () => ({ db: {} }));

const { AccountOrderCard } = await import("@/modules/accounts/ui/account-shell");

const base = { status: "PENDING", total: 10_000, amountPaid: 0, advanceDue: 0 };

describe("accountOrderAmounts", () => {
  it("open COD order: nothing to pay now, the whole total on delivery", () => {
    expect(accountOrderAmounts(base)).toEqual({ closed: false, toPayNow: 0, showAdvance: false, onDelivery: 10_000 });
  });

  it("open made-to-order with an unpaid advance: advance due now, the rest on delivery", () => {
    expect(accountOrderAmounts({ ...base, advanceDue: 3_000 })).toEqual({ closed: false, toPayNow: 3_000, showAdvance: true, onDelivery: 7_000 });
    expect(accountOrderAmounts({ ...base, advanceDue: 3_000, amountPaid: 3_000, status: "PROCESSING" })).toEqual({ closed: false, toPayNow: 0, showAdvance: true, onDelivery: 7_000 });
    expect(accountOrderAmounts({ ...base, advanceDue: 10_000, amountPaid: 10_000 })).toEqual({ closed: false, toPayNow: 0, showAdvance: true, onDelivery: 0 });
  });

  it.each(["CANCELLED", "RETURNED"])("%s: nothing is asked, even with an unpaid advance", (status) => {
    expect(accountOrderAmounts({ ...base, status, advanceDue: 3_000 })).toEqual({ closed: true, toPayNow: 0, showAdvance: false, onDelivery: null });
    expect(accountOrderAmounts({ ...base, status, advanceDue: 3_000, amountPaid: 1_000 })).toEqual({ closed: true, toPayNow: 0, showAdvance: false, onDelivery: null });
  });
});

function order(over: Partial<AccountOrder>): AccountOrder {
  return {
    number: 1040,
    createdAt: "2026-12-18T10:00:00.000Z",
    status: "PENDING",
    paymentStatus: "UNPAID",
    paymentMethod: "BANK_TRANSFER",
    total: 10_000,
    amountPaid: 0,
    advanceDue: 3_000,
    leadTimeDays: null,
    shippingEta: null,
    items: [{ quantity: 1, madeToOrder: false }],
    linkPurpose: "order_placed",
    fullDetails: true,
    ...over,
  } as unknown as AccountOrder;
}
const card = (o: AccountOrder, lang: "en" | "ur" = "en") => renderToStaticMarkup(React.createElement(AccountOrderCard, { order: o, lang, prefix: "ORD-" }));

describe("AccountOrderCard", () => {
  it("open order with an advance due: To pay now + On delivery", () => {
    const html = card(order({}));
    expect(html).toContain("To pay now");
    expect(html).toContain("On delivery");
  });

  it("returned order whose store kept money: Partly refunded, no due amounts", () => {
    const html = card(order({ status: "RETURNED", paymentStatus: "REFUNDED", amountPaid: 500 }));
    expect(html).toContain("Partly refunded");
    expect(html).not.toContain("To pay now");
    expect(html).not.toContain("Advance");
    expect(html).not.toContain("On delivery");
  });

  it("cancelled order fully refunded: Refunded, no due amounts (Urdu too)", () => {
    const o = order({ status: "CANCELLED", paymentStatus: "REFUNDED", amountPaid: 0 });
    const en = card(o);
    expect(en).toContain(">Refunded<");
    expect(en).not.toContain("Partly refunded");
    expect(en).not.toContain("To pay now");
    expect(en).not.toContain("On delivery");
    const ur = card(o, "ur");
    expect(ur).not.toContain("ابھی ادا کرنا ہے");
    expect(ur).not.toContain("ڈیلیوری پر");
  });
});
