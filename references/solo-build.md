# Solo build

Applies to `subagent-driven-development` and `executing-plans`; `using-git-worktrees` and `finishing-a-development-branch` keep the build file as it says.

## Start

In this order, before any worktree, branch or commit:

1. **Already merged:**
   - The PM says at the start that a branch is merged: write its `Merged:` line first
   - The last line of `progress.md` is `released`, or `build.md` has `Repo:` lines and each of these repos has a `Merged:` line. Make up for a missing progress line: `merge request created`, when the last line is `build done` and each of these repos has a `Merge request:` line. Then say so, name `/close-feature`, stop
   - `merge request created` with an open repo ("A merged repo"): go on
2. **No plan:** there is no `plan.md` in the feature folder. Say so, name `/writing-plans`, stop
3. **The way to build:** with a `build.md`, the last `Way:` line counts; load the other skill when it names that one. Without one: the way the PM named, or the skill the PM started. A plan approved without a way: the recommended one, and say so. Else ask. Starting the build is the PM's approval of the plan. Do not compare the version of the spec
4. **Commits:** the workspace's instructions say that the AI never commits or pushes on its own. Say so, name `/setup`, stop
5. **Repos:** a repo named in the plan is missing in `repos/`, or its role is not code-writing. Say so, stop
6. **Auto mode:** when auto mode is visibly off, ask the PM to switch it on, and wait. When you cannot tell, ask, and take the PM's word. The approval and the way still hold afterwards
7. **Saved question:** `build.md` has a `Stop:` without an `Answer:`. Show the question and wait. After a no, go on without the action and record that as a `Ruling:`
8. **Open round of changes:** the last `Round <n>:` line in `wanted-changes.md` is neither `built` nor `not built`. Once the worktrees are there (below), the round goes on where it stopped, as [changes after the build](changes-after-the-build.md) says; a wish from a build that has not ended still waits for the choices

When all checks pass and there is no `build.md`: create it with the `# SDD ledger` line and the `Way:` line. Then create the worktrees, or restore them, with `using-git-worktrees`.

### The feature's terms and rules

