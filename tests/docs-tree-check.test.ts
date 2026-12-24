import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

const check = (): string => readFileSync(join(import.meta.dirname, "..", "references", "docs-tree-check.md"), "utf8")
const section = (title: string): string => check().split(`\n## ${title}\n`)[1]?.split("\n## ")[0] ?? ""

test("the check writes terms and rules, merges, sets the rule lines right, scans and commits, in this order", () => {
  const steps = ["scripts/check-node.mjs", "**Terms and rules:**", "scripts/merge-change.ts", "**Rule lines:**", "**Knowledge scan:**", "git commit"]
  const places = steps.map((step) => check().indexOf(step))
  for (const [index, step] of steps.entries()) assert.ok(places[index] >= 0, step)
  assert.deepEqual(places, places.toSorted((a, b) => a - b))
})

test("the check never writes on the base branch or in the normal folder", () => {
  assert.ok(check().includes("never on the base branch"))
  assert.ok(check().includes("never in the normal folder"))
})

test("the check takes nothing from the normal folder", () => {
  assert.doesNotMatch(check(), /move-glossary|uncommitted/)
})

const point = (name: string): string => section("The check").split(/\n(?=\d+\. )/).find((part) => part.includes(`**${name}:**`)) ?? ""

test("a behaviour that names a replaced or removed rule gets the new one where it still applies, else the line goes", () => {
  const lines = point("Rule lines")
  assert.match(lines, /`Removed\.` or `Replaced by:`/)
  assert.match(lines, /`Follows:` and `Exception:`/)
  assert.match(lines, /new rule still applies: name it; else the line goes/)
  assert.match(lines, /in this feature's `change\.md`[^\n]*`Removes:`/)
})

test("the rule that replaces another takes over its behaviours and exceptions", () => {
  assert.match(point("Rule lines"), /Any other behaviour:[^\n]*\n[^\n]*new rule's `## Generalises` or `## Exceptions`[^\n]*deleted file in `git diff`/)
})

test("the scan also compares the rules with each other, and asks nothing when nothing contradicts", () => {
  assert.match(point("Knowledge scan"), /Compare the rules with each other[^\n]*both in words[^\n]*which one stays/)
  assert.match(section("Rule candidates"), /No candidate and no contradiction: ask nothing/)
})

test("what the PM decides at the scan about a rule of this feature goes into the feature folder", () => {
  assert.match(section("Rule candidates"), /rule that the feature folder holds: change it there, and run `write` again/)
})

test("the message names added, changed and removed rules and terms, and behaviours with another rule line", () => {
  const message = section("Commit and message")
  assert.match(message, /which behaviours were added, changed and removed/)
  assert.match(message, /which rules and terms were added, changed and removed/)
  assert.match(message, /behaviours whose `Follows:` or `Exception:` line changed/)
})

test("an unanswered candidate holds nothing up", () => {
  const candidates = section("Rule candidates")
  assert.match(candidates, /Wait for the PM's next message, then go on, also when it leaves candidates open/)
  assert.match(candidates, /An unanswered candidate holds nothing up: it is not saved/)
  assert.ok(candidates.includes("No rule is written without the PM's confirmation"))
})

test("a change that does not fit merges and commits nothing", () => {
  assert.ok(section("When the change does not fit").includes("Nothing was merged: no scan runs, and nothing is committed"))
})

test("only a change that was not merged counts as not fitting; any other error stops the check", () => {
  assert.match(section("The check"), /starts with `The change was not merged:`: go to "When the change does not fit"/)
  assert.match(section("The check"), /Any other error: show it to the PM and stop/)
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
