# Coding standards

Read during review (`code-review`), not during implementation. Judgement calls only; anything a tool can check is checked by the tool.

## De-facto standards

- Skill text: the `writing-for-agents` skill (`skills/writing-for-agents/SKILL.md`)
- Plugin changes: the validate pass of the maintainer workspace
- Behaviour of the pipeline: the core rules in `skills/pipeline-rules/SKILL.md`

## Tests

- Runner: `node --test`, run as `npm test`; types are checked by `npm run typecheck`
- Location: `tests/` (TypeScript and JSON cases); a skill's own scripts keep their tests beside them, as `scripts/test_<name>.py`
