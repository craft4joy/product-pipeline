import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { describe, test } from "node:test"
import { brokenReferenceLinks, brokenSectionPointers, brokenSkillReferences, missingReferenceLinks, REQUIRED_LINKS, unlistedSkills } from "./lib/checks.ts"

const ROOT = join(import.meta.dirname, "..")

function pluginWith(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "pp-refs-"))
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), content)
  }
  return root
}

describe("shared references", () => {
  test("every link to references/ in the plugin resolves", () => {
    assert.deepEqual(brokenReferenceLinks(ROOT), [])
  })

  test("a skill's own references folder counts", () => {
    const root = pluginWith({ "skills/a/SKILL.md": "Read references/x.md.\n", "skills/a/references/x.md": "x\n" })

    assert.deepEqual(brokenReferenceLinks(root), [])
  })

  test("every skill named with the plugin's prefix exists, and none points to superpowers", () => {
    assert.deepEqual(brokenSkillReferences(ROOT), [])
  })

  test("a missing skill and a superpowers prefix are reported", () => {
    const root = pluginWith({ "skills/a/SKILL.md": "Use product-pipeline:gone and superpowers:b.\n" })

    assert.deepEqual(brokenSkillReferences(root), [
      "skills/a/SKILL.md: skill 'gone' does not exist",
      "skills/a/SKILL.md: superpowers:b must be product-pipeline:b",
    ])
  })

  test("every skill on a reference's list links it", () => {
    assert.deepEqual(missingReferenceLinks(ROOT, REQUIRED_LINKS), [])
  })

  test("a link to a reference that does not exist is reported", () => {
    const root = pluginWith({ "skills/sample/SKILL.md": "Follow ../../references/nowhere.md.\n" })

    assert.deepEqual(brokenReferenceLinks(root), ["skills/sample/SKILL.md: references/nowhere.md does not exist"])
  })

  test("a skill on a reference's list that does not link it is reported", () => {
    const root = pluginWith({
      "references/glossary.md": "# Glossary\n",
      "skills/sample/SKILL.md": "No link here.\n",
    })

    assert.deepEqual(missingReferenceLinks(root, { "glossary.md": ["sample"] }), [
      "skills/sample/SKILL.md: must link references/glossary.md",
    ])
  })

  test("every own or adapted skill is on a reference's list or exempt", () => {
    assert.deepEqual(unlistedSkills(ROOT, REQUIRED_LINKS), [])
  })

  test("a new skill on no list and not exempt is reported; a verbatim one is not", () => {
    const root = pluginWith({
      "UPSTREAM.md": "| Skill | Upstream | Path | Kind | Changes |\n|---|---|---|---|---|\n| `copied` | agent-skills | `x` | verbatim | — |\n",
      "skills/listed/SKILL.md": "x\n",
      "skills/copied/SKILL.md": "x\n",
      "skills/exempt/SKILL.md": "x\n",
      "skills/new/SKILL.md": "x\n",
    })

    assert.deepEqual(unlistedSkills(root, { "glossary.md": ["listed"] }, new Set(["exempt"])), [
      "skills/new: on no list of required links; add it to REQUIRED_LINKS or to NO_REQUIRED_LINKS",
    ])
  })

  test("every section named next to a link to its text exists there", () => {
    assert.deepEqual(brokenSectionPointers(ROOT), [])
  })

  test("a renamed section is reported; a bold step counts as a section; a text of a feature folder is left out", () => {
    const root = pluginWith({
      "references/a.md": "## Choices\n\n1. **The choices again:** x\n\n## A task's start\n",
      "skills/s/SKILL.md": 'See "Choices" in [a](../../references/a.md), "The choices again" in [a](../../references/a.md) and "Gone" in [a](../../references/a.md).\nFrom "Not Doing" in `one-pager.md`.\nAs "A task\'s\n  start" in [a](../../references/a.md) and "Gone\nwrapped"\nin [a](../../references/a.md) say.\nThe "Choices" and "the rest" of it, with "x" in\n\nthe next paragraph.\n',
    })

    assert.deepEqual(brokenSectionPointers(root), [
      'skills/s/SKILL.md: "Gone" is no section of references/a.md',
      'skills/s/SKILL.md: "Gone wrapped" is no section of references/a.md',
    ])
  })
})
