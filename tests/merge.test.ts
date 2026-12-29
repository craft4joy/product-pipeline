import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, test } from "node:test"
import { parseChange } from "../scripts/change.ts"
import { mergeChange } from "../scripts/merge-change.ts"
import { readTree } from "../scripts/tree.ts"

const FIXTURES = join(import.meta.dirname, "fixtures")
const CHANGE = parseChange(readFileSync(join(FIXTURES, "feature", "change.md"), "utf8"))

function sampleTree(): string {
  const dir = mkdtempSync(join(tmpdir(), "pp-tree-"))
  cpSync(join(FIXTURES, "tree", "docs", "behaviour"), dir, { recursive: true })
  return dir
}

describe("merge a change into the docs tree", () => {
  test("ADDED, MODIFIED and REMOVED land in the tree", () => {
    const dir = sampleTree()

    mergeChange(CHANGE, dir)

    const tree = readTree(dir)
    const ids = tree.flatMap((doc) => doc.behaviours.map((b) => b.id)).sort()
    assert.deepEqual(ids, ["FOLD-1", "REV-1", "SPEC-1", "SPEC-2", "SPEC-3"])
  })

  test("a MODIFIED behaviour gets its new text, with its reason", () => {
    const dir = sampleTree()

    mergeChange(CHANGE, dir)

    const spec1 = readTree(dir).flatMap((doc) => doc.behaviours).find((b) => b.id === "SPEC-1")
    assert.deepEqual(spec1?.body, [
      "The spec is generated from the feature folder alone, never from the chat, also in a new session.",
      "Reason: the broad picture got lost when it lived only in the chat.",
    ])
  })

  test("a REMOVED ID is retired, so it cannot be added again", () => {
    const dir = sampleTree()

    mergeChange(CHANGE, dir)

    assert.deepEqual(readTree(dir).find((doc) => doc.code === "FOLD")?.retired, ["FOLD-2"])
  })

  test("a new capability gets its own document", () => {
    const dir = sampleTree()

    mergeChange(CHANGE, dir)

    assert.equal(readFileSync(join(dir, "ai-review.md"), "utf8"), "# AI review\n\nCode: REV\n\n### REV-1 Builder check\nA reviewer plays a builder who cannot ask the author and reports only the questions where a wrong guess would matter.\n")
  })

  /** Runs the script on a repo without a docs tree. */
  function mergeWithoutTree(change: string) {
    const root = mkdtempSync(join(tmpdir(), "pp-no-tree-"))
    const feature = join(root, "feature")
    mkdirSync(feature)
    writeFileSync(join(feature, "change.md"), change)
    const docs = join(root, "repo", "docs")
    const script = join(import.meta.dirname, "..", "scripts", "merge-change.ts")
    return { docs, feature, ...spawnSync(process.execPath, [script, feature, join(docs, "behaviour")], { encoding: "utf8" }) }
  }

  test("a product without a docs tree gets one with its first feature", () => {
    const { docs, status, stdout, stderr } = mergeWithoutTree("# Change: x\n\n## ADDED\n\n### REV-1 Builder check\nText.\nNew capability: AI review\n")

    assert.deepEqual({ status, stdout, stderr }, { status: 0, stdout: "Merged.\n", stderr: "" })
    assert.deepEqual(readTree(join(docs, "behaviour")).flatMap((doc) => doc.behaviours.map((b) => b.id)), ["REV-1"])
  })

  test("a change that does not fit creates no docs tree", () => {
    const { docs, feature, status, stderr } = mergeWithoutTree("# Change: x\n\n## MODIFIED\n\n### SPEC-1 Generate from the folder\nText.\n")

    assert.equal(status, 1)
    assert.match(stderr, /^The change was not merged:\n/)
    assert.equal(existsSync(docs), false)
    assert.deepEqual(readdirSync(feature), ["change.md"])
  })

  test("documents the change does not touch stay byte for byte the same", () => {
    const dir = sampleTree()
    const change = parseChange("# Change: x\n\n## ADDED\n\n### SPEC-3 New\nText.\n")

    mergeChange(change, dir)

    assert.equal(readFileSync(join(dir, "feature-folders.md"), "utf8"), readFileSync(join(FIXTURES, "tree", "docs", "behaviour", "feature-folders.md"), "utf8"))
  })

  test("a second feature that touches the same document merges after the first", () => {
    const dir = sampleTree()
    mergeChange(CHANGE, dir)

    mergeChange(parseChange("# Change: y\n\n## ADDED\n\n### SPEC-4 Another\nText.\n"), dir)

    assert.deepEqual(readTree(dir).find((doc) => doc.code === "SPEC")?.behaviours.map((b) => b.id), ["SPEC-1", "SPEC-2", "SPEC-3", "SPEC-4"])
  })

  test("a change with problems is not merged at all", () => {
    const dir = sampleTree()
    const before = readdirSync(dir).map((name) => readFileSync(join(dir, name), "utf8"))

    assert.throws(() => mergeChange(parseChange("# Change: z\n\n## MODIFIED\n\n### SPEC-9 Unknown\nText.\n"), dir), /SPEC-9/)

    assert.deepEqual(readdirSync(dir).map((name) => readFileSync(join(dir, name), "utf8")), before)
  })

  test("a new capability whose file exists is not merged and the file stays", () => {
    const dir = sampleTree()
    const before = readFileSync(join(dir, "feature-folders.md"), "utf8")

    assert.throws(() => mergeChange(parseChange("# Change: x\n\n## ADDED\n\n### REV-1 One\nText.\nNew capability: Feature folders\n"), dir), /feature-folders\.md/)

    assert.equal(readFileSync(join(dir, "feature-folders.md"), "utf8"), before)
  })

  test("a duplicate ID in one change is not merged", () => {
    const dir = sampleTree()

    assert.throws(() => mergeChange(parseChange("# Change: x\n\n## ADDED\n\n### SPEC-3 One\nText.\n\n### SPEC-3 Two\nText.\n"), dir), /more than once/)
  })

  test("two ADDED items of a new capability land in one document, the name on the second item", () => {
    const dir = sampleTree()

    mergeChange(parseChange("# Change: x\n\n## ADDED\n\n### REV-1 One\nText.\n\n### REV-2 Two\nText.\nNew capability: AI review\n"), dir)

    assert.deepEqual(readTree(dir).find((doc) => doc.code === "REV")?.behaviours.map((b) => b.id), ["REV-1", "REV-2"])
  })

  test("a MODIFIED behaviour that lost its rule is not merged, and nothing is written", () => {
    const dir = sampleTree()
    const file = join(dir, "spec-generation.md")
    writeFileSync(file, readFileSync(file, "utf8").replace(/(### SPEC-1 .*\n.*\n)/, "$1Follows: Folder first\n"))
    const before = readFileSync(file, "utf8")

    assert.throws(() => mergeChange(CHANGE, dir), /MODIFIED SPEC-1: lost 'Follows: Folder first'/)
    assert.equal(readFileSync(file, "utf8"), before)
  })
})
