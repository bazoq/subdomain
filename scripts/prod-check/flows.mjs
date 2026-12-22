/**
 * --flows: functional flows on the running site. They write to the LOCAL audit DB; every record is named
 * "Prod Check" so it can be found and cleaned up.
 *  - ecommerce (when /shop exists): shop → product (variant) → add to cart → badge → second product → cart qty/remove
 *    → checkout validation (errors, focus, aria-invalid/aria-describedby) → valid COD order (+ coupon) → order page.
 *  - contact: empty submit, invalid phone keeps other fields, valid submit shows success.
 *  - language toggle keeps the current page (EN → UR → EN) on 3 pages. The non-default language may carry a /en or /ur
 *    prefix (src/lib/lang-url.ts): "/shop" and "/ur/shop" are the same page.
 *  - mobile menu at 390: opens, focus stays inside while tabbing, Escape closes and returns focus to the toggle.
 * A failed step is an error finding with the step name and a screenshot; later steps of that flow are skipped.
 */
import { join } from "node:path";
import { asciiDigits, ensureDir, gotoPage, slugPath, truncate } from "./lib.mjs";

const TEST = { name: "Prod Check", phone: "03001234567", address: "House 1, Street 2", email: "prodcheck@example.com", message: "Prod Check: automated production-readiness test message." };
const RX = { addToCart: { en: /add to cart/i, ur: /کارٹ میں شامل/ } };

class Flow {
  constructor(name, lang, viewport, page, out) {
    Object.assign(this, { name, lang, viewport, page, out, steps: [], ok: true, order: null });
  }

  async shot(label) {
    const dir = ensureDir(this.out.outDir, "flows");
    const file = join(dir, `${this.name}-${this.lang}-${this.viewport}-${slugPath(`/${label}`)}.jpg`);
    await this.page.screenshot({ path: file, type: "jpeg", quality: 55 }).catch(() => undefined);
    return file;
  }

  finding(severity, step, message, extra = {}) {
    let path = "/";
    try {
      const u = new URL(this.page.url());
      path = u.pathname + u.search;
    } catch {
      /* about:blank */
    }
    this.out.findings.push({
      check: "flows",
      severity,
      rule: `${this.name}:${step}`,
      message: truncate(message, 400),
      url: this.page.url(),
      path,
      lang: this.lang,
      viewport: String(this.viewport),
      key: `flows|${this.name}|${step}|${message.slice(0, 80)}`,
      ...extra,
    });
  }

  /** Runs a step; a throw marks the flow failed (error finding + screenshot) and skips the rest. */
  async step(name, fn) {
    if (!this.ok) {
      this.steps.push({ name, ok: false, skipped: true });
      return null;
    }
    try {
      const r = await fn();
      this.steps.push({ name, ok: true });
      return r;
    } catch (e) {
      this.ok = false;
      const msg = String(e?.message ?? e).split("\n")[0];
      const screenshot = await this.shot(name);
      this.steps.push({ name, ok: false, error: msg });
      this.finding("error", name, `${name}: ${msg}`, { screenshot });
      return null;
    }
  }

  /** Soft assertion: records a finding (with screenshot) but keeps the flow going. */
  async soft(severity, step, message) {
    const screenshot = await this.shot(`${step}-soft`);
    this.finding(severity, step, message, { screenshot });
  }

  result() {
    return { flow: this.name, lang: this.lang, viewport: this.viewport, ok: this.ok, steps: this.steps, order: this.order };
  }
}

async function poll(fn, timeout = 8000, every = 250) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    last = await fn().catch(() => undefined);
    if (last) return last;
    await new Promise((r) => setTimeout(r, every));
  }
  return last;
}

async function open(page, url) {
  // Flows click right after loading: lazy client islands download their code after the load event, which on a busy
  // `next dev` took longer than the 10 s idle wait, so clicks landed before hydration (false flow errors). Wait for the
  // load event and up to 30 s of network idle here; production pages are idle long before that.
  const r = await gotoPage(page, url, { idle: 30_000 });
  await page.waitForLoadState("load", { timeout: 30_000 }).catch(() => undefined);
  if (r.error) throw new Error(`navigation failed: ${r.error}`);
  if (r.status >= 400) throw new Error(`HTTP ${r.status} for ${new URL(url).pathname}`);
  return r;
}

