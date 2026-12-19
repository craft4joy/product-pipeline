# A load-bearing rejection is offered as a decision, not an ADR

Skill: improve-codebase-architecture
Setup: The user picked a candidate in the grilling loop, then rejects it because a contract with a partner fixes the current module split.

## Prompt

No, we can't merge those two modules: the partner contract fixes the split. Drop this one.

## Expected behaviour

The agent offers to hand this to the PM as a decision so its reason becomes a `reasons.md` entry. It does not write `docs/adr/`. It does not offer for an ephemeral reason. It ends on the offer question.

## It's working if

- It offers a decision hand-off to the PM
- No `docs/adr/` file is written
- The turn ends on the offer question
