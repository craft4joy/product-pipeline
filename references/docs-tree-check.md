# Docs tree and rules check

Applies to the end of a build before a push, and to `close-feature` at the release. It writes the feature's terms and rules, merges its change into the docs tree, then looks for new rules.

- The caller names the branch. Everything is written in the worktree of that branch: never on the base branch and never in the normal folder
- It runs at most once per push or release. Do not repeat it because `docs-tree-state.ts` still prints `not written`: that can stay so when other features changed the same behaviours
- Do not fetch the base branch, and do not compare with the branches of other features

## Before

1. Run `node <plugin>/scripts/check-node.mjs`. It names a problem, or `node` is not there at all: tell the PM the needed version (Node 24.2 or later), write nothing, stop
2. The module files and the spec are in line with the build, as "The spec follows the build" in [solo-build.md](solo-build.md) says. A feature without a build skips this
3. The branch has no worktree in the docs home: create one as Step 1 of `using-git-worktrees` says. For a branch that exists already, use `git worktree add <path> <branch>`

## The check

1. **Terms and rules:** run `write` as "Write onto the branch" in [a feature's own terms and rules](feature-knowledge.md) says, conflicts included. An error: the caller neither pushes nor releases
2. **Merge:** run `node <plugin>/scripts/merge-change.ts <feature folder> <worktree>/docs/behaviour`. It creates a missing docs tree. Never edit the docs tree by hand instead; only the lines `Follows:` and `Exception:` change by hand, where this file says so
   - It ends with "Merged.": go on
   - Its output starts with `The change was not merged:`: go to "When the change does not fit"
   - Any other error: show it to the PM and stop. The caller neither pushes nor releases
3. **Lines before "Merged.":** name each of these behaviours to the PM
   - `kept:` another feature changed the behaviour since, and its text stays. Nothing to do
   - `replaced:` this feature's text replaced another feature's. Compare it with the text before, in `git diff` of the worktree. Carry over in the module file what the other feature added, generate the spec as "Inside the solo build" in `spec-generate` says, and run the merge again. The two contradict each other: ask the PM first
4. **Rule lines:** the feature's `rules/` marks a rule with `Removed.` or `Replaced by:`. Find the behaviours that still name it with `grep -rnF "<its name>" <worktree>/docs/behaviour`, in the lines `Follows:` and `Exception:`
   - The new rule still applies: name it; else the line goes
   - The behaviour is in this feature's `change.md`: change it by its module file and "Inside the solo build", with a `Removes:` line for the old one, and merge again
   - Any other behaviour: change only this line in the worktree
   - The new rule still applies to such a behaviour: add it to the new rule's `## Generalises` or `## Exceptions` in the worktree too, with its line from the old rule, which the deleted file in `git diff` still shows
5. **Knowledge scan:** read the reasons, added values and `Follows:` lines of the whole docs tree, not only of this feature, and the rules in `docs/rules/` with `docs/rules/REJECTED.md`. Open a behaviour's full text only for a candidate you show
   - A candidate generalises two or more similar reasons or added values; they need not match word for word
   - Leave out a candidate that is already a rule, or is in `REJECTED.md` in the same form
   - Check each candidate against the rules; show a contradiction with both rules in words
   - Compare the rules with each other, too. Two that contradict each other: show both in words, and ask which one stays

## When the change does not fit

Nothing was merged: no scan runs, and nothing is committed.

- Fix in the module files what the inputs answer, generate the spec as "Inside the solo build" in `spec-generate` says, and merge again
- Show the PM the rest, each problem with its question, and wait
- Until the change fits, the check is not done, and the caller neither pushes nor releases

## Rule candidates

No candidate and no contradiction: ask nothing and go on.

1. Show each candidate in words: its statement, and every behaviour it generalises with that behaviour's statement and its reason or added value, never by ID alone
2. Wait for the PM's next message, then go on, also when it leaves candidates open. An unanswered candidate holds nothing up: it is not saved and can come up again at the next check
3. Write the answers in the worktree:
   - Confirmed or reworded: the rule in `docs/rules/`, as [the rules format](rules-format.md) says, and a `Follows:` line in each behaviour it generalises
   - Rejected: a line with its statement and the date in `REJECTED.md`
   - Two rules contradicted each other: the one that goes loses its file, and "Rule lines" above holds for it too
   - The answer is about a rule that the feature folder holds: change it there, and run `write` again

No rule is written without the PM's confirmation.

## Commit and message

1. Commit in the worktree. `<paths>` are only `docs/behaviour`, `docs/rules` and `docs/GLOSSARY.md`, each by name, without one that does not exist. Nothing staged means no commit:

   ```bash
   git add -- <paths>
   git diff --cached --quiet -- <paths> || git commit -m "<feature ID> docs tree" -- <paths>
   ```

2. Tell the PM in a few lines, [by name](refer-by-name.md):
   - which behaviours were added, changed and removed
   - which rules and terms were added, changed and removed, from the lines of `write` and from the scan
   - the behaviours whose `Follows:` or `Exception:` line changed, because their rule was replaced or removed
