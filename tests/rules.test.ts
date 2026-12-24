import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { ruleProblems } from "./lib/rules.ts"

const RULE = readFileSync(join(import.meta.dirname, "fixtures", "rules", "folder-is-the-source.md"), "utf8")

describe("rules format", () => {
  test("the sample rule has no format problems", () => {
    assert.deepEqual(ruleProblems("folder-is-the-source.md", RULE), [])
  })

  test("a rule that generalises fewer than two behaviours is reported", () => {
    const rule = RULE.replace("- One folder per feature (FOLD-1): the PM finds everything about a feature in one place\n", "")

    assert.deepEqual(ruleProblems("r.md", rule), ["r.md: a rule generalises at least two behaviours, found 1"])
  })

  test("a generalised behaviour given by ID alone is reported", () => {
    const rule = RULE.replace("- Generate from the folder (SPEC-1): the broad picture", "- SPEC-1: the broad picture")

    assert.deepEqual(ruleProblems("r.md", rule), ["r.md: name each behaviour, as '<name> (<ID>)': - SPEC-1: the broad picture got lost when it lived only in the chat"])
  })

  test("a rule without a statement is reported", () => {
    const rule = RULE.replace("Every step reads its inputs from the feature folder, never from the chat.\n", "")

    assert.deepEqual(ruleProblems("r.md", rule), ["r.md: the rule's statement is missing under its heading"])
  })

  const SPOT = "# Keep it simple\n\nThe simpler one is taken.\n\n## Comes from\n\n- \"just overkill\" (F-1)\n\n## Generalises\n\n- None\n\n## Exceptions\n\n- None\n"

  test("a rule with where it comes from needs no behaviour", () => {
    assert.deepEqual(ruleProblems("r.md", SPOT), [])
  })

  test("a rule without both is reported as before", () => {
    assert.deepEqual(ruleProblems("r.md", SPOT.replace(/## Comes from[\s\S]*?(?=## G)/, "")), ["r.md: a rule generalises at least two behaviours, found 0"])
    assert.deepEqual(ruleProblems("r.md", SPOT.replace(/- "just.*\n/, "")), ["r.md: a rule generalises at least two behaviours, found 0"])
  })
})

describe("the product's own rules", () => {
  const RULES = join(import.meta.dirname, "..", "docs", "rules")
  const read = (file: string) => readFileSync(join(RULES, file), "utf8")

  test("each rule in docs/rules has no format problem", () => {
    const files = readdirSync(RULES).filter((file) => file.endsWith(".md") && file !== "REJECTED.md")
    assert.ok(files.length > 0)
    assert.deepEqual(files.flatMap((file) => ruleProblems(file, read(file))), [])
  })

  test("the rule Keep it simple wherever possible stands as the PM confirmed it", () => {
    const statement = "The product gets no extra checks, warnings or safeguards for small risks, and no parts for rare cases. When two solutions solve the problem, the simpler one is taken."
    assert.ok(read("keep-it-simple-wherever-possible.md").startsWith(`# Keep it simple wherever possible\n\n${statement}\n\n## Comes from\n`))
  })

  test("the rule on what the PM is asked has its new statement and three exceptions", () => {
    const rule = read("the-pm-is-asked-only-what-only-the-pm-can-answer.md")
    assert.ok(rule.includes("\n\nWhat is known, what is minor, and what has one clearly best answer is settled without a question, and shown so the PM can correct it.\n\n"))
    const exceptions = rule.split("## Exceptions\n\n")[1].trim().split("\n")
    assert.equal(exceptions.length, 3)
    assert.match(exceptions[0], /\(SOLO-20\)/)
    assert.match(exceptions[1], /^- Where the four kinds hold \(KNOW-25\): .*what the PM wants in the interview or in the problem part of `brainstorming`/)
    assert.match(exceptions[2], /^- Where the four kinds hold \(KNOW-25\): .*the choice of the direction/)
  })
})
