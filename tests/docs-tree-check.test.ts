import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

const check = (): string => readFileSync(join(import.meta.dirname, "..", "references", "docs-tree-check.md"), "utf8")
const section = (title: string): string => check().split(`\n## ${title}\n`)[1]?.split("\n## ")[0] ?? ""

test("the check merges, scans, moves the terms and commits, in this order", () => {
  const steps = ["scripts/check-node.mjs", "scripts/merge-change.ts", "docs/rules/REJECTED.md", "move-glossary.ts copy", "git commit", "move-glossary.ts clear"]
  const places = steps.map((step) => check().indexOf(step))
  for (const [index, step] of steps.entries()) assert.ok(places[index] >= 0, step)
  assert.deepEqual(places, places.toSorted((a, b) => a - b))
})

test("the check never writes on the base branch or in the normal folder", () => {
  assert.ok(check().includes("never on the base branch"))
  assert.ok(check().includes("never in the normal folder"))
})

test("an unanswered candidate holds nothing up", () => {
  const candidates = section("Rule candidates")
  assert.match(candidates, /Wait for the PM's next message, then go on, also when it leaves candidates open/)
  assert.match(candidates, /An unanswered candidate holds nothing up: it is not saved/)
  assert.ok(candidates.includes("No rule is written without the PM's confirmation"))
})

test("a change that does not fit merges nothing and leaves the glossary alone", () => {
  assert.ok(section("When the change does not fit").includes("Nothing was merged: no scan runs, and the glossary stays as it is"))
})

test("only a change that was not merged counts as not fitting; any other error stops the check", () => {
  assert.match(section("The check"), /starts with `The change was not merged:`: go to "When the change does not fit"/)
  assert.match(section("The check"), /Any other error: show it to the PM and stop/)
})

test("on a glossary conflict the whole printed diff is carried over, also outside the terms", () => {
  const conflict = section("Commit and message").split("\n").find((line) => line.includes("`conflict:`")) ?? ""
  assert.match(conflict, /everything in the printed diff/)
  assert.match(conflict, /delete removed terms/)
  assert.match(conflict, /changes outside the terms/)
  assert.match(conflict, /`clear` does not notice when a change outside a term is missing/)
})

test("the check runs once and does not look up other features", () => {
  assert.ok(check().includes("at most once per push or release"))
  assert.ok(check().includes("Do not fetch the base branch, and do not compare with the branches of other features"))
})

test("the commit holds only the docs tree, the rules and the glossary", () => {
  const commit = section("Commit and message")
  assert.ok(commit.includes("only `docs/behaviour`, `docs/rules` and `docs/GLOSSARY.md`"))
  assert.ok(commit.includes('git commit -m "<feature ID> docs tree" -- <paths>'))
})