After the first test run and before the first task, when the docs home has a `Repo:` line: run `write` in its worktree, as [a feature's own terms and rules](feature-knowledge.md) says, conflicts included. Then commit there; `<paths>` are only `docs/rules` and `docs/GLOSSARY.md`, each by name, without one that does not exist:

```bash
git add -- <paths>
git diff --cached --quiet -- <paths> || git commit -m "<feature ID> terms and rules" -- <paths>
```

- A build in which a task has a `started` line keeps the terms and rules it started with, also after a restart: do not run it again. A round of changes runs it once more, before its first task
- Without a `Repo:` line for the docs home, the docs tree and rules check writes them

## During the build

- The spec and the module files stay unchanged until the last review has ended
- From the first task to the end of the last review, only the four reasons to stop named in your skill count. A skill loaded on the way that says "ask" or "stop" for anything else means: decide, and record it. This also holds for a task where a test makes no sense
- Test failures the PM accepted at the first test run, saved as a `Ruling:`, do not count against a task or a fix pass, only at the last test run; every other failure counts. Where a task's test command would run into one, record the task with a test command that covers the task and leaves them out, and a `Ruling:` with that command. With a new AI per task, name them in every dispatch that runs tests
- Before you stop, save the `Stop:` line; save the `Answer:` when it comes. After a no, go on without the action and record that as a `Ruling:`
- The PM names a change while the build runs: write it into `wanted-changes.md` in the feature folder, and take it up when the choices come ("A wish while something is built" in `changes-after-the-build.md`)
- The PM says something general about the product: ask nothing about it before the choices. The PM asks for a rule: show it and save it after the yes, while the build goes on. For both, follow "While a build or a round of changes runs" in [rules on the spot](rules-on-the-spot.md)
- Between equally good answers, take the one that is easiest to reverse
- Saving in the feature folder, commits on the feature branch and installing what a repo needs are not effects outside the worktree
- Each task runs in the worktree of its repo. Commit without asking, only there and on the feature branch. The first and the last test run and the commits happen in every repo; the last review covers all of them

## A task's start

Before a task's first step, append `Task <N>: started — <repo> at <commit>` with the HEAD of its repo, unless it has such a line after its last `skipped` one. That commit is the task's BASE, also after a restart.

- A begun task has a `started` line and no later `complete` or `skipped` line. End it, finished or skipped, before another task starts
- After a restart in the middle of a task, first look at `git log <BASE>..HEAD` and `git status` in its repo, and go on from there
- After a restart: first the begun task, then the tasks never begun, then the skipped ones again. A skipped task comes before those that depend on it
- Later `Ruling:` lines of the PM name every behaviour after a skipped task's `missing:` as built: do not try the task again
- The last `Round <n>:` line in `wanted-changes.md` is `tasks <first>–<last>`: only these tasks count, also for the scan of the plan. An earlier skipped task waits until the round is over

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

## The spec follows the build

Bring the module files in line with `build.md` before each docs tree and rules check ([the check](docs-tree-check.md)), before a round of changes is checked, and at the release. The choice "keep" does not run it. From the `yes` line of a round until its `built` line it does not run either: the module files are ahead of the build then. Only the release can come in between, and it first takes out what the round did not build.

1. **Decisions of the build:** each decision that changes what a person using the product sees, can do or is refused goes into the fitting module file as a decision of its own: `- <what was decided> — AI's call (build)`, without a reason. When no module fits, write a new module file and add its row to `capability-map.md`. Technical decisions stay in `build.md` only
2. **What was not built:** each decision and acceptance criterion whose behaviour is missing gets ` — not built (build)` at its end; its text stays. The same goes for one that an AI's call replaces: never overwrite the PM's text with an AI's call
3. **The PM's own:** a decision the PM made in place of the AI's stands as the PM's decision, without a mark, and replaces the older one. When the PM only wants what the module file says already, write nothing new
4. **Old marks:** `build.md` no longer supports a mark of an earlier choice, because the task is complete now, or a later `Ruling:` replaced the decision or names the behaviour as built:
   - The mark is `AI's call (build)`: delete the decision, and take the `not built (build)` mark off the one it replaced
   - The mark is `not built (build)`, and the behaviour is built now: take the mark off

When a module file changed, or the spec does not show these changes yet, generate the spec as "Inside the solo build" in `spec-generate` says. It brings up an open question, or a problem only the PM can solve: ask, and go on only after the answer. Nothing changed: the spec keeps its version.

## A merged repo

A repo is open when it has a `Repo:` line in `build.md` and no `Merged:` line. The build neither looks up nor asks whether a branch is merged: it goes by what the PM has said. When the PM says so, append the `Merged:` line.

- A repo whose merge request is still open can be changed further, in the same worktree and on the same branch
- In a merged repo nothing more is built and nothing is undone: its skipped tasks stay skipped, and so do the tasks that depend on them, also in other repos
- Before the rules in "A task's start": each task of a merged repo without a `complete` line, begun or not, and each unfinished task that depends on one, gets a `skipped` line with `missing: <behaviours>`, unless it has one. None of them is tried again
- Its worktree is not needed and not restored, and no tests and no review run there
- The other repos go on as usual
- Every repo is merged: a wanted change is a new feature

## The build file

`build.md` in the feature folder. Append only, and save each line at once. The later line counts: a `complete` line replaces an earlier `skipped` one of its task, and a `Ruling:` that names another one, or a missing behaviour, replaces it. Every `Ruling:` also ends with what it costs if it is wrong, where a skill's format leaves that out; after an action the PM refused it also names `missing: <behaviours>`, which replaces nothing. The formats, next to those the skills name:

- `# SDD ledger — plan: <plan file path>`
- `Way: subagent-driven-development` or `Way: executing-plans`
- `Repo: <name> — branch <branch> — worktree <path> — from <base branch> at <commit>`
- `Docs home: <name> — branch <branch> — worktree <path> — from <base branch> at <commit>`
- `First test run: <name> — passed`, or `— failed, the PM goes on`, or `— no tests`; one per repo
- `Task <N>: started — <repo> at <commit>`
- `Final review: done — <repo> at <commit>`
- `Task <N>: skipped — <what was tried, and why it failed> — missing: <behaviours of the spec>`
- `Ruling: <the PM's decision> — by the PM, instead of: <the decision it replaces, or the missing behaviour it builds>`
- `Merged: <repo> — the PM said so — at <commit>`, with the last pushed state of the branch, or its tip when it was never pushed: `git rev-parse -q --verify origin/<branch> || git rev-parse <branch>`. The last `Merged:` line of a repo counts. The older forms without a commit, `Merged: <repo> — into …` and `Merged: <repo> — the PM said so`, still count as merged
- `Merge request: <repo> — <url>`
- `Rule waits: ask — "<the PM's words>"`, `Rule waits: compare — <rule name>`, and `Rule waits: done` once the lines before it were taken up with the choices
- `Stop: <reason> — <question to the PM>`
- `Answer: <the PM's answer>`

A docs home the build did not change gets a `Docs home:` line and never a `Repo:` line, also when its worktree was made only for the docs tree and rules check: no tests and no review run there.
