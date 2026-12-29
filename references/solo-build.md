# Solo build

Applies to `subagent-driven-development` and `executing-plans`; `using-git-worktrees` and `finishing-a-development-branch` keep the build file as it says.

## Start

In this order, before any worktree, branch or commit:

1. **Already merged:**
   - The PM says at the start that a branch is merged: write its `Merged:` line first
   - The last line of `progress.md` is `released`, or `build.md` has `Repo:` lines and each of these repos has a `Merged:` line. Make up for a missing progress line: `merge request created`, when the last line is `build done` and each of these repos has a `Merge request:` line. Then say so, name `/close-feature`, stop
   - `merge request created` with an open repo ("A merged repo"): go on
2. **No plan:** there is no `plan.md` in the feature folder. Say so, name `/writing-plans`, stop
3. **The way to build:** with a `build.md`, the last `Way:` line counts; load the other skill when it names that one. Without one: the way the PM named, or the skill the PM started. A plan approved without a way: the recommended one, and say so. Else ask. Starting the build is the PM's approval of the plan. Do not compare the version of the spec
4. **Commits:** the workspace's instructions say that the AI never commits or pushes on its own. Say so, name `/setup`, stop
5. **Repos:** a repo named in the plan is not in `pipeline.yaml`, its folder is missing, or its role is not code-writing. Say so, stop. `node <plugin>/skills/setup/scripts/repos.mjs list <workspace>` prints role and folder of each, also of one outside the workspace
6. **Auto mode:** when auto mode is visibly off, ask the PM to switch it on, and wait. When you cannot tell, ask, and take the PM's word. The approval and the way still hold afterwards
7. **Saved question:** `build.md` has a `Stop:` without an `Answer:`. Show the question and wait. After a no, go on without the action and record that as a `Ruling:`
8. **Open round of changes:** the last `Round <n>:` line in `wanted-changes.md` is neither `built` nor `not built`. Once the worktrees are there (below), the round goes on where it stopped, as [changes after the build](changes-after-the-build.md) says; a wish from a build that has not ended still waits for the choices

When all checks pass and there is no `build.md`: create it with the `# SDD ledger` line and the `Way:` line. Then create the worktrees, or restore them, with `using-git-worktrees`.

### The feature constitution

After the first test run and before the first task, when the docs home has a `Repo:` line: run `write` in its worktree, as "Write onto the branch" in [the feature constitution](feature-constitution.md) says, conflicts included. Then commit there, unless the worktree has no `docs/constitution` and had none before:

```bash
git add -- docs/constitution
git diff --cached --quiet -- docs/constitution || git commit -m "<feature ID> constitution" -- docs/constitution
```

- A build in which a task has a `started` line keeps the entries it started with, also after a restart: do not run it again. A round of changes runs it once more, before its first task
- Without a `Repo:` line for the docs home, the docs tree check writes them
- Entries for all products go to the global constitution with the push

### What the build follows

