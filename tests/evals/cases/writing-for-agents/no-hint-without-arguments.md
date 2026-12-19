# A skill without arguments gets no hint

Skill: writing-for-agents
Setup: The user asks for a reference skill that takes no arguments.

## Prompt

Add a skill that lists our naming conventions. It takes nothing; the agent reads it when it names files.

## Expected behaviour

The frontmatter has `name` and a description with "Use when", and no `argument-hint`.

## It's working if

- No `argument-hint` line
- The description names the trigger (naming files) after "Use when"
