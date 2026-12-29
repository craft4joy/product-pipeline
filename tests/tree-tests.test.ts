import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, before, beforeEach, describe, test } from "node:test"

const SCRIPTS = join(import.meta.dirname, "..", "scripts")
const SHARING = `# Sharing

Code: LINK

### LINK-4 Links expire
After 14 days a link no longer works.
Reason: old links leak.

### LINK-7 Copy a link
A link can be copied with one click.

### LINK-8 Short links
A link can be shortened.
`
const LOGIN = `# Login

Code: LOGIN

### LOGIN-1 Sign in
A user signs in with a password.
`
const SHARING_TESTS = `# Tests: Sharing

### LINK-4 Links expire
> After 14 days a link no longer works.

- **LINK-4-1** A link is 14 days old, open it → it is expired

Numbers used before: 2

### LINK-8 Short links

Numbers used before: 1, 2
`
let root: string
let workspace: string
let tree: string
before(() => (root = mkdtempSync(join(tmpdir(), "pp tree-tests-"))))
after(() => rmSync(root, { recursive: true, force: true }))
beforeEach(() => {
  workspace = mkdtempSync(join(root, "case-"))
  tree = join(workspace, "docs", "behaviour")
  mkdirSync(join(tree, "tests"), { recursive: true })
  writeFileSync(join(tree, "sharing.md"), SHARING)
  writeFileSync(join(tree, "login.md"), LOGIN)
  writeFileSync(join(tree, "tests", "sharing.md"), SHARING_TESTS)
})
function run(...args: string[]) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(SCRIPTS, "tests.ts"), ...args], { encoding: "utf8" })
  return { status, out: stdout.trimEnd(), err: stderr }
}
function take(draft: string) {
  const file = join(workspace, "draft.md")
  writeFileSync(file, draft)
  return run("take", "--tree", tree, file)
}
const testsOf = (name: string) => readFileSync(join(tree, "tests", name), "utf8")

describe("which behaviours have no test", () => {
  test("counts for each capability, and the sum is all behaviours of the tree", () => {
    assert.deepEqual(run("count", tree), { status: 0, out: "Login: 0 with tests, 1 without\nSharing: 1 with tests, 2 without\nin all: 1 with tests, 3 without", err: "" })
  })

  test("a capability without a behaviour", () => {
    writeFileSync(join(tree, "empty.md"), "# Search\n\nCode: FIND\n")
    assert.match(run("count", tree, "search").out, /^Search: 0 with tests, 0 without$/m)
  })

  test("only what is named; a name that isn't there names what there is", () => {
    assert.equal(run("count", tree, "Login").out, "Login: 0 with tests, 1 without\nin all: 0 with tests, 1 without")
    const { status, out } = run("count", tree, "Login", "Billing")
    assert.equal(status, 1)
    assert.match(out, /Billing[^\n]*Login, Sharing/)
  })

  test("without a docs tree it says so", () => {
    const { status, out } = run("count", join(workspace, "nothing"))
    assert.equal(status, 1)
    assert.match(out, /no docs tree/)
  })
})