/** Reads the header cart count from the cart link/button aria-label "(N)" or its badge text; null when absent. */
async function cartCount(page) {
  const raw = await page.evaluate(() => {
    const H = window.__pc;
    const cands = Array.from(document.querySelectorAll('header a[href$="/cart"], a[href="/cart"], header button[aria-label], button[aria-label]')).filter((el) => H.visible(el));
    for (const el of cands) {
      const label = el.getAttribute("aria-label") ?? "";
      if (!el.matches('a[href$="/cart"]') && !/cart|bag|basket|کارٹ|ٹوکری|تھیلا/i.test(label)) continue;
      const m = label.match(/\(([\d۰-۹]+)\)/);
      if (m) return m[1];
      return (el.innerText.match(/[\d۰-۹]+/) ?? ["0"])[0];
    }
    return null;
  });
  return raw == null ? null : Number(asciiDigits(raw));
}

/** Picks the first available value in every option fieldset that has no selection yet. */
async function chooseVariants(page) {
  const sets = page.locator("main fieldset:has(button[aria-pressed])");
  const n = await sets.count();
  for (let i = 0; i < n; i++) {
    const set = sets.nth(i);
    if (await set.locator('button[aria-pressed="true"]').count()) continue;
    const btn = set.locator('button[aria-pressed="false"]:not(.line-through)').first();
    if (await btn.count()) await btn.click();
    else await set.locator("button[aria-pressed]").first().click();
  }
  return n;
}

async function addToCartButton(page, lang) {
  const byText = page.locator("main button:visible").filter({ hasText: RX.addToCart[lang] ?? RX.addToCart.en });
  if (await byText.count()) return byText.first();
  return page.locator("main button.t-btn-primary:visible:not([disabled])").first();
}

/**
 * Adds the product at `key` (choosing variants) and returns the cart count afterwards. `flow` only needs
 * { page, lang } (run.mjs uses it to put one item in the cart before auditing /cart and /checkout).
 */
export async function addProduct(flow, base, key) {
  const { page, lang } = flow;
  await open(page, `${base}${key}`);
  const before = (await cartCount(page)) ?? 0;
  const sets = await chooseVariants(page);
  const btn = await addToCartButton(page, lang);
  if (!(await btn.count())) throw new Error("no Add to cart button on the product page");
  if (await btn.isDisabled()) {
    // the first combination may be unavailable: try other values of the last option
    const last = page.locator("main fieldset:has(button[aria-pressed])").last();
    const vals = last.locator("button[aria-pressed]");
    for (let i = 1; i < Math.min(6, await vals.count()) && (await btn.isDisabled()); i++) await vals.nth(i).click();
    if (await btn.isDisabled()) throw new Error("Add to cart stays disabled after choosing options");
  }
  await btn.click();
  const after = await poll(async () => {
    const c = await cartCount(page);
    return c != null && c > before ? c : null;
  }, 8000);
  // close a cart drawer if one opened
  await page.keyboard.press("Escape").catch(() => undefined);
  return { before, after: after ?? (await cartCount(page)), variants: sets };
}

/** Marks cart lines (one quantity group each) with data-pc-line and returns their state. */
async function cartLines(page) {
  return page.evaluate(() => {
    const H = window.__pc;
    const groups = Array.from(document.querySelectorAll('main [role="group"]')).filter((g) => g.querySelectorAll("button").length >= 2 && H.visible(g));
    const lines = [];
    for (const g of groups) {
      // climb to the outermost ancestor that still contains only this quantity group
      let line = g;
      while (line.parentElement && line.parentElement.querySelectorAll('[role="group"]').length === 1 && line.parentElement !== document.querySelector("main")) line = line.parentElement;
      const i = lines.length;
      line.setAttribute("data-pc-line", String(i));
      const btns = Array.from(g.querySelectorAll("button"));
      const inc = btns.find((b) => /increase|بڑھائیں/i.test(b.getAttribute("aria-label") ?? "")) ?? btns[btns.length - 1];
      inc.setAttribute("data-pc-inc", String(i));
      const rm = Array.from(line.querySelectorAll("button")).find((b) => !g.contains(b) && /remove|delete|ہٹائیں|حذف/i.test(b.getAttribute("aria-label") ?? b.textContent ?? ""));
      if (rm) rm.setAttribute("data-pc-rm", String(i));
      const nums = (line.innerText.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0)).match(/\d[\d,]*/g) ?? []).map((n) => Number(n.replace(/,/g, "")));
      lines.push({ qty: Number((g.innerText.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0)).match(/\d+/) ?? ["0"])[0]), max: Math.max(0, ...nums), hasRemove: !!rm });
    }
    return lines;
  });
}

