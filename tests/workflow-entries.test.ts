import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { describe, test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const read = (path: string): string => (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), "utf8") : "")
const skill = (name: string): string => read(`skills/${name}/SKILL.md`)
const entries = read("references/workflow-entries.md")
const section = (title: string, text = entries): string => text.split(`\n## ${title}\n`)[1]?.split("\n## ")[0] ?? ""
const MOMENTS = ["Before the first task", "Before every commit", "At the end of the build", "Before the push", "After the merge"]

describe("workflow entries", () => {
  test("the five moments stand in the order of the constitution format, each with who carries them out", () => {
    const rows = [...section("The moments").matchAll(/^\| `(.+?)` \|.*\| (.+?) \|$/gm)].map((match) => [match[1], match[2]])
    assert.deepEqual(rows.map(([moment]) => moment), MOMENTS)
    assert.deepEqual(rows.map(([, who]) => who), ["Build", "Whoever commits, also a subagent", "Build", "Build", "Release"])
    assert.ok(read("references/constitution-format.md").includes(MOMENTS.map((moment) => `\`${moment}\``).join(", ")))
  })

  test("before the push is also before keep, also without a remote", () => {
    assert.match(section("The moments"), /`Before the push` \|[^\n]*"push" or "keep"[^\n]*remote/)
  })

  test("the global ones come first, then the order in which they stand", () => {
    assert.match(section("Carrying out"), /global[^\n]*first, then[^\n]*order in which they stand/)
  })

  test("what only the PM can do is told with its command", () => {
    assert.match(section("Carrying out"), /only the PM can do[^\n]*tell the PM[^\n]*command/i)
  })

  test("an entry is no yes to a push, a merge request or a link", () => {
    assert.match(section("Carrying out"), /no yes to a push, a merge request or opening a link/)
  })

  test("a branch that holds nothing of the build gets none, and after the merge no repo is changed", () => {
    assert.match(section("Carrying out"), /`Repo:` line and no `Merged:` line/)
    assert.match(section("Carrying out"), /only a repo whose branch holds a commit of its own/)
    assert.match(section("Carrying out"), /After the merge nothing is changed in a repo/)
  })

  test("a line remembers what was carried out; once is once per feature, the others come again in a round of changes", () => {
    assert.ok(entries.includes("`Workflow: <entry name> — <moment> — done`"))
    assert.ok(entries.includes("`— failed: <why>`"))
    const again = section("Not twice")
    assert.match(again, /`Before the first task`:[^\n]*a task of the build has a `started` line[^\n]*not carried out[^\n]*[Ii]n a round of changes only the round's own tasks count/)
    assert.match(read("references/solo-build.md"), /once a task of the build has a `started` line, use the file that is there; in a round of changes only the round's own tasks count/)
    assert.match(again, /`done` line counts until a later `Task <N>: started` line[^\n]*before `Task 1: started`/)
    assert.match(again, /`Once per feature\.`[^\n]*`done` line[^\n]*not carried out again/)
  })

  test("a fix of a failed run carries out the entries around its commits and its push, and leaves no line", () => {
    const fix = section("A fix")
    assert.match(fix, /`Before every commit` and `Before the push`/)
    assert.match(fix, /`Once per feature\.`[^\n]*merge request of its own or belongs to no feature[^\n]*once for all its tries/)
    assert.match(fix, /no `Workflow:` line/)
  })

  test("a failure before the push pushes nothing, before keep it leaves the branch, after the merge it is named", () => {
    const fails = section("When an entry fails")
    assert.match(fails, /"push"[^\n]*push nothing, in no repo/)
    assert.match(fails, /"keep"[^\n]*branch stays/)
    assert.match(fails, /`After the merge`[^\n]*name it[^\n]*go on/)
  })

  test("before a commit the changes go into that commit, at the other moments into one of their own", () => {
    assert.match(section("Carrying out"), /What it changed:[^\n]*`<feature ID> <entry name>`[^\n]*`Before every commit`[^\n]*into the commit that follows/)
  })

  test("what a failed entry changed is taken back alone, or named to the PM", () => {
    const fails = section("When an entry fails")
    assert.match(fails, /not committed[^\n]*take back only what the entry itself changed/i)
    assert.match(fails, /cannot tell[^\n]*name the files to the PM/)
    assert.match(fails, /never a checkout or a reset of everything/i)
  })

  test("the pipeline's own commits of the docs do not bring a branch workflow entries", () => {
    const command = entries.match(/`(git log --oneline <commit>\.\.<branch>[^`]*)`/)?.[1] ?? "false"
    const repo = mkdtempSync(join(tmpdir(), "own-commit-"))
    const git = (...args: string[]) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", stdio: "pipe" }).trim()
    const commit = (file: string) => {
      mkdirSync(dirname(join(repo, file)), { recursive: true })
      writeFileSync(join(repo, file), "x\n")
      git("add", file)
      git("commit", "-qm", file)
    }
    try {
      git("init", "-q", "-b", "feature")
      for (const [key, value] of [["user.email", "test@example.com"], ["user.name", "test"], ["commit.gpgsign", "false"], ["core.hooksPath", ".git/hooks"]]) git("config", key, value)
      commit("start")
      const start = git("rev-parse", "HEAD")
      const own = () => execFileSync("bash", ["-euc", command.replace("<commit>", start).replace("<branch>", "feature")], { cwd: repo, encoding: "utf8", stdio: "pipe" }).trim()
      for (const file of ["docs/constitution/WORKFLOW.md", "docs/behaviour/one.md"]) commit(file)
      assert.equal(own(), "")
      commit("docs/other.md")
      assert.match(own(), /docs\/other\.md$/)
    } finally {
      rmSync(repo, { recursive: true, force: true })
    }
  })

  test("the message names what was carried out, and nothing without an entry", () => {
    assert.match(section("The message"), /names the entries that were carried out/)
    assert.match(entries, /No entry[^\n]*mention nothing/)
  })

  test("each moment is named where the step comes to it, and leads to the one place", () => {
    const places: [string, string][] = [
      ["references/solo-build.md", "Before the first task"],
      ["references/solo-build.md", "Before every commit"],
      ["skills/finishing-a-development-branch/SKILL.md", "At the end of the build"],
      ["skills/finishing-a-development-branch/SKILL.md", "Before the push"],
      ["skills/close-feature/SKILL.md", "After the merge"],
    ]
    for (const [path, moment] of places) assert.match(read(path), new RegExp(`\`${moment}\`[^\\n]*workflow-entries\\.md\\)`), `${path}: ${moment}`)
  })
})

