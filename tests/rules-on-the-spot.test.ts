import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const read = (path: string): string => (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), "utf8") : "")
const skill = (name: string): string => read(`skills/${name}/SKILL.md`)
const rules = read("references/rules-on-the-spot.md")
const section = (title: string, text = rules): string => text.split(`\n## ${title}\n`)[1]?.split("\n## ")[0] ?? ""

test("exactly the steps in which the PM talks about a feature carry the line", () => {
  const line = "**Rules:** when the PM says something general about the product, follow [rules on the spot](../../references/rules-on-the-spot.md)."
  const steps = ["brainstorming", "close-feature", "finishing-a-development-branch", "idea-refine", "interview-me", "spec-ai-review", "spec-driven-development", "spec-generate", "writing-plans"]
  assert.deepEqual(readdirSync(join(ROOT, "skills")).filter((name) => skill(name).includes(line)).sort(), steps)
})

test("the question shows name, statement and the PM's words, and the step goes on", () => {
  assert.match(section("When to ask"), /next message[^\n]*its name, its statement and what the PM said[^\n]*step goes on/)
})

test("an unclear reach is a decision of the feature, without a question", () => {
  assert.match(section("When to ask"), /not clear whether it reaches beyond the feature: a decision of this feature, without a question/)
  assert.match(section("When to ask"), /"checking git before an idea is deleted is overkill"/)
})

test("only what shapes the product becomes a rule", () => {
  assert.match(section("When to ask"), /"write shorter messages to me"[^\n]*no rule, and no question/)
  assert.match(section("The PM asks for a rule"), /cannot become a rule, or already is one: say so in one line, with why/)
})

test("next to another question an ok, a plain yes or a number does not save the rule, and the AI says so", () => {
  const answer = section("The answer")
  assert.match(answer, /"ok", a plain "yes" or a number answers only the other question[^\n]*one line that the rule was not saved/)
  assert.match(section("The PM's \"ok\"", read("references/hand-off.md")), /question about a rule[^\n]*not answered by it/)
})

test("the only question: ok or yes saves it", () => {
  assert.match(section("The answer"), /rule is the only question: "ok" or "yes" confirms it/)
})

test("no answer saves nothing and is not asked again in this session; a no is a rejected candidate", () => {
  assert.match(section("The answer"), /No answer: save nothing[^\n]*not ask about it again in this session/)
  assert.match(section("The answer"), /A no: a line in the feature's `rules\/REJECTED\.md`/)
})

test("you decide never confirms a rule", () => {
  assert.match(section("The answer"), /"You decide" confirms no rule/)
})

test("a contradiction shows both rules in words before anything is written", () => {
  assert.match(section("A contradiction"), /both in words before anything is written/)
  assert.match(section("A contradiction"), /replaces the old rule, rewords one of them, or drops the new one/)
})

test("decisions of this feature against the new rule are named in the message of the confirmation", () => {
  assert.match(section("After the yes"), /same message[^\n]*change it or keep it as an exception/)
  assert.match(section("After the yes"), /Other open features and the behaviours the product already has are not looked up/)
})

test("a kept decision is saved as an exception, and the spec carries it", () => {
  const ending = "` · Exception: <rule name>: <why>`"
  assert.ok(section("After the yes").includes(ending))
  assert.ok(skill("spec-driven-development").includes(ending))
  assert.match(skill("spec-generate"), /decision that ends with `Exception: <rule name>: <why>` gives its behaviour this `Exception:` line/)
})

test("a rule the feature replaced is not named in the spec any more", () => {
  assert.match(skill("spec-generate"), /names a rule the feature replaced or removed[^\n]*new one where it still applies[^\n]*`Removes:`/)
})

test("the running build asks nothing about rules; what waits comes with the choices", () => {
  const build = read("references/solo-build.md")
  for (const line of ['`Rule waits: ask — "<the PM\'s words>"`', "`Rule waits: compare — <rule name>`", "`Rule waits: done`"]) assert.ok(section("The build file", build).includes(line), line)
  assert.match(section("During the build", build), /general about the product: ask nothing[^\n]*rules-on-the-spot\.md/)
  assert.match(section("While a build or a round of changes runs"), /after the last `Rule waits: done`/)
  assert.match(skill("finishing-a-development-branch").split("## Step 4")[1].split("## Step 5")[0], /`Rule waits:`/)
  assert.match(read("references/changes-after-the-build.md"), /Between the yes and the choices[^\n]*rules-on-the-spot\.md/)
})

test("a rule the PM asks for during a build is shown at once, only a general statement waits", () => {
  const during = section("During the build", read("references/solo-build.md"))
  assert.match(during, /general about the product: [^\n]*ask nothing about it before the choices/)
  assert.match(during, /asks for a rule: show it and save it after the yes/)
  assert.doesNotMatch(during, /or asks for a rule: follow/)
})

test("outside a feature the AI offers an idea instead of a rule", () => {
  assert.match(rules, /Outside a feature[^\n]*note it as an idea/)
})
