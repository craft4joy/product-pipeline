# Progress and next step

Code: NEXT

Tells the PM where a feature stands and what comes next, and ends every step by naming the next one.

### NEXT-1 Progress file
Each step that works on a feature appends one line to the feature's progress file when it finishes, naming what is done in fixed words; earlier lines are never rewritten, and approvals get no line.

### NEXT-2 State and phase from the progress file
A feature's state is read from the last relevant line of its progress file alone; each state belongs to a phase (Spec, Build or Ship). The states from the written plan to the merge belong to the phase Build.
Added value: the overview stays readable when later phases join the pipeline.

### NEXT-3 Every step names the next one and stops
Every step ends by naming the next step in words, including an approval that is due first, then stops; the next step starts only when the PM starts it. From one module to the next, the PM's agreement is that start, and the step names the module; from the plan to the build, the PM's approval of the plan is that start; in a round of changes after the build, the PM's one yes is that start for all its steps.
Added value: the PM never wonders what to do now.
Follows: The PM does not have to remember or look up anything

### NEXT-4 Only the build and the release commit
The build and the release are the only steps that commit; the release commits only what the docs tree and rules check wrote: the docs tree, the rules, the rejected candidates and the product glossary, on the feature branch or on the branch it created for it. After every other step, and for the changes in the workspace, the PM commits.

### NEXT-5 Where a feature stands
Asked about a feature, `ask-product-pipeline` answers with its ID and name, phase, state, next step and why, in one sentence.
Added value: the PM picks up where the PM left off, without remembering it.
Follows: The PM does not have to remember or look up anything

### NEXT-6 All open features at a glance
Asked for all features, it lists every open feature with ID, name, phase, state and next step, one line each, oldest first.
Added value: the PM sees the work at a glance.

### NEXT-7 Which skill fits
When the PM describes a situation instead of naming a feature, it names the skill that fits and why.
Added value: the PM does not have to know all skills.
Follows: The PM does not have to remember or look up anything

### NEXT-8 Only reads, only on request
`ask-product-pipeline` writes nothing and runs only when the PM starts it.

### NEXT-9 Approval only in the conversation
An approval of the PM (of the capability map, of the spec, of the plan) is given in the conversation and not recorded in a file; where one is due, the next step names it.

### NEXT-10 Setup comes first
In a workspace that is not set up yet, `ask-product-pipeline` names `setup` as the next step; "which skill fits" lists it for that situation. To know this, it only checks whether `pipeline.yaml` exists; a workspace without it is not set up.

### NEXT-11 States of the solo build
Four progress lines belong to the solo build, each with its next step. "Plan written": the PM approves the plan, which starts the build; after an interruption or a stop the PM starts the build again. "Build done": the PM chooses to push or to keep the branch; while the choice is open or after "keep", the next step names the ways on: start the build again to push or to change something, or start the release, which adds the docs tree to the branch before the PM merges. "Merge request created": the PM merges it, then starts the release. "Build discarded": the PM starts the build again, or changes the plan. A stopped build gets no line of its own; it shows as "plan written". The plan step writes "plan written"; the build writes the others, each right after it happened, and "build done" only when the last test run passed. A round of changes writes "plan written" again once its tasks are in the plan, then "build done", and "merge request created" after the push. The release writes "merge request created" when it created the merge request of a kept branch that is not merged. In a round, the next step of "plan written" is to start the build again, not to approve the plan; and while wanted changes are written down and still open, the next step is to start the build again, whatever the state says. With several repos, "merge request created" is written when all repos are done.

### NEXT-12 After the approved spec, two ways
After the AI review the next step is the PM's approval of the spec; then the PM starts the plan step or hands the spec to the devs. A feature whose plan step was never started goes from the approved spec to the release.

### NEXT-13 A spec generated after its approval does not send the feature back
When the spec is generated again in the plan step, at the end of the build, in a round of changes, at the release or after a build was thrown away, the feature does not go back to the AI review; its next step stays the one it had.

### NEXT-14 Setup is named when the workspace needs it
`ask-product-pipeline` names `setup` when the reminder at the start of a session applies, not whenever a new plugin version is installed. It is named in addition to the feature's next step, not in place of it. A workspace that is not set up yet still gets `setup` as its next step.
