# Tests: Progress and next step

### NEXT-2 State and phase from the progress file
> A feature's state is read from the last relevant line of its progress file alone, except for a generated spec, where it also counts whether the spec was reviewed before; each state belongs to a phase (Spec, Build or Ship). The states from the written plan to the merge, and "build checked", belong to the phase Build.

- **NEXT-2-1** Ask where a feature stands whose last progress line is "build checked, 1 points open, 0 with the devs" → it is in the phase Build
- **NEXT-2-2** Ask where a feature stands that has a written plan → it is in the phase Build
- **NEXT-2-3** Ask where a feature stands whose spec was generated again after a review → the answer counts that it was reviewed

### NEXT-4 Only the build and the release commit
> The build and the release are the only steps that commit to a code repo, with five exceptions: bringing an entry forward; creating the missing tests for existing behaviours or correcting them after checking them again, on a branch of its own; and `setup` when it migrates, moves entries up, or brings or removes the test run in GitHub, each on a branch of its own; the fix of a failed run in GitHub, where "Where the fix is made" says; and bringing a merge request up to date when the PM says so; the migration also commits on the branches of open features. The release commits only what the docs tree check wrote (the docs tree, the product constitution with its glossary, and the rejected candidates), on the feature branch or on the branch it created for it, and entries for all products on a branch of the global constitution. After every other step, and for the changes in the workspace, the PM commits.

- **NEXT-4-1** Create missing tests with a correction → the AI commits them on a branch of their own, not on the base branch
- **NEXT-4-2** Run a check of a dev team's build → the AI commits nothing to a code repo
- **NEXT-4-3** Generate a spec → the AI commits nothing to a code repo
- **NEXT-4-4** Release a feature → the AI commits only what the documentation check wrote and entries for all products, on a branch
- **NEXT-4-5** Bring an entry forward, or let `setup` bring the test run → the commit is made on a branch of its own

### NEXT-5 Where a feature stands
> Asked about a feature, `ask-product-pipeline` answers with its ID and name, phase, state, next step and why, in one sentence. For a feature whose merge request is open it also names the result of the test run in GitHub. Where numbered choices are due, it shows the same choices, so the PM can also start them in a new session.

- **NEXT-5-1** Ask where a feature stands in a new session after a generation with open questions → the same three numbered choices are shown
- **NEXT-5-2** Ask about a feature whose merge request has only a failed performance test → the answer names that result and gives the merge as next step

### NEXT-6 All open features at a glance
> Asked for all features, it lists every open feature with ID, name, phase, state and next step, one line each, oldest first. While a test of its merge request, other than a performance test, fails in GitHub, the next step is the fix here too; the same goes for the other cases "States of the solo build" names for an open merge request.

- **NEXT-6-1** List all features while one merge request has only a failed performance test → its next step is the merge, not a fix
- **NEXT-6-2** List all features while one merge request has a failed functional test → its next step is the fix
- **NEXT-6-3** Ask for all features → every open one is listed with ID, name, phase, state and next step, one line each, oldest first

### NEXT-11 States of the solo build
> Four progress lines belong to the solo build, each with its next step. "Plan written": the PM approves the plan, which starts the build; after an interruption or a stop the PM starts the build again. "Build done": the PM chooses to push or to keep the branch; while the choice is open or after "keep", the next step names the ways on: start the build again to push or to change something, or start the release, which adds the docs tree to the branch before the PM merges. "Merge request created": the PM merges it, then starts the release; while a test of the merge request, other than a performance test, fails in GitHub, the next step is the fix, not the merge, with the words that start it, for example "fix the tests of F-26"; while the run is still going, it is to wait for it, and when the result can't be read, to look at it in GitHub before the merge; for a merge request in conflict with `main` it is the fix too. With the lock, for one behind `main` it is to bring it up to date, and while the merge request that brings the test run waits, it is to merge that one first. "Build discarded": the PM starts the build again, or changes the plan. A stopped build gets no line of its own; it shows as "plan written". The plan step writes "plan written"; the build writes the others, each right after it happened, and "build done" only when the last test run passed and no gap of the check against the spec is open; while one is open, the state stays "plan written", and the next step names the open gaps, also in a new session. A round of changes writes "plan written" again once its tasks are in the plan, then "build done", and "merge request created" after the push. The release writes "merge request created" when it created the merge request of a kept branch that is not merged. In a round, the next step of "plan written" is to start the build again, not to approve the plan; and while wanted changes are written down and still open, the next step is to start the build again, whatever the state says. With several repos, "merge request created" is written when all repos are done.

