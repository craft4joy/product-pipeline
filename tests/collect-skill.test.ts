import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
// @ts-ignore plain ESM harness
import { loadCases } from "./evals/harness.mjs"

const root = join(import.meta.dirname, "..")
const skill = readFileSync(join(root, "skills", "collect", "SKILL.md"), "utf8")
const log = readFileSync(join(root, "skills", "collect", "COLLECT-LOG-FORMAT.md"), "utf8")

describe("collect skill", () => {
  test("description has Use when", () => assert.match(skill, /^description: .*Use when/m))
  test("one changed-item rule, the same in skill and log format", () => {
    assert.match(skill, /\(changed\)/)
    assert.match(log, /\(changed\)/)
    assert.doesNotMatch(skill, /already in the log: skip, unless/i)
  })
  test("local tracker reads no Comments section", () => assert.doesNotMatch(skill, /## Comments/))
  test("built or planned is mapped to Status values", () => assert.match(skill, /`Status: done` = built/))
  test("names where the spec issue and implementation tickets are linked", () => {
    assert.match(skill, /`Spec issue:`/)
    assert.match(skill, /## Implementation tickets/)
  })
  test("has a check step and ends with the next step", () => {
    assert.match(skill, /### 6\. Check/)
    assert.match(skill, /"Next step"/)
  })
  test("eval cases exist and parse", () => {
    const cases = loadCases(join(root, "tests", "evals", "cases", "collect"))
    assert.ok(cases.length >= 4)
    assert.ok(cases.every((c: any) => c.skill === "collect"))
  })
})
