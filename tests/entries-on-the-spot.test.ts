import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const read = (path: string): string => (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), "utf8") : "")
const skill = (name: string): string => read(`skills/${name}/SKILL.md`)
const entries = read("references/entries-on-the-spot.md")
const section = (title: string, text = entries): string => text.split(`\n## ${title}\n`)[1]?.split("\n## ")[0] ?? ""

test("exactly the steps in which the PM talks about a feature carry the line", () => {
  const line = "**Constitution:** when the PM says something general about the product or how it is made, follow [entries on the spot](../../references/entries-on-the-spot.md)."
  const steps = ["brainstorming", "close-feature", "finishing-a-development-branch", "idea-refine", "interview-me", "spec-ai-review", "spec-driven-development", "spec-generate", "spec-test", "writing-plans"]
  assert.deepEqual(readdirSync(join(ROOT, "skills")).filter((name) => skill(name).includes(line)).sort(), steps)
})

test("the PM may say rule, the AI does not", () => {
  assert.match(entries, /"make this a rule"[^\n]*uncorrected/)
  assert.doesNotMatch(entries.replaceAll(/"(?:rule|make this a rule)"/g, "").replaceAll(/domain rules/g, ""), /\brules?\b/i)
})

test("the question shows part, name, statement and the PM's words, and the step goes on", () => {
  assert.match(section("When to ask"), /next message[^\n]*step goes on/)
  assert.match(section("The question"), /constitution part, its name, its statement and what the PM said/)
})

test("the reach is asked only with a global constitution, with a suggestion, and one yes takes both", () => {
  const question = section("The question")
  assert.match(question, /Only with a global constitution[^\n]*reach[^\n]*suggestion/)
  assert.match(question, /`global-constitution:` in `pipeline\.yaml` names a repo/)
  assert.match(question, /yes takes [^\n]*constitution part and reach/)
  assert.match(question, /all products[^\n]*names no product, feature or behaviour/)
})

test("an unclear reach is a decision of the feature, without a question", () => {
  assert.match(section("When to ask"), /not clear whether it reaches beyond the feature: a decision of this feature, without a question/)
  assert.match(section("When to ask"), /"checking git before an idea is deleted is overkill"/)
})

test("every constitution part can get an entry, but not how the PM wants to be spoken to", () => {
  const when = section("When to ask")
  assert.match(when, /coding standard/)
  assert.match(when, /design system/)
  assert.match(when, /"write shorter messages to me"[^\n]*no entry, and no question/)
  assert.match(when, /same form in `REJECTED\.md`/)
  assert.match(section("The PM asks for an entry"), /cannot become an entry, or already is one: say so in one line, with why/)
})

test("next to another question an ok, a plain yes or a number does not save the entry, and the AI says so", () => {
  assert.match(section("The answer"), /"ok", a plain "yes" or a number answers only the other question[^\n]*one line that the entry was not saved/)
  assert.match(section("The PM's \"ok\"", read("references/hand-off.md")), /question about a constitution entry[^\n]*not answered by it/)
})

test("the only question: ok or yes saves it; you decide never does", () => {
  assert.match(section("The answer"), /entry is the only question: "ok" or "yes" confirms it/)
  assert.match(section("The answer"), /"You decide" confirms no entry/)
})

test("no answer saves nothing and is not asked again in this session; a no is a rejected candidate", () => {
  assert.match(section("The answer"), /No answer: save nothing[^\n]*not ask about it again in this session/)
  assert.match(section("The answer"), /A no: a line in [^\n]*`constitution\/product\/REJECTED\.md`/)
})

test("an entry is compared across all parts with its own level, and a contradiction is shown before anything is written", () => {
  const contradiction = section("A contradiction")
  assert.match(contradiction, /every constitution part/)
  assert.match(contradiction, /both texts[^\n]*before anything is written/)
  assert.match(contradiction, /level it is meant for[^\n]*replaces the old entry, rewords one of them, or drops the new one/)
})

test("other open features are compared from their folders, and a pair the PM keeps is noted", () => {
  const contradiction = section("A contradiction")
  assert.match(contradiction, /other open feature[^\n]*`features\/open\/F-<n>\/constitution\/`/)
  assert.match(contradiction, /feature-constitution\.ts kept <feature folder> '<name>' <other feature ID> '<other name>'/)
})

