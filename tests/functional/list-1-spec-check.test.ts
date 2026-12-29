// CHECK-16 and CHECK-18, as far as spec-check.ts decides them: which code is checked, which tests, which verdicts count.
import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, test } from "node:test"

const SCRIPT = join(import.meta.dirname, "..", "..", "scripts", "spec-check.ts")
const LIST = `# Tests: Links

Feature: F-31 · Spec version: 1

## Sharing

### LINK-4 Links expire
> After 14 days a link no longer works.

- **LINK-4-1** 13 days old, open it → the page opens
- **LINK-4-2** 14 days old, open it → "expired"

## Sign-in

### SIGN-1 Sign in
> With a password.

- **SIGN-1-1** Right password → signed in
- **SIGN-1-2** Wrong password → refused
`
const FOUR = (word: string) => `\n  Says: says ${word}\n  Does: does ${word}\n  Means: means ${word}\n  Suggestion: the spec is right`
const DRAFT = `- LINK-4-1 — as expected — src/link.ts:12
- LINK-4-2 — deviation — src/link.ts:30${FOUR("late")}
- SIGN-1-1 — as expected — src/sign.ts:1
- SIGN-1-2 — not built — searched src/${FOUR("open")}
`

let root: string
let feature: string
let docs: string
const copies: string[] = []
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "pp check1-"))
  feature = join(root, "F-31")
  docs = join(root, "docs", "behaviour")
  mkdirSync(feature)
  mkdirSync(docs, { recursive: true })
  writeFileSync(join(feature, "tests.md"), LIST)
})
afterEach(() => {
  for (const folder of [root, ...copies.splice(0)]) rmSync(folder, { recursive: true, force: true })
})

function call(...args: string[]) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" })
  const folder = args[0] === "code" && stdout.match(/^folder: (.+)$/m)?.[1]
  if (folder) copies.push(folder)
  return { status, out: stdout + stderr }
}
const on = (command: string, ...args: string[]) => call(command, feature, docs, ...args)
function ok(command: string, ...args: string[]): string {
  const { status, out } = on(command, ...args)
  assert.equal(status, 0, out)
  return out
}
function save(draft: string, ...options: string[]) {
  const file = join(root, "draft.md")
  writeFileSync(file, draft)
  return on("save", file, "--state", "shop, main, abc1234", ...options)
}
const run = () => readFileSync(join(feature, "checks", "run-1.md"), "utf8")
const idsIn = (text: string) => [...text.matchAll(/\*\*([A-Z]+-\d+-[CO]?\d+)\*\*/g)].map((match) => match[1])

// --- repos

const git = (dir: string, ...args: string[]) => execFileSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { encoding: "utf8", stdio: "pipe" }).trim()
function commit(dir: string, file: string): string {
  writeFileSync(join(dir, file), file)
  git(dir, "add", ".")
  git(dir, "commit", "-qm", file)
  return git(dir, "rev-parse", "HEAD")
}
/** The workspace's repo, and behind its back newer work of the devs on `main` and on `develop`. */
function repos() {
  const [remote, devs, repo] = ["remote.git", "devs", "shop"].map((name) => join(root, name))
  git(root, "init", "-q", "--bare", "-b", "main", remote)
  git(root, "clone", "-q", remote, devs)
  git(devs, "checkout", "-q", "-b", "main")
  commit(devs, "first")
  git(devs, "push", "-q", "origin", "main")
  git(root, "clone", "-q", remote, repo)
  const main = commit(devs, "newer-main")
  git(devs, "push", "-q", "origin", "main")
  git(devs, "checkout", "-q", "-b", "develop")
  const develop = commit(devs, "newer-develop")
  git(devs, "push", "-q", "origin", "develop")
  return { repo, main, develop }
}
const lineOf = (out: string, name: string) => out.match(new RegExp(`^${name}: (.+)$`, "m"))?.[1]

test("CHECK-16-1 without a branch, the newest state of the branch features are merged into is taken and named", () => {
  const { repo, main } = repos()
  const { status, out } = call("code", repo)
  assert.equal(status, 0, out)
  assert.deepEqual([lineOf(out, "branch"), lineOf(out, "commit")], ["main", main])
  assert.ok(existsSync(join(lineOf(out, "folder")!, "newer-main")))
})

test("CHECK-16-2 with another branch named, its newest state is taken and named", () => {
  const { repo, develop } = repos()
  const { status, out } = call("code", repo, "develop")
  assert.equal(status, 0, out)
  assert.deepEqual([lineOf(out, "branch"), lineOf(out, "commit")], ["develop", develop])
  assert.ok(existsSync(join(lineOf(out, "folder")!, "newer-develop")))
})

test("CHECK-16-3 limited to the login, only its tests get a verdict and nothing else counts as a gap", () => {
  assert.deepEqual(idsIn(ok("todo", "--only", "Sign-in")), ["SIGN-1-1", "SIGN-1-2"])
  const saved = save(DRAFT.split("\n").slice(DRAFT.split("\n").findIndex((line) => line.startsWith("- SIGN"))).join("\n"), "--only", "Sign-in")
  assert.equal(saved.status, 0, saved.out)
  assert.doesNotMatch(run(), /LINK-4/)
  const open = ok("open")
  assert.match(open, /^points open: 1$/m)
  assert.match(open, /^1\. gap, not built — SIGN-1/m)
  assert.doesNotMatch(open, /LINK-4/)
})