- **NEXT-11-1** Finish a build with an open gap, then ask where the feature stands in a new session → the state is "plan written" and the next step names the open gap
- **NEXT-11-2** Finish a build where the last tests pass and no gap is open → the progress file says "build done"
- **NEXT-11-3** Ask where a feature stands whose merge request has only a failed performance test → the next step is the merge
- **NEXT-11-4** Ask where a feature stands after the plan step → the state is "plan written" and the next step is the approval of the plan
- **NEXT-11-5** Ask after a build that was stopped → it shows as "plan written" and the next step is to start the build again
- **NEXT-11-6** Ask while the state is "build done" → the next step names starting the build again to push or change, or starting the release
- **NEXT-11-7** Ask while a merge request has a failed functional test → the next step is the fix, with the words that start it
- **NEXT-11-8** Ask while the run of a merge request is still going → the next step is to wait for it
- **NEXT-11-9** Ask when the result of the run cannot be read → the next step is to look at it in GitHub before the merge
- **NEXT-11-10** Ask when the merge request is in conflict with `main` → the next step is the fix
- **NEXT-11-11** Ask on a repo with the lock when the merge request is behind `main` → the next step is to bring it up to date
- **NEXT-11-12** Ask while the merge request that brings the test run is still open → the next step is to merge that one first
- **NEXT-11-13** Ask after a build was thrown away → the next step is to start the build again or change the plan
- **NEXT-11-14** Ask while wanted changes are written down and open → the next step is to start the build again
- **NEXT-11-15** Push a build over two repos where only one push succeeded → the state is not yet "merge request created"

### NEXT-12 After the approved spec, two ways
> After the first generation of the spec the next step is the AI review. With open questions, after the generation or after an AI review, it is the PM's answers together with a number, or the number for going on without answers. After an AI review without questions, and after the spec was generated again following a review, the next step is the PM's approval of the spec; then the PM starts the plan step or hands the spec and its list of tests to the devs. After an AI review without questions the message also says in one line that the PM can name a veto or a wish instead, with one of the two numbers. A feature whose plan step was never started goes from the approved spec to the check of the finished build, with the release as the way on without it. The check writes the line "build checked, <n> points open, <m> with the devs", counting gaps and questions, and writes it again after the PM's decision. While a point is open, the next step is the PM's decision on it, with the release as the way on; with gaps at the devs it is a new check after their fix, with the release as the way on without it; else it is the release.

- **NEXT-12-1** Generate a spec for the first time without open questions → the next step named is the AI review
- **NEXT-12-2** Generate a spec with open questions → the next step is the PM's answers with a number, or the number for going on without answers
- **NEXT-12-3** Approve the spec → the message offers the plan step or handing the spec and its list of tests to the devs
- **NEXT-12-4** Ask where a feature stands whose spec is approved and never planned → the next step is the check of the finished build, with the release as the way on without it
- **NEXT-12-5** Finish a check with 2 open points → the progress file says "build checked, 2 points open, 0 with the devs" and the next step is the PM's decision
- **NEXT-12-6** Decide "spec" for both gaps → the next step is a new check after the devs' fix, with the release as the way on without it
- **NEXT-12-7** Finish a check with no open point and nothing with the devs → the next step is the release
- **NEXT-12-8** Finish an AI review without questions → the next step is the approval of the spec, and one line says that the PM can name a veto or wish with 1 or 2
- **NEXT-12-9** Generate the spec again after a review → the next step is the approval of the spec, not another review

### NEXT-13 A spec generated after its approval does not send the feature back
> When the spec is generated again in the plan step, at the end of the build, in a round of changes, at the release or after a build was thrown away, the feature does not go back to the AI review; its next step stays the one it had.

- **NEXT-13-1** Answer "build" for a gap of a dev team's check → the feature does not go back to the AI review

### NEXT-15 Several steps with one number
> Where several steps can follow each other without the PM, the step that ends offers them as numbered choices. The PM answers with a number, and the AI runs the chosen steps one after the other until it needs the PM. Nothing runs that the PM did not choose. The choices come at three places only: after the last module, after a generation with open questions and after the AI review. With open questions, a third choice is to go on without answers.

- **NEXT-15-1** Generate a spec with open questions → three numbered choices are offered
- **NEXT-15-2** Finish a plan step, a build or a check → no numbered choices to run several steps are offered
- **NEXT-15-3** Choose 2 after the last module → generation and AI review run one after the other without the PM in between
- **NEXT-15-4** Finish the last module → the choices 1 and 2 are offered and nothing runs until the PM picks one
- **NEXT-15-5** Finish an AI review with questions → numbered choices are offered, among them going on without answers

### NEXT-16 An "ok" starts the next step
> Where only one step can follow, the PM's "ok" starts it, without a command. An "ok" to an approval that is due gives that approval. It does not start the release, and not a step where the PM has to choose between two ways, such as the plan step or the devs after the approved spec; there the PM says which. What the build asks before it starts stays as it is.

- **NEXT-16-1** Answer "ok" to a check with two gaps → both suggestions are taken and no other step, such as the release, starts
