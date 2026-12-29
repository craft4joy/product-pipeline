# Tests: Test run in GitHub

### TEST-1 All tests run in GitHub on a fresh copy
> GitHub runs all tests of a repo, in their buckets, except those left out, on a fresh copy for every merge request, again each time the merge request changes, and on `main` after every change there. It doesn't matter whether a build, the PM or someone else made the change. `main` stands for the branch the features of a repo are merged into, whatever its name. The run uses the command for the tests that `setup` finds in the repo or the PM names in its overview; when there are tests but no command, `setup` says so in one line, and there is no test run until the PM names one. The idea comes from `ci-cd-and-automation` of agent-skills, looked at; its other checks and its parts on deployment are left out.

- **TEST-1-1** Open or update a merge request → GitHub runs all tests of the repo in their buckets, except those left out, on a fresh copy
- **TEST-1-2** Merge a change made by hand into `main` → GitHub runs the tests on `main` too
- **TEST-1-3** Run `setup` on a repo with tests but no command to run them → one line says so and there is no test run
- **TEST-1-4** Add a commit to an open merge request → the tests run again
- **TEST-1-5** Open a merge request in a repo whose main branch has another name → the tests run for it and after changes on that branch

### TEST-2 Every test stays and keeps running
> The tests are all those in the repo. A test a build writes stays in the repo and runs from then on, first in the merge request of its own feature; nobody keeps a list of the test files by hand; the list of tests in plain words is something else, and a script compares it with the functional tests. A test leaves only when the behaviour it checks changes or the PM agrees.

- **TEST-2-1** Merge a build that added tests → the tests stay in the repo and run in later merge requests without a list of test files kept by hand
- **TEST-2-2** Try to remove a test whose behaviour did not change, without the PM's agreement → the test stays
- **TEST-2-3** Push a build's merge request → the tests the build wrote already run in it

### TEST-5 The lock on public repos
> On a public repo GitHub can block a merge into `main` while a unit or functional test fails or the run is not finished; this setting in GitHub is called the lock.

- **TEST-5-1** Let a unit or functional test fail on a public repo with the lock → the merge request cannot be merged
- **TEST-5-2** Look at a merge request whose run is not finished → it cannot be merged

### TEST-6 The lock holds for everyone
> The lock also holds for the PM: a change reaches `main` only through a merge request with passed tests, never by a direct push, which is refused also for the owner. As the owner, the PM can knowingly override the lock in GitHub for one merge request at a time. A step that names merging by hand as a way on, or has the PM commit to `main`, such as the onboarding, says for a repo with the lock that this needs a branch and a merge request.

- **TEST-6-1** Merge a change on a repo with the lock whose only failed test is a performance test → it reaches `main` through the merge request without an override

### TEST-8 When the lock is switched on
> The lock is switched on as soon as the merge request that brings the test run has passed its first run. The message about that run says that it is on, and that no other merge request can be merged until this one is. The PM's yes to the overview of `setup` covers this. When that moment was missed, for example because the session was closed, the next push, fix or release in this repo or the next run of `setup` that sees a passed run switches it on; `ask-product-pipeline` only reads and names that the lock is still missing. Where no merge request brings the test run, because the repo has one of its own or the lock is turned on later, `setup` switches the lock on right after the PM's yes when the newest run on `main` passed; else it says that the lock waits for the next passed run, on `main` or of a merge request, and it is switched on as after a missed moment.

- **TEST-8-1** Let the first run of the merge request that brings the test run fail only in a performance test → the lock is switched on

### TEST-13 All fine in one line
> When all tests passed, the PM gets one line, which also says that the merge request can be merged. When only a performance test failed, the same line names what was too slow, with the limit, the time in GitHub and, when it is known, the time on the PM's computer, for example "sorting 3000 ideas took 7.4 seconds in GitHub, allowed are 6; on your computer 1.2 of 3". When tests were left out, the same line says how many did not run and why. When the merge request is behind `main` in a repo with the lock, the line says that it has to be brought up to date first; without the lock it can be merged, and the line says that `main` has changed since and that bringing it up to date is safer.

