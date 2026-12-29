// The tests of the list about where a feature stands, what its folder holds and what is committed, from the outside.
import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { afterEach, beforeEach, test } from "node:test"

const SCRIPTS = join(import.meta.dirname, "..", "..", "scripts")
let root: string
beforeEach(() => (root = mkdtempSync(join(tmpdir(), "pp-list3-folders-"))))
afterEach(() => rmSync(root, { recursive: true, force: true }))

function write(file: string, text: string): void {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text)
}
function run(script: string, ...args: string[]): string {
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(SCRIPTS, script), ...args], { encoding: "utf8" })
  assert.equal(status, 0, stdout + stderr)
  return stdout
}

/** The line the overview prints for the one open feature with this progress file. */
function standing(progress: string[]): string {
  write(join(root, "features", "open", "F-26", "progress.md"), progress.map((line) => `2026-12-28 ${line}\n`).join(""))
  write(join(root, "features", "open", "F-26", "spec.md"), "# Spec: Expiry\n")
  return run("ideas.ts", "overview", root).split("\n").find((line) => line.startsWith("- F-26")) ?? ""
}

test("NEXT-2-1 a feature whose last progress line is \"build checked, 1 points open, 0 with the devs\" is in the phase Build", () => {
  assert.equal(standing(["spec generated, version 1", "build checked, 1 points open, 0 with the devs"]), "- F-26 Expiry — Build, build checked")
})

test("NEXT-2-2 a feature with a written plan is in the phase Build", () => {
  assert.equal(standing(["spec generated, version 1", "plan written"]), "- F-26 Expiry — Build, plan written")
})

test("NEXT-2-3 a feature whose spec was generated again after a review counts as reviewed", () => {
  assert.equal(standing(["spec generated, version 1"]), "- F-26 Expiry — Spec, spec generated")
  assert.equal(standing(["spec generated, version 1", "spec reviewed, version 1, 0 open questions", "spec generated, version 2"]), "- F-26 Expiry — Spec, reviewed")
})

/** A feature with a spec and a list of two tests, checked once: one gap that the PM overrules, one as expected. */
function checkedFeature() {
  const workspace = join(root, "ws")
  const feature = join(workspace, "features", "open", "F-31")
  const tree = join(root, "shop", "docs", "behaviour")
  write(join(tree, "sharing.md"), "# Sharing\n\nCode: LINK\n\nLinks.\n\n### LINK-4 Links expire\nAfter 7 days a link no longer works.\n")
  write(join(feature, "spec.md"), "# Spec: Expiry\n\nFeature: F-31 · Version 1\n")
  write(join(feature, "change.md"), "# Change: Expiry\n\nFeature: F-31\n\n## MODIFIED\n\n### LINK-4 Links expire\nAfter 14 days a link no longer works.\n")
  write(join(root, "list.md"), `# Tests: Expiry\n\n## Sharing\n\n### LINK-4\n\n- **new** 14 days old, open it → "expired"\n- **new** 13 days old, open it → the page opens\n`)
  run("tests.ts", "take", feature, tree, join(root, "list.md"))
  write(join(root, "verdicts.md"), "- LINK-4-1 — deviation — src/link.ts:3\n  Says: expired after 14 days\n  Does: expires after 15 days\n  Means: a day longer\n  Suggestion: spec\n- LINK-4-2 — as expected — src/link.ts:3\n")
  run("spec-check.ts", "save", feature, tree, join(root, "verdicts.md"), "--state", "shop, main, abc")
  const open = run("spec-check.ts", "open", feature, tree)
  assert.match(open, /points open: 1/)
  run("spec-check.ts", "decide", feature, tree, "1=overruled")
  return { workspace, feature, tree }
}
const filesOf = (dir: string) =>
  Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name)).sort().map((file) => [file.slice(dir.length + 1), readFileSync(file, "utf8")]))

test("FOLD-4-1 the folder of a generated and checked feature holds the list of tests, the results of the check, the gap and what the PM overruled", () => {
  const { feature } = checkedFeature()
  const files = filesOf(feature)
  assert.ok(files["spec.md"])
  assert.match(files["tests.md"], /LINK-4-1[\s\S]*LINK-4-2/)
  assert.match(files["checks/run-1.md"], /LINK-4-1 @\w+ — deviation[\s\S]*Does: expires after 15 days[\s\S]*LINK-4-2 @\w+ — as expected/)
  assert.match(files["checks/decisions.md"], /LINK-4-1 @\w+ — overruled/)
})

test("FOLD-7-1 handing over the runs at the release leaves them in the feature folder, and the last results also stand with the released behaviours", () => {
  const { workspace, feature, tree } = checkedFeature()
  const before = filesOf(feature)
  assert.match(run("spec-check.ts", "hand-over", feature, workspace, tree), /Handed over: 2 tests/)
  assert.deepEqual(filesOf(feature), before)
  const released = filesOf(join(workspace, "checks"))
  assert.match(released["run-1.md"], /LINK-4-1 @\w+ — deviation[\s\S]*LINK-4-2 @\w+ — as expected/)
  assert.match(released["decisions.md"], /LINK-4-1 @\w+ — overruled/)
})

test("NEXT-4-5 an entry brought forward is committed on a branch of its own, not on the base branch", () => {
  const repo = join(root, "shop")
  const feature = join(root, "feature")
  const file = "docs/constitution/CORE_PRINCIPLES.md"
  const entry = "### Be kind\nAlways.\n"
  const git = (...args: string[]) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).trim()
  mkdirSync(repo)
  git("init", "-q", "-b", "main")
  for (const [key, value] of [["user.name", "Test"], ["user.email", "test@example.com"], ["commit.gpgsign", "false"], ["core.hooksPath", ".git/hooks"]]) git("config", key, value)
  write(join(repo, file), "# Core principles\n\n### Keep it simple\nNo parts for rare cases.\n")
  git("add", "-A")
  git("commit", "-q", "-m", "start")
  write(join(feature, "constitution", "product", "CORE_PRINCIPLES.md"), `# Core principles\n\n${entry}`)
  const base = git("rev-parse", "main")

  run("feature-constitution.ts", "forward", feature, repo, "Be kind", "--level", "product")

  const branches = git("branch", "--format=%(refname:short)").split("\n").filter((name) => name !== "main")
  assert.equal(branches.length, 1, `${branches}`)
  assert.equal(git("rev-parse", "main"), base)
  assert.equal(git("rev-parse", "--abbrev-ref", "HEAD"), "main")
  assert.equal(git("status", "--porcelain"), "")
  assert.equal(git("rev-list", "--count", `main..${branches[0]}`), "1")
  assert.match(git("show", `${branches[0]}:${file}`), /### Be kind\nAlways\./)
  assert.ok(!existsSync(join(repo, "docs", "behaviour")))
})
