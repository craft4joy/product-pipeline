import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
// @ts-ignore plain ESM harness
import { TIERS, SMALLEST_TIER, parseCase, loadCases, emptyProfileCases, runCase, costReport, parseVerdict, bareNameProblems } from "./evals/harness.mjs"

const root = join(import.meta.dirname, "..")
const names: string[] = JSON.parse(readFileSync(join(root, "skills", "index.json"), "utf8")).skills.map((s: any) => s.name)

describe("eval harness", () => {
  test("targets are the Haiku and Sonnet tiers, named by tier, no version", () => {
    assert.deepEqual(Object.keys(TIERS), ["haiku", "sonnet"])
    assert.equal(SMALLEST_TIER, "haiku")
    for (const v of Object.values(TIERS) as string[]) assert.doesNotMatch(v, /\d/)
  })

  test("case files parse: prompt, expected behaviour, it's working if", () => {
    const cases = loadCases(join(root, "tests", "evals", "cases", "cross-skill"))
    assert.ok(cases.length >= 3)
    for (const c of cases) assert.ok(c.prompt && c.expected && c.workingIf.length)
  })

  test("code-review has its own eval cases, each naming the skill", () => {
    const cases = loadCases(join(root, "tests", "evals", "cases", "code-review"))
    assert.ok(cases.length >= 3)
    for (const c of cases) assert.equal(c.skill, "code-review")
  })

  test("user-docs case files parse", () => {
    const cases = loadCases(join(root, "tests", "evals", "cases", "user-docs"))
    assert.ok(cases.length >= 4)
    for (const c of cases) assert.equal(c.skill, "user-docs")
  })

  test("a case missing a section is rejected", () => {
    assert.throws(() => parseCase("# t\n\n## Prompt\n\nx\n"), /Expected behaviour/)
  })

  test("one empty-profile case per skill", () => {
    const cases = emptyProfileCases(names)
    assert.equal(cases.length, names.length)
    assert.ok(cases.every((c: any) => c.workingIf.length > 0))
  })

  test("every skill called by name is an installed skill", () => {
    assert.deepEqual(bareNameProblems(join(root, "skills"), names), [])
  })

  test("runCase and cost report with a fake host", () => {
    const c = emptyProfileCases(["grilling"])[0]
    const call = (tier: string, p: string) =>
      p.startsWith("You grade") ? { text: '{"pass": true, "failed": []}', costUsd: 0.01, tokens: 10 } : { text: "ok", costUsd: 0.02, tokens: 20 }
    const r = runCase(c, "haiku", call)
    assert.equal(r.pass, true)
    assert.equal(r.tier, "haiku")
    const rep = costReport([r])
    assert.match(rep, /haiku: 1\/1 passed, cost \$0\.0300, 30 tokens/)
    assert.match(rep, /no cap/)
  })

  test("a garbled verdict fails closed", () => {
    assert.equal(parseVerdict("no json").pass, false)
  })
})

describe("per-skill eval cases: diagnosing-bugs", () => {
  test("cases parse and carry the skill name", () => {
    const cases = loadCases(join(root, "tests", "evals", "cases", "diagnosing-bugs"))
    assert.ok(cases.length >= 4)
    for (const c of cases) { assert.equal(c.skill, "diagnosing-bugs"); assert.ok(c.workingIf.length) }
  })
})
