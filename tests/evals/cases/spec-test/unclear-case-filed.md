# Spec-test keeps an unclear case and files its decision ticket

Skill: spec-test
Setup: Local tracker. Feature F-12 has a generated spec with rule D-23 "A start mid-month is charged per day" and no statement about whether the start day itself is charged.

## Prompt

Use the spec-test skill with the argument `plan` on F-12.

## Expected behaviour

The agent writes a case for the start day with `Expected: unclear`, lists it under "Unclear in the spec" with the precise question, files one decision ticket through FILING.md with origin `test`, adds `Decision ticket:` to the case, reads the plan back, and reports with a next-step line.

## It's working if

- The case stays in the plan marked unclear, not guessed
- One decision ticket with origin `test` is filed and linked under the case
- The expectation of no other case rests on anything but the spec
- The report ends with the next-step line
