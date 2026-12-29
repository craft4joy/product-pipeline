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
  assert.ok(skill.includes("Only a worktree that a `Repo:` or `Docs home:` line names is the build's own"))
  assert.doesNotMatch(skill, /already in (a )?linked worktree|Do NOT create another|GIT_DIR|GIT_COMMON|submodule/i)
})

const worktrees = (): string => text("skills/using-git-worktrees/SKILL.md")

test("a failed creation leaves no branch behind", () => {
  assert.ok(worktrees().includes('git branch -d "$BRANCH_NAME"'))
  assert.ok(worktrees().includes("Worktrees already made for other repos stay"))
})

test("installation, tests and all work happen in the worktree", () => {
  assert.ok(worktrees().split("## Step 2")[1].includes("in the worktree's path, never in the repo's normal folder"))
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
  const line = text("skills/writing-plans/SKILL.md").split("\n").find((part) => part.startsWith("4. `plan.md` exists")) ?? ""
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
  assert.match(review, /No repo has a commit to review: there is no last review/)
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

const MENU = `Implementation complete. What would you like to do?

1. Push: create the merge request, or update the open one
2. Keep the branch as-is (I'll handle it later)

Which option? You can also name something to change first.`

test("the menu has two choices, and one without a remote", () => {
  assert.ok(finish().includes(MENU))
  assert.match(finish(), /no remote[^\n]*only[^\n]*keep/i)
  assert.match(finishSection("## Step 4: Present Options"), /open repo or the docs home has no remote[^\n]*for all repos/)
  assert.match(finishSection("## Step 4: Present Options"), /global constitution does not count/)
  assert.doesNotMatch(finish(), /detached HEAD/i)
})

test("nothing of the skill merges into the base branch", () => {
  assert.doesNotMatch(finish(), /git merge |Merge back|Merged and tested|merge by hand, or throw/)
  assert.doesNotMatch(finish(), /merge locally|merged locally|git checkout <base-branch>|git pull/i)
})

test("a repo without a commit does not bring the menu back once the others are merged", () => {
  assert.match(finishSection("## Step 4: Present Options"), /branch is merged[^\n]*branch holds no commit of its own[^\n]*does not count[^\n]*No repo is open any more: name `\/close-feature`/)
})

test("a push or a merge request that failed does not repeat the check when nothing changed", () => {
  const push = finishSection("### Option 1: Push")
  assert.match(push, /A push or a merge request failed in this session[^\n]*neither code nor a decision has changed since[^\n]*skip points 1 and 2/)
  assert.match(push, /at most once per push[^\n]*`not written`/)
})

test("an open question or a change that does not fit holds the push back", () => {
  assert.match(finishSection("### Option 1: Push"), /open question[^\n]*does not fit[^\n]*push nothing/)
})

test("push updates an open merge request and creates no second one", () => {
  const push = finishSection("### Option 1: Push")
  assert.match(push, /open merge request[^\n]*the push updates it[^\n]*create no second one/)
  assert.match(push, /a `Merge request:` line and no later `Merged:` line/)
  assert.doesNotMatch(finish(), /finished repo/) // a merge request closes no repo
})

test("keep changes no module file, no spec and no progress line", () => {
  const keep = finishSection("### Option 2: Keep As-Is")
  assert.match(keep, /Push nothing, run no check, change no module file and no spec, and append no progress line/)
  assert.match(keep, /starting the build again shows these choices again[^\n]*`\/close-feature`[^\n]*adds the docs tree to the branch before the PM merges it/)
})

test("the docs home of a build that changed only another repo gets a branch of the same name, and none when nothing changed there", () => {
  const push = finishSection("### Option 1: Push")
  assert.match(push, /no `Repo:` line[^\n]*same name[^\n]*`Docs home:` line/)
  assert.match(push, /remove the worktree \(Step 6\)[^\n]*`git branch -d <feature-branch>`[^\n]*push nothing there/)
  assert.match(push, /When git refuses[^\n]*keep it and say so/)
  assert.doesNotMatch(push, /When git refuses, give the PM the command/)
  // Not "the check committed nothing": a commit of an earlier check may still wait for its push.
  const command = push.match(/`(git log --oneline <commit>\.\.<feature-branch>)`/)?.[1] ?? "false"
  repoWith(({ git, commit }) => {
    const start = git("rev-parse", "HEAD")
    const own = () => bash(toplevel(git), command.replace("<commit>", start).replace("<feature-branch>", "feature"))
    commit("mine")
    assert.equal(own(), "")
    git("checkout", "-q", "feature")
    commit("docs tree")
    assert.match(own(), /docs tree/)
  })
})

test("a docs home that is merged already gets a new merge request from the same branch", () => {
  assert.match(finishSection("### Option 1: Push"), /docs home is merged[^\n]*\n[^\n]*no `Merge request:` line after the `Merged:` line[^\n]*same branch[^\n]*new merge request/)
})

test("after a restart a merged docs home still shows the commits that wait for their push or their merge request", () => {
  const mergedLine = section("The build file").split("\n").find((line) => line.startsWith("- `Merged: ")) ?? ""
  assert.match(mergedLine, /last `Merged:` line of a repo counts/)
  const save = mergedLine.match(/`(git rev-parse [^`]*)`/)?.[1] ?? "false"
  const waiting = finishSection("### Option 1: Push").split("\n").find((line) => line.startsWith("- The docs home is merged")) ?? ""
  const list = waiting.match(/`(git log [^`]*)`/)?.[1] ?? "false"
  repoWith(({ git, commit }) => {
    const repo = toplevel(git)
    const run = (command: string, at = "") => bash(repo, command.replaceAll("<feature-branch>", "feature").replaceAll("<branch>", "feature").replaceAll("<commit>", at)).trim()
    const remote = join(repo, ".git", "remote.git")
    git("init", "-q", "--bare", remote)
    git("remote", "add", "origin", remote)
    git("checkout", "-q", "feature")
    commit("docs tree")
    assert.equal(run(save), git("rev-parse", "feature")) // never pushed: the tip
    git("push", "-q", "-u", "origin", "feature")
    const pushed = git("rev-parse", "feature")
    assert.equal(run(list, run(save)), "")
    commit("second docs tree") // the push of this one failed, then the PM said that the branch is merged
    assert.equal(run(save), pushed)
    // The new session knows only the saved commit.
    assert.match(run(list, pushed), /second docs tree/)
    git("push", "-q", "origin", "feature") // the push worked, the merge request was not created
    assert.match(run(list, pushed), /second docs tree/)
  })
})

test("a failed push forces nothing, and several repos are settled one by one", () => {
  const failed = finishSection("### When a push or merge request fails")
  assert.match(failed, /Force nothing: no force push/)
  assert.match(failed, /\*\*One repo to push:\*\* show the menu again/)
  assert.match(failed, /\*\*Several, the docs home included:\*\*[^\n]*first do the others[^\n]*same choice again or leave it/)
})

test("every change goes one way, and a further push is again the PM's choice", () => {
  const change = finishSection("### Changing something first")
  assert.match(change, /\]\(\.\.\/\.\.\/references\/changes-after-the-build\.md\)[^\n]*spec first[^\n]*Step 1/)
  assert.match(change, /Each further push is again the PM's choice/)
  assert.match(change, /worktree stays/)
  assert.doesNotMatch(finish(), /Changes after the merge request|rejects a decision before choosing/)
})

test("wishes that wait are named with the choices", () => {
  assert.match(finishSection("## Step 4: Present Options"), /`wanted-changes\.md`[^\n]*name them with the menu/)
})

test("decisions a user would notice reach the module files before the check, and both come before a push", () => {
  const rule = section("The spec follows the build")
  assert.ok(rule.includes("AI's call (build)") && rule.includes("not built (build)"))
  const push = finishSection("### Option 1: Push")
  const places = ['"The spec follows the build" in [solo build](../../references/solo-build.md)', "[the docs tree check](../../references/docs-tree-check.md)", "git push"].map((part) => push.indexOf(part))
  assert.ok(places[0] >= 0)
  assert.deepEqual(places, [...new Set(places)].toSorted((a, b) => a - b))
})

test("the AI never force-deletes the branch itself", () => {
  assert.match(finish(), /give the PM the command[^\n]*`git branch -D/)
  for (const [, block] of finish().matchAll(/```bash\n([\s\S]*?)```/g)) assert.doesNotMatch(block, /branch -D|--force|--hard/)
})

test("each end of a build has its progress line", () => {
  for (const line of ["build done", "merge request created", "build discarded"]) assert.ok(finish().includes(`\`${line}\``), line)
})

test("the closing message exists once, and the build skills point to it", () => {
  assert.equal(finish().match(/^### The closing message$/gm)?.length, 1)
  for (const path of ["skills/executing-plans/SKILL.md", "skills/subagent-driven-development/references/final-review.md"]) {
    assert.ok(text(path).includes('"The closing message"'), path)
    assert.doesNotMatch(text(path), /collect every/, path)
  }
})

test("what the choice did is saved per repo", () => {
  for (const line of ["`Merged: <repo> — the PM said so — at <commit>`", "`Docs home: <name> — branch <branch> — worktree <path> — from <base branch> at <commit>`", "`Merge request: <repo> — <url>`"]) assert.ok(section("The build file").includes(line), line)
  assert.ok(finishSection("### Option 1: Push").includes("`Merge request: <repo> — <url>`"))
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
  assert.ok(section("The build file").includes("older forms without a commit, `Merged: <repo> — into …` and `Merged: <repo> — the PM said so`, still count as merged"))
  assert.match(finishSection("### Option 1: Push"), /`Merged:` line has no commit[^\n]*cannot tell[^\n]*ask the PM/)
})

test("only a released build or one with every repo merged stops at the start", () => {
  const first = section("Start").split("\n2. ")[0]
  assert.match(first, /says[^\n]*branch is merged[^\n]*`Merged:` line first/)
  assert.match(first, /`released`, or `build\.md` has `Repo:` lines and each of these repos has a `Merged:` line[^\n]*`\/close-feature`[^\n]*stop/)
  assert.match(first, /`merge request created` with an open repo[^\n]*go on/)
})

test("an open round of changes goes on at the start, after the saved question", () => {
  const last = section("Start").split("\n").filter((line) => /^\d+\. /.test(line)).at(-1) ?? ""
  assert.match(last, /`wanted-changes\.md`[^\n]*neither `built` nor `not built`[^\n]*where it stopped[^\n]*\(changes-after-the-build\.md\)/)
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
  for (const moment of ["before each docs tree check", "before a round of changes is checked", "at the release"]) assert.ok(when.includes(moment), moment)
  assert.match(when, /The choice "keep" does not run it/)
  assert.ok(text("references/docs-tree-check.md").includes('"The spec follows the build" in [solo-build.md](solo-build.md)'))
  assert.doesNotMatch(finish(), /\*\*Old marks:\*\*/) // the text exists once
})

test("a replaced decision and a finished skipped task no longer count", () => {
  assert.ok(section("The build file").includes("`Ruling: <the PM's decision> — by the PM, instead of: <the decision it replaces, or the missing behaviour it builds>`"))
  assert.ok(finishSection("### The closing message").includes("leave out a decision that a later line replaces"))
})

test("the build decides alone only until the last review; the choice at the end is the PM's", () => {
  assert.ok(section("During the build").includes("From the first task to the end of the last review, only the four reasons to stop"))
})

// A repo on `main` with one commit and a branch `feature` at the same commit.
function repoWith(scenario: (tools: { git: Git; commit: (file: string) => void }) => void): void {
  const repo = mkdtempSync(join(tmpdir(), "finish-"))
  const git: Git = (...args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", stdio: "pipe" }).trim()
  const commit = (file: string) => {
    writeFileSync(join(repo, file), `${file}\n`)
    git("add", file)
    git("commit", "-qm", file)
  }
  try {
    git("init", "-q", "-b", "main")
    git("config", "user.email", "test@example.com")
    git("config", "user.name", "test")
    git("config", "commit.gpgsign", "false")
    git("config", "core.hooksPath", ".git/hooks")
    commit("start")
    git("branch", "feature")
    scenario({ git, commit })
  } finally {
    rmSync(repo, { recursive: true, force: true })
  }
}

test("a decision of the PM replaces the AI's in the build file, so a later try does not write the old call back", () => {
  assert.ok(section("The build file").includes("a `Ruling:` that names another one, or a missing behaviour, replaces it"))
})

test("feedback and a discard in a new session lead to the finishing skill", () => {
  const description = finish().match(/^description: (.*)$/m)?.[1] ?? ""
  assert.ok(description.includes("feedback on the merge request of a build"))
  assert.ok(description.includes("throw a build away"))
})

test("after failing tests the PM can merge by hand and release", () => {
  assert.match(finishSection("## Step 1: Verify Tests"), /ways left: solve the cause[^\n]*the PM merges by hand and then starts `\/close-feature`[^\n]*throw the build away/)
})

test("the cleanup does not need Step 2 for a worktree of the build file", () => {
  assert.match(finish().split("## Step 6")[1], /worktree of a `Repo:` or `Docs home:` line is always the second case/)
})

const bash = (repo: string, command: string): string => execFileSync("bash", ["-euc", command], { cwd: repo, encoding: "utf8", stdio: "pipe" })
const toplevel = (git: Git): string => git("rev-parse", "--show-toplevel")

test("a folder without a checked-out branch gets no worktree: the build would have no base branch", () => {
  const step = worktrees().split("## Step 0")[1].split("## Step 1")[0]
  repoWith(({ git }) => {
    const command = step.match(/```bash\n([\s\S]*?)```/)?.[1] ?? "false"
    assert.match(bash(toplevel(git), command), /^BRANCH=main$/m)
    git("checkout", "-q", "--detach")
    assert.match(bash(toplevel(git), command), /^BRANCH=$/m)
  })
  assert.match(step, /`BRANCH` is empty[^\n]*no branch checked out[^\n]*name the folder[^\n]*No worktree, no build/)
})

test("the release can use the cleanup alone, and the local branch stays", () => {
  const cleanup = finish().split("## Step 6")[1]
  assert.match(cleanup, /`close-feature`[^\n]*`Repo:` and `Docs home:` line[^\n]*without Steps 1 to 5[^\n]*local branch stays/)
  assert.ok(cleanup.includes("\nI stopped before removing the worktree, because these\n"))
})

test("a discard keeps the build's files apart under one number and names what stays", () => {
  const discard = finishSection("### If your human partner asks to discard the work")
  for (const name of ["build-discarded-<n>.md", "wanted-changes-discarded-<n>.md", "merge-record-discarded-<n>.json"]) assert.ok(discard.includes(`\`${name}\``), name)
  assert.match(discard, /tests\.ts discard <feature folder>/)
  assert.match(discard, /Say what stays:[^\n]*pushed[^\n]*merge request[^\n]*a merge the PM made/)
})

test("a discard keeps the constitution entries in the feature folder, also those of the scan", () => {
  const discard = finishSection("### If your human partner asks to discard the work")
  assert.match(discard, /docs tree changes go with the branch/i)
  assert.match(discard, /constitution entries and rejected candidates stay in the feature folder, also those from the knowledge scan, and the next build writes them again: keep `constitution\/` as it is/)
})

test("before the first task the feature constitution is committed in the docs home's worktree", () => {
  const start = text("references/solo-build.md").split("## During the build")[0]
  const own = start.split("\n### The feature constitution\n")[1]?.split("\n### ")[0] ?? ""
  assert.match(own, /docs home has a `Repo:` line/)
  assert.match(own, /first test run[^\n]*before the first task/)
  assert.ok(own.includes('git commit -m "<feature ID> constitution" -- docs/constitution'))
  assert.doesNotMatch(own, /git add -A|git add \.|docs\/behaviour/)
})

const startPart = (title: string): string => section("Start").split(`\n### ${title}\n`)[1]?.split("\n### ")[0] ?? ""

test("the build saves the constitution it follows once, from the worktree, and keeps it to its last review", () => {
  const follows = startPart("What the build follows")
  assert.match(follows, /constitution\.ts read <workspace> --feature <feature folder> --product <worktree> --parts core-principles,interaction-principles,glossary,design-system,coding-standards,workflow > <plan's workspace>\/constitution\.md/)
  assert.match(follows, /`docs\/constitution\/EXCEPTIONS\.md`[^\n]*`constitution\/product\/EXCEPTIONS\.md`/)
  assert.match(follows, /until its last review has ended, also after a restart/)
  assert.match(follows, /restart[^\n]*use the file that is there/i)
  assert.match(follows, /every subagent that writes, fixes or reviews/)
  assert.match(follows, /No coding standards or no design system: say nothing about it/)
})

test("the design system in the code is made from the constitution, marked, and never changed by hand", () => {
  const design = section("The design system in the code")
  assert.match(design, /constitution\.ts design <workspace> --to <plan's workspace>\/design-system --feature <feature folder> --product <worktree>/)
  assert.match(design, /first five lines[^\n]*`product-pipeline design system: <checksum>`/)
  assert.match(design, /[Nn]ever change such a file by hand/)
  assert.match(design, /`none`[^\n]*mention nothing/)
  assert.match(design, /missing[^\n]*existing tokens[^\n]*`Suggestion:`/i)
  assert.match(finishSection("### The closing message"), /`Suggestion:`/)
  // the check looks for the same mark
  assert.ok(text("scripts/check-search.ts").includes('"product-pipeline design system: "'))
})

test("a task that can't follow an entry goes on, and the PM is asked before a push or keep", () => {
  const against = section("Against an entry")
  assert.match(against, /`Ruling:`[^\n]*`Against:`/)
  assert.match(against, /no reason to stop/)
  assert.match(against, /still goes against an entry when a review has ended/)
  for (const line of ["`Against: <entry name> — <repo> <place> — <why>`", "`Against settled: <entry name> — exception`", "`— change`", "`Workflow: <entry name> — <moment> — done`", "`— failed: <why>`", "`Suggestion: <name> — <repo> <place> — <what was built>`"]) assert.ok(section("The build file").includes(line), line)
})

test("push and keep first settle what goes against an entry, then the workflow, then the tests again", () => {
  const before = finishSection("### Before either choice")
  const places = ["`Against:` line", "`Before the push`", "test suite again"].map((part) => before.indexOf(part))
  assert.ok(places.every((place) => place >= 0), places.join(" "))
  assert.deepEqual(places, places.toSorted((a, b) => a - b))
  assert.match(before, /Exception:[^\n]*`Against settled: <entry name> — exception`/i)
  assert.match(before, /no answer[^\n]*neither push nor keep/i)
  assert.match(before, /only "keep" is offered/)
})

test("entries for all products go with the push, and hold nothing back", () => {
  const push = finishSection("### Option 1: Push")
  assert.match(push, /`write-global`[^\n]*"Entries for all products" in \[the feature constitution\]/)
  assert.match(push, /yes to every push and merge request below[^\n]*global constitution/)
  assert.match(push, /holds back nothing/)
  assert.match(push, /no `Merge request:` line/)
})

test("a repo whose branch holds no commit gets no push and no merge request", () => {
  assert.match(finishSection("### Option 1: Push"), /branch holds no commit of its own[^\n]*`git log --oneline <commit>\.\.<feature-branch>`[^\n]*no push and no merge request/)
})

test("a build that has begun keeps the entries it started with, also after a restart", () => {
  assert.match(text("references/solo-build.md"), /a `started` line[^\n]*keeps the entries it started with, also after a restart/)
})

test("a confirmed discard in the middle of a build removes the worktree; another plan's folder still holds it back", () => {
  const discard = finishSection("### If your human partner asks to discard the work").match(/```bash\n([\s\S]*?)```/)?.[1] ?? "false"
  const cleanup = finish().split("## Step 6")[1]
  const find = cleanup.match(/`(find "\$WORKTREE_PATH\/\.superpowers[^`]*)`/)?.[1] ?? "false"
  const remove = cleanup.match(/```bash\n([\s\S]*?)```/)?.[1] ?? "false"
  for (const sibling of [false, true]) {
    repoWith(({ git }) => {
      const repo = toplevel(git)
      const worktree = join(repo, ".worktrees", "feature")
      git("worktree", "add", "-q", worktree, "feature")
      const scratch = join(worktree, ".superpowers", "sdd")
      mkdirSync(join(scratch, "plan"), { recursive: true })
      writeFileSync(join(scratch, ".gitignore"), "*\n")
      writeFileSync(join(scratch, "plan", "task-1-brief.md"), "text\n")
      if (sibling) mkdirSync(join(scratch, "other"))
      bash(repo, discard.replace("<full path of the repo's normal folder>", repo).replace("<worktree path>", worktree))
      const left = bash(repo, `WORKTREE_PATH="${worktree}"\n${find}`).trim()
      assert.equal(left, sibling ? join(scratch, "other") : "")
      if (sibling) return
      bash(repo, `WORKTREE_PATH="${worktree}"\n${remove}`)
      assert.ok(!git("worktree", "list").includes("feature"))
    })
  }
})

test("a discard never offers to commit files to the branch that is deleted next", () => {
  assert.match(finishSection("## Step 6: Cleanup Workspace"), /In a discard, leave \(a\) out of the question: the branch is deleted next/)
})

test("a skipped task whose behaviours the PM's decisions name as built is not tried again", () => {
  assert.match(section("A task's start"), /`Ruling:`[^\n]*every behaviour[^\n]*`missing:` as built: do not try the task again/)
})

test("the files of an ignored folder are listed by name, also in a folder below it", () => {
  const command = finishSection("## Step 6: Cleanup Workspace").match(/`(find "\$WORKTREE_PATH\/<folder>"[^`]*)`/)?.[1] ?? "false"
  const root = mkdtempSync(join(tmpdir(), "folder-"))
  try {
    mkdirSync(join(root, "notes", "deep"), { recursive: true })
    for (const file of ["one.txt", "deep/two.txt"]) writeFileSync(join(root, "notes", file), "x\n")
    const listed = bash(root, `WORKTREE_PATH="${root}"\n${command.replace("<folder>", "notes/")}`).trim().split("\n")
    assert.deepEqual(listed.map((file) => file.slice(root.length).replace("//", "/")).sort(), ["/notes/deep/two.txt", "/notes/one.txt"])
  } finally {
    rmSync(root, { recursive: true, force: true })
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
  assert.match(finishSection("### Option 1: Push"), /"Deferred items" from `build\.md`[^\n]*`Final: fixed` line/)
})

test("every saved decision says what it costs if it is wrong", () => {
  assert.match(section("The build file"), /Every `Ruling:` also ends with what it costs if it is wrong[^\n]*refused[^\n]*`missing: <behaviours>`/)
})

test("a batch has a started and a complete line for each of its tasks", () => {
  assert.match(text("skills/subagent-driven-development/references/batching.md"), /`started` line for each\s+task[\s\S]*same\s+commit[\s\S]*`complete` line for each/)
})

test("before a worktree goes, ignored files are listed too, by name", () => {
  const cleanup = finishSection("## Step 6: Cleanup Workspace")
  const command = cleanup.match(/`(git -C "\$WORKTREE_PATH" status --porcelain --ignored)`/)?.[1] ?? "false"
  const repo = mkdtempSync(join(tmpdir(), "ignored-"))
  const git = (...args: string[]) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" })
  try {
    git("init", "-q")
    git("config", "user.email", "test@example.com")
    git("config", "user.name", "test")
    git("config", "commit.gpgsign", "false")
    git("config", "core.hooksPath", ".git/hooks")
    writeFileSync(join(repo, ".gitignore"), "node_modules/\nlocal.txt\n")
    git("add", ".gitignore")
    git("commit", "-qm", "start")
    mkdirSync(join(repo, "node_modules"))
    for (const file of ["node_modules/a", "node_modules/b", "local.txt"]) writeFileSync(join(repo, file), "x\n")
    assert.equal(git("status", "--porcelain", "-uall"), "")
    const listed = execFileSync("bash", ["-c", command], { env: { ...process.env, WORKTREE_PATH: repo }, encoding: "utf8" })
    assert.deepEqual(listed.trim().split("\n").sort(), ["!! local.txt", "!! node_modules/"])
  } finally {
    rmSync(repo, { recursive: true, force: true })
  }
})

test("an ignored file that nothing makes again counts as never committed, and an env file is the PM's to move or delete", () => {
  const cleanup = finishSection("## Step 6: Cleanup Workspace")
  assert.match(cleanup, /install or a build makes again[^\n]*`node_modules\/`/)
  assert.match(cleanup, /names only[^\n]*never open/i)
  assert.match(cleanup, /env file[^\n]*never move or delete it[^\n]*the PM does/)
  assert.match(cleanup, /While it is there, do not remove the worktree/)
  assert.match(finishSection("## Never-committed files are not yours to delete"), /ignored/)
  assert.match(finishSection("## Step 2: Detect Environment"), /git status --porcelain --ignored/)
})

// --- honest tests

const tests = () => text("references/solo-build.md").split("\n## Tests\n")[1]?.split("\n## ")[0] ?? ""

test("before the code tests change freely, after it only with a cause and a saved decision", () => {
  assert.match(tests(), /Before a task's code is written:[^\n]*create, change and delete the tests that the changed behaviour needs, and no others/)
  assert.match(tests(), /find the cause/)
  assert.match(tests(), /[Nn]ever [^\n]*check nothing/)
  assert.match(tests(), /the test itself is wrong[^\n]*`Ruling:`/)
})

test("an implementer reports a test it changed after the code, and the reviewer looks for one that checks nothing", () => {
  assert.match(text("skills/subagent-driven-development/implementer-prompt.md"), /never by making it check nothing/)
  assert.match(text("skills/subagent-driven-development/implementer-prompt.md"), /Tests you changed because they were wrong/)
  assert.match(text("skills/subagent-driven-development/task-reviewer-prompt.md"), /no longer checks anything/)
})

test("a test left out in GitHub is saved, and the closing message names it before the push", () => {
  assert.match(tests(), /`Left out: <repo> <test> — <why>`/)
  assert.match(text("references/solo-build.md").split("\n## The build file\n")[1], /^- `Left out: <repo> <test> — <why>`/m)
  assert.match(finishSection("### The closing message"), /`Left out:` line[^\n]*why[^\n]*"push" agrees to it/)
})

test("the first build that brings tests brings the test run", () => {
  assert.match(tests(), /`taken`[^\n]*holds tests[^\n]*"Bring it" in \[the test run\]\(\.\.\/skills\/setup\/test-run\.md\)/)
  assert.match(finishSection("## Step 1: Verify Tests"), /"Tests" in \[solo build\]/)
})

test("with the lock nothing reaches the main branch by hand", () => {
  for (const heading of ["## Step 1: Verify Tests", "### Option 2: Keep As-Is"]) assert.match(finishSection(heading), /`locks:`[^\n]*merge request/, heading)
  assert.match(text("skills/close-feature/SKILL.md"), /by merge request or by hand[^\n]*`locks:`[^\n]*only by merge request/)
  assert.match(text("skills/onboard-docs/SKILL.md"), /`locks:`[^\n]*branch and a merge request/)
})

test("the upstream's skill on test-first stays as it is", () => {
  assert.match(text("UPSTREAM.md"), /^\| `test-driven-development` \| superpowers \| [^|]+ \| verbatim \|/m)
})
