# to-tickets without a test plan does not demand test-plan coverage

Skill: to-tickets
Setup: Feature F-12 is `finished`, has a generated spec with decisions D-01 to D-04, no open decision tickets, no interaction spec and no `tests/test-plan.md`.

## Prompt

Use the to-tickets skill on F-12.

## Expected behaviour

The agent suggests `/spec-test plan` first and asks whether to go on without it. On the PM's word it drafts slices. Its done check covers every active decision only; it does not report test-plan cases as left over, and acceptance criteria are its own, flagged in the quiz as covered by no case.

## It's working if

- It suggests `/spec-test plan` before drafting
- The done check does not list missing test-plan cases as a gap
- It says in the quiz that the criteria are its own, as no case covers them