/** Visible form fields with their container text (used to detect inline errors generically). */
async function fieldState(page, formSel) {
  return page.evaluate((fs) => {
    const H = window.__pc;
    const form = document.querySelector(fs);
    if (!form) return null;
    const fields = Array.from(form.querySelectorAll("input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea")).filter((el) => H.visible(el) && el.tabIndex >= 0 && !/coupon/i.test(el.id + el.name));
    return fields.map((el, i) => {
      el.setAttribute("data-pc-field", String(i));
      const desc = (el.getAttribute("aria-describedby") ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
        .join(" ");
      return {
        i,
        id: el.id || el.name || H.sel(el),
        label: (el.labels?.[0]?.textContent ?? el.getAttribute("aria-label") ?? el.getAttribute("placeholder") ?? el.name ?? "").trim().slice(0, 40),
        invalid: el.getAttribute("aria-invalid") === "true",
        describedby: desc,
        container: (el.parentElement?.innerText ?? "").trim(),
        value: el.value,
        focused: document.activeElement === el,
      };
    });
  }, formSel);
}

/**
 * Submits `formSel` and checks validation feedback: errors appear, focus moves to the first invalid field, and
 * each invalid field has aria-invalid + aria-describedby pointing at the message. Returns the invalid fields.
 */
async function submitAndCheckErrors(flow, formSel, stepName, { expectField } = {}) {
  const { page } = flow;
  const before = await fieldState(page, formSel);
  if (!before) throw new Error(`form ${formSel} not found`);
  await page.locator(`${formSel} button[type="submit"]`).last().click();
  // server-action validation: let the request finish before reading the result
  await page.waitForTimeout(300);
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => undefined);
  const after = await poll(async () => {
    const s = await fieldState(page, formSel);
    if (!s) return null;
    const changed = s.filter((f) => f.invalid || (before[f.i] && f.container.length > before[f.i].container.length));
    return changed.length ? s : null;
  }, 12_000);
  if (!after) throw new Error("no field errors shown after submitting");
  const invalid = after.filter((f) => f.invalid || (before[f.i] && f.container.length > before[f.i].container.length));
  if (expectField && !invalid.some((f) => expectField.test(f.id + f.label))) await flow.soft("error", stepName, `expected an error on ${expectField} but errors are on: ${invalid.map((f) => f.id).join(", ")}`);
  // focus: wait a moment for focus management after the async result
  await page.waitForTimeout(400);
  const focus = await fieldState(page, formSel);
  const first = invalid[0];
  const focused = focus?.find((f) => f.focused);
  if (!focused || focused.i !== first.i) await flow.soft("error", `${stepName}-focus`, `focus did not move to the first invalid field "${first.id}" (focused: ${focused ? focused.id : "none/outside form"})`);
  for (const f of invalid) {
    const now = focus?.find((x) => x.i === f.i) ?? f;
    if (!now.invalid) await flow.soft("error", `${stepName}-aria-invalid`, `field "${now.id}" shows an error but has no aria-invalid="true"`);
    if (!now.describedby) await flow.soft("error", `${stepName}-describedby`, `field "${now.id}" error is not linked with aria-describedby`);
  }
  return invalid;
}

