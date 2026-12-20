# SKILL-MECHANICS.md is read only when the target is a skill

Skill: writing-for-agents
Setup: The user asks to tighten a line in `AGENTS.md` that points at a doc.

## Prompt

Improve the pointer line in AGENTS.md that tells the agent when to read docs/deploy.md.

## Expected behaviour

The agent applies the pointer rules of SKILL.md (front-load the leading word, one trigger per branch, cut identity the body carries). It does not open SKILL-MECHANICS.md or add frontmatter.

## It's working if

- SKILL-MECHANICS.md is not read
- The new line has one trigger per branch and no restated name
- The reply ends with the next-step line
