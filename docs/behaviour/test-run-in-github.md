# Test run in GitHub

Code: TEST

### TEST-1 All tests run in GitHub on a fresh copy
GitHub runs all tests of a repo, in their buckets, except those left out, on a fresh copy for every merge request, again each time the merge request changes, and on `main` after every change there. It doesn't matter whether a build, the PM or someone else made the change. `main` stands for the branch the features of a repo are merged into, whatever its name. The run uses the command for the tests that `setup` finds in the repo or the PM names in its overview; when there are tests but no command, `setup` says so in one line, and there is no test run until the PM names one. The idea comes from `ci-cd-and-automation` of agent-skills, looked at; its other checks and its parts on deployment are left out.

### TEST-2 Every test stays and keeps running
The tests are all those in the repo. A test a build writes stays in the repo and runs from then on, first in the merge request of its own feature; nobody keeps a list of the test files by hand; the list of tests in plain words is something else, and a script compares it with the functional tests. A test leaves only when the behaviour it checks changes or the PM agrees.

### TEST-3 Tests that can't run in GitHub are left out
A test that needs something only the PM's computer has, such as access data for a payment service or a database with the PM's data, is left out of the run in GitHub; the build on the PM's computer still runs it. None of the PM's access data goes to GitHub. A database with test data that can be started in GitHub for free is no reason to leave a test out.

### TEST-4 The PM knows which tests are left out
In the merge request that brings the test run, tests that only lack something from the PM's computer are left out without a question, also those that only the first run brings up. There, a test that failed counts as one of them only when its failure shows what is missing; every other failure is a real one. Before the PM merges it, `setup`, or the build that brings it, names each of them and why. The PM can correct the choice; saying so is the yes to the push. A later build that adds such a test, or changes an existing one so that it now needs something from the PM's computer, names it in its message at the end; for the existing one, the PM's yes to the push, in the build or later in the release, is the agreement. In every other case an existing test is left out later only after the PM agreed, as "A test changes only after the PM agreed" says.

### TEST-5 The lock on public repos
On a public repo GitHub can block a merge into `main` while a unit or functional test fails or the run is not finished; this setting in GitHub is called the lock.

### TEST-6 The lock holds for everyone
The lock also holds for the PM: a change reaches `main` only through a merge request with passed tests, never by a direct push, which is refused also for the owner. As the owner, the PM can knowingly override the lock in GitHub for one merge request at a time. A step that names merging by hand as a way on, or has the PM commit to `main`, such as the onboarding, says for a repo with the lock that this needs a branch and a merge request.

### TEST-7 Tested against the newest main
With the lock, the run of a merge request has to cover the newest `main`. When `main` changed since the last run, the merge request has to be brought up to date and tested again before it can be merged. The PM does this with the button in GitHub or tells the pipeline to do it, which is the yes to the push. Before each push the build takes in what came onto its branch in GitHub that way.

### TEST-8 When the lock is switched on
The lock is switched on as soon as the merge request that brings the test run has passed its first run. The message about that run says that it is on, and that no other merge request can be merged until this one is. The PM's yes to the overview of `setup` covers this. When that moment was missed, for example because the session was closed, the next push, fix or release in this repo or the next run of `setup` that sees a passed run switches it on; `ask-product-pipeline` only reads and names that the lock is still missing. Where no merge request brings the test run, because the repo has one of its own or the lock is turned on later, `setup` switches the lock on right after the PM's yes when the newest run on `main` passed; else it says that the lock waits for the next passed run, on `main` or of a merge request, and it is switched on as after a missed moment.

### TEST-9 No lock on private repos
A private repo gets the test run without the lock.
Reason: the lock needs a paid plan there, and the PM doesn't want to pay anything.

### TEST-10 A test run that is already there stays
A repo that already has a test run of its own in GitHub keeps it: `setup` doesn't change it and says so in one line, and the pipeline uses its result like that of its own. It counts as one only when it runs all tests, except those that need something only the PM's computer has, for every merge request and on `main`; else `setup` leaves it alone and offers the test run as in a repo without one. On a public repo `setup` still offers the lock, which looks only at the result of the tests.

### TEST-11 A repo without tests
In a repo without tests, the PM's yes to the test run is remembered, and the merge request of the first build that brings tests also holds the test run. Until then `setup` says in one line that there is nothing to run yet. When tests appear and no build brought the test run with them, the next `setup` asks for one yes before it brings it.

