import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

/**
 * Round-5 C2: the announcement bar's landmark and dismiss-button names follow the page language (they were English on
 * Urdu pages). The bar renders on the client only (the server snapshot is "hidden"), so the store hook reads the
 * client snapshot here, and `<html lang>` is stubbed for the prop-less fallback.
 */
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return { ...actual, useSyncExternalStore: (_s: unknown, getSnapshot: () => unknown) => getSnapshot() };
});

const { AnnouncementBarClient } = await import("@/modules/shared/ui/announcement-bar-client");

const render = (props: { lang?: "en" | "ur" }) => renderToStaticMarkup(createElement(AnnouncementBarClient, { storageKey: "k", text: "Eid sale", ...props }));

describe("AnnouncementBarClient names", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses the lang prop", () => {
    expect(render({ lang: "en" })).toContain('aria-label="Announcement"');
    expect(render({ lang: "en" })).toContain('aria-label="Dismiss announcement"');
    expect(render({ lang: "ur" })).toContain('aria-label="اعلان"');
    expect(render({ lang: "ur" })).toContain('aria-label="اعلان بند کریں"');
  });

  it("falls back to <html lang> (ur-PK / en-PK)", () => {
    vi.stubGlobal("document", { documentElement: { lang: "ur-PK" } });
    expect(render({})).toContain('aria-label="اعلان بند کریں"');
    vi.stubGlobal("document", { documentElement: { lang: "en-PK" } });
    expect(render({})).toContain('aria-label="Dismiss announcement"');
  });
});
