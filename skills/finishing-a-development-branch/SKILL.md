---
name: finishing-a-development-branch
description: Use when implementation is complete, all tests pass, and you need to decide how to integrate the work, when the PM wants a change after a build or gives feedback on the merge request of a build, when the PM asks to throw a build away, or, in any session, when the PM asks whether the tests passed in GitHub or wants a failed run fixed, a conflict solved or a merge request brought up to date
---

# Finishing a Development Branch

## Overview

**Announce at start:** "I'm using the finishing-a-development-branch skill to complete this work."

## In the Product Pipeline

This skill ends the solo build, in the same run as the skill that built the plan. In any session it also runs for one of these; go straight there, without Steps 1 to 4. When you cannot tell which feature or merge request is meant, ask.

- The PM wants a change after the build, or gives feedback on the merge request: "Changing something first"
- The PM asks to throw a build away: "If your human partner asks to discard the work"
- The PM asks whether the tests passed in GitHub: "When the PM asks" in [the test run](../../references/test-run.md)
- The PM wants a failed run fixed, a conflict with the base branch solved, or a merge request brought up to date, also for a merge request made by hand or for the base branch: [the fix of a failed run](../../references/test-run-fix.md)
- `close-feature` removes the worktrees at the release: "Step 6: Cleanup Workspace"

What holds for all steps:

- **The build file:** `build.md` in the feature folder; its lines and the rules for a merged repo: [solo build](../../references/solo-build.md).
- **The spec:** follow [the spec rules](../../references/spec-rules.md).
- **Constitution:** when the PM says something general about the product or how it is made, follow [entries on the spot](../../references/entries-on-the-spot.md).
- **While writing:** follow [refer-by-name](../../references/refer-by-name.md).
- **At the end:** hand off as [the hand-off rules](../../references/hand-off.md) say, with a progress line only where a step below names one. The look at the constitution check comes with such a line; a notice stands before the menu.
- **Repos:** "A merged repo" in solo build says when a repo is open; a merge request does not close it. Do Steps 1 and 2 in the worktree of every open repo. The PM's choice holds for all of them.
- **Values:** `<feature-branch>`, `<base-branch>` and `WORKTREE_PATH` stand in the repo's `Repo:` line; for a docs home the build did not change, in its `Docs home:` line. The main repo root is the repo's normal folder, `repos/<name>` or its folder outside the workspace: `node <plugin>/skills/setup/scripts/repos.mjs list <workspace>` prints it.

## Never-committed files are not yours to delete

A file in a worktree that was never committed (anything `git status
--porcelain` lists) exists nowhere else: not on any branch, not in git
history, not recoverable. Do not delete it yourself, by any route: no
`rm`, no `git clean`, no `git stash`, no `git checkout`/`git restore`, no
`git worktree remove --force`. "Clean up", "remove the worktree" and
"delete the branch" do not cover these files. Only your human partner's
answer about these specific files does.

An ignored file counts too, unless an install or a build makes it again:
Step 6 lists them.

