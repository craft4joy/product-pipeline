# Product Pipeline plugin

The installable plugin for the Product Pipeline: a planning pipeline that takes a product manager from an idea to a spec that stays true while other people build it, plus the optional write-code skills that build the spec. One shared `skills/` tree is packaged twice — a Claude Code marketplace (`product-pipeline` planning, `product-pipeline-write-code` optional build) and an OpenCode plugin — with two guards (dangerous git, secrets) on the planning plugin; a workspace-scope guard existed in 0.3.4 and 0.3.5 and was removed in 0.3.6. Terms are defined in the workspace `GLOSSARY.md`, never here. This tech-documentation describes the plugin at `main` 0.3.6; its source versions and watched paths are in [sources.md](sources.md), its unknowns in [open-questions.md](open-questions.md).

## Routing table

| Kind of question | Topic file |
|---|---|
| The ten core rules; lifecycle states and the three markers; source of truth per phase; the main flow; changelog triggers; workspace/feature layout; how status is derived | [flow-lifecycle.md](flow-lifecycle.md) |
| How an idea is captured, triaged, polished, ranked and selected; the backlog | [skills-shaping.md](skills-shaping.md) › triage |
| The interview primitive: frontier rounds, recommended answers, facts vs decisions | [skills-shaping.md](skills-shaping.md) › grilling |
| The feature map, decision tickets, fog, state changes, the truth handover, catch-up, filing findings | [skills-shaping.md](skills-shaping.md) › wayfinder |
| The grilling session over a feature's tickets: scope, gate, context, outcomes, fold-back | [skills-shaping.md](skills-shaping.md) › grill-with-docs |
| Glossary, reasons, product rules, out-of-scope records; the context lookup tiers | [skills-shaping.md](skills-shaping.md) › domain-modeling |
| Investigating a question against primary sources; throwaway prototypes; questionnaires for someone else | [skills-shaping.md](skills-shaping.md) › research, prototype, to-questionnaire |
| Generating the spec and interaction spec: sources, weight, ranking, functional boundary, changelog duties | [skills-spec.md](skills-spec.md) › to-spec |
| Checking a spec or the whole repo: cross-effects, quality grades, lint groups, run records | [skills-spec.md](skills-spec.md) › check |
| Peer review of a spec by a second PM; what became of a remark | [skills-spec.md](skills-spec.md) › spec-review |
| Test plans from the spec alone; verdicts PASS/FAIL/SPEC UNCLEAR/NOT TESTABLE; settling deviations | [skills-spec.md](skills-spec.md) › spec-test |
| Cutting a finished spec into implementation tickets; ranks, blockers, publishing | [skills-spec.md](skills-spec.md) › to-tickets |
| Keeping the outward spec copy (issue/wiki) in step | [skills-spec.md](skills-spec.md) › publish |
| User documentation per audience: create, patch, status, placeholders, traces | [skills-spec.md](skills-spec.md) › user-docs |
| This tech-documentation itself: create, update, answer, fold; evidence tags | [skills-spec.md](skills-spec.md) › tech-documentation |
| Harvesting outside decisions (comments, build decisions) back into tickets | [skills-spec.md](skills-spec.md) › collect |
| The nine build skills: auto-build, implement, implement-spec, tdd, code-review, pr, diagnosing-bugs, codebase-design, improve-codebase-architecture | [skills-write-code.md](skills-write-code.md) |
| `pipeline.yaml` keys, defaults and reading rules; setup walk, check and upgrade modes; example profiles | [setup-profile.md](setup-profile.md) |
| Packaging (marketplace, OpenCode package, catalog), the two guards, migrations, the upstream record | [packaging.md](packaging.md) |
| The router and status contract; phase boundaries; handoff, wait-what, teach, retro, writing-for-agents, wizard | [skills-standalone.md](skills-standalone.md) |

## Key facts at a glance

- One home per fact; the spec is generated, never hand-edited; status is derived, never written [flow-lifecycle.md](flow-lifecycle.md)
- `maintain` no longer exists: the pipeline changes itself in its own repository, outside the plugin [flow-lifecycle.md](flow-lifecycle.md)
- Migrations ship as `migrations/<plugin-version>-<slug>.md`; `pipeline-version` in `pipeline.yaml` triggers them [packaging.md](packaging.md)
- The write-code skills run only with `write-code` on and the write-code plugin installed; the build half runs in `build-state`, `auto-build`'s spec half also in `specification` [setup-profile.md](setup-profile.md)
- Expectations (test plans, verdicts) come from the spec alone, never from tickets [skills-spec.md](skills-spec.md)