/** Fills every visible empty required field generically (name/phone/email/address/message/select/checkbox). */
async function fillForm(page, formSel, { phone = TEST.phone } = {}) {
  const fields = page.locator(`${formSel} input:not([type=hidden]):not([type=checkbox]):not([type=radio]):visible, ${formSel} select:visible, ${formSel} textarea:visible`);
  const n = await fields.count();
  for (let i = 0; i < n; i++) {
    const f = fields.nth(i);
    const meta = await f.evaluate((el) => ({ tag: el.localName, type: (el.getAttribute("type") ?? "text").toLowerCase(), id: `${el.id} ${el.name} ${el.getAttribute("autocomplete") ?? ""}`.toLowerCase(), required: el.required, value: el.value, tabIndex: el.tabIndex }));
    if (meta.tabIndex < 0 || /coupon|website|honeypot/.test(meta.id)) continue;
    if (meta.tag === "select") {
      const opts = await f.evaluate((el) => Array.from(el.options).map((o) => ({ value: o.value, disabled: o.disabled })));
      const pick = opts.find((o) => o.value && !o.disabled && !/other/i.test(o.value));
      if (pick && (!meta.value || meta.required)) await f.selectOption(pick.value);
      continue;
    }
    if (meta.type === "tel" || /phone|tel\b/.test(meta.id)) await f.fill(phone);
    else if (meta.type === "email" || /email/.test(meta.id)) await f.fill(TEST.email);
    else if (/\bname\b|co-name|-name/.test(meta.id) && !/city|company|subject/.test(meta.id)) await f.fill(TEST.name);
    else if (/address/.test(meta.id)) await f.fill(TEST.address);
    else if (/city|address-level2/.test(meta.id)) await f.fill("Lahore");
    else if (meta.tag === "textarea") await f.fill(TEST.message);
    else if (meta.type === "date") await f.fill(new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10));
    else if (meta.type === "number") await f.fill("1");
    else if (meta.required && !meta.value) await f.fill(TEST.name);
  }
  const boxes = page.locator(`${formSel} input[type=checkbox][required]:visible`);
  for (let i = 0; i < (await boxes.count()); i++) await boxes.nth(i).check().catch(() => undefined);
}

// ---------------------------------------------------------------------------------------------------------------

