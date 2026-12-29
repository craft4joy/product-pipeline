# Check against the spec

Code: CHECK

### CHECK-1 The list of tests
Every feature has a list of tests in plain words: what the finished product has to do and what it must not do. The list is a file of its own next to the spec. Someone who knows neither the docs tree nor the pipeline can read it: each behaviour stands there with its name and what it says, and its tests below it. The spec and the list are handed to the devs and the QA team together, before they start. The PM is not asked to approve the list; approving the spec covers it, and a correction goes into a module file like any other change.

### CHECK-2 Every behaviour has a test
Every behaviour the feature adds or changes has at least one test and can have several. What must not work gets tests too, for example a shortcut that isn't allowed; so does each limit, default and permission the spec names, allowed and denied, and each edge case with a known result. Existing behaviours that the change affects get tests as well; the ones it doesn't touch get theirs only on request. A behaviour is affected when the change makes another result possible for it; the test engineer writes the reason next to its tests. Where the spec or the docs tree says how fast something has to be, or how much it has to handle in a time, that gets a performance test; nobody makes up a limit, and exactly the limit still passes. A time or a number that is a rule of the product, such as "after 14 days the link no longer works", gets a functional test.

### CHECK-3 Tests for what is gone or left out
A behaviour the feature removes gets a test that it is gone, and each point on the out-of-scope list that could be built by mistake gets a test "left out". These two kinds, and the tests of an acceptance criterion alone, hold for this feature only: they stay in its feature folder, are judged by a verdict and get no functional test, so that they don't block a later feature.

### CHECK-4 One concrete result
Each test says what is done, starting from what, and one concrete expected result, for example "after 14 days the link no longer works", not "the link expires after a while".

### CHECK-5 Test IDs for life
Each test has an ID made of the ID of its behaviour and a number; a test of an acceptance criterion alone or of an out-of-scope point has the ID of the feature and a number the list gives, for example F-31-C2 or F-31-O1. It stays with the test for its whole life and is never used again.

### CHECK-6 Every acceptance criterion is covered
Every acceptance criterion of the spec is covered by at least one test; the criteria stay in the spec. A feature that changes no behaviour gets tests for its criteria alone, named after them.

### CHECK-7 Nothing without a test
A script checks that no added or changed behaviour and no acceptance criterion is without a test, where a test marked as unclear counts. The spec is not shown before that.
Follows: What is done again and again is a script

### CHECK-8 The test engineer writes the tests
A separate agent, the test engineer, writes the list. It reads the spec, the docs tree with the tests next to it, the constitution, and the list of the version before, so that texts and IDs stay the same; never the plan, the code, the module files or the session. When the session cannot start another AI, the AI of the session does this work itself from the same inputs, and the message says so and that the tests are not independent.
Reason: the docs tree can hold neighbouring behaviours the change affects, and what the spec doesn't say clearly, depending on its spec template.

### CHECK-9 No guessed result
Where the spec, the docs tree or the constitution gives the expected result, the test engineer writes a test. Where they don't, it reports the point with a suggested wording and never guesses.

### CHECK-10 The test engineer also checks the spec
While writing, the test engineer reports: an acceptance criterion that can't be decided from its text alone, because it is vague, untestable or two things at once; an edge case a user can notice that is missing (empty input, wrong input, duplicates, a missing permission, limits, what the user sees when something fails); a changed behaviour that breaks an unchanged one without the spec saying so; and something that goes against a constitution entry. It reports a point also when it could write a test for it. Technical edge cases are not reported.

### CHECK-11 An unclear existing behaviour becomes clear
When a test shows that the docs tree is unclear about an existing behaviour or says nothing, the answer becomes a changed behaviour of this feature, with a test like every other, only in behaviour and never in technical detail; the message says that it is a clarification. When the PM doesn't know how the behaviour works, the AI suggests looking it up in the code; the PM then says whether what the code does is right.
Reason: the docs tree gets more precise, and the next spec gets better.
Added value: the more the pipeline runs, the better the knowledge it holds.
Follows: The knowledge grows with every run

