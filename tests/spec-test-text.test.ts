import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { frontmatter } from "./lib/frontmatter.ts"
import { featureState } from "../scripts/open-features.ts"

const read = (path: string): string => readFileSync(join(import.meta.dirname, "..", path), "utf8")
const section = (text: string, title: string): string => text.split(new RegExp(`\\n##+ ${title}\\n`))[1]?.split(/\n## /)[0] ?? ""

test("a checked build is a state of its own", () => {
  assert.equal(featureState("2026-12-29 build checked, 2 points open, 1 with the devs"), "Build, build checked")
})

describe("spec-test", () => {
  const text = read("skills/spec-test/SKILL.md")
  const build = section(text, "The build of a dev team")

  test("the PM and the AI can start it, but only for the PM's words", () => {
    assert.equal(frontmatter(text)["disable-model-invocation"], undefined)
    assert.match(text, /[Oo]nly when the PM asks/)
    assert.match(text, /PM's start is the yes to reading the code/)
  })

  test("alone it asks what to check, and names what it could be about", () => assert.match(text, /[Nn]othing named[^\n]*ask[^\n]*open features/))

  test("code or tests that are missing", () => {
    assert.match(build, /not in the workspace[^\n]*`\/setup`[^\n]*[Ss]top/)
    assert.match(build, /No `tests\.md`[^\n]*"Step 5: The tests" in \[/)
  })

  test("goes from the copy of the code to the progress line, in this order", () => {
    const order = ["spec-check.ts code", "check-costs.ts start", "spec-check.ts todo", "Giving verdicts", "spec-check.ts save", "spec-check.ts open", "check-costs.ts end", "Remove the copies", "What the PM reads", "build checked, <n> points open, <m> with the devs"].map((part) => build.indexOf(part))
    assert.ok(order.every((place, index) => place > (order[index - 1] ?? -1)), order.join())
  })

  test("a branch or a part that isn't there, or holds nothing of the feature, ends it", () => {
    assert.match(build, /branch[^\n]*not there[^\n]*what there is[^\n]*stop/i)
    assert.match(build, /nothing of the feature[^\n]*one line[^\n]*right one/)
  })

  test("a part, or everything again", () => {
    assert.match(build, /`--only/)
    assert.match(build, /`--all`/)
  })
})

describe("the agent that gives verdicts", () => {
  const text = read("agents/spec-checker.md")

  test("only reads", () => {
    const { model, tools } = frontmatter(text)
    assert.deepEqual([model, tools], ["sonnet", "Read, Grep, Glob"])
  })

  test("knows every verdict and needs a place for it", () => {
    for (const verdict of ["as expected", "deviation", "partly", "not built", "spec unclear", "can't be told from the code"]) assert.ok(text.includes(`\`${verdict}\``), verdict)
    assert.match(text, /place in the code/)
    assert.match(text, /where you searched/)
  })

  test("takes the expected result only from the tests", () => {
    assert.match(text, /expected result comes only from the test/)
    assert.match(text, /[Ss]tricter[^\n]*`deviation`/)
    assert.match(text, /[Mm]ore than the spec/)
    assert.match(text, /"done" is no proof/)
    assert.match(text, /\(unclear\)[^\n]*what the code does/)
  })
})

describe("the rules of the check", () => {
  const text = read("references/spec-check.md")

  test("one checker per capability, four at a time, and none gets more than it needs", () => {
    const verdicts = section(text, "Giving verdicts")
    assert.match(verdicts, /one `spec-checker` for each capability[^\n]*four/i)
    assert.match(verdicts, /nothing else/)
    assert.match(verdicts, /[Nn]o other AI can be started[^\n]*yourself[^\n]*say so/)
  })

  test("the PM reads gaps and questions in plain words, without a place in the code", () => {
    const reads = section(text, "What the PM reads")
    for (const words of [/which state was checked/, /[Ii]n one line/, /numbered/, /by hand/, /closed since/, /what it means for a user/, /only when the PM asks/]) assert.match(reads, words)
  })

  test("the PM decides all points in one message", () => {
    const decides = section(text, "The PM decides")
    for (const words of [/"1 2 spec, 3 build"/, /"ok"[^\n]*every suggestion/, /"4 is built by now"[^\n]*overruled/, /ready to copy/, /"Inside the solo build" in \[/, /module file/, /progress line again/]) assert.match(decides, words)
  })

  test("names where the check comes from", () => assert.match(text, /\(Adapted from spec-kit `converge`/))
})

test("the check of a build leaves its files in the feature folder", () => assert.match(read("references/hand-off.md"), /`tests\.md`[^\n]*`checks\/`|`checks\/`[^\n]*`tests\.md`/))
