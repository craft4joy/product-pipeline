# Tests: Check against the spec

### CHECK-1 The list of tests
> Every feature has a list of tests in plain words: what the finished product has to do and what it must not do. The list is a file of its own next to the spec. Someone who knows neither the docs tree nor the pipeline can read it: each behaviour stands there with its name and what it says, and its tests below it. The spec and the list are handed to the devs and the QA team together, before they start. The PM is not asked to approve the list; approving the spec covers it, and a correction goes into a module file like any other change.

- **CHECK-1-1** Generate a feature's spec, then look into the feature folder → a list of tests lies there as a file of its own next to the spec
- **CHECK-1-2** Give the list alone to someone who knows neither the documentation of the product nor the pipeline → every behaviour stands there with its name and what it says, with its tests below it
- **CHECK-1-3** After the spec is approved, choose to hand it to the devs → the message names the spec and the list of tests as what is handed over, together
- **CHECK-1-4** Approve the spec of a feature → no separate approval of the list of tests is asked for
- **CHECK-1-5** Tell the AI that one expected result on the list is wrong → the correction is saved in a module file and the spec and the list are generated again

### CHECK-2 Every behaviour has a test
> Every behaviour the feature adds or changes has at least one test and can have several. What must not work gets tests too, for example a shortcut that isn't allowed; so does each limit, default and permission the spec names, allowed and denied, and each edge case with a known result. Existing behaviours that the change affects get tests as well; the ones it doesn't touch get theirs only on request. A behaviour is affected when the change makes another result possible for it; the test engineer writes the reason next to its tests. Where the spec or the docs tree says how fast something has to be, or how much it has to handle in a time, that gets a performance test; nobody makes up a limit, and exactly the limit still passes. A time or a number that is a rule of the product, such as "after 14 days the link no longer works", gets a functional test.

- **CHECK-2-1** Generate the spec of a feature that adds one behaviour and changes another → each of the two has at least one test on the list
- **CHECK-2-2** Generate a spec that says a certain shortcut is not allowed → the list holds a test that tries the shortcut and expects it to be refused
- **CHECK-2-3** Generate a spec that names a limit of 14 days → the list holds a test just inside the limit and one at the limit, each with its own result
- **CHECK-2-4** Generate a spec that says who may do an action → the list holds a test where it is allowed and one where it is refused
- **CHECK-2-5** Generate a spec that names a default → the list holds a test that expects the default when nothing was chosen
- **CHECK-2-6** Generate a spec that says what happens with an empty input → the list holds a test for that empty input
- **CHECK-2-7** Generate a spec whose change makes another result possible for an existing behaviour → that behaviour has tests on the list, with a line that gives the reason
- **CHECK-2-8** Generate a spec that leaves an existing behaviour untouched → the list holds no test for that behaviour
- **CHECK-2-9** Generate a spec that says a search over 3000 entries takes at most 3 seconds → the list holds a test marked as a performance test with 3 seconds as its limit
- **CHECK-2-10** Generate a spec that names no speed and no amount for a search → the list holds no performance test for it
- **CHECK-2-11** Generate a spec that says "after 14 days the link no longer works" → the test for it is an ordinary functional test, not a performance test
- **CHECK-2-12** Run a performance test with a limit of 3 seconds where it takes exactly 3 seconds → it passes

### CHECK-3 Tests for what is gone or left out
> A behaviour the feature removes gets a test that it is gone, and each point on the out-of-scope list that could be built by mistake gets a test "left out". These two kinds, and the tests of an acceptance criterion alone, hold for this feature only: they stay in its feature folder, are judged by a verdict and get no functional test, so that they don't block a later feature.

- **CHECK-3-1** Generate the spec of a feature that removes a behaviour → the list holds a test, marked "gone", that the behaviour is no longer there
- **CHECK-3-2** Generate a spec whose out-of-scope list has a point a builder could build by mistake → the list holds a test marked "left out" for that point
- **CHECK-3-3** Release a feature that has tests "gone", "left out" and of an acceptance criterion alone → these tests are only in the feature folder, not next to the documentation of the product
- **CHECK-3-4** Finish a build of a feature with such tests → each of them got a verdict from reading the code and none got a functional test

### CHECK-4 One concrete result
> Each test says what is done, starting from what, and one concrete expected result, for example "after 14 days the link no longer works", not "the link expires after a while".

- **CHECK-4-1** Read any test on a generated list → it says what is done, starting from what, and one expected result that can be answered with yes or no
- **CHECK-4-2** Generate a spec that says a link expires after 14 days → the test says "after 14 days the link no longer works", not that it expires after a while

### CHECK-5 Test IDs for life
> Each test has an ID made of the ID of its behaviour and a number; a test of an acceptance criterion alone or of an out-of-scope point has the ID of the feature and a number the list gives, for example F-31-C2 or F-31-O1. It stays with the test for its whole life and is never used again.

