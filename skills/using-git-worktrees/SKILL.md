---
name: using-git-worktrees
description: Use when starting feature work that needs isolation from current workspace or before executing a plan - ensures an isolated workspace exists via git worktree
---

# Using Git Worktrees

## Overview

Ensure work happens in an isolated workspace: a git worktree in each code repo of the plan. The build file, `build.md`, and its lines: [../../references/solo-build.md](../../references/solo-build.md).

**Order:** Detect existing isolation first. Then use git. Never fight the harness.

**Announce at start:** "I'm using the using-git-worktrees skill to set up an isolated workspace."

## Step 0: Detect Existing Isolation

**Before creating anything, check if you are already in an isolated workspace.**

Run Step 0 in `repos/<name>`, the repo's normal folder, for each repo of the plan.

```bash
GIT_DIR=$(cd "$(git rev-parse --git-dir)" 2>/dev/null && pwd -P)
GIT_COMMON=$(cd "$(git rev-parse --git-common-dir)" 2>/dev/null && pwd -P)
BRANCH=$(git branch --show-current)
START_HEAD=$(git rev-parse --verify HEAD 2>/dev/null || echo unborn)
printf 'GIT_DIR=%s\nGIT_COMMON=%s\nBRANCH=%s\nSTART_HEAD=%s\n' "$GIT_DIR" "$GIT_COMMON" "$BRANCH" "$START_HEAD"
```

Keep the printed `START_HEAD` (`<START_HEAD>`) visible: it is the commit the new branch starts from, and `BRANCH` is the base branch.

**Submodule guard:** Before concluding "already in a worktree," verify you are not in a submodule:

```bash
# If this returns a path, you're in a submodule, not a worktree — treat as normal repo
git rev-parse --show-superproject-working-tree 2>/dev/null
```

**If `GIT_DIR != GIT_COMMON` (and not a submodule):** You are already in a linked worktree. Skip to Step 2 (Project Setup). Do NOT create another worktree.

Report with branch state:
- On a branch: "Already in isolated workspace at `<path>` on branch `<name>`."
- Detached HEAD: "Already in isolated workspace at `<path>` (detached HEAD, externally managed). Branch creation needed at finish time."

**If `GIT_DIR == GIT_COMMON` (or in a submodule):** You are in a normal repo checkout.

**A `Repo:` line for this repo in `build.md`** means the build has begun:

- Its worktree exists: use it and skip to Step 2
- The folder is gone but the branch exists: `git worktree prune`, then `git worktree add <path> <branch>`, and skip to Step 2
- Both are gone: say so and ask whether to discard the build

## Step 1: Create Isolated Workspace

Create a worktree manually using git.

#### Directory Selection

Always `.worktrees/` in the repo.

#### Safety Verification (project-local directories only)

**MUST verify a project-local directory is ignored before creating the worktree**:

```bash
git check-ignore -q ".worktrees/"
```

**If NOT ignored (exit 1):** Add it to the file git keeps for local ignores, which no commit holds:

```bash
printf '\n.worktrees/\n' >> "$(git rev-parse --git-path info/exclude)"
```

**Why critical:** Prevents accidentally committing worktree contents to repository.

#### Branch Name

`feature/<id without hyphen, lower case>-<short name>`, for example `feature/f15-solo-build`; the same in all repos of the plan. When one of them has the name already, locally or on the remote, append `-2`, then `-3`:

```bash
git show-ref --verify --quiet "refs/heads/$BRANCH_NAME"   # exit 0: taken locally
git ls-remote --heads origin "$BRANCH_NAME"               # prints a line: taken on the remote (a repo without a remote has none)
```

**Uncommitted changes** in the normal folder: leave them, and say that the build does not contain them.

#### Create the Worktree

```bash
worktree_path=".worktrees/$BRANCH_NAME"

git worktree add "$worktree_path" -b "$BRANCH_NAME" "<START_HEAD>"
cd "$worktree_path"
```

Add the `Repo:` line to `build.md`, with the worktree's full path.

**Failure:** No worktree, no build: say why and stop. Never work in the repo's normal folder.

## Step 2: Project Setup

Auto-detect and run appropriate setup:

```bash
# Node.js
if [ -f package.json ]; then npm install; fi

# Rust
if [ -f Cargo.toml ]; then cargo build; fi

# Python
if [ -f requirements.txt ]; then pip install -r requirements.txt; fi
if [ -f poetry.lock ] || grep -q '\[tool\.poetry\]' pyproject.toml 2>/dev/null; then poetry install; fi

# Go
if [ -f go.mod ]; then go mod download; fi
```

A failed installation is shown and asked about like failing tests (Step 3).

## Step 3: Verify Clean Baseline

Run tests to ensure workspace starts clean:

```bash
# Use project-appropriate command
npm test / cargo test / pytest / go test ./...
```

**If tests fail:** Report failures, ask whether to proceed or investigate.

- Show the failures as they are: name no causes and give no commands to copy
- On "investigate", look for the cause with the PM, then ask again
- On "proceed", record the known failures as a `Ruling:` in `build.md`
- No task starts while the question is open

**No tests:** say so and go on.

**If tests pass:** Report ready.

### Report

```
Worktree ready at <full-path>
Tests passing (<N> tests, 0 failures)
Ready to implement <feature-name>
```

## Quick Reference

| Situation | Action |
|-----------|--------|
| Already in linked worktree | Skip creation (Step 0) |
| In a submodule | Treat as normal repo (Step 0 guard) |
| `Repo:` line in `build.md` | Use that worktree, or restore it (Step 0) |
| `.worktrees/` missing | Create it |
| Directory not ignored | Add to `info/exclude` |
| Branch name taken | Append `-2`, `-3` |
| Uncommitted changes in the normal folder | Leave them, say the build does not contain them |
| Worktree cannot be created | Say why and stop |
| Installation fails | Report failure + ask |
| No tests | Say so, go on |
| Tests fail during baseline | Report failures + ask |
| No package.json/Cargo.toml | Skip dependency install |
| Plan touches multiple repos | Create a matching worktree in each repo, same branch name |

## Common Rationalizations

| Excuse | Reality |
|--------|---------|
| "I'm obviously not in a worktree — no need to check" | Run Step 0. Harness-created isolation and submodules both fool eyeballing; the detection commands settle it. |
| "The platform has its own worktree tool" | It makes a worktree of the session's repo, which is the workspace. Use `git worktree add` in the code repo. |
| "The worktree directory is surely ignored already" | Run `git check-ignore`. An unignored worktree directory commits the whole tree into the repo. |
| "Any directory name works" | `.worktrees/` in the code repo, always. |
| "The worktree failed, the normal folder will do" | No worktree, no build. |
| "The workspace is fresh — baseline tests can wait" | A dirty baseline makes every later failure ambiguous. Run the tests now; proceeding past failures is your human partner's call. |
