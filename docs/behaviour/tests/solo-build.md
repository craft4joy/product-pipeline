# Tests: Solo build

### SOLO-1 Planning is a step of its own
> The PM starts the plan step after approving the spec. A PM who hands the spec to a dev team does not start it. Starting it counts as the PM's approval of the spec; open questions still in the spec are asked like gaps, before the plan is approved, except those the PM ignored by going on without answers. Without a generated spec, the plan step says so, names the step that is due and stops.

- **SOLO-1-1** Start the plan step after the spec was generated → it counts as approval of the spec
- **SOLO-1-2** Start the plan step with an open question that was neither answered nor ignored → it is asked before the plan is approved
- **SOLO-1-3** Start the plan step with an ignored question → it is not asked
- **SOLO-1-4** Start the plan step without a generated spec → it names the step that is due and stops
- **SOLO-1-5** Hand the approved spec to a dev team → no plan is made

### SOLO-5 Gaps in the spec are asked before the plan is approved
> A gap or contradiction in the spec that the plan step finds is sorted into the four kinds of points; one of the kind "Questions" is put to the PM before the PM is asked to approve the plan. The answer, or the AI's call, goes into the module file, the AI generates the spec again at once, and the plan step goes on, without a new AI review and without a new approval of the spec. A technical point a user would not notice is an AI's call that stands in the plan.

- **SOLO-5-1** Let the plan step find as a gap a question the PM ignored → it does not ask it, and the build decides it

### SOLO-19 Test-first
> For every task the test is written first, seen to fail, and then made to pass. Before the code of a task is written, the build creates, changes and deletes tests without telling the PM, because a changed behaviour needs different tests; it touches only the tests that the changed behaviour needs. A test that no longer runs in GitHub because of this stands in the message at the end. This is about the builders' own tests; the functional tests are made after the tasks, as "Another AI makes a test runnable" says. Where a test makes no sense, for example for a settings file, the build decides that itself and saves the decision.

- **SOLO-19-1** Watch a task of a build → its test is written and seen to fail before the code that makes it pass
- **SOLO-19-2** Change a behaviour that has builder tests → the build changes those tests without telling the PM and touches no others
- **SOLO-19-3** Look at the order of a build → the functional tests are made after the tasks, not before
- **SOLO-19-4** Let a change make a test drop out of the run in GitHub → the message at the end names it
- **SOLO-19-5** Build a task where a test makes no sense, such as a settings file → the build decides that itself and saves the decision

### SOLO-21 The spec stays unchanged during the build
> The build changes neither the spec nor the module files while it runs, up to the end of the last review. The one exception is a feature from before there were lists of tests: when its list is written during the build, its spec may change with it.

- **SOLO-21-1** Let the build decide an unclear test during its check → the spec and module files stay unchanged until the last review has ended
- **SOLO-21-2** Look at the spec and the module files while the build of a feature that has its list of tests runs, up to the end of the last review → neither has changed
- **SOLO-21-3** Let the list of a feature from before there were lists be written during its build, with a finding that changes the spec → the spec changes with it

### SOLO-26 One review of the whole change
> In both ways of building, one new reviewer on the most capable AI model checks the whole change at the end. It comes after the build was checked against its spec. The reviewers of the AI review are not used. When the session cannot start another AI, the AI that built everything does this review itself, and the message at the end says so.

- **SOLO-26-1** Finish a build → the review of the whole change comes after the build was checked against its spec, by one new reviewer on the most capable model
- **SOLO-26-2** Finish a build in a session that cannot start another AI → the building AI reviews itself and the message says so
- **SOLO-26-3** Finish a build → neither the builder check nor the spec reviewer of the AI review is used for the review of the whole change

### SOLO-30 Message at the end of the build
> The build ends with a message that holds all its decisions in the order they were made, each with what it costs if it is wrong, all deferred points, and the name of the branch. It also names the tasks that were skipped and the behaviours of the spec that are missing because of them or because of an action the PM refused, and each new or changed test that is now left out of the run in GitHub, with why. It says in one line how many tests of the list a computer ran and how many an AI judged; open gaps stand there numbered, in the same form as in the check of a dev team's build, with the questions the build decided itself and the short list for testing by hand.

- **SOLO-30-1** Finish a build → the message says in one line how many tests of the list a computer ran and how many an AI judged
- **SOLO-30-2** Finish a build with open gaps and questions the build decided → the message lists the gaps numbered, in the form of a dev team's check, with those questions and the list for testing by hand
- **SOLO-30-3** Finish a build without any gap → the message holds one line about the check and no list of gaps
- **SOLO-30-4** Finish a build with decisions, deferred points and a skipped task → the message holds the decisions in order with what each costs if wrong, the deferred points, the branch name, the skipped tasks and their missing behaviours

