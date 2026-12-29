---
name: close-feature
description: "Ends a feature, whether the pipeline or a dev team built it: writes the docs tree when it is still missing, records the release and removes the worktrees. Use when the PM says a feature is released, or its branches are merged."
disable-model-invocation: true
argument-hint: "[feature ID, for example F-14]"
---

# Close Feature

## Overview

The last step of a feature, whether the pipeline or a dev team built it. The feature's spec is the truth until the branch with the docs tree is merged; then the docs tree takes over.

## Rules

- Follow [the hand-off rules](../../references/hand-off.md) for the progress line and [refer-by-name](../../references/refer-by-name.md) for everything the PM reads
- Use the glossary's terms, and respect the docs tree and the constitution (see [the domain rules](../../references/domain.md)).
- **Constitution:** when the PM says something general about the product or how it is made, follow [entries on the spot](../../references/entries-on-the-spot.md).
- `build.md`, its lines and the rules for a merged repo: [solo build](../../references/solo-build.md)
- The release commits only what the check wrote, on a branch, and the entries for all products, on a branch of the global constitution; the changes in the workspace stay with the PM
- Merge nothing: every merge is the PM's
- What the PM learns about a test run in GitHub: [the test run](../../references/test-run.md)

## Process

**Input:** the feature's `progress.md`, `change.md` and, where they exist, `build.md`, `plan.md` and `wanted-changes.md`, as [the session context](../../references/session-context.md) says.

Follow [which feature](../../references/which-feature.md). When the PM passed no feature ID, name the feature with its ID and wait for the PM's yes before you record anything. The docs tree is `docs/behaviour/` in the docs home. The code repos and the docs home should have been provided to you. If not, tell the PM to run `/setup`. Then stop.

