// The log of what checking costs, <workspace>/checks/costs.md (references/check-costs.md).
//
// Usage: node check-costs.ts start <workspace> "<step>" [--feature F-31]
//        node check-costs.ts end <workspace> "<step>" [--feature F-31] [--spec <n>] [--capability "<name>"] --changed <n> --questions <n>
//
// Time and tokens come from the files Claude Code keeps of the session; their form is not documented, so
// what can't be read there stands in the log as "not measured". It never holds a step up: it always exits 0.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { homedir, tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { parseArgs } from "node:util"

const STEPS = ["spec generation", "AI review", "check of a build", "check in the build", "missing tests", "existing tests checked again"]
const UNKNOWN = "not measured"
const HEAD = `# What checking cost

One row per run. Tokens are what was read new and what was written; what was only read again from the cache is left out. Time leaves out the waiting for the PM.

| Date | Feature | Spec | Step | Time | Tokens | Per agent | Led to a change | Questions |
|---|---|---|---|---|---|---|---|---|
`

type Usage = { input_tokens?: number; cache_creation_input_tokens?: number; output_tokens?: number }
type Line = { type?: string; timestamp?: string; isMeta?: boolean; origin?: { kind?: string }; message?: { id?: string; content?: unknown; usage?: Usage } }

function linesIn(file: string, start: number): Line[] {
  return readFileSync(file, "utf8").split("\n").flatMap((text) => {
    try {
      const line: Line = JSON.parse(text)
      return Date.parse(line.timestamp ?? "") >= start ? [line] : []
    } catch {
      return [] // an empty line, or one that is still being written
    }
  })
}

/** Claude Code writes one line per part of an answer, each with the usage of the whole one. */
function tokensOf(lines: Line[]): number {
  const answers = new Map(lines.flatMap(({ type, message }) => (type === "assistant" && message?.usage ? [[message.id, message.usage] as const] : [])))
  return [...answers.values()].reduce((sum, { input_tokens = 0, cache_creation_input_tokens = 0, output_tokens = 0 }) => sum + input_tokens + cache_creation_input_tokens + output_tokens, 0)
}

/** A message the PM wrote; the results of tools and the notices of Claude Code come as "user" too. */
function isFromPM({ type, isMeta, origin, message }: Line): boolean {
  if (type !== "user" || isMeta) return false
  if (origin) return origin.kind === "human"
  const { content } = message ?? {}
  return Array.isArray(content) ? !content.some((part) => part.type === "tool_result") : !String(content).startsWith("<task-notification>")
}

function waited(lines: Line[]): number {
  return lines.reduce((sum, line, index) => {
    const before = lines.slice(0, index).findLast(({ type }) => type === "assistant")
    return before && isFromPM(line) ? sum + Date.parse(line.timestamp!) - Date.parse(before.timestamp!) : sum
  }, 0)
}

function measure(start: number): { time: string; tokens: string; agents: string } | undefined {
  const session = process.env.CLAUDE_CODE_SESSION_ID
  const projects = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "projects")
  const folder = session && existsSync(projects) && readdirSync(projects).map((name) => join(projects, name)).find((dir) => existsSync(join(dir, `${session}.jsonl`)))
  if (!folder) return undefined
  const own = linesIn(join(folder, `${session}.jsonl`), start)
  const perAgent = new Map([["this session", tokensOf(own)]])
  if (perAgent.get("this session") === 0) return undefined
  const subagents = join(folder, session, "subagents")
  for (const name of existsSync(subagents) ? readdirSync(subagents).filter((file) => file.endsWith(".jsonl")).sort() : []) {
    const tokens = tokensOf(linesIn(join(subagents, name), start))
    if (tokens === 0) continue
    const agent = JSON.parse(readFileSync(join(subagents, name.replace(/\.jsonl$/, ".meta.json")), "utf8")).agentType.replace(/^.*:/, "")
    perAgent.set(agent, (perAgent.get(agent) ?? 0) + tokens)
  }
  const minutes = Math.max(1, Math.round((Date.now() - start - waited(own)) / 60_000))
  const count = (tokens: number) => tokens.toLocaleString("en-US")
  return {
    time: minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`,
    tokens: count([...perAgent.values()].reduce((sum, tokens) => sum + tokens)),
    agents: [...perAgent].map(([agent, tokens]) => `${agent} ${count(tokens)}`).join(", "),
  }
}

function measured(start: number | undefined) {
  try {
    if (start) return measure(start)
  } catch {
    // files in a form this script does not know
  }
  return undefined
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { feature: { type: "string" }, spec: { type: "string" }, capability: { type: "string" }, changed: { type: "string" }, questions: { type: "string" } },
  })
  const [command, workspace, step] = positionals
  if (!workspace || !STEPS.includes(step) || !["start", "end"].includes(command)) throw new Error(`the call is wrong; the steps are ${STEPS.join(", ")}`)
  const key = [resolve(workspace), process.env.CLAUDE_CODE_SESSION_ID, step, values.feature].join(" ").replace(/[^\w-]+/g, "-").slice(-200)
  const marker = join(tmpdir(), `product-pipeline-costs-${key}.json`)
  if (command === "start") return writeFileSync(marker, JSON.stringify({ start: new Date().toISOString() }))

  const start = existsSync(marker) ? Date.parse(JSON.parse(readFileSync(marker, "utf8")).start) : undefined
  rmSync(marker, { force: true })
  const { time = UNKNOWN, tokens = UNKNOWN, agents = UNKNOWN } = measured(start) ?? {}
  const what = values.capability ? `${step}: ${values.capability}` : step
  const file = join(workspace, "checks", "costs.md")
  mkdirSync(join(workspace, "checks"), { recursive: true })
  if (!existsSync(file)) writeFileSync(file, HEAD)
  const cells = [new Date().toLocaleDateString("sv"), values.feature ?? "", values.spec ?? "", what, time, tokens, agents, values.changed ?? UNKNOWN, values.questions ?? UNKNOWN]
  appendFileSync(file, `| ${cells.map((cell) => cell.replaceAll("|", "/")).join(" | ")} |\n`)
}

try {
  main()
} catch (error) {
  console.error(`not logged: ${(error as Error).message}`)
}
