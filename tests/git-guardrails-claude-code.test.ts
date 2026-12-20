import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import { describe, test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const GUARD = join(ROOT, "skills", "git-guardrails-claude-code", "scripts", "block-dangerous-git.sh")
const hasJq = spawnSync("jq", ["--version"]).status === 0

function guard(command: string) {
  return spawnSync("bash", [GUARD], { input: JSON.stringify({ tool_input: { command } }), encoding: "utf8" })
}

describe("git-guardrails-claude-code (upstream guard, copied verbatim)", () => {
  test("the guard needs jq, as upstream does (known gap, F-11 D-32)", () => {
    assert.match(readFileSync(GUARD, "utf8"), /jq -r '\.tool_input\.command'/)
  })
  test("blocks a push and passes a status when jq is installed", { skip: !hasJq }, () => {
    assert.equal(guard(["git", "push"].join(" ")).status, 2)
    assert.equal(guard("git status").status, 0)
  })
})