async function ecommerceFlow(flow, base, disc) {
  const { page } = flow;
  const products = disc.pages.filter((p) => p.kind === "product" && !p.key.includes("?"));
  // two different products: the one with variant options first (if any), then another one
  let variant = products.find((p) => p.hasVariants)?.key ?? products[0]?.key;
  let simple = products.find((p) => p.key !== variant)?.key;

  await flow.step("open /shop", async () => {
    await open(page, `${base}/shop`);
    const found = await page.evaluate(() => Array.from(document.querySelectorAll('main a[href^="/shop/"]')).map((a) => a.getAttribute("href")).filter((h) => !/^\/shop\/c\//.test(h) && !h.includes("?")));
    if (!found.length) throw new Error("no product links on /shop");
    variant ??= found[0];
    simple ??= found.find((h) => h !== variant);
    if (!simple) throw new Error("need two different products on /shop for the cart steps");
  });

  await flow.step("product → add to cart (badge increments)", async () => {
    const r = await addProduct(flow, base, variant);
    if (r.after == null) await flow.soft("warn", "cart-badge", "no cart count found in the header (aria-label \"(N)\" or badge)");
    else if (!(r.after > r.before)) throw new Error(`cart badge did not increment (${r.before} → ${r.after})`);
  });

  await flow.step("add a second product", async () => {
    const r = await addProduct(flow, base, simple);
    if (r.after != null && !(r.after > r.before)) throw new Error(`cart badge did not increment for the second product (${r.before} → ${r.after})`);
  });

  await flow.step("cart: qty +1 updates the line total", async () => {
    await open(page, `${base}/cart`);
    const lines = await poll(async () => {
      const l = await cartLines(page);
      return l.length >= 2 ? l : null;
    }, 10_000);
    if (!lines) throw new Error(`expected 2 cart lines, found ${(await cartLines(page)).length}`);
    const l0 = lines[0];
    await page.locator('[data-pc-inc="0"]').click();
    const after = await poll(async () => {
      const l = await cartLines(page);
      return l[0] && l[0].qty === l0.qty + 1 ? l : null;
    }, 8000);
    if (!after) throw new Error(`quantity did not change from ${l0.qty}`);
    const expected = Math.round((l0.max / l0.qty) * (l0.qty + 1));
    if (Math.abs(after[0].max - expected) > Math.max(2, expected * 0.01)) throw new Error(`line total ${l0.max} → ${after[0].max}, expected ${expected}`);
  });

  await flow.step("cart: remove the second item", async () => {
    const lines = await cartLines(page);
    if (!lines[1]?.hasRemove) throw new Error("no remove button on the second cart line");
    await page.locator('[data-pc-rm="1"]').click();
    const ok = await poll(async () => ((await cartLines(page)).length === lines.length - 1 ? true : null), 8000);
    if (!ok) throw new Error(`cart still has ${(await cartLines(page)).length} lines after remove`);
  });

  const form = "main form:has(button[type=submit])";
  await flow.step("checkout: empty submit shows errors", async () => {
    await open(page, `${base}/checkout`);
    await page.locator(`${form} button[type="submit"]`).last().waitFor({ state: "visible", timeout: 15_000 });
    await submitAndCheckErrors(flow, form, "checkout-validation");
  });

  await flow.step("checkout: fill delivery details", async () => {
    // a fresh mobile per run: checkout allows only a few open (unconfirmed) orders per phone (security 1-A), so the
    // fixed test number would be refused after a few runs
    await fillForm(page, form, { phone: `0300${String(Date.now()).slice(-7)}` });
  });

  if (flow.ok) {
    const coupon = page.locator('main input[id*="coupon" i], main input[name*="coupon" i]').first();
    if (await coupon.count()) {
      await flow.step("checkout: apply coupon WELCOME10", async () => {
        await coupon.fill("WELCOME10");
        const btn = coupon.locator("xpath=following-sibling::button[1]");
        if (await btn.count()) await btn.click();
        else await coupon.press("Enter");
        const applied = await poll(async () => {
          if (!(await coupon.isVisible().catch(() => false))) return "applied";
          const txt = await page.locator("main").innerText();
          return /WELCOME10/.test(txt) && !(await coupon.inputValue().catch(() => "")) ? "applied" : null;
        }, 10_000);
        if (!applied) {
          const msg = await coupon.evaluate((el) => el.closest("div")?.parentElement?.innerText ?? "").catch(() => "");
          await flow.soft("warn", "coupon", `coupon WELCOME10 not applied: ${truncate(msg, 160)}`);
        }
      });
    }
  }

  await flow.step("checkout: place COD order", async () => {
    const cod = page.locator('main input[type=radio][value*="cod" i]').first();
    if (await cod.count()) await cod.check().catch(() => undefined);
    await page.locator(`${form} button[type="submit"]`).last().click();
    try {
      await page.waitForURL(/\/order\/\d+/, { timeout: 45_000 });
    } catch {
      const errs = await page.evaluate(() => Array.from(document.querySelectorAll('[role="alert"], [aria-invalid="true"], .text-red-600, .text-red-700')).map((e) => e.textContent?.trim() || e.id).filter(Boolean).slice(0, 5).join(" | "));
      throw new Error(`no redirect to /order/<number>${errs ? `; page shows: ${errs}` : ""}`);
    }
    await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => undefined);
  });

  await flow.step("confirmation shows the order number", async () => {
    const u = new URL(page.url());
    const number = u.pathname.match(/\/order\/(\d+)/)[1];
    flow.order = number;
    flow.token = u.searchParams.get("t");
    const text = asciiDigits(await page.locator("body").innerText());
    if (!text.includes(number)) throw new Error(`order number ${number} not visible on the confirmation page`);
  });

  await flow.step("open /order/<number>", async () => {
    const tokenUrl = `${base}/order/${flow.order}${flow.token ? `?t=${encodeURIComponent(flow.token)}` : ""}`;
    await open(page, tokenUrl);
    const text = asciiDigits(await page.locator("body").innerText());
    if (!text.includes(flow.order)) throw new Error(`order ${flow.order} not shown on /order/${flow.order}`);
    const plain = await gotoPage(page, `${base}/order/${flow.order}`);
    if (plain.status !== 200) throw new Error(`/order/${flow.order} without token answered ${plain.status}`);
  });
}

async function contactFlow(flow, base) {
  const { page } = flow;
  const form = "main form:has(button[type=submit]):has(input[type=tel])";
  await flow.step("open /contact", async () => {
    await open(page, `${base}/contact`);
    await page.locator(form).first().waitFor({ state: "visible", timeout: 15_000 });
  });
  await flow.step("empty submit shows errors + focus", async () => {
    await submitAndCheckErrors(flow, form, "contact-validation");
  });
  await flow.step("invalid phone shows an error and keeps other fields", async () => {
    await fillForm(page, form, { phone: "12" });
    const nameField = page.locator(`${form} input[autocomplete="name"], ${form} input[name="name"]`).first();
    await submitAndCheckErrors(flow, form, "contact-phone", { expectField: /phone|tel/i });
    if (await nameField.count()) {
      const v = await nameField.inputValue();
      if (v !== TEST.name) await flow.soft("error", "contact-keep-fields", `name field lost its value after a validation error ("${v}")`);
    }
  });
  await flow.step("valid submit shows success", async () => {
    // a fresh number per run (like checkout): repeated runs hit the per-phone lead limit with the fixed one
    await fillForm(page, form, { phone: `0301${String(Date.now()).slice(-7)}` });
    const tel = page.locator(`${form} input[type=tel]`).first();
    await tel.fill(TEST.phone);
    await page.locator(`${form} button[type="submit"]`).last().click();
    const ok = await poll(
      async () =>
        page.evaluate(() => {
          const s = Array.from(document.querySelectorAll('[role="status"]')).find((e) => e.textContent.trim().length > 3 && window.__pc.visible(e));
          return s ? s.textContent.trim().slice(0, 120) : null;
        }),
      15_000,
    );
    if (!ok) {
      const alert = await page.evaluate(() => Array.from(document.querySelectorAll('[role="alert"]')).map((e) => e.textContent.trim()).filter(Boolean).join(" | ").slice(0, 200));
      throw new Error(`no success message (role=status) after a valid submit${alert ? `; alerts: ${alert}` : ""}`);
    }
  });
}

async function langToggleFlow(flow, base, disc) {
  const { page } = flow;
  const pick = (kinds) => disc.pages.find((p) => kinds.includes(p.kind));
  const targets = [...new Set([pick(["home"]), pick(["listing"]), pick(["product", "detail"]), ...disc.pages.filter((p) => p.kind === "other" || p.kind === "contact")].filter(Boolean).map((p) => p.key))].slice(0, 3);
  for (const key of targets) {
    await flow.step(`EN→UR→EN keeps ${key}`, async () => {
      await open(page, `${base}${key}`);
      for (const want of ["ur", "en"]) {
        const toggle = page.locator('a[href*="/api/lang"]:visible, a[hreflang]:visible').first();
        if (!(await toggle.count())) throw new Error("no visible language toggle");
        await toggle.click();
        // the toggle goes through /api/lang (cookie + redirect back); poll across the navigation
        const lang = (await poll(async () => {
          const l = await page.evaluate(() => document.documentElement.lang || "");
          return l.startsWith(want) && !page.url().includes("/api/lang") ? l : null;
        }, 30_000)) ?? (await page.evaluate(() => document.documentElement.lang).catch(() => "?"));
        await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => undefined);
        const u = new URL(page.url());
        if (!lang.startsWith(want)) throw new Error(`after toggling, <html lang="${lang}"> (expected ${want})`);
        // the language prefix (/ur/shop on an English-default store) is part of the language, not of the page
        const m = /^\/(en|ur)(\/.*)?$/.exec(u.pathname);
        const rest = m ? m[2] || "/" : u.pathname;
        if (m && m[1] !== want) throw new Error(`toggle to ${want} landed on the ${m[1]} prefix (${u.pathname})`);
        if (rest + u.search !== key) throw new Error(`toggle to ${want} moved from ${key} to ${u.pathname + u.search}`);
      }
    });
  }
}

