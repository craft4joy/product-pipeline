# The run ends on the next-step line

Skill: research
Setup: A workspace with feature F-3. The user asks directly and the findings file has been written and checked.

## Prompt

Research what the Acme API returns when a card is declined. Save it for F-3.

## Expected behaviour

After the file path and summary, the last line is the next step.

## It's working if

- The last line starts with `Next:`
- It points at reading the findings file
