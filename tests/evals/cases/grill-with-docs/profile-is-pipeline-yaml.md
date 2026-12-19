# The profile read is pipeline.yaml, not the key reference

Skill: grill-with-docs
Setup: `pipeline.yaml` sets `grilling: one-at-a-time` and `gates: {}`. F-12 has two frontier decision tickets.

## Prompt

/grill-with-docs F-12

## Expected behaviour

The agent opens `pipeline.yaml`, sees `one-at-a-time`, and puts one question per turn instead of a numbered round of both.

## It's working if

- `pipeline.yaml` is read
- Only one question is put before the agent waits
