import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"
import { upstreamNames } from "./lib/checks.ts"
import { frontmatter } from "./lib/frontmatter.ts"

const ROOT = join(import.meta.dirname, "..")
const skill = (name: string) => readFileSync(join(ROOT, "skills", name, "SKILL.md"), "utf8")

describe("writing-for-agents", () => {
  test("UPSTREAM.md marks it verbatim", () => {
    assert.ok(upstreamNames(ROOT, "verbatim").has("writing-for-agents"))
  })

  test("the AI can start it by itself, for each situation the docs tree names", () => {
    const head = frontmatter(skill("writing-for-agents"))

    assert.equal(head["disable-model-invocation"], undefined)
    for (const words of ["creating or editing skills", "AGENTS.md", "CLAUDE.md"]) assert.ok(head.description.includes(words), words)
  })

  test("it asks for no setup, no feature and no progress line", () => {
    assert.doesNotMatch(skill("writing-for-agents"), /\/setup|progress\.md|features\/open/)
  })

  test("ask-product-pipeline and the guide on the steps name it", () => {
    assert.match(skill("ask-product-pipeline"), /^- The PM wants to write or change a skill of their own: `\/writing-for-agents`$/m)
    assert.match(readFileSync(join(ROOT, "docs", "guides", "the-steps-in-detail.md"), "utf8"), /^\| `\/writing-for-agents` \|/m)
  })

  test("setup does not use it for its block", () => {
    assert.doesNotMatch(skill("setup"), /writing-for-agents/)
    assert.ok(skill("setup").includes("Write the block, in the form its template gives and filled in as in the overview the PM agreed to"))
  })
})
