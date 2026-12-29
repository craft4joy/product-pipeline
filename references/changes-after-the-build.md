# Changes after the build

Applies to every change the PM wants after a build, whatever the reason: into the spec first, then a round of changes in the build, then the choices again. The named skills do the work; what differs in a round stands there, under "In a round of changes" or "Inside the solo build".

The fix of a failed run in GitHub or of a conflict with the base branch decides nothing about the product and is no such change: it goes as [the fix of a failed run](test-run-fix.md) says. A solution that changes what the product does comes back here.

## The steps

1. **Write down:** save every wanted change in `wanted-changes.md` in the feature folder, before anything else, in a new round with `Round <n>: open`. Further ones the PM names before the yes join that round. The build has not ended, or a round has its yes already: see "A wish while something is built" instead
2. **A feature of its own?** Say so, suggest opening one, and wait for the PM's decision. Save it as a `Settled:` line
   - It needs code changed in a repo with a `Merged:` line in `build.md`: always a new feature. A repo that is still open can still get a round
   - The PM wants it here all the same: go on, as a large change
   - Nothing else is left in the round: `Round <n>: not built`, then show the choices again; with every repo merged, name `/close-feature` instead
3. **Check:** first "Start" in [solo build](solo-build.md), unless this session has done it, then "The spec follows the build" there
   - Compare the changes with the spec, the module files, the docs tree and the constitution. Read the last two in the feature's worktree in the docs home, restored when only its branch is left; without a branch, in the normal folder. The command that reads the constitution, with `--product <worktree>` and `--feature`, also takes from the feature folder what is not on the branch yet
   - Look for contradictions, gaps and side effects on other behaviours
4. **Ask:** sort what these do not answer as [the four kinds](four-kinds.md) say, and ask only the questions, in a module session, as `spec-driven-development`, "In a round of changes", says. Ask now also what generating the spec or the docs tree would bring up, and for auto mode when it is off
5. **One yes:** say in a few lines what changes and which behaviours it touches, list the calls that matter most, and ask. After the yes: `Round <n>: yes`
   - Before it, only the build's own decisions reach the module files and the spec; the plan and the code stay as they are
   - A no changes nothing: the round stays open, and the choices come again ("Present Options" in `finishing-a-development-branch`)
   - The PM then chooses push or keep: first append `Round <n>: not built`, also for a wish that waited. It is all that "keep" writes for the round: no module file and no spec changes
6. **Module files and spec:** put each change of behaviour and each `Settled:` point about behaviour into its module file. For each, first append the `Written:` line, then change the file. Then `spec-generate`, "Inside the solo build", and `Round <n>: spec, version <n>`. No change of behaviour: both stay as they are, without these lines
   - The list of tests is written with this spec. A finding of the `test-engineer` stops nothing: its test stays `(unclear)`, the build decides it, and the message at the end names it
   - What the round builds must reach the spec now: this step takes off the mark `not built (build)` of each such decision and acceptance criterion, also when its text stays the same
   - It deletes an `AI's call (build)` decision that the PM replaced
   - What the round leaves out or takes back changes [the out-of-scope list](out-of-scope.md) now, with a line of its own: `Written: out-of-scope.md — "<new entry>", or: deleted — instead of: "<old entry>", or: new`
   - An idea the PM named for this round moves into the feature folder now, with `take`, as "Ideas" in [which feature](which-feature.md) says. An idea of a round that is not started stays in the idea backlog
   - Each of these gets a `Written:` line of its own, with the old text with its mark after `instead of:`, so that the release can put it back
7. **Tasks:** `writing-plans` adds them to the plan and writes the `tasks` line
8. **Build:** with the skill of the last `Way:` line, only the round's tasks, in the same worktree and on the same branch
   - `using-git-worktrees` first: it says what a repo needs that gets its first task
   - Then "The feature constitution" to "Before the first task" in [solo build](solo-build.md), before the round's first task
   - The workflow entries of its moments are carried out again, as "Not twice" in [workflow entries](workflow-entries.md) says
   - The `complete` line of a task that replaces a decision in `build.md`, or builds a missing behaviour, is followed by `Ruling: … — by the PM, instead of: …`
   - Once the tasks are built, only the tests of the changed and affected behaviours are checked, as [the check of the build](build-check.md) says
   - Then one review of the new commits with one fix pass
9. **The choices again:** `finishing-a-development-branch` from Step 1. When all tests pass, append `Round <n>: built`, then `build done`
   - Changes that waited during the round: append `Round <n+1>: open` together with `built`
   - In place of the closing message, a short one on this round: what changed, what the build decided itself, what is missing, and each `Left out:` line of the round: which test no longer runs in GitHub, and why. Then the choices

## A question after the yes

- In steps 6 and 7: save it as `Stop:` in `build.md`, ask, save the `Answer:`, go on
- After an answer about behaviour, repeat step 6 for it: module file, spec and a new `spec, version <n>` line, before you go on. Bring tasks already in the plan for this round in line with it
- While tasks are built, only the four reasons stop
- Between the yes and the choices nothing is asked about entries: see "While a build or a round of changes runs" in [entries on the spot](entries-on-the-spot.md)

## A wish while something is built

The build has ended when the last line of `progress.md` is `build done` or `merge request created`, and no task is being built. Until then, and after the yes of a round, a new change waits for the choices.

- No round has its yes: save it as in step 1, with `Round <n>: open`, and leave the steps after it for the choices; a running build goes on. A restart that finds this line and a build that has not ended goes on with the build; the change waits
- Round `<n>` has its yes: save it under `## Round <n+1>`, with no `Round` line yet, so that the last line still belongs to the round being built

## Cut off

Go on after the last `Round <n>:` line:

- `open`, and the build has ended: step 2
- `yes`: step 6; a `Written:` line shows what is done, once the module file holds it
- `yes` or `spec`, and an `Answer:` about behaviour that no module file holds yet, or a `Written:` line after the last `spec` line: do step 6 first, for that answer
- `spec`: step 7; tasks already under `## Round <n>` in the plan stay
- `tasks`: step 8, with the tasks that have no `complete` line

Ask nothing that a `Settled:`, `Answer:` or `yes` line answers.

## The file

Append only; the last `Round <n>:` line counts. A round is over with `built` or `not built`: the PM did not start it, it became a new feature, or the release took the rest out.

```md
# Wanted changes

## Round 1
- <the change, in the PM's words>
- Settled: <question or decision> — <the PM's answer>
- Written: <module file> — "<new decision>", or: deleted — instead of: "<old decision>", or: new
Round 1: open
Round 1: yes
Round 1: spec, version <n>
Round 1: tasks <first>–<last>
Round 1: built
```
