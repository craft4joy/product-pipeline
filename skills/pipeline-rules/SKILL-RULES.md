# Rules every skill follows

Stated once here. A skill applies them and links here; it does not restate them.

## Which feature is meant

No feature id given: infer it from the session (the feature just discussed, the open feature in the working directory, the only open feature), then state it in the first line of the output - "Feature: F-12 (inferred)". Two or more candidates and nothing settles it: ask once, naming the candidates.

## Sub-agents

- A sub-agent starts with a fresh context: it has read nothing of this session. Put everything it needs in its prompt: the task, the files to read, the rules that bind it
- A caller that starts a background sub-agent passes the output location and the file name; the sub-agent writes there and reports the path
- A sub-agent started in the background does not start a second background agent; it does the work itself

## Unattended runs

Run by a sub-agent or by `auto-build`, a step that needs the user's confirmation (a seam, a scope, a choice between options) stops and reports what it needs; it does not guess and does not wait for an answer that cannot arrive.

## Scripts

A skill script takes absolute paths, or states the working directory it expects (the workspace root). A skill that calls one passes absolute paths; the cwd is not trusted after `cd` or after another skill ran.

## Writing the skill itself

Frontmatter rules live in [writing-for-agents](../writing-for-agents/SKILL-MECHANICS.md): every description of an adapted or own skill carries "Use when"; `disable-model-invocation` is allowed on a skill the flow never has to call and on no skill the flow calls; `argument-hint` takes the bracket form or a question.
