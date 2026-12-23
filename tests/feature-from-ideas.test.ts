import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"
import { frontmatter } from "./lib/frontmatter.ts"

const read = (path: string): string => readFileSync(join(import.meta.dirname, "..", path), "utf8")
const skill = (name: string): string => read(`skills/${name}/SKILL.md`)
const which = read("references/which-feature.md")
const ideas = which.split("\n## Ideas\n")[1]?.split("\n## ")[0] ?? ""
const HINT = "A solution in an idea is a hint: do not call it settled, do not ask the PM to confirm it, and do not list it as an assumption"

test("a bare number is a feature, an idea needs i or idea", () => {
  assert.match(ideas, /`interview-me i12 i14`/)
  assert.match(ideas, /bare number stays a feature ID/)
  for (const name of ["interview-me", "brainstorming"]) assert.match(frontmatter(skill(name))["argument-hint"], /feature ID, for example F-14, or ideas, for example i12 i14/)
})

test("the order is: look up the IDs, ask about similar ones, open the folder, take", () => {
  const places = ["--similar-to", "which ones to take along", "Open the feature folder", "scripts/ideas.ts take"].map((part) => ideas.indexOf(part))
  assert.ok(places.every((place) => place >= 0), places.join(" "))
  assert.deepEqual(places, places.toSorted((a, b) => a - b))
})

test("an unknown idea ID is asked about before a folder is opened", () => {
  assert.match(ideas, /not in the backlog[^\n]*ask[^\n]*open nothing/)
})

test("no question without links, and naming an idea is the yes to moving it", () => {
  assert.match(ideas, /`No idea matches\.`: no question/)
  assert.match(ideas, /Naming an idea is the PM's yes/)
  assert.match(ideas, /`new` or `triaged`/)
})

test("an idea can join an open feature, and its deferred entry leaves the list", () => {
  assert.match(ideas, /`spec-driven-development F-17 i12`/)
  assert.match(ideas, /`deferred` entry of the same feature[^\n]*leaves the out-of-scope list/)
})

test("in a round of changes an idea is taken only after the PM's yes", () => {
  assert.match(ideas, /round of changes[^\n]*only after the PM's yes/)
  const step = read("references/changes-after-the-build.md").match(/^6\. [\s\S]*?(?=^7\. )/m)?.[0] ?? ""
  assert.match(step, /idea[^\n]*`take`/)
  assert.match(step, /not started stays in the idea backlog/)
})

test("the broad step begins with the problem, also when an idea describes a solution", () => {
  for (const name of ["interview-me", "brainstorming"]) assert.match(skill(name), /first question is about the problem behind them and what the PM wants, also when an idea describes a solution in detail/, name)
})

test("no broad step calls a hint settled, confirms it or lists it as an assumption", () => {
  for (const name of ["interview-me", "idea-refine", "brainstorming"]) assert.ok(skill(name).includes(HINT), name)
})

test("idea-refine and brainstorming name a rejected hint with why", () => {
  for (const name of ["idea-refine", "brainstorming"]) assert.match(skill(name), /[Ww]eigh each hint with the other directions[^\n]*chosen direction[^\n]*rejected with why/, name)
})

test("the intent keeps the solution hints apart", () => {
  assert.match(skill("interview-me"), /^- Solution hints: /m)
  assert.match(skill("interview-me"), /"Solution hints" line only when the feature has ideas with hints/)
})
