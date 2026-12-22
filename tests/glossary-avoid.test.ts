import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { describe, test } from "node:test"
import { avoidWordsUsed } from "./lib/checks.ts"

const ROOT = join(import.meta.dirname, "..")
const GLOSSARY = readFileSync(join(ROOT, "docs", "GLOSSARY.md"), "utf8")

function pluginWith(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "pp-avoid-"))
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), content)
  }
  return root
}

const GLOSSARY_SAMPLE = "## Terms\n\n**Module**:\nOne row of a capability map.\n_Avoid_: part, round\n"
const NO_UPSTREAM = "| Skill or agent | Upstream |\n|---|---|\n"

describe("_Avoid_ words in the plugin's own text", () => {
  test("no own skill, agent or reference uses an _Avoid_ word of the plugin glossary", () => {
    assert.deepEqual(avoidWordsUsed(ROOT, GLOSSARY), [])
  })

  test("an _Avoid_ word in an own skill is reported with the term to use", () => {
    const root = pluginWith({ "UPSTREAM.md": NO_UPSTREAM, "skills/sample/SKILL.md": "Settle each round with the PM.\n" })

    assert.deepEqual(avoidWordsUsed(root, GLOSSARY_SAMPLE), ['skills/sample/SKILL.md: "round", use Module'])
  })

  test("a forked skill listed in UPSTREAM.md is skipped", () => {
    const root = pluginWith({
      "UPSTREAM.md": "| Skill or agent | Upstream |\n|---|---|\n| sample | agent-skills |\n",
      "skills/sample/SKILL.md": "Settle each round with the PM.\n",
    })

    assert.deepEqual(avoidWordsUsed(root, GLOSSARY_SAMPLE), [])
  })

  test("an _Avoid_ word inside inline code, such as a skill name, is not reported", () => {
    const root = pluginWith({ "UPSTREAM.md": NO_UPSTREAM, "skills/sample/SKILL.md": "Run `/round-up` next.\n" })

    assert.deepEqual(avoidWordsUsed(root, GLOSSARY_SAMPLE), [])
  })

  test("an _Avoid_ word inside a longer word is not reported", () => {
    const root = pluginWith({ "UPSTREAM.md": NO_UPSTREAM, "skills/sample/SKILL.md": "Work around the partner.\n" })

    assert.deepEqual(avoidWordsUsed(root, GLOSSARY_SAMPLE), [])
  })

  test("an _Avoid_ word in a definition of the glossary is reported, the _Avoid_ line itself is not", () => {
    const root = pluginWith({
      "UPSTREAM.md": NO_UPSTREAM,
      "docs/GLOSSARY.md": "## Terms\n\n**Module**:\nOne row of a capability map.\n_Avoid_: part, round\n\n**Review**:\nOne fix round.\n",
    })

    assert.deepEqual(avoidWordsUsed(root, GLOSSARY_SAMPLE), ['docs/GLOSSARY.md: "round", use Module'])
  })

  test("the plural and the possessive of an _Avoid_ word are reported", () => {
    const root = pluginWith({
      "UPSTREAM.md": NO_UPSTREAM,
      "skills/sample/SKILL.md": "Two rounds.\n",
      "skills/other/SKILL.md": "The round's end; both patches; three policies.\n",
    })
    const glossary = `${GLOSSARY_SAMPLE}\n**Correction**:\nA change.\n_Avoid_: patch\n\n**Rule**:\nA generalisation.\n_Avoid_: policy\n`

    assert.deepEqual(avoidWordsUsed(root, glossary).sort(), [
      'skills/other/SKILL.md: "patch", use Correction',
      'skills/other/SKILL.md: "policy", use Rule',
      'skills/other/SKILL.md: "round", use Module',
      'skills/sample/SKILL.md: "round", use Module',
    ])
  })
})