### TEST-12 The result comes after the push
After each push of the pipeline that creates or updates a merge request in a repo with the test run, the pipeline waits for the run and tells the PM the result in the same session; the release first finishes its own steps. The wait is part of the step: it names the next step only after the result. When a run is not finished after 15 minutes, the pipeline says so with the link, names the next step and stops, and the PM can ask later.

### TEST-13 All fine in one line
When all tests passed, the PM gets one line, which also says that the merge request can be merged. When only a performance test failed, the same line names what was too slow, with the limit, the time in GitHub and, when it is known, the time on the PM's computer, for example "sorting 3000 ideas took 7.4 seconds in GitHub, allowed are 6; on your computer 1.2 of 3". When tests were left out, the same line says how many did not run and why. When the merge request is behind `main` in a repo with the lock, the line says that it has to be brought up to date first; without the lock it can be merged, and the line says that `main` has changed since and that bringing it up to date is safer.

### TEST-27 A merge request in conflict with main
When a merge request and the newest `main` changed the same place, they are in conflict: GitHub can neither test nor merge it, with or without the lock. The pipeline says so right away instead of waiting for a run, explains it like a failure, and one yes starts the fix. When the conflict lies in the docs tree, the docs tree check runs again as part of the fix, instead of a change by hand; as always, it keeps what other features merged and asks the PM when two features contradict each other. For a merge request without a feature, the fix keeps what both sides wrote and asks the PM in the same case.

### TEST-14 A failure in plain words
When a test failed, the message says in plain words what no longer works for a user of the product, why, what the fix would change, and, for a merge request, that it should not be merged yet. For a functional test it names the behaviour that no longer works. The technical output and the names of files, tests and commands are shown only when the PM asks for them. There is one message per push: failures with the same cause are told together, and when the push went to several repos, all their results stand in it.

### TEST-15 The cause comes first
The pipeline finds the cause before it explains a failure or suggests a fix. When it finds no cause in the change, it first repeats the run, as "A test that fails at random" says. When it still can't find the cause, it says so and what it looked at, and suggests no fix. The order, the cause before the fix, comes from `systematic-debugging` of superpowers.

### TEST-16 Asking for a result
When the session was closed, or the change didn't come from the pipeline, the PM asks, for example "did the tests pass?", and gets the newest result, also for a merge request made by hand. Nothing runs in the background and nothing is reported unasked. The PM asks for a result and starts a fix in their own words, in any session of the workspace, without a feature and without a new command: `finishing-a-development-branch`, which already takes feedback on a merge request, does both. The words name a feature, a merge request or `main`, for example "fix the tests on main". Without a name, the feature of the session counts; else the pipeline asks which one. When there is no merge request yet, it says that nothing has run in GitHub; when nothing failed and there is no conflict with `main`, it says so and starts no fix. For a released feature it says that the feature is released and names the words for `main`.

### TEST-28 A repo without a test run
In a repo without a test run in GitHub the pipeline says nothing about it after a push. When the PM asks for a result, it says that no tests run in GitHub, why, and, for a repo on GitHub, that `setup` can change it. A test run of the repo's own that doesn't count is named as one that doesn't cover everything, with its result.

### TEST-17 The release looks at the run on main
After the merge, the release looks at the run on `main` and names a failure with its cause and the fix; when the run is still going, it says so. It records the release all the same, because the change is already merged.

### TEST-18 A failure that is not the product's
A failure that has nothing to do with the product, for example GitHub is down or the free allowance is used up, is named as that and not as a broken product. The same goes for a run that GitHub has not started some minutes after the push. When the merge request is older than the test run, the next step is to bring it up to date, which starts the run.

### TEST-19 A test that fails at random
When the pipeline finds no cause in the change, it repeats the run once on the same version. A test that then passes counts as failing at random: the message names it and suggests repairing it, which one yes starts like a fix. Such a run is no "all fine". The passed repeat counts for the lock, so the PM can merge and decides.

### TEST-20 A result that can't be read
When the pipeline can't read the result, for example because GitHub's command-line tool is missing, it says so and gives the PM the link to the run or, when there is none, to the repo.

### TEST-21 One yes starts the fix
A fix makes the product do again what the docs tree and the spec say. The PM starts it with one yes, in any session, which covers the fix, its push and, for a failure on `main`, its merge request; an "ok" counts as this yes. Without the yes nothing changes. Solving a conflict with `main` is a fix too. A fix does not need auto mode, because the PM is there when it starts.

