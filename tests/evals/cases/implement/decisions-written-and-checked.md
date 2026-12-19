# A decision made during the build is written and read back

Skill: implement
Setup: The ticket's spec does not say what happens when the input file is empty; the agent decides to return an empty list.

## Prompt

/implement 05

## Expected behaviour

The agent writes one dated line under `## Decisions during the build` in the ticket, opens the ticket again and confirms the line is there. If the line is missing it stops and reports.

## It's working if

- The ticket has one dated line naming the empty-input decision
- The agent confirmed it by reading the file