### CHECK-12 Only affected tests are written again
When a spec is generated again, only the tests of the behaviours that changed, or that the change affects, are written again; all others keep their text and their ID. When the list changes after it was handed over, the message says that the devs need the new one. A new test for a changed behaviour always replaces the old one, also when the new one is unclear. A later feature that touches a behaviour starts from the tests it already has.

### CHECK-13 A log of what checking costs
One file in the workspace, for all features, logs what each run cost: how many tokens it used and how long it took, not counting the time spent waiting for the PM. An entry is written for the spec generation, the AI review, the check of a build that devs made, the check inside the pipeline's own build apart from the build itself, the missing tests for existing behaviours, there for each capability, and checking existing tests again. An entry holds the date, the feature, the version of the spec where there is one, the step, and time and tokens in all and for each agent.
Reason: the PM wants to look this up later and decide, for example, whether two steps are worth it.

### CHECK-14 The log also says what a run brought
Next to the cost, a log entry says how many findings led to a change and how many questions went to the PM. What can't be measured stands there as "not measured", never as an estimate, and a log that can't be written holds nothing up. No message mentions the log; the PM opens it or asks, for example "what did the AI reviews cost so far?"; when nothing was logged, the AI says so.

### CHECK-15 The PM starts the check of a build
The PM starts the check for a feature that devs built, at any time after the spec was handed over, in their own words, for example "check what the devs built for F-31", or with `/spec-test`; the command alone asks what to check or create, and names what it could be about. It never starts by itself. Starting it is the PM's yes to reading the code. A feature that has no list of tests yet gets it first. When the code is not in the workspace, the check says so, names `/setup` and stops. For a released feature the PM has the existing tests checked again instead. Before the spec was generated, the check names the spec generation and stops. For an approved spec that nobody has started on, it names the plan or the handing over first, and the check once the devs have delivered. For a feature the pipeline itself builds, it says that this build checks itself, names the feature's next step and stops.
Follows: What takes long or costs a lot runs only when the PM chooses it

### CHECK-16 What is checked
The check looks at the newest state of the branch that features are merged into, or at another branch the PM names; the result says which state it was. The PM can limit it to a part of the feature, for example when the devs delivered only some of it; the rest stays unchecked and is no gap. A branch or a part that doesn't exist: the check says so, names what there is, and checks nothing; the same goes when only one of several code repos lacks the branch. A branch that holds nothing of the feature: it says so in one line and asks for the right one. For a feature that changes no behaviour, the tests of its criteria are checked.

### CHECK-17 The check only reads
The check of a dev team's build changes no code and writes nothing into the devs' tickets, so it also works for a repo the AI may not change.

### CHECK-18 One verdict per test
An AI gives each test one verdict: as expected, deviation, partly, not built, spec unclear, or can't be told from the code. Every verdict names the place in the code, and "not built" names where it was searched; without that the verdict is "can't be told from the code". A gap is a failed test or the verdict deviation, partly or not built. "Spec unclear" is a question to the PM, and "can't be told from the code" goes onto the list for testing by hand; neither is a gap.

### CHECK-19 Only the spec says what is expected
The expected result comes only from the spec and its tests; a ticket that says "done" is no proof. Code that is stricter than the spec is a deviation. Code that does more than the spec says is a question to the PM; when the PM wants it gone, it goes onto the out-of-scope list, so the next list of tests holds a test that it is left out. For a test marked as unclear the check says what the code does, so that the PM can take it over as the answer.

### CHECK-20 The PM sees only the gaps
The message says in one line how many tests are as expected and then lists the gaps and the questions, numbered, in plain words: what the spec says, what the product does, what it means for a user, and a suggestion. Places in the code come only when the PM asks.
Follows: No technical knowledge needed