- **CHECK-5-1** Generate a list for behaviour LINK-4 of feature F-31 → its tests have IDs made of LINK-4 and a number
- **CHECK-5-2** Generate a list with a test of an acceptance criterion alone and one "left out" in feature F-31 → their IDs are made of F-31 and a number, such as F-31-C1 and F-31-O1
- **CHECK-5-3** Change the text of one test and generate the list again → the test keeps its ID
- **CHECK-5-4** Remove a test, then generate a new test for the same behaviour → the new test gets a number never used before, not that of the removed one

### CHECK-6 Every acceptance criterion is covered
> Every acceptance criterion of the spec is covered by at least one test; the criteria stay in the spec. A feature that changes no behaviour gets tests for its criteria alone, named after them.

- **CHECK-6-1** Generate a spec with three acceptance criteria → each of the three names at least one test on the list, and the criteria still stand in the spec
- **CHECK-6-2** Generate the spec of a feature that changes no behaviour → the list holds tests for its acceptance criteria alone, named after them

### CHECK-7 Nothing without a test
> A script checks that no added or changed behaviour and no acceptance criterion is without a test, where a test marked as unclear counts. The spec is not shown before that.

- **CHECK-7-1** Let a generation leave one added behaviour without a test → the spec is not shown to the PM before that behaviour has a test
- **CHECK-7-2** Let a generation leave one acceptance criterion without a test → the spec is not shown to the PM before that criterion has a test
- **CHECK-7-3** Generate a spec where the only test of a behaviour is marked as unclear → the behaviour counts as having a test and the spec is shown

### CHECK-8 The test engineer writes the tests
> A separate agent, the test engineer, writes the list. It reads the spec, the docs tree with the tests next to it, the constitution, and the list of the version before, so that texts and IDs stay the same; never the plan, the code, the module files or the session. When the session cannot start another AI, the AI of the session does this work itself from the same inputs, and the message says so and that the tests are not independent.

- **CHECK-8-1** Generate a spec in a session that can start another AI → a separate agent, the test engineer, writes the list
- **CHECK-8-2** Look at what the test engineer is given → the spec, the documentation of the product with its tests, the constitution and the list of the version before, and neither the plan, the code, the module files nor the session
- **CHECK-8-3** Generate a spec in a session that cannot start another AI → the AI of the session writes the list, and the message says so and that the tests are not independent

### CHECK-9 No guessed result
> Where the spec, the docs tree or the constitution gives the expected result, the test engineer writes a test. Where they don't, it reports the point with a suggested wording and never guesses.

- **CHECK-9-1** Generate a spec that does not name a default which the documentation of the product does name → the test expects the default from the documentation
- **CHECK-9-2** Generate a spec that says a reminder comes "after a while" → the PM gets a question about how long, and no test holds a guessed number
- **CHECK-9-3** Generate a spec where neither spec, documentation nor constitution gives a result → the point is reported with a suggested wording and the test is marked as unclear, without a guessed result

### CHECK-10 The test engineer also checks the spec
> While writing, the test engineer reports: an acceptance criterion that can't be decided from its text alone, because it is vague, untestable or two things at once; an edge case a user can notice that is missing (empty input, wrong input, duplicates, a missing permission, limits, what the user sees when something fails); a changed behaviour that breaks an unchanged one without the spec saying so; and something that goes against a constitution entry. It reports a point also when it could write a test for it. Technical edge cases are not reported.

- **CHECK-10-1** Generate a spec with an acceptance criterion such as "the search feels fast" → it is reported as not decidable from its text
- **CHECK-10-2** Generate a spec with an acceptance criterion that checks two things at once → it is reported
- **CHECK-10-3** Generate a spec of a form that says nothing about an empty input → the missing edge case is reported
- **CHECK-10-4** Generate a spec whose change breaks an existing behaviour it keeps unchanged, without saying so → the broken behaviour is reported
- **CHECK-10-5** Generate a spec that goes against a constitution entry without a recorded exception → it is reported
- **CHECK-10-6** Generate a spec with a point the test engineer can write a test for but finds unclear in the spec → the point is reported all the same
- **CHECK-10-7** Generate a spec that says nothing about two users saving at the same moment → no finding about it is reported

### CHECK-11 An unclear existing behaviour becomes clear
> When a test shows that the docs tree is unclear about an existing behaviour or says nothing, the answer becomes a changed behaviour of this feature, with a test like every other, only in behaviour and never in technical detail; the message says that it is a clarification. When the PM doesn't know how the behaviour works, the AI suggests looking it up in the code; the PM then says whether what the code does is right.

