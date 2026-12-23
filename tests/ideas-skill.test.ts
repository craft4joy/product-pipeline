import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"
import { frontmatter } from "./lib/frontmatter.ts"

const read = (path: string): string => readFileSync(join(import.meta.dirname, "..", path), "utf8")
const skill = read("skills/ideas/SKILL.md")
const backlog = read("references/idea-backlog.md")
const section = (text: string, title: string): string => text.split(`\n## ${title}\n`)[1]?.split("\n## ")[0] ?? ""
const note = section(backlog, "Note an idea")
const triage = section(skill, "Triage")
const overview = section(skill, "Show")

test("noting asks nothing, answers in one line with ID and title, and goes on", () => {
  assert.match(note, /Ask nothing/)
  assert.ok(note.includes("`Noted: I-13 <title>`"))
  assert.match(note, /go on with the interrupted work/)
  assert.ok(note.indexOf("scripts/ideas.ts next") > 0)
})

test("the PM's words stay, what the AI adds is marked, a clearly unrelated idea names no feature", () => {
  assert.match(note, /PM's words unchanged/)
  assert.match(note, /"Added by the AI"/)
  assert.match(note, /the session's feature, unless the idea clearly has nothing to do with it/)
})

test("an idea without text is asked for", () => {
  assert.match(note, /No text: ask what the idea is, and create nothing/)
})

test("the AI notes an idea only after the PM says so, and a solution in it is a hint", () => {
  assert.match(backlog, /Only the PM makes an idea[^\n]*only after the PM says so/)
  assert.match(backlog, /solution[^\n]*hint[^\n]*never a decision/)
})

test("an ID that is not in the backlog is a question, and a bare number is an idea only in this skill", () => {
  assert.match(section(backlog, "IDs"), /not in the backlog: say so and ask, and change nothing for it/)
  assert.match(section(backlog, "IDs"), /takes a feature ID, a bare number is a feature/)
  assert.match(skill, /bare number is the ID of an idea/)
})

test("triage writes nothing before the PM's answer and asks nothing about problem or solution", () => {
  assert.match(triage, /Write nothing before the PM's answer/)
  assert.match(triage, /no question about the problem or the solution/)
  assert.ok(triage.indexOf("Write nothing before") < triage.indexOf("--state triaged"))
})

test("triage compares by meaning with all other ideas and names the behaviour that covers one", () => {
  assert.match(triage, /with all other ideas, by meaning and not by wording/)
  assert.match(triage, /already in the product[^\n]*name of the behaviour/)
})

test("an answer counts only for the ideas it names; ok confirms all, rest ok the others", () => {
  assert.match(triage, /counts only for the ideas it names/)
  assert.match(triage, /"ok"[^\n]*whole table/)
  assert.match(triage, /"rest ok"[^\n]*all the others/)
  assert.match(triage, /says nothing about stays as it is/)
})

test("the table shows joins, deletions and links", () => {
  for (const word of ["joined into", "deleted", "linked to"]) assert.ok(triage.includes(word), word)
})

test("a product part is reused before a new one is made", () => {
  assert.match(triage, /[Pp]roduct part:[^\n]*backlog already uses[^\n]*capability of the docs tree[^\n]*new one only when none fits/)
})

test("overviews come from the script and are never saved", () => {
  assert.ok(overview.includes("scripts/ideas.ts list"))
  assert.match(overview, /[Nn]ever save/)
  assert.match(overview, /lines as they are/)
})

test("deleting on the PM's word needs no second question", () => {
  assert.match(section(skill, "Change or delete"), /is the yes[^\n]*no second question/)
})

test("the skill writes no progress line, works without setup, and Claude may load it", () => {
  assert.match(skill, /no progress line/)
  assert.doesNotMatch(skill, /hand-off\.md|tell the PM to run `\/setup`/)
  assert.equal(frontmatter(skill)["disable-model-invocation"], undefined)
})

test("in every step of a feature the PM can note an idea by saying so", () => {
  const along = section(read("references/hand-off.md"), "An idea along the way")
  assert.match(along, /\]\(idea-backlog\.md\)/)
  assert.match(along, /neither the progress file nor the next step/)
})
