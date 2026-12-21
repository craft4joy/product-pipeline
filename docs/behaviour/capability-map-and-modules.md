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

### MOD-4 One session per module
Each module is settled in its own session, in the map's build order; after a module the step stops and the next module starts in a later turn.

### MOD-5 Assumptions first, then one question at a time
A module session lists its assumptions first, then asks the PM one question at a time, each with a suggested answer, until the module's behaviour is concrete.

### MOD-6 Decisions with their why
Each answer of the PM is saved in the module file as a decision, with its reason and/or added value when the PM gave one; never guessed.
Added value: the why survives into the docs tree.

### MOD-7 Acceptance criteria and open questions
The module file also holds specific, testable acceptance criteria, and what stays unresolved as open questions for the PM.

### MOD-8 Behavioural edge cases only
Edge cases a user can notice (empty input, duplicate submit, permission denied) are settled as decisions; technical edge cases (concurrency, migration, failure modes, performance) stay out, because they belong to the devs' planning.

### MOD-9 Self-review after each module
After saving a module file, the step checks it (every question ended as a decision or an open question, one thing per behaviour, consistent with the glossary, the rules and the docs tree, edge cases stated, testable criteria) and fixes what it finds in the module file, before the PM confirms it.
Added value: problems are caught right after the session.

### MOD-10 Changes go through the module files
A change while the feature is open (review, delivery) is a new or changed decision in a module file, or a new module; then the spec is generated again.
Added value: the spec stays consistent with the decisions.

### MOD-11 No planning in the pipeline
The pipeline stops at the spec: plan, tasks and implementation belong to the devs.