- **CHECK-11-1** Answer a question about how an existing behaviour works that the documentation does not say → after the spec is generated again, it stands as a changed behaviour with a test
- **CHECK-11-2** Read the message about that answer → it says that the change is a clarification
- **CHECK-11-3** Answer such a question with a file name in it → the changed behaviour holds only what the product does, no technical detail
- **CHECK-11-4** Answer such a question with "I don't know how it works" → the AI suggests looking it up in the code and then asks whether what the code does is right

### CHECK-12 Only affected tests are written again
> When a spec is generated again, only the tests of the behaviours that changed, or that the change affects, are written again; all others keep their text and their ID. When the list changes after it was handed over, the message says that the devs need the new one. A new test for a changed behaviour always replaces the old one, also when the new one is unclear. A later feature that touches a behaviour starts from the tests it already has.

- **CHECK-12-1** Change one behaviour and generate the spec again → only the tests of that behaviour and of those it affects differ, all others have the same text and ID
- **CHECK-12-2** Change a list that was already handed to the devs → the message says that the devs need the new one
- **CHECK-12-3** Change a behaviour that has a settled test, leaving its new result open → the new unclear test replaces the old one
- **CHECK-12-4** Start a later feature that touches a behaviour with tests → its list starts from those tests, and the ones that still fit keep text and ID

### CHECK-13 A log of what checking costs
> One file in the workspace, for all features, logs what each run cost: how many tokens it used and how long it took, not counting the time spent waiting for the PM. An entry is written for the spec generation, the AI review, the check of a build that devs made, the check inside the pipeline's own build apart from the build itself, the missing tests for existing behaviours, there for each capability, and checking existing tests again. An entry holds the date, the feature, the version of the spec where there is one, the step, and time and tokens in all and for each agent.

- **CHECK-13-1** Generate a spec in feature F-31 → the one log file in the workspace gets an entry with date, feature, spec version, step, and time and tokens in all and for each agent
- **CHECK-13-2** Run an AI review, a check of a dev team's build, the check inside an own build and a check of existing tests, one each → the log holds one entry for each run
- **CHECK-13-3** Create missing tests for two capabilities → the log holds one entry for each capability
- **CHECK-13-4** Let the PM wait 10 minutes before answering during a logged run → the logged time does not include those 10 minutes
- **CHECK-13-5** Finish an own build → the entry for its check holds only the cost of the check, not that of the build itself

### CHECK-14 The log also says what a run brought
> Next to the cost, a log entry says how many findings led to a change and how many questions went to the PM. What can't be measured stands there as "not measured", never as an estimate, and a log that can't be written holds nothing up. No message mentions the log; the PM opens it or asks, for example "what did the AI reviews cost so far?"; when nothing was logged, the AI says so.

- **CHECK-14-1** Run an AI review where two findings lead to a change and one question goes to the PM → its log entry says 2 findings led to a change and 1 question
- **CHECK-14-2** Run a logged step where the tokens cannot be read → the entry says "not measured" for the tokens, never an estimate
- **CHECK-14-3** Run a generation while the log file cannot be written → the generation finishes as usual
- **CHECK-14-4** Read the messages of the logged steps → none of them mentions the log
- **CHECK-14-5** Ask "what did the AI reviews cost so far?" → the answer comes from the log and covers all features
- **CHECK-14-6** (decided by the build) Ask what the AI reviews cost when the log holds no entry → It says that nothing was logged so far

### CHECK-15 The PM starts the check of a build
> The PM starts the check for a feature that devs built, at any time after the spec was handed over, in their own words, for example "check what the devs built for F-31", or with `/spec-test`; the command alone asks what to check or create, and names what it could be about. It never starts by itself. Starting it is the PM's yes to reading the code. A feature that has no list of tests yet gets it first. When the code is not in the workspace, the check says so, names `/setup` and stops. For a released feature the PM has the existing tests checked again instead. Before the spec was generated, the check names the spec generation and stops. For an approved spec that nobody has started on, it names the plan or the handing over first, and the check once the devs have delivered. For a feature the pipeline itself builds, it says that this build checks itself, names the feature's next step and stops.

- **CHECK-15-1** After the spec of F-31 was handed to the devs, write "check what the devs built for F-31" → the check of the build starts, and reading the code is not asked about separately
- **CHECK-15-2** Start `/spec-test` with nothing after it → the AI asks what to check or create and names what it could be about
- **CHECK-15-3** Devs merge their work and the PM says nothing → no check starts
- **CHECK-15-4** Start the check for a feature that has no list of tests yet → the list is written first, then the check runs
- **CHECK-15-5** Start the check when the code is not in the workspace → it says so, names `/setup`, stops and gives no verdict
- **CHECK-15-6** Ask to check the build of a released feature → the PM is pointed to checking the existing tests again, and no check of a dev team's build runs
- **CHECK-15-7** (decided by the build) Start the check for a feature whose spec was not generated yet → It says that the spec comes first, names the spec generation and stops
- **CHECK-15-8** (decided by the build) Ask for the check of a feature the pipeline itself built → It says that this build checks itself, names the feature's next step and stops
- **CHECK-15-9** Ask for the check of a feature whose spec is approved and that nobody has started on → it names the plan or the handing over first, and the check once the devs have delivered