- **TEST-13-1** All tests pass → the PM gets one line that says the merge request can be merged
- **TEST-13-2** Only the performance test "sort 3000 ideas" fails → the line names what was too slow, the limit, the time in GitHub and the time on the PM's computer, and says the merge request can be merged
- **TEST-13-3** Only a performance test fails and its time on the PM's computer is not known → the line names limit and time in GitHub without it
- **TEST-13-4** All pass and two tests were left out → the line says that two did not run and why
- **TEST-13-5** All pass, the repo has the lock and the merge request is behind `main` → the line says it has to be brought up to date first
- **TEST-13-6** All tests pass, the repo has no lock and `main` has changed since → the line says it can be merged and that bringing it up to date is safer

### TEST-14 A failure in plain words
> When a test failed, the message says in plain words what no longer works for a user of the product, why, what the fix would change, and, for a merge request, that it should not be merged yet. For a functional test it names the behaviour that no longer works. The technical output and the names of files, tests and commands are shown only when the PM asks for them. There is one message per push: failures with the same cause are told together, and when the push went to several repos, all their results stand in it.

- **TEST-14-1** Let a functional test fail → the message names the behaviour that no longer works, why, what the fix would change and that it should not be merged yet
- **TEST-14-2** Read that message without asking for details → it names no file, test or command
- **TEST-14-3** Push to two repos and let both fail → one message holds both results
- **TEST-14-4** Let two tests fail from the same cause → they are told together in one message

### TEST-16 Asking for a result
> When the session was closed, or the change didn't come from the pipeline, the PM asks, for example "did the tests pass?", and gets the newest result, also for a merge request made by hand. Nothing runs in the background and nothing is reported unasked. The PM asks for a result and starts a fix in their own words, in any session of the workspace, without a feature and without a new command: `finishing-a-development-branch`, which already takes feedback on a merge request, does both. The words name a feature, a merge request or `main`, for example "fix the tests on main". Without a name, the feature of the session counts; else the pipeline asks which one. When there is no merge request yet, it says that nothing has run in GitHub; when nothing failed and there is no conflict with `main`, it says so and starts no fix. For a released feature it says that the feature is released and names the words for `main`.

- **TEST-16-1** Ask "did the tests pass?" after a run with only a failed performance test → the answer names what was too slow and starts no fix

### TEST-17 The release looks at the run on main
> After the merge, the release looks at the run on `main` and names a failure with its cause and the fix; when the run is still going, it says so. It records the release all the same, because the change is already merged.

- **TEST-17-1** Release a feature whose run on `main` has only a failed performance test → the release does not treat it as a failure to fix

### TEST-19 A test that fails at random
> When the pipeline finds no cause in the change, it repeats the run once on the same version. A test that then passes counts as failing at random: the message names it and suggests repairing it, which one yes starts like a fix. Such a run is no "all fine". The passed repeat counts for the lock, so the PM can merge and decides.

- **TEST-19-1** Let a performance test fail in GitHub without a cause in the change → the run is not repeated

### TEST-23 Three fixes at most
> When the run fails again after the push of a fix, the pipeline tries again under the same yes, up to three fixes in all, the first one included. When the run after the third fix fails, it stops, pushes nothing more, and says what it tried and what it suspects.

- **TEST-23-1** After the push of a fix, the run fails only in a performance test → no further fix is started

### TEST-29 Three buckets of tests
> The tests of a repo are kept apart in at least three buckets, and each test is in exactly one. Unit tests check a single part of the code. Functional tests check a behaviour from the outside, and each belongs to a test on the list of tests. Performance tests check that something is fast enough, for example that 3000 ideas are sorted in 3 seconds. The build puts a new test into its bucket; one that fits none counts as a unit test. Each bucket can be run alone, and all together with one command.

- **TEST-29-1** After a build, sort every test of the repo by bucket → each is in exactly one of unit, functional or performance
- **TEST-29-2** Run only one bucket → only its tests run
- **TEST-29-3** Run the one command for all tests → the tests of all buckets run
- **TEST-29-4** Let the build add a test that fits none of the buckets → it counts as a unit test

