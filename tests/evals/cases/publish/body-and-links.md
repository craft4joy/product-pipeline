# Publish rewrites relative links and changes nothing else

Skill: publish
Setup: `publish.spec-issue: on`, Jira tracker with workflow file. Feature F-12 has a current spec with the relative link `[reasons](reasons.md)` and no interaction spec. The map has no `Spec issue:` line.

## Prompt

Use the publish skill on F-12 and show me what you would publish.

## Expected behaviour

The agent composes the title `Spec F-12: <feature title>`, the first line `Home of this spec: ...`, the spec body with the relative link rewritten to a link into the repo and no other change, shows "creates spec issue" with the section headings, and asks once before writing.

## It's working if

- The first added line starts with `Home of this spec:`
- The relative link is rewritten and nothing else in the body is
- It asks once and writes nothing before the yes
