import assert from "node:assert/strict"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import { describe, test } from "node:test"

const SCRIPT = join(import.meta.dirname, "..", "migrations", "0.3.8-rules-to-docs-home.sh")

function fixture(profile: string): string {
  const root = mkdtempSync(join(tmpdir(), "mig038r-"))
  writeFileSync(join(root, "pipeline.yaml"), profile)
  mkdirSync(join(root, "rules"))
  writeFileSync(join(root, "rules", "release.md"), "# Release\n\nSee [skill](../repos/code/skills/x/SKILL.md) and [map](../features/open/F-1/map.md).\n")
  mkdirSync(join(root, "repos", "code"), { recursive: true })
  return root
}

function run(root: string) {
  const r = spawnSync("bash", [SCRIPT, root], { encoding: "utf8" })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout
}

const code = "docs: { home: code-repo, kept-current-by: builder }\nwrite-code:\n  repo: repos/code\n"

describe("migration 0.3.8 rules to the docs home", () => {
  test("moves rules to docs/rules of the code repo and fixes relative links", () => {
    const root = fixture(code)
    run(root)
    assert.ok(!existsSync(join(root, "rules")))
    const moved = readFileSync(join(root, "repos/code/docs/rules/release.md"), "utf8")
    assert.match(moved, /\]\(\.\.\/\.\.\/skills\/x\/SKILL\.md\)/)
    assert.match(moved, /\]\(\.\.\/\.\.\/\.\.\/\.\.\/features\/open\/F-1\/map\.md\)/)
  })
  test("a second run moves nothing", () => {
    const root = fixture(code)
    run(root)
    assert.match(run(root), /nothing to move/)
  })
  test("docs.home workspace leaves rules where they are", () => {
    const root = fixture("docs: { home: workspace, kept-current-by: pm }\nwrite-code:\n  repo: repos/code\n")
    run(root)
    assert.ok(existsSync(join(root, "rules", "release.md")))
  })
  test("an existing destination file is kept", () => {
    const root = fixture(code)
    mkdirSync(join(root, "repos/code/docs/rules"), { recursive: true })
    writeFileSync(join(root, "repos/code/docs/rules/release.md"), "mine\n")
    run(root)
    assert.equal(readFileSync(join(root, "repos/code/docs/rules/release.md"), "utf8"), "mine\n")
  })
})
