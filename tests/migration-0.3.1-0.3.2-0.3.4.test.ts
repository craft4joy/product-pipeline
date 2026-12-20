import assert from "node:assert/strict"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import { describe, test } from "node:test"

const MIG = join(import.meta.dirname, "..", "migrations")

function write(root: string, rel: string, text: string) {
  const path = join(root, rel)
  mkdirSync(join(path, ".."), { recursive: true })
  writeFileSync(path, text)
}

function run(script: string, root: string) {
  const r = spawnSync("bash", [join(MIG, script), root], { encoding: "utf8" })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout
}

function snapshot(root: string, files: string[]) {
  return files.map((f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), "utf8") : null))
}

describe("migration 0.3.1 remove-layout-version", () => {
  test("removes the marker files and is idempotent", () => {
    const root = mkdtempSync(join(tmpdir(), "mig031-"))
    write(root, "features/F-01/.layout-version", "1\n")
    write(root, "features/F-02/.layout-version", "1\n")
    write(root, "features/F-02/map.md", "# F-02\n")
    assert.match(run("0.3.1-remove-layout-version.sh", root), /removed 2 /)
    assert.equal(existsSync(join(root, "features/F-01/.layout-version")), false)
    assert.equal(existsSync(join(root, "features/F-02/map.md")), true)
    assert.match(run("0.3.1-remove-layout-version.sh", root), /removed 0 /)
  })
})

describe("migration 0.3.4 workspace-scope", () => {
  test("creates opencode.jsonc with the block, then leaves it unchanged on a re-run", () => {
    const root = mkdtempSync(join(tmpdir(), "mig034-"))
    run("0.3.4-workspace-scope.sh", root)
    const first = readFileSync(join(root, "opencode.jsonc"), "utf8")
    assert.match(first, /"permissions"/)
    assert.match(first, /external_directory/)
    run("0.3.4-workspace-scope.sh", root)
    assert.equal(readFileSync(join(root, "opencode.jsonc"), "utf8"), first)
  })

  test("adds the block to an existing file and keeps its other content", () => {
    const root = mkdtempSync(join(tmpdir(), "mig034-"))
    write(root, "opencode.jsonc", '{\n  "theme": "dark"\n}\n')
    run("0.3.4-workspace-scope.sh", root)
    const text = readFileSync(join(root, "opencode.jsonc"), "utf8")
    assert.match(text, /"theme": "dark"/)
    assert.match(text, /"permissions"/)
    run("0.3.4-workspace-scope.sh", root)
    assert.equal(readFileSync(join(root, "opencode.jsonc"), "utf8"), text)
  })
})

describe("migration 0.3.2 banded-layout", () => {
  test("moves items to their derived band and a re-run changes nothing", () => {
    const root = mkdtempSync(join(tmpdir(), "mig032-"))
    write(root, "pipeline.yaml", "# profile\ndownstream: [build, released]\n")
    write(root, "features/F-01/map.md", "# F-01 Done\n\nState: released\nFrozen: 2026-12-14\n\n## Decisions so far\n")
    write(root, "features/F-02/map.md", "# F-02 Open\n\nState: specification\n\n## Decisions so far\n")
    write(root, "ideas/0001-a.md", "# A\n\nStatus: selected\n")
    write(root, "ideas/0002-b.md", "# B\n\nStatus: needs-triage\n")
    run("0.3.2-banded-layout.sh", root)
    assert.equal(existsSync(join(root, "features/closed/F-01/map.md")), true)
    assert.equal(existsSync(join(root, "features/open/F-02/map.md")), true)
    assert.equal(existsSync(join(root, "ideas/closed/0001-a.md")), true)
    assert.equal(existsSync(join(root, "ideas/open/0002-b.md")), true)
    const files = ["features/closed/F-01/map.md", "features/open/F-02/map.md", "ideas/closed/0001-a.md", "ideas/open/0002-b.md"]
    const before = snapshot(root, files)
    run("0.3.2-banded-layout.sh", root)
    assert.deepEqual(snapshot(root, files), before)
  })
})