### SOLO-31 All tests run once more at the end
> Before the PM is asked how to go on, all tests run once more. When they fail, the message at the end holds the failures, the PM is not asked how to go on, and nothing is merged or pushed. The PM says what to do; the failures are fixed in the worktree and all tests run again, until they pass. This also holds for failures the PM accepted before the first task and for those of a skipped task. An open gap of the check against the spec holds the choices back in the same way until the PM decides it: "the spec is right" starts another fix, "the build is right" changes the spec, and an overruled gap no longer counts. What a skipped task or a refused action left out is no gap and has no functional test, so it holds nothing back. An overruled functional test is taken out of the runs, and the feature folder keeps that the PM overruled it. When a test cannot be made to pass, the message names the ways that are left: solve the cause, merge by hand, or throw the build away.

- **SOLO-31-1** Finish a build with an undecided gap → the PM is not offered push or keep, and nothing is pushed or merged
- **SOLO-31-2** Answer "the spec is right" → another fix starts
- **SOLO-31-3** Answer "the build is right" → the spec is changed
- **SOLO-31-4** Answer "1 is fine" for the only gap → the choices come
- **SOLO-31-5** Finish a build with a skipped task and passing tests → the choices come
- **SOLO-31-6** Overrule a functional test → it is taken out of the runs and the feature folder keeps that the PM overruled it
- **SOLO-31-7** Let a test fail that cannot be made to pass → the message names solving the cause, merging by hand or throwing the build away, and offers no push
- **SOLO-31-8** Let a test fail at the last run, also one the PM accepted before the first task → the message holds the failure and nothing is merged or pushed until all tests pass

### SOLO-32 Two choices at the end
> After the message the PM chooses one of two ways: push, or keep the branch as it is. Push creates the merge request, or updates it when it is already open; it is the PM's yes to both the push and the merge request, and the AI does both without a second question. When the AI can only give the PM a link to create the merge request, it counts as created once the PM says so. Before the PM has chosen, nothing is pushed. No step of the pipeline merges a feature branch into the base branch.

- **SOLO-32-1** Finish a build with an open gap → the message offers neither push nor keep

### SOLO-33 Decisions a user would notice reach the docs tree
> Before the docs tree check runs, and before a round of changes is checked, the AI writes those decisions of the build that a user would notice into the right module file, marked as the AI's call and without a reason of the AI, and the spec is generated again. A behaviour that was not built, because its task was skipped or the PM refused an action, is marked so in the module file and leaves the spec; it comes back when it is built after all, because the marks are brought in line with what is built before each check. This new version needs no new AI review, no new approval and no new plan. Technical decisions stay only in the feature folder. When there is no such decision and every behaviour was built, the module files and the spec do not change. A decision a user would notice changes what a person using the product sees, can do or is refused. When no module fits, it goes into a new module. The PM can reject such a decision like any other change after the build; the PM's decision then replaces the AI's call. When generating the spec brings up an open question or a problem that cannot be fixed without the PM, the push waits for the answer. A new finding of the test engineer is no such question: its test is marked as unclear, the build decides, and the message at the end names it.

- **SOLO-33-1** Let a build decide something a user would notice, then choose push → the decision stands in a module file as the AI's call and the spec is generated again before the documentation check
- **SOLO-33-2** Skip a task, then choose push → its behaviour is marked as not built and leaves the spec
- **SOLO-33-3** Let that generation bring a new finding of the test engineer → the push does not wait, the test is marked as unclear and the message at the end names it
- **SOLO-33-4** Let that generation bring an open question that is not from the test engineer → the push waits for the answer
- **SOLO-33-5** Let a build make only technical decisions → the module files and the spec do not change
- **SOLO-33-6** Build a behaviour that was marked as not built, then run the check → it comes back into the spec
- **SOLO-33-7** Let the spec be generated again with the build's decisions → no new AI review, approval or plan is asked
- **SOLO-33-8** A decision a user would notice fits no module → it goes into a new module

### SOLO-36 Thrown away only on request
> The work of a build is thrown away only when the PM asks for it in the conversation. The AI lists the branch, its commits and the worktree, and removes the work only after the PM typed "discard". Before it removes the worktree, it shows files that were never committed, also the names of those git ignores, unless an install or a build makes them again. The AI then removes the worktree and gives the PM the command that deletes the branch, because the git guardrails block it for the AI. The docs tree changes go with the branch. The constitution entries and rejected candidates, also those from the knowledge scan, stay in the feature folder, and the next build writes them again. A branch already pushed and its merge request stay, and so does a merge the PM made; the AI says so. The AI's calls of this build and the marks for what was not built leave the module files, and the spec is generated again when there were any; the next build starts from zero, with all tasks open, the way to build asked again and an empty list of decisions; the old list is kept apart. When the old branch still exists, the next build takes a new branch name.

- **SOLO-36-1** Throw away a build that had decided the result of an unclear test → the decision no longer stands as the expected result on the list
- **SOLO-36-2** (decided by the build) Throw away a build in which the PM had overruled a test → It still holds while the text of the test stays

### SOLO-45 Starting a finished build
> Starting a build whose tasks are all finished or skipped tries the skipped ones again, then runs the last tests and shows the message and the choices again, also when a merge request is open. When the PM has said that it is already merged, the build says so and names the release as the next step; a progress line still missing from a build that was cut off at its very end is made up for first.