### CHECK-16 What is checked
> The check looks at the newest state of the branch that features are merged into, or at another branch the PM names; the result says which state it was. The PM can limit it to a part of the feature, for example when the devs delivered only some of it; the rest stays unchecked and is no gap. A branch or a part that doesn't exist: the check says so, names what there is, and checks nothing; the same goes when only one of several code repos lacks the branch. A branch that holds nothing of the feature: it says so in one line and asks for the right one. For a feature that changes no behaviour, the tests of its criteria are checked.

- **CHECK-16-1** Start the check without naming a branch → it looks at the newest state of the branch features are merged into, and the result names the branch and the state
- **CHECK-16-2** Start the check and name another branch → it looks at the newest state of that branch, and the result names it
- **CHECK-16-3** Say "check only the login" → only the tests of the login get a verdict, and nothing else counts as a gap
- **CHECK-16-4** Name a branch that does not exist → the check says so, names the branches there are and checks nothing
- **CHECK-16-5** Name a part the feature does not have → the check says so, names the parts there are and checks nothing
- **CHECK-16-6** Name a branch that holds nothing of the feature → the answer is one line that asks for the right branch, with no list of gaps
- **CHECK-16-7** Start the check for a feature that changes no behaviour → the tests of its acceptance criteria are checked
- **CHECK-16-8** (decided by the build) Start the check for a feature spread over two code repos where the named branch exists in only one → It names what branches there are in the repo that lacks it and stops before anything is checked

### CHECK-17 The check only reads
> The check of a dev team's build changes no code and writes nothing into the devs' tickets, so it also works for a repo the AI may not change.

- **CHECK-17-1** Run the check of a dev team's build and compare the code repo before and after → no file is changed
- **CHECK-17-2** Run the check of a feature whose work the devs track in tickets → nothing is written into the tickets
- **CHECK-17-3** Run the check for a repo the AI may not change → the check runs through and gives its verdicts

### CHECK-18 One verdict per test
> An AI gives each test one verdict: as expected, deviation, partly, not built, spec unclear, or can't be told from the code. Every verdict names the place in the code, and "not built" names where it was searched; without that the verdict is "can't be told from the code". A gap is a failed test or the verdict deviation, partly or not built. "Spec unclear" is a question to the PM, and "can't be told from the code" goes onto the list for testing by hand; neither is a gap.

- **CHECK-18-1** Finish a check → every checked test has exactly one of: as expected, deviation, partly, not built, spec unclear, can't be told from the code
- **CHECK-18-2** Read any verdict other than "can't be told from the code" → it names the place in the code, or for "not built" where it was searched
- **CHECK-18-3** Let the AI find no place to name for a test → its verdict is "can't be told from the code"
- **CHECK-18-4** Finish a check with one test each of deviation, partly and not built, and one failed test → all four are listed as gaps
- **CHECK-18-5** Finish a check with one "spec unclear" and one "can't be told from the code" → the first is a question to the PM, the second is on the list for testing by hand, and neither is a gap

### CHECK-19 Only the spec says what is expected
> The expected result comes only from the spec and its tests; a ticket that says "done" is no proof. Code that is stricter than the spec is a deviation. Code that does more than the spec says is a question to the PM; when the PM wants it gone, it goes onto the out-of-scope list, so the next list of tests holds a test that it is left out. For a test marked as unclear the check says what the code does, so that the PM can take it over as the answer.

- **CHECK-19-1** Check a behaviour the devs' ticket marks "done" but the code does not have → the verdict is "not built"
- **CHECK-19-2** Check code that refuses something the spec allows → the verdict is deviation
- **CHECK-19-3** Check code that does something the spec does not mention → the PM gets a question about it
- **CHECK-19-4** Check a test that is marked as unclear → the message says what the code does, so the PM can take it as the answer
- **CHECK-19-5** Say that the PM wants the extra behaviour of the code gone, then read the next list of tests → it holds a test that this behaviour is left out

### CHECK-20 The PM sees only the gaps
> The message says in one line how many tests are as expected and then lists the gaps and the questions, numbered, in plain words: what the spec says, what the product does, what it means for a user, and a suggestion. Places in the code come only when the PM asks.

- **CHECK-20-1** Finish a check with 12 tests as expected and 2 gaps → one line says that 12 are as expected, and only the 2 gaps are listed
- **CHECK-20-2** Read a listed gap → it says in plain words what the spec says, what the product does, what it means for a user, and a suggestion, numbered
- **CHECK-20-3** Read the message without asking for places in the code → it names no file
- **CHECK-20-4** Ask where gap 1 is in the code → the AI names the place

