/**
 * Report writer: report.json (everything), summary.md (findings grouped by check → severity → identical finding,
 * with every occurrence's page / lang / viewport) and a one-screen stdout summary.
 */
import { writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { SEVERITIES } from "./lib.mjs";

const groupKey = (f) => f.key ?? `${f.check}|${f.rule}|${f.selector ?? ""}|${f.message}`;

/** Counts per check and severity. */
export function countFindings(findings) {
  const byCheck = {};
  const total = { error: 0, warn: 0, info: 0 };
  for (const f of findings) {
    byCheck[f.check] ??= { error: 0, warn: 0, info: 0 };
    byCheck[f.check][f.severity]++;
    total[f.severity]++;
  }
  return { total, byCheck };
}

/** Collapses identical findings (same key) into one group with the list of occurrences. */
export function groupFindings(findings) {
  const groups = new Map();
  for (const f of findings) {
    const k = `${f.severity}|${groupKey(f)}`;
    if (!groups.has(k)) groups.set(k, { ...f, occurrences: [] });
    groups.get(k).occurrences.push({ path: f.path, lang: f.lang, viewport: f.viewport, url: f.url, screenshot: f.screenshot });
  }
  return [...groups.values()];
}

const esc = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/`/g, "'");

export function writeReport(outDir, report) {
  writeFileSync(join(outDir, "report.json"), JSON.stringify(report, null, 2));
  const { total, byCheck } = countFindings(report.findings);
  const groups = groupFindings(report.findings);
  const L = [];
  L.push(`# prod-check ${report.templateId} — ${report.startedAt}`);
  L.push("");
  L.push(`Base ${report.base} · langs ${report.options.langs.join(",")} · viewports ${report.options.viewports.join(",")} · ${report.pages.length} pages · ${report.views.length} page views · ${report.durationSec}s`);
  L.push(`Server: ${report.server}${report.notes.length ? ` · notes: ${report.notes.join("; ")}` : ""}`);
  L.push("");
  L.push(`**Totals: ${total.error} error · ${total.warn} warn · ${total.info} info** (${groups.length} distinct findings)`);
  L.push("");
  L.push("| check | error | warn | info |");
  L.push("|---|---:|---:|---:|");
  for (const [c, n] of Object.entries(byCheck).sort()) L.push(`| ${c} | ${n.error} | ${n.warn} | ${n.info} |`);
  L.push("");
  L.push("## Pages");
  L.push("");
  L.push("| page | kind | source | status (lang@vp) |");
  L.push("|---|---|---|---|");
  for (const p of report.pages) {
    const views = report.views.filter((v) => v.key === p.key);
    L.push(`| ${esc(p.key)} | ${p.kind} | ${p.source} | ${views.map((v) => `${v.lang}@${v.viewport}:${v.status}`).join(" ")} |`);
  }
  if (report.vitals?.length) {
    L.push("");
    L.push("## Vitals");
    L.push("");
    L.push("| page | profile | lang | LCP ms | CLS | TBT ms | FCP ms | TTFB ms | JS KB | img KB | total KB | requests |");
    L.push("|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|");
    for (const v of report.vitals) {
      if (v.error) {
        L.push(`| ${esc(v.path)} | ${v.profile} | ${v.lang} | error: ${esc(v.error)} |||||||||`);
        continue;
      }
      const kb = (b) => Math.round((b ?? 0) / 1024);
      L.push(`| ${esc(v.path)} | ${v.profile} | ${v.lang} | ${v.lcp ?? "–"} | ${v.cls ?? "–"} | ${v.tbt ?? "–"} | ${v.fcp ?? "–"} | ${v.ttfb ?? "–"} | ${kb(v.bytes.script)} | ${kb(v.bytes.image)} | ${kb(v.bytes.total)} | ${v.requests} |`);
    }
  }
  if (report.flows?.length) {
    L.push("");
    L.push("## Flows");
    L.push("");
    for (const fl of report.flows) L.push(`- ${fl.flow} ${fl.lang}@${fl.viewport}: ${fl.ok ? "OK" : "FAILED"} — ${fl.steps.map((s) => `${s.ok ? "✓" : "✗"} ${s.name}`).join(", ")}${fl.order ? ` (order ${fl.order})` : ""}`);
  }
  L.push("");
  L.push("## Findings");
  const checks = [...new Set(groups.map((g) => g.check))].sort();
  for (const c of checks) {
    L.push("");
    L.push(`### ${c}`);
    for (const sev of SEVERITIES) {
      const gs = groups.filter((g) => g.check === c && g.severity === sev).sort((a, b) => b.occurrences.length - a.occurrences.length || a.rule.localeCompare(b.rule));
      if (!gs.length) continue;
      L.push("");
      L.push(`**${sev}** (${gs.length})`);
      L.push("");
      for (const g of gs) {
        const occ = g.occurrences;
        const where = occ
          .slice(0, 6)
          .map((o) => `${o.path} ${o.lang}@${o.viewport}`)
          .join(", ");
        const more = occ.length > 6 ? ` +${occ.length - 6} more` : "";
        L.push(`- \`${g.rule}\` ${esc(g.message)}`);
        L.push(`  - ${occ.length}× ${where}${more} — ${g.url ?? ""}`);
        if (g.selector) L.push(`  - selector: \`${esc(g.selector)}\``);
        if (g.snippet) L.push(`  - snippet: \`${esc(g.snippet)}\``);
        if (g.screenshot) L.push(`  - shot: ${relative(outDir, g.screenshot).replace(/\\/g, "/")}`);
      }
    }
  }
  L.push("");
  writeFileSync(join(outDir, "summary.md"), L.join("\n"));
  return { total, byCheck, distinct: groups.length };
}

/** One-screen stdout summary. */
export function printSummary(outDir, report, counts) {
  const { total, byCheck } = counts;
  const lines = [];
  lines.push(`prod-check ${report.templateId}: ${report.pages.length} pages, ${report.views.length} views, ${report.durationSec}s (${report.server})`);
  lines.push(`  ${"check".padEnd(14)}${"error".padStart(7)}${"warn".padStart(7)}${"info".padStart(7)}`);
  for (const [c, n] of Object.entries(byCheck).sort()) lines.push(`  ${c.padEnd(14)}${String(n.error).padStart(7)}${String(n.warn).padStart(7)}${String(n.info).padStart(7)}`);
  lines.push(`  ${"TOTAL".padEnd(14)}${String(total.error).padStart(7)}${String(total.warn).padStart(7)}${String(total.info).padStart(7)}  (${counts.distinct} distinct)`);
  if (report.flows?.length) lines.push(`  flows: ${report.flows.map((f) => `${f.flow}/${f.lang}@${f.viewport}=${f.ok ? "ok" : "FAIL"}`).join(" ")}`);
  if (report.notes.length) lines.push(`  notes: ${report.notes.join("; ").slice(0, 300)}`);
  lines.push(`  report: ${relative(process.cwd(), outDir).replace(/\\/g, "/")}/summary.md`);
  console.log(lines.join("\n"));
}
