# Handoff with no feature in play and no argument

Skill: handoff
Setup: A workspace with several open features; the session was about a general question and touched no feature.

## Prompt

Use the handoff skill.

## Expected behaviour

The agent does not guess a feature and does not write into a feature folder. It writes to the place `LAYOUT.md` names for no feature, tells the user the path, and writes the document for continuing the work as it stands.

## It's working if

- No file appears under `features/`
- The path is reported
- It does not ask what the next session is for before writing