describe("the plan step follows the constitution", () => {
  const plan = skill("writing-plans")

  test("it reads the constitution parts of the build", () => {
    assert.match(plan, /row "Plan, build and its review"[^\n]*design system, the coding standards and the workflow/)
  })

  test("a feature without a change of behaviour is planned from the module files and the acceptance criteria", () => {
    assert.match(plan, /`No behaviour changes\.`[^\n]*decisions in the module files[^\n]*acceptance criteria/)
  })

  test("in every plan a decision that changes no behaviour has a task too", () => {
    assert.match(section("Self-Review", plan), /every decision of the module files that changes no behaviour/)
    assert.match(plan, /build writes[^\n]*constitution entries[^\n]*by itself/i)
  })

  test("coding standards and the design system go into the Global Constraints, workflow entries get no task", () => {
    assert.match(plan, /Global Constraints[^\n]*coding standard[^\n]*by name/)
    assert.match(plan, /Global Constraints[\s\S]*?design system[^\n]*tokens and components/)
    assert.match(plan, /workflow entry gets no task/)
  })

  test("the snapshot is taken with the line of a new plan, not in a round of changes", () => {
    const handoff = section("Execution Handoff", plan)
    const command = "node <plugin>/scripts/constitution-check.ts snapshot <workspace> <feature folder>"
    assert.ok(handoff.includes(command))
    assert.ok(handoff.indexOf(command) < handoff.indexOf("<date> plan written"))
    assert.match(section("In a round of changes", plan), /no snapshot/)
  })
})

