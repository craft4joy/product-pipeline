# Docs tree check

Applies to the end of a build before a push, and to `close-feature` at the release. It writes the feature constitution, merges the feature's change into the docs tree, then looks for new constitution entries.

- The caller names the branch. Everything is written in the worktree of that branch: never on the base branch and never in the normal folder
- It runs at most once per push or release. Do not repeat it because `docs-tree-state.ts` still prints `not written`: that can stay so when other features changed the same behaviours
- Do not fetch the base branch, and do not compare with the branches of other features

## Before

1. Run `node <plugin>/scripts/check-node.mjs`. It names a problem, or `node` is not there at all: tell the PM the needed version (Node 24.2 or later), write nothing, stop
2. The module files and the spec are in line with the build, as "The spec follows the build" in [solo-build.md](solo-build.md) says. A feature without a build skips this
3. The branch has no worktree in the docs home: create one as Step 1 of `using-git-worktrees` says. For a branch that exists already, use `git worktree add <path> <branch>`

## The check

1. **Constitution:** run `write` as "Write onto the branch" in [the feature constitution](feature-constitution.md) says, conflicts included. An error: the caller neither pushes nor releases
2. **Merge:** run `node <plugin>/scripts/merge-change.ts <feature folder> <worktree>/docs/behaviour`. It creates a missing docs tree, and puts the tests next to the docs tree, in `docs/behaviour/tests/`, when the feature has a `tests.md`. Never edit the docs tree by hand instead; only the lines `Follows:` and `Exception:` change by hand, where this file says so
   - It ends with "Merged.": go on
   - Its output starts with `The change was not merged:`: go to "When the change does not fit"
   - Any other error: show it to the PM and stop. The caller neither pushes nor releases
3. **Lines before "Merged.":** name each of these behaviours to the PM
   - `kept:` another feature changed the behaviour since, and its text stays. Nothing to do
   - `replaced:` this feature's text replaced another feature's. Compare it with the text before, in `git diff` of the worktree. Carry over in the module file what the other feature added, generate the spec as "Inside the solo build" in `spec-generate` says, and run the merge again. The two contradict each other: ask the PM first
   - `replaced: the test …` the same for a test another feature had added to this behaviour: what it tests still holds: carry it over into the list of tests, with `tests.ts take`, and merge again
   - `not taken: the test …` this feature only affects the behaviour, and its test was written for a text another feature has changed since; the tests of that feature stay. Write the tests of this behaviour again for the text it has now, with `tests.ts due … --again` and `take`, and merge again
   - `renumbered:` another feature had taken the number. Give the functional test with the old ID the new one, in the same commit as the docs tree
4. **Entry lines:** find the lines `Follows:` and `Exception:` in the docs tree that name an entry which is replaced or gone. Two sources name them:
   - **This feature:** the `removed:` lines in its `constitution/product/`. Find each name with `grep -rnF '<name>' <worktree>/docs/behaviour`. The name still stands in the global constitution, or in the feature's `constitution/global/`: the line stays
   - **The global constitution:** `node <plugin>/scripts/constitution-check.ts gone <workspace> <worktree>` prints `renamed: <old>, now <new>: <file>:<line>: <text>` and `gone: <old>: <file>:<line>: <text>`. It fails: name why in the message, and go on without these

   Then, for each line:
   - The new entry still applies: name it; else the line goes. A `renamed:` one always gets its new name
   - The behaviour is in this feature's `change.md`: change it by its module file and "Inside the solo build", with a `Removes:` line for the old one, and merge again
   - Any other behaviour: change only this line in the worktree
     - The new entry is one of the product: add the behaviour to the new entry's `#### Generalises` or `#### Exceptions` in the worktree too, with its line from the old entry, which `git diff <commit the branch started from> -- docs/constitution` still shows
   - A line in `docs/constitution/EXCEPTIONS.md` is the `### ` heading over places in the code: give it the new name, or take it out with its places
5. **Knowledge scan:** read the reasons, added values and `Follows:` lines of the whole docs tree, not only of this feature, and the whole constitution: `node <plugin>/scripts/constitution.ts read <workspace> --feature <feature folder> --product <worktree> --parts all`, and `docs/constitution/REJECTED.md` in the worktree. Open a behaviour's full text only for a candidate you show
   - A candidate generalises two or more similar reasons or added values; they need not match word for word
   - Leave out a candidate that is already an entry, of any level, or is in `REJECTED.md` in the same form
   - Check each candidate against the entries of its level, in every constitution part; show a contradiction with both texts
   - Compare the entries of the product with each other, too. Two that contradict each other: show both texts, and ask which one stays

## When the change does not fit

Nothing was merged: no scan runs, and nothing is committed.

- Fix in the module files what the inputs answer, generate the spec as "Inside the solo build" in `spec-generate` says, and merge again
- Show the PM the rest, each problem with its question, and wait
- Until the change fits, the check is not done, and the caller neither pushes nor releases

## Entry candidates

No candidate and no contradiction: ask nothing and go on.

1. Show each candidate in words: its constitution part, its reach as "The question" in [entries on the spot](entries-on-the-spot.md) says, its statement, and every behaviour it generalises with that behaviour's statement and its reason or added value, never by ID alone
2. Wait for the PM's next message, then go on, also when it leaves candidates open. An unanswered candidate holds nothing up: it is not saved and can come up again at the next check
3. Save the answers first into the feature folder, as "Save" in [the feature constitution](feature-constitution.md) says, then run `write` again as in point 1 of "The check":
   - Confirmed or reworded: the entry as [the constitution format](constitution-format.md) says, for this product with the behaviours under `#### Generalises`, for all products without. Then, in the worktree, a `Follows:` line in each behaviour it generalises
   - Rejected: a line with its statement and the date in `constitution/product/REJECTED.md`
   - Two entries contradicted each other: a `removed:` line for the one that goes, and "Entry lines" above holds for it too

No entry is written without the PM's confirmation.

## Commit and message

1. Commit in the worktree. `<paths>` are only `docs/behaviour` and `docs/constitution`, and a functional test that got another ID, each by name, without one that does not exist. Nothing staged means no commit:

   ```bash
   git add -- <paths>
   git diff --cached --quiet -- <paths> || git commit -m "<feature ID> docs tree" -- <paths>
   ```

2. Tell the PM in a few lines, [by name](refer-by-name.md):
   - which behaviours were added, changed and removed
   - which constitution entries and terms were added, changed and removed, from the lines of `write`
   - the behaviours whose `Follows:` or `Exception:` line changed, because their entry was replaced, renamed or removed; places in the code whose exception changed for the same reason
