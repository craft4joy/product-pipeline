import assert from "node:assert/strict"
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { beforeEach, describe, test } from "node:test"
import { parseChange } from "../scripts/change.ts"
import { mergeChange } from "../scripts/merge-change.ts"
import { readRecord } from "../scripts/merge-record.ts"

const SAMPLE = join(import.meta.dirname, "fixtures", "tree", "docs", "behaviour")

const FILE = "CORE_PRINCIPLES.md"
const SPEC_1_LINE = "- Generate from the folder (SPEC-1): the broad picture got lost when it lived only in the chat\n"
const FOLD_2_LINE = "- Closed after release (FOLD-2): a released feature stays as history\n"
const FOLD_1_LINE = "- One folder per feature (FOLD-1): the PM finds everything about a feature in one place\n"
const HEAD = "# Core principles\n\nWritten by hand.\n\n"
const FOLDER = `### The folder is the source
Every step reads its inputs from the feature folder.

#### Generalises
${SPEC_1_LINE}${FOLD_2_LINE}${FOLD_1_LINE}
#### Exceptions
- Closed after release (FOLD-2): the folder moves
`
/** The neighbour in the same file, written by hand in its own way. */
const WHY = `### The why is kept

Whatever is decided is saved  with its why.

#### Generalises

- One folder per feature (FOLD-1): the why is in one place
- Never edited by hand (SPEC-2): hand edits drift
`
const PRINCIPLES = `${HEAD}${FOLDER}\n${WHY}`
const REJECTED = "# Rejected candidates\n\n- Closed after release (FOLD-2) (2026-12-24)\n"
const FOLLOWS = "Follows: The folder is the source"

const SPEC_1 = "### SPEC-1 Generate from the folder\nThe spec is generated from the feature folder alone.\n"
const KEEPS = `## MODIFIED\n\n${SPEC_1}${FOLLOWS}\n`
const DROPS = `## MODIFIED\n\n${SPEC_1}Removes: ${FOLLOWS}\n`
const REMOVAL = "## REMOVED\n\n### FOLD-2 Closed after release\n"

let tree: string
let constitution: string
let feature: string

