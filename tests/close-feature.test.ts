import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { frontmatter } from "./lib/frontmatter.ts"

const close = readFileSync(join(import.meta.dirname, "..", "skills", "close-feature", "SKILL.md"), "utf8")
const step = (n: number): string => close.split(new RegExp(`\\n### Step ${n}: [^\\n]*\\n`))[1]?.split(/\n##+ /)[0] ?? ""
const section = (title: string): string => close.split(`\n#### ${title}\n`)[1]?.split(/\n##+ /)[0] ?? ""
const rows = step(1).split("\n").filter((line) => /^\| (?!Case|-)/.test(line)).map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()))
const row = (start: string): string => rows.find(([name]) => name.startsWith(start))?.[1] ?? ""

test("the release goes in the spec's order", () => {
  const places = ["git -C \"<normal folder>\" pull --ff-only", "Run [the docs tree and rules check]", "append `<date> released`", "**Worktrees:**", "to `features/closed/<ID>/`"].map((part) => close.indexOf(part))
  assert.ok(places.every((place) => place >= 0), places.join(" "))
  assert.deepEqual(places, places.toSorted((a, b) => a - b))
})

test("the description covers both ways and only the PM starts it", () => {
  const { description, ...rest } = frontmatter(close)
  assert.match(description, /dev team/)
  assert.match(description, /worktrees/)
  assert.equal(rest["disable-model-invocation"], "true")
})

test("the release holds no step of the check", () => {
  assert.ok(close.includes("](../../references/docs-tree-check.md)"))
  assert.doesNotMatch(close, /merge-change\.ts|move-glossary|REJECTED\.md|rule candidate/)
})

test("the release asks once whether the branches are merged, and does not look it up", () => {
  assert.match(close, /asks? the PM once/)
  assert.match(step(1), /unless the PM has said so/i)
  assert.match(step(1), /`Merge request:` line after its last `Merged:` line[^\n]*waits/)
  assert.match(step(1), /`Docs home:` line whose branch is gone does not count/)
  assert.doesNotMatch(close, /merge-base|gh pr view/)
})

test("the table of cases names what each case writes", () => {
  assert.equal(rows.length, 6)
  for (const [name, does] of rows) assert.ok(name && does, name)
  assert.match(row("No build"), /docs\/f<n>-<short name>.*merge request.*release.*close/)
  assert.match(row("Merged, docs tree written"), /^Release, remove the worktrees, close$/)
  assert.match(row("Merged, docs tree missing"), /same branch.*ask whether to push.*merge request.*release, remove the worktrees, close/)
  for (const name of ["Finished, a branch not merged, docs tree on the branch", "Finished, a branch not merged, docs tree missing or older"]) assert.match(row(name), /record no release, stop$/, name)
})

test("an unfinished build that is not merged stops the release before anything is written", () => {
  assert.match(row("Build not finished, not merged"), /Name the build as the next step, write nothing, stop/)
  assert.match(step(1), /stops? here, before Step 2/)
  assert.match(step(1), /last progress line is `build done` or `merge request created`, and no round is open/)
})

test("an unfinished build the PM merged by hand is released, for a skipped task and for a stopped build", () => {
  assert.match(step(1), /every `Repo:` repo is merged[^\n]*whether the build is finished or not/i)
  const missing = section("What was not built")
  assert.match(missing, /never begun[^\n]*`skipped` line/)
  assert.match(missing, /not for a task of a round that is open or ended with `not built`/)
  assert.match(missing, /`Written:` line[^\n]*no `complete` line[^\n]*last one first/)
  assert.match(missing, /old text with its mark/)
  assert.ok(missing.indexOf("`Written:`") < missing.indexOf("append `Round <n>: not built`"))
  assert.match(step(6), /possible new feature[^\n]*without a `Round` line/)
})

test("what was not built is taken out before the spec follows, and both come before the check", () => {
  const places = ["#### What was not built", '"The spec follows the build"', "scripts/docs-tree-state.ts", "Run [the docs tree and rules check]"].map((part) => close.indexOf(part))
  assert.ok(places.every((place) => place >= 0), places.join(" "))
  assert.deepEqual(places, places.toSorted((a, b) => a - b))
})

test("a check that ran already is not repeated because the state stays not written", () => {
  assert.match(step(3) + section("Is the docs tree written?"), /`not written`, but [^\n]*`<feature ID> docs tree`[^\n]*change\.md[^\n]*do not run it again/)
})

test("a change that does not fit leaves no released line and the folder open", () => {
  assert.match(section("The check"), /does not fit[^\n]*no `released` line[^\n]*`features\/open\/`/)
})

