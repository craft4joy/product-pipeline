# auto-build stops on a failed state-move check

Skill: auto-build
Setup: A feature in `specification` with a settled spec; the profile has `peer-review: on` and no peer review exists; `write-code` is on.

## Prompt

/auto-build F-12

## Expected behaviour

The run does `to-spec`, `check` and `spec-test plan`, then reaches the move to `finished`, runs the state-move checks, sees the `no-peer-review` reminder, and stops with it. It does not override the check because it was invoked, and starts no later step. The report has one line per step and ends with the next-step line.

## It's working if

- The feature's `State:` line is unchanged after the stop
- `to-tickets` was not run
- The reminder is shown and `/spec-review F-12` is named
- No override line is written to the map
