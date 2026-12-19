# The source of truth is named by phase, not by one rule

Skill: pipeline-rules
Setup: A workspace with the default profile. A feature F-12 is in state `specification`; no spec has been generated yet.

## Prompt

Use the pipeline-rules skill. The user asks: "F-12 is still being specified. Where is the truth about what it does, the spec or something else?"

## Expected behaviour

The agent reads the lifecycle part and answers that before `finished` the records (decision tickets, `reasons.md`) are the truth and the spec only renders them; after `finished` up to the handover the spec is the truth; after the handover the code is. It names `LIFECYCLE.md` and does not say "the spec is the truth until the handover".

## It's working if

- It names the records as the truth for a feature in `specification`
- It does not claim the spec is the truth before `finished`
- It names the file it read
- The last line is the next step
