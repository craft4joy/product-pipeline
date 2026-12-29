import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { describe, test } from "node:test"
import { frontmatterProblems } from "./lib/frontmatter.ts"

const ROOT = join(import.meta.dirname, "..")

function pluginWith(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "pp-front-"))
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), content)
  }
  return root
}

const AGENT = "---\nname: sample\ndescription: A sample.\ntools: Read, Grep, Glob\nmodel: haiku\n---\n"

describe("frontmatter of skills and agents", () => {
  test("every skill and agent of the plugin has a valid frontmatter", () => {
    assert.deepEqual(frontmatterProblems(ROOT), [])
  })

  test("a skill whose name differs from its folder, or without description, is reported", () => {
    const root = pluginWith({ "skills/sample/SKILL.md": "---\nname: other\n---\n" })

    assert.deepEqual(frontmatterProblems(root), ["skills/sample/SKILL.md: name is 'other', expected 'sample'", "skills/sample/SKILL.md: description is missing"])
  })

  test("a valid agent has no problem", () => {
    assert.deepEqual(frontmatterProblems(pluginWith({ "agents/sample.md": AGENT })), [])
  })

  test("an agent with a tool that can write, or without model, is reported", () => {
    const root = pluginWith({ "agents/sample.md": AGENT.replace("Glob", "Edit").replace("model: haiku\n", "") })

    assert.deepEqual(frontmatterProblems(root), ["agents/sample.md: model is missing", "agents/sample.md: tool Edit is not read-only"])
  })

  test("only the constitution-checker may run commands: its script searches and saves", () => {
    const bash = AGENT.replace("Glob", "Bash")
    const root = pluginWith({ "agents/sample.md": bash, "agents/constitution-checker.md": bash.replace("sample", "constitution-checker") })

    assert.deepEqual(frontmatterProblems(root), ["agents/sample.md: tool Bash is not read-only"])
  })

  test("only the test-engineer may write a file: its draft of the tests", () => {
    const writer = AGENT.replace("Glob", "Write")
    const root = pluginWith({ "agents/sample.md": writer, "agents/test-engineer.md": writer.replace("sample", "test-engineer") })

    assert.deepEqual(frontmatterProblems(root), ["agents/sample.md: tool Write is not read-only"])
  })

  test("a value with a colon that is not quoted is reported, because YAML cannot read it", () => {
    const root = mkdtempSync(join(tmpdir(), "pp-colon-"))
    mkdirSync(join(root, "skills", "sample"), { recursive: true })
    writeFileSync(join(root, "skills", "sample", "SKILL.md"), "---\nname: sample\ndescription: Prepares: things\n---\n")

    assert.deepEqual(frontmatterProblems(root), ["skills/sample/SKILL.md: description has a colon; put it in quotes"])
  })
})
