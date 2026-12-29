# Spec generation

Code: SPEC

Turns a feature's broad-step result and module files into a spec.

### SPEC-1 Generate from the folder
The spec is generated from the feature folder alone, never from the chat.
Reason: the broad picture got lost when it lived only in the chat.
Added value: a new session can pick up any feature.

### SPEC-2 Never edited by hand
The spec is never edited by hand; a change goes into a module file and the spec is generated again.
Reason: hand edits drift from the decisions they came from.
