---
name: finishing-a-development-branch
description: Use when implementation is complete, all tests pass, and you need to decide how to integrate the work, when the PM gives feedback on the merge request of a build, or when the PM asks to throw a build away or, once its merge request is merged, to remove its worktree
---

# Finishing a Development Branch

## Overview

**Core principle:** Verify tests → Detect environment → Present options → Execute choice → Clean up.

**Announce at start:** "I'm using the finishing-a-development-branch skill to complete this work."

## In the Product Pipeline

This skill ends the solo build, in the same run as the skill that built the plan. It also runs, in any session, when the PM gives feedback on the merge request ("Changes after the merge request"), asks to throw a build away ("If your human partner asks to discard the work") or, once the merge request is merged, to remove its worktree ("Step 6: Cleanup Workspace"): go straight there, without Steps 1 to 4. When you cannot tell which feature is meant, ask.

- **The build file:** `build.md` in the feature folder; its lines and the rules for a finished repo: [solo build](../../references/solo-build.md).
- **The spec:** follow [the spec rules](../../references/spec-rules.md).
- **While writing:** follow [refer-by-name](../../references/refer-by-name.md).
- **At the end:** hand off as [the hand-off rules](../../references/hand-off.md) say: the progress line where a step below names one, the next step in words, then stop.
- **Repos:** a repo is open when it has a `Repo:` line in `build.md` and no `Merged:` or `Merge request:` line. Do Steps 1 and 2 in the worktree of every open repo. The PM's choice holds for all of them: do Steps 5 and 6 for one open repo after the other.
- **Values:** `<feature-branch>`, `<base-branch>` and `WORKTREE_PATH` stand in the repo's `Repo:` line. The main repo root is the repo's normal folder, `repos/<name>`.
- **A merged repo whose worktree is still there** at the start: the cleanup was cut off. From `repos/<name>`, do Step 6 for it and delete its branch, as Option 1 says.
- **No open repo left** at the start: only the progress line is missing. Append `merged locally` or `merge request created`, whichever fits the lines, unless that is its last line already, and hand off.

## Never-committed files are not yours to delete

A file in a worktree that was never committed (anything `git status
--porcelain` lists) exists nowhere else: not on any branch, not in git
history, not recoverable. Do not delete it yourself, by any route: no
`rm`, no `git clean`, no `git stash`, no `git checkout`/`git restore`, no
`git worktree remove --force`. "Clean up", "remove the worktree" and
"delete the branch" do not cover these files. Only your human partner's
answer about these specific files does.