If you ask and get no answer (the question is skipped, the session is
non-interactive, or they don't reply), the answer is **keep them**: leave
the files and their worktree in place, finish the rest of the work, and
end your turn with the file list and the question.

## Step 1: Verify Tests

First carry out the entries for the moment `At the end of the build`, as [workflow entries](../../references/workflow-entries.md) says; the tests then cover what they changed. Then add the test run in GitHub where it is still missing, as "Tests" in [solo build](../../references/solo-build.md) says.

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
- When a test cannot be made to pass, name the ways left: solve the cause; the PM merges by hand and then starts `/close-feature`, for a repo with `taken` under `locks:` in `pipeline.yaml` by a merge request, in which the PM as the owner can go past the lock; or throw the build away

**If a gap of the check against the spec is open** (`node <plugin>/scripts/spec-check.ts open <feature folder> <docs tree>` shows a point that starts with `gap`): an open gap holds back `build done`. Write the closing message without the menu, and ask for each gap which side is right. The PM's answer: "The PM decides an open gap" in [the check of the build](../../references/build-check.md); "1 is fine" takes its functional test out of the runs. Then run Step 1 again. A question or a test by hand holds nothing back.

**If tests pass and no gap is open:** append `build done` to `progress.md`, unless that is its last line already, or that line is `merge request created` and nothing was committed since that push. Write the closing message, then continue to Step 2. After a round of changes, "The choices again" in `changes-after-the-build.md` says what differs here.

### The closing message

Take it from `build.md`, not from what you remember: this is the only place where the PM sees what was decided for them. Every list is complete, also after a restart.

- `Rulings I made`: every line with `Ruling:`, in the order they were made, each with what it costs if it is wrong; leave out a decision that a later line replaces, and name the PM's own as the PM's
- `Deferred minors`: every `minor (deferred)` line. Here and in the decisions, leave out a finding that a later `Final: fixed` line names
- The last review was a self-review (`Final review: self-review`): say so
- The skipped tasks: those without a later `complete` line
- The behaviours of the spec that are missing, because of these tasks or because the PM refused an action; not one that a later `Ruling:` of the PM names as built
- Each `Against:` line without a later `Against settled:` one for its entry: the entry, the place and why; say that the PM decides on it before a push or "keep"
- Each `Suggestion:` line, as a suggestion for the design system
- Each `Left out:` line: which test does not run in GitHub, in words, and why; say that the choice "push" agrees to it
- The workflow entries: which were carried out, which failed with why, and what is left for the PM
- Of the last four and the next two, name only what there is
- **The check against the spec,** from the last lines of `tests.ts compare` and from `spec-check.ts open`:
  - In one line how many tests of the list a computer ran and how many an AI judged; that the product could not be started, or that the AI that built it made its own tests runnable, when that was so
  - The open gaps, numbered, as "What the PM reads" in [the check against the spec](../../references/spec-check.md) says
  - The questions the build decided itself, each `(decided by the build)` and each open question of the check, with what holds until the PM answers
  - The short list for testing by hand
- Each `Tests sorted:` line, in one line: the tests are now sorted into unit, functional and performance tests; with the test run `taken`, also that GitHub shows a result for each
- The name of the branch, and what each repo already has: its merge request, or merged, as the PM said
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

Ignored files are missing in this list; before a removal, Step 6 looks for them
with `git status --porcelain --ignored`.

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
| `GIT_DIR == GIT_COMMON` (normal repo) | The 2 options | No worktree to clean up |
| `GIT_DIR != GIT_COMMON`, named branch | The 2 options | Provenance-based (see Step 6) |

## Step 3: Determine Base Branch

The base branch stands after `from` in the repo's `Repo:` line. Do not ask.
A merge request against the wrong base shows and merges the wrong changes.
With several repos, each merge request goes against its own.

## Step 4: Present Options

**Present exactly these 2 options:**

```
Implementation complete. What would you like to do?

1. Push: create the merge request, or update the open one
2. Keep the branch as-is (I'll handle it later)

Which option? You can also name something to change first.
```

Present the menu exactly as written — concise, with every option coming
from the list above. Discarding the work happens only in response to your
human partner explicitly asking for it (see "If your human partner asks to
discard the work" below). Wait for their answer; the integration decision
is theirs.

**An open repo or the docs home has no remote** (`git remote` prints nothing there): only offer to keep the branch, for all repos, and say why. The repo of the global constitution does not count here. This replaces the menu above:

```
Implementation complete. <repo> has no remote, so nothing can be pushed and I can only keep the branch as-is.

Keep it? You can also name something to change first.
```

- **Wishes that wait:** `wanted-changes.md` in the feature folder holds changes that are still open: name them with the menu. When the PM pushes or keeps all the same, first end the round as [changes after the build](../../references/changes-after-the-build.md), step "One yes", says
- **Places against an entry:** `Against:` lines that are not settled: ask about them with the menu, as "Before either choice" says
- **Entries that wait:** `build.md` holds `Entry waits:` lines: take them up with the menu, as "While a build or a round of changes runs" in [entries on the spot](../../references/entries-on-the-spot.md) says. A number answers only the menu
- **The PM names a change:** go to "Changing something first"
- **The PM says that a branch is merged:** append its `Merged:` line. A repo whose branch holds no commit of its own, as "Option 1: Push" checks it, does not count as open here. No repo is open any more: name `/close-feature` and stop. Else show the menu again

## Step 5: Execute Choice

### Before either choice

For "push" and for "keep", also when only "keep" is offered, in this order:

1. **Places against an entry:** take each `Against:` line without a later `Against settled:` one for its entry. Where the place is gone from the code by now, such as after a round of changes, append `Against settled: <entry name> — change` without a question. For the others show the entry's text, the place and why, ask whether it stays as an exception or changes, and wait
   - **An exception:** save it as "Exceptions" and "Save" in [the feature constitution](../../references/feature-constitution.md) say, and append `Against settled: <entry name> — exception`
   - **A change:** go to "Changing something first"; the choices come again after it
   - **No answer:** neither push nor keep is carried out; the branch and its worktree stay as they are, and the question stays open
   - All are answered: go on with the choice, without a new menu
2. **The moment `Before the push`:** carry out its entries, as [workflow entries](../../references/workflow-entries.md) says. They changed something: run the test suite again in each repo they changed

### Option 1: Push

This choice is the PM's yes to every push and merge request below, also in the docs home and in the global constitution; do not ask again. In this order:

1. **The spec:** do what "The spec follows the build" in [solo build](../../references/solo-build.md) says.
2. **The docs tree:** run [the docs tree check](../../references/docs-tree-check.md) on the feature branch, in its worktree in the docs home.
3. **Push** every open repo, and the docs home as below.
4. **The merge request:** create it, or update the open one.
5. **Entries for all products:** `constitution/global/` in the feature folder holds something: run `write-global`, as "Entries for all products" in [the feature constitution](../../references/feature-constitution.md) says, and go on as it says. A question, a failure or a missing remote there holds back nothing of points 3 and 4 and no progress line. Write no `Merge request:` line for it; name its merge request, or its branch, in the message.

**A repo whose branch holds no commit of its own**, so that `git log --oneline <commit>..<feature-branch>` with the commit of its `Repo:` line prints nothing after point 2, gets no push and no merge request. Say so in the message.

**Before the push** (points 1 and 2):

- An open question, a change that does not fit the docs tree, or a check that stops: push nothing in any repo. After the PM's answer go on with this choice, without a new menu
- `git fetch origin`, then `git log --oneline HEAD..origin/<feature-branch>`: it prints commits when the PM brought the merge request up to date in GitHub. Take them in before point 1, as "Take in what came" in [the fix of a failed run](../../references/test-run-fix.md) says
- The check runs at most once per push, also when `docs-tree-state.ts` still prints `not written`
- A push or a merge request failed in this session, and neither code nor a decision has changed since: skip points 1 and 2. When you cannot tell, do them again; without a change they write nothing

**The docs home:**

- It has a `Repo:` line: code and docs tree go into one merge request
- It has no `Repo:` line, because the build did not change it: the check gets a branch of the same name there, with a `Docs home:` line. It is pushed and gets a merge request of its own
- In that second case, `git log --oneline <commit>..<feature-branch>`, with the commit of the `Docs home:` line, prints nothing after the check: remove the worktree (Step 6), then the branch with `git branch -d <feature-branch>`, and push nothing there. When git refuses, the branch can hold commits: keep it and say so. A `Docs home:` line whose branch is gone no longer counts, and the next check creates both again
- The docs home is merged already: `git log --oneline <commit>..<feature-branch>`, with the commit of its last `Merged:` line, shows after the check what that merge does not hold
  - It prints commits, and there is no `Merge request:` line after the `Merged:` line: push the same branch and create a new merge request
  - It prints commits, and there is such a line: push; that merge request is the open one
  - It prints nothing: push nothing there
  - The `Merged:` line has no commit, and you cannot tell what came after the merge: ask the PM

**Push and merge request:** from the worktree of each repo to push:

```bash
git push -u origin <feature-branch>
```

A repo with an open merge request, that is a `Merge request:` line and no later `Merged:` line: the push updates it; create no second one, only add new "Deferred items" to its description. What follows is for a repo without one.

Then create the pull/merge request against <base-branch> with the forge's
tooling — its CLI if one is available, or the creation URL most forges
print when you push — following the repo's PR template and conventions if
present, and report the URL to your human partner.

If a plan executor's final message listed deferred minors or parked
findings, copy those lines into the PR description under
"Deferred items": that is where your human partner reviews, and it
outlives the session.

- Take the "Deferred items" from `build.md`, without a finding that a later `Final: fixed` line names
- The branch has an open merge request without a line in `build.md`, from an attempt that was cut off: use that one
- You can only give the PM a creation URL: the merge request exists once the PM says so
- Once it exists, append `Merge request: <repo> — <url>` to `build.md`

**After the last repo:** when every repo to push is pushed and has its open merge request, append `merge request created` to `progress.md`, unless that is its last line already. Then wait for the test run, as "After a push" in [the test run](../../references/test-run.md) says, also after a push that only updated a merge request. Name the next step only after the result, as "The next step" there says. When nothing holds the merge back: the PM merges each merge request, the docs home's and the global constitution's too, then starts the release, `/close-feature`. The AI never merges it.

Keep the worktree — your human partner iterates on PR feedback there.

### Option 2: Keep As-Is

Report: "Keeping branch <name>. Worktree preserved at <path>."

Push nothing, run no check, change no module file and no spec, and append no progress line. What "Before either choice" saved and committed stays.

Say that starting the build again shows these choices again, and that the release, `/close-feature`, adds the docs tree to the branch before the PM merges it, by a merge request or by hand; for a repo with `taken` under `locks:` in `pipeline.yaml` only by a merge request.

### Changing something first

- The fix of a failed run in GitHub or of a conflict is no such change: [the fix of a failed run](../../references/test-run-fix.md)
- Every other change goes the way of [changes after the build](../../references/changes-after-the-build.md), whatever the reason, also a decision of the build the PM rejects: into the spec first, then a round of changes in the build, then back to Step 1 here
- The worktree stays after the push, and the changes are made there
- Each further push is again the PM's choice; an earlier yes does not cover it

### When a push or merge request fails

- Show why. Force nothing: no force push, no stash, no commit and no discarding of the PM's changes
- **One repo to push:** show the menu again (Step 4)
- **Several, the docs home included:** first do the others. Then, for each one that is not done, the PM can only try the same choice again or leave it as it is
- A repo left as it is: append no progress line, and say that starting the build again shows the choices again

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

The docs tree changes go with the branch; say so when there are any. The constitution entries and rejected candidates stay in the feature folder, also those from the knowledge scan, and the next build writes them again: keep `constitution/` as it is.

Wait for that exact confirmation. When it arrives:

```bash
MAIN_ROOT="<full path of the repo's normal folder>"
cd "$MAIN_ROOT"
rm -rf "<worktree path>/.superpowers/sdd/plan"  # this build's own scratch folder
```

The list, this block and the steps below cover every repo with a `Repo:` or `Docs home:` line, also a merged one; leave out what is gone already.

1. Clean up the worktree (Step 6). Files it asks about hold back only their worktree: do the steps below all the same
2. The git guardrails block deleting the branch: give the PM the command, to run in the repo's normal folder once the worktree is gone: `git branch -D <feature-branch>`
3. Say what stays: a branch already pushed, its merge request, and a merge the PM made; also a branch of the global constitution
4. Take what this build wrote out of the module files: delete each `AI's call (build)` decision, and a module file and its row in `capability-map.md` that held nothing else; take off each `not built (build)` mark. The PM's own decisions stay. When there was anything to take out, generate the spec as "Inside the solo build" in `spec-generate` says
5. `node <plugin>/scripts/tests.ts discard <feature folder>`: what this build marked, decided or checked no longer counts for its tests; what the PM overruled stays
6. Rename `build.md` to `build-discarded-<n>.md`, with the next free `<n>` from 1. With the same `<n>`, rename `wanted-changes.md` to `wanted-changes-discarded-<n>.md` and `merge-record.json` to `merge-record-discarded-<n>.json`, where they exist
7. Append `build discarded` to `progress.md`. Name the next step: start the build again, which begins from zero, or change the plan with `/writing-plans`

## Step 6: Cleanup Workspace

**Runs for confirmed discards, for the release, and for a docs home worktree
in which the check changed nothing.** Options 1 and 2 otherwise always
preserve the worktree. Change directory to the main repo root first —
worktree removal must run from outside the worktree.

- **The release:** `close-feature` runs this step for each `Repo:` and `Docs home:` line of `build.md`, without Steps 1 to 5. The local branch stays
- **Values:** the path in the line is `WORKTREE_PATH`. A worktree of a `Repo:` or `Docs home:` line is always the second case below, also when Step 2 has not run
- **The worktree is gone already:** run only `git worktree prune`

**If `GIT_DIR == GIT_COMMON`:** Normal repo, no worktree to clean up. Done.

**If `WORKTREE_PATH` is under `.worktrees/` or `worktrees/`, or under the worktree directory your instructions declare:** Superpowers
created this worktree — we own cleanup:

First look for ignored files, which `git worktree remove` deletes without refusing: `git -C "$WORKTREE_PATH" status --porcelain --ignored`, the lines with `!!`.

- Leave out what an install or a build makes again, judged by name, such as `node_modules/` or `dist/`, and `.superpowers/`, which has its own check below
- The rest counts as never committed: show it with the question below, names only, and never open it. Never commit it: (a) is not for these files
- A folder is only one line there: list the files in it too, with `find "$WORKTREE_PATH/<folder>" ! -type d`
- An env file is only named: never move or delete it, or a folder that holds it, the PM does that. While it is there, do not remove the worktree

Run the block below only when nothing of these is left and both Step 2 checks, re-run against
`"$WORKTREE_PATH"` (`git -C "$WORKTREE_PATH" status --porcelain -uall` and
`find "$WORKTREE_PATH/.superpowers/sdd" "$WORKTREE_PATH/.superpowers/brainstorm" -mindepth 1 -maxdepth 1 -type d 2>/dev/null || true`),
print nothing (`git worktree remove` deletes `.superpowers/` without
refusing):

```bash
git worktree remove "$WORKTREE_PATH"
git worktree prune  # Self-healing: clean up any stale registrations
```

**If removal is refused** (`contains modified or untracked files`), or
the checks list files: the worktree holds files that exist nowhere else —
uncommitted plans, notes, or scratch work. Stop cleanup here. Leave the
worktree, its files, and its branch exactly as they are, and ask:

```
I stopped before removing the worktree, because these
files in <path> were never committed and exist nowhere else (not in git
history):

<file list>

a. Commit them to <branch>, then I remove the worktree
b. Move them into <main repo root>, then I remove the worktree
c. Delete them permanently
d. Leave the worktree as it is

Which?
```

In a discard, leave (a) out of the question: the branch is deleted next, and the committed files with it.

Act only on the choice they pick. No answer means (d), leave the
worktree. Never pick (c), delete, for them, and never describe deleted
files as recoverable.

Directories under `.superpowers/` are local scratch and mockups, not
branch commits — move them into `<main repo root>`, delete them, or leave
the worktree as it is; never commit or force-add (`git add -f`) them.
Once both Step 2 checks print nothing and no ignored file from the list is left, remove the worktree.

**Otherwise:** The host environment owns this workspace — leave it in
place. If your platform provides a workspace-exit tool, use it.

## Quick Reference

| Option | Before either choice | Docs tree check | Push | Keep Worktree | Cleanup Branch |
|--------|----------------------|-----------------|------|---------------|----------------|
| 1. Push | yes | yes | yes | yes | - |
| 2. Keep as-is | yes | - | - | yes | - |
| Discard (explicit request only) | - | - | - | - | the PM, with the command you give |

## Common Rationalizations

| Excuse | Reality |
|--------|---------|
| "Tests passed earlier this session" | Run the suite on the tree you are about to integrate. A green run only proves the tree it ran on. |
| "They obviously want it pushed" | Integration is your human partner's decision. Present the menu and wait. |
| "They seem done with this feature — I'll offer to discard it" | The menu is complete as written. Discard happens only when your human partner asks for it in so many words. |
| "'Yeah, get rid of it' counts as confirmation" | Only the typed word `discard` authorizes deletion. |
| "The PR is up, so the worktree is clutter now" | PR feedback gets fixed in that worktree. It stays until the release removes it. |
| "This other worktree looks stale — I'll clean it too" | Clean up only worktrees under `.worktrees/` or `worktrees/`, or under the worktree directory your instructions declare. Everything else belongs to the host. |
| "Removal refused — `--force` is just finishing the cleanup" | The refusal means files exist only in that worktree. `--force` destroys them permanently. Show your human partner and ask. |
| "I'll delete the untracked files first, so removal works without `--force`" | Same loss as `--force`. `rm`, `git clean`, and `git stash` are all deletion here. Show the list and ask. |
| "They said clean up, so that covers these files" | They asked to clean up a worktree. They have not seen these files. Ask about the files. |
| "I asked, the question was skipped, so I'll use my judgment" | A skipped question is not a yes. Keep the files, leave the worktree, ask in your final message. |
| "They're only scratch notes" | You can't know what they're worth. Only your human partner can. |
| "They can be restored from git history" | Never-committed files are not in git history. Once deleted, they are gone. |
| "The push was rejected — force-push will fix it" | A rejected push means the remote moved. Investigate; force-push only on your human partner's explicit request. |

(Adapted from superpowers `finishing-a-development-branch`.)
