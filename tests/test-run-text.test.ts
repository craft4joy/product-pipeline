import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const read = (path: string): string => (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), "utf8") : "")
const section = (text: string, title: string): string => text.split(`\n## ${title}\n`)[1]?.split("\n## ")[0] ?? ""
const testRun = read("references/test-run.md")
const finishing = read("skills/finishing-a-development-branch/SKILL.md")
const release = read("skills/close-feature/SKILL.md")
const helper = read("skills/ask-product-pipeline/SKILL.md")
const LINK = "../../references/test-run.md"

/** The states of `Result` in the script. */
const STATES = [...(read("scripts/test-run.ts").match(/^export type Result = \{ state: (.+?);/m)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((match) => match[1])

describe("what the PM learns about a test run", () => {
  test("each state of the script has a row that says what the PM reads", () => {
    const rows = section(testRun, "What the PM reads").split("\n").flatMap((line) => line.match(/^\| `([^`]+)` \|/)?.[1] ?? [])

    assert.equal(STATES.length, 7)
    assert.deepEqual([...rows].sort(), [...STATES].sort())
  })

  test("the step waits for the result of exactly what it pushed", () => {
    const after = section(testRun, "After a push")

    assert.match(after, /result <workspace> <repo> <branch> --at <pushed commit> --wait/)
    assert.match(after, /15 minutes/)
    assert.match(after, /one message for all repos/)
    assert.match(after, /`lock: missing`[^\n]*lock on/)
  })

  test("a line about passed tests says what did not run and what stands before the merge", () => {
    const reads = section(testRun, "What the PM reads")

    assert.match(reads, /`left out:` lines: how many/)
    assert.match(reads, /with the lock on: it has to be brought up to date before/)
    assert.match(reads, /without the lock: it can be merged[^\n]*safer/)
  })

  test("the cause comes before the fix, nothing changes on the way, and a run is repeated once", () => {
    const cause = section(testRun, "The cause")

    assert.match(cause, /change nothing on the way/)
    assert.match(cause, /systematic-debugging`, Phases 1 to 3/)
    assert.match(cause, /repeat the run once[^\n]*never a second time/)
    assert.match(cause, /fails at random/)
    assert.match(cause, /Suggest no fix/)
  })

  test("the next step has a row for each case that holds a merge back", () => {
    const rows = section(testRun, "The next step").split("\n").filter((line) => line.startsWith("| ")).slice(1)

    assert.equal(rows.length, 7)
    assert.match(rows[0], /`failed` or `conflict`[^\n]*"fix the tests of F-<n>"/)
    assert.match(rows[1], /`not started` and `behind <base>:`[^\n]*"bring F-<n> up to date"/)
    assert.match(rows[2], /`unreadable`[^\n]*in GitHub before the merge/)
    assert.match(rows[3], /`running`[^\n]*wait/)
    assert.match(rows[4], /`lock: on`[^\n]*"bring F-<n> up to date"/)
    assert.match(rows[5], /brings the test run[^\n]*first/)
    assert.match(rows[6], /merges it/)
  })

  test("a performance test that failed is part of the line, and starts nothing", () => {
    const reads = section(testRun, "What the PM reads")
    assert.match(reads, /`too slow:`[^\n]*limit[^\n]*time in GitHub[^\n]*PM's computer/)
    assert.match(reads, /`too slow:`[^\n]*can be merged/)
    assert.match(reads, /no search for the cause, no repeat and no fix[^\n]*PM asks/)
    assert.doesNotMatch(section(testRun, "The next step"), /too slow|performance/)
    assert.match(read("references/test-run-fix.md"), /performance test[^\n]*GitHub[^\n]*only when the PM asks/)
  })

  test("a failed functional test is told as the behaviour it belongs to", () => {
    assert.match(testRun, /`bucket: functional tests`[^\n]*test ID[^\n]*behaviour/)
  })

  test("a merge request the lock holds back is named although it has no test run", () => {
    assert.match(section(testRun, "What the PM reads"), /^\| `none` \|[^\n]*`lock: on`[^\n]*"The next step"/m)
    assert.match(helper, /`none` without `lock: on`/)
  })

  test("no command holds a number sign, which the shell takes for a comment", () => {
    for (const path of ["references/test-run.md", "references/test-run-fix.md", "skills/setup/test-run.md", "skills/setup/SKILL.md"]) assert.doesNotMatch(read(path), /#<?number/, path)
  })
})

describe("the fix of a failed run", () => {
  const fix = read("references/test-run-fix.md")

  test("one yes starts it and covers its pushes; a change of the product is none", () => {
    const yes = section(fix, "The yes")
    assert.match(yes, /one yes, in any session, without auto mode\. "ok"/)
    assert.match(yes, /Before it, no file, branch or merge request changes/)
    assert.match(yes, /covers the fix, its pushes and, for `<base>`, its merge request/)
    assert.match(yes, /Nothing failed[^\n]*change nothing/)
    assert.match(yes, /changes what the product does[^\n]*no fix/)
    assert.match(yes, /\[changes after the build\]/)
    assert.match(yes, /a feature of its own/)
  })

  test("it is made in a worktree, for each of the three things that can fail", () => {
    const where = section(fix, "Where")
    assert.match(where, /never the normal folder/)
    assert.match(where, /[Nn]o worktree can be made: say why and stop/i)
    assert.match(where, /^\| A merge request of a build \|[^\n]*`Repo:`/m)
    assert.match(where, /^\| A merge request without a build \|[^\n]*--detach[^\n]*HEAD:<branch>/m)
    assert.match(where, /^\| `<base>` \|[^\n]*`fix\/<short name>`[^\n]*merge request of its own/m)
  })

  test("it is tested and reviewed before the push, and there are three at most", () => {
    const doing = section(fix, "Doing it")
    const steps = ["Phase 4", "Run all tests", "one new reviewer", "`Before the push`", "Push without another question", "After a push"]
    for (const [i, words] of steps.entries()) assert.ok(doing.indexOf(words) > (i ? doing.indexOf(steps[i - 1]) : -1), words)
    assert.match(doing, /Three fixes in all, the first one included[^\n]*push nothing more/)
    assert.match(fix, /no round of changes: no wanted change, no new spec, no progress line, and no docs tree check/)
  })

  test("a test changes only after the PM agreed, and a no pushes nothing", () => {
    const change = section(fix, "A test that has to change")
    assert.match(change, /changed, deleted or left out only after the PM agreed/)
    assert.match(change, /stop before the push and ask/)
    assert.match(change, /commit message[^\n]*why/)
    assert.match(change, /After a no:[^\n]*stays as it was, and nothing is pushed/)
  })

  test("a conflict is merged, and the docs tree comes from the base branch and the check", () => {
    const conflict = section(fix, "A conflict with the base branch")
    assert.match(conflict, /`git merge origin\/<base>`, never a rebase/)
    const steps = ["Whole files:", "Merge commit:", "Docs tree check:"]
    for (const [i, words] of steps.entries()) assert.ok(conflict.indexOf(words) > (i ? conflict.indexOf(steps[i - 1]) : -1), words)
    assert.match(conflict, /`kept:`[^\n]*missing/)
    assert.match(conflict, /ask the PM/)
  })

  test("bringing it up to date needs no further question", () => {
    assert.match(section(fix, "Up to date"), /are the yes to the push/)
    assert.match(section(fix, "Up to date"), /gh pr update-branch <number>/)
  })

  test("a push of the build first takes in what came onto its branch in GitHub", () => {
    assert.match(finishing, /git log --oneline HEAD\.\.origin\/<feature-branch>[^\n]*"Take in what came" in \[the fix of a failed run\]/)
    assert.match(section(fix, "Up to date"), /\*\*Take in what came:\*\*[^\n]*git pull --no-rebase --no-edit/)
  })
})

describe("the steps that use it", () => {
  test("a build looks at the run after its push, before it names the next step", () => {
    const last = finishing.split("**After the last repo:**")[1]?.split("### Option 2")[0] ?? ""

    assert.ok(last.includes(`"After a push" in [the test run](${LINK})`))
    assert.ok(last.indexOf("After a push") < last.indexOf("Name the next step"))
  })

  test("the PM's own words about the tests find the skill", () => {
    assert.match(finishing, /^description: .*whether the tests passed in GitHub.*failed run fixed.*brought up to date/m)
    assert.match(finishing, /^- The PM asks whether the tests passed in GitHub[^\n]*"When the PM asks" in \[the test run\]/m)
    assert.match(finishing, /^- The PM wants a failed run fixed[^\n]*\[the fix of a failed run\]/m)
  })

  test("the release looks at the base branch once it is recorded, and does not wait", () => {
    const record = release.split("### Step 5: Record, clean up, close")[1]?.split("### Step 6")[0] ?? ""
    const look = record.split("\n").find((line) => line.includes("test-run.ts result")) ?? ""

    assert.ok(record.indexOf("released") < record.indexOf("test-run.ts result"))
    assert.match(look, / base`/)
    assert.doesNotMatch(look, /--wait/)
    assert.ok(release.includes(LINK))
  })

  test("the helper names the result of an open merge request and never sets the lock", () => {
    assert.match(helper, /^\| 10 \|[^\n]*"The next step" in \[the test run\]/m)
    assert.match(helper, /test-run\.ts result/)
    assert.doesNotMatch(helper, /lock on/)
    assert.match(helper, /^description: .*`build\.md`.*test run in GitHub/m)
    assert.match(helper.split("## All open features")[1] ?? "", /The next step/)
  })
})
