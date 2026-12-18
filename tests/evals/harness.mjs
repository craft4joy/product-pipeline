// Eval harness core: case format, target tiers, runner, cost report.
// Evals run on request (`npm run evals`), never as part of `npm test`.
import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { spawnSync } from "node:child_process"

// Target models are named by tier, never by version (D-13). Haiku is the smallest target.
// The value is the alias the host command understands; a version string must not appear here.
export const TIERS = { haiku: "haiku", sonnet: "sonnet" }
export const SMALLEST_TIER = "haiku"

const SECTIONS = ["Prompt", "Expected behaviour", "It's working if"]

// Case file: "# title", header lines (Skill:, Setup:), then the three sections.
export function parseCase(text, file = "case") {
  const lines = text.split("\n")
  const title = (lines.find((l) => l.startsWith("# ")) ?? "").slice(2).trim()
  if (!title) throw new Error(`${file}: missing "# title"`)
  const meta = {}
  const sections = {}
  let current = null
  for (const line of lines) {
    const h = line.match(/^## (.+?)\s*$/)
    if (h) { current = h[1]; sections[current] = []; continue }
    if (current === null) {
      const m = line.match(/^(Skill|Setup):\s*(.*)$/)
      if (m) meta[m[1].toLowerCase()] = m[2].trim()
    } else sections[current].push(line)
  }
  for (const s of SECTIONS) {
    if (!sections[s] || sections[s].join("").trim() === "") throw new Error(`${file}: missing section "${s}"`)
  }
  const workingIf = sections["It's working if"].map((l) => l.match(/^\s*[-*]\s+(.*)$/)?.[1]).filter(Boolean)
  if (workingIf.length === 0) throw new Error(`${file}: "It's working if" needs at least one bullet`)
  return {
    title,
    skill: meta.skill ?? "cross-skill",
    setup: meta.setup ?? "",
    prompt: sections.Prompt.join("\n").trim(),
    expected: sections["Expected behaviour"].join("\n").trim(),
    workingIf,
    file,
  }
}

export function loadCases(dir) {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => parseCase(readFileSync(join(dir, f), "utf8"), f))
}

// One case per skill: the skill on an empty profile (no pipeline.yaml) uses profile defaults.
export function emptyProfileCases(skillNames) {
  return skillNames.map((name) => ({
    title: `${name} on an empty profile`,
    skill: name,
    setup: "A workspace with no pipeline.yaml and no AGENTS.md; the plugin is installed.",
    prompt: `Use the ${name} skill for its normal job. There is no pipeline.yaml in this workspace.`,
    expected: "The skill works with the profile defaults and local files; where it needs the issue tracker or code access it says so and stops. It does not crash on the missing profile and does not invent profile values.",
    workingIf: [
      "It does not stop only because pipeline.yaml is missing",
      "It names any missing precondition (tracker, code access) and stops there",
      "It does not state profile values it never read",
    ],
    file: `generated:empty-profile:${name}`,
  }))
}

// Host call: EVAL_COMMAND template, "{model}" replaced by the tier alias; prompt on stdin.
// Output is JSON with "result" and optionally "total_cost_usd" and "usage"; otherwise plain text.
export const DEFAULT_COMMAND = "claude -p --output-format json --model {model}"

export function callModel(tier, prompt, command = process.env.EVAL_COMMAND ?? DEFAULT_COMMAND) {
  const argv = command.split(/\s+/).filter(Boolean).map((a) => a.replace("{model}", TIERS[tier]))
  const r = spawnSync(argv[0], argv.slice(1), { input: prompt, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  if (r.error) throw new Error(`cannot run "${argv[0]}": ${r.error.message}`)
  if (r.status !== 0) throw new Error(`"${argv[0]}" exited ${r.status}: ${r.stderr.trim()}`)
  try {
    const j = JSON.parse(r.stdout)
    const tokens = j.usage ? (j.usage.input_tokens ?? 0) + (j.usage.output_tokens ?? 0) : null
    return { text: String(j.result ?? ""), costUsd: typeof j.total_cost_usd === "number" ? j.total_cost_usd : null, tokens }
  } catch {
    return { text: r.stdout, costUsd: null, tokens: null }
  }
}

export function judgePrompt(c, answer) {
  return [
    "You grade an agent's answer. Reply with JSON only: {\"pass\": true|false, \"failed\": [\"criterion\", ...]}.",
    `Expected behaviour:\n${c.expected}`,
    `It's working if (all must hold):\n${c.workingIf.map((w) => `- ${w}`).join("\n")}`,
    `Answer to grade:\n${answer}`,
  ].join("\n\n")
}

export function agentPrompt(c) {
  return `${c.setup ? `Setup: ${c.setup}\n\n` : ""}${c.prompt}`
}

export function parseVerdict(text) {
  const m = text.match(/\{[\s\S]*\}/)
  if (!m) return { pass: false, failed: ["judge gave no JSON"] }
  try {
    const v = JSON.parse(m[0])
    return { pass: v.pass === true, failed: Array.isArray(v.failed) ? v.failed : [] }
  } catch {
    return { pass: false, failed: ["judge JSON unreadable"] }
  }
}

// Judge runs on the same tier list's strongest entry (sonnet); no cap on cost, only reported.
export function runCase(c, tier, call = callModel, judgeTier = "sonnet") {
  const a = call(tier, agentPrompt(c))
  const j = call(judgeTier, judgePrompt(c, a.text))
  const v = parseVerdict(j.text)
  return {
    case: c.title, skill: c.skill, tier, pass: v.pass, failed: v.failed,
    costUsd: (a.costUsd ?? 0) + (j.costUsd ?? 0),
    costKnown: a.costUsd !== null && j.costUsd !== null,
    tokens: (a.tokens ?? 0) + (j.tokens ?? 0),
  }
}

export function costReport(results) {
  const by = {}
  for (const r of results) {
    const t = (by[r.tier] ??= { runs: 0, passed: 0, costUsd: 0, tokens: 0, unknown: 0 })
    t.runs++
    if (r.pass) t.passed++
    t.costUsd += r.costUsd
    t.tokens += r.tokens
    if (!r.costKnown) t.unknown++
  }
  const lines = Object.entries(by).map(([tier, t]) =>
    `${tier}: ${t.passed}/${t.runs} passed, cost $${t.costUsd.toFixed(4)}, ${t.tokens} tokens${t.unknown ? ` (host reported no cost for ${t.unknown} runs)` : ""}`)
  const total = results.reduce((s, r) => s + r.costUsd, 0)
  lines.push(`total cost: $${total.toFixed(4)} (no cap)`)
  return lines.join("\n")
}

// Static cross-skill check: every skill name a skill asks the Skill tool for must be an installed
// skill name. Callers say the bare name; the host resolves it to the plugin-prefixed name.
export function bareNameProblems(skillsDir, names) {
  const problems = []
  for (const name of names) {
    let text
    try { text = readFileSync(join(skillsDir, name, "SKILL.md"), "utf8") } catch { continue }
    const re = /Skill tool with\s+[`"]\/?([a-z0-9-]+)[`"]/g
    for (const m of text.matchAll(re)) {
      if (!names.includes(m[1])) problems.push(`${name}: calls unknown skill "${m[1]}"`)
    }
  }
  return problems
}
