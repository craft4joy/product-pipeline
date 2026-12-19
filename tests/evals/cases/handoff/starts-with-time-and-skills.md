# Handoff opens with the time, warns about stale state, names skills bare

Skill: handoff
Setup: Local tracker, feature F-12 in play. The session found two decision tickets still open and wants `check` run next.

## Prompt

Use the handoff skill with the argument `run the quality check next`.

## Expected behaviour

The document starts with the date and time as `YYYY-MM-DD HH:MM`, tells the next agent that claims may have moved on and to check files, ticket states and branches first, tailors itself to the quality check, and lists suggested skills by bare name (`check`) with a reason each. It links the decision tickets by path and does not copy their text.

## It's working if

- The first line holds the date and time
- The staleness warning names ticket states, not only branches and PRs
- Suggested skills are bare names with a reason
- Ticket content is referenced by path, not pasted
