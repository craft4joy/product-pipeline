// The tests of the list about the tests next to the docs tree, from the outside.
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, test } from "node:test"

const SCRIPTS = join(import.meta.dirname, "..", "..", "scripts")
const TREE = "# Sharing\n\nCode: LINK\n\nLinks.\n\n### LINK-4 Links expire\nAfter 7 days a link no longer works.\n\n### LINK-5 Rename a link\nA link can be renamed.\n"
const OLD_4 = `- **LINK-4-1** 7 days old, open it → "expired"`
const OLD_5 = `- **LINK-5-1** Rename it → the new name`
const TREE_TESTS = `# Tests: Sharing

### LINK-4 Links expire
> After 7 days a link no longer works.

${OLD_4}

### LINK-5 Rename a link
> A link can be renamed.

${OLD_5}
`
const MODIFIED = "## MODIFIED\n\n### LINK-4 Links expire\nAfter 14 days a link no longer works.\n"
const ADDED = "## ADDED\n\n### LINK-6 Copy a link\nOne click copies it.\n\n### PAGE-1 See a page\nIt opens.\nNew capability: Pages\n"
const section4 = (tests: string) => `### LINK-4 Links expire\n> After 14 days a link no longer works.\n\n${tests}\n`
const NEW_4 = `- **LINK-4-2** 14 days old, open it → "expired"`
const section6 = (tests: string) => `### LINK-6 Copy a link\n> One click copies it.\n\n${tests}\n`
const NEW_6 = "- **LINK-6-1** Click → copied"
const PAGES = "## Pages\n\n### PAGE-1 See a page\n> It opens.\n\n- **PAGE-1-1** Open → it is there\n"

let root: string
let tree: string
let feature: string
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "pp-list3-tree-"))
  tree = join(root, "docs", "behaviour")
  feature = join(root, "features", "open", "F-1")
  mkdirSync(join(tree, "tests"), { recursive: true })
  mkdirSync(feature, { recursive: true })
  writeFileSync(join(tree, "sharing.md"), TREE)
  writeFileSync(join(tree, "tests", "sharing.md"), TREE_TESTS)
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

function write(change: string, tests: string, fresh: string): void {
  writeFileSync(join(feature, "change.md"), `# Change: x\n\nFeature: F-1\n\n${change}`)
  writeFileSync(join(feature, "tests.md"), `# Tests: x\n\nFeature: F-1 · Spec version: 1\n\n<!-- new here: ${fresh} -->\n\n${tests}`)
}
const run = (script: string, ...args: string[]) => spawnSync(process.execPath, [join(SCRIPTS, script), ...args], { encoding: "utf8" })
function merge(): void {
  const { status, stdout, stderr } = run("merge-change.ts", feature, tree)
  assert.equal(status, 0, stdout + stderr)
}
/** Every file under a folder with its text. */
const snapshot = (dir: string) =>
  Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name)).sort().map((file) => [file, readFileSync(file, "utf8")]))
const testsFile = (name = "sharing.md") => readFileSync(join(tree, "tests", name), "utf8")
const listFile = () => readFileSync(join(feature, "tests.md"), "utf8")
const idsIn = (text: string) => [...text.matchAll(/^- \*\*([^*]+)\*\*/gm)].map((match) => match[1])

test("TREE-26-1 the list of an open feature lies in the feature folder only before its release", () => {
  writeFileSync(join(feature, "change.md"), `# Change: x\n\nFeature: F-1\n\n${MODIFIED}`)
  writeFileSync(join(feature, "spec.md"), "# Spec: x\n\nFeature: F-1 · Version 1\n")
  writeFileSync(join(root, "draft.md"), `# Tests: x\n\n## Sharing\n\n### LINK-4\n\n- **new** 14 days old, open it → "expired"\n`)
  const docsBefore = snapshot(join(root, "docs"))
  const { status, stdout } = run("tests.ts", "take", feature, tree, join(root, "draft.md"))
  assert.equal(status, 0, stdout)
  assert.match(listFile(), /14 days old, open it → "expired"/)
  assert.deepEqual(snapshot(join(root, "docs")), docsBefore)
})

test("TREE-26-2 the documentation check puts the tests of new and changed behaviours next to the docs, one file per capability, changed ones replacing the old text", () => {
  write(`${ADDED}\n${MODIFIED}`, `## Sharing\n\n${section4(NEW_4)}\n${section6(NEW_6)}\n${PAGES}`, "LINK-4-2, LINK-6-1, PAGE-1-1")
  merge()
  assert.deepEqual(readdirSync(join(tree, "tests")).sort(), ["pages.md", "sharing.md"])
  assert.deepEqual(idsIn(testsFile()), ["LINK-4-2", "LINK-5-1", "LINK-6-1"])
  assert.deepEqual(idsIn(testsFile("pages.md")), ["PAGE-1-1"])
  assert.match(testsFile(), /After 14 days/)
  assert.doesNotMatch(testsFile(), /7 days/)
})