test("an entry that overrules a global one shows both texts once and carries the line", () => {
  assert.match(section("A contradiction"), /more general level[^\n]*once[^\n]*`Overrules: <name>`/)
})

test("decisions of this feature against the new entry are named in the message of the confirmation", () => {
  assert.match(section("After the yes"), /same message[^\n]*change it or keep it as an exception/)
  assert.match(section("After the yes"), /behaviours the product already has are not looked up/)
})

test("a kept decision is saved as an exception, and the spec carries it", () => {
  assert.ok(section("After the yes").includes("` · Exception: <entry name>: <why>`"))
  assert.match(skill("spec-driven-development"), /` · Exception: <entry name>: <why>`/)
  assert.match(skill("spec-generate"), /decision that ends with `Exception: <entry name>: <why>` gives its behaviour this `Exception:` line/)
})

test("an entry the feature replaced is not named in the spec any more", () => {
  assert.match(skill("spec-generate"), /names an entry the feature replaced or removed[^\n]*new one where it still applies[^\n]*`Removes:`/)
})

test("bringing forward is offered once, in one line, and only a yes that names it pushes", () => {
  const forward = section("Bringing it forward")
  assert.match(forward, /one line/)
  assert.match(forward, /does not depend on this feature, or [^\n]*for all products/)
  assert.match(forward, /not offered again for this entry/)
  assert.match(forward, /yes that names it[^\n]*"ok"[^\n]*pushes nothing/)
  assert.match(forward, /"take this into the product now"[^\n]*yes to the push and the merge request/)
})

test("make this global moves an entry of the product up; without a global constitution setup is named", () => {
  const asked = section("The PM asks for an entry")
  assert.match(asked, /"make this global"[^\n]*removed in `constitution\/product\/`[^\n]*added in `constitution\/global\/`/)
  assert.match(asked, /without its feature, its behaviours and its exceptions/)
  assert.match(asked, /none is connected[^\n]*`\/setup`[^\n]*this product/)
})

test("a spec template is shown whole before the yes, with the sections the generation adds", () => {
  assert.match(section("The PM asks for an entry"), /spec template[^\n]*whole[^\n]*before the yes/i)
  assert.match(section("The PM asks for an entry"), /four sections[^\n]*spec generation adds it at the end/)
})

test("a workflow entry gets a moment, never one that changes a repo after the merge", () => {
  assert.match(section("The question"), /workflow entry[^\n]*moment[^\n]*nearest/i)
  assert.match(section("The question"), /after the merge[^\n]*`Before the push`/i)
})

test("the folder of an export leads to the import", () => {
  assert.match(section("The PM asks for an entry"), /folder of a design system[^\n]*\(design-import\.md\)/)
})

test("the running build asks nothing about entries; what waits comes with the choices", () => {
  const build = read("references/solo-build.md")
  const waits = section("While a build or a round of changes runs")
  for (const line of ['`Entry waits: ask — "<the PM\'s words>"`', "`Entry waits: compare — <entry name>`", "`Entry waits: done`"]) assert.ok(waits.includes(line), line)
  assert.match(waits, /after the last `Entry waits: done`/)
  assert.match(section("The build file", build), /`Entry waits: ask — "<the PM's words>"`/)
  assert.match(section("During the build", build), /general about the product[^\n]*ask nothing[^\n]*entries-on-the-spot\.md/)
  assert.match(skill("finishing-a-development-branch").split("## Step 4")[1].split("## Step 5")[0], /`Entry waits:`[^\n]*entries-on-the-spot\.md/)
  assert.match(read("references/changes-after-the-build.md"), /Between the yes and the choices[^\n]*entries-on-the-spot\.md/)
})

test("an entry the PM asks for during a build is shown at once, only a general statement waits", () => {
  const during = section("During the build", read("references/solo-build.md"))
  assert.match(during, /general about the product[^\n]*ask nothing about it before the choices/)
  assert.match(during, /asks for an entry: show it and save it after the yes/)
  assert.match(section("While a build or a round of changes runs"), /asks for an entry: show it and save it after the yes/)
})

test("outside a feature the AI offers an idea instead of an entry", () => {
  assert.match(entries, /Outside a feature[^\n]*note it as an idea/)
})
