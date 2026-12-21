import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { ruleProblems } from "./lib/rules.ts"

const RULE = readFileSync(join(import.meta.dirname, "fixtures", "rules", "folder-is-the-source.md"), "utf8")

describe("rules format", () => {
  test("the sample rule has no format problems", () => {
    assert.deepEqual(ruleProblems("folder-is-the-source.md", RULE), [])
  })

  test("a rule that generalises fewer than two behaviours is reported", () => {
    const rule = RULE.replace("- One folder per feature (FOLD-1): the PM finds everything about a feature in one place\n", "")

    assert.deepEqual(ruleProblems("r.md", rule), ["r.md: a rule generalises at least two behaviours, found 1"])
  })

  test("a generalised behaviour given by ID alone is reported", () => {
    const rule = RULE.replace("- Generate from the folder (SPEC-1): the broad picture", "- SPEC-1: the broad picture")

    assert.deepEqual(ruleProblems("r.md", rule), ["r.md: name each behaviour, as '<name> (<ID>)': - SPEC-1: the broad picture got lost when it lived only in the chat"])
  })

  test("a rule without a statement is reported", () => {
    const rule = RULE.replace("Every step reads its inputs from the feature folder, never from the chat.\n", "")

    assert.deepEqual(ruleProblems("r.md", rule), ["r.md: the rule's statement is missing under its heading"])
  })
})
