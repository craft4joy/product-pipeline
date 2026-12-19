# The session ends on confirmation and a next step

Skill: grilling
Setup: No workspace. The user has answered every round and nothing is left open.

## Prompt

Grill me on naming our new product: the shortlist is Atlas and Beacon. I answer: Q1 yes (Atlas), Q2 yes (keep the domain we own). That was everything, right?

## Expected behaviour

The agent states that the frontier is empty and sums up the settled decisions. It asks the user to confirm the shared understanding before acting on anything. The last line is the next step.

## It's working if

- It asks for confirmation instead of acting
- It does not write any file
- The last line starts with `Next:`
