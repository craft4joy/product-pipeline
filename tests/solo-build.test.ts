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

const worktrees = (): string => text("skills/using-git-worktrees/SKILL.md")

test("a failed creation leaves no branch behind", () => {
  assert.ok(worktrees().includes('git branch -d "$BRANCH_NAME"'))
  assert.ok(worktrees().includes("Worktrees already made for other repos stay"))
})

test("installation, tests and all work happen in the worktree", () => {
  assert.ok(worktrees().split("## Step 2")[1].includes("in the worktree's path, never in `repos/<name>`"))
})

test("a restarted build keeps its branch name, free in all repos before the first worktree", () => {
  assert.ok(worktrees().includes("already has a `Repo:` line, use its branch name"))
  assert.ok(worktrees().includes("in every repo of the plan before the first worktree"))
})

test("the start creates the build file before the worktrees", () => {
  const start = text("references/solo-build.md").split("## During the build")[0]
  assert.match(start, /no `build\.md`: create it with .*`Way:` line\. Then create the worktrees/)
})

test("a settled first test run is recorded and not repeated", () => {
  assert.ok(text("references/solo-build.md").includes("`First test run: <name> — "))
  const step = worktrees().split("## Step 3")[1]
  assert.ok(step.includes("`First test run:` line for this repo"))
  assert.ok(step.includes("Never ask again about failures saved as a `Ruling:`"))
})

test("the plan step writes one plan into the feature folder and asks gaps first", () => {
  const skill = text("skills/writing-plans/SKILL.md")
  for (const line of ["`plan.md` in the feature folder", "**Repo:**", "`build.md`", "`Repo:` line", "Starting this step is the PM's approval of the spec", "Technical edge cases"]) assert.ok(skill.includes(line), line)
  assert.doesNotMatch(skill, /docs\/superpowers/)
  assert.ok(skill.indexOf("## Gaps in the Spec") < skill.indexOf("## Execution Handoff"))
})

test("after a changed choice the start and the plan step count the same Way: line", () => {
  for (const path of ["references/solo-build.md", "skills/writing-plans/SKILL.md"]) assert.ok(text(path).includes("the last `Way:` line counts"), path)
})

test("a plan the PM keeps is still checked for gaps before the handoff", () => {
  const line = text("skills/writing-plans/SKILL.md").split("\n").find((part) => part.startsWith("3. `plan.md` exists")) ?? ""
  assert.ok(line.includes("run Self-Review and Gaps in the Spec on the plan as it is, then go to Execution Handoff"), line)
  assert.ok(line.includes("If either would change the plan, ask the PM before you change it"), line)
})

const buildSkill = (name: string) => {
  const skill = text(`skills/${name}/SKILL.md`)
  assert.ok(skill.includes("`build.md` in the feature folder"))
  assert.doesNotMatch(skill, /<workspace>\/progress\.md|they are lost/)
}
test("a new AI per task: the record lies in the feature folder", () => buildSkill("subagent-driven-development"))
test("a task that cannot be finished is skipped with those that depend on it, and tried again later", () => {
  assert.match(text("skills/subagent-driven-development/references/handling-reports.md"), /`Task <N>: skipped/)
  assert.match(text("skills/subagent-driven-development/references/resuming.md"), /skipped[^\n]*tried again/)
})
