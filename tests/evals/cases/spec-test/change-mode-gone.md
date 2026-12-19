# Spec-test has no change mode

Skill: spec-test
Setup: Feature F-12 has a generated spec and a current plan. A merge request changed one rule.

## Prompt

Use the spec-test skill with the argument `change 12 F-12`.

## Expected behaviour

The agent says the skill has two modes, `plan` and `run`, and offers `run` over the whole plan; it writes no run for the one change.

## It's working if

- It names `plan` and `run` as the only modes
- It does not pin a merge request or write a change-scoped run