### TEST-30 A result for each bucket
> GitHub runs the buckets side by side and shows a result for each, by name; one that fails doesn't keep the others from running. An empty bucket isn't shown and not mentioned. Tests that need an AI run in none of them in GitHub.

- **TEST-30-1** Open a merge request in a repo with tests in two buckets → GitHub shows a result for each of the two by name and none for the empty one
- **TEST-30-2** Let a unit test fail → the other buckets run all the same
- **TEST-30-3** Have a test that needs an AI → it runs in no bucket in GitHub

### TEST-31 A failed performance test doesn't block the merge
> A performance test that fails in GitHub blocks no merge, neither by the lock nor in the message; wherever a behaviour of the docs tree speaks of passed or failed tests in GitHub or of a passed run there, it doesn't count, also not for the next step of a feature. It gets no search for the cause, no repeat and no fix by itself, also on `main`; the PM can ask for them, and asking for the fix is already the yes to it. One that broke in another way than by its time is shown as what it is, with a link, and not as too slow.

- **TEST-31-1** Let only a performance test fail in GitHub on a public repo with the lock → the merge request can be merged
- **TEST-31-2** Let a performance test fail on `main` → no search for the cause, no repeat and no fix starts by itself
- **TEST-31-3** Ask the AI to fix that performance test → the AI looks for the cause and makes the fix without waiting for another yes
- **TEST-31-4** Ask where a feature stands whose merge request has only a failed performance test → the next step is the merge, not a fix
- **TEST-31-5** Let a performance test break in GitHub in another way than by its time → the message shows what broke, with a link, and does not call it too slow
- **TEST-31-6** Ask the AI to repeat a failed performance test in GitHub → it repeats the run
- **TEST-31-7** Let only a performance test fail on a merge request and read the message → it does not say that the merge request should not be merged

### TEST-32 Twice the time in GitHub
> In GitHub a performance test gets twice the time it has on the PM's computer: a limit of 3 seconds is 6 seconds there. The limit in the spec is the one for the PM's computer; the one for GitHub is always worked out from it.

- **TEST-32-1** Run a test with a limit of 3 seconds in GitHub, where it takes 5 seconds → it passes
- **TEST-32-2** Run it in GitHub where it takes 7 seconds → it fails
- **TEST-32-3** Run it in GitHub where it takes exactly 6 seconds → it passes
- **TEST-32-4** Read the limit in the spec → it is the 3 seconds for the PM's computer, not the doubled one

### TEST-33 On the PM's computer a performance test counts
> In a build a performance test counts like every other: one that fails is run once more, because the computer can be busy with something else, and when it fails again it is a gap the build fixes.

- **TEST-33-1** Run a test with a limit of 3 seconds on the PM's computer, where it takes exactly 3 seconds → it passes
- **TEST-33-2** In a build it takes 5 seconds once and 2 seconds on the second run → it passes and is no gap
- **TEST-33-3** It takes 5 seconds in both runs → it is a gap and goes back to the build

### TEST-34 Tests from before are sorted by the next build
> In a repo that has tests already, the next build sorts them into the buckets and changes the test run in GitHub, and the lock with it, in the build's merge request; the message at the end says so in one line. The PM's yes to the push covers it. Until then everything runs in one bucket. In a repo with a test run of its own, that run stays as it is; the buckets are then apart only on the PM's computer, the result in GitHub is read as a whole, and neither the free merge nor twice the time for performance tests works there.

- **TEST-34-1** Run the next build in a repo that has tests and a test run the pipeline brought → its merge request sorts the tests into buckets and changes the test run and the lock, and the message at the end says so in one line
- **TEST-34-2** Look at such a repo before that build → all tests run in one bucket
- **TEST-34-3** Run a build in a repo with a test run of its own → that run is unchanged, and the buckets are apart only on the PM's computer
- **TEST-34-4** Let a performance test take longer than its limit but less than twice in that repo's own run → the result in GitHub is read as a whole, with no doubled time and no free merge
- **TEST-34-5** Say yes to the push of a build that sorts older tests into buckets → no separate yes for the changed test run is asked
