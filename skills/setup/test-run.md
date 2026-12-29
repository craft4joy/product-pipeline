# The test run in GitHub

Applies when `setup` offers, brings or removes the test run of a repo or its lock, and when a build brings the test run on its own branch.

- **Test run:** GitHub runs all tests of a repo on a fresh copy, in [their buckets](../../references/test-buckets.md), for every merge request and on `<base>`, the branch that merge requests go into
- **Lock:** a setting in GitHub that blocks a merge into `<base>` while a test fails or the run is not finished; a performance test blocks nothing
- `<script>` below is `node <plugin>/scripts/test-run.ts`. It asks GitHub through its command-line tool, `gh`, and reads the PM's choices from `pipeline.yaml`

## The offer

It stands in the overview, never a question of its own. A repo gets it when it is code-writing, its `url` is on GitHub, it is not the global constitution, and the PM has not decided yet.

1. For each such repo run `node <plugin>/scripts/test-run.ts look <workspace> <repo>`
   - On the first run `pipeline.yaml` is not written yet: write it as planned into a folder in the temp folder, and name that folder as the workspace
   - It fails: say in one line what is missing and what the PM can do, such as install `gh` or run `gh auth login`. Offer nothing for this repo and save nothing; the next `/setup` offers it again
2. Find its tests and the command that runs all of them. A repo that is not cloned yet: read it with `gh api repos/<owner>/<name>/contents/<path>`
   - **No tests:** offer it all the same, and say in one line that there is nothing to run yet: the first build that brings tests brings the test run too
   - **Tests, but no command:** say so in one line; the PM can name the command in the overview. Without one there is no test run, and nothing is saved
3. `other checks:` names something: read the repo's workflow files on `<base>`. It is a test run of its own only when it runs all tests, apart from those that need something only the PM's computer has, for every merge request and on the base branch
   - **It is:** it stays as it is; say so in one line. Offer only the lock. The choice is `run=own checks='["<name>", …]'`, with the names of the checks that run the tests, as `other checks:` prints them
   - **It is not:** leave it alone, and offer ours next to it
4. Put two choices into the overview for each repo, both suggested, each with one line on what it brings:
   - **The test run:** GitHub runs all tests before each merge, so that a change that breaks something is noticed before it is in the product, also one made by hand
   - **The lock:** GitHub refuses a merge while a test fails, and every direct push to `<base>`, also the PM's; as the owner, the PM can go past it for one merge request at a time
   - On a private repo there is no lock, because GitHub asks for a paid plan there: say so
   - `may set the lock: no`: say that somebody with admin rights has to set it, and offer the test run

**The yes covers**, for each repo, and the overview names each of these:

- the merge request that brings the test run, and its pushes until its first run has passed
- not the fix of a test that fails for a real reason: that gets a yes of its own
- the lock, which goes on after that first run
- that with the lock no other merge request can be merged until this one is

## Bring it

After the yes. A step in GitHub does not work: say what is missing and what the PM can do. What worked stays.

1. **Save the choices,** also a no: `node <plugin>/scripts/test-run.ts choose <workspace> <repo> run=<taken, declined or own> [checks=<JSON list>] lock=<taken, declined or private>`. After a no to the test run save only `run=declined`; without it there is no lock
2. **Is there something to bring?** With `run=own`: go to point 7. Without tests: nothing more to do, the first build that brings tests goes on here
3. **A worktree:** `git fetch origin`, then a worktree on a new branch `product-pipeline/test-run`, as Step 1 of `using-git-worktrees` says, from `origin/<base>` and without a line in `build.md`. An open merge request from such a branch is there already: go on with that one
4. **The file:** fill in [the template](./templates/product-pipeline-tests.yml) as `.github/workflows/product-pipeline-tests.yml`
   - Keep the file's name, the names of the jobs, the triggers and the permission: the pipeline finds the run by them
   - Under `steps:` put what the repo needs on a fresh computer. Take versions from the repo's own files, and each action in its newest release, as `gh api repos/<owner>/<action>/releases/latest` names it
   - One job for each bucket the repo has already, with its command. The repo's tests are not sorted yet: one job, `unit`, with the command that runs all of them; the next build sorts them
   - A bucket without tests gets no job and does not stand under `needs:`
   - The commands together run all tests there are, so that new ones run without a change here; name no single test in them
   - "Left out" below, for what you can tell before the first run. Nothing is left out: delete the line `# left out:`
