import { afterEach, describe, expect, it, vi } from "vitest";

const { googleFontsCss, safeFontFaceCss } = await import("@/server/google-fonts");

/** Two blocks as Google serves them to a modern browser (comments, quotes, format(), unicode-range). */
const GOOGLE = `/* latin-ext */
@font-face {
  font-family: 'Cinzel';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url(https://fonts.gstatic.com/s/cinzel/v26/8vIJ7ww63mVu7gt7-GT7LEc.woff2) format('woff2');
  unicode-range: U+0100-02BA, U+02BD-02C5, U+1E00-1E9F, U+A720-A7FF;
}
/* latin */
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url(https://fonts.gstatic.com/s/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2) format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153;
}
`;
const HREF = "https://fonts.googleapis.com/css2?family=Cinzel:wght@400&family=Inter:wght@700&display=swap";

describe("safeFontFaceCss", () => {
  it("keeps Google's @font-face blocks (comments dropped)", () => {
    const css = safeFontFaceCss(GOOGLE)!;
    expect(css.match(/@font-face/g)).toHaveLength(2);
    expect(css).not.toContain("/*");
    expect(css).toContain("font-family: 'Inter'");
  });

  it("refuses anything that is not only gstatic @font-face blocks with font-display: swap", () => {
    const block = (src: string, extra = "font-display: swap;") => `@font-face { font-family: 'X'; ${extra} src: url(${src}) format('woff2'); }`;
    expect(safeFontFaceCss(block("https://fonts.gstatic.com/s/x/v1/a.woff2"))).not.toBeNull();
    expect(safeFontFaceCss(block("https://evil.example/a.woff2"))).toBeNull();
    expect(safeFontFaceCss(block("http://fonts.gstatic.com/s/x/v1/a.woff2"))).toBeNull();
    expect(safeFontFaceCss(block("data:font/woff2;base64,AAAA"))).toBeNull();
    expect(safeFontFaceCss(block("https://fonts.gstatic.com/s/x/v1/a.woff2", "font-display: block;"))).toBeNull();
    expect(safeFontFaceCss(`${GOOGLE}\nbody { color: red }`)).toBeNull();
    expect(safeFontFaceCss(`@import url(https://fonts.gstatic.com/x.css);${GOOGLE}`)).toBeNull();
    expect(safeFontFaceCss(`${GOOGLE}</style><script>alert(1)</script>`)).toBeNull();
    expect(safeFontFaceCss(GOOGLE.replace("'Inter'", "'In\\74 er'"))).toBeNull();
    expect(safeFontFaceCss("")).toBeNull();
    expect(safeFontFaceCss("x".repeat(200_000))).toBeNull();
  });
});

describe("googleFontsCss", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("fetches the css2 URL with a modern browser agent and a week of data cache", async () => {
    const fetchMock = vi.fn(async () => new Response(GOOGLE, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await googleFontsCss(HREF)).toContain("@font-face");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit & { next?: { revalidate?: number } }];
    expect(url).toBe(HREF);
    expect((init.headers as Record<string, string>)["user-agent"]).toMatch(/Chrome\/\d+/);
    expect(init.next?.revalidate).toBe(604_800);
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("keeps the <link> (null) for other URLs, no display=swap, errors, timeouts and unexpected css", async () => {
    const fetchMock = vi.fn(async () => new Response(GOOGLE, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await googleFontsCss(null)).toBeNull();
    expect(await googleFontsCss("https://example.com/css2?family=X&display=swap")).toBeNull();
    expect(await googleFontsCss(HREF.replace("&display=swap", ""))).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();

    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 500 })));
    expect(await googleFontsCss(HREF)).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new DOMException("timed out", "TimeoutError"); }));
    expect(await googleFontsCss(HREF)).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("body { color: red }", { status: 200 })));
    expect(await googleFontsCss(HREF)).toBeNull();
  });
});
