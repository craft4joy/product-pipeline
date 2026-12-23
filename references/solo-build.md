# Solo build

Applies to `subagent-driven-development` and `executing-plans`; `using-git-worktrees` and `finishing-a-development-branch` keep the build file as it says.

## Start

In this order, before any worktree, branch or commit:

1. **Already finished:** a repo with a `Merged:` line whose worktree still exists gets its cleanup in `finishing-a-development-branch` first. Then: the last line of `progress.md` is `merge request created`, `merged locally` or `released`. Say so, name the next step, stop
2. **No plan:** there is no `plan.md` in the feature folder. Say so, name `/writing-plans`, stop
3. **The way to build:** with a `build.md`, the last `Way:` line counts; load the other skill when it names that one. Without one: the way the PM named, or the skill the PM started. A plan approved without a way: the recommended one, and say so. Else ask. Starting the build is the PM's approval of the plan. Do not compare the version of the spec
4. **Commits:** the workspace's instructions say that the AI never commits or pushes on its own. Say so, name `/setup`, stop
5. **Repos:** a repo named in the plan is missing in `repos/`, or its role is not code-writing. Say so, stop
6. **Auto mode:** when auto mode is visibly off, ask the PM to switch it on, and wait. When you cannot tell, ask, and take the PM's word. The approval and the way still hold afterwards
7. **Saved question:** `build.md` has a `Stop:` without an `Answer:`. Show the question and wait. After a no, go on without the action and record that as a `Ruling:`

When all checks pass and there is no `build.md`: create it with the `# SDD ledger` line and the `Way:` line. Then create the worktrees with `using-git-worktrees`.

## During the build

- The spec and the module files stay unchanged until the last review has ended
- From the first task to the end of the last review, only the four reasons to stop named in your skill count. A skill loaded on the way that says "ask" or "stop" for anything else means: decide, and record it. This also holds for a task where a test makes no sense
- Test failures the PM accepted at the first test run, saved as a `Ruling:`, do not count against a task or a fix pass, only at the last test run; every other failure counts. Where a task's test command would run into one, record the task with a test command that covers the task and leaves them out, and a `Ruling:` with that command. With a new AI per task, name them in every dispatch that runs tests
- Before you stop, save the `Stop:` line; save the `Answer:` when it comes. After a no, go on without the action and record that as a `Ruling:`
- Between equally good answers, take the one that is easiest to reverse
- Saving in the feature folder, commits on the feature branch and installing what a repo needs are not effects outside the worktree
- Each task runs in the worktree of its repo. Commit without asking, only there and on the feature branch. The first and the last test run and the commits happen in every repo; the last review covers all of them

## A task's start

Before a task's first step, append `Task <N>: started — <repo> at <commit>` with the HEAD of its repo, unless it has such a line after its last `skipped` one. That commit is the task's BASE, also after a restart.

- A begun task has a `started` line and no later `complete` or `skipped` line. End it, finished or skipped, before another task starts
- After a restart in the middle of a task, first look at `git log <BASE>..HEAD` and `git status` in its repo, and go on from there
- After a restart: first the begun task, then the tasks never begun, then the skipped ones again. A skipped task comes before those that depend on it

## A skipped task

It leaves no half-built work. In the worktree of its repo, with BASE from its `started` line, commit what is there and undo the task's commits:

```bash
git add -- <FILES>
git diff --cached --quiet || git commit -m "Task <N>: attempt, not finished" || git stash push -m "Task <N>, unfinished attempt"
[ "$(git rev-parse HEAD)" = "<BASE>" ] || git revert --no-edit <BASE>..HEAD
```

- `<FILES>`: by name, each changed or new file of the task that `git status --porcelain -uall` shows as not yet staged. Never `git add -A`: leave alone what the task did not make, such as the empty read-only placeholders of a sandboxed shell
- The attempt stays readable in the history. No reset, no discard
- The repo's commit hooks count: never go around them. When one refuses the commit, the stash holds the work instead, and the `skipped` line names it with what was tried: `stash "Task <N>, unfinished attempt"`. Nowhere else does the build stash
- The revert stops on a commit that changes nothing: `git revert --skip`
- `git status --porcelain` shows nothing of the task afterwards. If it does, name that file too and run the commands again; what still stays gets a `Ruling:` with its name, and no later commit takes it in. Then write the `skipped` line
- A task without a `started` line was never begun: there is nothing to undo

## The last review

- Once its one fix pass has ended, or it found nothing to fix, append `Final review: done — <repo> at <commit>`, one for each repo of the plan, with the repo's HEAD
- A repo with such a line is not reviewed again
- A task of that repo got its `complete` line after it: the review covers only the commits since the commit in the repo's last such line, again with one fix pass, and a new line is written

## A finished repo

A `Merged:` or `Merge request:` line in `build.md` means that the PM's choice is done in this repo. After a restart:

- Its worktree is not needed and not restored, and no tests and no review run there
- Nothing more is built there: its skipped tasks stay skipped, and so do the tasks that depend on them, also in other repos
- The other repos go on as usual, and `finishing-a-development-branch` offers only what is not done yet

## The build file

`build.md` in the feature folder. Append only, and save each line at once. The later line counts: a `complete` line replaces an earlier `skipped` one of its task, and a `Ruling:` that names another one, or a missing behaviour, replaces it. Every `Ruling:` also ends with what it costs if it is wrong, where a skill's format leaves that out; after an action the PM refused it also names `missing: <behaviours>`, which replaces nothing. The formats, next to those the skills name:

- `# SDD ledger — plan: <plan file path>`
- `Way: subagent-driven-development` or `Way: executing-plans`
- `Repo: <name> — branch <branch> — worktree <path> — from <base branch> at <commit>`
- `First test run: <name> — passed`, or `— failed, the PM goes on`, or `— no tests`; one per repo
- `Task <N>: started — <repo> at <commit>`
- `Final review: done — <repo> at <commit>`
- `Task <N>: skipped — <what was tried, and why it failed> — missing: <behaviours of the spec>`
- `Ruling: <the PM's decision> — by the PM, instead of: <the decision it replaces, or the missing behaviour it builds>`
- `Merged: <repo> — into <base branch> — <before>..<after>`
- `Merge request: <repo> — <url>`
- `Stop: <reason> — <question to the PM>`
- `Answer: <the PM's answer>`
