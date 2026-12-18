import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import { describe, test } from "node:test"

const SCRIPT = join(import.meta.dirname, "..", "migrations", "0.3.7-docs-keys.sh")

function fixture(profile: string): string {
  const root = mkdtempSync(join(tmpdir(), "mig037-"))
  writeFileSync(join(root, "pipeline.yaml"), profile)
  return root
}

function run(root: string) {
  const result = spawnSync("bash", [SCRIPT, root], { encoding: "utf8" })
  assert.equal(result.status, 0, result.stderr)
  return result.stdout
}

const yaml = (root: string) => readFileSync(join(root, "pipeline.yaml"), "utf8")

const head = "# profile\ndownstream: [build, released]\n"
const tail = "\nwrite-code: off\npipeline-version: 0.3.6\n"

describe("migration 0.3.7 docs keys", () => {
  test("build becomes docs with the builder as performer", () => {
    const root = fixture(`${head}baseline: { use: on, kept-current-by: build }${tail}`)
    run(root)
    assert.equal(
      yaml(root),
      `${head}baseline: { use: on, kept-current-by: docs }\ndocs: { home: workspace, kept-current-by: builder }${tail}`,
    )
  })

  test("team becomes docs with the PM as performer", () => {
    const root = fixture(`${head}baseline: { use: on, kept-current-by: team }${tail}`)
    run(root)
    assert.match(yaml(root), /^docs: \{ home: workspace, kept-current-by: pm \}$/m)
    assert.match(yaml(root), /kept-current-by: docs \}/)
  })

  test("block form is handled and pipeline-version stays", () => {
    const root = fixture(`${head}baseline:\n  use: on\n  kept-current-by: build\n\nwrite-code: off\npipeline-version: 0.3.6\n`)
    run(root)
    assert.equal(
      yaml(root),
      `${head}baseline:\n  use: on\n  kept-current-by: docs\ndocs: { home: workspace, kept-current-by: builder }\n\nwrite-code: off\npipeline-version: 0.3.6\n`,
    )
  })

  test("spec and absent keys are left alone", () => {
    for (const profile of [`${head}baseline: { use: on, kept-current-by: spec }${tail}`, `${head}${tail}`]) {
      const root = fixture(profile)
      run(root)
      assert.equal(yaml(root), profile)
    }
  })

  test("an existing docs key is kept and not overwritten", () => {
    const profile = `${head}baseline: { use: on, kept-current-by: build }\ndocs: { home: code-repo, kept-current-by: pm }${tail}`
    const root = fixture(profile)
    const out = run(root)
    assert.match(out, /not written/)
    assert.match(yaml(root), /docs: \{ home: code-repo, kept-current-by: pm \}/)
    assert.equal(yaml(root).match(/^docs:/gm)?.length, 1)
  })

  test("a second run changes nothing", () => {
    const root = fixture(`${head}baseline: { use: on, kept-current-by: build }${tail}`)
    run(root)
    const once = yaml(root)
    const second = run(root)
    assert.equal(yaml(root), once)
    assert.match(second, /nothing to do/)
  })

  test("a workspace without pipeline.yaml is fine", () => {
    const root = mkdtempSync(join(tmpdir(), "mig037-"))
    assert.match(run(root), /not found/)
  })
})
