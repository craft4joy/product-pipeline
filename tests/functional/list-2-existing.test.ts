import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative } from "node:path"
import { afterEach, beforeEach, test } from "node:test"

const SCRIPTS = join(import.meta.dirname, "..", "..", "scripts")

const SHARING = `# Sharing

Code: LINK

Links.

### LINK-4 Links expire
After 14 days a link no longer works.

### LINK-7 Copy a link
A link can be copied with one click.

### LINK-8 Short links
A link can be shortened.
`
const LOGIN = `# Login

Code: LOGIN

People.

### LOGIN-1 Sign in
A user signs in with a password.
`
const EXISTING = `# Tests: Sharing

### LINK-4 Links expire
> After 14 days a link no longer works.

- **LINK-4-1** A link is 14 days old, open it → it is expired
`

let workspace: string
let tree: string
beforeEach(() => {
  workspace = mkdtempSync(join(tmpdir(), "pp-list-2-tree-"))
  tree = join(workspace, "docs", "behaviour")
  write(join(tree, "sharing.md"), SHARING)
  write(join(tree, "login.md"), LOGIN)
  write(join(tree, "tests", "sharing.md"), EXISTING)
})
afterEach(() => rmSync(workspace, { recursive: true, force: true }))

function write(file: string, text: string) {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text)
}
const read = (file: string) => readFileSync(file, "utf8")
function run(script: string, ...args: string[]) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(SCRIPTS, script), ...args], { encoding: "utf8" })
  return { status, out: stdout.trimEnd(), err: stderr }
}
function ok(script: string, ...args: string[]): string {
  const { status, out, err } = run(script, ...args)
  assert.equal(status, 0, `${out}\n${err}`)
  return out
}
const snapshot = () =>
  Object.fromEntries(
    readdirSync(workspace, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name))
      .sort()
      .map((file) => [relative(workspace, file), read(file)]),
  )
const sectionOf = (id: string) => read(join(tree, "tests", "sharing.md")).split(/\n(?=### )/).find((text) => text.startsWith(`### ${id} `))?.trimEnd()

function take(draft: string) {
  const file = join(workspace, "draft.md")
  writeFileSync(file, draft)
  return run("tests.ts", "take", "--tree", tree, file)
}
const DRAFT_LINK_7 = "## Sharing\n\n### LINK-7 Copy a link\n> A link can be copied with one click.\n\n- **new-1** Click copy → the link is copied\n"

test("CHECK-32-1 for each capability it is shown how many behaviours have tests and how many don't, as the docs tree has them", () => {
  assert.equal(ok("tests.ts", "count", tree), "Login: 0 with tests, 1 without\nSharing: 1 with tests, 2 without\nin all: 1 with tests, 3 without")
})

test("CHECK-33-6 asking for the missing tests of a capability leaves the tests that are there as they are", () => {
  const before = sectionOf("LINK-4")
  const due = ok("tests.ts", "due", "--tree", tree, "Sharing", workspace)
  assert.match(due, /### LINK-7 /)
  assert.match(due, /### LINK-8 /)
  assert.doesNotMatch(due, /LINK-4/)

  // a draft that writes them again is refused, and nothing is written
  const whole = snapshot()
  const again = take(`${DRAFT_LINK_7}\n### LINK-4 Links expire\n> After 14 days a link no longer works.\n\n- **new-2** Another → test\n`)
  assert.equal(again.status, 1, again.out)
  assert.deepEqual({ ...snapshot(), "draft.md": "" }, { ...whole, "draft.md": "" })

  const taken = take(DRAFT_LINK_7)
  assert.equal(taken.status, 0, taken.out + taken.err)
  assert.match(sectionOf("LINK-7")!, /\*\*LINK-7-1\*\* Click copy → the link is copied/)
  assert.equal(sectionOf("LINK-4"), before)
})

test("CHECK-33-9 asking for a capability that does not exist names the ones there are and does nothing", () => {
  ok("tests.ts", "count", tree, "Sharing")
  const before = snapshot()
  for (const args of [["count", tree, "Billing"], ["due", "--tree", tree, "Billing", workspace]]) {
    const { status, out } = run("tests.ts", ...args)
    assert.equal(status, 1, out)
    assert.match(out, /Billing: there is no such capability; there are Login, Sharing/)
  }
  assert.deepEqual(snapshot(), before)
})

test("CHECK-33-11 when every behaviour has a test, it says that none is without and creates nothing", () => {
  write(join(tree, "login.md"), "# Login\n\nCode: LOGIN\n\nPeople.\n")
  write(join(tree, "sharing.md"), SHARING.split("\n### LINK-7")[0])
  const before = snapshot()
  assert.match(ok("tests.ts", "count", tree), /^in all: 1 with tests, 0 without$/m)
  assert.equal(ok("tests.ts", "due", "--tree", tree, "all", workspace), "Nothing to write.")
  assert.deepEqual(snapshot(), before)
})

test("CHECK-37-7 a difference the PM calls fine counts as overruled and is not listed as a gap again", () => {
  const draft = join(workspace, "verdicts.md")
  writeFileSync(draft, "- LINK-4-1 — deviation — src/link.ts:30\n  Says: a\n  Does: b\n  Means: c\n  Suggestion: the spec is right\n")
  const save = () => ok("spec-check.ts", "save", workspace, tree, draft, "--state", "shop, main, abc1234", "--all", "--only", "LINK-4-1")
  save()
  assert.match(ok("spec-check.ts", "open", workspace, tree), /^1\. gap,/m)
  ok("spec-check.ts", "decide", workspace, tree, "1=overruled")
  assert.equal(ok("spec-check.ts", "todo", workspace, tree, "--all"), "Nothing to check.")

  // the same difference found by a later run is not a gap again
  ok("spec-check.ts", "save", workspace, tree, draft, "--state", "shop, main, def5678")
  const shown = ok("spec-check.ts", "open", workspace, tree)
  assert.doesNotMatch(shown, /^\d+\. gap,/m)
  assert.match(shown, /^points open: 0$/m)
  assert.match(shown, /^as expected: 1$/m)
})

test("CHECK-38-5 merging an open feature replaces the tests a run of missing tests wrote for the same behaviour", () => {
  const run1 = take(DRAFT_LINK_7)
  assert.equal(run1.status, 0, run1.out + run1.err)
  const feature = join(workspace, "features", "open", "F-31")
  write(join(feature, "change.md"), "# Change: x\n\n## MODIFIED\n\n### LINK-7 Copy a link\nA link is copied with a long press.\n")
  write(join(feature, "tests.md"), "# Tests: x\n\nFeature: F-31 · Spec version: 1\n\n<!-- new here: LINK-7-2 -->\n\n## Sharing\n\n### LINK-7 Copy a link\n> A link is copied with a long press.\n\n- **LINK-7-2** Press long → the link is copied\n\nNumbers used before: 1\n")
  ok("merge-change.ts", feature, tree)
  const section = sectionOf("LINK-7")!
  assert.match(section, /LINK-7-2\*\* Press long → the link is copied/)
  assert.doesNotMatch(section, /Click copy/)
  assert.match(sectionOf("LINK-4")!, /LINK-4-1/)
})
