import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const read = (path: string): string => (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), "utf8") : "")
const flat = (text: string): string => text.replace(/\s+/g, " ")
const skill = (name: string): string => read(`skills/${name}/SKILL.md`)
const kinds = read("references/four-kinds.md")
const part = (text: string, from: string, to: string): string => text.split(from)[1]?.split(to)[0] ?? ""

test("the four kinds stand once, each with its test and an example", () => {
  const rows = [...kinds.matchAll(/^\| \*\*(.+?)\*\* \| (.+?) \| (.+?) \| (.+?) \|$/gm)]
  assert.deepEqual(rows.map((row) => row[1]), ["Assumptions", "AI's call", "Calls that matter most", "Questions"])
  assert.match(rows[0][2], /constitution entry/)
  for (const name of readdirSync(join(ROOT, "skills"))) assert.doesNotMatch(skill(name), /^\| \*\*Calls that matter most\*\*/m, name)
})

test("exactly the steps of the spec link them, the running build does not", () => {
  const line = "**What to ask:** sort every open point as [the four kinds](../../references/four-kinds.md) say."
  const steps = ["brainstorming", "idea-refine", "interview-me", "spec-ai-review", "spec-driven-development", "spec-generate", "spec-test", "writing-plans"]
  assert.deepEqual(readdirSync(join(ROOT, "skills")).filter((name) => skill(name).includes(line)).sort(), steps)
  assert.ok(read("references/changes-after-the-build.md").includes("(four-kinds.md)"))
  assert.doesNotMatch(read("references/solo-build.md"), /four-kinds/)
  assert.match(kinds.split("\n")[2], /spec generation for what the test engineer finds[^\n]*checks against the spec[^\n]*missing tests/)
  assert.match(kinds, /running build decides open points itself/)
})

test("a clear favourite is a call, never a question, also against an earlier decision of the PM", () => {
  assert.match(kinds, /clear favourite is a call and never a question, also when it differs from what the PM decided in this feature/)
  assert.match(kinds, /names that decision and what replaces it/)
})

test("a deviation from a constitution entry still needs the PM's agreement", () => {
  assert.match(kinds, /deviation from a constitution entry[^\n]*needs the PM's agreement, also when you have a clear favourite/)
})

test("what the PM wants and the choice of the direction are always asked", () => {
  assert.match(kinds, /What the PM wants[^\n]*`interview-me`[^\n]*`brainstorming` while the problem is being settled[^\n]*never your call/)
  assert.match(kinds, /choice of the direction[^\n]*wait for the choice/)
  assert.match(part(skill("idea-refine"), "#### Phase 2", "#### Phase 3"), /recommend one, and wait for the PM's choice[^\n]*No one-pager before it/)
  assert.match(flat(part(skill("brainstorming"), "**Lay out the approaches.**", "**Show, don't tell.**")), /wait for their choice, also when they've handed you the how/)
  assert.doesNotMatch(flat(skill("brainstorming")), /say you'll go with your pick instead/)
})

test("brainstorming asks about what the PM wants with a guess, and states calls only about the rest", () => {
  const talk = flat(part(skill("brainstorming"), "## The Conversation", "## Play It Back"))
  assert.match(talk, /open questions, each with your guess/)
  assert.doesNotMatch(talk, /no example answers attached/)
  assert.match(talk, /About everything else, ask a question only when[^.]*\. Otherwise, state your call/)
})

test("in doubt the PM sees more", () => {
  assert.match(kinds, /not sure is small[^\n]*"Calls that matter most"/)
  assert.match(kinds, /favourite you are not sure of[^\n]*question/)
})

test("no step names a smallest or largest number of questions", () => {
  assert.match(kinds, /no smallest and no largest number/)
  assert.doesNotMatch(skill("idea-refine"), /Ask 3-5 sharpening questions/)
})

test("you decide takes the suggestion as a call; the interview asks again with two concrete answers", () => {
  assert.match(kinds, /"You decide"[^\n]*take your suggestion and mark it as your call/)
  assert.match(kinds, /what the PM wants[^\n]*ask again with two concrete answers/)
  assert.match(kinds, /choice of the direction[^\n]*takes your recommendation/)
  assert.match(kinds, /About a constitution entry: it confirms nothing/)
  assert.match(flat(skill("brainstorming")), /"just guess"[^.]*about what they want, ask again with two concrete answers/)
})

test("a module session without a question goes to its result and still asks for the PM's agreement", () => {
  const phase = part(skill("spec-driven-development"), "### Phase 1", "## In a round of changes")
  assert.match(phase, /No question is left: go straight to the module file, show your assumptions with the summary, and still ask for the PM's agreement/)
  assert.match(phase, /ends with ` — AI's call`/)
})

test("a review finding with a clear favourite is Minor, and one a user would notice is shown with the message", () => {
  const review = skill("spec-ai-review")
  const sorting = part(review, "### Step 3", "### Step 4")
  assert.match(sorting, /\*\*For the PM:\*\*[^\n]*more than one answer makes sense and you have no clear favourite; or you are unsure whether the finding is wrong/)
  assert.match(sorting, /\*\*Minor:\*\*[^\n]*you have a clear favourite/)
  assert.match(part(review, "### Step 6", "### Step 7"), /`Calls that matter most`[^\n]*apart from the other calls/)
  assert.match(part(review, "### Step 7", "## The PM's answer"), /`Calls that matter most`[^\n]*only these/)
})

test("the plan step asks only Questions, and its last message shows the calls that matter most and the way to build", () => {
  const plans = skill("writing-plans")
  assert.match(part(plans, "## Gaps in the Spec", "## In a round of changes"), /Ask the PM only the questions, before you ask for the approval of the plan/)
  assert.match(part(plans, "## Execution Handoff", "**The PM's answer:**"), /`Calls that matter most`[^\n]*before the question/)
})

test("what the PM decided in this feature is not repeated as an assumption", () => {
  assert.match(read("references/domain.md"), /What the PM already decided in this feature is not repeated as one/)
  assert.doesNotMatch(read("references/domain.md"), /Only what the knowledge cannot answer stays a question/)
})
