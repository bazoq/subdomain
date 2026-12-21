import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HeaderNav, darkBarHoverTint } from "@/modules/shared/ui/header-nav";
import { resolveHref, whatsappGreeting } from "@/templates/ui";
import type { SiteContext } from "@/templates/types";

/**
 * Round-5 cluster C2 (shared header, announcement bar, template links):
 *  - dark bars hover white/10 unless that drops the bar text under AA (mid-tone primary bars), then black/10;
 *  - the unscrolled transparent header is a dark focus surface (rings in the dark-surface colour);
 *  - the menu toggle's name follows its state; the drawer brand drops to 16px below 360px;
 *  - "whatsapp" link values open the chat with the float's localized greeting, "whatsapp?text=…" with their own.
 */

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

describe("darkBarHoverTint", () => {
  it("keeps the white tint on near-black bars (blades-01, slate, forest)", () => {
    expect(darkBarHoverTint(hex("#f4efe6"), hex("#090807"))).toBe("light"); // blades-01: must not change
    expect(darkBarHoverTint(hex("#ffffff"), hex("#111827"))).toBe("light");
    expect(darkBarHoverTint(hex("#ffffff"), hex("#052e16"))).toBe("light");
    expect(darkBarHoverTint(hex("#ffffff"), hex("#1e3a8a"))).toBe("light"); // clothing-04 indigo: 10.4:1, room to spare
  });

  it("switches to the black tint on mid-tone primary bars where white/10 fell under AA", () => {
    expect(darkBarHoverTint(hex("#ffffff"), hex("#15803d"))).toBe("dark"); // medical-02 / sports-01 green, 5.0:1
    expect(darkBarHoverTint(hex("#ffffff"), hex("#0d8073"))).toBe("dark"); // kitchen-04 teal, 4.8:1
  });

  it("ignores the alpha channel and picks the stronger tint when neither reaches AA", () => {
    expect(darkBarHoverTint(hex("#ffffff"), [...hex("#15803d"), 0.95])).toBe("dark");
    // dark text on a light bar: lifting raises the contrast
    expect(darkBarHoverTint(hex("#15120c"), hex("#d6a54a"))).toBe("light");
    expect(darkBarHoverTint(hex("#ffffff"), hex("#999999"))).toBe("dark"); // 2.8:1 either way: darken
    expect(darkBarHoverTint(hex("#666666"), hex("#888888"))).toBe("light"); // dark text: lighten
  });
});

const baseProps = {
  items: [{ label: "Shop", href: "/shop" }],
  brand: { name: "Corporate Counsel LLP" },
  lang: "en" as const,
  urduEnabled: true,
  account: { href: "/account" },
};

describe("HeaderNav (SSR)", () => {
  it("makes the unscrolled transparent bar a dark focus surface", () => {
    const html = renderToStaticMarkup(createElement(HeaderNav, { ...baseProps, variant: "transparent" }));
    const header = /<header class="([^"]*)"/.exec(html)?.[1] ?? "";
    expect(header).toContain("[--t-focus:var(--t-dark-fg)]");
    expect(header).toContain("[--t-focus-strong:var(--t-dark-fg)]");
    expect(header).not.toContain("data-surface");
  });

  it("leaves light bars alone", () => {
    const html = renderToStaticMarkup(createElement(HeaderNav, { ...baseProps, variant: "light" }));
    expect(html).not.toContain("--t-focus:");
    expect(html).not.toContain("--t-bar-tint");
    expect(html).toContain("hover:bg-t-muted");
  });

  it("dark bars hover through the measured tint variable (white/10 fallback); a template's hover class still wins", () => {
    const html = renderToStaticMarkup(createElement(HeaderNav, { ...baseProps, variant: "dark", account: { href: "/account", className: "hover:bg-t-dark-fg/10" } }));
    expect(html).not.toContain("hover:bg-white/10");
    expect(html).toContain("hover:bg-[var(--t-bar-tint,rgb(255_255_255/0.1))]");
    const account = /<a[^>]*href="\/account"[^>]*class="([^"]*)"|<a[^>]*class="([^"]*)"[^>]*href="\/account"/.exec(html);
    const cls = account?.[1] ?? account?.[2] ?? "";
    expect(cls).toContain("hover:bg-t-dark-fg/10");
    expect(cls).not.toContain("--t-bar-tint");
    // the language switch keeps its black tint on every dark bar
    expect(html).toContain("hover:bg-black/10");
  });

  it("names the closed menu toggle 'Open menu' (EN/UR) with aria-expanded=false", () => {
    const en = renderToStaticMarkup(createElement(HeaderNav, { ...baseProps }));
    expect(en).toMatch(/aria-label="Open menu" aria-expanded="false"/);
    const ur = renderToStaticMarkup(createElement(HeaderNav, { ...baseProps, lang: "ur" }));
    expect(ur).toMatch(/aria-label="مینیو کھولیں" aria-expanded="false"/);
  });

  it("server-renders the drawer title at 18px (the 16px fit is decided in the browser when the drawer opens)", () => {
    const html = renderToStaticMarkup(createElement(HeaderNav, { ...baseProps }));
    expect(html).toMatch(/<span dir="auto" class="font-heading min-w-0 truncate text-lg font-bold rtl:tracking-normal">Corporate Counsel LLP/);
  });
});

const ctx = (lang: "en" | "ur", whatsapp = "0345 1234567") =>
  ({ lang, tenant: { name: "Pitch Pro" }, settings: { contact: { whatsapp, phone: "", email: "" } } }) as unknown as SiteContext;

describe("resolveHref('whatsapp')", () => {
  it("prefills the float's localized greeting", () => {
    expect(whatsappGreeting(ctx("en"))).toBe("Hi Pitch Pro, I have a question.");
    expect(resolveHref("whatsapp", ctx("en"))).toEqual({ href: `https://wa.me/923451234567?text=${encodeURIComponent("Hi Pitch Pro, I have a question.")}`, external: true });
    const ur = resolveHref("whatsapp", ctx("ur")).href;
    expect(decodeURIComponent(ur.split("?text=")[1])).toBe(whatsappGreeting(ctx("ur")));
    expect(whatsappGreeting(ctx("ur"))).toContain("السلام علیکم Pitch Pro");
  });

  it("accepts a template's own message as whatsapp?text=…", () => {
    const msg = "Send us your foot size & colour";
    expect(resolveHref(`whatsapp?text=${encodeURIComponent(msg)}`, ctx("en")).href).toBe(`https://wa.me/923451234567?text=${encodeURIComponent(msg)}`);
    expect(resolveHref("whatsapp?text=Hi there", ctx("en")).href).toBe("https://wa.me/923451234567?text=Hi%20there");
    // an empty text falls back to the greeting
    expect(resolveHref("whatsapp?text=", ctx("en")).href).toContain(encodeURIComponent("I have a question."));
  });

  it("falls back to /contact without a number", () => {
    expect(resolveHref("whatsapp", ctx("en", ""))).toEqual({ href: "/contact", external: false });
    expect(resolveHref("whatsapp?text=Hi", ctx("en", ""))).toEqual({ href: "/contact", external: false });
  });
});
