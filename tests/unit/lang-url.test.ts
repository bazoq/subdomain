import { describe, expect, it } from "vitest";
import {
  effectiveLang,
  isUnprefixedPath,
  languageAlternates,
  localizePath,
  siteDefaultLang,
  siteLangs,
  splitLangPrefix,
  switchLangTarget,
} from "@/lib/lang-url";

/**
 * Language URLs of a tenant site (src/lib/lang-url.ts): the default language unprefixed, the other one under `/ur`
 * (English-default store) or `/en` (Urdu-default store); admin/API/media/feeds/SEO files never prefixed.
 */

const EN_SITE = { urduEnabled: true, defaultLang: "en" as const };
const UR_SITE = { urduEnabled: true, defaultLang: "ur" as const };
const EN_ONLY = { urduEnabled: false, defaultLang: "en" as const };
// Urdu switched off after it was the default: English is the only language
const UR_OFF = { urduEnabled: false, defaultLang: "ur" as const };

describe("site languages", () => {
  it("default, effective and published languages", () => {
    expect(siteDefaultLang(EN_SITE)).toBe("en");
    expect(siteDefaultLang(UR_SITE)).toBe("ur");
    expect(siteDefaultLang(UR_OFF)).toBe("en");
    expect(siteDefaultLang({ urduEnabled: true })).toBe("en");
    expect(effectiveLang("ur", EN_ONLY)).toBe("en");
    expect(effectiveLang("ur", EN_SITE)).toBe("ur");
    expect(effectiveLang("en", UR_SITE)).toBe("en");
    expect(siteLangs(EN_SITE)).toEqual(["en", "ur"]);
    expect(siteLangs(UR_SITE)).toEqual(["ur", "en"]);
    expect(siteLangs(UR_OFF)).toEqual(["en"]);
  });
});

describe("splitLangPrefix", () => {
  it("splits an exact lowercase /en or /ur first segment", () => {
    expect(splitLangPrefix("/ur")).toEqual({ lang: "ur", rest: "/" });
    expect(splitLangPrefix("/ur/")).toEqual({ lang: "ur", rest: "/" });
    expect(splitLangPrefix("/en/shop/c/swords")).toEqual({ lang: "en", rest: "/shop/c/swords" });
    expect(splitLangPrefix("/ur/shop/%D8%AA")).toEqual({ lang: "ur", rest: "/shop/%D8%AA" });
    for (const p of ["/", "/urdu", "/UR", "/en-gb", "/shop/ur", "", "/eng/x"]) expect(splitLangPrefix(p), p).toBeNull();
  });
});

describe("isUnprefixedPath", () => {
  it("admin, super, API, media, feeds, SEO files and internal trees are never prefixed", () => {
    for (const p of ["/admin", "/admin/orders", "/super", "/api/lang", "/media/t/a.webp", "/feeds/google.xml", "/robots.txt", "/sitemap.xml", "/manifest.webmanifest", "/favicon.ico", "/_sites/x", "/_next/static/a.js", "/.well-known/security.txt"]) {
      expect(isUnprefixedPath(p), p).toBe(true);
    }
    for (const p of ["/", "/shop", "/administrator", "/apis", "/mediakit", "/policies/terms", "/account/orders", "/robots.txt.bak"]) expect(isUnprefixedPath(p), p).toBe(false);
  });
});

describe("localizePath", () => {
  it("English-default store: /ur prefix for Urdu, unprefixed English", () => {
    expect(localizePath("/shop", "ur", EN_SITE)).toBe("/ur/shop");
    expect(localizePath("/shop", "en", EN_SITE)).toBe("/shop");
    expect(localizePath("/", "ur", EN_SITE)).toBe("/ur");
    expect(localizePath("/", "en", EN_SITE)).toBe("/");
    expect(localizePath("shop/x", "ur", EN_SITE)).toBe("/ur/shop/x");
  });

  it("Urdu-default store: /en prefix for English, unprefixed Urdu", () => {
    expect(localizePath("/shop", "en", UR_SITE)).toBe("/en/shop");
    expect(localizePath("/shop", "ur", UR_SITE)).toBe("/shop");
    expect(localizePath("/", "en", UR_SITE)).toBe("/en");
  });

  it("keeps query and hash, replaces an existing prefix (idempotent)", () => {
    expect(localizePath("/shop?q=talwar&page=2", "ur", EN_SITE)).toBe("/ur/shop?q=talwar&page=2");
    expect(localizePath("/?ref=x", "ur", EN_SITE)).toBe("/ur?ref=x");
    expect(localizePath("/faq#returns", "ur", EN_SITE)).toBe("/ur/faq#returns");
    expect(localizePath("/ur/shop?x=1", "en", EN_SITE)).toBe("/shop?x=1");
    expect(localizePath("/ur/shop", "ur", EN_SITE)).toBe("/ur/shop");
    expect(localizePath("/en/shop", "ur", EN_SITE)).toBe("/ur/shop");
    expect(localizePath("/ur", "en", EN_SITE)).toBe("/");
  });

  it("never prefixes excluded paths and never serves Urdu on a site without it", () => {
    expect(localizePath("/admin/orders", "ur", EN_SITE)).toBe("/admin/orders");
    expect(localizePath("/ur/admin", "ur", EN_SITE)).toBe("/admin");
    expect(localizePath("/sitemap.xml", "en", UR_SITE)).toBe("/sitemap.xml");
    expect(localizePath("/shop", "ur", EN_ONLY)).toBe("/shop");
    expect(localizePath("/ur/shop", "ur", UR_OFF)).toBe("/shop");
  });
});

describe("languageAlternates", () => {
  it("en, ur and x-default (= default language) for bilingual sites; English only otherwise", () => {
    expect(languageAlternates("/shop", EN_SITE)).toEqual({ en: "/shop", ur: "/ur/shop", "x-default": "/shop" });
    expect(languageAlternates("/shop", UR_SITE)).toEqual({ en: "/en/shop", ur: "/shop", "x-default": "/shop" });
    expect(Object.keys(languageAlternates("/", EN_SITE))).toEqual(["en", "ur", "x-default"]);
    expect(languageAlternates("/shop", EN_ONLY)).toEqual({ en: "/shop", "x-default": "/shop" });
  });
});

describe("switchLangTarget (/api/lang)", () => {
  it("sends the visitor to `back` in the target language's URL", () => {
    expect(switchLangTarget("/shop?q=x", "ur", EN_SITE)).toBe("/ur/shop?q=x");
    expect(switchLangTarget("/ur/shop?q=x", "en", EN_SITE)).toBe("/shop?q=x");
    expect(switchLangTarget("/shop", "en", UR_SITE)).toBe("/en/shop");
    expect(switchLangTarget("/en/shop", "ur", UR_SITE)).toBe("/shop");
    expect(switchLangTarget("/", "ur", EN_SITE)).toBe("/ur");
    expect(switchLangTarget("/admin/settings", "ur", EN_SITE)).toBe("/admin/settings");
    expect(switchLangTarget("/shop", "ur", EN_ONLY)).toBe("/shop");
  });

  it("without the site's settings only drops a stale prefix", () => {
    expect(switchLangTarget("/ur/shop?x=1", "en", null)).toBe("/shop?x=1");
    expect(switchLangTarget("/pricing", "ur", null)).toBe("/pricing");
    expect(switchLangTarget("/ur", "en", null)).toBe("/");
  });
});