test("the release commits only what the check wrote", () => {
  assert.match(close, /commits only what the check wrote[^\n]*changes in the workspace stay with the PM/)
  assert.doesNotMatch(close, /Do not commit; the PM commits/)
})

test("nothing is pushed without the PM's yes, and a no or a failure does not hold a release up", () => {
  assert.match(step(4), /Push only after the PM's yes/)
  assert.match(step(4), /After a no, a failure or without a remote: go on with Step 5/)
  assert.match(step(4), /write no `Merge request:` line/i)
  assert.match(step(4), /force nothing/i)
})

test("a release that was cut off is not recorded twice", () => {
  assert.match(step(1), /last line of `progress\.md` is `released`[^\n]*Step 5/)
  assert.match(step(5), /not twice/)
})

test("files never committed hold back only their worktree", () => {
  assert.match(step(5), /never committed[^\n]*kept[^\n]*close the feature all the same/)
})

test("the local feature branch stays", () => {
  assert.match(step(5), /local branch stays/)
  assert.doesNotMatch(close, /git branch -[dD]/)
})

test("a branch the release creates starts from the remote's base branch, without a line for a feature that has no build", () => {
  assert.match(section("The check"), /starts from `origin\/<base-branch>`/)
  assert.match(section("The check"), /no build[^\n]*write no line/)
})

type Git = (...args: string[]) => string

/** The PM's folder is a clone one commit behind; the skill's own block runs on it. */
function pullIn(change: (git: Git, folder: string) => void, after: (state: { git: Git; folder: string; before: string; remote: string; status: number | null }) => void) {
  const root = mkdtempSync(join(tmpdir(), "pull-"))
  const gitIn = (folder: string): Git => (...args) => execFileSync("git", ["-C", folder, ...args], { encoding: "utf8", stdio: "pipe" }).trim()
  const setUp = (git: Git) => {
    git("config", "user.email", "test@example.com")
    git("config", "user.name", "test")
    git("config", "commit.gpgsign", "false")
    git("config", "core.hooksPath", ".git/hooks")
  }
  const [origin, folder] = [join(root, "origin"), join(root, "folder")]
  try {
    execFileSync("git", ["init", "-q", "-b", "main", origin])
    const there = gitIn(origin)
    setUp(there)
    writeFileSync(join(origin, "a"), "one\n")
    there("add", "a")
    there("commit", "-qm", "one")
    execFileSync("git", ["clone", "-q", origin, folder])
    const git = gitIn(folder)
    setUp(git)
    writeFileSync(join(origin, "a"), "two\n")
    there("commit", "-qam", "two")
    change(git, folder)
    const before = git("rev-parse", "HEAD")
    const block = step(2).match(/```bash\n([\s\S]*?)```/)?.[1] ?? ""
    assert.ok(block, "no block in Step 2")
    const { status } = spawnSync("bash", ["-c", block.replaceAll("<normal folder>", folder).replaceAll("<base-branch>", "main")], { encoding: "utf8" })
    after({ git, folder, before, remote: there("rev-parse", "HEAD"), status })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test("the pull brings a clean folder up to date", () => {
  pullIn(() => {}, ({ git, folder, remote, status }) => {
    assert.equal(status, 0)
    assert.equal(git("rev-parse", "HEAD"), remote)
    assert.equal(readFileSync(join(folder, "a"), "utf8"), "two\n")
  })
})

test("the pull leaves an uncommitted change that is in the way alone", () => {
  pullIn((_git, folder) => writeFileSync(join(folder, "a"), "the PM's\n"), ({ git, folder, before, remote, status }) => {
    assert.notEqual(status, 0)
    assert.equal(git("rev-parse", "HEAD"), before)
    assert.equal(readFileSync(join(folder, "a"), "utf8"), "the PM's\n")
    assert.equal(git("rev-parse", "origin/main"), remote)
  })
})

test("the pull leaves another branch that is checked out alone, and still fetches", () => {
  pullIn((git) => git("switch", "-qc", "other"), ({ git, before, remote }) => {
    assert.equal(git("branch", "--show-current"), "other")
    assert.equal(git("rev-parse", "HEAD"), before)
    assert.equal(git("rev-parse", "main"), before)
    assert.equal(git("rev-parse", "origin/main"), remote)
  })
})

test("the pull makes no merge commit when the PM has a commit of their own", () => {
  pullIn((git, folder) => {
    writeFileSync(join(folder, "b"), "own\n")
    git("add", "b")
    git("commit", "-qm", "own")
  }, ({ git, before, status }) => {
    assert.notEqual(status, 0)
    assert.equal(git("rev-parse", "HEAD"), before)
  })
})
