# Progress and next step

Code: NEXT

Tells the PM where a feature stands and what comes next, and ends every step by naming the next one.

### NEXT-1 Progress file
Each step that works on a feature appends one line to the feature's progress file when it finishes, naming what is done in fixed words; earlier lines are never rewritten, and approvals get no line.

### NEXT-2 State and phase from the progress file
A feature's state is read from the last relevant line of its progress file alone, except for a generated spec, where it also counts whether the spec was reviewed before; each state belongs to a phase (Spec, Build or Ship). The states from the written plan to the merge, and "build checked", belong to the phase Build.
Added value: the overview stays readable when later phases join the pipeline.

### NEXT-3 Every step names the next one and stops
Every step ends by naming the next step in words, including an approval that is due first, then stops; the next step starts only when the PM starts it, by its command, by "ok" or by a number where choices are offered. From one module to the next, the PM's agreement is that start, and the step names the module; from the plan to the build, the PM's approval of the plan is that start; in a round of changes after the build, the PM's one yes is that start for all its steps.
Added value: the PM never wonders what to do now.
Follows: The PM does not have to remember or look up anything

### NEXT-4 Only the build and the release commit
The build and the release are the only steps that commit to a code repo, with five exceptions: bringing an entry forward; creating the missing tests for existing behaviours or correcting them after checking them again, on a branch of its own; and `setup` when it migrates, moves entries up, or brings or removes the test run in GitHub, each on a branch of its own; the fix of a failed run in GitHub, where "Where the fix is made" says; and bringing a merge request up to date when the PM says so; the migration also commits on the branches of open features. The release commits only what the docs tree check wrote (the docs tree, the product constitution with its glossary, and the rejected candidates), on the feature branch or on the branch it created for it, and entries for all products on a branch of the global constitution. After every other step, and for the changes in the workspace, the PM commits.

### NEXT-5 Where a feature stands
Asked about a feature, `ask-product-pipeline` answers with its ID and name, phase, state, next step and why, in one sentence. For a feature whose merge request is open it also names the result of the test run in GitHub. Where numbered choices are due, it shows the same choices, so the PM can also start them in a new session.
Added value: the PM picks up where the PM left off, without remembering it.
Follows: The PM does not have to remember or look up anything

### NEXT-6 All open features at a glance
Asked for all features, it lists every open feature with ID, name, phase, state and next step, one line each, oldest first. While a test of its merge request, other than a performance test, fails in GitHub, the next step is the fix here too; the same goes for the other cases "States of the solo build" names for an open merge request.
Added value: the PM sees the work at a glance.

### NEXT-7 Which skill fits
When the PM describes a situation instead of naming a feature, it names the skill that fits and why. It names the idea backlog and its skill `backlog` when the PM describes having an idea or not knowing what to do next. It names `writing-for-agents` when the PM describes wanting to write or change a skill of their own; in a workspace that is not set up it names `setup`. Asked what comes next without an open feature, it names the choice of what comes next in the idea backlog, next to the broad step, when there are ideas.
Added value: the PM does not have to know all skills.
Follows: The PM does not have to remember or look up anything

### NEXT-8 Only reads, only on request
`ask-product-pipeline` writes nothing and runs only when the PM starts it.

### NEXT-9 Approval only in the conversation
An approval of the PM (of the capability map, of the spec, of the plan) is given in the conversation and not recorded in a file; where one is due, the next step names it.

### NEXT-10 Setup comes first
In a workspace that is not set up yet, `ask-product-pipeline` names `setup` as the next step; "which skill fits" lists it for that situation. To know this, it only checks whether `pipeline.yaml` exists; a workspace without it is not set up.

