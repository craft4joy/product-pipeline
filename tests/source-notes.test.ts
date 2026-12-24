import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative } from "node:path"
import { describe, test } from "node:test"
import { missingSourceNotes, OWN_TEXT_DIRS, upstreamNames } from "./lib/checks.ts"

const ROOT = join(import.meta.dirname, "..")
const HEAD = "| Skill | Upstream | Path | Kind | Changes |\n|---|---|---|---|---|\n"

function pluginWith(rows: string, files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "pp-notes-"))
  for (const [path, content] of Object.entries({ "UPSTREAM.md": HEAD + rows, ...files })) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), content)
  }
  return root
}

describe("source notes", () => {
  test("every adapted text of the plugin names its upstream and the part it was adapted from", () => {
    assert.ok(upstreamNames(ROOT, "adapted").size > 0) // an unreadable table would have nothing to check
    assert.deepEqual(missingSourceNotes(ROOT), [])
  })

  test("a skill, an agent and a reference with a note are fine, also with a folder, `.md` or a sentence after it", () => {
    const root = pluginWith(
      "| `s` | superpowers | `skills/s-up` | adapted | x |\n" +
        "| `a` | superpowers | `skills/b/a-prompt.md` | adapted | x |\n" +
        '| `r` | mattpocock/skills | `skills/e/way/SKILL.md`, section "R" | adapted | x |\n',
      {
        "skills/s/SKILL.md": "Text.\n\n(Adapted from superpowers `s-up`.)\n",
        "agents/a.md": "Text.\n\n(Adapted from superpowers `b` `a-prompt.md`.)\n",
        "references/r.md": "Applies always. Translated from mattpocock `way` R: the rest.\n",
      },
    )

    assert.deepEqual(missingSourceNotes(root), [])
  })

  test("a missing note is reported", () => {
    const root = pluginWith("| `s` | superpowers | `skills/s` | adapted | x |\n", { "skills/s/SKILL.md": "From superpowers `s`.\n" })

    assert.deepEqual(missingSourceNotes(root), ["skills/s/SKILL.md: no source note"])
  })

  test("a note with the wrong upstream is reported", () => {
    const root = pluginWith("| `s` | superpowers | `skills/s` | adapted | x |\n", { "skills/s/SKILL.md": "(Adapted from agent-skills `s`.)\n" })

    assert.deepEqual(missingSourceNotes(root), ["skills/s/SKILL.md: the source note does not name superpowers"])
  })

  test("a note with the wrong path is reported, also when the right one stands after the note", () => {
    const root = pluginWith("| `s` | superpowers | `skills/s` | adapted | x |\n", { "skills/s/SKILL.md": "(Adapted from superpowers `other`.) See `s`.\n" })

    assert.deepEqual(missingSourceNotes(root), ["skills/s/SKILL.md: the source note does not name `s`"])
  })

  test("a row with two sources needs both", () => {
    const row = "| `s` | mattpocock/skills | `skills/e/one`; hooks after `skills/m/two` | adapted | x |\n"

    assert.deepEqual(missingSourceNotes(pluginWith(row, { "skills/s/SKILL.md": "(Adapted from mattpocock `one`.)\n" })), [
      "skills/s/SKILL.md: the source note does not name `two`",
    ])
    assert.deepEqual(missingSourceNotes(pluginWith(row, { "skills/s/SKILL.md": "(Adapted from mattpocock `one`; its hooks from `two`.)\n" })), [])
  })

  test("a row without a file is reported", () => {
    const root = pluginWith("| `gone` | superpowers | `skills/gone` | adapted | x |\n", {})

    assert.deepEqual(missingSourceNotes(root), ["UPSTREAM.md: `gone` has no file in skills/, agents/ or references/"])
  })

  test("a verbatim row needs no note", () => {
    const root = pluginWith("| `s` | superpowers | `skills/s` | verbatim | — |\n", { "skills/s/SKILL.md": "Text.\n" })

    assert.deepEqual(missingSourceNotes(root), [])
  })

  test("no text points to UPSTREAM.md, which the reader of a skill does not need", () => {
    const files = OWN_TEXT_DIRS.flatMap((dir) => readdirSync(join(ROOT, dir), { recursive: true, withFileTypes: true }))
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name))

    assert.ok(files.length > 0)
    assert.deepEqual(files.filter((file) => /see `?UPSTREAM\.md/i.test(readFileSync(file, "utf8"))).map((file) => relative(ROOT, file)), [])
  })
})
