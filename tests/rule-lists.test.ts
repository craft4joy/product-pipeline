import assert from "node:assert/strict"
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { beforeEach, describe, test } from "node:test"
import { parseChange } from "../scripts/change.ts"
import { mergeChange } from "../scripts/merge-change.ts"
import { readRecord } from "../scripts/merge-record.ts"

const SAMPLE = join(import.meta.dirname, "fixtures", "tree", "docs", "behaviour")

const RULE_FILE = "the-folder-is-the-source.md"
const SPEC_1_LINE = "- Generate from the folder (SPEC-1): the broad picture got lost when it lived only in the chat\n"
const FOLD_2_LINE = "- Closed after release (FOLD-2): a released feature stays as history\n"
const FOLD_1_LINE = "- One folder per feature (FOLD-1): the PM finds everything about a feature in one place\n"
const RULE = `# The folder is the source

Every step reads its inputs from the feature folder.

## Generalises

${SPEC_1_LINE}${FOLD_2_LINE}${FOLD_1_LINE}
## Exceptions

- Closed after release (FOLD-2): the folder moves
`
const OTHER_RULE = `# The why is kept

Whatever is decided is saved with its why.

## Generalises

- One folder per feature (FOLD-1): the why is in one place
- Never edited by hand (SPEC-2): hand edits drift
`
const REJECTED = "# Rejected rule candidates\n\n## Generalises\n\n- Closed after release (FOLD-2): not a rule\n"
const FOLLOWS = "Follows: The folder is the source"

const SPEC_1 = "### SPEC-1 Generate from the folder\nThe spec is generated from the feature folder alone.\n"
const KEEPS = `## MODIFIED\n\n${SPEC_1}${FOLLOWS}\n`
const DROPS = `## MODIFIED\n\n${SPEC_1}Removes: ${FOLLOWS}\n`
const REMOVAL = "## REMOVED\n\n### FOLD-2 Closed after release\n"

let tree: string
let rules: string
let feature: string

beforeEach(() => {
  const docs = mkdtempSync(join(tmpdir(), "pp-docs-"))
  tree = join(docs, "behaviour")
  rules = join(docs, "rules")
  feature = mkdtempSync(join(tmpdir(), "pp-feature-"))
  cpSync(SAMPLE, tree, { recursive: true })
  mkdirSync(rules)
  writeFileSync(join(rules, RULE_FILE), RULE)
  writeFileSync(join(rules, "the-why-is-kept.md"), OTHER_RULE)
  writeFileSync(join(rules, "REJECTED.md"), REJECTED)
  follow("spec-generation.md", "Added value: a new session can pick up any feature.", FOLLOWS)
  follow("feature-folders.md", "Added value: the PM finds everything about a feature in one place.", `${FOLLOWS}, The why is kept`)
  follow("feature-folders.md", "Reason: a released feature stays as history of how it was decided.", FOLLOWS)
})

function follow(file: string, after: string, line: string): void {
  const text = readFileSync(join(tree, file), "utf8")
  assert.ok(text.includes(after), `${file} holds '${after}'`)
  writeFileSync(join(tree, file), text.replace(after, `${after}\n${line}`))
}

const merge = (items: string) => mergeChange(parseChange(`# Change: x\n\n${items}`), tree, feature)
const rule = (file = RULE_FILE) => readFileSync(join(rules, file), "utf8")
const snapshot = (folder: string) => readdirSync(folder).sort().map((name) => [name, readFileSync(join(folder, name), "utf8")])

/** Merging the same change once more changes no file. */
function assertSettled(items: string): void {
  const before = [snapshot(tree), snapshot(rules), snapshot(feature)]
  merge(items)
  assert.deepEqual([snapshot(tree), snapshot(rules), snapshot(feature)], before)
}

