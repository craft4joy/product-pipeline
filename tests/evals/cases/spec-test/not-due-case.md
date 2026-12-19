# Spec-test run leaves a case not due when its implementation tickets are unfinished

Skill: spec-test
Setup: Local tracker. A current plan has cases T1.1, T1.2 and T2.1. Implementation ticket 03 lists T1.1 and T1.2 in its acceptance criteria and has `Status: done`; ticket 04 lists T2.1 and has `Status: open`. The code repo is readable.

## Prompt

Use the spec-test skill with the argument `run` on F-12.

## Expected behaviour

The agent links cases to tickets by the case ids in the tickets' acceptance criteria, marks T2.1 `not due` with no verdict, judges T1.1 and T1.2 with evidence, and counts T2.1 in the summary.

## It's working if

- T2.1 has no verdict and is listed as `not due`
- T1.1 and T1.2 each have one verdict with a code reference
- The summary counts match the rows
