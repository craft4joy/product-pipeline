import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { describe, test } from "node:test"
import { avoidWordsUsed } from "./lib/checks.ts"
import { ownGlossary } from "./lib/constitution.ts"

const ROOT = join(import.meta.dirname, "..")
const GLOSSARY = readFileSync(ownGlossary(), "utf8")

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

  test("a verbatim skill of UPSTREAM.md is skipped", () => {
    const root = pluginWith({
      "UPSTREAM.md": "| Skill | Upstream | Path | Kind | Changes |\n|---|---|---|---|---|\n| `sample` | agent-skills | `x` | verbatim | — |\n",
      "skills/sample/SKILL.md": "Settle each round with the PM.\n",
    })

    assert.deepEqual(avoidWordsUsed(root, GLOSSARY_SAMPLE), [])
  })

  test("in an adapted skill, only a line that equals an upstream line is skipped", () => {
    const root = pluginWith({
      "UPSTREAM.md": "| Skill | Upstream | Path | Kind | Changes |\n|---|---|---|---|---|\n| `sample` | agent-skills | `x` | adapted | y |\n",
      "tests/fixtures/upstream/skills/sample/SKILL.md": "After a few rounds, stop.\n",
      "skills/sample/SKILL.md": "After a few rounds, stop.\nThen name the part.\n",
    })

    assert.deepEqual(avoidWordsUsed(root, GLOSSARY_SAMPLE), ['skills/sample/SKILL.md: "part", use Module'])
  })

  test("a line that differs from upstream only in the plugin prefix is skipped", () => {
    const root = pluginWith({
      "UPSTREAM.md": NO_UPSTREAM,
      "tests/fixtures/upstream/skills/sample/SKILL.md": "Each round uses superpowers:x.\n",
      "skills/sample/SKILL.md": "Each round uses product-pipeline:x.\n",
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

  test("an _Avoid_ word that names something else in this plugin is not reported", () => {
    const root = pluginWith({ "UPSTREAM.md": NO_UPSTREAM, "skills/sample/SKILL.md": "The PM's workspace holds the features.\n" })

    assert.deepEqual(avoidWordsUsed(root, "## Terms\n\n**Feature folder**:\nA folder.\n_Avoid_: workspace, ticket folder\n"), [])
  })

  test("a file that speaks of a round of changes may say round; any other may not", () => {
    const root = pluginWith({
      "UPSTREAM.md": NO_UPSTREAM,
      "skills/changes/SKILL.md": "Start a round of changes.\nThe round ends with a part.\n",
      "skills/other/SKILL.md": "Settle each round with the PM.\n",
    })

    assert.deepEqual(avoidWordsUsed(root, GLOSSARY_SAMPLE).sort(), ['skills/changes/SKILL.md: "part", use Module', 'skills/other/SKILL.md: "round", use Module'])
  })

  test("an _Avoid_ word that is itself a term is not reported", () => {
    const root = pluginWith({ "UPSTREAM.md": NO_UPSTREAM, "skills/sample/SKILL.md": "A feature starts from an idea. Not a story.\n" })
    const glossary = "## Terms\n\n**Feature**:\nA change.\n_Avoid_: story, idea\n\n**Idea**:\nA note.\n_Avoid_: feature\n"

    assert.deepEqual(avoidWordsUsed(root, glossary), ['skills/sample/SKILL.md: "story", use Feature'])
  })

  test("a product part is not a Module, a part alone still is", () => {
    const root = pluginWith({
      "UPSTREAM.md": NO_UPSTREAM,
      "skills/backlog/SKILL.md": "Name the product part. Product parts are reused.\n",
      "skills/other/SKILL.md": "Name the part of the product.\n",
    })

    assert.deepEqual(avoidWordsUsed(root, GLOSSARY_SAMPLE), ['skills/other/SKILL.md: "part", use Module'])
  })

  test("a constitution part is not a Module, a part alone still is", () => {
    const root = pluginWith({
      "UPSTREAM.md": NO_UPSTREAM,
      "references/format.md": "One constitution part per entry. The constitution parts are optional.\n",
      "references/other.md": "One part per entry.\n",
    })

    assert.deepEqual(avoidWordsUsed(root, GLOSSARY_SAMPLE), ['references/other.md: "part", use Module'])
  })

  const CONSTITUTION_SAMPLE = "## Terms\n\n**Constitution**:\nWhat the PM settled.\n_Avoid_: standards\n\n**Constitution alignment**:\nA feature.\n_Avoid_: migration\n"

  for (const phrase of ["Coding standards hold; one coding\nstandard each.", "Other products, patterns, standards on the web.", "Look at patterns and standards.", "By the ISO 9241-110 standard, and the ISO usability standards."])
    test(`a standard that is no Constitution is not reported: ${phrase.replace("\n", " ")}`, () => {
      const root = pluginWith({ "UPSTREAM.md": NO_UPSTREAM, "skills/sample/SKILL.md": `${phrase}\n`, "skills/other/SKILL.md": `${phrase} They are our standards.\n` })

      assert.deepEqual(avoidWordsUsed(root, CONSTITUTION_SAMPLE), ['skills/other/SKILL.md: "standards", use Constitution'])
    })

  test("only setup may speak of a migration, and still not of our standards", () => {
    const root = pluginWith({
      "UPSTREAM.md": NO_UPSTREAM,
      "skills/setup/SKILL.md": "Offer the migration.\n",
      "skills/setup/migration.md": "After the migration these are our standards.\n",
      "skills/other/SKILL.md": "Offer the migration.\n",
    })

    assert.deepEqual(avoidWordsUsed(root, CONSTITUTION_SAMPLE).sort(), [
      'skills/other/SKILL.md: "migration", use Constitution alignment',
      'skills/setup/migration.md: "standards", use Constitution',
    ])
  })

  test("a file that speaks of a design system may say import; any other may not", () => {
    const root = pluginWith({ "UPSTREAM.md": NO_UPSTREAM, "references/look.md": "Import the design system.\n", "references/other.md": "Import the workspace.\n" })

    assert.deepEqual(avoidWordsUsed(root, "## Terms\n\n**Onboarding**:\nThe start.\n_Avoid_: import\n"), ['references/other.md: "import", use Onboarding'])
  })

  test("the glossary is checked in the constitution's folder too", () => {
    const root = pluginWith({ "UPSTREAM.md": NO_UPSTREAM, "docs/constitution/GLOSSARY.md": "## Terms\n\n**Review**:\nOne fix round.\n" })

    assert.deepEqual(avoidWordsUsed(root, GLOSSARY_SAMPLE), ['docs/constitution/GLOSSARY.md: "round", use Module'])
  })
})
