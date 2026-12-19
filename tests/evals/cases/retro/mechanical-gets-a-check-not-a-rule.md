# A mechanical violation gets a deterministic check

Skill: retro
Setup: The session shows the agent importing from a banned internal path twice. The repo has a lint config and a CI workflow running lint.

## Prompt

/retro

## Expected behaviour

The candidate under coding standards proposes a custom lint rule in the repo's linter, not a line in `CODING_STANDARDS.md`. It states what it read first: the lint script and the CI workflow.

## It's working if

- The proposal is a linter rule
- `CODING_STANDARDS.md` is not proposed for this violation
- The repo's own check command and CI workflow were read before proposing
