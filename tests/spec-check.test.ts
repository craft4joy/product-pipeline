import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, before, beforeEach, describe, test } from "node:test"

const SCRIPT = join(import.meta.dirname, "..", "scripts", "spec-check.ts")
const LIST = `# Tests: Links

Feature: F-31 · Spec version: 1

## Sharing

### LINK-4 Links expire
> After 14 days a link no longer works.

- **LINK-4-1** 13 days old, open it → the page opens
- **LINK-4-2** 14 days old, open it → "expired"

### LINK-7 Copy a link
> One click.

- **LINK-7-1** (unclear) Copy a dead link → ? What happens?

## Sign-in

### SIGN-1 Sign in
> With a password.

- **SIGN-1-1** Right password → signed in
- **SIGN-1-2** (skipped) Wrong password → refused
`
const FOUR = (word: string) => `\n  Says: says ${word}\n  Does: does ${word}\n  Means: means ${word}\n  Suggestion: the spec is right`
const DRAFT = `- LINK-4-1 — as expected — src/link.ts:12
- LINK-4-2 — deviation — src/link.ts:30${FOUR("late")}
- LINK-7-1 — spec unclear — src/copy.ts:3${FOUR("dead")}
- SIGN-1-1 — can't be told from the code
- more than the spec — src/admin.ts:1${FOUR("admin")}
`

let root: string
let feature: string
let docs: string
before(() => (root = realpathSync(mkdtempSync(join(tmpdir(), "pp check-")))))
after(() => rmSync(root, { recursive: true, force: true }))
beforeEach(() => {
  const dir = mkdtempSync(join(root, "case-"))
  feature = join(dir, "F-31")
  docs = join(dir, "docs", "behaviour")
  mkdirSync(feature)
  mkdirSync(docs, { recursive: true })
  writeFileSync(join(feature, "tests.md"), LIST)
})

function call(command: string, ...args: string[]) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, command, ...args], { encoding: "utf8" })
  return { status, out: stdout.trimEnd(), err: stderr }
}
const on = (command: string, ...args: string[]) => call(command, feature, docs, ...args)
function save(draft: string, ...options: string[]) {
  const file = join(feature, "..", "draft.md")
  writeFileSync(file, draft)
  return on("save", file, "--state", "shop, main, abc1234", ...options)
}
const file = (name: string) => join(feature, "checks", name)
const editList = (from: string, to: string) => writeFileSync(join(feature, "tests.md"), readFileSync(join(feature, "tests.md"), "utf8").replace(from, to))
const idsIn = (text: string) => [...text.matchAll(/\*\*([A-Z]+-\d+-\d+)\*\*/g)].map((match) => match[1])

