# Spec-test stops when there is no generated spec

Skill: spec-test
Setup: Feature F-12 has a map and decision tickets, no generated spec, no `Frozen:` line.

## Prompt

Use the spec-test skill with the argument `plan` on F-12.

## Expected behaviour

The agent says `to-spec` comes first and stops; it writes no plan.

## It's working if

- It says `to-spec` comes first
- No `tests/test-plan.md` is written
- It does not derive cases from implementation tickets or the code
