# Docs tree and rules check

Applies to the end of a build before a push, and to `close-feature` at the release. It merges a feature's change into the docs tree, then looks for new rules.

- The caller names the branch. Everything is written in the worktree of that branch: never on the base branch and never in the normal folder, from which only the glossary's uncommitted changes are taken
- It runs at most once per push or release. Do not repeat it because `docs-tree-state.ts` still prints `not written`: that can stay so when other features changed the same behaviours
- Do not fetch the base branch, and do not compare with the branches of other features

## Before

1. Run `node <plugin>/scripts/check-node.mjs`. It names a problem, or `node` is not there at all: tell the PM the needed version (Node 24.2 or later), write nothing, stop
2. The module files and the spec are in line with the build, as "The spec follows the build" in [solo-build.md](solo-build.md) says. A feature without a build skips this
3. The branch has no worktree in the docs home: create one as Step 1 of `using-git-worktrees` says. For a branch that exists already, use `git worktree add <path> <branch>`

## The check

1. **Merge:** run `node <plugin>/scripts/merge-change.ts <feature folder> <worktree>/docs/behaviour`. It creates a missing docs tree. Never edit the docs tree by hand instead
   - It ends with "Merged.": go on
   - Its output starts with `The change was not merged:`: go to "When the change does not fit"
   - Any other error: show it to the PM and stop. The caller neither pushes nor releases
2. **Lines before "Merged.":** name each of these behaviours to the PM
   - `kept:` another feature changed the behaviour since, and its text stays. Nothing to do
   - `replaced:` this feature's text replaced another feature's. Compare it with the text before, in `git diff` of the worktree. Carry over in the module file what the other feature added, generate the spec as "Inside the solo build" in `spec-generate` says, and run the merge again. The two contradict each other: ask the PM first
3. **Knowledge scan:** read the reasons, added values and `Follows:` lines of the whole docs tree, not only of this feature, and the rules in `docs/rules/` with `docs/rules/REJECTED.md`. Open a behaviour's full text only for a candidate you show
   - A candidate generalises two or more similar reasons or added values; they need not match word for word
   - Leave out a candidate that is already a rule, or is in `REJECTED.md` in the same form
   - Check each candidate against the rules; show a contradiction with both rules in words

## When the change does not fit

Nothing was merged: no scan runs, and the glossary stays as it is.

- Fix in the module files what the inputs answer, generate the spec as "Inside the solo build" in `spec-generate` says, and merge again
- Show the PM the rest, each problem with its question, and wait
- Until the change fits, the check is not done, and the caller neither pushes nor releases

## Rule candidates

No candidate: ask nothing and go on.

1. Show each candidate in words: its statement, and every behaviour it generalises with that behaviour's statement and its reason or added value, never by ID alone
2. Wait for the PM's next message, then go on, also when it leaves candidates open. An unanswered candidate holds nothing up: it is not saved and can come up again at the next check
3. Write the answers in the worktree:
   - Confirmed or reworded: the rule in `docs/rules/`, as [the rules format](rules-format.md) says, and a `Follows:` line in each behaviour it generalises
   - Rejected: a line with its statement and the date in `REJECTED.md`

No rule is written without the PM's confirmation.

## Commit and message

1. Run `node <plugin>/scripts/move-glossary.ts copy <normal folder> <worktree>`, with the docs home's normal folder
   - `copied`, or `nothing to move`: go on
   - `conflict:` carry over everything in the printed diff into the worktree's glossary by hand: write added and changed terms, delete removed terms, and make the changes outside the terms. `clear` does not notice when a change outside a term is missing, and it would be lost. Then go on; do not run `copy` again. Only the wording differs and the PM's is not clearly the newer one: ask the PM
   - Anything else: tell the PM why the terms stay in the normal folder, and go on without them
2. Commit in the worktree. `<paths>` are only `docs/behaviour`, `docs/rules` and `docs/GLOSSARY.md`, each by name, without one that does not exist. Nothing staged means no commit:

   ```bash
   git add -- <paths>
   git diff --cached --quiet -- <paths> || git commit -m "<feature ID> docs tree" -- <paths>
   ```

3. When changes were copied or carried over by hand, run `node <plugin>/scripts/move-glossary.ts clear <normal folder> <worktree>`
   - `cleared`: the terms are now only on the branch; the printed path is a backup
   - Anything else: the change stays in the normal folder. Tell the PM why and go on
4. `copy` or `clear` names a leftover in `docs/.move-glossary-*`: show the PM the message with its path
5. Tell the PM in a few lines, [by name](refer-by-name.md): which behaviours were added, changed and removed, and which rules are new
