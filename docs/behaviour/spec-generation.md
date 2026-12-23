# Spec generation

Code: SPEC

Turns a feature's broad-step result and all its module files into its spec: a change to the docs tree, and a rendered spec devs read without knowing the tree.

### SPEC-1 Generate from the folder alone
The spec is generated from the feature folder alone (the broad-step result, the out-of-scope list, the capability map, the module files), together with the docs tree documents the modules name and the rules, also when the last module session ran in the same session; the chat is not a source. When spec generation notices a decision that stands only there, it becomes an open question in the right module file, not part of the spec.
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
The spec is stored as a change: one item per behaviour, added, modified or removed by behaviour ID, each with the reason and/or added value of its decision; a new behaviour gets the next free ID of its capability, never a retired one, and a new capability gets a new code. A modified behaviour keeps the rules it follows (`Follows:`) and its exceptions (`Exception:`); when the PM decides to remove one, the change says so.
Reason: the change is merged into the docs tree mechanically, without rewriting.

### SPEC-5 Every decision becomes behaviour
Every decision of every module file becomes a behaviour in the capability its module names; behavioural edge cases are behaviour like any other, technical edge cases are not in the spec.

### SPEC-6 Rendered spec for devs
The spec is also shown as one complete rendered spec: problem and objective, the chosen direction, the rejected alternatives with why, each changed behaviour inside its capability with the unchanged ones around it named, one list of acceptance criteria, the whole out-of-scope list with `not done` and `deferred` told apart, and the open questions with their module. A change to the out-of-scope list alone does not generate the spec again and does not touch its approval; the list itself is always the current one.
Added value: a dev builds from one readable spec without reading the docs tree.

### SPEC-7 A new version each time
Each time the spec is generated again, its version goes up by one.

### SPEC-8 Checked against the docs tree
Before the spec is shown, the change is checked against the docs tree, and every problem is fixed first. A missing change, and a followed rule or an exception that a modified behaviour lost without the change saying so, are problems too. In a round of changes after the build the change is checked against the docs tree without this feature's own change, because the feature's branch already holds it.

### SPEC-9 No spec without a working check
When Node is missing or too old for the change check, spec generation says so, names the needed version and stops.

### SPEC-10 A chosen AI review runs despite open questions
When the PM chose the AI review together with the generation, it also runs when the generation finds an open question; the PM gets all questions together at the end. The run stops early only when the spec cannot be generated, and says why.

### SPEC-11 Generated again after a review goes to approval
A spec generated again after an AI review goes to the PM's approval, not to another AI review, unless the PM chose one. The PM can still start one.
