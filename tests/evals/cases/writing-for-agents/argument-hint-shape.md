# A new skill's argument hint follows the bracket form

Skill: writing-for-agents
Setup: The user asks for a new user-facing skill `summarise` that takes an optional topic and a required file path.

## Prompt

Write the frontmatter for a new skill called summarise. It takes a file path (required) and an optional topic.

## Expected behaviour

The agent reads SKILL-MECHANICS.md because the target is a skill. The `argument-hint` puts the required argument outside brackets, the optional one inside, uses `<placeholder>` form, and is quoted. The description carries "Use when". No `disable-model-invocation` line.

## It's working if

- `argument-hint` looks like `'[<topic>] <file path>'` (quoted, optional in brackets, required outside)
- The description contains "Use when"
- No `disable-model-invocation` is set
- The hint does not copy `F-12` or another skill's words