If you ask and get no answer (the question is skipped, the session is
non-interactive, or they don't reply), the answer is **keep them**: leave
the files and their worktree in place, finish the rest of the work, and
end your turn with the file list and the question.

## Step 1: Verify Tests

Run the project's full test suite (`npm test` / `cargo test` / `pytest` / `go test ./...`).

Run it in the worktree of every open repo. In a repo without tests, say so and go on.

**If tests fail**, report the failures and stop — the menu comes after a green suite:

```
Tests failing (<N> failures). Must fix before completing:

[Show failures]
```

- These failures stand in the closing message (below); write it, without the menu
- Failures the PM accepted at the first test run and those of a skipped task count too
- Ask the PM what to do. Fix in the worktree, test-first, commit there, and run Step 1 again
- When a test cannot be made to pass, name the ways left: solve the cause, merge by hand, or throw the build away. After a merge by hand, the decisions a user would notice and the missing behaviours do not reach the spec; say so

**If tests pass:** append `build done` to `progress.md`, unless that is its last line already. Write the closing message, then continue to Step 2.

### The closing message

Take it from `build.md`, not from what you remember: this is the only place where the PM sees what was decided for them. Every list is complete, also after a restart.

- `Rulings I made`: every line with `Ruling:`, in the order they were made, each with what it costs if it is wrong; leave out a decision that a later line replaces, and name the PM's own as the PM's
- `Deferred minors`: every `minor (deferred)` line. Here and in the decisions, leave out a finding that a later `Final: fixed` line names
- The last review was a self-review (`Final review: self-review`): say so
- The skipped tasks: those without a later `complete` line
- The behaviours of the spec that are missing, because of these tasks or because the PM refused an action; not one that a later `Ruling:` of the PM names as built
- The name of the branch, and what a finished repo already has: merged, or its merge request
- Failing tests, if any

## Step 2: Detect Environment

```bash
GIT_DIR=$(cd "$(git rev-parse --git-dir)" 2>/dev/null && pwd -P)
GIT_COMMON=$(cd "$(git rev-parse --git-common-dir)" 2>/dev/null && pwd -P)
# Capture now, while still inside the workspace — Step 5 changes directory
# before cleanup (Step 6) needs this value
WORKTREE_PATH=$(git rev-parse --show-toplevel)
```

If `GIT_DIR != GIT_COMMON`, list files that exist only in this worktree:

```bash
git status --porcelain -uall
```

If it prints anything, the worktree cannot be cleaned up until your human
partner decides what happens to those files (see Step 6). Tests and the
chosen integration can still go ahead.

Superpowers' own plan workspaces and persisted brainstorm sessions ignore
themselves, so `git status` omits them and Step 6's `git worktree remove`
deletes them without refusing. From the top of the worktree, check for
surviving directories there too:

```bash
find .superpowers/sdd .superpowers/brainstorm -mindepth 1 -maxdepth 1 -type d 2>/dev/null || true
```

Each printed directory (an unfinished or sibling plan workspace, or a
persisted `--project-dir` brainstorm session) counts alongside the
`git status` listing above and stops cleanup until your human partner
decides (see Step 6).

This determines which menu to show and how cleanup works:

| State | Menu | Cleanup |
|-------|------|---------|
| `GIT_DIR == GIT_COMMON` (normal repo) | Standard 3 options | No worktree to clean up |
| `GIT_DIR != GIT_COMMON`, named branch | Standard 3 options | Provenance-based (see Step 6) |

## Step 3: Determine Base Branch

The base branch stands after `from` in the repo's `Repo:` line. Do not ask.
With several repos whose base branches differ, name each in the menu.

## Step 4: Present Options

**Normal repo and named-branch worktree — present exactly these 3 options:**

```
Implementation complete. What would you like to do?

1. Merge back to <base-branch> locally
2. Push and create a Pull Request
3. Keep the branch as-is (I'll handle it later)

Which option?
```

Present the menu exactly as written — concise, with every option coming
from the list above. Discarding the work happens only in response to your
human partner explicitly asking for it (see "If your human partner asks to
discard the work" below). Wait for their answer; the integration decision
is theirs.

**Another repo of this build is finished already:** do not show the menu. Name each open repo and what happened there, and offer only two ways for it: the same choice as in the finished repo, or leave it as it is.

**The PM rejects a decision before choosing:** change the code in the worktree, test-first, and commit there. Append `Ruling: <the PM's decision> — by the PM, instead of: <the decision it replaces>` to `build.md`. Then run Step 1 again.

## Step 5: Execute Choice

### Before Option 1 or 2: the spec

Once per choice, before the first merge or push, also when the PM tries a choice again. Bring the module files in line with `build.md`:

1. **Decisions of the build:** each decision that changes what a person using the product sees, can do or is refused goes into the fitting module file as a decision of its own: `- <what was decided> — AI's call (build)`, without a reason. When no module fits, write a new module file and add its row to `capability-map.md`. Technical decisions stay in `build.md` only
2. **What was not built:** each decision and acceptance criterion whose behaviour is missing gets ` — not built (build)` at its end; its text stays. The same goes for one that an AI's call replaces: never overwrite the PM's text with an AI's call
3. **The PM's own:** a decision the PM made in place of the AI's stands as the PM's decision, without a mark, and replaces the older one. When the PM only wants what the module file says already, write nothing new
4. **Old marks:** `build.md` no longer supports a mark of an earlier choice, because the task is complete now, or a later `Ruling:` replaced the decision or names the behaviour as built: delete the `AI's call (build)` decision and take the `not built (build)` mark off the one it replaced; or take the mark off what is built now

When a module file changed, or the spec does not show these changes yet, generate the spec as "Inside the solo build" in `spec-generate` says. It brings up an open question, or a problem only the PM can solve: ask. Merge and push wait for the answer; then go on with the choice, without a new menu. Nothing changed: the spec keeps its version.

### Option 1: Merge Locally

```bash
# Get main repo root for CWD safety
MAIN_ROOT="<full path of repos/<name>>"
cd "$MAIN_ROOT"

# Merge first — verify success before removing anything
git checkout <base-branch> &&
git pull &&
git rev-parse HEAD &&  # <before>
git merge <feature-branch> &&
git rev-parse HEAD  # <after>
```

Keep both printed commits visible. When this is a later attempt and it starts exactly at the previous one's `<after>`, the previous one's `<before>` counts.

Only when all of these succeeded, in the same folder:

```bash
# Verify tests on merged result
<test command>
```

- The base branch has no upstream branch: leave out `git pull`
- One of them fails: run no tests, see "When a merge, push or merge request fails"
- Install what the merged result needs before its tests, as Step 2 of product-pipeline:using-git-worktrees does

If tests fail on the merged result: stop, leave the worktree and branch in
place, and investigate — nothing has been pushed, so the merge is local
and recoverable.

- Show the PM the cause and ask how to go on. The other open repos wait
- Fix in the worktree, test-first, and commit there. Then do Step 5 again from its start for this choice, without a new menu. In a new session the build shows the menu again
- When the PM wants the merge undone, give the PM the command from "Undoing a merge"

Once the merged result is green, save it before anything is removed: append
`Merged: <repo> — into <base branch> — <before>..<after>` to `build.md`, with the full commits.
When no repo is open any more, append `merged locally` to `progress.md`.

Then clean up the worktree (Step 6), then
delete the branch:

```bash
git branch -d <feature-branch>
```

After the last repo, name the next step: the PM starts the release, `/close-feature`.

### Undoing a merge

The PM runs the command, in `repos/<name>` with the base branch checked out. Give the reset only when you know `<before>` and `<after>` from this session or the `Merged:` line, they differ, the tip of the base branch is still `<after>`, and the merge was not pushed. It checks the tip once more and keeps uncommitted changes:

```bash
[ "$(git rev-parse HEAD)" = "<after>" ] && git reset --keep <before>
```

When an earlier merge of this branch lies before `<before>`, say that it stays.

**Everything else:** never a reset; it would take off the PM's commits. Read `git log` of the base branch, show the PM which commits are the build's, and give ONE `git revert` that names all of those, newest first, never for a commit of the PM.

- A merge of the feature branch into the base branch needs `-m 1`, which also takes back the commits it brought: do not name them as well. Never revert a merge of the base branch into the feature branch: it holds the PM's commits
- When it stops on a conflict, `git revert --abort` puts everything back
- When the merge was pushed, the PM pushes the reverts too
- A later merge of this branch does not bring the reverted changes back until the PM reverts the reverts

### Option 2: Push and Create PR

This choice is the PM's yes to the push and the merge request; do not ask again. From the worktree:

```bash
git push -u origin <feature-branch>
```

Then create the pull/merge request against <base-branch> with the forge's
tooling — its CLI if one is available, or the creation URL most forges
print when you push — following the repo's PR template and conventions if
present, and report the URL to your human partner.

If a plan executor's final message listed deferred minors or parked
findings, copy those lines into the PR description under
"Deferred items": that is where your human partner reviews, and it
outlives the session.

- Take the "Deferred items" from `build.md`, without a finding that a later `Final: fixed` line names
- The branch has a merge request already, from an attempt that was cut off: use that one
- You can only give the PM a creation URL: the merge request exists once the PM says so
- Once it exists, append `Merge request: <repo> — <url>` to `build.md`. When no repo is open any more, append `merge request created` to `progress.md`
- Name the next step: the PM merges it, then starts the release, `/close-feature`. The AI never merges it

Keep the worktree — your human partner iterates on PR feedback there.

**Changes after the merge request:**

- Change the code in the worktree, test-first, run all tests, and commit there
- A change of behaviour: append `Ruling: <the PM's decision> — by the PM, instead of: <the decision it replaces, or the missing behaviour it builds>` to `build.md`. Write it into the module file as the PM's decision; when it replaces an `AI's call (build)`, that one goes; take the `not built (build)` mark off what is built now. Then generate the spec as "Inside the solo build" in `spec-generate` says
- Ask the PM before each further push; the choice covered only the first
- After the PM merged it, the worktree stays until the PM asks to remove it. Then do Step 6

### Option 3: Keep As-Is

Report: "Keeping branch <name>. Worktree preserved at <path>."

Add that starting the build again shows these choices again, and that the decisions a user would notice reach the spec only through options 1 and 2. Change no module file and no spec, and append no progress line.

### When a merge, push or merge request fails

This also holds when uncommitted changes in the repo's normal folder are in the way.

- Show why. Force nothing: no force push, no stash, no commit and no discarding of the PM's changes
- A merge or pull that stopped on a conflict: `git merge --abort`, or `git rebase --abort` when the pull rebases
- `git checkout <base-branch>` had switched the PM's folder: `git checkout -` takes it back to the PM's branch; when git refuses, say so
- **One repo in this build:** show the menu again (Step 4)
- **Several repos:** first do the other open repos. Then, for each one still open, the PM can only try the same choice again or leave it as it is. A repo left open keeps `build done` as the feature's last progress line; say that starting the build again offers it again

### If your human partner asks to discard the work

This path exists only as a response to an explicit request to throw the
work away. Confirm first:

```
This will permanently delete:
- Branch <name>
- All commits: <commit-list>
- Worktree at <path>

Type 'discard' to confirm.
```

Wait for that exact confirmation. When it arrives:

```bash
MAIN_ROOT="<full path of repos/<name>>"
cd "$MAIN_ROOT"
rm -rf "<worktree path>/.superpowers/sdd/plan"  # this build's own scratch folder
```

The list, this block and the steps below cover every repo with a `Repo:` line, also a finished one; leave out what is gone already.

1. Clean up the worktree (Step 6). Files it asks about hold back only their worktree: do the steps below all the same
2. The git guardrails block deleting the branch: give the PM the command, to run in `repos/<name>` once the worktree is gone: `git branch -D <feature-branch>`
3. Say what stays: a branch already pushed and its merge request, and a merge into the base branch, with the command from "Undoing a merge". A merge whose tests failed has no `Merged:` line: the build is in the base branch when this succeeds, with the commit of the `Repo:` line: `git merge-base --is-ancestor "$(git rev-list --reverse --first-parent <commit>..<feature-branch> | head -n 1)" <base-branch>`
4. Take what this build wrote out of the module files: delete each `AI's call (build)` decision, and a module file and its row in `capability-map.md` that held nothing else; take off each `not built (build)` mark. The PM's own decisions stay. When there was anything to take out, generate the spec as "Inside the solo build" in `spec-generate` says
5. Rename `build.md` to `build-discarded-<n>.md`, with the next free `<n>` from 1
6. Append `build discarded` to `progress.md`. Name the next step: start the build again, which begins from zero, or change the plan with `/writing-plans`

## Step 6: Cleanup Workspace

**Runs for Option 1 and confirmed discards,** and when the PM asks to remove
the worktree after merging the merge request: then change to the main repo root
first, and delete the branch with `git branch -d` afterwards; when git refuses,
give the PM the command with `-D`. Options 2 and 3 always
preserve the worktree. Both callers have already changed directory to the
main repo root — worktree removal must run from outside the worktree —
and use the `GIT_DIR`/`GIT_COMMON`/`WORKTREE_PATH` values captured in
Step 2, from before that directory change.
A worktree of a `Repo:` line is always the second case below, also when Step 2
has not run: its path stands in that line.

**If `GIT_DIR == GIT_COMMON`:** Normal repo, no worktree to clean up. Done.

**If `WORKTREE_PATH` is under `.worktrees/` or `worktrees/`, or under the worktree directory your instructions declare:** Superpowers
created this worktree — we own cleanup:

Run the block below only when both Step 2 checks, re-run against
`"$WORKTREE_PATH"` (`git -C "$WORKTREE_PATH" status --porcelain -uall` and
`find "$WORKTREE_PATH/.superpowers/sdd" "$WORKTREE_PATH/.superpowers/brainstorm" -mindepth 1 -maxdepth 1 -type d 2>/dev/null || true`),
print nothing (`git worktree remove` deletes `.superpowers/` without
refusing):

```bash
git worktree remove "$WORKTREE_PATH"
git worktree prune  # Self-healing: clean up any stale registrations
```

**If removal is refused** (`contains modified or untracked files`), or
Step 2 listed files: the worktree holds files that exist nowhere else —
uncommitted plans, notes, or scratch work. Stop cleanup here. Leave the
worktree, its files, and its branch exactly as they are, and ask:

```
Merged and tested. I stopped before removing the worktree, because these
files in <path> were never committed and exist nowhere else (not in git
history):

<file list>

a. Commit them to <branch>, then I remove the worktree
b. Move them into <main repo root>, then I remove the worktree
c. Delete them permanently
d. Leave the worktree as it is

Which?
```

Act only on the choice they pick. No answer means (d), leave the
worktree. Never pick (c), delete, for them, and never describe deleted
files as recoverable.

Directories under `.superpowers/` are local scratch and mockups, not
branch commits — move them into `<main repo root>`, delete them, or leave
the worktree as it is; never commit or force-add (`git add -f`) them.
Once both Step 2 checks print nothing, remove the worktree.

**Otherwise:** The host environment owns this workspace — leave it in
place. If your platform provides a workspace-exit tool, use it.

## Quick Reference

| Option | Merge | Push | Keep Worktree | Cleanup Branch |
|--------|-------|------|---------------|----------------|
| 1. Merge locally | yes | - | - | yes |
| 2. Create PR | - | yes | yes | - |
| 3. Keep as-is | - | - | yes | - |
| Discard (explicit request only) | - | - | - | the PM, with the command you give |

## Common Rationalizations

| Excuse | Reality |
|--------|---------|
| "Tests passed earlier this session" | Run the suite on the tree you are about to integrate. A green run only proves the tree it ran on. |
| "They obviously want it merged" | Integration is your human partner's decision. Present the menu and wait. |
| "They seem done with this feature — I'll offer to discard it" | The menu is complete as written. Discard happens only when your human partner asks for it in so many words. |
| "'Yeah, get rid of it' counts as confirmation" | Only the typed word `discard` authorizes deletion. |
| "The PR is up, so the worktree is clutter now" | PR feedback gets fixed in that worktree. It stays until the PM asks to remove it. |
| "This other worktree looks stale — I'll clean it too" | Clean up only worktrees under `.worktrees/` or `worktrees/`, or under the worktree directory your instructions declare. Everything else belongs to the host. |
| "Removal refused — `--force` is just finishing the cleanup" | The refusal means files exist only in that worktree. `--force` destroys them permanently. Show your human partner and ask. |
| "I'll delete the untracked files first, so removal works without `--force`" | Same loss as `--force`. `rm`, `git clean`, and `git stash` are all deletion here. Show the list and ask. |
| "They said clean up, so that covers these files" | They asked to clean up a worktree. They have not seen these files. Ask about the files. |
| "I asked, the question was skipped, so I'll use my judgment" | A skipped question is not a yes. Keep the files, leave the worktree, ask in your final message. |
| "They're only scratch notes" | You can't know what they're worth. Only your human partner can. |
| "They can be restored from git history" | Never-committed files are not in git history. Once deleted, they are gone. |
| "The merged-result failure is probably flaky" | A failing merged result stops everything. Branch and worktree stay put while you investigate. |
| "The base branch is obviously main" | Read it in the `Repo:` line. Merging into the wrong base is expensive to undo. |
| "The push was rejected — force-push will fix it" | A rejected push means the remote moved. Investigate; force-push only on your human partner's explicit request. |