### CHECK-21 The spec is right, or the build is right
> The PM decides this for each gap, and one message can answer all, for example "1 2 spec, 3 build"; "ok" takes every suggestion, "you decide" takes the one for that gap, and a number that doesn't exist is named while the other answers count. The spec is right: the gap goes onto a list for the devs, ready to be copied, with what is expected and where the code differs; it is then with the devs and no longer open. In the pipeline's own build there is no such list: the gap stays open until the fix passed. The build is right: this becomes a decision in the module file, and the spec and its tests are generated again. A question is answered in the same message, and its answer becomes a decision in the same way. A gap or a question the PM doesn't answer stays open and comes again in the next check and at the release.

- **CHECK-21-1** With three gaps, answer "1 2 spec, 3 build" → all three are settled as said
- **CHECK-21-2** Answer "ok" to a list of gaps → every suggestion is taken
- **CHECK-21-3** With three gaps, answer "1 spec, 7 spec" → 1 is settled and the message names that there is no 7
- **CHECK-21-4** After a dev team's check answer "1 spec" → gap 1 goes onto a list for the devs, ready to copy, with what is expected and where the code differs, and counts as with the devs, not open
- **CHECK-21-5** Answer "1 build" → it becomes a decision in the module file, and the spec and its tests are generated again with what the build does
- **CHECK-21-6** Answer a question of the check → the answer becomes a decision in the module file in the same way
- **CHECK-21-7** Answer only one of two gaps, then check again → the unanswered gap comes again, and at the release
- **CHECK-21-8** Leave a question of the check unanswered and check again → the question comes again
- **CHECK-21-9** In an own build answer "1 spec" → no list for the devs is made, and the gap stays open until the fix passed
- **CHECK-21-10** With three gaps, answer "2 you decide" → gap 2 is settled by its suggestion

### CHECK-22 The PM can overrule every verdict
> The PM can overrule any verdict, for example "4 is built by now" or "5 is fine". It then counts as the PM says, without a new check and without a reason, and is not checked again unless its test changes, also not with "check everything", not after the release and not when the build is thrown away.

- **CHECK-22-1** Say "4 is built by now" → test 4 counts as fulfilled, without a new check and without a reason being asked
- **CHECK-22-2** After overruling test 4, ask to "check everything" → test 4 is not checked again
- **CHECK-22-3** After overruling a test, release the feature and check its capability again → the overruled test is not checked
- **CHECK-22-4** Change the behaviour of an overruled test so that the test changes, then check → the changed test is checked again
- **CHECK-22-5** Overrule a test of a build, throw the build away and check again → the overruled test is not checked

### CHECK-23 A short list for testing by hand
> What neither a computer nor reading the code can settle goes onto a short list for testing by hand, for the PM or the QA team. It holds nothing up.

- **CHECK-23-1** Finish a check with a test that neither a computer nor reading the code can settle → it stands on a short list for testing by hand
- **CHECK-23-2** Start the release or choose push while points are on the list for testing by hand → neither is held up by them

### CHECK-24 A check can be run again
> Each run is saved with its date, the state of the code and all verdicts; an earlier one is never overwritten. A later run checks only the tests that are not as expected, were never checked, or changed since; "check everything" goes through all. When nothing is left to check, the check says so, names "check everything" and saves no new run. It says what is closed since the last run and what is still open. Runs and overruled verdicts lie in the feature folder while the feature is open; for released behaviours they lie in one place in the workspace, where the release takes over the last results of the feature; its runs stay in the closed folder. The runs of a build that was thrown away no longer count.

- **CHECK-24-1** Run a check → a file is saved with its date, the state of the code and all verdicts
- **CHECK-24-2** Run a second check → the file of the first run is unchanged
- **CHECK-24-3** After the devs' fixes run the check again → only tests not as expected, never checked or changed since are checked, and the message says what is closed and what is still open
- **CHECK-24-4** Say "check everything" → all tests that are not overruled are checked
- **CHECK-24-5** Run a check while the feature is open, then release it → the last results stand in the one place in the workspace for released behaviours, and the runs stay in the closed folder
- **CHECK-24-6** (decided by the build) Run the check again when every test was as expected and none changed → It says that there is nothing to check and names "check everything"; no new run is saved
- **CHECK-24-7** Throw away a build that has saved check runs, then build and check again → a test that was as expected only in the thrown-away build is checked again

### CHECK-25 Every build of the pipeline is checked
> Every build of the pipeline checks its result against the list by itself, after all tasks are built and before the review of the whole change. The builders get the list together with the spec, as a dev team does. In a round of changes only the tests of the changed and affected behaviours are checked again. A check that was cut off goes on with the tests that have no result yet.

