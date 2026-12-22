import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const SKILLS = readdirSync(join(ROOT, "skills"))
const skill = (name: string) => readFileSync(join(ROOT, "skills", name, "SKILL.md"), "utf8")
const skillsWith = (line: string) => SKILLS.filter((name) => skill(name).includes(line)).sort()

const TOUCH_THE_DOMAIN = ["brainstorming", "close-feature", "idea-refine", "interview-me", "onboard-docs", "spec-ai-review", "spec-driven-development", "spec-generate"]

describe("lines that several skills share", () => {
  test("exactly the steps that touch the domain carry the domain line", () => {
    const line =
      "Use the product glossary's terms, and respect the docs tree and the rules of the capabilities you're touching (see [the domain rules](../../references/domain.md))."

    assert.deepEqual(skillsWith(line), TOUCH_THE_DOMAIN)
  })

  test("exactly the steps that argue terms with the PM load domain-modeling", () => {
    const line = "**Terms:** load the `domain-modeling` skill now, and use it whenever you argue a term with the PM."

    assert.deepEqual(skillsWith(line), ["brainstorming", "idea-refine", "interview-me", "onboard-docs", "spec-driven-development"])
  })

  test("domain-modeling has no ADRs", () => {
    assert.doesNotMatch(skill("domain-modeling"), /\bADRs?\b|docs\/adr/)
  })
})
