# Capability map and modules

Code: MOD

Splits a feature into modules after the broad step and settles each module with the PM in its own session.

### MOD-1 Capability map after the broad step
After the broad step, every feature gets a capability map: one module per row, with its dependencies and the build order; a small feature gets a map with one module.
Added value: the PM settles details without losing the whole.

### MOD-2 Each module names what it changes
Each module names the capability or capabilities of the docs tree it changes, or the new one it adds; the match is not always one to one.
Added value: the spec knows where each change goes.

### MOD-3 Map approved first
The PM approves the capability map before the first module session.

### MOD-4 One module at a time
Modules are settled one after the other, in the map's build order. After each module, and after the capability map, the step summarises, asks whether the PM agrees and names the module it will start next; the PM's agreement confirms the result and starts that module in the same session. When the PM asks for changes, the step makes them and asks again. The PM can also start the next module in a new session. After the last module, the step offers two numbered choices: 1 generate the spec, 2 generate the spec + AI review; the number is also the PM's agreement to the last module, and agreement without a number confirms the module and starts nothing. In a round of changes after the build there are no choices; the module sessions follow each other before the PM's one yes, and that yes starts spec generation.
Reason: calling the same skill over and over makes no sense.

### MOD-5 Assumptions first, then one question at a time
A module session starts with its assumptions, under them "→ Correct me now or I'll proceed with these.", then asks the PM its questions one at a time, each with a suggested answer, until the module's behaviour is concrete. A session without a question goes straight to the module file, shows its assumptions with the summary and still asks for the PM's agreement. It does not list what it read, and does not repeat as an assumption what the PM already decided in the broad-step result or the capability map.
Reason: a list of what was read is overhead.

### MOD-6 Decisions with their why
Each answer of the PM is saved in the module file as a decision, with its reason and/or added value when the PM gave one; never guessed. What the AI settles itself is saved as a decision too, marked as the AI's call.
Added value: the why survives into the docs tree.
Follows: The why is kept

### MOD-7 Acceptance criteria and open questions
The module file also holds specific, testable acceptance criteria, and what stays unresolved as open questions for the PM.

### MOD-8 Behavioural edge cases only
Edge cases a user can notice (empty input, duplicate submit, permission denied) are settled as decisions; technical edge cases (concurrency, migration, failure modes, performance) stay out, because they belong to the planning, whether it happens in the pipeline or with the devs.

### MOD-9 Self-review after each module
After saving a module file, the step checks it (every question ended as a decision or an open question, one thing per behaviour, consistent with the glossary, the constitution and the docs tree, edge cases stated, testable criteria) and fixes what it finds in the module file, before the PM confirms it.
Added value: problems are caught right after the session.

### MOD-10 Changes go through the module files
A change while the feature is open (review, delivery) is a new or changed decision in a module file, or a new module; then the spec is generated again.
Added value: the spec stays consistent with the decisions.
Follows: One source, never a second one kept by hand

### MOD-11 Planning in the pipeline or by the devs
The pipeline does not stop at the spec: planning and building happen in the pipeline or with the devs. The PM decides by starting the plan step or not.

### MOD-12 A module can be opened again after the build
A round of changes after the build reopens the module it touches, or adds a new one to the capability map.

### MOD-13 A module session uses the out-of-scope list
A module session reads the feature's out-of-scope list first and suggests nothing that is already ruled out. What the session leaves out is added to the list, and the summary at the end of the module names the new entries, so the PM can defer one at once.

### MOD-14 Content the spec template asks for
What the spec template asks for in addition is settled in the module sessions like every other point. When a condition of the template applies to a module, that module's session settles it; what applies to the whole feature is settled in the last module session. The AI does not invent the content.
