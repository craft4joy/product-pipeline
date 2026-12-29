import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"
import { frontmatter } from "./lib/frontmatter.ts"

const read = (path: string): string => readFileSync(join(import.meta.dirname, "..", path), "utf8")
const skill = read("skills/backlog/SKILL.md")
const backlog = read("references/idea-backlog.md")
/** The nth section of this name: a skill begins with an overview of itself. */
const section = (text: string, title: string, nth = 1): string => text.split(`\n## ${title}\n`)[nth]?.split("\n## ")[0] ?? ""
const note = section(backlog, "Note an idea")
const triage = section(skill, "Triage")
const overview = section(skill, "Overview", 2)
const choice = section(skill, "Choose what comes next")
const move = section(skill, "Move an existing backlog")
const change = section(skill, "Change")

function inOrder(text: string, parts: string[]): void {
  const places = parts.map((part) => text.indexOf(part))
  assert.ok(places.every((place, at) => place >= 0 && (at === 0 || place > places[at - 1])), `${parts.join(" | ")}: ${places.join(" ")}`)
}

function ownTexts(folder = join(import.meta.dirname, "..")): string[] {
  const top = ["skills", "agents", "references", "guides"]
  const under = (dir: string): string[] => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? under(join(dir, name)) : name.endsWith(".md") ? [join(dir, name)] : []))
  return [join(folder, "README.md"), join(folder, ".claude-plugin", "marketplace.json"), ...top.flatMap((name) => under(join(folder, name === "guides" ? "docs/guides" : name)))]
}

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

test("triage sorts without a table and without a question, and asks nothing about problem or solution", () => {
  assert.match(triage, /no table to confirm, no question first/)
  assert.match(triage, /asks nothing about the problem or the solution/)
})

test("an initiative or objective that fits comes before a new one, and none is called miscellaneous", () => {
  assert.match(triage, /by the problem or wish behind the idea[^\n]*never by product part/)
  inOrder(triage, ["is there and fits", "None fits"])
  assert.match(triage, /Use an objective that is there when it fits/)
  assert.match(triage, /none for "miscellaneous"/)
})

test("triage leaves what the PM set, and the groups that are there", () => {
  assert.match(triage, /What the PM set\. The script keeps it/)
  assert.match(triage, /name, the objective and the borders of an initiative that is there/)
})

test("triage compares by meaning with all other ideas and names the behaviour that covers one", () => {
  assert.match(triage, /with all other ideas, by meaning and not by wording/)
  assert.match(triage, /already covers[^\n]*name of the behaviour/)
})

test("only the PM's words park an idea", () => {
  assert.match(triage, /Park only what waits by the PM's own words[^\n]*first customer/)
  assert.match(triage, /at most a suggestion/)
})

test("a suggestion waits for the PM's yes and does not come again by itself", () => {
  assert.match(triage, /numbered\. Each needs the PM's yes/)
  for (const kind of ["duplicate of", "covers", "to split", "to join", "to park"]) assert.ok(triage.includes(kind), kind)
  assert.match(triage, /does not come again by itself: `--not-again/)
})

test("the PM reads where each idea went, not its values", () => {
  assert.match(triage, /each sorted idea with ID and title and the initiative it went to/)
  assert.match(triage, /Size, priority, product part and kind stay out/)
  assert.match(triage, /Nothing was sorted: say nothing/)
})

test("ok to the suggestions means all of them, but never in the choice", () => {
  assert.match(triage, /"ok" means all of them, "1 yes, 2 no" only the first/)
  assert.match(triage, /In the choice, "ok" belongs to Next/)
  assert.match(choice, /"ok"\*\* takes the suggestion for Next with its whys, and nothing else/)
})

test("a product part is reused before a new one is made", () => {
  assert.match(triage, /[Pp]roduct part:[^\n]*backlog already uses[^\n]*capability of the docs tree[^\n]*new one only when none fits/)
})

test("the overview triages first, comes from the script and is never saved", () => {
  inOrder(overview, ["Triage the `new` ideas", "<script> overview"])
  assert.match(skill, /goes into your message as it is[^\n]*Never save it/)
})

test("the choice comes only when asked for, in one message in a fixed order", () => {
  assert.match(choice, /^\nOnly when the PM asks for it/)
  inOrder(choice, ["What triage sorted", "What the script printed", "numbered suggestions of triage", "Your suggestion for Next"])
})

test("the suggestion compares, names three to five into an empty Next, and one as the first", () => {
  for (const words of [/No scores/, /three to five, or fewer/, /five at most/, /Recommend one as the first, and say why it comes before the second/]) assert.match(choice, words)
})

test("without an answer Next stays, and after it the next step is a feature from the first initiative", () => {
  assert.match(choice, /No answer on Next:\*\* it stays as it is/)
  assert.match(choice, /`\/interview-me in4`/)
})

test("an existing backlog is moved over after the PM's ok, once, and starts in Later", () => {
  assert.match(move, /how many ideas there are, that it takes a while, and that "ok" starts it\. Then wait/)
  inOrder(move, ["The offer", "read **every** idea's file", "Draft all objectives and initiatives"])
  assert.match(move, /Everything starts in Later\. Park, join and delete nothing/)
  assert.match(move, /priority, which now counts within the initiative/)
  assert.match(move, /nothing has to be confirmed/)
  assert.match(move, /<script> ungroup/)
})

test("a sixth in Next is a question, and only the PM decides on Next", () => {
  assert.match(change, /sixth in Next:\*\* ask which one goes to Later, and change nothing before the answer/)
  assert.match(change, /Only the PM decides\*\* what is in Next/)
})

test("what the PM changes is marked as the PM's", () => {
  assert.match(change, /add `--by-pm`[^\n]*no later triage undoes it/)
})

test("every command the texts name is one of the script, and each has its options", () => {
  const usage = spawnSync(process.execPath, [join(import.meta.dirname, "..", "scripts", "ideas.ts")], { encoding: "utf8" }).stderr
  const commands = [...usage.matchAll(/^ {2}([a-z]+) <workspace>/gm)].map((match) => match[1])
  assert.ok(commands.length > 15, commands.join())
  const named = [...`${skill}\n${backlog}`.matchAll(/`(?:<script>|…|node <plugin>\/scripts\/ideas\.ts) ([a-z]+)/g)].map((match) => match[1])
  assert.ok(named.length > 15)
  assert.deepEqual(named.filter((command) => !commands.includes(command)), [])
  for (const option of new Set([...`${skill}\n${backlog}`.matchAll(/`[^`\n]*?(--[a-z-]+)/g)].map((match) => match[1]))) assert.ok(usage.includes(option), option)
})

test("no text of the plugin names the skill by its old name", () => {
  for (const file of ownTexts()) assert.doesNotMatch(readFileSync(file, "utf8"), /`\/?ideas`|"\/ideas|skills\/ideas|\/ideas (?:triage|overview)/, file)
})

test("deleting on the PM's word needs no second question", () => {
  assert.match(change, /is the yes[^\n]*no second question/)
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
