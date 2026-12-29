import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, before, beforeEach, describe, test } from "node:test"

const SCRIPT = join(import.meta.dirname, "..", "scripts", "check-costs.ts")
const SESSION = "11111111-2222-3333-4444-555555555555"
const MINUTE = 60_000

let root: string
let workspace: string
let claude: string
let temp: string
before(() => (root = mkdtempSync(join(tmpdir(), "pp costs-"))))
after(() => rmSync(root, { recursive: true, force: true }))
beforeEach(() => {
  const dir = mkdtempSync(join(root, "case-"))
  ;[workspace, claude, temp] = ["work", "claude", "temp"].map((name) => join(dir, name))
  for (const folder of [workspace, join(claude, "projects", "-work", SESSION, "subagents"), temp]) mkdirSync(folder, { recursive: true })
})

function run(...args: string[]) {
  const env = { ...process.env, CLAUDE_CONFIG_DIR: claude, CLAUDE_CODE_SESSION_ID: SESSION, TMPDIR: temp }
  const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, args[0], workspace, ...args.slice(1)], { encoding: "utf8", env })
  assert.equal(status, 0)
  assert.equal(stdout, "")
  return stderr
}
const at = (minutes: number) => new Date(Date.now() + minutes * MINUTE).toISOString()
const answer = (id: string, minutes: number, [input, cached, output, reread] = [100, 200, 300, 9999]) =>
  JSON.stringify({ type: "assistant", timestamp: at(minutes), message: { id, usage: { input_tokens: input, cache_creation_input_tokens: cached, output_tokens: output, cache_read_input_tokens: reread } } })
const said = (minutes: number, more: object = { origin: { kind: "human" } }, content: unknown = [{ type: "text", text: "ok" }]) => JSON.stringify({ type: "user", timestamp: at(minutes), message: { content }, ...more })
const session = (...lines: string[]) => writeFileSync(join(claude, "projects", "-work", `${SESSION}.jsonl`), lines.join("\n") + "\n")
function agent(name: string, type: string, ...lines: string[]) {
  const dir = join(claude, "projects", "-work", SESSION, "subagents")
  writeFileSync(join(dir, `agent-${name}.jsonl`), lines.join("\n") + "\n")
  writeFileSync(join(dir, `agent-${name}.meta.json`), JSON.stringify({ agentType: type }))
}
const costs = () => readFileSync(join(workspace, "checks", "costs.md"), "utf8")
const rows = () => costs().split("\n").filter((line) => /^\| \d{4}-/.test(line)).map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()))
/** Moves the start of a step back, as if it had run that long. */
function began(step: string, minutes: number, ...rest: string[]) {
  run("start", step, ...rest)
  const name = readdir(temp).at(-1)!
  writeFileSync(join(temp, name), JSON.stringify({ start: at(-minutes) }))
}
const readdir = (dir: string) => readdirSync(dir).filter((name) => name.startsWith("product-pipeline-costs-"))

describe("the cost log", () => {
  test("a row holds tokens in all and for each agent, time, changes and questions", () => {
    began("AI review", 10, "--feature", "F-31")
    session(answer("old", -30), answer("a", -9), answer("a", -9), answer("a", -9), answer("b", -8, [1, 2, 3, 4]))
    agent("1", "product-pipeline:spec-reviewer", answer("x", -7, [0, 100_000, 0, 5]))
    agent("2", "product-pipeline:spec-reviewer", answer("y", -6, [0, 20_000, 0, 5]))
    agent("3", "Explore", answer("z", -40))
    assert.equal(run("end", "AI review", "--feature", "F-31", "--spec", "2", "--changed", "3", "--questions", "1"), "")

    const [[date, ...cells]] = rows()
    assert.match(date, /^\d{4}-\d\d-\d\d$/)
    assert.deepEqual(cells, ["F-31", "2", "AI review", "10 min", "120,606", "this session 606, spec-reviewer 120,000", "3", "1"])
    assert.match(costs(), /again from the cache/)
  })

  test("waiting for the PM is no time, waiting for anything else is", () => {
    began("spec generation", 10)
    session(answer("a", -9), said(-5), answer("b", -4), said(-3, {}, [{ type: "tool_result", content: "x" }]), said(-2, { origin: { kind: "task-notification" } }), answer("c", -1))
    run("end", "spec generation", "--changed", "0", "--questions", "0")
    assert.equal(rows()[0][4], "6 min")
  })

  test("what can't be read is not measured, and nothing is held up", () => {
    began("check of a build", 5)
    run("end", "check of a build", "--changed", "2", "--questions", "0")
    began("check of a build", 5)
    session("no json", JSON.stringify({ type: "assistant", timestamp: at(-3), message: { id: "a" } }))
    run("end", "check of a build", "--changed", "1", "--questions", "0")
    run("end", "missing tests", "--capability", "Sharing", "--changed", "0", "--questions", "4")

    assert.deepEqual(rows().map((row) => row.slice(3)), [
      ["check of a build", "not measured", "not measured", "not measured", "2", "0"],
      ["check of a build", "not measured", "not measured", "not measured", "1", "0"],
      ["missing tests: Sharing", "not measured", "not measured", "not measured", "0", "4"],
    ])
  })

  test("a log that can't be written says so and goes on", () => {
    writeFileSync(join(workspace, "checks"), "a file")
    assert.match(run("end", "AI review", "--changed", "0", "--questions", "0"), /^not logged: /)
    assert.match(run("end", "something else"), /^not logged: /)
  })

  test("two steps at the same time keep their own start", () => {
    began("spec generation", 9, "--feature", "F-31")
    run("start", "AI review", "--feature", "F-31")
    assert.equal(readdir(temp).length, 2)
    session(answer("a", -5))
    run("end", "spec generation", "--feature", "F-31", "--changed", "0", "--questions", "0")
    assert.equal(rows()[0][4], "9 min")
    assert.equal(readdir(temp).length, 1)
    assert.ok(existsSync(join(workspace, "checks", "costs.md")))
  })
})
