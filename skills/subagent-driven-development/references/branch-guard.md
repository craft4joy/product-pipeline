# The Branch Guard

Part of product-pipeline:subagent-driven-development. Follow it in Setup,
before you dispatch Task 1: implementers commit on the branch you are on.

**Branch before your first edit.** Run `git branch --show-current` in the
worktree of the task's repo. It must print the branch of that repo's `Repo:`
line in `build.md`. If it prints `main`, `master` or anything else, you are
not on the build's branch: go to the worktree of the `Repo:` line
(product-pipeline:using-git-worktrees leads back to it), and make every
commit there. This is not a stop: it needs no permission, so do it and keep
going. Name the branch in your final message.

| Excuse | Reality |
|--------|---------|
| "They said implement it, and the repo is on main, so main is fine" | The request is to do the work, not where to put it. The build commits only in its worktree, on its branch; they merge when they're ready. |
