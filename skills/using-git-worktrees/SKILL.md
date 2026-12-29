---
name: using-git-worktrees
description: Use when starting feature work that needs isolation from current workspace or before executing a plan - ensures an isolated workspace exists via git worktree
---

# Using Git Worktrees

## Overview

Ensure work happens in an isolated workspace: a git worktree in each code repo of the plan. The build file, `build.md`, and its lines: [../../references/solo-build.md](../../references/solo-build.md).

**Announce at start:** "I'm using the using-git-worktrees skill to set up an isolated workspace."

## Step 0: Detect Existing Isolation

**Before creating anything, check for the build's own worktree.** Only a worktree that a `Repo:` or `Docs home:` line names is the build's own. Any other, also when the repo's normal folder is itself a linked worktree, is the PM's working folder: create the build's worktree as usual.

Run Step 0 in the repo's normal folder, `repos/<name>` or its folder outside the workspace, for each repo of the plan. `node <plugin>/skills/setup/scripts/repos.mjs list <workspace>` prints it as `folder`.

```bash
BRANCH=$(git branch --show-current)
START_HEAD=$(git rev-parse --verify HEAD 2>/dev/null || echo unborn)
printf 'BRANCH=%s\nSTART_HEAD=%s\n' "$BRANCH" "$START_HEAD"
```

Keep the printed `START_HEAD` (`<START_HEAD>`) visible: it is the commit the new branch starts from, and `BRANCH` is the base branch.

**`BRANCH` is empty** and the repo has no `Repo:` line: say that the repo has no branch checked out, name the folder, stop. No worktree, no build.

**A `Repo:` line for this repo in `build.md`** means the build has begun:

- `build.md` also has a `Merged:` line for this repo: it is merged, and a missing worktree is not a lost one. Leave the repo out: restore nothing, skip Steps 1 to 3
- Its worktree exists: use it and skip to Step 2
- The folder is gone but the branch exists: `git worktree prune`, then `git worktree add <path> <branch>`, and skip to Step 2
- Both are gone: say so and ask whether to discard the build

**Only a `Docs home:` line for this repo**, because so far only the docs tree was written there; now the repo gets its first task. Create no second branch: use the worktree, or restore it as above, add a `Repo:` line with the same values, and go on with Step 2. When the branch is gone, the line no longer counts: go on with Step 1.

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

`feature/<id without hyphen, lower case>-<short name>`, for example `feature/f15-solo-build`; the same in all repos of the plan. When `build.md` already has a `Repo:` line, use its branch name. Else check the name in every repo of the plan before the first worktree is created; when one of them has it already, locally or on the remote, append `-2`, then `-3`:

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

Add the `Repo:` line to `build.md`, with the worktree's full path; for a docs home the build did not change, the `Docs home:` line instead.

**Failure:** No worktree, no build: say why and stop. Never work in the repo's normal folder. A failed `git worktree add -b` can leave its new branch behind; delete the branch this attempt created:

```bash
[ "$(git rev-parse -q --verify "refs/heads/$BRANCH_NAME")" = "<START_HEAD>" ] && git branch -d "$BRANCH_NAME"
```

Worktrees already made for other repos stay, with their `Repo:` lines; the next start uses them.

## Step 2: Project Setup

Run Steps 2 and 3 and all work in the worktree's path, never in the repo's normal folder.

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

**A `First test run:` line for this repo in `build.md`** means it is settled: install what is missing and skip Step 3. Never ask again about failures saved as a `Ruling:`.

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

Once the run is settled, add the repo's `First test run:` line to `build.md`.

### Report

```
Worktree ready at <full-path>
Tests passing (<N> tests, 0 failures)
Ready to implement <feature-name>
```

## Quick Reference

| Situation | Action |
|-----------|--------|
| `Repo:` line in `build.md` | Use that worktree, or restore it (Step 0) |
| Only a `Docs home:` line, and the repo gets a task | Use that worktree, add the `Repo:` line (Step 0) |
| `Merged:` line for the repo | Leave the repo out (Step 0) |
| `.worktrees/` missing | Create it |
| Directory not ignored | Add to `info/exclude` |
| Branch name taken | Append `-2`, `-3` |
| Uncommitted changes in the normal folder | Leave them, say the build does not contain them |
| Worktree cannot be created | Delete the new branch, say why and stop |
| `First test run:` line for the repo | Install what is missing, skip Step 3 |
| Installation fails | Report failure + ask |
| No tests | Say so, go on |
| Tests fail during baseline | Report failures + ask |
| No package.json/Cargo.toml | Skip dependency install |
| Plan touches multiple repos | Create a matching worktree in each repo, same branch name |

## Common Rationalizations

| Excuse | Reality |
|--------|---------|
| "The platform has its own worktree tool" | It makes a worktree of the session's repo, which is the workspace. Use `git worktree add` in the code repo. |
| "The worktree directory is surely ignored already" | Run `git check-ignore`. An unignored worktree directory commits the whole tree into the repo. |
| "Any directory name works" | `.worktrees/` in the code repo, always. |
| "The worktree failed, the normal folder will do" | No worktree, no build. |
| "The workspace is fresh — baseline tests can wait" | A dirty baseline makes every later failure ambiguous. Run the tests now; proceeding past failures is your human partner's call. |

(Adapted from superpowers `using-git-worktrees`.)
