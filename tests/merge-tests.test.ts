import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, before, beforeEach, describe, test } from "node:test"
import { holdsChange } from "../scripts/docs-tree-state.ts"
import { parseChange } from "../scripts/change.ts"
import { readTree } from "../scripts/tree.ts"

const SCRIPTS = join(import.meta.dirname, "..", "scripts")
const TREE = "# Sharing\n\nCode: LINK\n\nLinks.\n\n### LINK-3 Send a link\nA link can be sent.\n\n### LINK-4 Links expire\nAfter 7 days a link no longer works.\n\n### LINK-5 Rename a link\nA link can be renamed.\n"
const TREE_TESTS = `# Tests: Sharing

### LINK-4 Links expire
> After 7 days a link no longer works.

- **LINK-4-1** 6 days old, open it → the page opens
- **LINK-4-2** 7 days old, open it → "expired"

### LINK-5 Rename a link
> A link can be renamed.

- **LINK-5-1** Rename it → the new name
`

let root: string
let dir: string
let tree: string
before(() => (root = mkdtempSync(join(tmpdir(), "pp-merge-tests-"))))
after(() => rmSync(root, { recursive: true, force: true }))
beforeEach(() => {
  dir = mkdtempSync(join(root, "case-"))
  tree = join(dir, "docs", "behaviour")
  mkdirSync(join(tree, "tests"), { recursive: true })
  writeFileSync(join(tree, "sharing.md"), TREE)
  writeFileSync(join(tree, "tests", "sharing.md"), TREE_TESTS)
})

