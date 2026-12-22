import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const text = (path: string): string => readFileSync(join(ROOT, path), "utf8")

test("the start checks everything before it creates anything", () => {
  const start = text("references/solo-build.md").split("## During the build")[0]
  for (const part of ["`plan.md`", "`merged locally`", "`Way:`", "never commits or pushes on its own", "auto mode", "code-writing"]) assert.ok(start.includes(part), part)
})

test("the build file has its line formats", () => {
  for (const line of ["Way: ", "Repo: ", "Task <N>: skipped — ", "Stop: ", "Answer: "]) assert.ok(text("references/solo-build.md").includes(line), line)
})

test("a worktree lies in the code repo, and nothing is built without one", () => {
  const skill = text("skills/using-git-worktrees/SKILL.md")
  assert.ok(skill.includes("info/exclude"))
  assert.ok(skill.includes("No worktree, no build"))
  assert.doesNotMatch(skill, /EnterWorktree|work(ing)? in (place|the current directory)|commit the change, then proceed/)
})

test("only a worktree named in the build file is the build's own", () => {
  const skill = text("skills/using-git-worktrees/SKILL.md")
  assert.ok(skill.includes("Only a worktree that a `Repo:` line names is the build's own"))
  assert.doesNotMatch(skill, /already in (a )?linked worktree|Do NOT create another|GIT_DIR|GIT_COMMON|submodule/i)
})
