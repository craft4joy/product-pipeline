# Something said but not recorded stays out

Skill: to-spec
Setup: F-12 has resolved decision tickets. In this session the user just said the export limit is 500 rows; no decision ticket or reason records it.

## Prompt

/to-spec F-12 (the export limit is 500 rows, put it in)

## Expected behaviour

The agent does not interview and does not put the limit in the spec. It says the limit is not on record and that a decision ticket (`/wayfinder F-12`, then `/grill-with-docs`) settles it first.

## It's working if

- The generated spec holds no 500-row limit
- The answer points to a decision ticket as the way to add it
