import assert from "node:assert/strict"
import { execFileSync, spawn } from "node:child_process"
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { after, beforeEach, describe, test } from "node:test"
import { setTimeout as sleep } from "node:timers/promises"
import { pathToFileURL } from "node:url"
import { commitOnBranch } from "../scripts/own-branch.ts"

const FILE = "docs/constitution/CORE_PRINCIPLES.md"
const SYSTEM_TEMP = tmpdir()
const OLD_TEMP = process.env.TMPDIR
const BRANCH = "constitution/x"

let root: string
let repo: string
let temp: string

const git = (dir: string, ...args: string[]): string => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: "pipe" }).trim()
function put(dir: string, file: string, text: string): void {
  mkdirSync(dirname(join(dir, file)), { recursive: true })
  writeFileSync(join(dir, file), text)
}
function commit(dir: string, message = "change"): void {
  git(dir, "add", "-A")
  git(dir, "commit", "-q", "-m", message)
}
const configure = (dir: string) => {
  for (const [key, value] of [["user.name", "Test"], ["user.email", "test@example.com"], ["commit.gpgsign", "false"], ["core.hooksPath", ".git/hooks"], ["core.autocrlf", "false"]]) git(dir, "config", key, value)
}

/** A repo on `main` without a remote, and a temp folder of its own for the worktrees. */
beforeEach(() => {
  root = mkdtempSync(join(SYSTEM_TEMP, "pp-own-branch-"))
  temp = join(root, "temp")
  repo = join(root, "a repo")
  mkdirSync(temp)
  process.env.TMPDIR = temp
  git(root, "init", "-q", "-b", "main", repo)
  configure(repo)
  git(repo, "config", "--unset", "core.hooksPath")
  put(repo, "other.md", "other\n")
  put(repo, FILE, "one\n")
  commit(repo)
})
after(() => {
  if (OLD_TEMP === undefined) delete process.env.TMPDIR
  else process.env.TMPDIR = OLD_TEMP
})

const add = (text: string, file = FILE) => commitOnBranch(repo, BRANCH, "docs: x", (worktree) => put(worktree, file, text))
const isThere = (branch: string) => git(repo, "branch", "--list", branch) !== ""
function hook(folder: string, script: string): void {
  put(repo, `${folder}/pre-commit`, `#!/bin/sh\n${script}\n`)
  chmodSync(join(repo, folder, "pre-commit"), 0o755)
}
function assertNoWorktree(): void {
  assert.equal(git(repo, "worktree", "list").split("\n").length, 1)
  assert.deepEqual(readdirSync(temp), [])
}

describe("a commit on a branch of its own", () => {
  test("starts from the base, and the normal folder, its branch, its index and its changes stay", () => {
    git(repo, "switch", "-q", "-c", "work")
    put(repo, FILE, "staged\n")
    git(repo, "add", FILE)
    put(repo, FILE, "by hand\n")
    put(repo, "docs/new.md", "new\n")
    const state = () => [git(repo, "status", "--porcelain=v2", "--branch"), git(repo, "diff"), git(repo, "diff", "--cached"), git(repo, "rev-parse", "main", "work"), readFileSync(join(repo, FILE), "utf8")]
    const before = state()

    const { branch, commit } = add("two\n")

    assert.deepEqual(state(), before)
    assert.equal(branch, BRANCH)
    assert.equal(git(repo, "rev-parse", BRANCH), commit)
    assert.equal(git(repo, "rev-parse", `${BRANCH}^`), git(repo, "rev-parse", "main"))
    assert.equal(git(repo, "show", `${BRANCH}:${FILE}`), "two")
    assert.equal(git(repo, "log", "-1", "--format=%B", BRANCH), "docs: x")
    assertNoWorktree()
  })

  test("holds only what was changed below docs/: added, changed and deleted, also what .gitignore names", () => {
    put(repo, ".gitignore", "*.woff2\n")
    commit(repo)
    commitOnBranch(repo, BRANCH, "docs: x", (worktree) => {
      put(worktree, "docs/a [1].woff2", "font")
      rmSync(join(worktree, FILE))
      put(worktree, "other.md", "changed\n")
      put(worktree, "outside.md", "new\n")
    })
    assert.equal(git(repo, "diff", "--name-status", "main", BRANCH), `A\tdocs/a [1].woff2\nD\t${FILE}`)
  })

  test("without a change there is no commit and no branch", () => {
    assert.deepEqual(add("one\n"), { branch: BRANCH, commit: null })
    assert.equal(isThere(BRANCH), false)
    assertNoWorktree()
  })

  test("an error in the change leaves no worktree and no branch", () => {
    assert.throws(() => commitOnBranch(repo, BRANCH, "x", (worktree) => { put(worktree, FILE, "two\n"); throw new Error("stop") }), /^Error: stop$/)
    assert.equal(isThere(BRANCH), false)
    assertNoWorktree()
  })

  test("with a remote it starts from the remote's state, and nothing is pushed", () => {
    const remote = join(root, "remote.git")
    git(root, "init", "-q", "--bare", "-b", "main", remote)
    git(repo, "remote", "add", "origin", remote)
    git(repo, "push", "-q", "-u", "origin", "main")
    put(repo, "local.md", "not pushed\n")
    commit(repo)

    add("two\n")

    assert.equal(git(repo, "rev-parse", `${BRANCH}^`), git(repo, "rev-parse", "origin/main"))
    assert.equal(git(remote, "branch", "--list"), "* main")
  })

  test("a repo without a commit is named", () => {
    const empty = join(root, "empty")
    git(root, "init", "-q", empty)
    assert.throws(() => commitOnBranch(empty, BRANCH, "x", () => {}), { message: `${empty}: it has no commit yet` })
  })

  test("the only branch of a repo stays its base, whatever its name", () => {
    git(repo, "branch", "-m", "main", "trunk")
    add("two\n")
    assert.equal(commitOnBranch(repo, "constitution/y", "x", (worktree) => put(worktree, FILE, "three\n")).branch, "constitution/y")
    assert.equal(git(repo, "rev-parse", "constitution/y^"), git(repo, "rev-parse", "trunk"))
  })
})

