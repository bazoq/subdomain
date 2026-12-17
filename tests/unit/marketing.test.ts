import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hasAnyTag, normalizeMarketingId, resolveMarketing, resolveVerification, splitAdsConversion, verificationMetadata } from "@/modules/marketing/ids";
import {
  CONSENT_ALL,
  CONSENT_MAX_AGE_SECONDS,
  CONSENT_NONE,
  consentCookieString,
  consentFromCookieHeader,
  effectiveConsent,
  googleConsent,
  parseConsent,
  serializeConsent,
} from "@/modules/marketing/consent";
import { attachEventSink, eventValue, purchaseEventId, toAdsConversion, toGa4, toMeta, toTikTok, trackEvent, type TrackedEvent } from "@/modules/marketing/events";
import { metaEventsUrl, metaPurchaseBody, normalizeCity, normalizeEmail, normalizePhoneDigits, tiktokPurchaseBody } from "@/modules/marketing/capi";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

describe("marketing ids", () => {
  it("normalises pasted ids, snippets and URLs; rejects malformed ones", () => {
    expect(normalizeMarketingId("ga4Id", " g-abc123xyz ")).toBe("G-ABC123XYZ");
    expect(normalizeMarketingId("ga4Id", "UA-12345-1")).toBeNull();
    expect(normalizeMarketingId("gtmId", "gtm-test001")).toBe("GTM-TEST001");
    expect(normalizeMarketingId("adsId", "AW-000000001")).toBe("AW-000000001");
    expect(normalizeMarketingId("adsId", "AW-12")).toBeNull();
    expect(normalizeMarketingId("metaPixelId", "000000000000001")).toBe("000000000000001");
    expect(normalizeMarketingId("metaPixelId", "12ab")).toBeNull();
    expect(normalizeMarketingId("tiktokPixelId", "test0000000")).toBe("TEST0000000");
    expect(normalizeMarketingId("googleVerification", '<meta name="google-site-verification" content="abcDEF123_-xyz" />')).toBe("abcDEF123_-xyz");
    expect(normalizeMarketingId("facebookVerification", "<script>alert(1)</script>")).toBeNull();
    expect(normalizeMarketingId("bingVerification", "0123456789abcdef0123456789abcdef")).toBe("0123456789ABCDEF0123456789ABCDEF");
    expect(normalizeMarketingId("ga4Id", 42)).toBeNull();
    expect(splitAdsConversion("AW-000000001/AbC-123_x")).toEqual({ adsId: "AW-000000001", label: "AbC-123_x" });
  });

  it("resolveMarketing: marketing section wins, legacy SEO ids as fallback, invalid dropped", () => {
    expect(resolveMarketing({ seo: { googleAnalyticsId: "G-LEGACY01", facebookPixelId: "1234567" } })).toMatchObject({
      ga4Id: "G-LEGACY01",
      adsId: null,
      metaPixelId: "1234567",
      consentMode: "ask",
    });
    expect(resolveMarketing({ seo: { googleAnalyticsId: "AW-123456789" } })).toMatchObject({ ga4Id: null, adsId: "AW-123456789" });
    const c = resolveMarketing({
      marketing: { ga4Id: "G-NEW00001", metaPixelId: "bad", adsPurchaseLabel: "label01", consentMode: "implied" },
      seo: { googleAnalyticsId: "G-LEGACY01", facebookPixelId: "1234567" },
    });
    expect(c).toMatchObject({ ga4Id: "G-NEW00001", metaPixelId: "1234567", adsId: null, adsPurchaseLabel: null, consentMode: "implied" });
    expect(hasAnyTag(resolveMarketing({}))).toBe(false);
    expect(hasAnyTag(resolveMarketing(null))).toBe(false);
    expect(hasAnyTag(c)).toBe(true);
  });

  it("verification metas only for valid codes", () => {
    expect(verificationMetadata(resolveVerification({}))).toBeUndefined();
    expect(
      verificationMetadata(resolveVerification({ marketing: { googleVerification: "abcDEF123_-xyz", facebookVerification: "abc123def456", tiktokVerification: "bad code!", bingVerification: "0123456789ABCDEF0123456789ABCDEF" } })),
    ).toEqual({ google: "abcDEF123_-xyz", other: { "facebook-domain-verification": "abc123def456", "msvalidate.01": "0123456789ABCDEF0123456789ABCDEF" } });
  });
});