beforeEach(() => {
  const docs = mkdtempSync(join(tmpdir(), "pp-docs-"))
  tree = join(docs, "behaviour")
  constitution = join(docs, "constitution")
  feature = mkdtempSync(join(tmpdir(), "pp-feature-"))
  cpSync(SAMPLE, tree, { recursive: true })
  mkdirSync(constitution)
  save(PRINCIPLES)
  save(REJECTED, "REJECTED.md")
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
const save = (text: string, file = FILE) => writeFileSync(join(constitution, file), text)
const held = (file = FILE) => readFileSync(join(constitution, file), "utf8")
const snapshot = (folder: string) => readdirSync(folder).sort().map((name) => [name, readFileSync(join(folder, name), "utf8")])

/** Merging the same change once more changes no file. */
function assertSettled(items: string): void {
  const before = [snapshot(tree), snapshot(constitution), snapshot(feature)]
  merge(items)
  assert.deepEqual([snapshot(tree), snapshot(constitution), snapshot(feature)], before)
}

describe("the lists of the constitution entries follow the docs tree", () => {
  test("a removed behaviour leaves the list of its entry; the exceptions and the neighbour keep their bytes", () => {
    merge(REMOVAL)

    assert.equal(held(), PRINCIPLES.replace(FOLD_2_LINE, ""))
    assert.equal(held("REJECTED.md"), REJECTED)
    assertSettled(REMOVAL)
  })

  test("a behaviour that no longer follows the entry leaves its list", () => {
    merge(DROPS)

    assert.equal(held(), PRINCIPLES.replace(SPEC_1_LINE, ""))
    assert.deepEqual(readRecord(feature)?.entryEdits, [
      { part: "core-principles", name: "The folder is the source", index: 0, line: SPEC_1_LINE.slice(2).trim() },
    ])
    assertSettled(DROPS)
  })

  test("a behaviour that follows again after a later change is listed again, with its old line at its old place", () => {
    merge(DROPS)

    merge(KEEPS)

    assert.equal(held(), PRINCIPLES)
    assert.deepEqual(readRecord(feature)?.entryEdits, [])
  })

  test("lines taken out together come back in their old order, also when the section went with them", () => {
    const all = `## REMOVED\n\n### SPEC-1 Generate from the folder\n\n### FOLD-1 One folder per feature\n\n### FOLD-2 Closed after release\n`
    merge(all)
    const emptied = FOLDER.replace(`#### Generalises\n${SPEC_1_LINE}${FOLD_2_LINE}${FOLD_1_LINE}\n`, "")
    assert.equal(held(), `${HEAD}${emptied}\n${WHY.replace("- One folder per feature (FOLD-1): the why is in one place\n", "")}`)
    assertSettled(all)

    merge("")

    assert.equal(held(), PRINCIPLES)
  })

  test("a line comes back at the end of a list that was shortened by hand since", () => {
    merge("## REMOVED\n\n### FOLD-1 One folder per feature\n")
    save(held().replace(SPEC_1_LINE, ""))

    merge("")

    assert.ok(held().includes(`#### Generalises\n${FOLD_2_LINE}${FOLD_1_LINE}\n`))
  })

  test("a behaviour with a new name gets it in its line, and the old one when the change is dropped", () => {
    const renamed = KEEPS.replace("SPEC-1 Generate from the folder", "SPEC-1 Generate from files")
    merge(renamed)
    assert.equal(held(), PRINCIPLES.replace("- Generate from the folder (SPEC-1)", "- Generate from files (SPEC-1)"))
    assertSettled(renamed)

    merge("")

    assert.equal(held(), PRINCIPLES)
  })

  const COMMA = "Taken over, unless a change adds value"

  test("an entry whose name holds a comma keeps the behaviours that follow it", () => {
    const listed = `# Coding standards\n\n### ${COMMA}\nText.\n\n#### Generalises\n- Generate from the folder (SPEC-2): why\n`
    save(listed, "CODING_STANDARDS.md")
    follow("spec-generation.md", "Reason: hand edits drift from the decisions they came from.", `Follows: ${COMMA}`)

    merge(`## MODIFIED\n\n### SPEC-2 Never edited by hand\nText.\nFollows: ${COMMA}\n`)

    assert.equal(held("CODING_STANDARDS.md"), listed.replace("Generate from the folder (SPEC-2)", "Never edited by hand (SPEC-2)"))
  })

  test("a line that names two entries keeps the behaviour in the lists of both, also with a comma in a name", () => {
    const listed = `# Coding standards\n\n### ${COMMA}\nText.\n\n#### Generalises\n${SPEC_1_LINE}`
    save(listed, "CODING_STANDARDS.md")

    merge(`## MODIFIED\n\n${SPEC_1}${FOLLOWS}, ${COMMA}\n`)

    assert.equal(held("CODING_STANDARDS.md"), listed)
    assert.equal(held(), PRINCIPLES)
  })

  test("a line of a dropped item settles, also when its behaviour never named the entry", () => {
    save(PRINCIPLES.replace(FOLD_1_LINE, FOLD_1_LINE.replace("(FOLD-1)", "(SPEC-2)")))
    merge("## REMOVED\n\n### SPEC-2 Never edited by hand\n")

    merge("")

    assertSettled("")
  })

  test("a change that does not fit leaves the entries as they were", () => {
    merge(REMOVAL)
    const before = snapshot(constitution)

    assert.throws(() => merge("## REMOVED\n\n### FOLD-9 Unknown\n"), /FOLD-9/)

    assert.deepEqual(snapshot(constitution), before)
  })

  test("without a constitution the merge works and creates none", () => {
    rmSync(constitution, { recursive: true })

    merge(REMOVAL)

    assert.deepEqual(readRecord(feature)?.entryEdits, [])
    assert.equal(existsSync(constitution), false)
    assert.doesNotMatch(readFileSync(join(tree, "feature-folders.md"), "utf8"), /### FOLD-2/)
  })

  test("a 'Follows:' line that names a global entry changes no file of the constitution", () => {
    const before = snapshot(constitution)

    merge("## ADDED\n\n### SPEC-7 One click\nText.\nFollows: A global entry\n")

    assert.deepEqual(snapshot(constitution), before)
  })

  describe("a behaviour joins the list of the entry it follows", () => {
    const SIMPLE = '### Keep it simple\nThe simpler one is taken.\n\n#### Comes from\n- "just overkill" (F-1)\n'
    const WITH_SIMPLE = `${HEAD}${SIMPLE}\n${FOLDER}\n${WHY}`
    const added = (id: string, name: string, lines: string) => `### ${id} ${name}\nText.\n${lines}Follows: Keep it simple\n\n`
    const TWO = `## ADDED\n\n${added("SPEC-7", "One click", "Reason: two are slow.\nAdded value: it is quick.\n")}${added("SPEC-8", "No menu", "Reason: it hides things.\n")}`

    beforeEach(() => save(WITH_SIMPLE))

    test("in a new section, with its added value or else its reason; the neighbours keep their bytes", () => {
      merge(TWO)

      const listed = `${SIMPLE}\n#### Generalises\n- One click (SPEC-7): it is quick\n- No menu (SPEC-8): it hides things\n`
      assert.equal(held(), WITH_SIMPLE.replace(SIMPLE, listed))
      assertSettled(TWO)
    })

    test("at the end of a list that is there, without a colon when neither is given", () => {
      merge(`## ADDED\n\n### SPEC-7 One click\nText.\n${FOLLOWS}\n`)

      assert.equal(held(), WITH_SIMPLE.replace(FOLD_1_LINE, `${FOLD_1_LINE}- One click (SPEC-7)\n`))
    })

    test("one that no longer follows leaves again, and the empty section with it", () => {
      merge(TWO)
      const none = TWO.replaceAll("Follows: Keep it simple\n", "")
      merge(none)

      assert.equal(held(), WITH_SIMPLE)
      assertSettled(none)
    })

    test("in a file with Windows line ends", () => {
      save(WITH_SIMPLE.replaceAll("\n", "\r\n"))

      merge(`## ADDED\n\n### SPEC-7 One click\nText.\n${FOLLOWS}\n`)

      assert.equal(held(), WITH_SIMPLE.replace(FOLD_1_LINE, `${FOLD_1_LINE}- One click (SPEC-7)\n`).replaceAll("\n", "\r\n"))
    })

    test("a behaviour outside the change joins no list", () => {
      follow("spec-generation.md", "Reason: hand edits drift from the decisions they came from.", "Follows: Keep it simple")

      merge(REMOVAL)

      assert.equal(held(), WITH_SIMPLE.replace(FOLD_2_LINE, ""))
    })
  })
})