5. **Push:** commit the changed files by name, `git push -u origin product-pipeline/test-run`, `gh pr create` against `<base>`
   - GitHub refuses the workflow file because the login lacks the right `workflow`: the PM runs `gh auth refresh -s workflow`
6. **Wait for the first run:** `node <plugin>/scripts/test-run.ts result <workspace> <repo> product-pipeline/test-run --at <pushed commit> --wait`, in the background. It ends after 15 minutes at the latest
   - `passed`: go on. "What the PM reads" in [the test run](../../references/test-run.md) says how to tell each result
   - `failed`, and the failure shows that something is missing there: the setup of `steps:` is wrong, or "Left out" below. Correct it, push, wait again
   - `failed` for a real reason: explain it and fix it as [the fix of a failed run](../../references/test-run-fix.md) says, after a yes of its own
   - Anything else: say it, with the link. The lock follows with the next `/setup`, push, fix or release that sees a passed run
7. **The lock,** when the PM took it: `node <plugin>/scripts/test-run.ts lock on <workspace> <repo> <number of the merge request>`; with `run=own` without the number, so that it goes by the newest run on `<base>`
   - `lock: on`: say so, and with a merge request also that this one has to be merged before any other can be
   - `lock: waits`: say that it goes on with the next passed run
   - `lock: not set`: say why and what the PM can do. The merge request stays
8. **Clean up:** `git worktree remove <its folder>`; the branch stays. Give the PM the link of the merge request and the tests left out, and say that the PM merges it

A build that brings it does points 4 and 7 only, on its feature branch: its own push and its own look at the run take the place of the others.

## Left out

A test is left out only when it needs something that only the PM's computer has, such as access data for a payment service or a database with the PM's data. A database with test data that starts in GitHub for free is no reason: add it to `steps:` or as a `services:` entry. Access data never goes to GitHub, in no file, setting or output.

- **How:** skip it with the means of the repo's test framework, only where the variable `GITHUB_ACTIONS` is `true`; on the PM's computer it still runs. Add a line `# left out: <test> — <why it can't run here>` to the workflow file, one per test
- **After a failed first run:** only a test whose failure shows what is missing there; every other failure is a real one
- **The PM:** name each one with its why before the PM merges, without a question. The PM can correct the choice: saying so is the yes to its push
- **After that merge** a test is left out only as "A test that has to change" in [the fix of a failed run](../../references/test-run-fix.md) says, or by a build

## Turn on or off

Show only this change, and ask for one yes.

- **The test run on:** "The offer" for this repo, then "Bring it"
- **The test run off:** in this order, so that the lock does not block it. What the pipeline did not bring is never removed: with `run=own` leave out point 2
  1. `node <plugin>/scripts/test-run.ts lock off <workspace> <repo>`. It prints `lock: not removed`: say why, and stop
  2. A worktree on a new branch `product-pipeline/no-test-run`, as in "Bring it"; delete `.github/workflows/product-pipeline-tests.yml`, commit, push, `gh pr create`, remove the worktree. The merge request that brings the test run is still open: close that one instead, with `gh pr close <number>`
  3. `node <plugin>/scripts/test-run.ts choose <workspace> <repo> run=declined lock=declined`
- **The lock on:** `choose … lock=taken`, then point 7 of "Bring it". A private repo or one without a test run: say why there is none
- **The lock off:** `lock off`, then `choose … lock=declined`