describe("consent", () => {
  const now = 1_800_000_000;
  it("round-trips the cookie and expires it after ~6 months", () => {
    const v = serializeConsent({ analytics: true, ads: false }, now);
    expect(v).toBe(`v1.1.0.${now}`);
    expect(parseConsent(v, now + 10)).toEqual({ analytics: true, ads: false, at: now });
    expect(parseConsent(v, now + CONSENT_MAX_AGE_SECONDS + 1)).toBeNull();
    expect(parseConsent(`v1.1.1.${now + 3600}`, now)).toBeNull(); // from the future
    for (const bad of ["", "v2.1.1.1800000000", "v1.2.0.1800000000", "v1.1.1.abc", "v1.1.1"]) expect(parseConsent(bad, now), bad).toBeNull();
    expect(consentFromCookieHeader(`a=1; sf_consent=${v}; b=2`, now)).toMatchObject({ analytics: true, ads: false });
    expect(consentFromCookieHeader("a=1", now)).toBeNull();
    expect(consentCookieString(CONSENT_ALL, true, now)).toBe(`sf_consent=v1.1.1.${now}; Max-Age=${CONSENT_MAX_AGE_SECONDS}; Path=/; SameSite=Lax; Secure`);
    expect(CONSENT_MAX_AGE_SECONDS).toBeGreaterThanOrEqual(180 * 86400);
  });
  it("ask mode grants nothing before a choice; implied grants all; Consent Mode v2 keys", () => {
    expect(effectiveConsent("ask", null)).toEqual(CONSENT_NONE);
    expect(effectiveConsent("ask", { analytics: true, ads: false })).toEqual({ analytics: true, ads: false });
    expect(effectiveConsent("implied", null)).toEqual(CONSENT_ALL);
    expect(googleConsent({ analytics: true, ads: false })).toEqual({ ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
  });
});

describe("event mapping", () => {
  const item = { id: "p1", name: "Chef Knife", category: "Kitchen Knives", price: 9500, quantity: 2 };
  const purchase: TrackedEvent = { name: "purchase", transactionId: "1042", items: [item, { id: "v9", name: "Sheath", price: 1500 }], value: 21000, shipping: 500, coupon: "EID", paymentType: "cod", eventId: purchaseEventId("1042") };

  it("GA4 recommended events with PKR value, items and event_id", () => {
    expect(toGa4({ name: "add_to_cart", items: [item], eventId: "e1" })).toEqual({
      name: "add_to_cart",
      params: { currency: "PKR", value: 19000, event_id: "e1", items: [{ item_id: "p1", item_name: "Chef Knife", item_category: "Kitchen Knives", price: 9500, quantity: 2, index: 0 }] },
    });
    const list = toGa4({ name: "view_item_list", items: [item], listId: "category:kitchen", listName: "Kitchen", eventId: "e2" }).params;
    expect(list).toMatchObject({ item_list_id: "category:kitchen", item_list_name: "Kitchen" });
    expect(list.value).toBeUndefined();
    expect(toGa4(purchase).params).toMatchObject({ transaction_id: "1042", value: 21000, shipping: 500, coupon: "EID", payment_type: "cod", event_id: "purchase.1042" });
    expect(eventValue({ name: "begin_checkout", items: [item, { id: "x", name: "y", price: 100 }] })).toBe(19100);
  });

  it("Google Ads conversion only for purchase with id + label", () => {
    expect(toAdsConversion(purchase, "AW-000000001", "AbC-123_x")).toEqual({ send_to: "AW-000000001/AbC-123_x", value: 21000, currency: "PKR", transaction_id: "1042" });
    expect(toAdsConversion(purchase, "AW-000000001", null)).toBeNull();
    expect(toAdsConversion({ name: "add_to_cart", items: [item], eventId: "e" }, "AW-000000001", "x")).toBeNull();
  });

  it("Meta standard events (no Meta event for view_item_list)", () => {
    expect(toMeta({ name: "view_item_list", items: [item], eventId: "e" })).toBeNull();
    expect(toMeta({ name: "view_item", items: [{ ...item, group: true, quantity: 1 }], eventId: "e3" })).toEqual({
      name: "ViewContent",
      eventId: "e3",
      params: { content_ids: ["p1"], content_type: "product_group", contents: [{ id: "p1", quantity: 1, item_price: 9500 }], value: 9500, currency: "PKR", content_name: "Chef Knife", content_category: "Kitchen Knives" },
    });
    expect(toMeta({ name: "begin_checkout", items: [item], eventId: "e" })?.name).toBe("InitiateCheckout");
    expect(toMeta({ name: "add_payment_info", items: [item], eventId: "e" })?.name).toBe("AddPaymentInfo");
    expect(toMeta(purchase)).toMatchObject({ name: "Purchase", eventId: "purchase.1042", params: { value: 21000, order_id: "1042", num_items: 3, content_ids: ["p1", "v9"] } });
  });

  it("TikTok: purchase sends PlaceAnOrder + CompletePayment with stable ids", () => {
    const calls = toTikTok(purchase);
    expect(calls.map((c) => [c.name, c.eventId])).toEqual([
      ["PlaceAnOrder", "placeorder.1042"],
      ["CompletePayment", "purchase.1042"],
    ]);
    expect(calls[1].params).toMatchObject({ value: 21000, currency: "PKR", order_id: "1042", content_type: "product" });
    expect((calls[1].params.contents as unknown[])[0]).toEqual({ content_id: "p1", content_type: "product", content_name: "Chef Knife", content_category: "Kitchen Knives", price: 9500, quantity: 2 });
    expect(toTikTok({ name: "view_item_list", items: [item], eventId: "e" })).toEqual([]);
    expect(toTikTok({ name: "add_to_cart", items: [item], eventId: "e" })[0].name).toBe("AddToCart");
  });
});

describe("trackEvent runtime", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("queues events until the loader attaches, then delivers in order; ids are unique except purchase", () => {
    vi.stubGlobal("window", {});
    const a = trackEvent({ name: "view_item", items: [{ id: "p1", name: "K", price: 1 }] });
    const b = trackEvent({ name: "add_to_cart", items: [{ id: "p1", name: "K", price: 1 }] });
    expect(a).not.toBe(b);
    expect(trackEvent({ name: "view_item", items: [] })).toMatch(/^view_item\./); // empty: dropped
    const seen: string[] = [];
    const detach = attachEventSink((ev) => seen.push(`${ev.name}:${ev.eventId}`));
    expect(seen).toEqual([`view_item:${a}`, `add_to_cart:${b}`]);
    expect(trackEvent({ name: "purchase", transactionId: "7", value: 1, items: [{ id: "p1", name: "K", price: 1 }] })).toBe("purchase.7");
    expect(seen).toHaveLength(3);
    detach();
    trackEvent({ name: "view_item", items: [{ id: "p1", name: "K", price: 1 }] });
    expect(seen).toHaveLength(3);
  });
  it("is a no-op on the server", () => {
    expect(trackEvent({ name: "view_item", items: [{ id: "p1", name: "K", price: 1 }] })).toMatch(/^view_item\./);
  });
});

describe("server purchase events (Meta CAPI / TikTok Events API)", () => {
  const order = {
    number: 1042,
    total: 21000,
    customerEmail: " Ali@Example.PK ",
    customerPhone: "0300-1234567",
    city: "Lahore ",
    createdAt: "2026-12-16T10:00:00Z",
    items: [{ productId: "p1", variantId: null, name: "Chef Knife", unitPrice: 9500, quantity: 2 }],
  };
  const meta = { ip: "203.0.113.9", userAgent: "UA", url: "https://forge.pk/checkout", fbp: "fb.1.1.1", fbc: null, ttp: "ttp1", ttclid: null };

  it("normalises before hashing", () => {
    expect(normalizeEmail(" Ali@Example.PK ")).toBe("ali@example.pk");
    expect(normalizePhoneDigits("0300-1234567")).toBe("923001234567");
    expect(normalizePhoneDigits("+92 300 1234567")).toBe("923001234567");
    expect(normalizePhoneDigits("3001234567")).toBe("923001234567");
    expect(normalizePhoneDigits("12")).toBeNull();
    expect(normalizeCity(" Lahore ")).toBe("lahore");
  });

  it("Meta body: hashed user data, same event_id as the browser, no raw PII", () => {
    const body = metaPurchaseBody(order, meta);
    const ev = body.data[0];
    expect(ev).toMatchObject({ event_name: "Purchase", event_id: "purchase.1042", action_source: "website", event_time: 1797415200 });
    expect(ev.user_data).toMatchObject({ em: [sha("ali@example.pk")], ph: [sha("923001234567")], ct: [sha("lahore")], country: [sha("pk")], client_ip_address: "203.0.113.9", fbp: "fb.1.1.1" });
    expect(ev.custom_data).toMatchObject({ currency: "PKR", value: 21000, order_id: "1042", content_ids: ["p1"] });
    const json = JSON.stringify(body);
    expect(json).not.toContain("Ali@");
    expect(json).not.toContain("1234567\"");
    expect(metaEventsUrl("000000000000001")).toMatch(/^https:\/\/graph\.facebook\.com\/v\d+\.\d+\/000000000000001\/events$/);
  });

  it("TikTok body: PlaceAnOrder + CompletePayment with the browser ids", () => {
    const body = tiktokPurchaseBody(order, meta, "TEST0000000");
    expect(body).toMatchObject({ event_source: "web", event_source_id: "TEST0000000" });
    expect(body.data.map((d) => [d.event, d.event_id])).toEqual([
      ["PlaceAnOrder", "placeorder.1042"],
      ["CompletePayment", "purchase.1042"],
    ]);
    expect(body.data[0].user).toMatchObject({ email: sha("ali@example.pk"), phone: sha("+923001234567"), ttp: "ttp1", ip: "203.0.113.9" });
  });
});