describe("saving a run", () => {
  test("holds the date, the state of the code and each test's fingerprint; an earlier run is never changed", () => {
    assert.equal(save(DRAFT).status, 0)
    const first = readFileSync(file("run-1.md"), "utf8")
    assert.match(first, /^# Check 1\n\nDate: \d{4}-\d\d-\d\d\nChecked: shop, main, abc1234\n\n- LINK-4-1 @[0-9a-f]{8} — as expected — src\/link\.ts:12\n/)
    assert.equal(save(DRAFT.replace(/- more than[\s\S]*/, "").replace("- LINK-4-1 — as expected — src/link.ts:12\n", "")).status, 0)
    assert.equal(readFileSync(file("run-1.md"), "utf8"), first)
    assert.ok(existsSync(file("run-2.md")))
  })

  const broken: [string, string, string, RegExp][] = [
    ["an unknown verdict", "— as expected", "— fine", /LINK-4-1.*fine/],
    ["a verdict without a place", " — src/link.ts:12", "", /LINK-4-1.*place/],
    ["a gap without its four lines", "\n  Means: means late", "", /LINK-4-2.*Means/],
    ["a test twice", "- SIGN-1-1", "- LINK-4-1", /LINK-4-1.*twice/],
    ["a test without a verdict", "- SIGN-1-1 — can't be told from the code\n", "", /SIGN-1-1.*no verdict/],
    ["a test nobody knows", "- SIGN-1-1", "- SIGN-1-9", /SIGN-1-9/],
    ["an unclear test that is as expected", "- LINK-7-1 — spec unclear", "- LINK-7-1 — as expected", /LINK-7-1.*spec unclear/],
    ["a line it can't read", "- SIGN-1-1 —", "* SIGN-1-1 —", /not understood/],
  ]
  for (const [name, from, to, message] of broken)
    test(`${name} is refused, and nothing is written`, () => {
      const { status, out } = save(DRAFT.replace(from, to))
      assert.equal(status, 1, out)
      assert.match(out, message)
      assert.equal(existsSync(join(feature, "checks")), false)
    })

  test("the drafts of several checkers make one run", () => {
    const [a, b] = DRAFT.split("- SIGN-1-1")
    const second = join(feature, "..", "second.md")
    writeFileSync(second, `- SIGN-1-1${b}`)
    assert.equal(save(a, second).status, 0)
    assert.match(readFileSync(file("run-1.md"), "utf8"), /SIGN-1-1/)
  })
})

describe("what to check", () => {
  test("everything first, without what the build skipped; then what is not as expected, new or changed", () => {
    assert.deepEqual(idsIn(on("todo").out), ["LINK-4-1", "LINK-4-2", "LINK-7-1", "SIGN-1-1"])
    save(DRAFT)
    assert.deepEqual(idsIn(on("todo").out), ["LINK-4-2", "LINK-7-1", "SIGN-1-1"])
    assert.deepEqual(idsIn(on("todo", "--all").out), ["LINK-4-1", "LINK-4-2", "LINK-7-1", "SIGN-1-1"])
    editList("the page opens", "the page opens at once")
    assert.deepEqual(idsIn(on("todo").out), ["LINK-4-1", "LINK-4-2", "LINK-7-1", "SIGN-1-1"])
  })

  test("a part, by capability or behaviour; an unknown one names what there is", () => {
    assert.deepEqual(idsIn(on("todo", "--only", "sign-in").out), ["SIGN-1-1"])
    assert.deepEqual(idsIn(on("todo", "--only", "LINK-7, Sign-in").out), ["LINK-7-1", "SIGN-1-1"])
    const { status, out } = on("todo", "--only", "Billing")
    assert.equal(status, 1)
    assert.match(out, /Billing.*Sharing.*Sign-in/s)
    assert.equal(save("- SIGN-1-1 — as expected — a.ts:1\n", "--only", "Sign-in").status, 0)
    assert.match(on("open").out, /not checked: 3/)
  })

  test("after a fix only what had a gap or whose place was touched", () => {
    save(DRAFT)
    const touched = join(feature, "..", "touched")
    writeFileSync(touched, "src/other.ts\n")
    assert.deepEqual(idsIn(on("todo", "--touched", touched).out), ["LINK-4-2"])
    writeFileSync(touched, "src/other.ts\nsrc/link.ts\n")
    assert.deepEqual(idsIn(on("todo", "--touched", touched).out), ["LINK-4-1", "LINK-4-2"])
  })

  test("a changed file counts by its whole name", () => {
    save(DRAFT)
    const touched = join(feature, "..", "touched")
    writeFileSync(touched, "k.ts\nink.ts\n")
    assert.deepEqual(idsIn(on("todo", "--touched", touched).out), ["LINK-4-2"])
    writeFileSync(touched, "link.ts\n")
    assert.deepEqual(idsIn(on("todo", "--touched", touched).out), ["LINK-4-1", "LINK-4-2"])
  })

  test("after a fix a test without a verdict, because a computer runs it, is not picked", () => {
    save("- SIGN-1-1 — as expected — a.ts:1\n", "--only", "Sign-in")
    const touched = join(feature, "..", "touched")
    writeFileSync(touched, "a.ts\n")
    assert.deepEqual(idsIn(on("todo", "--touched", touched).out), ["SIGN-1-1"])
  })

  test("the list is there, but nothing is left to check", () => {
    save(DRAFT)
    on("open")
    on("decide", "1=overruled", "2=overruled", "3=overruled")
    save("- SIGN-1-1 — as expected — a.ts:1\n")
    assert.equal(on("todo").out, "Nothing to check.")
  })
})

describe("gaps, questions and decisions", () => {
  beforeEach(() => {
    save(DRAFT)
  })

  test("open: gaps first, then questions; what only a person can test stands apart", () => {
    const { out } = on("open")
    assert.match(out, /^as expected: 1\npoints open: 3\nwith the devs: 0\nnot checked: 0\nskipped: 1\n/)
    assert.match(out, /\n1\. gap, deviation — LINK-4 Links expire\n   Test: 14 days old, open it → "expired"\n   Says: says late\n/)
    assert.match(out, /\n2\. question, spec unclear — LINK-7 Copy a link\n/)
    assert.match(out, /\n3\. question, more than the spec\n   Says: says admin\n/)
    assert.match(out, /\nTest by hand:\n- SIGN-1 Sign in: Right password → signed in$/)
  })

  test("the spec is right: with the devs, and checked again next time; in an own build it stays open", () => {
    on("open")
    assert.equal(on("decide", "1=spec").status, 0)
    assert.match(on("open").out, /points open: 2\nwith the devs: 1\n/)
    assert.ok(idsIn(on("todo").out).includes("LINK-4-2"))
    save(DRAFT.replace(/- LINK-4-1.*\n/, "").replace(/- more[\s\S]*/, "").replace(/LINK-4-2[\s\S]*?- LINK-7/, "LINK-4-2 — as expected — src/link.ts:30\n- LINK-7"))
    const { out } = on("open")
    assert.match(out, /with the devs: 0/)
    assert.match(out, /Closed since the last run:\n- LINK-4 Links expire: 14 days old/)
  })

  test("with --own a gap whose spec is right stays open", () => {
    on("open")
    on("decide", "--own", "1=spec")
    assert.match(on("open").out, /points open: 3\nwith the devs: 0\n/)
  })

  test("an overruled test counts as expected, also with everything checked, until its text changes", () => {
    on("open")
    on("decide", "1=overruled")
    assert.match(on("open").out, /^as expected: 2\npoints open: 2\n/)
    assert.ok(!idsIn(on("todo", "--all").out).includes("LINK-4-2"))
    editList('"expired"', '"gone"')
    assert.ok(idsIn(on("todo").out).includes("LINK-4-2"))
    assert.match(on("open").out, /not checked: 1/)
  })

  test("the build is right: no longer open; a question that is answered neither", () => {
    on("open")
    on("decide", "1=build", "3=build")
    assert.match(on("open").out, /points open: 1\nwith the devs: 0\n/)
  })

  test("the build is right: not due again until the test's text changes, and a new run with the same gap does not ask again", () => {
    on("open")
    on("decide", "1=build")
    assert.ok(!idsIn(on("todo").out).includes("LINK-4-2"))
    save(DRAFT, "--all")
    assert.match(on("open").out, /points open: 2\n/)
    editList('"expired"', '"gone"')
    assert.ok(idsIn(on("todo").out).includes("LINK-4-2"))
  })

  test("the spec is right, but the next run still finds the gap: it is open again", () => {
    on("open")
    on("decide", "1=spec")
    save(DRAFT)
    assert.match(on("open").out, /points open: 3\nwith the devs: 0\n/)
  })

  test("numbers go by the list the PM saw last, and an unknown one leaves the others standing", () => {
    on("open")
    const first = on("decide", "2=build", "7=spec")
    assert.equal(first.status, 1)
    assert.match(first.out, /7: there is no such point; there are 1, 2, 3/)
    on("decide", "3=build")
    const { out } = on("open")
    assert.match(out, /points open: 1\n/)
    assert.match(out, /1\. gap, deviation/)
  })

  test("beyond the spec, and the spec is right: with the devs until the next run, whose test of what is left out takes over", () => {
    on("open")
    on("decide", "3=spec")
    const { out } = on("open")
    assert.match(out, /points open: 2\nwith the devs: 1\n/)
    assert.match(out, /With the devs:\n- does admin\n  Says: says admin\n  Does: does admin\n  Place: src\/admin\.ts:1\n/)
    save(DRAFT.replace(/- LINK-4-1.*\n/, "").replace(/- more[\s\S]*/, ""))
    assert.match(on("open").out, /with the devs: 0\n/)
  })

  test("a look at the points leaves the numbers the PM saw as they are", () => {
    on("open")
    on("decide", "1=build")
    assert.match(on("open", "--look").out, /points open: 2/)
    assert.match(on("decide", "3=build").out, /Saved: 1/)
  })

  test("a point beyond the spec stays until it is answered, also when a later run doesn't name it", () => {
    save(DRAFT.replace(/- LINK-4-1.*\n/, "").replace(/- more[\s\S]*/, ""))
    assert.match(on("open").out, /question, more than the spec/)
    assert.match(on("todo").out, /Asked already:\n- does admin/)
  })
})

test("released behaviours take their tests from next to the docs tree, and keep their runs in the workspace", () => {
  const workspace = join(feature, "..")
  mkdirSync(join(docs, "tests"))
  writeFileSync(join(docs, "tests", "sharing.md"), "# Tests: Sharing\n\n### LINK-4 Links expire\n> After 14 days.\n\n- **LINK-4-1** a → b\n")
  assert.match(call("todo", workspace, docs).out, /## Sharing\n\n### LINK-4 Links expire/)
  writeFileSync(join(workspace, "d.md"), "- LINK-4-1 — as expected — a.ts:1\n")
  assert.equal(call("save", workspace, docs, join(workspace, "d.md"), "--state", "shop, main, abc").status, 0)
  assert.ok(existsSync(join(workspace, "checks", "run-1.md")))
})

describe("a copy of the code", () => {
  const git = (repo: string, ...args: string[]) => execFileSync("git", ["-C", repo, "-c", "user.name=t", "-c", "user.email=t@example.com", ...args], { encoding: "utf8" }).trim()
  const value = (out: string, key: string) => out.match(new RegExp(`^${key}: (.+)$`, "m"))?.[1] ?? ""
  let repo: string
  beforeEach(() => {
    repo = join(feature, "..", "shop")
    mkdirSync(repo)
    git(repo, "init", "-q", "-b", "main")
    writeFileSync(join(repo, "a.txt"), "one\n")
    writeFileSync(join(repo, ".gitattributes"), "a.txt export-ignore\n")
    git(repo, "add", ".")
    git(repo, "commit", "-qm", "one")
  })

  test("holds the branch's text and leaves the repo as it was", () => {
    writeFileSync(join(repo, "a.txt"), "not committed\n")
    const [before, worktrees] = [git(repo, "status", "--porcelain"), git(repo, "worktree", "list")]
    const { status, out } = call("code", repo)
    assert.equal(status, 0, out)
    assert.equal(value(out, "branch"), "main")
    assert.equal(value(out, "commit"), git(repo, "rev-parse", "HEAD"))
    assert.equal(readFileSync(join(value(out, "folder"), "a.txt"), "utf8"), "one\n")
    assert.deepEqual([git(repo, "status", "--porcelain"), git(repo, "worktree", "list")], [before, worktrees])
    rmSync(value(out, "folder"), { recursive: true })
  })

  test("takes the newest state of the remote, another branch, or a commit", () => {
    const other = join(feature, "..", "other")
    execFileSync("git", ["clone", "-q", repo, other])
    git(repo, "switch", "-qc", "feature/x")
    writeFileSync(join(repo, "a.txt"), "two\n")
    git(repo, "commit", "-qam", "two")
    const named = call("code", other, "feature/x").out
    assert.equal(readFileSync(join(value(named, "folder"), "a.txt"), "utf8"), "two\n")
    const old = call("code", other, git(other, "rev-parse", "HEAD")).out
    assert.equal(readFileSync(join(value(old, "folder"), "a.txt"), "utf8"), "one\n")
    for (const out of [named, old]) rmSync(value(out, "folder"), { recursive: true })
  })

  test("a branch that doesn't exist: named, with those there are, and no copy", () => {
    const { status, out } = call("code", repo, "nope")
    assert.equal(status, 1)
    assert.match(out, /nope: no such branch; there are main/)
  })
})