- **SOLO-45-1** Start a build whose tasks are all finished while a gap is open → the message names the gap and the choices are not offered

### SOLO-54 One yes starts a round of changes
> The AI says in a few lines what changes and which behaviours it touches. After the PM's yes nothing more is asked until the choices come again, apart from the four reasons that stop every build. Everything a round has to ask, also what generating the spec or the docs tree would bring up, is asked before this yes; when a question comes up afterwards all the same, other than a new finding of the test engineer, which stops nothing, the round stops, saves it like any stop of a build, and goes on after the answer. This is about the steps before the tasks; while tasks are built, only the four reasons stop the build. The questions and stops the single steps have otherwise fall away: the plan step does not ask whether it may add the tasks, whether the plan is right or which way to build, and the module session and the spec's generation do not wait for the PM to start the next step. The module sessions of a round follow each other before the yes; the yes starts the spec's generation and everything after it. The tests before the first task are not run again, because all tests passed at the end of the build, except in a repo that gets its first task in the round. Without the yes nothing is changed; the wanted changes stay written down, and the choices come again; when the PM then chooses push or keep, they no longer count as open and stay written down as not built.

- **SOLO-54-1** Ask for a change after a build → the AI says what changes and which behaviours it touches and waits for a yes
- **SOLO-54-2** Say yes and let the generation bring a new finding of the test engineer → the round does not stop
- **SOLO-54-3** Say yes and let another question come up → the round stops, saves it and goes on after the answer
- **SOLO-54-4** Say no → nothing is changed, the wanted changes stay written down and the choices come again
- **SOLO-54-5** Say yes to a round → the plan step does not ask whether to add the tasks, whether the plan is right or which way to build
- **SOLO-54-6** Say no to a round and then choose push → the wanted changes stay written down as not built

### SOLO-56 Only the new tasks are built
> A round of changes adds its tasks to the feature's plan; finished tasks stay untouched. The build runs only the new tasks, in the same worktree, on the same branch and in the way of building already chosen. Like every build, it runs only in auto mode. The tests of the changed and affected behaviours are checked again. The new commits are reviewed once, with one fix pass, and then all tests run.

- **SOLO-56-1** Run a round of changes → only the new tasks are built, in the same worktree and branch
- **SOLO-56-2** Run a round of changes that changes one behaviour → only the tests of changed and affected behaviours are checked again, and no untouched behaviour gets a new verdict
- **SOLO-56-3** Run a round of changes → finished tasks stay untouched, and the new commits are reviewed once with one fix pass before all tests run
- **SOLO-56-4** Start a round outside auto mode → the build does not start

### SOLO-57 The choices come again after a round
> A round ends with a short message on what it changed and what the build decided itself, and with the same choices as before.

- **SOLO-57-1** End a round of changes with an open gap → the choices do not come before the PM decides it

### SOLO-61 No release before the merge
> When the pipeline built the feature and one of its branches is not merged, apart from a branch of the global constitution and a branch that changes nothing, the release names it, records nothing and stops; on a kept branch it first adds the docs tree when that is missing. When an unmerged branch already holds the docs tree, the release asks whether to push if a branch has no open merge request or has commits that were not pushed. A kept branch the PM already merged by hand, where only the docs tree waits, is the exception. The release does not look up whether a branch is merged: it asks the PM once for all branches of the build, unless the PM has already said so, and takes the PM's word. When the branch of a merged repo holds commits that did not reach the base branch, the release names them and asks before it records anything: they still have to be merged, they are merged all the same, or the feature is released without them. A build that is not finished and not merged is no kept branch: the release names the build as the next step, writes nothing and stops. A build is finished when its state is "build done" or "merge request created" and no wanted change is open; a round that was cut off and a build whose last tests failed are not. A plan whose build never began is no build, and the release goes the way without a build. A wanted change that is still open when every branch is merged does not hold the release up: what of it was not built is taken out of the module files again, the spec is generated again, and the message names it as a possible new feature. A build that is not finished but that the PM merged by hand is released like a kept branch merged by hand; what was not built is marked so and does not reach the docs tree. After "build discarded" the feature counts as one the pipeline did not build, also while the old branch still exists. When the push or the merge request of a kept branch that is not merged fails, the release shows why and forces nothing; the PM merges by hand or starts the release again.

- **SOLO-61-1** Start the release of an unmerged build with an open gap → it names the build as the next step, writes nothing and stops

### SOLO-72 A failed test is investigated
> When a test fails after its code was written, the build investigates the cause. A test is never made to pass by making it check nothing. When the investigation shows that the test is wrong, the build changes it without a question, except what a functional test expects, as "The build never changes what a test expects" says, and saves this as a decision with its why, which the message at the end holds like every other decision.

- **SOLO-72-1** Let a test fail after its code was written → the build looks for the cause and does not make the test check nothing
- **SOLO-72-2** The cause is a wrong builder test → the build changes it without a question and saves why as a decision
- **SOLO-72-3** The cause seems to be what a functional test expects → the expected result is not changed where the spec settles it
- **SOLO-72-4** Let the build change a builder test as wrong → the message at the end holds that decision with its why