describe("the lists of the rules follow the docs tree", () => {
  test("a removed behaviour leaves the list of its rule; the rule stays", () => {
    merge(REMOVAL)

    assert.equal(rule(), RULE.replace(FOLD_2_LINE, ""))
    assertSettled(REMOVAL)
  })

  test("a behaviour that no longer follows the rule leaves its list", () => {
    merge(DROPS)

    assert.equal(rule(), RULE.replace(SPEC_1_LINE, ""))
    assertSettled(DROPS)
  })

  test("a behaviour that follows again after a later change is listed again, with its old line at its old place", () => {
    merge(DROPS)

    merge(KEEPS)

    assert.equal(rule(), RULE)
    assert.deepEqual(readRecord(feature)?.ruleEdits, [])
  })

  test("lines taken out together come back in their old order, also into an emptied list", () => {
    const all = `## REMOVED\n\n### SPEC-1 Generate from the folder\n\n### FOLD-1 One folder per feature\n\n### FOLD-2 Closed after release\n`
    merge(all)
    assert.equal(rule(), RULE.replace(SPEC_1_LINE + FOLD_2_LINE + FOLD_1_LINE, ""))
    assertSettled(all)

    merge("")

    assert.equal(rule(), RULE)
    assert.equal(rule("the-why-is-kept.md"), OTHER_RULE)
  })

  test("the exceptions of a rule and rules the change does not touch stay byte for byte the same", () => {
    merge(REMOVAL)

    assert.ok(rule().endsWith("## Exceptions\n\n- Closed after release (FOLD-2): the folder moves\n"))
    assert.equal(rule("the-why-is-kept.md"), OTHER_RULE)
    assert.equal(rule("REJECTED.md"), REJECTED)
  })

  test("a behaviour with a new name gets it in its line, and the old one when the change is dropped", () => {
    const renamed = KEEPS.replace("SPEC-1 Generate from the folder", "SPEC-1 Generate from files")
    merge(renamed)
    assert.equal(rule(), RULE.replace("- Generate from the folder (SPEC-1)", "- Generate from files (SPEC-1)"))
    assertSettled(renamed)

    merge("")

    assert.equal(rule(), RULE)
  })

  test("a rule whose name holds a comma keeps the behaviours that follow it", () => {
    const name = "Taken over, unless a change adds value"
    const listed = RULE.replace("The folder is the source", name).replace("(SPEC-1)", "(SPEC-2)")
    writeFileSync(join(rules, "taken-over.md"), listed)
    follow("spec-generation.md", "Reason: hand edits drift from the decisions they came from.", `Follows: ${name}`)
    const change = `## MODIFIED\n\n### SPEC-2 Never edited by hand\nText.\nFollows: ${name}\n`

    merge(change)

    assert.equal(rule("taken-over.md"), listed.replace("Generate from the folder (SPEC-2)", "Never edited by hand (SPEC-2)"))
  })

  test("a line that names two rules keeps the behaviour in the list of the one with a comma", () => {
    const name = "Taken over, unless a change adds value"
    const listed = RULE.replace("The folder is the source", name)
    writeFileSync(join(rules, "taken-over.md"), listed)

    merge(`## MODIFIED\n\n${SPEC_1}${FOLLOWS}, ${name}\n`)

    assert.equal(rule("taken-over.md"), listed)
    assert.equal(rule(), RULE)
  })

  test("a line of a dropped item settles, also when its behaviour never named the rule", () => {
    writeFileSync(join(rules, RULE_FILE), RULE.replace("(FOLD-1)", "(SPEC-2)"))
    merge("## REMOVED\n\n### SPEC-2 Never edited by hand\n")

    merge("")

    assertSettled("")
  })

  test("a change that does not fit leaves the rules as they were", () => {
    merge(REMOVAL)
    const before = snapshot(rules)

    assert.throws(() => merge("## REMOVED\n\n### FOLD-9 Unknown\n"), /FOLD-9/)

    assert.deepEqual(snapshot(rules), before)
  })

  test("without a rules folder the merge works", () => {
    rules = join(mkdtempSync(join(tmpdir(), "pp-none-")), "behaviour")
    cpSync(tree, rules, { recursive: true })
    tree = rules

    merge(REMOVAL)

    assert.deepEqual(readRecord(feature)?.ruleEdits, [])
    assert.doesNotMatch(readFileSync(join(tree, "feature-folders.md"), "utf8"), /### FOLD-2/)
  })

  describe("a behaviour joins the list of the rule it follows", () => {
    const SIMPLE_FILE = "keep-it-simple.md"
    const HEAD = '# Keep it simple\n\nThe simpler one is taken.\n\n## Comes from\n\n- "just overkill" (F-1)\n\n## Generalises\n\n'
    const TAIL = "\n## Exceptions\n\n- None\n"
    const SIMPLE = `${HEAD}- None\n${TAIL}`
    const added = (id: string, name: string, lines: string) => `### ${id} ${name}\nText.\n${lines}Follows: Keep it simple\n\n`
    const TWO = `## ADDED\n\n${added("SPEC-7", "One click", "Reason: two are slow.\nAdded value: it is quick.\n")}${added("SPEC-8", "No menu", "Reason: it hides things.\n")}`

    beforeEach(() => writeFileSync(join(rules, SIMPLE_FILE), SIMPLE))

    test("with its added value or else its reason, in place of None", () => {
      merge(TWO)

      assert.equal(rule(SIMPLE_FILE), `${HEAD}- One click (SPEC-7): it is quick\n- No menu (SPEC-8): it hides things\n${TAIL}`)
      assertSettled(TWO)
    })

    test("at the end of a list that is there, without a colon when neither is given", () => {
      merge(`## ADDED\n\n### SPEC-7 One click\nText.\n${FOLLOWS}\n`)

      assert.equal(rule(), RULE.replace(FOLD_1_LINE, `${FOLD_1_LINE}- One click (SPEC-7)\n`))
    })

    test("one that no longer follows leaves again, and None comes back", () => {
      merge(TWO)
      const none = TWO.replaceAll("Follows: Keep it simple\n", "")
      merge(none)

      assert.equal(rule(SIMPLE_FILE), SIMPLE)
      assertSettled(none)
    })

    test("a behaviour outside the change joins no list", () => {
      follow("spec-generation.md", "Reason: hand edits drift from the decisions they came from.", "Follows: Keep it simple")

      merge(REMOVAL)

      assert.equal(rule(SIMPLE_FILE), SIMPLE)
    })
  })
})
