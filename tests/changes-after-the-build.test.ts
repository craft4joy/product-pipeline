import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const text = (path: string): string => readFileSync(join(ROOT, path), "utf8")
const skill = (name: string): string => text(`skills/${name}/SKILL.md`)
const PATH = "references/changes-after-the-build.md"
const flow = existsSync(join(ROOT, PATH)) ? text(PATH) : ""

const sectionOf = (file: string, heading: string): string => file.split(`\n## ${heading}\n`)[1]?.split("\n## ")[0] ?? ""
/** A numbered step of the flow with the points under it, by its bold name. */
const step = (name: string): string =>
  sectionOf(flow, "The steps").split(/\n(?=\d+\. )/).find((part) => part.includes(`**${name}`)) ?? ""

test("the flow has its steps in order", () => {
  const names = [...sectionOf(flow, "The steps").matchAll(/^\d+\. \*\*(.+?)\*\*/gm)].map((match) => match[1])
  assert.deepEqual(names, ["Write down:", "A feature of its own?", "Check:", "Ask:", "One yes:", "Module files and spec:", "Tasks:", "Build:", "The choices again:"])
})

test("a fix of a failed run or of a conflict goes another way", () => {
  assert.match(flow.split("\n## ")[0], /fix of a failed run in GitHub or of a conflict[^\n]*decides nothing about the product[^\n]*\[the fix of a failed run\]\(test-run-fix\.md\)/)
})

test("the flow names the existing skills and repeats none of their steps", () => {
  for (const name of ["spec-driven-development", "spec-generate", "writing-plans", "finishing-a-development-branch"]) assert.ok(flow.includes(`\`${name}\``), name)
  assert.doesNotMatch(flow, /npm test|git push|check-change|merge-change/)
})

test("the file's line formats exist once, in the reference", () => {
  const files = ["references", "skills"].flatMap((dir) =>
    readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" }).filter((name) => name.endsWith(".md")).map((name) => join(dir, name)),
  )
  for (const format of ["# Wanted changes\n", "- Settled: <", "- Written: <", "Round 1: tasks <first>–<last>"]) {
    assert.deepEqual(files.filter((file) => text(file).includes(format)), [PATH], format)
    assert.equal(flow.split(format).length, 2, format)
  }
})

