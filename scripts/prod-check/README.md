# prod-check — production-readiness checker

Audits one template demo site (`demo-<id>.<host>`) page by page, in English and Urdu, at several widths, and
writes a report with every finding. Plain Node ESM, uses only `playwright-core` (local Chrome, Edge fallback) and
`axe-core` from `node_modules`; nothing is downloaded.

```bash
node scripts/prod-check/run.mjs blades-01                       # all checks, 5 widths, EN+UR, ≤40 pages
node scripts/prod-check/run.mjs blades-01 --viewports 390,1440  # faster
node scripts/prod-check/run.mjs blades-01 --flows --viewports 390
node scripts/prod-check/run.mjs blades-01 --vitals --base http://demo-blades-01.localhost:3000   # against `next start`
node scripts/prod-check/run.mjs law-01 --viewports 390 --pages 8 --only http,axe,layout
```

Output: `.audit/prod-check/<id>/<YYYYMMDD-HHMM>/` (git-ignored)

- `report.json` — options, discovered pages, every page view (status, timing, screenshot), every finding, vitals, flows.
- `summary.md` — totals per check, page table, vitals table, flows, then findings grouped by check → severity →
  identical finding, each with its occurrences (`path lang@viewport`), selector, HTML snippet and screenshot.
- `shots/<page>-<lang>-<width>.jpg` — viewport-sized JPEG (quality 55, 1x), one per page view;
  `flows/*.jpg` — screenshot of each failed flow step / soft assertion.

Exit code: `1` when any **error** finding exists, `0` otherwise (`2` = usage/crash). Stdout gets a one-screen
count table; per-page progress goes to stderr (`--quiet` hides it).

## Options

| option | default | |
|---|---|---|
| `--base <url>` | `http://demo-<id>.localhost:3000` | site origin |
| `--viewports <list>` | `320,390,768,1024,1440` | widths (heights 568/844/1024/768/900); `<1024` = mobile + touch |
| `--langs <list>` | `en,ur` | language via the `sf_lang` cookie |
| `--pages <n>` | `40` | page cap (the 404 probe is always included) |
| `--vitals` | off | lab vitals; skipped with a notice when the page is served by `next dev` |
| `--flows` | off | functional flows; they create orders/leads named **"Prod Check"** in the local DB |
| `--only <list>` | all | `http,headings,images,links,layout,document,structured,fonts,untranslated,axe,focus,vitals,flows` |

## Page discovery

Home; every same-origin link in the header/nav, the mobile drawer (opened at 390) and the footer; `/sitemap.xml`
URLs of the same host (demo hosts serve an empty sitemap); for ecommerce templates (a `/shop` link exists): one
`/shop/c/<category>`, a product with variant options (if any in the first 10) and another product, `/shop?q=…&sort=…`,
`/shop`, `/cart`, `/checkout` (both audited with one product in the cart), `/contact`; `/faq` and `/about` when linked; one detail page per listing section
linked from the home content (`/team/<slug>`, `/services/<slug>`, `/packages/<slug>`, …); the 404 probe
`/prod-check-404`. Navigation: `domcontentloaded` + network idle ≤ 10 s, one retry on `net::ERR_*` (waiting up to 2 min for a
restarting dev server) or on a timeout (first compile), then a scroll
through the page (lazy images, reveal animations) before the checks. One browser, one context per lang × width,
max 2 pages in parallel.

## Checks (severity)