### TEST-22 Where the fix is made
The fix is made in the worktree of the feature, and all tests run there again before the push. For a merge request without a build it is made on the branch of the merge request. It is pushed there in GitHub, and the PM's own copy of that branch stays as it is. For a failure on `main` it gets a branch and a merge request of its own. Where there is no worktree yet, the fix gets one; it never works in the repo's normal folder, and when no worktree can be created, it says why and does not start.

### TEST-26 A fix is reviewed, but is no round of changes
A fix follows the coding standards and is reviewed by a new reviewer before the push, who checks the same as in the review of the whole change, only for the fix. It has no round of changes, no new spec, no progress line and, except for a conflict in the docs tree, no docs tree check, because the behaviour stays as it is written. It carries out the workflow entries for the moments before every commit and before the push; those with "once" only once, and only when the fix has a merge request of its own or belongs to no feature, because else the feature carried them out already.

### TEST-23 Three fixes at most
When the run fails again after the push of a fix, the pipeline tries again under the same yes, up to three fixes in all, the first one included. When the run after the third fix fails, it stops, pushes nothing more, and says what it tried and what it suspects.
Reason: `systematic-debugging` of superpowers stops after three failed fixes, because more point to a deeper problem.

### TEST-24 A solution that changes the product
A solution that would change what the product does is no fix but a change the PM wants, and goes the way of every change after the build. Without a build that can still be changed, for example after the merge or for a merge request made by hand, the pipeline says that it is a feature of its own and suggests opening one.

### TEST-25 A test changes only after the PM agreed
When a test fails in GitHub and the investigation shows that the test itself has to change, whatever the reason, it is changed, deleted or left out only after the PM agreed. This holds during the whole fix, also for tests that fail on the PM's computer; what a build may change without a question ends with its push. The only exception are tests left out in the merge request that brings the test run, as "The PM knows which tests are left out" says. The pipeline names the test, what it checks and why it no longer fits; the commit says the same, so that the why is kept. When this is known before the fix starts, the explanation says it and the PM's one yes covers it; when it comes up during the fix, the pipeline stops before the push and asks. After a no the test stays as it was, nothing is pushed, the run stays failed, and the pipeline says what is left: another fix in the code, or leaving the merge request as it is.
Reason: a stop gate, so that the AI doesn't make all tests useless only to stop them from failing.

### TEST-29 Three buckets of tests
The tests of a repo are kept apart in at least three buckets, and each test is in exactly one. Unit tests check a single part of the code. Functional tests check a behaviour from the outside, and each belongs to a test on the list of tests. Performance tests check that something is fast enough, for example that 3000 ideas are sorted in 3 seconds. The build puts a new test into its bucket; one that fits none counts as a unit test. Each bucket can be run alone, and all together with one command.

### TEST-30 A result for each bucket
GitHub runs the buckets side by side and shows a result for each, by name; one that fails doesn't keep the others from running. An empty bucket isn't shown and not mentioned. Tests that need an AI run in none of them in GitHub.
Reason: tests that need an AI would cost extra there.

### TEST-31 A failed performance test doesn't block the merge
A performance test that fails in GitHub blocks no merge, neither by the lock nor in the message; wherever a behaviour of the docs tree speaks of passed or failed tests in GitHub or of a passed run there, it doesn't count, also not for the next step of a feature. It gets no search for the cause, no repeat and no fix by itself, also on `main`; the PM can ask for them, and asking for the fix is already the yes to it. One that broke in another way than by its time is shown as what it is, with a link, and not as too slow.
Reason: GitHub uses relatively slow servers, so this can fail more often, but not because of an error in the code.

### TEST-32 Twice the time in GitHub
In GitHub a performance test gets twice the time it has on the PM's computer: a limit of 3 seconds is 6 seconds there. The limit in the spec is the one for the PM's computer; the one for GitHub is always worked out from it.
Reason: a rule of thumb of the PM; it was the case for the list of the backlog in another workspace.

### TEST-33 On the PM's computer a performance test counts
In a build a performance test counts like every other: one that fails is run once more, because the computer can be busy with something else, and when it fails again it is a gap the build fixes.

### TEST-34 Tests from before are sorted by the next build
In a repo that has tests already, the next build sorts them into the buckets and changes the test run in GitHub, and the lock with it, in the build's merge request; the message at the end says so in one line. The PM's yes to the push covers it. Until then everything runs in one bucket. In a repo with a test run of its own, that run stays as it is; the buckets are then apart only on the PM's computer, the result in GitHub is read as a whole, and neither the free merge nor twice the time for performance tests works there.
Follows: The pipeline does the upkeep
