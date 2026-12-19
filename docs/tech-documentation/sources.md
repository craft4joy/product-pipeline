# Sources — product-pipeline

Last checked: 2026-12-19

## Source versions

| Repo | Path | Commit | Date |
|---|---|---|---|
| product-pipeline | repos/product-pipeline | 4b3306b | 2026-12-18 |

## Watched paths

| Topic file | Paths |
|---|---|
| flow-lifecycle.md | product-pipeline/skills/pipeline-rules/, product-pipeline/skills/ask-matt/ |
| skills-shaping.md | product-pipeline/skills/triage/, product-pipeline/skills/grilling/, product-pipeline/skills/wayfinder/, product-pipeline/skills/grill-with-docs/, product-pipeline/skills/domain-modeling/, product-pipeline/skills/research/, product-pipeline/skills/prototype/, product-pipeline/skills/to-questionnaire/ |
| skills-spec.md | product-pipeline/skills/to-spec/, product-pipeline/skills/check/, product-pipeline/skills/spec-review/, product-pipeline/skills/spec-test/, product-pipeline/skills/to-tickets/, product-pipeline/skills/publish/, product-pipeline/skills/user-docs/, product-pipeline/skills/baseline/, product-pipeline/skills/collect/ |
| skills-write-code.md | product-pipeline/skills/auto-build/, product-pipeline/skills/implement/, product-pipeline/skills/implement-spec/, product-pipeline/skills/tdd/, product-pipeline/skills/code-review/, product-pipeline/skills/pr/, product-pipeline/skills/diagnosing-bugs/, product-pipeline/skills/codebase-design/, product-pipeline/skills/improve-codebase-architecture/ |
| setup-profile.md | product-pipeline/skills/setup-product-pipeline/, product-pipeline/skills/pipeline-rules/PROFILE.md |
| skills-standalone.md | product-pipeline/skills/ask-matt/, product-pipeline/skills/handoff/, product-pipeline/skills/wait-what/, product-pipeline/skills/teach/, product-pipeline/skills/retro/, product-pipeline/skills/writing-for-agents/, product-pipeline/skills/wizard/ |
| packaging.md | product-pipeline/.claude-plugin/marketplace.json, product-pipeline/package.json, product-pipeline/src/, product-pipeline/hooks/, product-pipeline/skills/index.json, product-pipeline/migrations/, product-pipeline/UPSTREAM.md |

## Observations

- 2026-12-14 · no running system observed · every fact in this tech-documentation is `[code]`
- Scope (feature F-01, D-14): the plugin repo through `/documentation create`, facts `[code]` sourced to the plugin repo; the tech-documentation lives in this repo's `docs/tech-documentation/` and the builder keeps it current with each change (`docs.kept-current-by: builder`; F-11)
- 2026-12-15 · update repair against commit `587dda9` on branch `feature/f-05-auto-build` (not merged at the time): every fact line re-read against the code in three passes - flow-lifecycle + standalone; shaping + spec; write-code + setup + packaging + index. Earlier record was `f1cb1ca` plus the uncommitted F-01 changes.
- Not observed: any skill running in Claude Code or OpenCode; hook behaviour under a live client
- 2026-12-19 · moved once from the maintainer workspace `baseline/product-pipeline/` into this repo and repaired against `main` 0.3.6 (`4b3306b`, merge of F-06, F-08, F-10 and the removal of the workspace-scope guard, idea 0058): round facts and the citations of the deleted `wayfinder/ROUNDS.md` replaced, changelog rules, profile keys, packaging versions and migrations 0.3.4 and 0.3.5 brought to 0.3.6, `argument-hint` facts added, every line citing changed text re-read, fact lines split to one fact and one tag
- Facts tagged `[spec: F-11]` describe the hook change planned by F-11 and merged on its integration branch, not on `main`; `documentation update` confirms or corrects them when F-11 is released
- 2026-12-19 · renamed with the skill: `baseline` became `documentation`, the folder `docs/baseline/product-pipeline/` became `docs/tech-documentation/` with no product subfolder, the profile key `baseline` became `tech-documentation` (F-11 ticket 78); citations to `skills/baseline/` read `skills/documentation/`
- Citations into the documentation skill name its path at the recorded commit (`skills/baseline/`), because the folder was renamed after `4b3306b`; the next update pass repoints them
