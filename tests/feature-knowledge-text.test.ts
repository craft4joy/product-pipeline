import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

const read = (path: string): string => readFileSync(join(import.meta.dirname, "..", path), "utf8")
const section = (text: string, title: string): string => text.split(`\n## ${title}\n`)[1]?.split("\n## ")[0] ?? ""
const reference = () => read("references/feature-knowledge.md")
const domain = read("references/domain.md")
const modeling = read("skills/domain-modeling/SKILL.md")

test("each step reads the feature's own terms and rules, and there they count more", () => {
  const before = section(domain, "Before exploring, read these")
  assert.match(before, /feature's own `terms\.md` and `rules\/`[^\n]*feature folder/)
  assert.match(before, /both hold the same term or rule: the feature's counts/)
  assert.match(before, /`removed:`, `Removed\.` or `Replaced by:`[^\n]*no longer holds/)
})

test("a confirmed term goes into the feature folder at once, also without a docs home", () => {
  assert.match(section(domain, "Use the glossary's vocabulary"), /only after the PM confirms it, and then right away: into `terms\.md` in the feature folder/)
  assert.doesNotMatch(domain, /Without a docs home to hold it/)
  assert.match(modeling, /When the PM confirms a term, write it into the feature folder right there/)
  assert.doesNotMatch(modeling, /Without a docs home, say so/)
  assert.match(section(reference(), "Save"), /never collected for later/)
  assert.match(section(reference(), "Save"), /feature-knowledge\.ts note <feature folder> <normal folder>[^\n]*\n[^\n]*without a docs home[^\n]*leave/i)
})

test("no step writes a term or a rule into the normal folder; only onboarding does, and the PM commits", () => {
  assert.match(domain, /never into the normal folder of the repo/)
  assert.match(modeling, /onboarding[^\n]*`docs\/GLOSSARY\.md`/i)
  assert.match(read("skills/onboard-docs/SKILL.md"), /confirmed term goes straight into `docs\/GLOSSARY\.md`[^\n]*the PM commits both/)
})

test("outside a feature a term or a rule is not saved but offered as an idea", () => {
  assert.match(domain, /new, changed or removed term or rule needs a feature\. Outside one, say so and offer to note it as an idea/)
})

test("all three reviewers get the feature's terms and rules by full path", () => {
  const review = read("skills/spec-ai-review/SKILL.md")
  assert.match(review, /All three also get the feature's own `terms\.md` and each file in its `rules\/`, where they exist/)
  for (const agent of ["builder-check", "spec-reviewer", "test-engineer"])
    assert.match(read(`agents/${agent}.md`), /the feature's own terms and rules[^\n]*they count more than the product's/, agent)
})

test("on a conflict the AI joins both changes and asks only when they contradict each other", () => {
  const conflict = section(reference(), "Conflict")
  assert.match(conflict, /Join both changes in the feature folder/)
  assert.match(conflict, /--joined "<name>"/)
  assert.match(conflict, /contradict each other: ask the PM first[^\n]*nothing is written before the answer/)
})

test("only the build, a round of changes and the check write onto the branch", () => {
  assert.match(section(reference(), "Write onto the branch"), /Only the start of a build, a round of changes and the docs tree and rules check/)
})
