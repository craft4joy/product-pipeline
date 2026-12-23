import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"

const ROOT = join(import.meta.dirname, "..")
const text = (path: string): string => readFileSync(join(ROOT, path), "utf8")

test("the start checks everything before it creates anything", () => {
  const start = text("references/solo-build.md").split("## During the build")[0]
  for (const part of ["`plan.md`", "`released`", "`Way:`", "never commits or pushes on its own", "auto mode", "code-writing"]) assert.ok(start.includes(part), part)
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
test("one AI for everything: the record lies in the feature folder", () => buildSkill("executing-plans"))
test("a task that cannot be finished is skipped with those that depend on it, and tried again later", () => {
  assert.match(text("skills/subagent-driven-development/references/handling-reports.md"), /`Task <N>: skipped/)
  assert.match(text("skills/subagent-driven-development/references/resuming.md"), /skipped[^\n]*tried again/)
})

const section = (heading: string): string => text("references/solo-build.md").split(`\n## ${heading}\n`)[1]?.split("\n## ")[0] ?? ""

test("the last review is saved per repo and not repeated", () => {
  const review = section("The last review")
  assert.ok(review.includes("`Final review: done — <repo> at <commit>`"))
  assert.ok(review.includes("A repo with such a line is not reviewed again"))
  assert.ok(review.includes("only the commits since"))
  assert.ok(text("skills/subagent-driven-development/references/final-review.md").includes('"The last review"'))
})

test("a task's starting commit is saved, so a cut-off task can still be undone", () => {
  assert.ok(text("references/solo-build.md").includes("`Task <N>: started — <repo> at <commit>`"))
  assert.ok(text("skills/subagent-driven-development/references/handling-reports.md").includes('"A skipped task"'))
})

// Runs the commands as the skill's reader would, in a real repo.
type Git = (...args: string[]) => string
// Placeholders of a sandboxed shell: not the task's, so never named and never touched.
const PLACEHOLDERS = [".bashrc"]
// `work` may return the task's BASE; without one it is the repo's first commit.
function skipIn(work: (repo: string, git: Git) => string | void, after: (git: Git, repo: string) => void = () => {}) {
  const repo = mkdtempSync(join(tmpdir(), "skip-"))
  const git = (...args: string[]) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).trim()
  try {
    git("init", "-q")
    git("config", "user.email", "test@example.com")
    git("config", "user.name", "test")
    git("config", "commit.gpgsign", "false")
    git("config", "core.hooksPath", ".git/hooks")
    writeFileSync(join(repo, "kept"), "kept\n")
    git("add", "-A")
    git("commit", "-qm", "base")
    const first = git("rev-parse", "HEAD")
    const base = work(repo, git) || first
    const before = git("rev-parse", "HEAD")
    const commands = section("A skipped task").match(/```bash\n([\s\S]*?)```/)?.[1] ?? "false"
    const unstaged = execFileSync("git", ["-C", repo, "status", "--porcelain", "-uall", "-z"], { encoding: "utf8" })
      .split("\0")
      .filter((entry) => /^.[^ ] /.test(entry))
      .map((entry) => entry.slice(3))
      .filter((file) => !PLACEHOLDERS.includes(file))
    const filled = commands.replaceAll("<BASE>", base).replaceAll("<N>", "2").replaceAll("<FILES>", unstaged.map((file) => `'${file}'`).join(" "))
    execFileSync("bash", ["-euc", filled], { cwd: repo, stdio: "pipe" })
    const left = git("status", "--porcelain").split("\n").filter((line) => line && !PLACEHOLDERS.includes(line.slice(3)))
    assert.deepEqual(left, [])
    assert.equal(git("diff", "--stat", base, "HEAD"), "")
    after(git, repo)
    return { git: git("log", "--format=%s"), moved: before !== git("rev-parse", "HEAD") }
  } finally {
    rmSync(repo, { recursive: true, force: true })
  }
}

test("skipping a task with no commits and no changes does nothing", () => {
  assert.equal(skipIn(() => {}).moved, false)
})

test("skipping a task keeps new untracked files readable in the history and removes them", () => {
  const { git } = skipIn((repo) => {
    mkdirSync(join(repo, "new"))
    writeFileSync(join(repo, "new", "file"), "half\n")
  })
  assert.ok(git.includes("Task 2: attempt, not finished"))
})

test("skipping a task undoes its commits and its uncommitted changes", () => {
  skipIn((repo, git) => {
    writeFileSync(join(repo, "kept"), "changed\n")
    git("commit", "-qam", "first step")
    writeFileSync(join(repo, "added"), "added\n")
    git("add", "added")
    git("commit", "-qm", "second step")
    rmSync(join(repo, "kept"))
    writeFileSync(join(repo, "untracked"), "half\n")
  })
})

test("skipping a task never goes around the repo's commit hooks: a refused attempt is stashed, earlier commits are reverted", () => {
  assert.doesNotMatch(text("references/solo-build.md"), /--no-verify/)
  skipIn(
    (repo, git) => {
      writeFileSync(join(repo, "kept"), "changed\n")
      git("commit", "-qam", "first step")
      writeFileSync(join(repo, "untracked"), "half\n")
      mkdirSync(join(repo, ".git", "hooks"), { recursive: true })
      writeFileSync(join(repo, ".git", "hooks", "pre-commit"), "#!/bin/sh\nexit 1\n", { mode: 0o755 })
    },
    (git) => {
      assert.match(git("stash", "list"), /Task 2, unfinished attempt/)
      assert.equal(git("diff", "--name-only", "stash@{0}^1", "stash@{0}"), "untracked")
      assert.doesNotMatch(git("log", "--format=%s"), /attempt, not finished/)
      assert.match(git("log", "--format=%s"), /Revert "first step"/)
    },
  )
})

const refuseCommits = (repo: string) => {
  mkdirSync(join(repo, ".git", "hooks"), { recursive: true })
  writeFileSync(join(repo, ".git", "hooks", "pre-commit"), "#!/bin/sh\nexit 1\n", { mode: 0o755 })
}

for (const hook of [false, true]) {
  test(`skipping a task leaves a read-only placeholder alone, ${hook ? "also when a hook refuses the commit" : "and commits the rest"}`, () => {
    skipIn(
      (repo, git) => {
        writeFileSync(join(repo, ".bashrc"), "", { mode: 0o444 })
        writeFileSync(join(repo, "gone"), "gone\n")
        git("add", "gone")
        git("commit", "-qm", "earlier task")
        const base = git("rev-parse", "HEAD")
        git("rm", "-q", "gone")
        git("mv", "kept", "renamed")
        writeFileSync(join(repo, "new file"), "half\n")
        if (hook) refuseCommits(repo)
        return base
      },
      (git, repo) => {
        assert.equal(statSync(join(repo, ".bashrc")).mode & 0o777, 0o444)
        assert.equal(git("log", "--all", "--format=%H", "--", ".bashrc"), "")
        assert.equal(git("stash", "list") !== "", hook)
      },
    )
  })
}

test("after a restart the begun task is ended before a skipped one is tried again, so a finished task stays", () => {
  const rule = section("A task's start")
  assert.ok(rule.includes("End it, finished or skipped, before another task starts"))
  assert.ok(rule.includes("first the begun task, then the tasks never begun, then the skipped ones"))
  assert.ok(rule.includes("before those that depend on it"))
  assert.ok(text("skills/subagent-driven-development/references/resuming.md").includes('"A task\'s start"'))
  // Task 3 was skipped, 4 is complete, 6 was begun when the build was cut off.
  const commit = (repo: string, git: Git, file: string) => {
    writeFileSync(join(repo, file), `${file}\n`)
    git("add", file)
    git("commit", "-qm", file)
  }
  let repo6 = ""
  skipIn(
    (repo, git) => {
      repo6 = repo
      commit(repo, git, "task4")
      const base6 = git("rev-parse", "HEAD")
      writeFileSync(join(repo, "task6"), "half\n")
      return base6
    },
    (git) => {
      commit(repo6, git, "task3") // only now, after Task 6 was ended
      assert.equal(git("ls-files"), "kept\ntask3\ntask4")
    },
  )
})

test("the loop takes BASE from the started line", () => {
  const skill = text("skills/subagent-driven-development/SKILL.md")
  assert.doesNotMatch(skill, /Record BASE \(`git rev-parse HEAD`\)/)
  assert.ok(skill.split("### 1. Dispatch the implementer")[1].split("### 2.")[0].includes("`started` line"))
})

test("a failure the PM accepted at the first test run blocks no task and no fix pass", () => {
  const run = section("During the build")
  assert.ok(run.includes("do not count against a task or a fix pass, only at the last test run"))
  assert.ok(run.includes("every other failure counts"))
  assert.ok(run.includes("a test command that covers the task and leaves them out, and a `Ruling:`"))
  assert.ok(run.includes("name them in every dispatch that runs tests"))
})

test("after a restart in the middle of a task the work already there is looked at first", () => {
  assert.ok(section("A task's start").includes("first look at `git log <BASE>..HEAD` and `git status`"))
})

test("the fix pass runs the whole suite of each repo it changed", () => {
  assert.ok(text("skills/executing-plans/SKILL.md").includes("the whole suite of each repo the pass changed"))
})

const finish = () => text("skills/finishing-a-development-branch/SKILL.md")
const finishSection = (heading: string): string => finish().split(`\n${heading}\n`)[1]?.split(/\n#{2,3} /)[0] ?? ""

test("the menu is upstream's", () => {
  const menu = (s: string) => s.match(/Implementation complete\. What would you like to do\?[\s\S]*?Which option\?/)?.[0]
  assert.ok(menu(finish()))
  assert.equal(menu(finish()), menu(text("tests/fixtures/upstream/skills/finishing-a-development-branch/SKILL.md")))
  assert.doesNotMatch(finish(), /detached HEAD/i)
})

test("decisions a user would notice reach the module files before a merge or push", () => {
  const rule = section("The spec follows the build")
  assert.ok(rule.includes("AI's call (build)") && rule.includes("not built (build)"))
  const link = finish().indexOf('"The spec follows the build" in [solo build](../../references/solo-build.md)')
  assert.ok(link > 0 && link < finish().indexOf("### Option 1"))
})

test("the AI never force-deletes the branch itself", () => {
  assert.match(finish(), /give the PM the command[^\n]*`git branch -D/)
  for (const [, block] of finish().matchAll(/```bash\n([\s\S]*?)```/g)) assert.doesNotMatch(block, /branch -D|--force|--hard/)
})

test("each end of a build has its progress line", () => {
  for (const line of ["build done", "merge request created", "merged locally", "build discarded"]) assert.ok(finish().includes(`\`${line}\``), line)
})

test("the closing message exists once, and the build skills point to it", () => {
  assert.equal(finish().match(/^### The closing message$/gm)?.length, 1)
  for (const path of ["skills/executing-plans/SKILL.md", "skills/subagent-driven-development/references/final-review.md"]) {
    assert.ok(text(path).includes('"The closing message"'), path)
    assert.doesNotMatch(text(path), /collect every/, path)
  }
})

test("what the choice did is saved per repo before the worktree goes", () => {
  for (const line of ["`Merged: <repo> — the PM said so`", "`Docs home: <name> — branch <branch> — worktree <path> — from <base branch> at <commit>`", "`Merge request: <repo> — <url>`"]) assert.ok(section("The build file").includes(line), line)
  for (const line of ["`Merged: <repo> — into <base branch> — <before>..<after>`", "`Merge request: <repo> — <url>`"]) assert.ok(finish().includes(line), line)
  const merge = finishSection("### Option 1: Merge Locally")
  assert.ok(merge.indexOf("`Merged: ") > 0 && merge.indexOf("`Merged: ") < merge.indexOf("(Step 6)"))
})

test("a restart leaves a merged repo alone", () => {
  assert.ok(section("A merged repo").includes("its skipped tasks stay skipped"))
  const step = worktrees().split("## Step 0")[1].split("## Step 1")[0]
  assert.ok(step.includes("`Merged:` line"))
  assert.ok(step.indexOf("`Merged:` line") < step.indexOf("Both are gone"))
  assert.doesNotMatch(worktrees(), /`Merge request:`/)
})

test("a repo merged in the middle of a build ends its open tasks as skipped, before any begun task is ended", () => {
  const rule = section("A merged repo")
  assert.ok(rule.includes("nothing more is built and nothing is undone"))
  assert.match(rule, /Before the rules in "A task's start"[^\n]*without a `complete` line[^\n]*begun or not[^\n]*depends on[^\n]*`skipped` line with `missing: <behaviours>`[^\n]*None of them is tried again/)
})

test("a repo with an open merge request can be built further", () => {
  assert.ok(section("A merged repo").includes("A repo whose merge request is still open can be changed further"))
  assert.match(section("A merged repo"), /open when it has a `Repo:` line[^\n]*no `Merged:` line/)
})

test("the build neither looks up nor asks whether a branch is merged", () => {
  assert.ok(section("A merged repo").includes("goes by what the PM has said"))
})

test("a merged line of an older build still counts", () => {
  assert.ok(section("The build file").includes("also in the older form `Merged: <repo> — into …`"))
})

test("only a released build or one with every repo merged stops at the start", () => {
  const first = section("Start").split("\n2. ")[0]
  assert.match(first, /says[^\n]*branch is merged[^\n]*`Merged:` line first/)
  assert.match(first, /`released`, or `build\.md` has `Repo:` lines and each of these repos has a `Merged:` line[^\n]*`\/close-feature`[^\n]*stop/)
  assert.match(first, /`merge request created` with an open repo[^\n]*go on/)
})

test("an open round of changes goes on at the start, after the saved question", () => {
  const last = section("Start").split("\n").filter((line) => /^\d+\. /.test(line)).at(-1) ?? ""
  assert.match(last, /`wanted-changes\.md`[^\n]*neither `built` nor `not built`[^\n]*where it stopped[^\n]*`changes-after-the-build\.md`/)
})

test("a wish during the build is written down and waits", () => {
  assert.match(section("During the build"), /`wanted-changes\.md`[^\n]*when the choices come/)
})

test("a docs home the build did not change gets no Repo: line, so no tests and no review run there", () => {
  assert.match(section("The build file"), /docs home the build did not change[^\n]*`Docs home:` line[^\n]*never a `Repo:` line[^\n]*no tests and no review/)
  assert.match(worktrees().split("## Step 1")[1].split("## Step 2")[0], /`Repo:` line to `build\.md`[^\n]*docs home the build did not change[^\n]*`Docs home:` line instead/)
})

test("the spec follows the build before each check, before a round is checked and at the release", () => {
  const rule = section("The spec follows the build")
  const when = rule.split("\n1. ")[0]
  for (const moment of ["before each docs tree and rules check", "before a round of changes is checked", "at the release"]) assert.ok(when.includes(moment), moment)
  assert.match(when, /After "keep" it does not run/)
  assert.ok(text("references/docs-tree-check.md").includes('"The spec follows the build" in [solo-build.md](solo-build.md)'))
  assert.doesNotMatch(finish(), /\*\*Old marks:\*\*/) // the text exists once
})

test("a replaced decision and a finished skipped task no longer count", () => {
  assert.ok(section("The build file").includes("`Ruling: <the PM's decision> — by the PM, instead of: <the decision it replaces, or the missing behaviour it builds>`"))
  assert.ok(finishSection("### The closing message").includes("leave out a decision that a later line replaces"))
})

test("the merge runs in the repo's normal folder, wherever the shell stands", () => {
  assert.doesNotMatch(finish(), /MAIN_ROOT=\$\(git/)
  assert.equal(finish().match(/MAIN_ROOT="<full path of repos\/<name>>"/g)?.length, 2)
})

test("the build decides alone only until the last review; the choice at the end is the PM's", () => {
  assert.ok(section("During the build").includes("From the first task to the end of the last review, only the four reasons to stop"))
})

// Runs the skill's own commands for merging and for undoing a merge, in a real repo.
type Merged = { before: string; after: string }
type Undo = { git: Git; commit: (file: string) => string; merge: (earlier?: Merged) => Merged; undo: (merged: Merged) => boolean }
function mergeIn(scenario: (tools: Undo) => void): void {
  const repo = mkdtempSync(join(tmpdir(), "undo-"))
  const run = (command: string) => execFileSync("bash", ["-euc", command], { cwd: repo, encoding: "utf8", stdio: "pipe" })
  const git: Git = (...args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", stdio: "pipe" }).trim()
  const commit = (file: string) => {
    writeFileSync(join(repo, file), `${file}\n`)
    git("add", file)
    git("commit", "-qm", file)
    return git("rev-parse", "HEAD")
  }
  const merge = (earlier?: Merged): Merged => {
    const block = [...finishSection("### Option 1: Merge Locally").matchAll(/```bash\n([\s\S]*?)```/g)].map((match) => match[1]).find((text) => text.includes("git merge")) ?? "false"
    const filled = block.replace(/^MAIN_ROOT=.*$/m, `MAIN_ROOT="${repo}"`).replace(/^git pull.*\n/m, "").replaceAll("<base-branch>", "main").replaceAll("<feature-branch>", "feature")
    const commits = run(filled).match(/^[0-9a-f]{40}$/gm) ?? []
    assert.equal(commits.length, 2, "the block prints <before> and <after>")
    const [before, after] = commits
    return { before: earlier?.after === before ? earlier.before : before, after }
  }
  const undo = ({ before, after }: Merged): boolean => {
    const command = finishSection("### Undoing a merge").match(/```bash\n([\s\S]*?)```/)?.[1] ?? ""
    assert.ok(command.includes("git reset --keep <before>"))
    try {
      run(command.replaceAll("<before>", before).replaceAll("<after>", after))
      return true
    } catch {
      return false
    }
  }
  try {
    git("init", "-q", "-b", "main")
    git("config", "user.email", "test@example.com")
    git("config", "user.name", "test")
    git("config", "commit.gpgsign", "false")
    git("config", "core.hooksPath", ".git/hooks")
    commit("start")
    git("branch", "feature")
    scenario({ git, commit, merge, undo })
  } finally {
    rmSync(repo, { recursive: true, force: true })
  }
}
const onFeature = ({ git }: Undo, work: () => void) => {
  git("checkout", "-q", "feature")
  work()
  git("checkout", "-q", "main")
}

for (const kind of ["fast-forward", "merge commit"]) {
  const prepare = (tools: Undo) => {
    onFeature(tools, () => tools.commit("built"))
    if (kind === "merge commit") tools.commit("own")
    return tools.git("rev-parse", "HEAD")
  }

  test(`undoing a merge (${kind}) keeps uncommitted changes`, () => {
    mergeIn((tools) => {
      const start = prepare(tools)
      const merged = tools.merge()
      const file = join(tools.git("rev-parse", "--show-toplevel"), "start")
      writeFileSync(file, "not committed\n")
      assert.ok(tools.undo(merged))
      assert.equal(tools.git("rev-parse", "HEAD"), start)
      assert.equal(readFileSync(file, "utf8"), "not committed\n")
    })
  })

  test(`undoing a merge (${kind}) refuses the reset after a later commit of the PM`, () => {
    mergeIn((tools) => {
      prepare(tools)
      const merged = tools.merge()
      const later = tools.commit("later")
      assert.equal(tools.undo(merged), false)
      assert.equal(tools.git("rev-parse", "HEAD"), later)
    })
  })

  test(`undoing two merges in a row (${kind}) goes back to before the first`, () => {
    mergeIn((tools) => {
      const start = prepare(tools)
      const first = tools.merge()
      onFeature(tools, () => tools.commit("fix"))
      assert.ok(tools.undo(tools.merge(first)))
      assert.equal(tools.git("rev-parse", "HEAD"), start)
    })
  })
}

test("undoing the second merge keeps a commit of the PM that came in between and into the feature branch", () => {
  mergeIn((tools) => {
    onFeature(tools, () => tools.commit("built"))
    const first = tools.merge()
    const mine = tools.commit("mine")
    onFeature(tools, () => {
      tools.git("merge", "-q", "--no-edit", "main")
      tools.commit("fix")
    })
    assert.ok(tools.undo(tools.merge(first)))
    assert.equal(tools.git("rev-parse", "HEAD"), mine)
  })
})

test("undoing a merge keeps what came after an earlier build with the same branch name", () => {
  mergeIn((tools) => {
    onFeature(tools, () => tools.commit("old build"))
    tools.merge()
    tools.git("branch", "-d", "feature")
    const mine = tools.commit("mine")
    tools.git("branch", "feature")
    onFeature(tools, () => tools.commit("built"))
    assert.ok(tools.undo(tools.merge()))
    assert.equal(tools.git("rev-parse", "HEAD"), mine)
  })
})

test("a merge of the base branch into the feature branch is not reverted: with -m 1 the PM's commit would go", () => {
  assert.match(finishSection("### Undoing a merge"), /Never revert a merge of the base branch into the feature branch/)
  mergeIn(({ git, commit, merge, ...rest }) => {
    const tools = { git, commit, merge, ...rest }
    let built = ""
    let mainIntoFeature = ""
    onFeature(tools, () => (built = commit("built")))
    commit("mine")
    onFeature(tools, () => {
      git("merge", "-q", "--no-edit", "main")
      mainIntoFeature = git("rev-parse", "HEAD")
    })
    const { after } = merge()
    git("revert", "--no-edit", "-m", "1", mainIntoFeature)
    assert.ok(!git("ls-files").includes("mine")) // why the rule is there
    git("reset", "-q", "--keep", after)
    git("revert", "--no-edit", built)
    assert.equal(git("ls-files"), "mine\nstart")
  })
})

test("everything else is a revert of the build's commits only, with a way out", () => {
  const undo = finishSection("### Undoing a merge")
  for (const line of ["never for a commit of the PM", "`git revert --abort`", "not pushed", "does not bring the reverted changes back"]) assert.ok(undo.includes(line), line)
  assert.doesNotMatch(undo, /reflog|rev-list/)
})

test("the tests on the merged result do not run in the block that merges", () => {
  const blocks = [...finishSection("### Option 1: Merge Locally").matchAll(/```bash\n([\s\S]*?)```/g)].map((match) => match[1])
  assert.ok(blocks.some((block) => block.includes("git merge")))
  assert.ok(blocks.some((block) => block.includes("<test command>")))
  assert.ok(!blocks.some((block) => block.includes("git merge") && block.includes("<test command>")))
})

test("feedback on the merge request is saved in the build file, so a later try does not write the old call back", () => {
  const feedback = finish().split("**Changes after the merge request:**")[1].split("\n### ")[0]
  assert.ok(feedback.includes("`Ruling: <the PM's decision> — by the PM, instead of: "))
  assert.ok(feedback.includes("take the `not built (build)` mark off"))
  assert.ok(section("The build file").includes("a `Ruling:` that names another one, or a missing behaviour, replaces it"))
})

test("feedback and a discard in a new session lead to the finishing skill", () => {
  const description = finish().match(/^description: (.*)$/m)?.[1] ?? ""
  assert.ok(description.includes("feedback on the merge request of a build"))
  assert.ok(description.includes("throw a build away"))
})

test("merging by hand is offered with its consequence", () => {
  assert.match(finish(), /merge by hand[^\n]*do not reach the spec/)
})

test("the cleanup does not need Step 2 for a worktree of the build file", () => {
  assert.match(finish().split("## Step 6")[1], /worktree of a `Repo:` line is always the second case/)
})

const bash = (repo: string, command: string): string => execFileSync("bash", ["-euc", command], { cwd: repo, encoding: "utf8", stdio: "pipe" })
const toplevel = (git: Git): string => git("rev-parse", "--show-toplevel")

test("a folder without a checked-out branch gets no worktree: the merge would have no branch to land on", () => {
  const step = worktrees().split("## Step 0")[1].split("## Step 1")[0]
  mergeIn(({ git }) => {
    const command = step.match(/```bash\n([\s\S]*?)```/)?.[1] ?? "false"
    assert.match(bash(toplevel(git), command), /^BRANCH=main$/m)
    git("checkout", "-q", "--detach")
    assert.match(bash(toplevel(git), command), /^BRANCH=$/m)
  })
  assert.match(step, /`BRANCH` is empty[^\n]*no branch checked out[^\n]*name the folder[^\n]*No worktree, no build/)
})

test("the request to remove the worktree of a merged merge request leads to the finishing skill", () => {
  assert.ok((finish().match(/^description: (.*)$/m)?.[1] ?? "").includes("remove its worktree"))
  assert.match(finish(), /remove its worktree \("Step 6: Cleanup Workspace"\)/)
})

test("a confirmed discard in the middle of a build removes the worktree; another plan's folder still holds it back", () => {
  const discard = finishSection("### If your human partner asks to discard the work").match(/```bash\n([\s\S]*?)```/)?.[1] ?? "false"
  const cleanup = finish().split("## Step 6")[1]
  const find = cleanup.match(/`(find "\$WORKTREE_PATH[^`]*)`/)?.[1] ?? "false"
  const remove = cleanup.match(/```bash\n([\s\S]*?)```/)?.[1] ?? "false"
  for (const sibling of [false, true]) {
    mergeIn(({ git }) => {
      const repo = toplevel(git)
      const worktree = join(repo, ".worktrees", "feature")
      git("worktree", "add", "-q", worktree, "feature")
      const scratch = join(worktree, ".superpowers", "sdd")
      mkdirSync(join(scratch, "plan"), { recursive: true })
      writeFileSync(join(scratch, ".gitignore"), "*\n")
      writeFileSync(join(scratch, "plan", "task-1-brief.md"), "text\n")
      if (sibling) mkdirSync(join(scratch, "other"))
      bash(repo, discard.replace("<full path of repos/<name>>", repo).replace("<worktree path>", worktree))
      const left = bash(repo, `WORKTREE_PATH="${worktree}"\n${find}`).trim()
      assert.equal(left, sibling ? join(scratch, "other") : "")
      if (sibling) return
      bash(repo, `WORKTREE_PATH="${worktree}"\n${remove}`)
      assert.ok(!git("worktree", "list").includes("feature"))
    })
  }
})

test("the last review deletes the plan's scratch folder, parked findings or not", () => {
  for (const path of ["skills/executing-plans/SKILL.md", "skills/subagent-driven-development/references/final-review.md"]) {
    assert.match(text(path), /last review has ended, parked findings or not,\s+delete\s+this\s+plan's\s+workspace/, path)
  }
})

test("a deferred point that the last review fixed is no longer reported as open", () => {
  assert.ok(text("skills/subagent-driven-development/references/final-review.md").includes("`Final: fixed <finding>`"))
  assert.match(finishSection("### The closing message"), /`minor \(deferred\)` line[^\n]*`Final: fixed` line/)
  assert.match(finishSection("### Option 2: Push and Create PR"), /"Deferred items" from `build\.md`[^\n]*`Final: fixed` line/)
})

test("every saved decision says what it costs if it is wrong", () => {
  assert.match(section("The build file"), /Every `Ruling:` also ends with what it costs if it is wrong[^\n]*refused[^\n]*`missing: <behaviours>`/)
})

test("a batch has a started and a complete line for each of its tasks", () => {
  assert.match(text("skills/subagent-driven-development/references/batching.md"), /`started` line for each\s+task[\s\S]*same\s+commit[\s\S]*`complete` line for each/)
})

test("a discard finds a merge that left no line, and takes no build without a commit for merged", () => {
  const command = finishSection("### If your human partner asks to discard the work").match(/`(git merge-base --is-ancestor [^`]*)`/)?.[1] ?? "false"
  const merged = (tools: Undo, start: string): boolean => {
    try {
      bash(toplevel(tools.git), command.replaceAll("<commit>", start).replaceAll("<feature-branch>", "feature").replaceAll("<base-branch>", "main"))
      return true
    } catch {
      return false
    }
  }
  mergeIn((tools) => {
    const start = tools.git("rev-parse", "HEAD")
    assert.equal(merged(tools, start), false) // no commit of its own
    onFeature(tools, () => tools.commit("built"))
    assert.equal(merged(tools, start), false)
    tools.commit("own")
    tools.merge()
    assert.equal(merged(tools, start), true)
    onFeature(tools, () => tools.commit("fix after the red merge")) // the tip is no ancestor any more
    assert.equal(merged(tools, start), true)
  })
})

test("one revert takes back a merge and the build's other commits, and its abort puts everything back", () => {
  const undo = finishSection("### Undoing a merge")
  assert.match(undo, /ONE `git revert`/)
  assert.match(undo, /`-m 1`[^\n]*do not name them as well/)
  mergeIn((tools) => {
    const { git, commit } = tools
    onFeature(tools, () => commit("built"))
    const built = tools.merge().after
    commit("mine")
    onFeature(tools, () => commit("fix"))
    const merge = tools.merge().after
    git("revert", "--no-edit", "-m", "1", merge, built)
    assert.equal(git("ls-files"), "mine\nstart")
    git("reset", "-q", "--keep", merge)
    writeFileSync(join(toplevel(git), "built"), "changed later\n")
    git("commit", "-qam", "later")
    const later = git("rev-parse", "HEAD")
    assert.throws(() => git("revert", "--no-edit", "-m", "1", merge, built))
    git("revert", "--abort")
    assert.equal(git("rev-parse", "HEAD"), later)
  })
})

test("a failed pull or merge leaves the PM's folder on the PM's branch", () => {
  const failed = finishSection("### When a merge, push or merge request fails")
  for (const line of ["`git merge --abort`", "`git rebase --abort`", "`git checkout -`"]) assert.ok(failed.includes(line), line)
  mergeIn((tools) => {
    const { git, commit } = tools
    const change = (content: string) => {
      writeFileSync(join(toplevel(git), "start"), content)
      git("commit", "-qam", content)
    }
    // The remote's main and the PM's main changed the same line; the PM works on another branch.
    git("branch", "remote-main")
    git("checkout", "-q", "remote-main")
    change("theirs")
    git("checkout", "-q", "main")
    change("mine")
    git("checkout", "-q", "-b", "pm-work")
    commit("work")
    git("checkout", "-q", "main")
    assert.throws(() => git("pull", "-q", "--rebase", ".", "remote-main"))
    assert.throws(() => git("merge", "--abort"))
    git("rebase", "--abort")
    git("checkout", "-q", "-")
    assert.equal(git("branch", "--show-current"), "pm-work")
  })
})
