#!/usr/bin/env node
// Usage: node tests/evals/run.mjs [--tier haiku|sonnet] [--skill name] [--dry]
// Runs the case files in cases/ plus one empty-profile case per skill, on every target tier.
// Needs a host command (EVAL_COMMAND, default `claude -p ...`). Cost is reported, never capped.
import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { TIERS, loadCases, emptyProfileCases, runCase, costReport, bareNameProblems } from "./harness.mjs"

const here = import.meta.dirname
const args = process.argv.slice(2)
const opt = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined }
const tiers = opt("tier") ? [opt("tier")] : Object.keys(TIERS)
for (const t of tiers) if (!(t in TIERS)) { console.error(`unknown tier "${t}"; targets: ${Object.keys(TIERS).join(", ")}`); process.exit(2) }

const index = JSON.parse(readFileSync(join(here, "..", "..", "skills", "index.json"), "utf8"))
const names = index.skills.map((s) => s.name)
const problems = bareNameProblems(join(here, "..", "..", "skills"), names)
for (const p of problems) console.error(`static: ${p}`)

// cases/cross-skill plus cases/<skill>/ for every skill folder that has one
const caseDirs = readdirSync(join(here, "cases"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()
let cases = [...caseDirs.flatMap((d) => loadCases(join(here, "cases", d))), ...emptyProfileCases(names)]
if (opt("skill")) cases = cases.filter((c) => c.skill === opt("skill"))
console.log(`${cases.length} cases x ${tiers.length} tiers (${tiers.join(", ")})`)
if (args.includes("--dry")) process.exit(problems.length ? 1 : 0)

const results = []
for (const c of cases) for (const tier of tiers) {
  const r = runCase(c, tier)
  results.push(r)
  console.log(`${r.pass ? "PASS" : "FAIL"} [${tier}] ${c.title}${r.pass ? "" : ` -- ${r.failed.join("; ")}`}`)
}
console.log(costReport(results))
process.exit(problems.length || results.some((r) => !r.pass) ? 1 : 0)
