# The test run in GitHub

Applies to every step that pushes a merge request, to the release, and when the PM asks about the tests. What the PM learns here is meant to be believed: say "all fine" only for `passed`.

`<script>` is `node <plugin>/scripts/test-run.ts`. Its first line is the state; the lines after it belong to that state. `<base>` is the branch the merge requests of a repo go into.

## After a push

Each push that creates or updates a merge request, in a repo whose test run is `taken` or `own` under `test-runs:` in `pipeline.yaml`. In any other repo say nothing about tests.

1. For each such repo run `<script> result <workspace> <repo> <branch> --at <pushed commit> --wait` in the background, all at the same time. `<pushed commit>` is what `git rev-parse HEAD` prints in the worktree; without it an older result could pass for the new one. The release first finishes its own steps
2. Wait until all have ended: the step is not done before. Each ends after 15 minutes at the latest
3. `passed` with `lock: missing`: run `<script> lock on <workspace> <repo> <number of the merge request>`. Say in the same line whether the lock is on now, and when it was the merge request that brings the test run, that this one has to be merged before any other
4. Send one message for all repos, as "What the PM reads" says, then the next step from "The next step"

## What the PM reads

In plain words, for someone who does not read code: what a user of the product can no longer do. Names of files, tests and commands, and the output, only when the PM asks for them. Failures with the same cause are told together.

| State | The PM reads |
|---|---|
| `passed` | One line: all tests passed, and the merge request can be merged |
| `failed` | First "The cause". For `bucket: functional tests` the name of each failed test starts with its test ID: name the behaviour it belongs to, never the ID. Then what no longer works for a user, why, what the fix would change, and for a merge request that it should not be merged yet. Last the question whether to fix it |
| `conflict` | At once, without waiting for a run: the merge request and the newest `<base>` changed the same place, so GitHub can neither test nor merge it; what both changed; then the question whether to solve it |
| `running` | It is not finished after 15 minutes, with the link; the PM can ask later |
| `not started` | GitHub has not started the run, and the product is not broken. With `behind <base>:` the merge request is most likely older than the test run: bringing it up to date starts it. Else look why, such as Actions switched off for the repo or a used-up allowance, and say it, with the link |
| `none` | After a push nothing, except with `lock: on`: this merge request can't be merged before the one that brings the test run; go on with "The next step". When the PM asks: "When the PM asks" |
| `unreadable` | The result can't be read, the words after `why:`, what the PM can do, and the link |

To the line of `passed` belongs, in the same line:

- `too slow:` lines: what was too slow in GitHub, with its limit and its time in GitHub, and when this session knows it, the time and the limit on the PM's computer, for example "sorting 3000 ideas took 7.4 seconds in GitHub, allowed are 6; on your computer 1.2 of 3". The merge request can be merged all the same. A link in place of the words: say that a performance test failed there, with the link
- `performance: running`: the performance tests are not finished; nothing waits for them. `performance: <another end>`: a performance test broke there for another reason than its time; say this, not that it was too slow, with the link. `perhaps more:`: besides the slow one another performance test can have broken there; say so, with the link
- `left out:` lines: how many tests did not run in GitHub, and why. With `own` there are none: take the `Left out:` lines of that repo in the feature's `build.md`
- `behind <base>:` with the lock on: it has to be brought up to date before it can be merged; "bring it up to date" does it. This takes the place of "can be merged"
- `behind <base>:` without the lock: it can be merged, `<base>` has changed since, and bringing it up to date first is safer

A performance test that failed in GitHub gets no search for the cause, no repeat and no fix, also on `<base>`, unless the PM asks for it. Its line is all.

## The cause

Find it before you explain or suggest anything, and change nothing on the way: no file, no branch, no merge request.

1. **Read the failure:** each `run:` link ends with `/runs/<run id>/job/<job id>`. `gh run view -R <owner>/<name> --job <job id> --log-failed` prints it. It prints nothing, or fails: `gh api repos/<owner>/<name>/check-runs/<job id>/annotations` says why. A link of another form belongs to another service: read what you can, and give the PM the link
2. **Not the product's:** GitHub or a service it needs is down, the free allowance is used up, the run was cancelled. Name that as the cause, and that the product is not broken; the run is repeated once it is over. No fix, and stop here
3. **Trace it:** use `product-pipeline:systematic-debugging`, Phases 1 to 3, on the version that failed. Compare it with the newest version that passed
4. **What the solution would be:**
   - It makes the product do again what the docs tree and the spec say: a fix. Suggest it, and ask for one yes, as [the fix of a failed run](test-run-fix.md) says
   - It changes what the product does, or a test has to change: that file says what to tell the PM
5. **Nothing in the change explains it:** repeat the run once on the same version, never a second time: `gh run rerun <run id> -R <owner>/<name>`, wait 30 seconds, then `<script> result … --wait`
   - It passes: a test fails at random. Name what it checks, and suggest repairing it, which one yes starts like a fix. Do not say that all is fine. The merge request can be merged; the PM decides
   - It fails again, and there is still no cause: say so and what you looked at. Suggest no fix

## When the PM asks

"Did the tests pass?", in any session, also about a change that did not come from the pipeline.

1. **What is meant:** the feature, the merge request or `<base>` that the PM names; else the feature of the session; else ask which one
   - A feature: the `Merge request:` lines of its `build.md` without a later `Merged:` line. None: nothing has run in GitHub, because there is no merge request yet
   - A released feature: say that it is released, and that "fix the tests on main" is what starts a fix now
2. Run `<script> result <workspace> <repo> <branch, number of the merge request, or base>`, without `--wait`, and answer as "What the PM reads" says. `running`: say that it still runs. `passed` with `lock: missing`: as in "After a push"
3. `none`: say that no tests run in GitHub, and why, by the line that comes with it and the choice in `pipeline.yaml`
   - The PM declined or never decided it, or the repo has no tests yet. For a repo on GitHub add that `/setup` can change it
   - `no test run yet`: it comes with a merge request that is not merged, or with the first build that brings tests
   - `other check:` lines: the repo has a run of its own that does not cover everything. Name its result, and that it does not cover everything

A script that refuses the repo, because it is not on GitHub: no tests run in GitHub, because the repo is not there.

## The next step

For an open merge request, the first row that fits. With several, the first row that fits any of them.

| The result | The next step |
|---|---|
| `failed` or `conflict` | the fix, not the merge: "fix the tests of F-<n>", for a conflict "solve the conflict of F-<n>" |
| `not started` and `behind <base>:` | "bring F-<n> up to date", which starts the run |
| `unreadable` or `not started` | look at it in GitHub before the merge, with the link |
| `running` | wait for the run, then ask "did the tests pass?" |
| `behind <base>:` and `lock: on` | "bring F-<n> up to date", then the merge |
| `lock: on`, and another merge request that brings the test run is still open | merge that one first: `gh pr list -R <owner>/<name> --head product-pipeline/test-run --state open --json url` prints it |
| everything else | the PM merges it, then `/close-feature` |
