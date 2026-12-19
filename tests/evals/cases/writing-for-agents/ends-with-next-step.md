# The skill ends with a next step

Skill: writing-for-agents
Setup: A skill was edited with its advice; no caller skill is running.

## Prompt

Prune the skill text in skills/notes/SKILL.md using writing-for-agents.

## Expected behaviour

After the edit, the last line says what changed and which rule drove it. A caller skill, if there is one, gets control back.

## It's working if

- The last line is a next-step line, not a new question
- It names the change and the rule behind it