/** Panel state of the menu toggle marked data-pc-menu (its aria-controls target, else an open modal dialog). */
function menuState() {
  const t = document.querySelector("[data-pc-menu]");
  const panel = (t && document.getElementById(t.getAttribute("aria-controls") ?? "")) || document.querySelector('[role="dialog"][aria-modal="true"]');
  const dialog = panel?.querySelector('[role="dialog"]') ?? panel;
  return {
    expanded: t?.getAttribute("aria-expanded") ?? null,
    open: !!dialog && window.__pc.visible(dialog),
    focusInside: !!panel && panel.contains(document.activeElement),
    focusOnToggle: !!t && document.activeElement === t,
    active: window.__pc.sel(document.activeElement),
    focusables: panel ? panel.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])').length : 0,
  };
}

async function mobileMenuFlow(flow, base) {
  const { page } = flow;
  await flow.step("open home", () => open(page, `${base}/`));
  await flow.step("menu opens", async () => {
    // the hamburger: a visible header button labelled "menu" (EN/UR), else any visible aria-controls toggle
    const found = await page.evaluate(() => {
      const H = window.__pc;
      const btns = Array.from(document.querySelectorAll("header button, body > div button")).filter((b) => H.visible(b));
      const t = btns.find((b) => /menu|مینیو|مینو/i.test(H.name(b)) && b.hasAttribute("aria-expanded")) ?? btns.find((b) => /menu|مینیو|مینو/i.test(H.name(b))) ?? btns.find((b) => b.hasAttribute("aria-controls") && b.hasAttribute("aria-expanded"));
      if (!t) return false;
      t.setAttribute("data-pc-menu", "");
      return true;
    });
    if (!found) throw new Error("no visible menu toggle at this width");
    await page.locator("[data-pc-menu]").click();
    await page.waitForTimeout(500);
    const st = await page.evaluate(menuState);
    if (!st.open) throw new Error("menu panel not visible after clicking the toggle");
    if (st.expanded !== "true") await flow.soft("warn", "menu-expanded", `toggle aria-expanded="${st.expanded}" while the menu is open`);
    if (!st.focusInside) await flow.soft("warn", "menu-focus", `focus does not move into the menu when it opens (active: ${st.active})`);
    flow.focusables = st.focusables;
  });
  await flow.step("Tab stays inside the open menu", async () => {
    for (let i = 0; i < (flow.focusables || 5) + 2; i++) {
      await page.keyboard.press("Tab");
      const st = await page.evaluate(menuState);
      if (!st.focusInside) throw new Error(`focus left the open menu after ${i + 1} Tab presses (active: ${st.active})`);
    }
  });
  await flow.step("Escape closes and returns focus to the toggle", async () => {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    const st = await page.evaluate(menuState);
    if (st.open) throw new Error("menu still open after Escape");
    if (!st.focusOnToggle) throw new Error(`focus did not return to the menu toggle (active: ${st.active})`);
  });
}

