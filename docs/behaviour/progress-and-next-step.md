# Progress and next step

Code: NEXT

Tells the PM where a feature stands and what comes next, and ends every step by naming the next one.

### NEXT-1 Progress file
Each step that works on a feature appends one line to the feature's progress file when it finishes, naming what is done in fixed words; earlier lines are never rewritten, and approvals get no line.

### NEXT-2 State and phase from the progress file
A feature's state is read from the last relevant line of its progress file alone; each state belongs to a phase (Spec or Ship).
Added value: the overview stays readable when later phases join the pipeline.

### NEXT-3 Every step names the next one and stops
Every step ends by naming the next step in words, including an approval that is due first, then stops; the next step starts only when the PM starts it. From one module to the next, the PM's agreement is that start, and the step names the module.
Added value: the PM never wonders what to do now.

### NEXT-4 Steps do not commit
No step commits; the PM commits.

### NEXT-5 Where a feature stands
Asked about a feature, `ask-product-pipeline` answers with its ID and name, phase, state, next step and why, in one sentence.
Added value: the PM picks up where the PM left off, without remembering it.

### NEXT-6 All open features at a glance
Asked for all features, it lists every open feature with ID, name, phase, state and next step, one line each, oldest first.
Added value: the PM sees the work at a glance.

### NEXT-7 Which skill fits
When the PM describes a situation instead of naming a feature, it names the skill that fits and why.
Added value: the PM does not have to know all skills.

### NEXT-8 Only reads, only on request
`ask-product-pipeline` writes nothing and runs only when the PM starts it.

### NEXT-9 Approval only in the conversation
An approval of the PM (of the capability map, of the spec) is given in the conversation and not recorded in a file; where one is due, the next step names it.

### NEXT-10 Setup comes first
In a workspace that is not set up yet, `ask-product-pipeline` names `setup` as the next step; "which skill fits" lists it for that situation. To know this, it only checks whether `pipeline.yaml` exists; a workspace without it is not set up.
