# Tests for existing behaviours

Applies when the PM asks for the missing tests of released behaviours, or wants the existing ones checked again. It needs no feature, starts only for the PM's words, and writes no progress line.

The tests lie next to the docs tree, in the form of [the list of tests](test-list.md). `<docs tree>` is the folder `docs/behaviour` in the worktree of the docs home once there is one, before that in its normal folder; `<tests>` are the folders or patterns that hold the functional and performance tests of each repo.

## Before anything is made

1. `node <plugin>/scripts/tests.ts count <docs tree> [<capability>…]`, with the capabilities the PM named, or without one for all
   - No docs tree: say that the onboarding comes first, name `/onboard-docs`. Stop
   - A capability isn't there: the command names what there is; pass that on, and stop
   - No behaviour is without tests: say so, and stop
2. Say how many behaviours it is about, that it takes long and costs a lot, and wait for one yes. It is also the yes to reading the code
3. In the docs home, and in each code repo with the role code-writing: a worktree on the branch `product-pipeline/missing-tests` from the newest state of the base branch, as `product-pipeline:using-git-worktrees` says. The branch is there already and not merged: go on with it, `count` then shows what is left. It is merged: a new one, with `-2` at its end
4. A repo's tests are not sorted yet: do "A repo with tests from before" in [the buckets of tests](test-buckets.md) first, and commit it on its own

A repo with the role read-only or external-source: only verdicts for its behaviours, read from a copy made with `spec-check.ts code`; nothing is written there.

## Each capability

One is finished before the next begins. The PM can stop after any; what is committed stays, and a later start goes on with the rest.

1. **Start:** `node <plugin>/scripts/check-costs.ts start <workspace> "missing tests"`
2. **What is due:** `node <plugin>/scripts/tests.ts due --tree <docs tree> "<capability>" <workspace>`, into a file
3. **The draft:** the agent `test-engineer` gets this file, the full path of `references/test-list.md`, the docs tree, the constitution and the path for its draft, never the code: a test taken from the code would only say that the code does what it does. Tell it that every behaviour in the file is due, that there is no spec, and that it reports nothing that stands under `Not to ask:`
   - No other AI can be started: write the draft yourself before you open the code, and say so in the message
4. **Unclear points:** look up what the product does today for each `(unclear)` test, and show it as a suggestion: "A deleted idea can't be brought back. Is that right?" All points of the capability come in one message, numbered; then wait. "ok" confirms all, and the PM can answer only some
   - Confirmed or corrected: make the text of the behaviour in the docs tree clearer, in behaviour and in the glossary's terms, so that it names no file and nothing else of the code; give the test its result
   - Unanswered: `tests.ts ignore <workspace> <behaviour ID> "<point>"`, and take the test out of the draft
5. **Take it:** `node <plugin>/scripts/tests.ts take --tree <docs tree> <draft>`. It prints problems: give them back to the agent, once; settle what is left yourself from the docs tree. `due` again names only behaviours whose every point was ignored
6. **Make them runnable:** the agent `functional-tester`, as point 3 of "The check" in [the check of the build](build-check.md) says. Nothing is new, so there is no proof on an old product
7. **Verdicts for the rest:** `tests.ts compare --tree <docs tree> <workspace> "<capability>" <tests>…` names them under `without a result:`. Then `spec-check.ts todo`, the verdicts, `spec-check.ts save` and `spec-check.ts open`, as in points 2 to 4 of "Existing tests again", with these IDs
8. **Gaps:** show them as "What the PM reads" in [the check against the spec](spec-check.md) says, wait, and do "The product does something else"
9. **End:** all functional tests of the capability pass or wait. `check-costs.ts end` with `--capability "<name>"`, the corrected behaviours as `--changed` and the points of the PM as `--questions`. Commit in each worktree: `Tests for <capability>`

## The product does something else

The PM answers as "The PM decides" in [the check against the spec](spec-check.md) says, saved with `spec-check.ts decide <workspace> <docs tree> …`. Different here:

- **The product is right** (`build`): correct the behaviour in the docs tree, then its tests: `due --tree` with its behaviour ID prints them with the new text, `take --tree` writes them; a functional test follows its new text
- **The docs tree is right** (`spec`): it is a bug, and it is not fixed here. Its functional test waits, so that it blocks no merge: skip it with the means of the test framework, with the bug in words as the reason. Offer to note an idea, as "Note an idea" in [the idea backlog](idea-backlog.md) says; it names the waiting test, and the test names the idea. In a repo that devs build, the bug goes onto the list for them as well
- **It counts as expected** (`overruled`): take its functional test out of the runs by deleting it

## The end

After the last capability, or when the PM stops:

1. Run all tests of each repo with a worktree. One fails that is not waiting: correct it before you go on
2. One message: how many tests there are now, how many a computer runs and how many an AI judged; the corrected behaviours, by name; the waiting tests with their ideas; the list for testing by hand; what is still without tests. Then ask whether to push
3. After the yes: push the branch and create one merge request against the base branch, one for each repo when docs tree and code lie in several. Its description names the corrected behaviours. No knowledge scan runs here: the next docs tree check covers them
4. The result of the test run in GitHub, as [the test run](test-run.md) says. Remove the worktrees; the PM merges

## Existing tests again

For a capability or the whole product, also one that devs build. The PM's start is the yes to reading the code. "Check the idea backlog against the code" means this.

1. **Start:** `check-costs.ts start <workspace> "existing tests checked again"`. `count` as above, for the names: no docs tree, or a capability that isn't there, ends it in the same way. No behaviour has tests: say so, offer the missing tests, stop. Then a copy of the newest state of each code repo with `node <plugin>/scripts/spec-check.ts code <repo folder>`; run the functional and performance tests of these capabilities there. One that waits is no gap
2. **What an AI judges:** `node <plugin>/scripts/tests.ts compare --tree <docs tree> <workspace> "<capabilities, or all>" <tests>…`. The IDs under `without a functional test:` get a verdict, also when they had one: `spec-check.ts todo <workspace> <docs tree> --all --only "<these IDs>"`
3. **Verdicts:** "Giving verdicts" in [the check against the spec](spec-check.md), then `spec-check.ts save <workspace> <docs tree> <draft>… --state "<repo>, <branch>, <commit>"` with the same `--only`. A gap that a functional test found goes in there too, as [the check of the build](build-check.md) says
4. **The message:** `spec-check.ts open <workspace> <docs tree>`, then as "What the PM reads" says. `check-costs.ts end`, remove the copies, and wait
5. **The PM's answer:** "The product does something else". A text or a test has to change: only now the worktree of "Before anything is made", then "The end". Nothing to correct: no branch, and nothing is written into a repo
