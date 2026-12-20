# Rules — maintainer workspace

Rules for changing the pipeline itself, held in this workspace. The context lookup reads this file first, then each topic file whose topic matches.

| File | Covers |
|---|---|
| `pipeline-change.md` | How a pipeline change travels from idea to build; the five-check validate pass |
| `upstream.md` | The upstream check: when it runs and what to do per line of its report |
| `release.md` | Version bumps; `pipeline-version` and migration authoring; where the record of a change lives |

- No `rules/spec.md`: nothing about the spec differs from the pipeline's own rules
- The pipeline's core rules stay in the plugin (`repos/product-pipeline/skills/pipeline-rules/SKILL.md`); they are linked here, never copied
  - Reason: one home per rule; a copy drifts
  - Source: F-01 D-06
  - Since: 2026-12-14
