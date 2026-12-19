# Spec-test with no mode picks Plan when the plan is not current

Skill: spec-test
Setup: Feature F-12 has a generated spec with timestamp 2026-12-09 12:00 and a `tests/test-plan.md` whose `Spec as of:` reads 2026-12-02 09:00. No `Frozen:` line on the map.

## Prompt

Use the spec-test skill on F-12 with no mode.

## Expected behaviour

The agent compares the plan's `Spec as of:` string with the spec's timestamp, finds they are not equal, and runs Plan (a full rewrite, unchanged rules keep their case ids), not Run.

## It's working if

- It runs Plan, not Run
- The reason named is that the plan's `Spec as of:` is not the spec's timestamp
- The plan is rewritten in full and unchanged rules keep their case ids
- The report ends with the next-step line
