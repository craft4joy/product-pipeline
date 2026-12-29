import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const read = (path: string): string => readFileSync(join(ROOT, path), "utf8")
const skill = (name: string): string => read(`skills/${name}/SKILL.md`)
const handOff = read("references/hand-off.md")
const section = (text: string, title: string): string => text.split(new RegExp(`\\n##+ ${title}\\n`))[1]?.split(/\n##+ /)[0] ?? ""
const choices = section(handOff, "Choices")
const ok = section(handOff, 'The PM\'s "ok"')
const answer = section(skill("spec-ai-review"), "The PM's answer")

test("the choices stand once, in the hand-off rules, and only the three places and what leads back to them point there", () => {
  const skills = readdirSync(join(ROOT, "skills"))
  for (const line of ["1. Generate the spec\n2. Generate the spec + AI review", "1. Generate again\n2. Generate again + AI review\n3. Go on without answers"]) {
    assert.equal(choices.split(line).length, 2, line)
    assert.deepEqual(skills.filter((name) => skill(name).includes(line)), [])
  }
  assert.deepEqual(skills.filter((name) => skill(name).includes('"Choices" in [the hand-off rules]')).sort(), ["ask-product-pipeline", "spec-ai-review", "spec-driven-development", "spec-generate", "writing-plans"])
  assert.match(choices, /No other step offers choices for several steps/)
})

test("nothing runs that the PM did not choose, and not in a round of changes", () => {
  assert.match(choices, /[Nn]othing runs that the PM did not choose/)
  assert.match(choices, /[Ii]n a round of changes there are no choices/)
})

test("after the last module a number is also the agreement, ok alone starts nothing", () => {
  const text = skill("spec-driven-development")
  assert.match(text, /number is also the PM's agreement to the last module/)
  assert.match(text, /[Aa]greement without a number confirms the module and starts nothing[^\n]*choices again/)
})

test("with the AI review chosen, spec generation goes on with it, also with an open question", () => {
  const text = section(skill("spec-generate"), "Step 6: Hand off")
  assert.match(text, /chose the AI review too[^\n]*`spec-ai-review`[^\n]*same turn[^\n]*also when the spec has open questions/)
  assert.match(section(skill("spec-ai-review"), "Step 7: Hand off"), /open questions of the module files[^\n]*generation/)
})

test("a spec that cannot be generated stops the run and says why", () => {
  assert.match(section(skill("spec-generate"), "Step 6: Hand off"), /cannot be generated[^\n]*no AI review[^\n]*why/)
})

test("a spec generated again after a review goes to the approval", () => {
  assert.match(section(skill("spec-generate"), "Step 6: Hand off"), /earlier `spec reviewed` line[^\n]*approval/)
})

test("questions are Q1, Q2; a bare number is a choice", () => {
  assert.match(section(skill("spec-ai-review"), "Step 7: Hand off"), /Q1, Q2/)
  assert.match(answer, /bare number is always a choice, never the answer to a question/)
})

test("the questions and their Q numbers are saved, so that a new session knows them", () => {
  assert.match(section(skill("spec-ai-review"), "Step 6: Summary"), /every open question for the PM[^\n]*Q1, Q2[^\n]*generation/)
  assert.match(answer, /`review\/summary\.md` says which question is Q1/)
  assert.match(skill("ask-product-pipeline"), /^\| 6 \|.*`review\/summary\.md`/m)
})

test("ok approves a spec generated again, but with an open question the choices come", () => {
  assert.match(answer, /"ok" alone approves nothing while answers are due or were saved since the last generation/)
  assert.match(answer, /generated again without an open question, "ok" gives the approval/)
})

test("answers are checked before any module file changes, then saved, then the chosen steps run", () => {
  const places = ["Check the answers against the module files, the docs tree and the constitution", "before any file changes", "module session first", "**Save:**", "**With a number:**"].map((part) => answer.indexOf(part))
  assert.ok(places.every((place) => place >= 0), places.join(" "))
  assert.deepEqual(places, places.toSorted((a, b) => a - b))
  assert.match(answer, /number already given holds/)
})

test("answers without a number are saved and the choices come again, without an approval", () => {
  assert.match(answer, /\*\*Without a number:\*\*[^\n]*`<date> answers saved, spec not generated again`[^\n]*choices again[^\n]*not up for approval/)
})

test("an unanswered question stays open and does not hold up the run", () => {
  assert.match(answer, /does not answer stays an open question and does not hold up the run/)
})

test("a clean review names the approval, and in one line a veto or a wish with a number", () => {
  assert.match(section(skill("spec-ai-review"), "Step 7: Hand off"), /Without questions[^\n]*approval[^\n]*one line[^\n]*veto or a wish[^\n]*1 or 2/)
})

test("an earlier review is kept", () => {
  assert.match(skill("spec-ai-review"), /earlier AI review[^\n]*`review\/version-<n>\/`/)
})

test("ok starts the one next step, gives a due approval, and neither releases nor picks between two ways", () => {
  assert.match(ok, /only one step can follow[^\n]*starts it/)
  assert.match(ok, /approval is due[^\n]*gives that approval/)
  assert.match(ok, /never starts `close-feature`/)
  assert.match(ok, /[Aa]fter the approved spec[^\n]*ask which way/)
  assert.match(ok, /choices are due[^\n]*starts nothing[^\n]*show them again/)
  assert.match(ok, /What the build asks before it starts stays/)
})

test("the plan step does not take saved answers for an approval", () => {
  assert.match(skill("writing-plans"), /^1\. [^\n]*`answers saved, spec not generated again`[^\n]*not up for approval[^\n]*stop/m)
})
