import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { frontmatter } from "./lib/frontmatter.ts"

const read = (path: string): string => readFileSync(join(import.meta.dirname, "..", path), "utf8")
const section = (text: string, title: string): string => text.split(new RegExp(`\\n##+ ${title}\\n`))[1]?.split(/\n##+ /)[0] ?? ""

describe("the test engineer", () => {
  const text = read("agents/test-engineer.md")

  test("writes one file, on a model that can judge", () => {
    const { model, tools } = frontmatter(text)
    assert.deepEqual([model, tools], ["sonnet", "Read, Grep, Glob, Write"])
    assert.match(text, /only the files named to you/)
    assert.match(text, /only the draft/)
  })

  test("never sees the plan, the code, the module files or the session", () => {
    assert.match(text, /plan, the code, the module files or the session/)
  })

  test("reports four kinds of findings, also next to a test it wrote, and no technical edge case", () => {
    const kinds = [...section(text, "What you report").matchAll(/^\d\. \*\*(.+?)\*\*/gm)].map((match) => match[1])
    assert.equal(kinds.length, 4, kinds.join())
    for (const words of [/vague, untestable, or test two things at once/, /empty input, wrong input, duplicates/, /breaks? a behaviour the tree keeps unchanged/, /constitution entry/, /also when you wrote a test/, /[Tt]echnical edge cases[^\n]*do not report/]) assert.match(text, words)
  })

  test("never guesses a result", () => assert.match(text, /[Nn]ever guess[^\n]*suggested wording|suggested wording[^\n]*never guess/))
})

describe("the spec generation writes the tests", () => {
  const text = read("skills/spec-generate/SKILL.md")
  const step = section(text, "Step 5: The tests")
  const handOff = section(text, "Step 6: Hand off")

  test("after the check of the spec and before anything is shown", () => {
    const places = ["### Step 4: Check", "### Step 5: The tests", "### Step 6: Hand off"].map((heading) => text.indexOf(heading))
    assert.ok(places.every((place, index) => place > (places[index - 1] ?? 0)), places.join())
    const order = ["tests.ts due", "`test-engineer`", "tests.ts take", "piles", "tests.ts check"].map((part) => step.indexOf(part))
    assert.ok(order.every((place, index) => place > (order[index - 1] ?? -1)), order.join())
  })

  test("one round: the spec is generated again once, and only then shown", () => {
    assert.match(step, /once/)
    assert.match(step, /no second round/)
    assert.match(step, /"Step 3: Sort the findings into four piles" in \[[^\]]+\]\(\.\.\/spec-ai-review\/SKILL\.md\)/)
  })

  test("without another AI the session writes them itself and says so", () => assert.match(step, /[Nn]o other AI can be started[^\n]*yourself[^\n]*not independent/))

  test("a clarified existing behaviour becomes a changed behaviour, and the message says so", () => assert.match(step, /existing behaviour[^\n]*changed behaviour[^\n]*clarification/))

  test("the questions come with the spec, or with the AI review's message", () => {
    assert.match(handOff, /Q1, Q2/)
    assert.match(handOff, /the second choices/)
    assert.match(handOff, /chose the AI review too[^\n]*all questions together/)
  })

  test("after the approval a new finding stops nothing", () => {
    const inside = section(text, "Inside the solo build")
    assert.match(inside, /plan step[^\n]*asked before the plan is approved/)
    assert.match(inside, /`\(unclear\)`[^\n]*names it/)
  })

})

describe("going on without answers", () => {
  const choices = section(read("references/hand-off.md"), "Choices")
  const plan = read("skills/writing-plans/SKILL.md")

  test("is the third choice and approves the spec", () => {
    assert.ok(choices.includes("1. Generate again\n2. Generate again + AI review\n3. Go on without answers"))
    assert.match(choices, /3 approves the spec/)
    assert.match(choices, /answers together with 3[^\n]*generate[^\n]*again[^\n]*approved/i)
    assert.match(choices, / — ignored by the PM/)
  })

  test("the plan step asks every open question but the ignored ones, and makes a missing list first", () => {
    assert.match(section(plan, "Gaps in the Spec"), /every question under its "Open questions"[^\n]*except one marked `ignored by the PM`/)
    assert.match(plan, /`tests\.md`[^\n]*missing[^\n]*without a new approval/)
  })
})

test("the AI review starts two reviewers, and the cost of both steps is kept", () => {
  const review = read("skills/spec-ai-review/SKILL.md")
  const rows = [...section(review, "Step 2: Two reviewers in parallel, read-only").matchAll(/^\| `([\w-]+)` \|/gm)].map((match) => match[1])
  assert.deepEqual(rows, ["builder-check", "spec-reviewer"])
  assert.doesNotMatch(review, /\b[Tt]hree\b|test-engineer/)
  for (const text of [review, read("skills/spec-generate/SKILL.md")]) for (const command of ["check-costs.ts start", "check-costs.ts end"]) assert.ok(text.includes(command), command)
})

test("the constitution is read whole by the tests and the checks against the spec", () => {
  assert.match(read("references/domain.md"), /^\| Spec generation with its tests, AI review, the checks against the spec, [^|]*\| `all` \|$/m)
})