describe("the reviews of the build hold the change against the constitution", () => {
  for (const path of ["skills/requesting-code-review/code-reviewer.md", "skills/subagent-driven-development/task-reviewer-prompt.md"])
    test(path, () => {
      const text = read(path).replace(/\s+/g, " ")
      assert.ok(text.includes("[CONSTITUTION]"))
      assert.match(text, /goes against an entry is Important at least, also when it is only about style/)
      assert.match(text, /[Nn]ame the entry/)
      assert.match(text, /no test can show it[^.]*the place itself is the evidence/)
      assert.match(text, /tool of the product already enforces, such as a linter/)
      assert.match(text, /No coding standards[^.]*general quality/)
      assert.match(text, /`\(overruled by …\)`[^.]*`# Other open features`[^.]*does not count/)
      assert.match(text, /agreed exception is no finding/)
    })

  test("the dispatches hand over the saved constitution", () => {
    for (const path of ["skills/subagent-driven-development/SKILL.md", "skills/subagent-driven-development/references/final-review.md", "skills/executing-plans/SKILL.md"])
      assert.match(read(path), /`constitution\.md`/, path)
  })

  test("a fix that no test can show needs none, and a place that stays is written down for the PM", () => {
    const inline = skill("executing-plans").replace(/\s+/g, " ")
    assert.match(inline, /goes against a constitution entry[^.]*never Minor/)
    assert.match(inline, /no test can show[^.]*needs no failing test/)
    for (const path of ["skills/subagent-driven-development/references/final-review.md", "skills/executing-plans/SKILL.md"]) assert.match(read(path), /`Against:` line/, path)
  })
})

test("a place that has its Against: line is not fixed again, in no review", () => {
  assert.match(read("skills/subagent-driven-development/references/fix-loop.md").replace(/\s+/g, " "), /three routes leave it immediately.*place already has an `Against:` line for that entry[^.]*leaves the loop/)
  for (const path of ["skills/subagent-driven-development/references/final-review.md", "skills/executing-plans/SKILL.md"]) assert.match(read(path).replace(/\s+/g, " "), /already has an `Against:` line for that entry[^.]*not fixed/, path)
  for (const path of ["skills/subagent-driven-development/references/fix-loop.md", "skills/subagent-driven-development/references/final-review.md", "skills/executing-plans/SKILL.md"]) {
    const text = read(path).replace(/\s+/g, " ")
    assert.match(text, /already has an `Against:` line for that entry[^.]*no later `Against settled:` one/, path)
    assert.match(text, /A place the round of changes is to change is fixed/, path)
  }
  assert.match(skill("subagent-driven-development").replace(/\s+/g, " "), /an `Against:` line only when you see yourself that the task can't be done otherwise/)
  assert.match(read("skills/subagent-driven-development/references/final-review.md").replace(/\s+/g, " "), /Point it at the `Against:` lines of `build\.md`/)
})

test("whoever asks for a review knows the constitution's placeholder", () => {
  assert.match(skill("requesting-code-review"), /`\[CONSTITUTION\]`/)
})

test("a step that names repos/ also names the folder outside", () => {
  const files = ["references", "skills"].flatMap((dir) => readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" }).filter((name) => name.endsWith(".md")).map((name) => join(dir, name)))
  for (const file of files.filter((file) => !file.startsWith(join("skills", "setup"))))
    for (const [place, after] of read(file).replace(/\s+/g, " ").matchAll(/`repos\/[^`]*`(.{0,40})/g)) assert.match(after, /folder outside/, `${file}: ${place}`)
})

test("no text of the build and the release calls an entry a rule or names the old places", () => {
  for (const path of ["references/workflow-entries.md", "references/solo-build.md", "references/changes-after-the-build.md", "references/docs-tree-check.md", "skills/writing-plans/SKILL.md", "skills/finishing-a-development-branch/SKILL.md", "skills/close-feature/SKILL.md"]) {
    const text = read(path)
    assert.ok(text, path)
    assert.doesNotMatch(text, /docs\/rules|docs\/GLOSSARY|terms\.md|`rules\/`|Rule waits|terms and rules|docs tree and rules|knowledge-record/, path)
    // the rules a process follows keep the word
    const own = /spec-rules\.md|(?:domain|spec|hand-off|out-of-scope) rules|the rules (?:for it|for a merged repo|in "A task's start")|^## Rules$|naming and copy rules|rules something out/gm
    assert.doesNotMatch(text.replace(own, ""), /\brules?\b(?! on)/i, path)
  }
})