- **CHECK-25-1** Finish the last task of a build → the result is checked against the list of tests, before the review of the whole change, without the PM starting it
- **CHECK-25-2** Look at what a builder of a task is given → it gets the list of tests together with the spec
- **CHECK-25-3** Run a round of changes that changes one behaviour → only the tests of the changed and affected behaviours are checked again
- **CHECK-25-4** Cut a build off in the middle of its check and start it again → the check goes on with the tests that have no result yet

### CHECK-26 Functional tests
> In the pipeline's own build each test on the list becomes a test that a computer runs, a functional test, wherever that is possible. It uses the product from the outside, as a user or another program does, so that it still holds when what is behind it is rewritten. Functional tests lie in the code repo, carry the ID of their test on the list, and stay there; when a test on the list changes, its functional test changes with it. What holds here for functional tests holds for the performance tests on the list too, except the proof on the old product. A script checks that every test on the feature's list has a functional or performance test, a verdict or a place on the list for testing by hand, or is marked as overruled or skipped. The script also names each functional test in the repo whose ID stands on no list.

- **CHECK-26-1** Finish a build where a test can be run by a computer → the code repo holds a functional test for it that carries its ID and uses the product from the outside
- **CHECK-26-2** Replace the code behind a behaviour while screens, commands and outputs stay the same → its functional test passes unchanged
- **CHECK-26-3** Change a test on the list in a later round or feature → its functional test changes with it
- **CHECK-26-4** Finish a build with a performance test on the list → it lies in the code repo, carries its ID and runs like the functional tests, without having to fail on the product as before
- **CHECK-26-5** Finish a build → every test on the list has a functional or performance test, a verdict or a place on the list for testing by hand, or is marked as overruled or skipped
- **CHECK-26-6** Leave one test on the list with none of these → the script reports it as not covered
- **CHECK-26-7** Put a functional test into the repo whose ID stands on no list → the script names it

### CHECK-27 Another AI makes a test runnable
> The AI that makes a test runnable is not the one that built the code. It may add how to reach a result, never change what must come out. When the session cannot start another AI, the one that built the code does it after the build, and the message at the end says so.

- **CHECK-27-1** Finish a build in a session that can start another AI → the functional tests are made by an AI other than the one that built the code
- **CHECK-27-2** Let the AI that makes a test runnable find that the product gives another result than the list → the expected result of the test stays the one on the list
- **CHECK-27-3** Finish a build in a session that cannot start another AI → the builder makes the tests runnable after the build, and the message at the end says so

### CHECK-28 A functional test proves something
> A functional test that something new works must fail on the product as it was before the feature. One that passes there proves nothing and is made again, unless it checks what a changed behaviour promised already. A test for what must not work can pass there; where possible it first shows that the allowed way works.

- **CHECK-28-1** Run a new functional test for something new on the product as it was before the feature → it fails there
- **CHECK-28-2** Let such a test pass on the product as it was before → it is made again and not kept as proof
- **CHECK-28-3** Make a test that a shortcut is not allowed, which also passes on the old product → it is accepted
- **CHECK-28-4** Read such a test for what must not work, where the allowed way can be used → it first shows that the allowed way works
- **CHECK-28-5** Run a new functional test for something a changed behaviour promised already on the product as it was before, where it passes → it is kept

### CHECK-29 A verdict where a computer can't run a test
> Where a computer can't run a test, for example because it is about what an AI does, an AI reads the code and gives one of the verdicts of the check for a dev team's build. When the product can't be started for tests at all, every test gets a verdict, and the message at the end of the build says so.

- **CHECK-29-1** Finish a build with a test about what an AI does → an AI reads the code and gives it one verdict of those of a dev team's check
- **CHECK-29-2** Finish a build whose product cannot be started for tests → every test gets a verdict, and the message at the end says so

### CHECK-30 Gaps go back to the build
> In the pipeline's own build a gap goes back to the build, which fixes the code; this repeats until no gap is left, up to three rounds. What is open then goes to the PM at the end. After a round all functional tests run again; a verdict is given again only for a test that had a gap or whose place in the code was touched. When the fixes after the review of the whole change touched the place of a verdict, it is given once more, and a gap found then goes to the PM at the end. Behaviours of a skipped task or a refused action are no gaps: their tests are marked "skipped", get no functional test and hold nothing up, and the message names them.

- **CHECK-30-1** Build a behaviour differently from the spec → the gap goes back to the build and is fixed before the message at the end
- **CHECK-30-2** Leave a gap that the build cannot fix → after three rounds the build tries no further and names the gap to the PM
- **CHECK-30-3** Fix a gap in a round → all functional tests run again, and a verdict is given again only for tests that had a gap or whose place in the code was touched
- **CHECK-30-4** Let the fixes after the review of the whole change touch the place of a verdict → the verdict is given again, and a gap found then goes to the PM at the end
- **CHECK-30-5** Skip a task of a build → its tests are marked "skipped", get no functional test, are no gaps, and the message names the behaviours
- **CHECK-30-6** Refuse an action a behaviour needs → its tests are marked "skipped" and hold nothing up