### CHECK-21 The spec is right, or the build is right
The PM decides this for each gap, and one message can answer all, for example "1 2 spec, 3 build"; "ok" takes every suggestion, "you decide" takes the one for that gap, and a number that doesn't exist is named while the other answers count. The spec is right: the gap goes onto a list for the devs, ready to be copied, with what is expected and where the code differs; it is then with the devs and no longer open. In the pipeline's own build there is no such list: the gap stays open until the fix passed. The build is right: this becomes a decision in the module file, and the spec and its tests are generated again. A question is answered in the same message, and its answer becomes a decision in the same way. A gap or a question the PM doesn't answer stays open and comes again in the next check and at the release.

### CHECK-22 The PM can overrule every verdict
The PM can overrule any verdict, for example "4 is built by now" or "5 is fine". It then counts as the PM says, without a new check and without a reason, and is not checked again unless its test changes, also not with "check everything", not after the release and not when the build is thrown away.
Reason: a point can be built by now, but be so minor that the cost of an automated test is not worth it.

### CHECK-23 A short list for testing by hand
What neither a computer nor reading the code can settle goes onto a short list for testing by hand, for the PM or the QA team. It holds nothing up.

### CHECK-24 A check can be run again
Each run is saved with its date, the state of the code and all verdicts; an earlier one is never overwritten. A later run checks only the tests that are not as expected, were never checked, or changed since; "check everything" goes through all. When nothing is left to check, the check says so, names "check everything" and saves no new run. It says what is closed since the last run and what is still open. Runs and overruled verdicts lie in the feature folder while the feature is open; for released behaviours they lie in one place in the workspace, where the release takes over the last results of the feature; its runs stay in the closed folder. The runs of a build that was thrown away no longer count.

### CHECK-25 Every build of the pipeline is checked
Every build of the pipeline checks its result against the list by itself, after all tasks are built and before the review of the whole change. The builders get the list together with the spec, as a dev team does. In a round of changes only the tests of the changed and affected behaviours are checked again. A check that was cut off goes on with the tests that have no result yet.

### CHECK-26 Functional tests
In the pipeline's own build each test on the list becomes a test that a computer runs, a functional test, wherever that is possible. It uses the product from the outside, as a user or another program does, so that it still holds when what is behind it is rewritten. Functional tests lie in the code repo, carry the ID of their test on the list, and stay there; when a test on the list changes, its functional test changes with it. What holds here for functional tests holds for the performance tests on the list too, except the proof on the old product. A script checks that every test on the feature's list has a functional or performance test, a verdict or a place on the list for testing by hand, or is marked as overruled or skipped. The script also names each functional test in the repo whose ID stands on no list.

### CHECK-27 Another AI makes a test runnable
The AI that makes a test runnable is not the one that built the code. It may add how to reach a result, never change what must come out. When the session cannot start another AI, the one that built the code does it after the build, and the message at the end says so.
Reason: a misunderstanding of the builder must not get into the test.
Follows: Independent testing

### CHECK-28 A functional test proves something
A functional test that something new works must fail on the product as it was before the feature. One that passes there proves nothing and is made again, unless it checks what a changed behaviour promised already. A test for what must not work can pass there; where possible it first shows that the allowed way works.

### CHECK-29 A verdict where a computer can't run a test
Where a computer can't run a test, for example because it is about what an AI does, an AI reads the code and gives one of the verdicts of the check for a dev team's build. When the product can't be started for tests at all, every test gets a verdict, and the message at the end of the build says so.

### CHECK-30 Gaps go back to the build
In the pipeline's own build a gap goes back to the build, which fixes the code; this repeats until no gap is left, up to three rounds. What is open then goes to the PM at the end. After a round all functional tests run again; a verdict is given again only for a test that had a gap or whose place in the code was touched. When the fixes after the review of the whole change touched the place of a verdict, it is given once more, and a gap found then goes to the PM at the end. Behaviours of a skipped task or a refused action are no gaps: their tests are marked "skipped", get no functional test and hold nothing up, and the message names them.

