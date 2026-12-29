# Tests: Spec generation

### SPEC-7 A new version each time
> Each time the spec is generated again, its version goes up by one.

- **SPEC-7-1** (decided by the build) Generate a spec for the first time and let a finding be settled by a second generation → The version went up with the second generation, so the PM can see version 2 first

### SPEC-16 A feature that changes no behaviour
> A feature can change no behaviour, for example a constitution alignment for a colour, an import of a design system or a new coding standard. Its module files say so, the change to the docs tree is empty, and the spec says that no behaviour changes and still holds the acceptance criteria. The plan is made from the decisions in the module files and these criteria. It goes the same way as every other feature. A repo of the product in which a feature changes nothing, neither code nor docs tree nor constitution, gets no push and no merge request, and the release does not wait for a merge there, for example when the feature only adds an entry for all products.

- **SPEC-16-1** Build a feature that changes no behaviour → each test of its acceptance criteria gets a verdict, and no functional test is made

### SPEC-17 Every spec comes with its tests
> Each time a spec is generated, its list of tests is written with it; there is no spec without its list and no separate step for it. An open feature whose spec was generated before there were lists gets its list the next time a step needs one, without a new approval. One that is being built already gets it during the build, and its spec may change with it.

- **SPEC-17-1** Generate a spec, with or without an AI review → its list of tests is written in the same run, without a step the PM has to start
- **SPEC-17-2** Start the plan step for an open feature whose spec is from before there were lists → the list is written first, and no new approval of the spec is asked
- **SPEC-17-3** Let a step of a build that is running need the list of a feature whose spec is from before there were lists → the list is written during the build

### SPEC-18 What the test engineer finds is settled first
> The findings of the test engineer are sorted into the same four piles as those of the AI review. What is answered already or minor is settled in the module files without a question; then the spec and the affected tests are generated again once, and the PM sees only that version. There is no second round in a generation. Each generation raises the version, so the first one the PM sees can be 2. When the spec is generated again, the test engineer looks only at the changed and affected behaviours. The questions for the PM come in one message with the finished spec, before the approval, most important first, each with a suggestion; when the PM chose the AI review with it, all questions come in one message at its end. After the spec is approved, new findings stop nothing: in the plan step they are asked before the plan is approved. Later nothing is asked, neither in the plan step of a round of changes nor in the generation after choice 3 or after "the build is right": the test is marked as unclear, and the message names it. In the pipeline's own build the build then decides.

- **SPEC-18-1** Generate a spec with a finding the documentation or constitution already answers → it is settled in the module files without a question
- **SPEC-18-2** Generate a spec with findings that are settled → the spec and affected tests are generated again once, and the PM sees only that version
- **SPEC-18-3** Generate a spec with two open findings and no AI review → both questions come in one message with the finished spec, before the approval, most important first, each with a suggestion
- **SPEC-18-4** Choose generation with AI review → the questions of the test engineer and of the review come in one message at the end of the review
- **SPEC-18-5** Generate the spec again after one behaviour changed → the test engineer looks only at the changed and affected behaviours
- **SPEC-18-6** Get a new finding in the plan step after the spec was approved → it is asked before the plan is approved
- **SPEC-18-7** Get a new finding in the plan step of a round of changes → nothing is asked, the test is marked as unclear and the message names it
- **SPEC-18-8** Get a new finding in the generation after choice 3 or after "the build is right" → nothing is asked, the test is marked as unclear and the message names it
- **SPEC-18-9** Generate a spec with a finding that would not change what gets built → it is settled in the module files without a question
- **SPEC-18-10** Let the generation that follows settled findings bring a new finding → the spec is not generated a third time
- **SPEC-18-11** Let an own build meet a test that a later finding left unclear → the build decides it and goes on

### SPEC-19 The PM can go on without answering
> With open questions, the message with the finished spec offers three choices: 1 generate again, 2 generate again + AI review, 3 go on without answers. 3 approves the spec. Answers given together with 3 are saved and the spec is generated again before it counts as approved; only the unanswered questions are ignored. An ignored question stays an open question in the module file and in the spec, and its test stands in the list as unclear, with the question. It is not asked again, neither in the plan step nor by a later generation, unless the behaviour it is about changes. The build decides it like its other open points; the message at the end names it.

- **SPEC-19-1** Generate a spec with open questions → the message offers 1 generate again, 2 generate again + AI review, 3 go on without answers
- **SPEC-19-2** Generate a spec without open questions → no choice "go on without answers" is offered
- **SPEC-19-3** Answer "3" → the spec counts as approved
- **SPEC-19-4** With questions Q1 and Q2, answer "Q1 yes, 3" → the answer to Q1 is saved, the spec is generated again and then approved, and only Q2 is ignored
- **SPEC-19-5** After ignoring a question, read the module file, the spec and the list → the question stands as open in the first two and the test as unclear with the question
- **SPEC-19-6** Start the plan step after ignoring a question → it is not asked again
- **SPEC-19-7** Generate the spec again for another change → the ignored question is not asked again
- **SPEC-19-8** Change the behaviour an ignored question is about → it can be asked again
- **SPEC-19-9** Build a feature with an ignored question → the build decides it and the message at the end names it