### CHECK-31 The build never changes what a test expects
> When the build thinks a test is wrong, the spec decides: a test that goes against the spec is corrected by the AI that made it runnable; when it fits the spec, the code changes. When the spec doesn't settle it, or the PM ignored the question before, the test counts as unclear: the build decides, goes on without stopping and names it at the end as a question. What the build decided is then the expected result until the PM answers otherwise. It stands on the list, marked as decided by the build, and goes into the module file and the spec like its other decisions, so the question is no longer open. A result the spec settles is never changed by the build.

- **CHECK-31-1** Let a functional test go against the spec → the AI that made it runnable corrects the test
- **CHECK-31-2** Let the build think a test is wrong that fits the spec → the code is changed, not the expected result
- **CHECK-31-3** Build a feature with a test whose result the spec does not settle → the build decides, goes on without stopping and names it at the end as a question
- **CHECK-31-4** Look at the list after the build decided a result → the result stands there, marked as decided by the build
- **CHECK-31-5** Look at the module file and the spec after that build → the decision stands there like the other decisions of the build, and the point is no longer an open question
- **CHECK-31-6** Build a feature with a question the PM ignored → the test counts as unclear and the build decides it
- **CHECK-31-7** Answer the question of the build differently at its end → the PM's answer becomes the expected result

### CHECK-32 Which behaviours have no test
> Asked for it, the AI shows for each capability how many behaviours have tests and how many don't; a script counts them. Nothing reminds the PM of missing tests.

- **CHECK-32-1** Ask "which behaviours have no test?" → for each capability the AI shows how many behaviours have tests and how many don't, matching the documentation of the product
- **CHECK-32-2** Work through other steps while behaviours have no test → no message reminds the PM of it

### CHECK-33 Missing tests are created on request
> The PM can have the missing tests for existing behaviours created at any time, for all or for named capabilities, in their own words, for example "the missing tests for the idea backlog", or with `/spec-test`. It never starts by itself and needs no feature. Before it begins, the AI says how many behaviours it is about and that it takes long and costs a lot, and waits for one yes, which also covers reading the code. Behaviours that have tests are left alone; when all have some, the AI says so and creates nothing. Without a docs tree the AI names the onboarding, which comes first. A capability that doesn't exist: the AI says so, names what there is, and does nothing.

- **CHECK-33-1** Say "the missing tests for the idea backlog" → the AI says how many behaviours it is about and that it takes long and costs a lot, and waits for a yes
- **CHECK-33-2** Start `/spec-test` and ask for the missing tests for all capabilities → the same message with number and cost comes before anything is created
- **CHECK-33-3** Answer no to that message → no test is created and no code is read
- **CHECK-33-4** Answer yes → the tests are created, and reading the code is not asked about separately
- **CHECK-33-5** Say yes to the missing tests for one capability → behaviours of other capabilities get no test
- **CHECK-33-6** Ask for missing tests of a capability where some behaviours already have tests → those tests stay as they are
- **CHECK-33-7** Ask for missing tests while no feature is open → they are created
- **CHECK-33-8** Ask for missing tests in a product without documentation of its behaviours → the AI names the onboarding as coming first and creates nothing
- **CHECK-33-9** Ask for a capability that does not exist → the AI says so, names the ones there are and does nothing
- **CHECK-33-10** Finish any step while behaviours have no test → no creating of missing tests starts by itself
- **CHECK-33-11** (decided by the build) Ask for missing tests when every behaviour already has one → It says that no behaviour is without tests and creates nothing

### CHECK-34 One capability after the other
> The missing tests are created one capability after the other; each is finished before the next begins. The PM can stop after any; what is finished stays, and a later start goes on with the rest.

- **CHECK-34-1** Create missing tests for three capabilities → the tests of the first are finished before the second begins
- **CHECK-34-2** Stop after the second of five capabilities and start again later → the tests of the first two are kept and the run goes on with the third

### CHECK-35 Not taken from the code
> The test engineer writes the missing tests by the same rules as for a spec, from the docs tree and the constitution, never from the code. They are then made runnable or get a verdict, as in the pipeline's own build; for code in a repo the AI may not change there are only verdicts.

- **CHECK-35-1** Create missing tests where the code does something other than the documentation says → the test expects what the documentation says
- **CHECK-35-2** Create missing tests in a repo the AI may change → each gets a functional or performance test where a computer can run it, else a verdict
- **CHECK-35-3** Create missing tests for code in a repo the AI may not change → there are only verdicts, and no file is written in that repo

### CHECK-36 Unclear points in one message per capability
> Where the docs tree doesn't say what an existing behaviour is expected to do, the AI looks up what the product does today and shows it as a suggestion, for example "a deleted idea can't be brought back; is that right?". The points of a capability come in one message, numbered; "ok" confirms all, and the PM can answer only some; "you decide" confirms nothing. What the PM confirms makes the docs tree more precise, in behaviour and never in technical detail. An ignored point is noted in the workspace, isn't asked again and gets no test, because the tests next to the docs tree hold only settled results.

