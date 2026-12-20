import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"

const SKILL = join(import.meta.dirname, "..", "skills", "setup-pre-commit", "SKILL.md")

describe("setup-pre-commit (upstream skill, copied verbatim)", () => {
  test("has a name and a Use-when description", () => {
    const text = readFileSync(SKILL, "utf8")
    assert.match(text, /^name: setup-pre-commit$/m)
    assert.match(text, /^description: .*Use when/m)
  })
})