### CHECK-31 The build never changes what a test expects
When the build thinks a test is wrong, the spec decides: a test that goes against the spec is corrected by the AI that made it runnable; when it fits the spec, the code changes. When the spec doesn't settle it, or the PM ignored the question before, the test counts as unclear: the build decides, goes on without stopping and names it at the end as a question. What the build decided is then the expected result until the PM answers otherwise. It stands on the list, marked as decided by the build, and goes into the module file and the spec like its other decisions, so the question is no longer open. A result the spec settles is never changed by the build.

### CHECK-32 Which behaviours have no test
Asked for it, the AI shows for each capability how many behaviours have tests and how many don't; a script counts them. Nothing reminds the PM of missing tests.
Reason: creating the tests for existing code all at once can take long and is expensive, so the gap is allowed.
Follows: What is done again and again is a script

### CHECK-33 Missing tests are created on request
The PM can have the missing tests for existing behaviours created at any time, for all or for named capabilities, in their own words, for example "the missing tests for the idea backlog", or with `/spec-test`. It never starts by itself and needs no feature. Before it begins, the AI says how many behaviours it is about and that it takes long and costs a lot, and waits for one yes, which also covers reading the code. Behaviours that have tests are left alone; when all have some, the AI says so and creates nothing. Without a docs tree the AI names the onboarding, which comes first. A capability that doesn't exist: the AI says so, names what there is, and does nothing.
Follows: What takes long or costs a lot runs only when the PM chooses it

### CHECK-34 One capability after the other
The missing tests are created one capability after the other; each is finished before the next begins. The PM can stop after any; what is finished stays, and a later start goes on with the rest.

### CHECK-35 Not taken from the code
The test engineer writes the missing tests by the same rules as for a spec, from the docs tree and the constitution, never from the code. They are then made runnable or get a verdict, as in the pipeline's own build; for code in a repo the AI may not change there are only verdicts.
Reason: a test taken from the code would only say that the code does what it does.
Follows: Independent testing

### CHECK-36 Unclear points in one message per capability
Where the docs tree doesn't say what an existing behaviour is expected to do, the AI looks up what the product does today and shows it as a suggestion, for example "a deleted idea can't be brought back; is that right?". The points of a capability come in one message, numbered; "ok" confirms all, and the PM can answer only some; "you decide" confirms nothing. What the PM confirms makes the docs tree more precise, in behaviour and never in technical detail. An ignored point is noted in the workspace, isn't asked again and gets no test, because the tests next to the docs tree hold only settled results.
Added value: the more the pipeline runs, the better the knowledge it holds.
Follows: The knowledge grows with every run

### CHECK-37 When an existing behaviour is different
When the product does something else than the docs tree says, the PM decides as with other gaps. The product is right: the docs tree is corrected. The docs tree is right: it is a bug, which is not fixed here; the PM can have it noted as an idea, and its test waits outside the runs until it is fixed, so that it blocks no merge. The idea names the waiting test, and the feature that fixes the bug brings it back into the runs. The PM can also overrule it.

### CHECK-38 One merge request for the missing tests
The tests and the corrections of the docs tree of one run lie on a branch of their own and come, after the PM's yes to the push, in one merge request. The message names the corrected behaviours; the knowledge scan doesn't run, the next docs tree check covers them. When an open feature changes the same behaviours, its tests replace these once it is merged.

### CHECK-39 Existing tests can be checked again
The PM can have the tests of a capability or of the whole product checked again at any time, also for a product that devs build, for example "check the idea backlog against the code". A capability that doesn't exist: the AI says so, names what there is, and checks nothing. No behaviour of it has tests: the AI says so and offers the missing tests. Starting it is the yes to reading the code. The functional and performance tests are run, the other tests get a verdict by reading the code, and the PM sees the gaps in the same form as in the check of a dev team's build. Gaps are handled as "When an existing behaviour is different" says, and corrections of the docs tree reach the repo as "One merge request for the missing tests" says; so does taking a waiting functional test out of the runs. Without either nothing is written into a repo.