- **CHECK-36-1** Create missing tests for a behaviour whose expected result the documentation does not say → the AI shows what the product does today as a suggestion before a test exists
- **CHECK-36-2** Let a capability have three such points → they come in one message, numbered
- **CHECK-36-3** Answer "ok" → all points are confirmed and stand in the documentation of the product on the branch of the run, with their tests
- **CHECK-36-4** Read the confirmed points in the documentation → they name no file, function or table
- **CHECK-36-5** Answer only point 1 of three → point 1 is confirmed, and the other two are noted in the workspace as ignored and get no test
- **CHECK-36-6** Run the missing tests again after ignoring a point → the point is not asked again
- **CHECK-36-7** (decided by the build) Answer a point with "you decide" → The point stays unconfirmed: nothing enters the documentation, and it gets no test

### CHECK-37 When an existing behaviour is different
> When the product does something else than the docs tree says, the PM decides as with other gaps. The product is right: the docs tree is corrected. The docs tree is right: it is a bug, which is not fixed here; the PM can have it noted as an idea, and its test waits outside the runs until it is fixed, so that it blocks no merge. The idea names the waiting test, and the feature that fixes the bug brings it back into the runs. The PM can also overrule it.

- **CHECK-37-1** Create or check tests where the product does something other than the documentation says → the PM is shown the difference and decides which is right
- **CHECK-37-2** Answer that the product is right → the documentation of the product is corrected
- **CHECK-37-3** Answer that the documentation is right → no code is changed, and the test waits outside the runs
- **CHECK-37-4** Open a merge request while such a test waits → the test blocks no merge
- **CHECK-37-5** After that answer, say to note it as an idea → the idea names the waiting test
- **CHECK-37-6** Release a feature that was started from that idea and fixes the bug → the waiting test is back in the runs
- **CHECK-37-7** Say that the difference is fine → it counts as overruled and is not listed as a gap again

### CHECK-38 One merge request for the missing tests
> The tests and the corrections of the docs tree of one run lie on a branch of their own and come, after the PM's yes to the push, in one merge request. The message names the corrected behaviours; the knowledge scan doesn't run, the next docs tree check covers them. When an open feature changes the same behaviours, its tests replace these once it is merged.

- **CHECK-38-1** Finish one run of missing tests with corrections and confirm the push → all tests and corrections stand in one merge request from a branch of their own, naming the corrected behaviours
- **CHECK-38-2** Finish a run and do not say yes to the push → nothing is pushed
- **CHECK-38-3** Look at the base branch before the PM merges → nothing of the run has reached it
- **CHECK-38-4** Finish such a run → no candidates for the constitution are proposed
- **CHECK-38-5** Merge an open feature that changes a behaviour which a run also wrote tests for → the tests of the feature replace those of the run

### CHECK-39 Existing tests can be checked again
> The PM can have the tests of a capability or of the whole product checked again at any time, also for a product that devs build, for example "check the idea backlog against the code". A capability that doesn't exist: the AI says so, names what there is, and checks nothing. No behaviour of it has tests: the AI says so and offers the missing tests. Starting it is the yes to reading the code. The functional and performance tests are run, the other tests get a verdict by reading the code, and the PM sees the gaps in the same form as in the check of a dev team's build. Gaps are handled as "When an existing behaviour is different" says, and corrections of the docs tree reach the repo as "One merge request for the missing tests" says; so does taking a waiting functional test out of the runs. Without either nothing is written into a repo.

- **CHECK-39-1** Say "check the idea backlog against the code" → every test of that capability gets a passed or failed run or a verdict, except overruled and waiting ones, and reading the code is not asked about separately
- **CHECK-39-2** Ask to check the tests of the whole product → the tests of all capabilities are run or judged
- **CHECK-39-3** Ask to check existing tests of a product that devs build → the check runs and the PM sees the gaps numbered, in the same form as after a dev team's check
- **CHECK-39-4** Find a gap in such a check → the PM chooses whether the product or the documentation is right
- **CHECK-39-5** Finish such a check with no correction of the documentation and no waiting test to take out of the runs → nothing is written into any code repo
- **CHECK-39-6** Confirm a correction of the documentation in such a check and say yes to the push → it comes in one merge request from a branch of its own
- **CHECK-39-7** In such a check say the documentation is right for a failed functional test, and say yes to the push → taking the waiting test out of the runs comes in one merge request from a branch of its own
- **CHECK-39-8** Ask to check the tests of a capability that does not exist → the AI says so, names the capabilities there are and checks nothing
- **CHECK-39-9** Ask to check a capability of which no behaviour has tests → the AI says so and offers to create the missing tests
