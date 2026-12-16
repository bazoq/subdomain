/**
 * Check 2: axe-core (WCAG 2.0/2.1/2.2 A+AA + best practices). critical/serious = error, moderate/minor = warn.
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { truncate } from "../lib.mjs";

const require = createRequire(import.meta.url);
const AXE_PATH = require.resolve("axe-core/axe.min.js");
let axeSource = null;

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

async function inject(page) {
  if (await page.evaluate(() => typeof window.axe === "object").catch(() => false)) return;
  try {
    await page.addScriptTag({ path: AXE_PATH });
  } catch {
    // a strict CSP can block the injected <script>; evaluating the source through CDP is not subject to it
    axeSource ??= readFileSync(AXE_PATH, "utf8");
    await page.evaluate(axeSource);
  }
}

const check = {
  name: "axe",
  scope: "view",
  async run(ctx) {
    const { page, add } = ctx;
    await inject(page);
    const res = await page.evaluate(async (tags) => {
      const r = await window.axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] });
      return r.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        count: v.nodes.length,
        nodes: v.nodes.slice(0, 3).map((n) => ({ target: n.target.join(" "), html: n.html, summary: n.failureSummary })),
      }));
    }, TAGS);
    for (const v of res) {
      const first = v.nodes[0];
      add({
        severity: v.impact === "critical" || v.impact === "serious" ? "error" : "warn",
        rule: v.id,
        message: `${v.help} (${v.impact}, ${v.count} node${v.count === 1 ? "" : "s"})${first?.summary ? ` — ${truncate(first.summary.replace(/^Fix (any|all) of the following:\s*/i, ""), 160)}` : ""}`,
        selector: v.nodes.map((n) => n.target).join(" | "),
        snippet: first?.html,
        key: `axe|${v.id}|${v.nodes.map((n) => n.target).join("|")}`,
        data: { nodes: v.nodes, count: v.count },
      });
    }
  },
};

export default check;
