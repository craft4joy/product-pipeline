import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

const read = (path: string): string => readFileSync(join(import.meta.dirname, "..", path), "utf8")
const skill = (name: string): string => read(`skills/${name}/SKILL.md`)
const list = read("references/out-of-scope.md")
const section = (title: string): string => list.split(`\n## ${title}\n`)[1]?.split("\n## ")[0] ?? ""

test("an entry is not done or deferred, and a deferred one names its idea", () => {
  assert.match(section("The list"), /^- \*\*<what is left out>\*\* — not done — /m)
  assert.match(section("The list"), /^- \*\*<what is left out>\*\* — deferred, I-12 — /m)
})

test("only the PM defers; what the AI leaves out is not done", () => {
  assert.match(section("Defer"), /Only when the PM says so/)
  assert.match(section("The list"), /What you leave out yourself is `not done`/)
})

test("deferring makes the idea at once, with the feature, the text and the reason", () => {
  assert.match(section("Defer"), /right away[^\n]*"Note an idea"/)
  assert.match(section("Defer"), /entry's text and reason[^\n]*"Added by the AI" where you wrote them[^\n]*names this feature/)
  assert.match(section("Defer"), /deleted later[^\n]*the entry stays/)
})

test("taking back makes a decision in a module file, takes the entry out and deletes its idea", () => {
  assert.match(section("Take back"), /decision in a module file[^\n]*entry leaves the list/)
  assert.match(section("Take back"), /`delete`/)
})

test("an older feature gets the list from Not Doing, each point as not done", () => {
  assert.match(section("A feature without the list"), /first step that needs it[^\n]*"Not Doing"[^\n]*each point as `not done`/)
})

test("the deferred points of the build do not belong in the list", () => {
  assert.match(list, /deferred points of the build[^\n]*not belong here/)
})

test("after the build the list waits for the round's yes, deferring does not", () => {
  assert.match(section("When it is written"), /[Aa]fter the build[^\n]*wait for the PM's yes that starts the round of changes/)
  assert.match(section("Defer"), /never waits for the PM's yes that starts a round of changes/)
  assert.match(read("references/changes-after-the-build.md"), /out-of-scope list[^\n]*`Written: out-of-scope\.md — /)
})

test("the saved broad-step documents point to the list and hold none", () => {
  for (const name of ["interview-me", "idea-refine", "brainstorming"]) {
    assert.ok(skill(name).includes("`Out of scope: see [out-of-scope.md](out-of-scope.md)`"), name)
  }
})

test("a module session reads the list first, suggests nothing on it, and names the new entries", () => {
  const text = skill("spec-driven-development")
  assert.match(text, /Read the out-of-scope list first and suggest nothing that stands on it/)
  assert.match(text, /[Ss]ummarize it[^\n]*new entries of the out-of-scope list/)
})

test("a finding out of scope goes into the list, a wrong one does not", () => {
  assert.match(skill("spec-ai-review"), /out of scope: add it to the out-of-scope list as `not done`, unless it stands there/)
  assert.match(skill("spec-ai-review"), /[Ww]rong[^\n]*nothing changes/)
})

test("the spec shows every entry of the list and no other, and a change of the list alone does not generate it again", () => {
  assert.match(skill("spec-generate"), /every entry of `out-of-scope\.md`, and no other/)
  assert.match(section("When it is written"), /list alone does not generate the spec again and does not touch its approval/)
})

test("an answer to a gap that rules something out goes into the list", () => {
  assert.match(skill("writing-plans"), /rules something out[^\n]*out-of-scope list/)
})
