# The check of the pipeline's own build

Applies to every build, in both ways of building, once each task is complete or skipped and before the last review. A round of changes does the same for its changed and affected behaviours only.

It shows that the build does what [the list of tests](test-list.md) says. `<feature>` is the feature folder, `<docs tree>` the folder `docs/behaviour` in the worktree of the docs home, `<tests>` the folders or patterns that hold the functional and the performance tests of each repo.

## The check

1. **Start:** `node <plugin>/scripts/check-costs.ts start <workspace> "check in the build" --feature <ID>`. The spec is from before there were lists of tests, so `tests.md` is missing: write it first, as "Step 5: The tests" in [the spec generation](../skills/spec-generate/SKILL.md) says for the solo build
2. **What was not built:** for each test of a behaviour that a skipped task or a refused action left out, `node <plugin>/scripts/tests.ts mark <feature> <test ID> skipped`. It is no gap. A task that was skipped and is built by now: `tests.ts unmark <feature> <test ID>`. An idea in the feature folder names a waiting test: it runs with this feature again
3. **Runnable tests:** start the agent `functional-tester`, one for each repo or for about 40 tests, never the AI that built the code. Its prompt holds the tests, except those marked `gone`, `left out` or `skipped`, those of a criterion alone, and those `overruled` in the feature's `checks/decisions.md`; the worktree; how the product is started; and the full path of `references/test-buckets.md`. No other AI can be started: do it yourself now, as `agents/functional-tester.md` says, and say so in the closing message
   - A repo gets its first test of a bucket with this: its job in GitHub too, as [the buckets of tests](test-buckets.md) say
   - The product can't be started for tests at all: every test gets a verdict, and the closing message says so
4. **Proof on the old product:** `node <plugin>/scripts/spec-check.ts code <repo folder> <commit>`, with the commit of the repo's `Repo:` line, makes a copy of the product before the feature. Put the new and changed functional tests into it, install what the repo needs, and run them there. Performance tests need no proof
   - One that something new works has to fail there. It passes: `functional-tester` makes it again, once; it still passes: delete it, the test gets a verdict
   - One for what must not work may pass there, once it shows the allowed way where that is possible. So may one for something a changed behaviour promised already before
   - Remove the copy. Commit the tests in the worktree, and append `Proof done: <repo>` to `build.md`, in a round of changes `Proof done: <repo>, round <n>`
5. **What is without a result:** `node <plugin>/scripts/tests.ts compare <feature> <docs tree> <tests>…`. The line `without a result:` holds the IDs that need a verdict. `on no list:` names a functional test nobody asked for: its behaviour is gone or its ID is wrong; delete or correct it
   - In a round of changes add `--again "<IDs of the changed and affected behaviours>"`: the IDs under `to judge again:` get a new verdict too, in point 6 with `--all`
6. **Verdicts:** `node <plugin>/scripts/spec-check.ts todo <feature> <docs tree> --only "<these IDs>"`, then "Giving verdicts" in [the check against the spec](spec-check.md), then `save` with the same `--only` and `--state "<repo>, <branch>, <commit>"`
7. **Gaps go back to the build,** up to three rounds:
   - Append `Spec check: round <n> — <k> gaps` to `build.md`
   - Fix the code, test-first, like a task; with a new AI per task, by an implementer that gets the gaps. Commit
   - Run all functional tests and performance tests again. Verdicts are given again only where they can have changed: `git diff --name-only <commit before the round>..HEAD > <file>`, then `todo … --touched <file>` and `save … --touched <file>`. In a round of changes both are `--touched <file> --only "<IDs of the changed and affected behaviours>"`
   - No gap: go on. After the third round, what is still open goes to the PM with the closing message
8. **End:** `compare` prints no `missing:`. `check-costs.ts end` with the gaps that led to a change as `--changed`. Append `Spec check: done — <repo> at <commit>` for each repo. Its last lines, how many a computer ran and how many an AI judged, belong to the closing message

- **A gap that a functional test found** and that is still open after the rounds is saved like a verdict, with `save … --only "<its ID>"`, as `deviation`, `partly` or `not built`, with its four lines: so all open points stand in one place, and the PM can answer them by number. It passes later: save `as expected` for it
- **A performance test that fails** is run once more on its own; the second failure is a gap
- **Cut off:** without the `Proof done:` line of a repo, in a round of changes the one of this round, go on with point 3 for the tests that are not runnable yet, then point 4; else with point 5: it names the tests that have no result yet. Do not repeat a round that has its line

## The build thinks a test is wrong

The spec decides, not the build:

- **The test goes against the spec:** `functional-tester` corrects it; one on the list is corrected as "Step 5: The tests" in [the spec generation](../skills/spec-generate/SKILL.md) says, once the last review has ended
- **It fits the spec:** the code changes
- **The spec does not settle it,** or the test is `(unclear)`: decide, `node <plugin>/scripts/tests.ts mark <feature> <test ID> "decided by the build" "<what comes out>"`, and save a `Ruling:`. This is the expected result until the PM says otherwise; the closing message asks about it, and "The spec follows the build" in [solo build](solo-build.md) takes it into the module file

## The PM decides an open gap

As "The PM decides" in [the check against the spec](spec-check.md) says, with `decide … --own`, and with these differences:

- **No progress line and no next step** from there: go on with Step 1 of `finishing-a-development-branch`
- **The spec is right:** no list for devs. Fix it as in point 7, one more round, then the closing message again
- **The build is right:** a change of the spec without a change of the code. Save it as a `Ruling:` by the PM; "The spec follows the build" takes it into the module file, and the functional test follows the new text
- **"1 is fine", overruled:** take its functional test out of the runs by deleting it, and commit; the feature folder keeps the PM's decision
