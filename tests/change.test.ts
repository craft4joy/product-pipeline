import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, test } from "node:test"
import { changeProblems, parseChange } from "../scripts/change.ts"
import { parseDoc, readTree } from "../scripts/tree.ts"

const FIXTURES = join(import.meta.dirname, "fixtures")
const TREE = readTree(join(FIXTURES, "tree", "docs", "behaviour"))
const CHANGE = readFileSync(join(FIXTURES, "feature", "change.md"), "utf8")

describe("change to the tree", () => {
  test("the sample change has no problems against the sample tree", () => {
    assert.deepEqual(changeProblems(parseChange(CHANGE), TREE), [])
  })

  test("a MODIFIED item with an unknown ID is reported", () => {
    const change = CHANGE.replace("### SPEC-1 Generate", "### SPEC-9 Generate")

    assert.deepEqual(changeProblems(parseChange(change), TREE), ["MODIFIED SPEC-9: no behaviour with this ID in the tree"])
  })

  test("an ADDED item with an ID already in the tree is reported", () => {
    const change = CHANGE.replace("### SPEC-3 Rejected", "### SPEC-2 Rejected")

    assert.deepEqual(changeProblems(parseChange(change), TREE), ["ADDED SPEC-2: the ID is already used in the tree"])
  })

  test("an ADDED item with an unknown code and no new capability is reported", () => {
    const change = CHANGE.replace("New capability: AI review\n", "")

    assert.deepEqual(changeProblems(parseChange(change), TREE), [
      "ADDED REV-1: no capability with code REV in the tree; add a 'New capability: <name>' line",
    ])
  })

  test("an ID that appears twice in the ADDED section is reported", () => {
    const change = "# Change: x\n\n## ADDED\n\n### SPEC-3 One\nText.\n\n### SPEC-3 Two\nText.\n"

    assert.deepEqual(changeProblems(parseChange(change), TREE), ["ADDED SPEC-3: the ID appears more than once in the change"])
  })

  test("an ID in both ADDED and MODIFIED is reported", () => {
    const change = "# Change: x\n\n## ADDED\n\n### SPEC-3 One\nText.\n\n## MODIFIED\n\n### SPEC-3 One\nText.\n"

    assert.deepEqual(changeProblems(parseChange(change), TREE), [
      "MODIFIED SPEC-3: the ID appears more than once in the change",
      "MODIFIED SPEC-3: no behaviour with this ID in the tree",
    ])
  })

  test("an ID in both MODIFIED and REMOVED is reported", () => {
    const change = "# Change: x\n\n## MODIFIED\n\n### SPEC-1 One\nText.\n\n## REMOVED\n\n### SPEC-1 One\nReason: gone.\n"

    assert.deepEqual(changeProblems(parseChange(change), TREE), ["REMOVED SPEC-1: the ID appears more than once in the change"])
  })

  test("a second ADDED item of a new capability needs no New capability line of its own", () => {
    const change = "# Change: x\n\n## ADDED\n\n### REV-1 One\nText.\nNew capability: AI review\n\n### REV-2 Two\nText.\n"

    assert.deepEqual(changeProblems(parseChange(change), TREE), [])
  })

  test("a New capability line on a later item counts for the whole code", () => {
    const change = "# Change: x\n\n## ADDED\n\n### REV-1 One\nText.\n\n### REV-2 Two\nText.\nNew capability: AI review\n"

    assert.deepEqual(changeProblems(parseChange(change), TREE), [])
  })

  test("a new capability whose document file already exists is reported", () => {
    const change = "# Change: x\n\n## ADDED\n\n### REV-1 One\nText.\nNew capability: Feature folders\n"

    assert.deepEqual(changeProblems(parseChange(change), TREE), [
      "ADDED REV-1: the document feature-folders.md of the new capability 'Feature folders' already exists in the tree",
    ])
  })

  test("a new capability whose name gives no file name is reported", () => {
    const change = "# Change: x\n\n## ADDED\n\n### REV-1 One\nText.\nNew capability: 検証\n"

    assert.deepEqual(changeProblems(parseChange(change), TREE), [
      "ADDED REV-1: the capability name '検証' gives no file name; use a name with letters a-z or digits",
    ])
  })

  test("two new capabilities that give the same file name are reported", () => {
    const change = "# Change: x\n\n## ADDED\n\n### REV-1 One\nText.\nNew capability: AI review\n\n### AIR-1 Two\nText.\nNew capability: AI  review\n"

    assert.deepEqual(changeProblems(parseChange(change), TREE), [
      "ADDED AIR-1: the document ai-review.md of the new capability 'AI  review' is also used by REV-1",
    ])
  })

  describe("a MODIFIED behaviour that follows a rule or has an exception", () => {
    const tree = [parseDoc("spec.md", "# Spec\n\nCode: SPEC\n\n### SPEC-1 One\nOld text.\nFollows: Folder first, One place\nException: not for drafts\n")]
    const change = (lines: string) => parseChange(`# Change: x\n\n## MODIFIED\n\n### SPEC-1 One\nNew text.\n${lines}`)

    test("has no problem when it keeps both", () => {
      assert.deepEqual(changeProblems(change("Follows: Folder first, One place\nException: not for drafts\n"), tree), [])
    })

    test("is reported when it lost a rule and the exception", () => {
      assert.deepEqual(changeProblems(change("Follows: Folder first\n"), tree), [
        "MODIFIED SPEC-1: lost 'Follows: One place'; keep the line, or add 'Removes: Follows: One place'",
        "MODIFIED SPEC-1: lost 'Exception: not for drafts'; keep the line, or add 'Removes: Exception: not for drafts'",
      ])
    })

    test("has no problem when the change says what it removes", () => {
      const lines = "Follows: Folder first\nRemoves: Follows: One place\nRemoves: Exception: not for drafts\n"

      assert.deepEqual(changeProblems(change(lines), tree), [])
      assert.deepEqual(change(lines).modified[0].body, ["New text.", "Follows: Folder first"])
    })
  })

  test("the check of a folder without change.md says so, without a stack trace", () => {
    const folder = mkdtempSync(join(tmpdir(), "pp-feature-"))
    const run = spawnSync(process.execPath, [join(import.meta.dirname, "..", "scripts", "check-change.ts"), folder, join(FIXTURES, "tree", "docs", "behaviour")], { encoding: "utf8" })

    assert.equal(run.stdout, "change.md: missing\nspec.md: missing\n")
    assert.equal(run.stderr, "")
    assert.equal(run.status, 1)
  })
})