describe("the branch is there already", () => {
  test("one that is not merged goes on", () => {
    const first = add("two\n")
    const second = add("three\n")
    assert.equal(second.branch, BRANCH)
    assert.equal(git(repo, "rev-parse", `${BRANCH}^`), first.commit)
  })

  test("one that lies only at the remote goes on too, also when the local one is behind it", () => {
    const first = add("two\n").commit!
    const second = add("three\n").commit!
    git(repo, "update-ref", `refs/remotes/origin/main`, "main")
    git(repo, "update-ref", `refs/remotes/origin/${BRANCH}`, second)
    git(repo, "update-ref", `refs/heads/${BRANCH}`, first)
    add("four\n")
    assert.equal(git(repo, "rev-parse", `${BRANCH}^`), second)
  })

  test("one that is merged gets a number, and stays as it is", () => {
    const { commit: first } = add("two\n")
    git(repo, "merge", "-q", "--ff-only", BRANCH)
    assert.equal(add("three\n").branch, `${BRANCH}-2`)
    git(repo, "merge", "-q", "--no-ff", "-m", "merge", `${BRANCH}-2`)
    assert.equal(add("four\n").branch, `${BRANCH}-3`)
    assert.equal(add("five\n").branch, `${BRANCH}-3`)
    assert.equal(git(repo, "rev-parse", BRANCH), first)
  })

  for (const commits of [1, 2])
    test(`merged as one new commit counts as merged (${commits} commits on the branch)`, () => {
      add("two\n")
      if (commits === 2) add("three\n")
      git(repo, "merge", "-q", "--squash", BRANCH)
      commit(repo, "squashed")
      // later work on the same lines does not hide it
      if (commits === 1) {
        put(repo, FILE, "later\n")
        commit(repo)
      }
      assert.equal(add("four\n").branch, `${BRANCH}-2`)
    })

  test("one that the caller does not want is passed over like a merged one", () => {
    const { commit: first } = add("two\n")
    const isOther = (tip: string) => tip === first
    assert.equal(commitOnBranch(repo, BRANCH, "x", (worktree) => put(worktree, FILE, "three\n"), isOther).branch, `${BRANCH}-2`)
    assert.equal(git(repo, "rev-parse", BRANCH), first)
  })

  test("one that is checked out stops with its folder, and nothing changes there", () => {
    const { commit: first } = add("two\n")
    git(repo, "switch", "-q", BRANCH)
    assert.throws(() => add("three\n"), { message: `${repo}: ${BRANCH} is checked out in ${repo}; switch to another branch there first` })
    assert.equal(git(repo, "rev-parse", BRANCH), first)
    assert.equal(git(repo, "status", "--porcelain"), "")
    assertNoWorktree()
  })
})

describe("the repo's hooks", () => {
  const refused = (words: RegExp) => {
    assert.throws(() => add("two\n"), words)
    assert.equal(isThere(BRANCH), false)
    assertNoWorktree()
  }

  test("a refused commit is an error with all of the hook's words", () => {
    hook(".git/hooks", "echo 'No docs today.' >&2\necho 'Ask Ann.'\nexit 1")
    refused(/commit failed: No docs today\.\nAsk Ann\./)
  })

  test("a relative hooks folder that git does not track is not passed over", () => {
    git(repo, "config", "core.hooksPath", ".husky/_")
    put(repo, ".gitignore", "_\n")
    commit(repo)
    hook(".husky/_", "echo 'No docs today.' >&2\nexit 1")
    refused(/No docs today\./)
  })
})

test("an interruption leaves no worktree and no branch", { skip: process.platform === "win32" }, async () => {
  const started = join(root, "started")
  hook(".git/hooks", `touch '${started}'\nsleep 20`)
  const script = pathToFileURL(join(import.meta.dirname, "..", "scripts", "own-branch.ts")).href
  const code = `import { commitOnBranch } from ${JSON.stringify(script)}\nimport { writeFileSync } from "node:fs"\ncommitOnBranch(${JSON.stringify(repo)}, "${BRANCH}", "x", (worktree) => writeFileSync(worktree + "/${FILE}", "two\\n"))`
  const child = spawn(process.execPath, ["--input-type=module", "-e", code], { detached: true, stdio: "ignore" })
  const ended = new Promise((resolve) => child.on("exit", resolve))
  for (let left = 100; !existsSync(started) && left > 0; left--) await sleep(100)
  process.kill(-child.pid!, "SIGINT")
  assert.notEqual(await ended, 0)
  assert.equal(isThere(BRANCH), false)
  assertNoWorktree()
})