Then run `node <plugin>/scripts/check-node.mjs` (the plugin's `scripts/` folder), before you write anything. If it names a problem, tell the PM the needed version and stop; if `node` is not there at all, tell the PM that Node 24.2 or later is needed and stop. The feature is not recorded as released.

**Values:** the normal folder of a repo is `repos/<name>` or its folder outside the workspace; `node <plugin>/skills/setup/scripts/repos.mjs list <workspace>` prints it. `<base-branch>` stands after `from` in the repo's line in `build.md`; for a repo without a line it is the remote's default branch, or without a remote the branch checked out in the normal folder. Without a remote, `<base-branch>` stands in for `origin/<base-branch>` everywhere below.

### Step 1: Which case

- **Cut off:** the folder is still in `features/open/` and the last line of `progress.md` is `released`. Go through "Is the docs tree written?" (Step 3) now. When it says that no check is needed, go to Step 5, also in the session that wrote the line, and ask nothing again; "No build, or merged" and "Entries for all products" in Step 4 still tell what is left to merge. When a check is needed, an older version stopped there: go on here, with the progress line before it as the last one
- **Build or no build:** a `Repo:` line in `build.md` means that the pipeline built the feature. Without one there is no build, also after `build discarded` or with a plan that was never begun: skip the rest of this list
- **Merged?** Unless the PM has said so, ask the PM once whether the branches are merged: all of the `Repo:` and `Docs home:` lines in one question. Do not look it up: take the PM's word, and append the `Merged:` lines now, before Step 2 fetches
  - A `Merged:` line answers it. A `Merge request:` line after its last `Merged:` line means that one more merge waits: ask about that one
  - A `Docs home:` line whose branch is gone does not count
  - A `Repo:` repo without a `Merged:` line whose branch holds no commit, so that `git log --oneline <commit>..<branch>` with the commit of that line prints nothing, needs no merge: leave it out of the question; it counts as merged everywhere below
  - A branch of the global constitution is left out of the question and holds nothing up
- **Finished:** the last progress line is `build done` or `merge request created`, and no round is open. A round of changes is open when its last `Round <n>:` line is neither `built` nor `not built`

Which row, from the top:

- A `Repo:` repo has no `Merged:` line: one of the rows "not merged". A build that is not finished stops here, before Step 2
- Every `Repo:` repo is merged: a row "Merged", whether the build is finished or not. Only a merge request the PM has not merged yet, after a `Merged:` line or in the docs home, makes it a row "Finished, a branch not merged"
- A docs home that was never merged and has no `Merge request:` line does not hold up a merged build: only its docs tree waits, as in the last row
- Step 3 finds out where the docs tree stands

| Case | What the release does |
|---|---|
| No build | Check on `docs/f<n>-<short name>`, commit, ask whether to push, merge request, release, remove the worktree, close |
| Build not finished, not merged | Name the build as the next step, write nothing, stop |
| Finished, a branch not merged, docs tree on the branch | Name the branch, record no release, stop |
| Finished, a branch not merged, docs tree missing or older | Check on the feature branch, commit, ask whether to push, name the merge as the next step, record no release, stop |
| Merged, docs tree written | Release, remove the worktrees, close |
| Merged, docs tree missing, or committed after the merge | Check on the same branch, commit, ask whether to push, merge request, release, remove the worktrees, close |

### Step 2: Normal folders

For the docs home and each code-writing repo the feature changed: with a build the `Repo:` lines, without one the repos in `plan.md`, or without a plan all of them except the global constitution. Skip a repo without a remote.

```bash
git -C "<normal folder>" fetch origin
if [ "$(git -C "<normal folder>" branch --show-current)" = "<base-branch>" ]; then
  git -C "<normal folder>" pull --ff-only --no-rebase --no-autostash origin "<base-branch>"
else
  echo "<base-branch> is not checked out"
fi
```

Not pulled: say why, give the PM `git pull --ff-only --no-rebase --no-autostash origin <base-branch>` for later, and go on. Do not switch the branch, and do not stash, commit or discard anything there.

#### Commits the merge left out

A round of changes that ended with "keep" can lie only on the local branch while the PM merged what was pushed before. For each `Repo:` repo with a `Merged:` line, the docs home too, except one whose next merge request waits (Step 1), run in its normal folder:

`git log --oneline <branch> --not <commit> origin/<base-branch> -- . ':(exclude)docs/behaviour' ':(exclude)docs/constitution'`

- `<commit>` stands in the repo's last `Merged:` line; leave it out when the line has none
- Commits that change only the docs tree or the constitution are not printed: Step 4 takes care of them
- It prints nothing, or an `Answer:` line releases without these commits: go on
- Else tell the PM which commits these are and what they change, before you go on or record anything, and ask, for all repos in one question:
  - **The branch still has to be merged:** the row "Finished, a branch not merged"
  - **It is merged all the same**, as a squash or by hand: append a new `Merged:` line with the newest of these commits, so that no later start asks again
  - **Release without them:** say in the question that the docs tree then describes something the base branch lacks, and in the docs home that a merge request of the docs tree carries these commits too, because it is the same branch. When the PM chooses it, save `Answer: <repo> released without its commits up to <newest of these commits>` in `build.md`

### Step 3: The docs tree

With a build, first bring the module files and the spec in line with it, from "What was not built" on. Without one, do "What the check left open", then go to "Is the docs tree written?".

#### What the check left open

Only without a build, and only while the docs tree is not written yet. `node <plugin>/scripts/spec-check.ts open <feature folder> <docs tree>` prints where the check stands; `<docs tree>` is `docs/behaviour` in the normal folder of the docs home.

- **Never checked** (no `checks/` in the feature folder): offer the check once, and say what it does and that it takes a while. After a yes go on with "The build of a dev team" in [the check](../spec-test/SKILL.md), and come back here after the PM's decision. After a no go on; the last message says that it is unchecked
- **Checked, but only some of it** (`not checked:` is not 0): offer the check once for the rest, in the same way
- **The PM says "checked by hand":** it counts as checked. Ask for no record, and say nothing more about it
- **`not built`, and not overruled:** ` — not built (build)` at the end of its decisions in the module file, and an entry `not done` in the out-of-scope list. Ask nothing about it
- **Every other open point:** all in one message as "What the PM reads" in [the check against the spec](../../references/spec-check.md) says, then wait. Save the answer as "The PM decides" there says. A point without an answer: the docs tree gets the text of the spec
- Testing by hand holds nothing up

A module file changed: generate the spec again, as "Inside the solo build" in [the spec generation](../spec-generate/SKILL.md) says.

#### What was not built

Only when every `Repo:` repo is merged.

- **Tasks:** each task without a `complete` line, begun or never begun, gets its `skipped` line, as "A merged repo" in solo build says; not for a task of a round that is open or ended with `not built`
- **An open round:** each `Written:` line of the round whose task has no `complete` line, or no task yet, is taken back in the file it names, a module file or `out-of-scope.md`, the last one first
  - Put the old text with its mark back in place of the new one, also where the line says `deleted`; delete what the line calls `new`, and a module file with its row in `capability-map.md` that held nothing else
  - The file holds the old text already: leave it
  - An `Answer:` of that round needs nothing more: its `Written:` line covers it
  - Then append `Round <n>: not built`

Then, for every build: "The spec follows the build" in solo build.

#### Is the docs tree written?

Run `node <plugin>/scripts/docs-tree-state.ts <feature folder> <normal folder of the docs home> <ref>`:

- The docs home has a branch that is not merged: `<ref>` is that branch. Without a build that is only a `docs/f<n>-…` branch, left there by a release that was cut off; the branch of a discarded build does not count
- It is merged, or there is no branch: `<ref>` is `origin/<base-branch>`, with `--history` at the end

What it prints:

- `written`: no check
- `not written`, but the branch holds a commit `<feature ID> docs tree` that is not older than the last change of `change.md` and of each file in `constitution/product/`: the check ran already, and other features changed the same behaviours since. It counts as written: do not run it again
- `not written` otherwise: the docs tree is missing or older, or a `missing:` line names an entry, a term, a rejected candidate or an exception of the feature that the branch lacks; run the check
- `double:` two behaviours have the same ID. Keep both names for the message, change neither, go on

#### The check

Run [the docs tree check](../../references/docs-tree-check.md) once, in the docs home, on the feature branch, also when that branch is merged already, or without a build on the `docs/f<n>-…` branch. Once it has committed, or had nothing to commit, go on, also when the state stays `not written`. The release carries out no workflow entry of `Before the push` or an earlier moment, on no branch: the build did it, or the branch holds only the docs tree.

- **The docs home has no such branch:** create it with its worktree, as Step 1 of `using-git-worktrees` says. It starts from `origin/<base-branch>`: `<START_HEAD>` is the commit that `git rev-parse origin/<base-branch>` prints
  - With a build: the name of the feature branch, and a `Docs home:` line in `build.md`
  - With no build: `docs/f<n>-<short name>`, for example `docs/f15-solo-build`, and write no line in `build.md`
- **The change does not fit**, or the check stops: write no `released` line and push nothing; the folder stays in `features/open/`. Show the problems and go on after the PM's answer; without one, `/close-feature` starts again here

### Step 4: Push

Push only after the PM's yes; one yes covers the push and its merge request, and those of "Entries for all products" below: run its command first, so that one question covers both. Force nothing. After a failure, show why.

**A branch is not merged:**

- Docs tree just committed: ask whether to push. It was there already: ask only when a branch has no open merge request or has commits that were not pushed
- An open repo or the docs home has no remote: do not ask; the PM merges by hand
- Commits the merge left out (Step 2) go the same way: ask whether to push; after the yes push that branch too, with a new merge request and its `Merge request:` line
- After the yes, do Option 1 of `finishing-a-development-branch` from its point 3 on, "After the last repo" included: it writes the `Merge request:` lines and `merge request created`. After a failure do not show its menu
- Stop here: name each branch that waits, with its merge request or, when it was not pushed, the push command. The next step: the PM merges them, by merge request or by hand (a repo with `taken` under `locks:` in `pipeline.yaml` only by merge request), then starts `/close-feature` again

**No build, or merged:** what still has to be merged is what the command in "Commits the merge left out" (Step 2) prints in the docs home without its paths, that is without everything from ` -- ` on:

- `<commit>` stands in the last `Merged:` line of the docs home, or without one in its `Docs home:` or `Repo:` line; without a build leave it out
- The `Merged:` line has no commit: leave it out too. The branch had its `<feature ID> docs tree` commit before this run: first ask the PM whether that one is merged
- An `Answer:` line releases the docs home without its commits: put ` -- docs/behaviour docs/constitution` at the end, so that only commits that still have to be merged for the docs tree are printed
- It prints nothing, or there is no branch: nothing to push, go on with Step 5
- Else ask whether to push. After the yes push the branch and create a merge request for it, as "Push and merge request" in `finishing-a-development-branch` says; use one that is open already
- Write no `Merge request:` line and no `merge request created`: a release that starts again would wait for that merge
- After a no, a failure or without a remote: go on with Step 5 all the same

#### Entries for all products

Only when `constitution/global/` in the feature folder holds something and a global constitution is connected: run `write-global`, as "Entries for all products" in [the feature constitution](../../references/feature-constitution.md) says. The release never waits for that merge.

- It prints no `branch:` line: nothing waits there
- It prints one: `git -C <repo folder> log --oneline origin/<branch>..<branch>` tells whether something is not pushed yet. It prints commits, or fails because the branch was never pushed: ask whether to push. After the yes go on with "Push such a branch" there. It prints nothing: only the merge is left
- After a no, a failure, an open question or `remote: none`: go on with Step 5, and name in the message the branch and the command to push it later, `git -C <repo folder> push -u origin <branch>`

### Step 5: Record, clean up, close

1. **Record:** append `<date> released` to `progress.md`, not twice
2. **Out-of-scope list:** add what was not built to `out-of-scope.md` as `not done`, each once, as [the out-of-scope rules](../../references/out-of-scope.md) say; also when `released` stood there already
   - With a build: the behaviours after `missing:` in `build.md` that are still not built, whether their task was skipped or the PM refused an action. A decision that the AI's own call replaced does not count: it was built in another way
   - Without a build: the behaviours the check found not built, as "What the check left open" says
   - Each change in `wanted-changes.md` that was not built, also one that stands there without a `Round` line
3. **Worktrees:** remove them as "Step 6: Cleanup Workspace" in `finishing-a-development-branch` says: one for each `Repo:` and `Docs home:` line, and without a build the one of the docs branch. The local branch stays
   - First, for each `Repo:` line with a `Merged:` line, delete the build's own scratch folder, and only this one: `rm -rf "<worktree path>/.superpowers/sdd/plan"`
   - Files that were never committed are shown and kept, with their worktree, unless the PM says otherwise. Do not wait for the answer: close the feature all the same, and ask in the message (Step 6)
4. **The moment `After the merge`:** carry out its entries, as [workflow entries](../../references/workflow-entries.md) says, also for a feature the devs built
   - A branch of the product still waits for its merge, also one with only the docs tree: carry out none, and name each in the message for the PM to do after that merge
5. **The runs of the check:** `node <plugin>/scripts/spec-check.ts hand-over <feature folder> <workspace> <docs tree>`, with the docs tree of the branch or folder that holds it now
6. **Close:** move the feature folder from `features/open/<ID>/` to `features/closed/<ID>/`, contents unchanged
7. **The test run on the base branch:** for each merged repo whose test run is `taken` or `own` under `test-runs:` in `pipeline.yaml`, run `node <plugin>/scripts/test-run.ts result <workspace> <repo> base`. `released` stays, whatever it prints
   - `failed`: find the cause, as "The cause" in [the test run](../../references/test-run.md) says, and offer the fix in the message
   - `running`: say that it still runs, and that the PM can ask later
   - `passed` with `lock: missing`: run `node <plugin>/scripts/test-run.ts lock on <workspace> <repo>`
8. **What Step 4 pushed for a merge request of the product:** "After a push" in [the test run](../../references/test-run.md)

### Step 6: Message

First look up the constitution check, as "At the release" in [the constitution check](../../references/constitution-check.md) says; nothing waits for it.

In a few lines, by name:

- Which behaviours the docs tree gained, changed or lost, and which constitution entries and terms were added, changed or removed
- Built by devs: that it is unchecked, or which behaviours are, in one line; the gaps that are still with the devs
- Built by devs, and an idea in the feature folder has a line `Waiting test:`: whether that test runs again on the base branch; else that the devs have to switch it on, with its name
- Behaviours with the same ID, by both names: the PM settles it in a later feature
- Commits the feature was released without, by repo and branch, and that the docs tree describes something the base branch lacks
- The workflow entries: which were carried out, which failed with why, and which the PM does after the merge. None: leave it out
- Entries for all products that wait: the global constitution's merge request, or the branch and the command to push it
- Normal folders that were not pulled, with the command
- Where the folder is now, and that the PM commits the changes in the workspace
- The test runs of points 7 and 8 of Step 5, as "What the PM reads" in [the test run](../../references/test-run.md) says
- Worktrees that were kept, with their files and the question
- The notice of the constitution check, when there is one, as it is
- The `not done` entries of the out-of-scope list, numbered, and that the PM can keep some for later, for example with "defer 2 5". It is not a question, and nothing waits for an answer. No such entry: do not mention the list
- The next step, when `node <plugin>/scripts/ideas.ts count <workspace>` prints not `0 ideas`: the choice of what comes next, `/backlog` with "what should I build next?"
- Last, the merge that is left: the branch with its merge request, or the command to push it, or without a remote that the PM merges it by hand

Then stop your turn.

**The PM answers "defer" with numbers:** only in this session, follow "Defer" in [the out-of-scope rules](../../references/out-of-scope.md) for these entries, in the closed folder. It is the only change made to a closed feature. In a later session the PM notes an idea instead.

## Red Flags

- A `released` line while a branch of the build waits for its merge, other than for its docs tree, or while the change does not fit
- A commit on the base branch or in a normal folder

## Verification

- [ ] The release line is in `progress.md` once
- [ ] The docs tree is written, on the base branch or on a branch the message names
- [ ] What was not built stands in the out-of-scope list
- [ ] The constitution check was looked up, also for what came since the feature's plan
- [ ] Each worktree is gone, or its files are in the message
- [ ] The folder is in `features/closed/` with unchanged contents
