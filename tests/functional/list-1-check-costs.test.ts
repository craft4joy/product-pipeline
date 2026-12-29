// CHECK-13 and CHECK-14: the rows of checks/costs.md, made by the command each step calls before and after.
// Claude Code's session files are made up; an earlier start of a step comes from a shifted clock.
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, test } from "node:test"

const SCRIPTS = join(import.meta.dirname, "..", "..", "scripts")
const SESSION = "11111111-2222-3333-4444-555555555555"
const MINUTE = 60_000

let root: string
let workspace: string
let claude: string
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "pp costs1-"))
  workspace = join(root, "work")
  claude = join(root, "claude")
  mkdirSync(workspace)
  mkdirSync(join(claude, "projects", "-work", SESSION, "subagents"), { recursive: true })
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

/** `ago`: the command runs as if it were that many minutes earlier. */
function costs(command: "start" | "end", step: string, args: string[] = [], ago = 0): string {
  const clock = `const R=Date;const o=${ago * MINUTE};globalThis.Date=class extends R{constructor(...a){if(a.length)super(...a);else super(R.now()-o)}static now(){return R.now()-o}}`
  const { status, stdout, stderr } = spawnSync(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(clock)}`, join(SCRIPTS, "check-costs.ts"), command, workspace, step, ...args], {
    encoding: "utf8",
    env: { ...process.env, CLAUDE_CONFIG_DIR: claude, CLAUDE_CODE_SESSION_ID: SESSION },
  })
  assert.equal(status, 0, stdout + stderr)
  return stdout + stderr
}
const end = (step: string, ...args: string[]) => costs("end", step, [...args, "--changed", "0", "--questions", "0"])
const at = (minutes: number) => new Date(Date.now() + minutes * MINUTE).toISOString()
const answer = (id: string, minutes: number, tokens: number) => JSON.stringify({ type: "assistant", timestamp: at(minutes), message: { id, usage: { input_tokens: tokens, output_tokens: 0 } } })
const fromPM = (minutes: number) => JSON.stringify({ type: "user", timestamp: at(minutes), origin: { kind: "human" }, message: { content: [{ type: "text", text: "yes" }] } })
const fromTool = (minutes: number) => JSON.stringify({ type: "user", timestamp: at(minutes), message: { content: [{ type: "tool_result", content: "done" }] } })
const session = (...lines: string[]) => writeFileSync(join(claude, "projects", "-work", `${SESSION}.jsonl`), lines.join("\n") + "\n")
function agent(name: string, type: string, ...lines: string[]) {
  const dir = join(claude, "projects", "-work", SESSION, "subagents")
  writeFileSync(join(dir, `agent-${name}.jsonl`), lines.join("\n") + "\n")
  writeFileSync(join(dir, `agent-${name}.meta.json`), JSON.stringify({ agentType: type }))
}
/** The rows: date, feature, spec, step, time, tokens, per agent, changes, questions. */
const rows = () =>
  readFileSync(join(workspace, "checks", "costs.md"), "utf8").split("\n").filter((line) => /^\| \d{4}-/.test(line)).map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()))

test("CHECK-13-1 a spec generation in F-31 gets an entry in the one log file, with time and tokens in all and per agent", () => {
  costs("start", "spec generation", ["--feature", "F-31"], 10)
  session(answer("a", -9, 100))
  agent("1", "product-pipeline:test-engineer", answer("x", -8, 2000))
  end("spec generation", "--feature", "F-31", "--spec", "2")
  assert.deepEqual(readdirSync(join(workspace, "checks")), ["costs.md"])
  assert.equal(rows().length, 1)
  const [date, feature, version, step, time, tokens, agents] = rows()[0]
  assert.equal(date, new Date().toLocaleDateString("sv"))
  assert.deepEqual([feature, version, step, time, tokens], ["F-31", "2", "spec generation", "10 min", "2,100"])
  assert.equal(agents, "this session 100, test-engineer 2,000")
})

test("CHECK-13-2 an AI review, a check of a dev team's build, the check in an own build and a check of existing tests give one entry each", () => {
  const steps = ["AI review", "check of a build", "check in the build", "existing tests checked again"]
  for (const step of steps) {
    costs("start", step, ["--feature", "F-31"])
    end(step, "--feature", "F-31")
  }
  assert.deepEqual(rows().map((row) => row[3]), steps)
})

test("CHECK-13-3 creating missing tests for two capabilities gives one entry for each", () => {
  for (const capability of ["Sharing", "Sign-in"]) {
    costs("start", "missing tests")
    end("missing tests", "--capability", capability)
  }
  assert.deepEqual(rows().map((row) => row[3]), ["missing tests: Sharing", "missing tests: Sign-in"])
})

test("CHECK-13-4 the 10 minutes the PM lets a run wait are not in the logged time", () => {
  // The same run of 20 minutes: first a tool takes the 10 minutes, then the PM does
  costs("start", "AI review", [], 20)
  session(answer("a", -19, 1), fromTool(-9), answer("b", -8, 1))
  end("AI review")
  costs("start", "AI review", [], 20)
  session(answer("a", -19, 1), fromPM(-9), answer("b", -8, 1))
  end("AI review")
  assert.deepEqual(rows().map((row) => row[4]), ["20 min", "10 min"])
})

test("CHECK-13-5 the entry of the check in an own build holds the cost of the check, not of the build", () => {
  session(answer("build", -40, 50_000), answer("check", -4, 300))
  agent("1", "product-pipeline:implementer", answer("x", -30, 70_000))
  agent("2", "product-pipeline:spec-checker", answer("y", -3, 4000))
  costs("start", "check in the build", ["--feature", "F-31"], 5)
  end("check in the build", "--feature", "F-31")
  const [, , , , time, tokens, agents] = rows()[0]
  assert.deepEqual([time, tokens, agents], ["5 min", "4,300", "this session 300, spec-checker 4,000"])
})

test("CHECK-14-2 tokens that can't be read stand as \"not measured\"", () => {
  costs("start", "AI review")
  end("AI review") // there is no file of the session
  costs("start", "AI review", [], 5)
  session("no json", JSON.stringify({ type: "assistant", timestamp: at(-1), message: { id: "a" } }))
  end("AI review")
  assert.deepEqual(rows().map((row) => row[5]), ["not measured", "not measured"])
})

test("CHECK-14-3 a generation finishes as usual while the log file cannot be written", () => {
  const feature = join(root, "F-31")
  const tree = join(root, "docs", "behaviour")
  mkdirSync(feature)
  writeFileSync(join(feature, "change.md"), "# Change: Links\n\nFeature: F-31\n\n## ADDED\n\n### LINK-9 A list\nAll links stand in one list.\n")
  writeFileSync(join(feature, "spec.md"), "# Spec: Links\n\nFeature: F-31 · Version: 1\n\n## Acceptance criteria\n")
  const draft = join(root, "draft.md")
  writeFileSync(draft, "### LINK-9\n\n- **new** Open the list → every link stands there\n")
  const generate = () => {
    const taken = spawnSync(process.execPath, [join(SCRIPTS, "tests.ts"), "take", feature, tree, draft], { encoding: "utf8" })
    assert.equal(taken.status, 0, taken.stdout + taken.stderr)
    assert.ok(existsSync(join(feature, "tests.md")))
  }
  writeFileSync(join(workspace, "checks"), "a file where the log's folder belongs")
  costs("start", "spec generation", ["--feature", "F-31"])
  generate()
  end("spec generation", "--feature", "F-31")
  assert.equal(readFileSync(join(workspace, "checks"), "utf8"), "a file where the log's folder belongs")
})