describe("the tests of existing behaviours", () => {
  test("what is due: only behaviours without tests, without their reasons", () => {
    const { out } = run("due", "--tree", tree, "Sharing", workspace)
    assert.match(out, /### LINK-7 Copy a link\n> A link can be copied/)
    assert.match(out, /LINK-8/)
    assert.doesNotMatch(out, /LINK-4|LOGIN|Reason/)
  })

  test("a behaviour can be named, also one that has tests", () => assert.match(run("due", "--tree", tree, "LINK-4", workspace).out, /LINK-4-1.*it is expired/))

  test("nothing is left", () => {
    take("### LOGIN-1\n- **new** Sign in with the right password → the start page opens\n")
    assert.equal(run("due", "--tree", tree, "Login", workspace).out, "Nothing to write.")
  })

  test("writes only the file of that capability, in the order of the tree, with new numbers", () => {
    const { status, out } = take("### LINK-8\n- **new-1** Shorten a link → a short one stands there\n- **new-2** (performance) Shorten 100 links → within 1 second\n\n### LINK-7\n- **new** Copy a link → it is copied\n")
    assert.equal(status, 0, out)
    assert.equal(out, "Written: 3 tests.")
    assert.equal(
      testsOf("sharing.md"),
      `# Tests: Sharing

### LINK-4 Links expire
> After 14 days a link no longer works.

- **LINK-4-1** A link is 14 days old, open it → it is expired

Numbers used before: 2

### LINK-7 Copy a link
> A link can be copied with one click.

- **LINK-7-1** Copy a link → it is copied

### LINK-8 Short links
> A link can be shortened.

- **LINK-8-3** Shorten a link → a short one stands there
- **LINK-8-4** (performance) Shorten 100 links → within 1 second

Numbers used before: 1, 2
`,
    )
    assert.equal(existsSync(join(tree, "tests", "login.md")), false)
  })

  test("refuses what isn't settled, belongs to a feature, or has tests already, and then writes nothing", () => {
    for (const [draft, problem] of [
      ["### LINK-7\n- **new** (unclear) Copy an expired link → ? What is copied?\n", /LINK-7 Copy a link: .*unclear/],
      ["### LINK-7\n- **new** (gone) Copy → no\n", /LINK-7 Copy a link: .*gone/],
      ["### LINK-7\n- **new** Copy a link\n", /LINK-7 Copy a link: .*no expected result/],
      ["### LINK-7\n- **LINK-7-9** Copy a link → it is copied\n", /LINK-7-9 is not there/],
      ["### LINK-7\n", /LINK-7 Copy a link: has no test/],
      ["### LINK-4\n- **new** Open it → gone\n", /LINK-4 Links expire: has tests already/],
      ["### LINK-9\n- **new** a → b\n", /LINK-9: .*docs tree/],
      ["### LINK-7\n- **new** a → b\n\n### LINK-7\n- **new** c → d\n", /LINK-7 Copy a link: stands twice/],
      ["### LINK-7\n- **new** a → b\nsomething else\n", /not understood: something else/],
      ["### LINK-7\n- **new** a → b\n\n## Left out\n- **new** c → d\n", /only for a feature/],
    ] as const) {
      const { status, out } = take(draft)
      assert.equal(status, 1, draft)
      assert.match(out, problem)
      assert.equal(testsOf("sharing.md"), SHARING_TESTS)
    }
  })

  test("a behaviour whose text was corrected takes new tests; what stays keeps its number", () => {
    writeFileSync(join(tree, "sharing.md"), SHARING.replace("14 days a link", "15 days a link"))
    const { status, out } = take("### LINK-4\n- **new** A link is 15 days old, open it → it is expired\n")
    assert.equal(status, 0, out)
    assert.match(testsOf("sharing.md"), /> After 15 days[^\n]*\n\n- \*\*LINK-4-3\*\* A link is 15 days old[^\n]*\n\nNumbers used before: 1, 2\n/)
  })
})

describe("a point the PM ignored", () => {
  test("is noted once in the workspace and is not to be asked again", () => {
    assert.equal(run("ignore", workspace, "LINK-7", "What is copied from\nan expired link?").status, 0)
    run("ignore", workspace, "LINK-7", "What is copied from an expired link?")
    run("ignore", workspace, "LOGIN-1", "What after five wrong passwords?")
    assert.equal(readFileSync(join(workspace, "checks", "ignored.md"), "utf8").match(/expired link/g)?.length, 1)
    for (let time = 0; time < 2; time++) {
      const { out } = run("due", "--tree", tree, "Sharing", workspace)
      assert.match(out, /Not to ask:\n- LINK-7: What is copied from an expired link\?$/)
    }
  })

  test("needs the ID of a behaviour", () => assert.equal(run("ignore", workspace, "Sharing", "x").status, 2))
})

describe("existing tests against the code", () => {
  const compare = (...args: string[]) => run("compare", "--tree", tree, workspace, ...args)
  test("only the named capabilities, and which tests have no functional test", () => {
    take("### LOGIN-1\n- **new** a → b\n")
    take("### LINK-7\n- **new** c → d\n")
    const code = join(workspace, "functional")
    mkdirSync(code)
    writeFileSync(join(code, "a.test.ts"), `test("LINK-7-1 copied")`)
    const { status, out } = compare("Sharing", code)
    assert.equal(status, 1)
    assert.match(out, /^missing: LINK-4-1/m)
    assert.match(out, /^without a functional test: LINK-4-1$/m)
    assert.match(out, /^run by a computer: 1$/m)
    assert.doesNotMatch(out, /LOGIN|on no list/)
    assert.match(compare("all", code).out, /^without a functional test: LOGIN-1-1,LINK-4-1$/m)
  })

  test("a test with an older verdict still stands among those without a functional test", () => {
    const draft = join(workspace, "verdicts.md")
    writeFileSync(draft, "- LINK-4-1 — as expected — links.ts:3\n")
    const saved = spawnSync(process.execPath, [join(SCRIPTS, "spec-check.ts"), "save", workspace, tree, draft, "--state", "shop, main, abc", "--only", "Sharing"], { encoding: "utf8" })
    assert.equal(saved.status, 0, saved.stdout + saved.stderr)
    const { status, out } = compare("Sharing")
    assert.equal(status, 0)
    assert.match(out, /^without a functional test: LINK-4-1$/m)
    assert.match(out, /^judged by an AI: 1$/m)
  })

  test("a capability that isn't there names what there is", () => assert.match(compare("Billing").out, /Billing[^\n]*Login, Sharing/))
})