/** A feature folder with a change and its list; `fresh` are the tests that are new in this feature. */
function feature(id: string, change: string, tests: string, fresh = ""): string {
  const folder = join(dir, id)
  mkdirSync(folder, { recursive: true })
  writeFileSync(join(folder, "change.md"), `# Change: x\n\n${change}`)
  writeFileSync(join(folder, "tests.md"), `# Tests: x\n\nFeature: ${id} · Spec version: 1\n${fresh && `\n<!-- new here: ${fresh} -->\n`}\n${tests}`)
  return folder
}
function merge(folder: string): string {
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(SCRIPTS, "merge-change.ts"), folder, tree], { encoding: "utf8" })
  assert.equal(status, 0, stderr)
  return stdout
}
const testsOf = (name = "sharing.md") => readFileSync(join(tree, "tests", name), "utf8")
const sectionOf = (id: string, name?: string) => testsOf(name).split(/\n(?=### )/).find((text) => text.startsWith(`### ${id} `))?.trimEnd()

const EXPIRE = (days: number) => `## MODIFIED\n\n### LINK-4 Links expire\nAfter ${days} days a link no longer works.\n`
const CHANGED = `## Sharing\n\n### LINK-4 Links expire\n> After 14 days a link no longer works.\n\n- **LINK-4-2** 14 days old, open it → "expired"\n- **LINK-4-3** 13 days old, open it → the page opens\n\nNumbers used before: 1\n`

describe("the tests reach the docs tree", () => {
  test("changed, added and affected behaviours with their tests, in the order of the document; the others stay", () => {
    const change = `## ADDED\n\n### LINK-6 Copy a link\nOne click copies it.\n\n### PAGE-1 See a page\nIt opens.\nNew capability: Pages\n\n${EXPIRE(14)}`
    const folder = feature("F-1", change, `${CHANGED}\n### LINK-6 Copy a link\n> One click copies it.\n\n- **LINK-6-1** Click → copied\n\n### LINK-3 Send a link\n> A link can be sent.\n\nAffected: it can have expired\n\n- **LINK-3-1** Send an expired one → a warning\n\n## Pages\n\n### PAGE-1 See a page\n> It opens.\n\n- **PAGE-1-1** Open → it is there\n`, "LINK-4-3, LINK-6-1, LINK-3-1, PAGE-1-1")
    merge(folder)
    assert.deepEqual([...testsOf().matchAll(/^### (\S+)/gm)].map((match) => match[1]), ["LINK-3", "LINK-4", "LINK-5", "LINK-6"])
    assert.equal(sectionOf("LINK-4"), CHANGED.replace("## Sharing\n\n", "").trimEnd())
    assert.doesNotMatch(sectionOf("LINK-3")!, /Affected/)
    assert.match(testsOf("pages.md"), /^# Tests: Pages\n\n### PAGE-1 See a page\n> It opens\.\n\n- \*\*PAGE-1-1\*\*/)
  })

  test("the tests of a removed behaviour go, and so does a file without tests", () => {
    writeFileSync(join(tree, "tests", "sharing.md"), TREE_TESTS.split("\n### LINK-5")[0])
    merge(feature("F-1", "## REMOVED\n\n### LINK-4 Links expire\n", "## Sharing\n\n### LINK-4 Links expire\n> x\n\n- **LINK-4-3** (gone) Open an old link → it opens\n", "LINK-4-3"))
    assert.deepEqual(readdirSync(join(tree, "tests")), [])
  })

  test("only what is settled: an unclear or skipped test stays behind, also when the old tests go with it; numbers stay used", () => {
    const list = `${CHANGED.replace("**LINK-4-2**", "**LINK-4-2** (unclear)").replace("**LINK-4-3**", "**LINK-4-3** (skipped)")}\n## Acceptance criteria\n\n- It holds — F-1-C1\n\n### Tests of a criterion alone\n\n- **F-1-C1** Look → fine\n\n## Left out\n\n- **F-1-O1** (left out) Look → none\n`
    merge(feature("F-1", EXPIRE(14), list, "LINK-4-3"))
    assert.equal(sectionOf("LINK-4"), "### LINK-4 Links expire\n> After 14 days a link no longer works.\n\nNumbers used before: 1, 2, 3")
    assert.doesNotMatch(testsOf(), /F-1-/)
  })

  test("a list without a place in the docs tree yet makes the folder", () => {
    rmSync(join(tree, "tests"), { recursive: true })
    merge(feature("F-1", EXPIRE(14), CHANGED, "LINK-4-3"))
    assert.match(testsOf(), /LINK-4-3/)
  })

  test("a feature without a list leaves the tests alone", () => {
    const folder = feature("F-1", EXPIRE(14), CHANGED)
    rmSync(join(folder, "tests.md"))
    merge(folder)
    assert.equal(testsOf(), TREE_TESTS)
  })
})

describe("a behaviour the feature only affects", () => {
  const AFFECTED = (days: number, more: string) => `## Sharing\n\n### LINK-4 Links expire\n> After ${days} days a link no longer works.\n\nAffected: x\n\n${more}`
  const NO_CHANGE = "No behaviour changes.\n"

  test("keeps the tests of the feature that changed it, and gets only the new ones", () => {
    merge(feature("F-1", EXPIRE(14), "## Sharing\n\n### LINK-4 Links expire\n> After 14 days a link no longer works.\n\n- **LINK-4-1** 13 days old, open it → the page opens\n- **LINK-4-2** 14 days old, open it → \"expired\"\n"))
    const folder = feature("F-2", NO_CHANGE, AFFECTED(7, '- **LINK-4-1** 6 days old, open it → the page opens\n- **LINK-4-2** 7 days old, open it → "expired"\n- **LINK-4-3** Copy an old one → a warning\n'), "LINK-4-3")
    const out = merge(folder)
    const after = '### LINK-4 Links expire\n> After 14 days a link no longer works.\n\n- **LINK-4-1** 13 days old, open it → the page opens\n- **LINK-4-2** 14 days old, open it → "expired"\n- **LINK-4-3** Copy an old one → a warning'
    assert.equal(sectionOf("LINK-4"), after)
    assert.match(out, /not taken: the test LINK-4-2 "7 days old[^\n]*another feature/)
    merge(folder)
    assert.equal(sectionOf("LINK-4"), after)
  })

  test("two features that each add a test: both stay", () => {
    const old = '- **LINK-4-1** 6 days old, open it → the page opens\n- **LINK-4-2** 7 days old, open it → "expired"\n'
    merge(feature("F-1", NO_CHANGE, AFFECTED(7, `${old}- **LINK-4-3** Copy an old one → a warning\n`), "LINK-4-3"))
    const out = merge(feature("F-2", NO_CHANGE, AFFECTED(7, `${old}- **LINK-4-3** Print an old one → a hint\n`), "LINK-4-3"))
    assert.match(sectionOf("LINK-4")!, /LINK-4-3\*\* Copy an old one[^\n]*\n- \*\*LINK-4-4\*\* Print/)
    assert.match(out, /renumbered: LINK-4-3 is now LINK-4-4/)
    assert.doesNotMatch(out, /replaced|not taken/)
  })

  test("the feature can give an existing test another result, and take one out", () => {
    merge(feature("F-1", NO_CHANGE, AFFECTED(7, '- **LINK-4-1** 6 days old, open it → the page opens with a hint\n\nNumbers used before: 2\n')))
    assert.equal(sectionOf("LINK-4"), "### LINK-4 Links expire\n> After 7 days a link no longer works.\n\n- **LINK-4-1** 6 days old, open it → the page opens with a hint\n\nNumbers used before: 2")
  })
})

describe("merged again", () => {
  test("nothing changes; and what left the change in between has its old tests back", () => {
    const folder = feature("F-1", EXPIRE(14), CHANGED, "LINK-4-3")
    merge(folder)
    const once = testsOf()
    merge(folder)
    assert.equal(testsOf(), once)
    feature("F-1", "## MODIFIED\n\n### LINK-5 Rename a link\nTwo clicks.\n", "## Sharing\n\n### LINK-5 Rename a link\n> Two clicks.\n\n- **LINK-5-1** Rename it with two clicks → the new name\n")
    merge(folder)
    assert.equal(sectionOf("LINK-4"), TREE_TESTS.split(/\n(?=### )/)[1].trimEnd())
    assert.match(sectionOf("LINK-5")!, /two clicks/)
  })

  test("two features with the same new number: the second gets the next one, in its own list too, and the lost test is named", () => {
    merge(feature("F-1", EXPIRE(14), CHANGED, "LINK-4-3"))
    const second = feature("F-2", EXPIRE(30), `## Sharing\n\n### LINK-4 Links expire\n> After 30 days a link no longer works.\n\n- **LINK-4-1** 29 days old → opens\n- **LINK-4-3** 30 days old → "gone"\n\nNumbers used before: 2\n\n## Acceptance criteria\n\n- It ends — LINK-4-3\n`, "LINK-4-3")
    const out = merge(second)
    assert.match(out, /^renumbered: LINK-4-3 is now LINK-4-4$/m)
    assert.match(out, /^replaced: the test LINK-4-3 "13 days old, open it → the page opens", from another feature$/m)
    assert.equal(sectionOf("LINK-4"), `### LINK-4 Links expire\n> After 30 days a link no longer works.\n\n- **LINK-4-1** 29 days old → opens\n- **LINK-4-4** 30 days old → "gone"\n\nNumbers used before: 2, 3`)
    assert.match(readFileSync(join(second, "tests.md"), "utf8"), /new here: LINK-4-4 -->[\s\S]*\*\*LINK-4-4\*\* 30 days old[\s\S]*- It ends — LINK-4-4$/m)
    const once = testsOf()
    assert.doesNotMatch(merge(second), /renumbered|replaced/)
    assert.equal(testsOf(), once)
  })

  test("a behaviour the merge leaves to another feature keeps that feature's tests", () => {
    const first = feature("F-1", EXPIRE(14), CHANGED, "LINK-4-3")
    merge(first)
    merge(feature("F-2", EXPIRE(30), `## Sharing\n\n### LINK-4 Links expire\n> After 30 days a link no longer works.\n\n- **LINK-4-1** 29 days old → opens\n\nNumbers used before: 2, 3\n`))
    const second = testsOf()
    assert.match(merge(first), /^kept: LINK-4/m)
    assert.equal(testsOf(), second)
  })
})

test("what another feature did since the first merge stays known in the second", () => {
  const first = feature("F-1", EXPIRE(14), CHANGED, "LINK-4-3")
  merge(first)
  merge(feature("F-2", EXPIRE(30), `## Sharing\n\n### LINK-4 Links expire\n> After 30 days a link no longer works.\n\n- **LINK-4-4** 30 days old → "gone"\n\nNumbers used before: 1, 2, 3\n`, "LINK-4-4"))
  feature("F-1", EXPIRE(15), CHANGED.replace("After 14", "After 15"), "LINK-4-3")
  assert.match(merge(first), /^replaced: the test LINK-4-4 /m)
  assert.match(sectionOf("LINK-4")!, /Numbers used before: 1, 4$/)
})

test("a behaviour left to a feature without a list keeps its tests", () => {
  const first = feature("F-1", EXPIRE(14), CHANGED, "LINK-4-3")
  merge(first)
  const once = testsOf()
  const second = feature("F-2", EXPIRE(30), "")
  rmSync(join(second, "tests.md"))
  merge(second)
  assert.match(merge(first), /^kept: LINK-4/m)
  assert.equal(testsOf(), once)
})

test("the docs tree reads the same with and without the tests", () => {
  const withTests = readTree(tree)
  const change = parseChange(`# Change: x\n\n${EXPIRE(7)}`)
  assert.equal(holdsChange(change, withTests), true)
  rmSync(join(tree, "tests"), { recursive: true })
  assert.deepEqual(readTree(tree), withTests)
})

test("the list says which tests are new in the feature, also after a second round and after the merge", () => {
  const folder = feature("F-1", EXPIRE(14), CHANGED)
  rmSync(join(folder, "tests.md"))
  writeFileSync(join(folder, "spec.md"), "# Spec: x\n\nFeature: F-1 · Version: 1\n\n## Acceptance criteria\n")
  const tests = (...args: string[]) => spawnSync(process.execPath, [join(SCRIPTS, "tests.ts"), args[0], folder, tree, ...args.slice(1)], { encoding: "utf8" })
  const draft = join(dir, "draft.md")
  writeFileSync(draft, "### LINK-4\n- **LINK-4-2** 14 days old → expired\n- **new** 13 days old → opens\n")
  assert.equal(tests("take", draft).status, 0)
  const list = () => readFileSync(join(folder, "tests.md"), "utf8")
  assert.match(list(), /<!-- new here: LINK-4-3 -->/)
  merge(folder)
  assert.equal(tests("check").stdout, "")
  writeFileSync(draft, "### LINK-4\n- **LINK-4-3** 13 days and 23 hours old → opens\n- **new** 14 days old → gone\n")
  assert.equal(tests("take", draft).status, 0)
  assert.match(list(), /<!-- new here: LINK-4-3, LINK-4-4 -->/)
  assert.match(list(), /Numbers used before: 1, 2$/m)
})

describe("the runs reach the workspace", () => {
  const check = (command: string, where: string, ...args: string[]) => spawnSync(process.execPath, [join(SCRIPTS, "spec-check.ts"), command, where, ...args], { encoding: "utf8" })

  test("the last verdicts and decisions of the lasting tests, once; an overruled one stays overruled", () => {
    const folder = feature("F-1", EXPIRE(14), `${CHANGED}\n## Left out\n\n- **F-1-O1** (left out) Look → none\n`, "LINK-4-3")
    const draft = join(dir, "draft.md")
    writeFileSync(draft, `- LINK-4-2 — deviation — a.ts:1\n  Says: a\n  Does: b\n  Means: c\n  Suggestion: d\n- LINK-4-3 — as expected — a.ts:2\n- F-1-O1 — as expected — a.ts:3\n`)
    assert.equal(check("save", folder, tree, draft, "--state", "shop, main, abc").status, 0)
    check("open", folder, tree)
    check("decide", folder, tree, "1=overruled")
    merge(folder)
    const runs = readdirSync(join(folder, "checks"))
    assert.equal(check("hand-over", folder, dir, tree).status, 0)
    const run = readFileSync(join(dir, "checks", "run-1.md"), "utf8")
    assert.match(run, /Checked: F-1, shop, main, abc/)
    assert.doesNotMatch(run, /F-1-O1/)
    assert.match(check("open", dir, tree).stdout, /^as expected: 2\npoints open: 0\n/)
    assert.doesNotMatch(check("todo", dir, tree, "--all").stdout, /LINK-4-2/)
    assert.equal(check("hand-over", folder, dir, tree).status, 0)
    assert.equal(existsSync(join(dir, "checks", "run-2.md")), false)
    assert.deepEqual(readdirSync(join(folder, "checks")), runs)
  })

  test("a test that got another number keeps its verdict", () => {
    const folder = feature("F-1", EXPIRE(14), CHANGED, "LINK-4-3")
    const draft = join(dir, "draft.md")
    writeFileSync(draft, "- LINK-4-2 — as expected — a.ts:1\n- LINK-4-3 — as expected — a.ts:2\n")
    check("save", folder, tree, draft, "--state", "x")
    writeFileSync(join(folder, "tests.md"), readFileSync(join(folder, "tests.md"), "utf8").replaceAll("LINK-4-3", "LINK-4-9"))
    assert.match(check("open", folder, tree).stdout, /^as expected: 2\n/)
  })

  test("a feature nobody checked hands over nothing", () => {
    assert.equal(check("hand-over", feature("F-1", EXPIRE(14), CHANGED), dir, tree).status, 0)
    assert.equal(existsSync(join(dir, "checks")), false)
  })
})