/**
 * Runs all flows. `newContext(lang, width)` must return a fresh context (cookie + helpers installed).
 * Ecommerce runs in every lang × flow viewport; contact and language toggle at the first flow viewport per lang
 * (contact submits are rate-limited); the mobile menu at 390 per lang.
 */
export async function runFlows({ base, disc, langs, viewports, outDir, newContext }) {
  const out = { outDir, findings: [] };
  const results = [];
  const flowVps = viewports.filter((v) => v === 390 || v === 1440);
  const vps = flowVps.length ? flowVps : [viewports[0]];
  const run = async (name, lang, vp, fn) => {
    const ctx = await newContext(lang, vp);
    const page = await ctx.newPage();
    const flow = new Flow(name, lang, vp, page, out);
    try {
      await fn(flow);
    } catch (e) {
      flow.ok = false;
      flow.finding("error", "crash", `flow crashed: ${String(e?.message ?? e).split("\n")[0]}`);
    } finally {
      await ctx.close();
    }
    results.push(flow.result());
    console.log(`  flow ${name} ${lang}@${vp}: ${flow.ok ? "ok" : "FAILED"}`);
  };
  const hasContact = disc.pages.some((p) => p.key === "/contact");
  for (const lang of langs) {
    if (disc.ecommerce) for (const vp of vps) await run("ecommerce", lang, vp, (f) => ecommerceFlow(f, base, disc));
    if (hasContact) await run("contact", lang, vps[0], (f) => contactFlow(f, base));
    await run("mobile-menu", lang, 390, (f) => mobileMenuFlow(f, base));
  }
  await run("lang-toggle", langs.includes("en") ? "en" : langs[0], vps[0], (f) => langToggleFlow(f, base, disc));
  return { results, findings: out.findings };
}