test("TREE-26-3 the tests of a removed behaviour are gone next to the docs", () => {
  write("## REMOVED\n\n### LINK-4 Links expire\n", `## Sharing\n\n### LINK-4 Links expire\n> After 7 days a link no longer works.\n\n- **LINK-4-3** (gone) Open an old link → it opens\n`, "LINK-4-3")
  merge()
  assert.deepEqual(idsIn(testsFile()), ["LINK-5-1"])
  assert.doesNotMatch(testsFile(), /LINK-4/)
})

test("TREE-26-4 when the new test of a changed behaviour is unclear, the old one is removed and the unclear one stays in the feature folder only", () => {
  write(MODIFIED, `## Sharing\n\n${section4("- **LINK-4-2** (unclear) Open an old link → ? What is shown?")}`, "LINK-4-2")
  merge()
  assert.deepEqual(idsIn(testsFile()), ["LINK-5-1"])
  assert.deepEqual(idsIn(listFile()), ["LINK-4-2"])
})

test("TREE-26-5 a changed behaviour that was not built keeps its old tests next to the docs, and the new ones stay in the feature folder", () => {
  // As a build leaves it: the new test is marked skipped (build-check.md), and the change and the spec no longer hold the behaviour (spec-generate)
  write(ADDED.split("\n### PAGE-1")[0], `## Sharing\n\n${section4(NEW_4.replace("**LINK-4-2**", "**LINK-4-2** (skipped)"))}\n${section6(NEW_6)}`, "LINK-4-2, LINK-6-1")
  merge()
  assert.ok(testsFile().includes(OLD_4), `the old test of LINK-4 is gone:\n${testsFile()}`)
  assert.ok(!testsFile().includes("LINK-4-2** "), "the new test stands next to the docs")
  assert.deepEqual(idsIn(listFile()).sort(), ["LINK-4-2", "LINK-6-1"])
})

test("TREE-26-6 the tests of an acceptance criterion alone stay in the feature folder", () => {
  write(MODIFIED, `## Sharing\n\n${section4(NEW_4)}\n## Acceptance criteria\n\n- The help names it — F-1-C1\n\n### Tests of a criterion alone\n\n- **F-1-C1** Open the help → it says "14 days"\n`, "LINK-4-2")
  merge()
  assert.deepEqual(idsIn(testsFile()), ["LINK-4-2", "LINK-5-1"])
  assert.doesNotMatch(testsFile(), /F-1-C1|help/)
  assert.ok(idsIn(listFile()).includes("F-1-C1"))
})

test("TREE-26-7 the unclear test of an added behaviour stays in the feature folder only", () => {
  write(ADDED.split("\n### PAGE-1")[0], `## Sharing\n\n${section6(`${NEW_6}\n- **LINK-6-2** (unclear) Click twice → ? Copied twice?`)}`, "LINK-6-1, LINK-6-2")
  merge()
  assert.deepEqual(idsIn(testsFile()), ["LINK-4-1", "LINK-5-1", "LINK-6-1"])
  assert.ok(idsIn(listFile()).includes("LINK-6-2"))
})

test("TREE-11-1 a documentation check with a change that does not fit changes neither the docs nor the tests next to them", () => {
  const tests = `## Sharing\n\n${section4(NEW_4)}`
  const before = snapshot(join(root, "docs"))
  write(`${MODIFIED}\n### LINK-9 Nothing there\nIt does not exist.\n`, tests, "LINK-4-2")
  const { status, stderr } = run("merge-change.ts", feature, tree)
  assert.equal(status, 1)
  assert.match(stderr, /LINK-9/)
  assert.deepEqual(snapshot(join(root, "docs")), before)
  assert.ok(!existsSync(join(feature, "tests-record.json")))
  // the same without the part that does not fit does go in
  write(MODIFIED, tests, "LINK-4-2")
  merge()
  assert.deepEqual(idsIn(testsFile()), ["LINK-4-2", "LINK-5-1"])
})

test("TREE-17-1 run again after a round of changes, the tests are those of the current version, none twice and none left over", () => {
  write(`${ADDED}\n${MODIFIED}`, `## Sharing\n\n${section4(NEW_4)}\n${section6(NEW_6)}\n${PAGES}`, "LINK-4-2, LINK-6-1, PAGE-1-1")
  merge()
  // the round: the page is dropped, the limit of LINK-4 gets another test, LINK-6 keeps its one
  write(`${ADDED.split("\n### PAGE-1")[0]}\n${MODIFIED}`, `## Sharing\n\n${section4(`- **LINK-4-3** 13 days old, open it → the page opens\n\nNumbers used before: 1, 2`)}\n${section6(NEW_6)}`, "LINK-4-3, LINK-6-1")
  merge()
  assert.deepEqual(idsIn(testsFile()), ["LINK-4-3", "LINK-5-1", "LINK-6-1"])
  assert.deepEqual(readdirSync(join(tree, "tests")), ["sharing.md"])
  const once = snapshot(join(root, "docs"))
  merge()
  assert.deepEqual(snapshot(join(root, "docs")), once)
})