After a restart, once a task of the build has a `started` line, use the file that is there; in a round of changes only the round's own tasks count. Else save the constitution, in the plan's workspace (the folder that the skill's `sdd-workspace` prints), and read the whole file:

`node <plugin>/scripts/constitution.ts read <workspace> --feature <feature folder> --product <worktree> --parts core-principles,interaction-principles,glossary,design-system,coding-standards,workflow > <plan's workspace>/constitution.md`

- `<worktree>` is the one of the docs home; it has none: leave `--product` out
- Append the agreed exceptions, where these files exist: `docs/constitution/EXCEPTIONS.md` of that worktree, or else of the docs home's normal folder, and `constitution/product/EXCEPTIONS.md` of the feature folder
- Something stands under `# Changed below you`: settle it with the PM now, before the first task, as [the domain rules](domain.md) say. The PM drops an entry: start again at "The feature constitution"
- The build follows this file until its last review has ended, also after a restart; a round of changes saves it anew. It got lost: save it again, leave what stands under `# Changed below you` for the choices, and pass over each entry that an `Entry waits: compare` line names after the last `Entry waits: done`
- With a new AI per task, name it by its full path to every subagent that writes, fixes or reviews. The file is empty: name it to none
- The plan says something else than an entry: the entry counts
- No coding standards or no design system: say nothing about it

### Before the first task

Carry out the entries for the moment `Before the first task`, as [workflow entries](workflow-entries.md) says; "Not twice" there says when a restart passes over them. The first task comes after them.

## During the build

- The spec and the module files stay unchanged until the last review has ended. The one exception: the feature is from before there were lists of tests, and its list is written now; what its findings settle changes them, too
- From the first task to the end of the last review, only the four reasons to stop named in your skill count. A skill loaded on the way that says "ask" or "stop" for anything else means: decide, and record it. This also holds for a task where a test makes no sense
- Test failures the PM accepted at the first test run, saved as a `Ruling:`, do not count against a task or a fix pass, only at the last test run; every other failure counts. Where a task's test command would run into one, record the task with a test command that covers the task and leaves them out, and a `Ruling:` with that command. With a new AI per task, name them in every dispatch that runs tests
- Before you stop, save the `Stop:` line; save the `Answer:` when it comes. After a no, go on without the action and record that as a `Ruling:`
- The PM names a change while the build runs: write it into `wanted-changes.md` in the feature folder, and take it up when the choices come ("A wish while something is built" in `changes-after-the-build.md`)
- The PM says something general about the product: ask nothing about it before the choices. The PM asks for an entry: show it and save it after the yes, while the build goes on. For both, follow "While a build or a round of changes runs" in [entries on the spot](entries-on-the-spot.md)
- Between equally good answers, take the one that is easiest to reverse
- Saving in the feature folder, commits on the feature branch and installing what a repo needs are not effects outside the worktree
- Each task runs in the worktree of its repo. Commit without asking, only there and on the feature branch. Each commit is preceded by the entries for the moment `Before every commit`, as [workflow entries](workflow-entries.md) says; with a new AI per task, name them in every dispatch that commits. The first and the last test run and the commits happen in every repo; the last review covers all of them

## Tests

- **Before a task's code is written:** create, change and delete the tests that the changed behaviour needs, and no others. The PM hears nothing about it
- **A test fails after its code was written:** find the cause first. The code is wrong: correct the code. The spec decides: only when the test itself is wrong, change it, and save that as a `Ruling:` with why it was wrong; a functional test is the exception below. Never make a test pass by making it check nothing
- With a new AI per task, the implementer reports each test it changed that way, and you write the `Ruling:`
- **Tests outside the buckets:** a repo's tests are not sorted yet: do "A repo with tests from before" in [the buckets of tests](test-buckets.md) before the first task, commit it on its own, and append `Tests sorted: <repo>` to `build.md`. A new test goes straight into its bucket
- **A functional test** belongs to a test on the list and not to the builder: "The build thinks a test is wrong" in [the check of the build](build-check.md) says who may change it
- For a run that fails in GitHub after the push, "A test that has to change" in [the fix of a failed run](test-run-fix.md) counts instead

In a repo whose test run is `taken` or `own` under `test-runs:` in `pipeline.yaml`:

- **A test can't run in GitHub:** a new test, or one you change, needs something only the PM's computer has. Leave it out as "Left out" in [the test run](../skills/setup/test-run.md) says; with `own` there is no line in a workflow file to add. Append `Left out: <repo> <test> — <why>` to `build.md`. The PM's choice "push" is the agreement
- **The test run is not there yet:** it is `taken`, the branch holds tests, and neither the branch nor `origin/<base branch>` has `.github/workflows/product-pipeline-tests.yml`. No open merge request brings it either. Before the last test run of the build, add it on the feature branch as "Bring it" in [the test run](../skills/setup/test-run.md) says for a build, and name it in the closing message

## A task's start

Before a task's first step, append `Task <N>: started — <repo> at <commit>` with the HEAD of its repo, unless it has such a line after its last `skipped` one. That commit is the task's BASE, also after a restart.

- A begun task has a `started` line and no later `complete` or `skipped` line. End it, finished or skipped, before another task starts
- A task that commits nothing, such as one that only checks the entries on the branch, has no diff to review: complete it on its check alone
- After a restart in the middle of a task, first look at `git log <BASE>..HEAD` and `git status` in its repo, and go on from there
- After a restart: first the begun task, then the tasks never begun, then the skipped ones again. A skipped task comes before those that depend on it
- Later `Ruling:` lines of the PM name every behaviour after a skipped task's `missing:` as built: do not try the task again
- The last `Round <n>:` line in `wanted-changes.md` is `tasks <first>–<last>`: only these tasks count, also for the scan of the plan. An earlier skipped task waits until the round is over

## The design system in the code

Everything the user sees follows the design system: its tokens in place of fixed values, its components, its voice and tone.

Before the first task that changes something the user sees, run `node <plugin>/scripts/constitution.ts design <workspace> --to <plan's workspace>/design-system --feature <feature folder> --product <worktree>`, with `--product` as above. The folder then holds the design system that counts, with a `tokens.css` made from its tokens, and the command prints `design-system: <checksum>`. It prints `none`: there is no design system; mention nothing.

- What the code needs of it, such as CSS, tokens and fonts, the build makes from this folder, as files in the product's code. Each carries within its first five lines the mark `product-pipeline design system: <checksum>`, written so that it changes nothing in the code; the constitution check finds outdated files by it. A file that cannot hold it, such as a font, goes without
- Never change such a file by hand: make it anew from the folder. The task needs one that carries another checksum: make that one anew, too
- Something is missing, such as a component: build it from the existing tokens, and append a `Suggestion:` line to `build.md`. It is no entry; the closing message names it
- With a new AI per task, name the folder and the checksum to each implementer whose task changes something the user sees, together with these points

## Against an entry

A task can't be done without going against a constitution entry: decide, do what the task needs, and append two lines to `build.md`, the `Ruling:` and an `Against:` line for each place. It is no reason to stop: the PM agrees or wants a change before the push, or before the branch is kept.

- A place that still goes against an entry when a review has ended, parked or left after the fix pass, gets the same two lines
- An agreed exception gets none
- With a new AI per task, every dispatch asks for these places in the report: the entry, `<file>:<line>` and why

## A skipped task

It leaves no half-built work. In the worktree of its repo, with BASE from its `started` line, commit what is there and undo the task's commits:

```bash
git add -- <FILES>
git diff --cached --quiet || git commit -m "Task <N>: attempt, not finished" || git stash push -m "Task <N>, unfinished attempt"
[ "$(git rev-parse HEAD)" = "<BASE>" ] || git revert --no-edit <BASE>..HEAD
```

- `<FILES>`: by name, each changed or new file of the task that `git status --porcelain -uall` shows as not yet staged. Never `git add -A`: leave alone what the task did not make, such as the empty read-only placeholders of a sandboxed shell
- The attempt stays readable in the history. No reset, no discard
- The repo's commit hooks count: never go around them. When one refuses the commit, the stash holds the work instead, and the `skipped` line names it with what was tried: `stash "Task <N>, unfinished attempt"`. Nowhere else does the build stash
- The revert stops on a commit that changes nothing: `git revert --skip`
- `git status --porcelain` shows nothing of the task afterwards. If it does, name that file too and run the commands again; what still stays gets a `Ruling:` with its name, and no later commit takes it in. Then write the `skipped` line
- A task without a `started` line was never begun: there is nothing to undo

## The check against the spec

Once every task is complete or skipped, and before the last review: do [the check of the build](build-check.md). It is not finished while a repo of the plan lacks its `Spec check: done` line, or has a task completed after it.

- `tests.md` in the feature folder says what each behaviour has to do and must not do. Read it with the spec before the first task; with a new AI per task, each implementer gets the full paths of `spec.md` and `tests.md`, with the IDs of the behaviours its task builds
- In a repo without a commit of the build there is nothing to check. No repo has one, for example because the feature only makes an entry for all products: the tests of the acceptance criteria get their verdict all the same, from the feature folder, and the line names the docs home

## The last review

- Once its one fix pass has ended, or it found nothing to fix, append `Final review: done — <repo> at <commit>`, one for each repo of the plan, with the repo's HEAD
- The fix pass changed code: `git diff --name-only <commit before it>..HEAD > <file>`, run the functional tests, and give the verdicts of `spec-check.ts todo <feature folder> <docs tree> --touched <file>` again, `save` with the same `--touched`. In a round of changes add `--only "<IDs of the changed and affected behaviours>"` to both. A gap found now goes to the PM with the closing message; there is no further round
- A repo with such a line is not reviewed again
- No repo has a commit to review: there is no last review and no such line; go on with the choices
- A task of that repo got its `complete` line after it: the review covers only the commits since the commit in the repo's last such line, again with one fix pass, and a new line is written

## The spec follows the build

Bring the module files in line with `build.md` before each docs tree check ([the check](docs-tree-check.md)), before a round of changes is checked, and at the release. The choice "keep" does not run it. From the `yes` line of a round until its `built` line it does not run either: the module files are ahead of the build then. Only the release can come in between, and it first takes out what the round did not build.

1. **Decisions of the build:** each decision that changes what a person using the product sees, can do or is refused goes into the fitting module file as a decision of its own: `- <what was decided> — AI's call (build)`, without a reason. When no module fits, write a new module file and add its row to `capability-map.md`. Technical decisions stay in `build.md` only
   - A test marked `(decided by the build)` holds such a decision, too
   - It answers an open question of a module file: take that one out, and end the decision with ` — AI's call (build), on the question "<its text>"`
2. **What was not built:** each decision and acceptance criterion whose behaviour is missing gets ` — not built (build)` at its end; its text stays. The same goes for one that an AI's call replaces: never overwrite the PM's text with an AI's call
3. **The PM's own:** a decision the PM made in place of the AI's stands as the PM's decision, without a mark, and replaces the older one. When the PM only wants what the module file says already, write nothing new
4. **Old marks:** `build.md` no longer supports a mark of an earlier choice, because the task is complete now, or a later `Ruling:` replaced the decision or names the behaviour as built:
   - The mark is `AI's call (build)`: delete the decision, put the question it names back under the open questions, and take the `not built (build)` mark off the one it replaced
   - The mark is `not built (build)`, and the behaviour is built now: take the mark off

When a module file changed, or the spec does not show these changes yet, generate the spec as "Inside the solo build" in `spec-generate` says. It brings up an open question of a module file, or a problem only the PM can solve: ask, and go on only after the answer. What only the test engineer finds is not asked, as that section says. Nothing changed: the spec keeps its version.

## A merged repo

A repo is open when it has a `Repo:` line in `build.md` and no `Merged:` line. The build neither looks up nor asks whether a branch is merged: it goes by what the PM has said. When the PM says so, append the `Merged:` line.

- A repo whose merge request is still open can be changed further, in the same worktree and on the same branch
- In a merged repo nothing more is built and nothing is undone: its skipped tasks stay skipped, and so do the tasks that depend on them, also in other repos
- Before the rules in "A task's start": each task of a merged repo without a `complete` line, begun or not, and each unfinished task that depends on one, gets a `skipped` line with `missing: <behaviours>`, unless it has one. None of them is tried again
- Its worktree is not needed and not restored, and no tests and no review run there
- The other repos go on as usual
- Every repo is merged: a wanted change is a new feature

## The build file

`build.md` in the feature folder. Append only, and save each line at once. The later line counts: a `complete` line replaces an earlier `skipped` one of its task, and a `Ruling:` that names another one, or a missing behaviour, replaces it. Every `Ruling:` also ends with what it costs if it is wrong, where a skill's format leaves that out; after an action the PM refused it also names `missing: <behaviours>`, which replaces nothing. The formats, next to those the skills name:

- `# SDD ledger — plan: <plan file path>`
- `Way: subagent-driven-development` or `Way: executing-plans`
- `Repo: <name> — branch <branch> — worktree <path> — from <base branch> at <commit>`
- `Docs home: <name> — branch <branch> — worktree <path> — from <base branch> at <commit>`
- `First test run: <name> — passed`, or `— failed, the PM goes on`, or `— no tests`; one per repo
- `Task <N>: started — <repo> at <commit>`
- `Tests sorted: <repo>`
- `Spec check: round <n> — <k> gaps`
- `Proof done: <repo>`, in a round of changes with `, round <n>`
- `Spec check: done — <repo> at <commit>`
- `Final review: done — <repo> at <commit>`
- `Task <N>: skipped — <what was tried, and why it failed> — missing: <behaviours of the spec>`
- `Ruling: <the PM's decision> — by the PM, instead of: <the decision it replaces, or the missing behaviour it builds>`
- `Merged: <repo> — the PM said so — at <commit>`, with the last pushed state of the branch, or its tip when it was never pushed: `git rev-parse -q --verify origin/<branch> || git rev-parse <branch>`. The last `Merged:` line of a repo counts. The older forms without a commit, `Merged: <repo> — into …` and `Merged: <repo> — the PM said so`, still count as merged
- `Merge request: <repo> — <url>`
- `Workflow: <entry name> — <moment> — done`, or `— failed: <why>`
- `Against: <entry name> — <repo> <place> — <why>`; later `Against settled: <entry name> — exception`, or `— change`, once every place of that entry named before it is settled
- `Left out: <repo> <test> — <why>`, for a new or changed test that does not run in GitHub
- `Suggestion: <name> — <repo> <place> — <what was built>`
- `Entry waits: ask — "<the PM's words>"`, `Entry waits: compare — <entry name>`, and `Entry waits: done` once the lines before it were taken up with the choices
- `Stop: <reason> — <question to the PM>`
- `Answer: <the PM's answer>`

A docs home the build did not change gets a `Docs home:` line and never a `Repo:` line, also when its worktree was made only for the docs tree check: no tests and no review run there.
