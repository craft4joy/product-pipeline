import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { frontmatter } from "./lib/frontmatter.ts"

const read = (path: string): string => readFileSync(join(import.meta.dirname, "..", path), "utf8")
const section = (text: string, title: string): string => text.split(new RegExp(`\\n##+ ${title}\\n`))[1]?.split(/\n## /)[0] ?? ""
const inOrder = (text: string, parts: string[]) => {
  const places = parts.map((part) => text.indexOf(part))
  assert.ok(places.every((place, index) => place > (places[index - 1] ?? -1)), `${parts.join(" | ")}: ${places.join()}`)
}
const check = read("references/build-check.md")

describe("the check of the pipeline's own build", () => {
  test("goes from the skipped tests to the line in the build file, in this order", () => {
    inOrder(section(check, "The check"), ["check-costs.ts start", "tests.ts mark", "`functional-tester`", "spec-check.ts code", "tests.ts compare", "spec-check.ts todo", "three rounds", "check-costs.ts end", "`Spec check: done"])
  })

  test("a test that proves nothing is made again once, then gets a verdict", () => {
    const proof = check.match(/\*\*Proof[^]*?(?=\n\d\. )/)?.[0] ?? ""
    assert.match(proof, /has to fail/)
    assert.match(proof, /once[^\n]*verdict/)
    assert.match(proof, /must not work[^\n]*may pass[^\n]*allowed way/)
  })

  test("after a fix only the touched verdicts are given again, and all functional tests run", () => {
    assert.match(check, /all functional tests[^\n]*again/)
    assert.match(check, /--touched/)
  })

  test("the product that can't be started gets verdicts for all, and the message says so", () => assert.match(check, /can't be started[^\n]*verdict[^\n]*message/))
  test("a performance test that fails runs once more", () => assert.match(check, /performance test[^\n]*once more[^\n]*gap/))
  test("the build never changes what a test expects", () => {
    const wrong = section(check, "The build thinks a test is wrong")
    for (const words of [/against the spec[^\n]*`functional-tester`/, /fits the spec[^\n]*code changes/, /"decided by the build"[^\n]*`Ruling:`/]) assert.match(wrong, words)
  })
  test("a check that was cut off, and a waiting test", () => {
    assert.match(check, /[Cc]ut off[^\n]*no result yet/)
    assert.match(check, /idea[^\n]*waiting test[^\n]*runs/)
  })
  test("a gap of a functional test is saved like a verdict, so that all open points are in one place", () => assert.match(check, /functional test[^\n]*saved like a verdict/))
})

describe("the agent that makes tests runnable", () => {
  const agent = read("agents/functional-tester.md")

  test("writes and runs tests, and touches no code of the product", () => {
    const { model, tools } = frontmatter(agent)
    assert.deepEqual([model, tools], ["sonnet", "Read, Grep, Glob, Write, Edit, Bash"])
    assert.match(agent, /[Oo]nly test files/)
  })
  test("may add how to reach a result and never what comes out", () => assert.match(agent, /how to reach[^\n]*never[^\n]*(what (must )?comes? out|expected result)/))
  test("works from the outside, with the ID in front of the name", () => {
    assert.match(agent, /from the outside/)
    assert.match(agent, /starts with[^\n]*ID/)
  })
  test("is not the AI that built the code, unless no other can be started", () => assert.match(check, /never the AI that built[^\n]*[Nn]o other AI can be started[^\n]*message/))
})

describe("the places that call it", () => {
  const solo = read("references/solo-build.md")

  test("after the last task and before the last review, in both ways of building", () => {
    inOrder(solo, ["## The check against the spec", "## The last review"])
    assert.match(section(solo, "The check against the spec"), /\[[^\]]+\]\(build-check\.md\)/)
    inOrder(section(read("skills/executing-plans/SKILL.md"), "Final Review"), ['"The check against the spec" in', "package"])
    inOrder(read("skills/subagent-driven-development/references/final-review.md"), ['"The check against the spec" in', "review package"])
  })
  test("the builders get the tests with the spec", () => {
    for (const name of ["executing-plans", "subagent-driven-development"]) assert.match(read(`skills/${name}/SKILL.md`), /\*\*Input:\*\*[^\n]*`tests\.md`/)
    assert.match(solo, /`tests\.md`[^\n]*implementer/)
  })
  test("a fix of the last review that touched a verdict's place gets it checked again, and its gap goes to the PM", () => assert.match(section(solo, "The last review"), /--touched[^\n]*PM/))
  test("the build file has the lines", () => {
    for (const line of ["Spec check: round <n> — <k> gaps", "Spec check: done — <repo> at <commit>"]) assert.ok(solo.includes(line), line)
  })
  test("a wrong functional test is not the builder's to change", () => assert.match(section(solo, "Tests"), /functional test[^\n]*"The build thinks a test is wrong"/))
  test("tests from before are sorted first", () => assert.match(section(solo, "Tests"), /outside the buckets[^\n]*"A repo with tests from before"/))

  const finishing = read("skills/finishing-a-development-branch/SKILL.md")
  test("an open gap holds back `build done` and the menu", () => {
    const verify = section(finishing, "Step 1: Verify Tests")
    assert.match(verify, /open gap[^\n]*without the menu/)
    assert.match(verify, /\*\*If tests pass\*\*|\*\*If tests pass and no gap is open:\*\*[^\n]*`build done`/)
    assert.match(verify, /"1 is fine"[^\n]*out of the runs/)
  })
  test("the closing message says what a computer ran and what an AI judged", () => {
    const message = finishing.split("### The closing message")[1].split("\n## ")[0]
    for (const words of [/computer ran[^\n]*AI judged/, /numbered/, /decided itself|build decided/, /by hand/, /sorted into/]) assert.match(message, words)
  })

  test("a round checks only the changed and affected behaviours, and a finding of the test engineer stops nothing", () => {
    const changes = read("references/changes-after-the-build.md")
    assert.match(changes, /changed and affected behaviours[^\n]*\(build-check\.md\)/)
    assert.match(changes, /finding of the `test-engineer` stops nothing/)
  })

  test("the helper names an open gap of a build that has not ended", () => {
    const helper = read("skills/ask-product-pipeline/SKILL.md")
    assert.match(helper, /state 8[^\n]*`checks\/`[^\n]*spec-check\.ts open[^\n]*--look/i)
    assert.match(helper, /^\| 8 \|[^\n]*open gap/m)
  })
})