test("a round writes what came since before its first task", () => {
  assert.match(step("Build"), /"The feature constitution" to "Before the first task" in \[solo build\][^\n]*before the round's first task/)
})

test("a round is checked against the constitution of the branch and the feature folder", () => {
  assert.match(step("Check"), /constitution[^\n]*`--product <worktree>`[^\n]*feature folder what is not on the branch yet/)
  assert.doesNotMatch(step("Check"), /Terms not committed yet stand in the normal folder/)
})

test("every wanted change is written down before anything else", () => {
  assert.match(step("Write down"), /before anything else[^\n]*`Round <n>: open`/)
  assert.match(step("Write down"), /before the yes[^\n]*join/)
})

test("before the yes nothing but the build's own decisions is written into module files, spec, plan and code", () => {
  assert.match(step("Check"), /"The spec follows the build"/)
  assert.match(step("One yes"), /Before it[^\n]*only the build's own decisions[^\n]*module files[^\n]*spec[^\n]*plan[^\n]*code/)
})

test("the size of a session and where its answers go stand only in the skill", () => {
  assert.match(step("Ask"), /`spec-driven-development`, "In a round of changes"/)
  assert.doesNotMatch(step("Ask"), /large|`Settled:`/)
  const session = sectionOf(skill("spec-driven-development"), "In a round of changes")
  assert.match(session, /large change[^\n]*module of its own[^\n]*Say whether it is large[^\n]*PM can decide otherwise/)
})

test("before the first task the spec holds what the round builds, also what was marked as not built", () => {
  const write = step("Module files and spec")
  assert.match(write, /takes off[^\n]*`not built \(build\)`[^\n]*decision[^\n]*acceptance criterion/)
  assert.match(write, /deletes[^\n]*`AI's call \(build\)`[^\n]*replaced/)
  assert.match(write, /each[^\n]*`Written:` line of its own[^\n]*old text with its mark/i)
  assert.ok(flow.includes('- Written: <module file> — "<new decision>", or: deleted — instead of: "<old decision>", or: new'))
})

test("the spec does not follow the build while a round is being built, so no mark and no replaced call comes back", () => {
  const when = sectionOf(text("references/solo-build.md"), "The spec follows the build").split("\n1. ")[0]
  assert.match(when, /`yes` line of a round[^\n]*until[^\n]*`built`[^\n]*does not run[^\n]*release[^\n]*takes out/)
})

test("an answer after the yes reaches the module file and the spec before the round goes on, also after a cut", () => {
  assert.match(sectionOf(flow, "A question after the yes"), /answer about behaviour[^\n]*repeat step 6[^\n]*module file[^\n]*spec[^\n]*new `spec, version <n>` line[^\n]*before[^\n]*go on/i)
  assert.match(sectionOf(flow, "Cut off"), /`yes` or `spec`[^\n]*`Answer:` about behaviour[^\n]*no module file holds yet[^\n]*`Written:` line after the last `spec` line[^\n]*step 6 first/)
})

test("everything is asked before the yes", () => {
  assert.match(step("Ask"), /generating the spec[^\n]*docs tree[^\n]*auto mode/)
  assert.match(sectionOf(flow, "A question after the yes"), /`Stop:`[^\n]*`build\.md`[^\n]*`Answer:`/)
  assert.match(sectionOf(flow, "A question after the yes"), /While tasks are built[^\n]*four reasons/)
})

test("a no changes nothing, and push or keep then ends the round", () => {
  assert.match(step("One yes"), /A no changes nothing[^\n]*"Present Options"/)
  assert.match(step("One yes"), /push or keep[^\n]*`Round <n>: not built`/)
  assert.match(step("One yes"), /all that "keep" writes for the round[^\n]*no module file and no spec/)
})

test("in a round the plan step only adds tasks and asks nothing", () => {
  const plan = sectionOf(skill("writing-plans"), "In a round of changes")
  assert.match(plan, /`## Round <n>`[^\n]*numbered on from the last task/)
  assert.match(plan, /earlier tasks[^\n]*untouched/i)
  assert.match(plan, /Ask nothing[^\n]*add the tasks[^\n]*the plan[^\n]*way to build/)
  assert.match(plan, /repo with a `Merged:` line[^\n]*no task/i)
  assert.match(skill("writing-plans"), /^2\. .*a build has begun.*"In a round of changes"/m)
})

test("a round's tasks are found by number after the earlier ones, and the brief stops there", () => {
  const dir = mkdtempSync(join(tmpdir(), "round-plan-"))
  try {
    const plan = join(dir, "plan.md")
    writeFileSync(plan, "# Plan\n\n## Global Constraints\n- keep\n\n### Task 1: Old\nold text\n\n## Round 1\n\n### Task 2: New\nnew text\n\n### Task 3: Last\nlast text\n")
    const out = join(dir, "brief.md")
    execFileSync("bash", [join(ROOT, "skills/subagent-driven-development/scripts/task-brief"), plan, "2", out], { stdio: "pipe" })
    const brief = readFileSync(out, "utf8")
    assert.ok(brief.includes("- keep") && brief.includes("new text"))
    assert.doesNotMatch(brief, /old text|last text/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("in a round the module sessions follow each other and save their answers with the wanted changes", () => {
  const session = sectionOf(skill("spec-driven-development"), "In a round of changes")
  assert.match(session, /follow each other[^\n]*no progress line/i)
  assert.match(session, /`Settled:` line in `wanted-changes\.md`[^\n]*not in the module file/)
  assert.match(session, /After the PM's yes[^\n]*reopen[^\n]*new[^\n]*`capability-map\.md`/)
})

test("the spec is generated again before the first task, without a step of its own", () => {
  assert.match(step("Module files and spec"), /`spec-generate`[^\n]*"Inside the solo build"/)
  assert.match(step("Module files and spec"), /No change of behaviour[^\n]*stay as they are/)
  const inside = sectionOf(skill("spec-generate"), "Inside the solo build")
  for (const caller of ["round of changes", "release", "discarded build"]) assert.ok(inside.includes(caller), caller)
  assert.match(inside, /docs tree in the feature's worktree/)
})

test("a round builds only its own tasks: skipped ones are not tried again", () => {
  const rule = sectionOf(text("references/solo-build.md"), "A task's start")
  assert.match(rule, /last `Round <n>:` line[^\n]*`tasks <first>–<last>`[^\n]*only these tasks count[^\n]*skipped[^\n]*waits/)
  for (const name of ["executing-plans", "subagent-driven-development"]) assert.match(skill(name), /round of changes[^.]*only\s+its\s+tasks\s+count/i, name)
})

test("a round is built in the way chosen before, with one review and no repeated first test run", () => {
  const build = step("Build")
  assert.match(build, /last `Way:` line/)
  assert.doesNotMatch(build, /first test run/)
  assert.match(skill("using-git-worktrees"), /`First test run:` line for this repo[^\n]*skip Step 3/)
  assert.match(build, /one review of the new commits/)
})

test("the PM's decision is saved in the build file only once it is built", () => {
  assert.match(step("Build"), /`complete` line[^\n]*`Ruling: … — by the PM, instead of: …`/)
})

test("a round that was cut off goes on after its last line", () => {
  const rows = Object.fromEntries([...sectionOf(flow, "Cut off").matchAll(/^- `(open|yes|spec|tasks)`[^:]*: .*?step (\d)/gm)].map((match) => [match[1], match[2]]))
  assert.deepEqual(rows, { open: "2", yes: "6", spec: "7", tasks: "8" })
  assert.match(sectionOf(flow, "Cut off"), /Ask nothing that a `Settled:`, `Answer:` or `yes` line answers/)
})

test("an open round goes on only once the worktrees are there", () => {
  const start = sectionOf(text("references/solo-build.md"), "Start")
  const last = start.split("\n").filter((line) => /^\d+\. /.test(line)).at(-1) ?? ""
  assert.match(last, /Once the worktrees are there/)
  assert.match(start, /Then create the worktrees, or restore them/)
})

test("a wish while something is built waits, and is told apart from a round that was cut off", () => {
  const wish = sectionOf(flow, "A wish while something is built")
  assert.match(wish, /`build done` or `merge request created`/)
  assert.match(wish, /No round has its yes[^\n]*`Round <n>: open`[^\n]*build that has not ended goes on with the build[^\n]*waits/)
  assert.match(wish, /`## Round <n\+1>`[^\n]*no `Round` line/)
  assert.match(step("The choices again"), /`Round <n>: built`[^\n]*`build done`/)
  assert.match(step("The choices again"), /`Round <n\+1>: open`/)
})

test("a wanted change that is a feature of its own starts no round before the PM decided", () => {
  const own = step("A feature of its own")
  assert.match(own, /suggest opening one[^\n]*wait/)
  assert.match(own, /`Merged:` line[^\n]*always a new feature/)
  assert.match(own, /still open[^\n]*can still get a round/)
})

test("a docs home that gets its first task is used again, and its branch is not created a second time", () => {
  const detect = skill("using-git-worktrees").split("## Step 0")[1].split("## Step 1")[0]
  const line = detect.split("\n").find((part) => part.startsWith("**Only a `Docs home:` line")) ?? ""
  assert.match(line, /gets its first task[^\n]*no second branch[^\n]*`Repo:` line with the same values[^\n]*Step 2/)
  assert.match(line, /branch is gone[^\n]*Step 1/)
})

test("a round carries out the workflow entries of its moments again", () => {
  assert.match(step("Build"), /workflow entries of its moments[^\n]*again[^\n]*workflow-entries\.md/)
})
