import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import { describe, test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const CASES = JSON.parse(readFileSync(join(import.meta.dirname, "hook-cases.json"), "utf8"))
const ENV_NAME = ".en" + "v"

type Case = { label: string; tool_input: unknown; expect: number }

function fill(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value).split("{E}").join(ENV_NAME))
}

function run(script: string, toolInput: unknown, path = process.env.PATH ?? "") {
  return spawnSync("bash", [join(ROOT, "hook-templates", script)], {
    input: JSON.stringify({ tool_input: fill(toolInput) }),
    encoding: "utf8",
    env: { ...process.env, PATH: path },
  })
}

// A PATH holding only the named tools (plus bash and the text tools the guard uses).
function pathWith(...tools: string[]): string {
  const dir = mkdtempSync(join(tmpdir(), "hook-path-"))
  for (const tool of ["bash", "grep", "tr", "cat", "sed", "head", ...tools]) {
    const found = spawnSync("sh", ["-c", `command -v ${tool}`], { encoding: "utf8" }).stdout.trim()
    if (found) symlinkSync(found, join(dir, tool))
  }
  return dir
}

describe("secrets guard cases", () => {
  for (const c of CASES.secrets as Case[]) {
    test(c.label, () => {
      const r = run("protect-secrets.sh", c.tool_input)
      assert.equal(r.status, c.expect, r.stderr)
    })
  }
})

describe("secrets guard without helpers", () => {
  const blocked = { command: "cat " + ENV_NAME }
  const hasJq = spawnSync("sh", ["-c", "command -v jq"]).status === 0
  const hasPy = spawnSync("sh", ["-c", "command -v python3"]).status === 0

  test("python3 fallback when jq is missing", { skip: !hasPy }, () => {
    const r = run("protect-secrets.sh", blocked, pathWith("python3"))
    assert.equal(r.status, 2, r.stderr)
  })

  test("jq alone works", { skip: !hasJq }, () => {
    const r = run("protect-secrets.sh", blocked, pathWith("jq"))
    assert.equal(r.status, 2, r.stderr)
  })

  test("both missing: passes and says so", () => {
    const r = run("protect-secrets.sh", blocked, pathWith())
    assert.equal(r.status, 0)
    assert.match(r.stderr, /inactive.*neither jq nor python3/)
  })
})
