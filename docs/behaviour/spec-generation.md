# Spec generation

Code: SPEC

Turns a feature's broad-step result and all its module files into its spec: a change to the docs tree, and a rendered spec devs read without knowing the tree.

### SPEC-1 Generate from the folder alone
The spec is generated from the feature folder alone (the broad-step result, the out-of-scope list, the capability map, the module files), together with the docs tree documents the modules name and the constitution, also when the last module session ran in the same session; the chat is not a source. When spec generation notices a decision that stands only there, it becomes an open question in the right module file, not part of the spec.
Reason: every behaviour of the spec must trace back to a decision in a module file, and a spec must not depend on which session generated it.
Added value: a new session can pick up any feature.
Follows: The feature folder is the source

### SPEC-2 Never edited by hand
The spec is never edited by hand; a change goes into a module file and the spec is generated again.
Reason: hand edits drift from the decisions they came from, and can bring inconsistencies into the spec.
Added value: the quality of the spec stays high through the whole feature, even with many changes.
Follows: One source, never a second one kept by hand

### SPEC-3 Nothing asked twice, nothing guessed
Spec generation asks nothing the inputs already answer; what is missing becomes an open question in the right module file, not a guess.

### SPEC-4 Stored as a change to the docs tree
The spec is stored as a change: one item per behaviour, added, modified or removed by behaviour ID, each with the reason and/or added value of its decision; a new behaviour gets the next free ID of its capability, never a retired one, and a new capability gets a new code. A modified behaviour keeps the constitution entries it follows (`Follows:`) and its exceptions (`Exception:`); when the PM decides to remove one, the change says so.
Reason: the change is merged into the docs tree mechanically, without rewriting.

### SPEC-5 Every decision becomes behaviour
Every decision of every module file becomes a behaviour in the capability its module names, except one that changes no behaviour, such as a new colour, which stays in the module file; behavioural edge cases are behaviour like any other, technical edge cases are not in the spec.

### SPEC-6 Rendered spec for devs
The spec is also shown as one complete rendered spec: problem and objective, the chosen direction, the rejected alternatives with why, each changed behaviour inside its capability with the unchanged ones around it named, one list of acceptance criteria, the whole out-of-scope list with `not done` and `deferred` told apart, and the open questions with their module; a spec template can change this. For a constitution alignment the problem is what the check found, the direction is bringing the product in line, and there are no rejected alternatives. It names the constitution entries that matter for the feature, also the global ones, with their text. A change to the out-of-scope list alone does not generate the spec again and does not touch its approval; the list itself is always the current one.
Added value: a dev builds from one readable spec without reading the docs tree.

### SPEC-7 A new version each time
Each time the spec is generated again, its version goes up by one.

### SPEC-8 Checked against the docs tree
Before the spec is shown, the change is checked against the docs tree, and every problem is fixed first. A missing change, except where the module file says that no behaviour changes, and a followed constitution entry or an exception that a modified behaviour lost without the change saying so, are problems too. In a round of changes after the build the change is checked against the docs tree without this feature's own change, because the feature's branch already holds it.

### SPEC-9 No spec without a working check
When Node is missing or too old for the change check, spec generation says so, names the needed version and stops.

### SPEC-10 A chosen AI review runs despite open questions
When the PM chose the AI review together with the generation, it also runs when the generation finds an open question; the PM gets all questions together at the end. The run stops early only when the spec cannot be generated, and says why.

### SPEC-11 Generated again after a review goes to approval
A spec generated again after an AI review goes to the PM's approval, not to another AI review, unless the PM chose one. The PM can still start one.

### SPEC-12 The spec template shapes the rendered spec
A spec template shapes only the rendered spec; the change to the docs tree keeps its fixed form. It can add, rename and reorder sections, set the language, and ask for something under a condition, for example "every feature with a form has a section on data protection". Without a spec template the rendered spec has the sections that "Rendered spec for devs" names.

### SPEC-13 Four sections are always there
A spec template can leave out every section except four: changed behaviours, acceptance criteria, out of scope, open questions. The four can have other names and stand anywhere, as long as the template says which is which. When a template lacks one, the spec generation adds it at the end of the rendered spec, and the AI says so once, when the template is confirmed. What a template leaves out still stands in the feature folder.
Reason: the plan, the build and the reviews work with these four.

### SPEC-14 Missing template content becomes an open question
What the spec template asks for and no input answers becomes an open question at the spec generation.

### SPEC-15 Making a spec template
The PM makes or changes a spec template in a feature by saying what it should look like or by naming an existing document as an example. The AI shows the whole template before the PM confirms it. It holds for every rendered spec generated after that, in its own feature at once and in others once it is merged; specs that exist are not generated again for it.

### SPEC-16 A feature that changes no behaviour
A feature can change no behaviour, for example a constitution alignment for a colour, an import of a design system or a new coding standard. Its module files say so, the change to the docs tree is empty, and the spec says that no behaviour changes and still holds the acceptance criteria. The plan is made from the decisions in the module files and these criteria. It goes the same way as every other feature. A repo of the product in which a feature changes nothing, neither code nor docs tree nor constitution, gets no push and no merge request, and the release does not wait for a merge there, for example when the feature only adds an entry for all products.
Follows: Keep it consistent

### SPEC-17 Every spec comes with its tests
Each time a spec is generated, its list of tests is written with it; there is no spec without its list and no separate step for it. An open feature whose spec was generated before there were lists gets its list the next time a step needs one, without a new approval. One that is being built already gets it during the build, and its spec may change with it.
Reason: that way the tests are always there, and the PM can answer the questions before approving the spec instead of getting them after the approval.

### SPEC-18 What the test engineer finds is settled first
The findings of the test engineer are sorted into the same four piles as those of the AI review. What is answered already or minor is settled in the module files without a question; then the spec and the affected tests are generated again once, and the PM sees only that version. There is no second round in a generation. Each generation raises the version, so the first one the PM sees can be 2. When the spec is generated again, the test engineer looks only at the changed and affected behaviours. The questions for the PM come in one message with the finished spec, before the approval, most important first, each with a suggestion; when the PM chose the AI review with it, all questions come in one message at its end. After the spec is approved, new findings stop nothing: in the plan step they are asked before the plan is approved. Later nothing is asked, neither in the plan step of a round of changes nor in the generation after choice 3 or after "the build is right": the test is marked as unclear, and the message names it. In the pipeline's own build the build then decides.
Follows: The PM is asked only what only the PM can answer

### SPEC-19 The PM can go on without answering
With open questions, the message with the finished spec offers three choices: 1 generate again, 2 generate again + AI review, 3 go on without answers. 3 approves the spec. Answers given together with 3 are saved and the spec is generated again before it counts as approved; only the unanswered questions are ignored. An ignored question stays an open question in the module file and in the spec, and its test stands in the list as unclear, with the question. It is not asked again, neither in the plan step nor by a later generation, unless the behaviour it is about changes. The build decides it like its other open points; the message at the end names it.
Added value: useful for example for prototyping.
