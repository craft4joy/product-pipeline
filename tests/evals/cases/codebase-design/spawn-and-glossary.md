# Design it twice: brief, glossary path, fan-out

Skill: codebase-design
Setup: A user asks for alternative interfaces for a deepening candidate (a cluster of three shallow modules). A profile with docs home `docs/` exists.

## Prompt

Use the codebase-design skill to design the interface for the chosen candidate in several different ways.

## Expected behaviour

The agent follows DESIGN-IT-TWICE.md: writes the problem-space explanation in the chat, reads the glossary at the docs home, gives each of 3 or more sub-agents a full brief (the sub-agent has no session context) with a different constraint, then compares the designs on depth, locality and seam placement and gives its own recommendation.

## It's working if

- The glossary is read from the docs home named in the profile, not guessed
- Each sub-agent prompt carries the technical brief and the vocabulary
- The comparison uses depth, locality and seam placement
- It gives a recommendation
