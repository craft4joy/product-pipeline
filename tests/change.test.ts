import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { changeProblems, parseChange } from "../scripts/change.ts"
import { readTree } from "../scripts/tree.ts"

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
})
