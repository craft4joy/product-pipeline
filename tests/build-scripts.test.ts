import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"

const SCRIPTS = join(import.meta.dirname, "..", "skills", "executing-plans", "scripts")

type Build = { repo: string; record: string; head: string; run: (script: string, ...args: string[]) => { status: number | null; stdout: string } }

// The plan lies in a feature folder outside the code repo, as in a workspace; the scripts run in the repo.
function inBuild(check: (build: Build) => void) {
  const root = mkdtempSync(join(tmpdir(), "build-"))
  try {
    const repo = join(root, "repo")
    const feature = join(root, "my feature")
    mkdirSync(repo)
    mkdirSync(feature)
    const git = (...args: string[]) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).trim()
    git("init", "-q")
    git("config", "user.email", "test@example.com")
    git("config", "user.name", "test")
    git("config", "commit.gpgsign", "false")
    git("config", "core.hooksPath", ".git/hooks")
    git("commit", "-q", "--allow-empty", "-m", "base")
    const plan = join(feature, "plan.md")
    writeFileSync(plan, "# Plan\n\n### Task 1: Sample\n\n- [ ] Step 1\n")
    check({
      repo,
      record: join(feature, "build.md"),
      head: git("rev-parse", "HEAD"),
      run: (script, ...args) => spawnSync("bash", [join(SCRIPTS, script), plan, ...args], { cwd: repo, encoding: "utf8" }),
    })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test("task-start prints the task's text and the commit it starts from", () => {
  inBuild(({ head, run }) => {
    const { status, stdout } = run("task-start", "1")
    assert.equal(status, 0)
    const file = stdout.match(/^brief: (.+)$/m)?.[1] ?? ""
    assert.ok(readFileSync(file, "utf8").includes("Task 1: Sample"))
    assert.equal(stdout.match(/^base: (.+)$/m)?.[1], head)
  })
})

test("task-done records a passing task in build.md next to the plan", () => {
  inBuild(({ repo, record, head, run }) => {
    assert.equal(run("task-done", "1", head, "--", "true").status, 0)
    assert.match(readFileSync(record, "utf8"), /^Task 1: complete \(commits .+ → exit 0/m)
    const workspaces = execFileSync("find", [join(repo, ".superpowers"), "-name", "progress.md"], { encoding: "utf8" })
    assert.equal(workspaces, "")
  })
})

test("task-done keeps earlier lines of build.md", () => {
  inBuild(({ record, head, run }) => {
    writeFileSync(record, "Way: executing-plans\n")
    run("task-done", "1", head, "--", "true")
    const lines = readFileSync(record, "utf8").split("\n")
    assert.equal(lines[0], "Way: executing-plans")
    assert.match(lines[1], /^Task 1: complete/)
  })
})

test("task-done records nothing when the tests fail", () => {
  inBuild(({ record, head, run }) => {
    assert.equal(run("task-done", "1", head, "--", "false").status, 1)
    assert.ok(!existsSync(record))
    writeFileSync(record, "Way: executing-plans\n")
    assert.equal(run("task-done", "1", head, "--", "false").status, 1)
    assert.equal(readFileSync(record, "utf8"), "Way: executing-plans\n")
  })
})