| # | check | what |
|---|---|---|
| 1 | `http` | status 200 (404 probe: 404 + h1 + link home) **error**; console errors, page errors **error**; failed same-origin requests **error**; failed third-party images/fonts **warn** (grouped per host) |
| 2 | `axe` | axe-core tags wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, best-practice; critical/serious **error**, moderate/minor **warn**; first 3 targets + HTML |
| 3 | `layout` | horizontal overflow (`scrollWidth > clientWidth + 1`) **error** with the widest offenders; text partially clipped by an `overflow:hidden/clip` box (ellipsis/line-clamp/marquee excluded) **warn**; links/buttons partially overlapping by > 4 px **warn** (a fixed floating button only when it hides ≥ 50 % or the centre of the other target) |
| 4 | `headings` | exactly one h1 **error**; level skips **warn**; empty headings **error** |
| 5 | `images` | no alt attribute **error**; broken **error**; > 2.5× wasted pixels for the rendered box (real file size, object-fit aware) **warn**; no width/height/aspect box **info** |
| 6 | `links` | link/button without accessible name **error**; target < 24×24 px without the 2.5.8 spacing exception, not inline in text **warn**; `href="#"`/`javascript:` **warn**; duplicate ids **error** |
| 7 | `document` | `<html lang/dir>` match the language **error**; title 15–65 chars **warn** (missing **error**); description 50–165 **warn**; canonical absolute **warn**; og:title/description/image (image answers 200 `image/*`) **warn**; twitter:card **info**; 404 page: noindex **warn** (no canonical/og required); duplicate titles/descriptions per language across pages with different canonicals **warn** |
| 8 | `structured` | JSON-LD parses **error**; home has an Organization/LocalBusiness/Store-like node **warn**; product pages: Product with name, image, offers.price, priceCurrency, availability **error**; BreadcrumbList on inner pages **info** |
| 9 | `fonts` | UR: Noto Nastaliq Urdu face loaded and `document.fonts.check` true **error**; h1/body primary web font never loaded **warn** |
| 10 | `focus` | Tab through 25 elements: no outline/box-shadow indicator **error** (colour-only change **warn**); focus on an invisible element **warn**; first focusable is a skip link to main **warn** |
| 11 | `untranslated` | UR pages: visible Latin-only text with 3+ letter words (tenant name, Rs/PKR, numbers, SKUs, e-mails, URLs, `lang="en"`, `translate="no"` and common brand names excluded) **warn** |

`document`, `structured` and `fonts` run once per page × language (at the widest viewport); the rest at every width.

## --vitals (production server)

Home, the first listing page and the first product/detail page, each in a fresh context (no cache):
mobile 390×844 @1x with 150 ms RTT, 1.6 Mbps down, 750 Kbps up and CPU ×4; desktop 1440×900 unthrottled.
Measures LCP, CLS (no recent input), TBT (long tasks − 50 ms between FCP and load + 5 s), FCP, TTFB, transfer
bytes by type (CDP) and request count.

| metric | threshold | mobile | desktop |
|---|---|---|---|
| LCP | ≤ 2500 ms | error | warn |
| CLS | ≤ 0.1 | error | warn |
| TBT | ≤ 200 ms | error | warn |
| JS transfer | ≤ 350 KB | warn | warn |
| any image | ≤ 300 KB | warn | warn |

## --flows

- **ecommerce** (EN + UR × 390/1440 of the chosen widths): shop → product (variant chosen) → Add to cart → header
  badge increments → second product → `/cart` qty +1 updates the line total, remove the second line → `/checkout`
  empty submit: errors shown, focus on the first invalid field, `aria-invalid` + `aria-describedby` on each (each
  missing item = error) → fill "Prod Check" / 03001234567 / "House 1, Street 2" / first city → coupon WELCOME10 (warn
  if refused) → COD order → confirmation shows the number → `/order/<n>` with and without token.
- **contact** (per language, first width): empty submit (errors + focus), phone "12" (error, other fields kept),
  valid submit shows a `role="status"` success message. The lead form allows 5 submits / 10 min per IP.
- **lang-toggle**: EN → UR → EN keeps path + query on 3 pages.
- **mobile-menu** (390, per language): opens, focus inside, Tab stays inside, Escape closes and returns focus to the toggle.

A failed step is an **error** with the step name and a screenshot; the rest of that flow is skipped.

## Modules

`run.mjs` CLI + orchestration · `discover.mjs` pages · `checks/*.mjs` one file per check (`setup`, `run`,
optional `crossPage`) · `vitals.mjs` · `flows.mjs` · `report.mjs` · `lib.mjs` (Node HTTP that works for
`*.localhost`, navigation, pool, in-page helpers `window.__pc`). Lint: `npx eslint scripts/prod-check`.
