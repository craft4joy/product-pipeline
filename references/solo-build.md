# Solo build

Applies to `subagent-driven-development` and `executing-plans`; `using-git-worktrees` and `finishing-a-development-branch` keep the build file as it says.

## Start

In this order, before any worktree, branch or commit:

1. **Already finished:** the last line of `progress.md` is `merge request created`, `merged locally` or `released`. Say so, name the next step, stop
2. **No plan:** there is no `plan.md` in the feature folder. Say so, name `/writing-plans`, stop
3. **The way to build:** with a `build.md`, the last `Way:` line counts; load the other skill when it names that one. Without one: the way the PM named, or the skill the PM started. A plan approved without a way: the recommended one, and say so. Else ask. Starting the build is the PM's approval of the plan. Do not compare the version of the spec
4. **Commits:** the workspace's instructions say that the AI never commits or pushes on its own. Say so, name `/setup`, stop
5. **Repos:** a repo named in the plan is missing in `repos/`, or its role is not code-writing. Say so, stop
6. **Auto mode:** when auto mode is visibly off, ask the PM to switch it on, and wait. When you cannot tell, ask, and take the PM's word. The approval and the way still hold afterwards
7. **Saved question:** `build.md` has a `Stop:` without an `Answer:`. Show the question and wait. After a no, go on without the action and record that as a `Ruling:`

When all checks pass and there is no `build.md`: create it with the `# SDD ledger` line and the `Way:` line. Then create the worktrees with `using-git-worktrees`.

## During the build

- The spec and the module files stay unchanged until the last review has ended
- Only the four reasons to stop named in your skill count. A skill loaded on the way that says "ask" or "stop" for anything else means: decide, and record it. This also holds for a task where a test makes no sense
- Before you stop, save the `Stop:` line; save the `Answer:` when it comes. After a no, go on without the action and record that as a `Ruling:`
- Between equally good answers, take the one that is easiest to reverse
- Saving in the feature folder, commits on the feature branch and installing what a repo needs are not effects outside the worktree
- Each task runs in the worktree of its repo. Commit without asking, only there and on the feature branch. The first and the last test run and the commits happen in every repo; the last review covers all of them

## The build file

`build.md` in the feature folder. Append only, and save each line at once. Its formats, next to those the skills name:

- `# SDD ledger — plan: <plan file path>`
- `Way: subagent-driven-development` or `Way: executing-plans`
- `Repo: <name> — branch <branch> — worktree <path> — from <base branch> at <commit>`
- `First test run: <name> — passed`, or `— failed, the PM goes on`, or `— no tests`; one per repo
- `Task <N>: skipped — <what was tried, and why it failed> — missing: <behaviours of the spec>`
- `Stop: <reason> — <question to the PM>`
- `Answer: <the PM's answer>`