test("CHECK-16-4 a branch that does not exist is refused, the branches are named and nothing is checked", () => {
  const { repo } = repos()
  assert.equal(call("code", repo, "develop").status, 0)
  const { status, out } = call("code", repo, "nowhere")
  assert.equal(status, 1, out)
  assert.match(out, /nowhere: no such branch/)
  assert.match(out, /\bmain\b/)
  assert.match(out, /\bdevelop\b/)
  assert.doesNotMatch(out, /^folder: /m)
})

test("CHECK-16-5 a part the feature does not have is refused, the parts are named and nothing is checked", () => {
  assert.equal(on("todo", "--only", "Sharing").status, 0)
  const { status, out } = on("todo", "--only", "Billing")
  assert.equal(status, 1, out)
  assert.match(out, /Billing: there is no such part/)
  assert.match(out, /Sharing, Sign-in/)
  assert.deepEqual(idsIn(out), [])
  assert.equal(save(DRAFT, "--only", "Billing").status, 1)
  assert.equal(existsSync(join(feature, "checks")), false)
})

test("CHECK-16-7 for a feature that changes no behaviour, the tests of its acceptance criteria are checked", () => {
  writeFileSync(join(feature, "tests.md"), `# Tests: Help

Feature: F-31 · Spec version: 1

## Acceptance criteria

- The help names the 14 days — F-31-C1

### Tests of a criterion alone

- **F-31-C1** Open the help → it says "14 days"
`)
  assert.deepEqual(idsIn(ok("todo")), ["F-31-C1"])
  const saved = save("- F-31-C1 — as expected — src/help.ts:1\n")
  assert.equal(saved.status, 0, saved.out)
  assert.match(ok("open"), /^as expected: 1$/m)
})

test("CHECK-18-1 a finished check holds exactly one of the six verdicts for every checked test", () => {
  for (const [name, draft] of [
    ["none", DRAFT.replace("- SIGN-1-1 — as expected — src/sign.ts:1\n", "")],
    ["two", `${DRAFT}- SIGN-1-1 — as expected — src/sign.ts:1\n`],
    ["another word", DRAFT.replace("SIGN-1-1 — as expected", "SIGN-1-1 — fine")],
  ]) {
    assert.equal(save(draft).status, 1, name)
    assert.equal(existsSync(join(feature, "checks")), false, name)
  }
  const six = ["as expected", "deviation", "partly", "not built", "spec unclear", "can't be told from the code"]
  const ids = ["LINK-4-1", "LINK-4-2", "SIGN-1-1", "SIGN-1-2", "SIGN-1-3", "SIGN-1-4"]
  writeFileSync(join(feature, "tests.md"), `${LIST}- **SIGN-1-3** No password → refused\n- **SIGN-1-4** Sign out → signed out\n`)
  const saved = save(ids.map((id, index) => `- ${id} — ${six[index]} — src/a.ts:1${index === 0 || index === 5 ? "" : FOUR(id)}`).join("\n"))
  assert.equal(saved.status, 0, saved.out)
  assert.deepEqual([...run().matchAll(/^- (\S+) @\w+ — ([^—\n]+?)(?: — .*)?$/gm)].map(([, id, verdict]) => [id, verdict]), ids.map((id, index) => [id, six[index]]))
})

test("CHECK-18-2 every verdict but \"can't be told from the code\" names a place, or where it was searched", () => {
  for (const [id, verdict] of [["LINK-4-1", "as expected"], ["LINK-4-2", "deviation"], ["LINK-4-2", "partly"], ["SIGN-1-2", "not built"], ["SIGN-1-2", "spec unclear"]]) {
    const draft = DRAFT.replace(new RegExp(`- ${id} — [^\n]+`), `- ${id} — ${verdict}`)
    const { status, out } = save(draft)
    assert.equal(status, 1, `${verdict}: ${out}`)
    assert.match(out, new RegExp(`${id}: names no place`), verdict)
  }
  const saved = save(DRAFT.replace("SIGN-1-1 — as expected — src/sign.ts:1", "SIGN-1-1 — can't be told from the code"))
  assert.equal(saved.status, 0, saved.out)
  assert.match(run(), /^- SIGN-1-2 @\w+ — not built — searched src\/$/m)
})

test("CHECK-18-4 deviation, partly, not built and a failed test are all four listed as gaps", () => {
  // A test that ran and failed is saved as a verdict with its four lines
  const saved = save(`- LINK-4-1 — deviation — src/a.ts:1${FOUR("one")}
- LINK-4-2 — partly — src/a.ts:2${FOUR("two")}
- SIGN-1-1 — not built — searched src/${FOUR("three")}
- SIGN-1-2 — deviation — tests/functional/sign.test.ts:3${FOUR("the test failed")}
`)
  assert.equal(saved.status, 0, saved.out)
  const open = ok("open")
  assert.match(open, /^points open: 4$/m)
  assert.equal([...open.matchAll(/^\d\. gap, /gm)].length, 4, open)
})

test("CHECK-18-5 \"spec unclear\" is a question, \"can't be told from the code\" is tested by hand, neither is a gap", () => {
  const saved = save(`- LINK-4-1 — spec unclear — src/a.ts:1${FOUR("unclear")}
- LINK-4-2 — can't be told from the code
- SIGN-1-1 — as expected — src/a.ts:2
- SIGN-1-2 — as expected — src/a.ts:3
`)
  assert.equal(saved.status, 0, saved.out)
  const open = ok("open")
  assert.match(open, /^points open: 1$/m)
  assert.match(open, /^1\. question, spec unclear — LINK-4/m)
  assert.doesNotMatch(open, /^\d+\. gap/m)
  assert.match(open, /Test by hand:\n- LINK-4 Links expire: 14 days old, open it → "expired"/)
})