### NEXT-11 States of the solo build
Four progress lines belong to the solo build, each with its next step. "Plan written": the PM approves the plan, which starts the build; after an interruption or a stop the PM starts the build again. "Build done": the PM chooses to push or to keep the branch; while the choice is open or after "keep", the next step names the ways on: start the build again to push or to change something, or start the release, which adds the docs tree to the branch before the PM merges. "Merge request created": the PM merges it, then starts the release; while a test of the merge request, other than a performance test, fails in GitHub, the next step is the fix, not the merge, with the words that start it, for example "fix the tests of F-26"; while the run is still going, it is to wait for it, and when the result can't be read, to look at it in GitHub before the merge; for a merge request in conflict with `main` it is the fix too. With the lock, for one behind `main` it is to bring it up to date, and while the merge request that brings the test run waits, it is to merge that one first. "Build discarded": the PM starts the build again, or changes the plan. A stopped build gets no line of its own; it shows as "plan written". The plan step writes "plan written"; the build writes the others, each right after it happened, and "build done" only when the last test run passed and no gap of the check against the spec is open; while one is open, the state stays "plan written", and the next step names the open gaps, also in a new session. A round of changes writes "plan written" again once its tasks are in the plan, then "build done", and "merge request created" after the push. The release writes "merge request created" when it created the merge request of a kept branch that is not merged. In a round, the next step of "plan written" is to start the build again, not to approve the plan; and while wanted changes are written down and still open, the next step is to start the build again, whatever the state says. With several repos, "merge request created" is written when all repos are done.

### NEXT-12 After the approved spec, two ways
After the first generation of the spec the next step is the AI review. With open questions, after the generation or after an AI review, it is the PM's answers together with a number, or the number for going on without answers. After an AI review without questions, and after the spec was generated again following a review, the next step is the PM's approval of the spec; then the PM starts the plan step or hands the spec and its list of tests to the devs. After an AI review without questions the message also says in one line that the PM can name a veto or a wish instead, with one of the two numbers. A feature whose plan step was never started goes from the approved spec to the check of the finished build, with the release as the way on without it. The check writes the line "build checked, <n> points open, <m> with the devs", counting gaps and questions, and writes it again after the PM's decision. While a point is open, the next step is the PM's decision on it, with the release as the way on; with gaps at the devs it is a new check after their fix, with the release as the way on without it; else it is the release.

### NEXT-13 A spec generated after its approval does not send the feature back
When the spec is generated again in the plan step, at the end of the build, in a round of changes, at the release or after a build was thrown away, the feature does not go back to the AI review; its next step stays the one it had.

### NEXT-14 Setup is named when the workspace needs it
`ask-product-pipeline` names `setup` when something in the workspace waits for the PM's decision or the workspace has no checksums, not whenever a new plugin version is installed and not after an update that is done. It is named in addition to the feature's next step, not in place of it. A workspace that is not set up yet still gets `setup` as its next step.

### NEXT-15 Several steps with one number
Where several steps can follow each other without the PM, the step that ends offers them as numbered choices. The PM answers with a number, and the AI runs the chosen steps one after the other until it needs the PM. Nothing runs that the PM did not choose. The choices come at three places only: after the last module, after a generation with open questions and after the AI review. With open questions, a third choice is to go on without answers.
Reason: writing out steps that are in the order of the flow is annoying, above all when one takes some time; the PM chooses each time, because some steps, such as the AI review, take time and cost a lot; a menu after every step is soon no longer read.
Added value: the PM does not have to remember which steps can run together.
Follows: What takes long or costs a lot runs only when the PM chooses it
Follows: The PM types as little as possible

### NEXT-16 An "ok" starts the next step
Where only one step can follow, the PM's "ok" starts it, without a command. An "ok" to an approval that is due gives that approval. It does not start the release, and not a step where the PM has to choose between two ways, such as the plan step or the devs after the approved spec; there the PM says which. What the build asks before it starts stays as it is.
Reason: the PM knows the next step and does not want to write it out; the release is left out because it closes the feature.
Follows: The PM types as little as possible

### NEXT-17 The next step of a constitution alignment
A constitution alignment the PM has not started yet stands in the list of open features in the phase Spec, with the capability map as its next step.

### NEXT-18 The choice comes after the release
When there are ideas in the backlog, the last message of a release names the choice of what comes next as the next step. A merge that is still open stays the last thing in the message.
Added value: the PM never wonders what to do now.
Follows: The PM does not have to remember or look up anything
