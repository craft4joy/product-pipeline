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
  for (const name of ["interview-me", "brainstorming"]) assert.match(frontmatter(skill(name))["argument-hint"], /feature ID, for example F-14, or ideas or an initiative, for example i12 i14 or in4/)
})

test("the order is: look up the IDs, ask about similar ones, open the folder, take", () => {
  const places = ["scripts/ideas.ts candidates", "which ones to take", "Open the feature folder", "scripts/ideas.ts take"].map((part) => ideas.indexOf(part))
  assert.ok(places.every((place) => place >= 0), places.join(" "))
  assert.deepEqual(places, places.toSorted((a, b) => a - b))
})

test("an unknown idea ID is asked about before a folder is opened", () => {
  assert.match(ideas, /not in the backlog[^\n]*ask[^\n]*open nothing/)
})

test("no question without links, and naming an idea is the yes to moving it", () => {
  assert.match(ideas, /`No question: …`[^\n]*do not ask/)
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
  assert.match(skill("interview-me"), /"Solution hints" line only when there are hints, from the ideas or named in the interview/)
})

const scope = (): string => skill("interview-me").split("### Only the problem and the intent\n")[1]?.split("\n### ")[0] ?? ""

test("no question, guess, hypothesis or assumption of the interview is about a solution", () => {
  assert.match(scope(), /Every question about the feature, from the first to the last/)
  assert.match(scope(), /how something should work, who or what does the work, when it happens, or where it is kept/)
  assert.match(scope(), /guess, a hypothesis or an assumption holds no solution either/)
  assert.ok(skill("interview-me").indexOf("### Only the problem and the intent") < skill("interview-me").indexOf("### Step 1: "))
})

test("the test for a question: would its answer matter before a way to solve the problem is chosen", () => {
  assert.match(scope(), /only matters once a way to solve the problem is chosen[^\n]*`idea-refine`/)
  assert.match(skill("interview-me").split("## Red Flags")[1], /question whose answer only matters once a solution is chosen/)
  assert.match(skill("interview-me").split("## Red Flags")[1], /guess that holds a solution/)
})

test("a solution the PM names is kept as a hint, also without ideas, and the next question is about the problem", () => {
  assert.match(scope(), /PM names a solution[^\n]*hint, also when the feature has no ideas[^\n]*problem behind it[^\n]*do not discuss the solution/)
})

test("a solution the PM calls fixed is a constraint", () => {
  assert.match(scope(), /solution is fixed[^\n]*"Constraint"[^\n]*not a hint/)
})

test("the interview ends when the intent is clear, also with the solution fully open", () => {
  assert.match(scope(), /ends when the intent is clear, also when the solution is still fully open/)
})

test("the refinement asks nothing the intent answers, and corrects a wrong intent without a second yes to all of it", () => {
  const text = skill("idea-refine")
  assert.match(text, /Ask nothing about the problem, the user or the success that the intent already answers/)
  assert.match(text, /intent is wrong or has a gap: ask, and correct `intent\.md`[^\n]*no second yes to the whole intent/)
  assert.match(text, /- Asking again who it is for or what success looks like, when the intent says it/)
})

test("the one-pager names every hint, chosen or rejected with why", () => {
  assert.match(skill("idea-refine"), /hints in `intent\.md`[^\n]*also those that came up only in the interview[^\n]*The one-pager names every hint/)
})

test("brainstorming settles the problem before the approaches", () => {
  assert.match(skill("brainstorming").replace(/\s+/g, " "), /The problem comes first: ask about what they want, also when you are sure of your guess/)
})

test("a feature can start from an initiative: its list, a recommendation, and nothing moves before the answer", () => {
  assert.match(ideas, /`interview-me in4`/)
  assert.match(ideas, /recommend which ones make a good feature together/)
  assert.match(ideas, /"all"[^\n]*parked ones[^\n]*similar ones[^\n]*number/)
  assert.match(ideas, /`…? ?take[^\n]*in4[^\n]*IN-<n>\.md|initiative's ID[^\n]*`ideas\/IN-<n>\.md`/)
})

test("the sentence of an initiative is a hint for the first hypothesis, not a settled intent", () => {
  for (const name of ["interview-me", "brainstorming"]) assert.match(skill(name), /`IN-<n>\.md`[^\n]*hint for the first (hypothesis|question)[^\n]*not a settled intent/, name)
})
