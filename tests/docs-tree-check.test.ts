import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

const check = (): string => readFileSync(join(import.meta.dirname, "..", "references", "docs-tree-check.md"), "utf8")
const section = (title: string): string => check().split(`\n## ${title}\n`)[1]?.split("\n## ")[0] ?? ""

test("the check writes the feature constitution, merges, sets the entry lines right, scans and commits, in this order", () => {
  const steps = ["scripts/check-node.mjs", "**Constitution:**", "scripts/merge-change.ts", "**Entry lines:**", "**Knowledge scan:**", "git commit"]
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

test("a behaviour that names a replaced or removed entry gets the new one where it still applies, else the line goes", () => {
  const lines = point("Entry lines")
  assert.match(lines, /`removed:` lines[^\n]*`constitution\/product\/`/)
  assert.match(lines, /`Follows:` and `Exception:`/)
  assert.match(lines, /new entry still applies: name it; else the line goes/)
  assert.match(lines, /in this feature's `change\.md`[^\n]*`Removes:`/)
  assert.match(lines, /still stands in the global constitution[^\n]*the line stays/)
})

test("a global entry that was renamed or is gone changes the lines the script names", () => {
  const lines = point("Entry lines")
  assert.ok(lines.includes("node <plugin>/scripts/constitution-check.ts gone <workspace> <worktree>"))
  assert.ok(lines.includes("`renamed: <old>, now <new>: <file>:<line>: <text>`"))
  assert.ok(lines.includes("`gone: <old>: <file>:<line>: <text>`"))
  assert.match(lines, /`docs\/constitution\/EXCEPTIONS\.md`/)
})

test("the entry that replaces another takes over its behaviours and exceptions", () => {
  assert.match(point("Entry lines"), /Any other behaviour:[^\n]*\n[^\n]*new entry's `#### Generalises` or `#### Exceptions`[^\n]*`git diff /)
})

test("the scan also compares the entries with each other, and asks nothing when nothing contradicts", () => {
  assert.match(point("Knowledge scan"), /Compare the entries of the product with each other[^\n]*both texts[^\n]*which one stays/)
  assert.match(section("Entry candidates"), /No candidate and no contradiction: ask nothing/)
})

test("what the PM decides at the scan is saved in the feature folder first, then written", () => {
  const candidates = section("Entry candidates")
  assert.match(candidates, /first into the feature folder[^\n]*"Save" in \[the feature constitution\][^\n]*then run `write` again/)
  assert.match(candidates, /`constitution\/product\/REJECTED\.md`/)
})

test("a candidate is shown with its constitution part and its reach", () => {
  assert.match(section("Entry candidates"), /its constitution part[^\n]*reach[^\n]*every behaviour it generalises/)
})

test("the check has one name", () => {
  assert.match(check(), /^# Docs tree check\n/)
})

test("the message names added, changed and removed entries and terms, and behaviours with another entry line", () => {
  const message = section("Commit and message")
  assert.match(message, /which behaviours were added, changed and removed/)
  assert.match(message, /which constitution entries and terms were added, changed and removed/)
  assert.match(message, /behaviours whose `Follows:` or `Exception:` line changed/)
})

test("an unanswered candidate holds nothing up", () => {
  const candidates = section("Entry candidates")
  assert.match(candidates, /Wait for the PM's next message, then go on, also when it leaves candidates open/)
  assert.match(candidates, /An unanswered candidate holds nothing up: it is not saved/)
  assert.ok(candidates.includes("No entry is written without the PM's confirmation"))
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

test("the commit holds only the docs tree and the constitution", () => {
  const commit = section("Commit and message")
  assert.ok(commit.includes("only `docs/behaviour` and `docs/constitution`"))
  assert.ok(commit.includes('git commit -m "<feature ID> docs tree" -- <paths>'))
})

test("the tests are merged with the change, and a test with a new number gets it where it runs too", () => {
  const text = readFileSync(join(import.meta.dirname, "..", "references", "docs-tree-check.md"), "utf8")
  assert.match(text, /puts the tests next to the docs tree/)
  assert.match(text, /`renumbered:`[^\n]*functional test[^\n]*same commit/)
  assert.match(text, /`replaced: the test …`/)
})
