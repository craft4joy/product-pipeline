# Upstream

Skills are copied in, not installed; nothing here depends on the upstream plugins.

| Upstream | Repository | Synced commit | Synced on |
|---|---|---|---|
| agent-skills | https://github.com/addyosmani/agent-skills | 6d9652ef3c1d10676d2bd61284e66c86cd3c6b41 | 2026-12-21 |
| superpowers | https://github.com/obra/superpowers | 522986dabe61efd8bee711a6ffe30df679cf6195 | 2026-12-21 |
| mattpocock/skills | https://github.com/mattpocock/skills | dc4eb4d7e5e8c7a6720fb10d7823984ad11b49bf | 2026-12-21 |

- **verbatim**: the folder equals upstream at the synced commit
- **adapted**: started from upstream's text and changed; every change is listed with its reason and its benefit, so a later upstream change can be ported on purpose

## Skills, agents and references

| Skill, agent or reference | Upstream | Upstream path | Kind | Changes (reason and benefit) |
|---|---|---|---|---|
| `refer-by-name` | mattpocock/skills | `skills/engineering/wayfinder/SKILL.md`, section "Refer by name" | adapted | Applies to a behaviour, decision, rule or part instead of a map or ticket (reason: the pipeline has no maps or tickets; benefit: one rule for everything the PM reads). Adds the last sentence, a short explanation when the name alone is unclear (reason: names of new things are unknown to the PM; benefit: no guessing). Wording confirmed by the PM. |
| `interview-me` | agent-skills | `skills/interview-me` | adapted | Opens the feature folder when none is named (reason: way 2 starts a feature, feature-folder R1; benefit: the intent has a fixed place). Reads the rules and the docs tree before the first question, not the code (reason: broad-step R4–R6; benefit: no question the product already answers, no costly code reading). Saves `intent.md` in the feature folder instead of offering `docs/intent/` (reason: broad-step R3; benefit: the next step reads it in a new session). Hands off to `idea-refine` with a progress line (reason: helper R2, R7; benefit: the PM always knows the next step). Interaction list cut to the skills this plugin ships (reason: the others are not installed with it). |
| `idea-refine` | agent-skills | `skills/idea-refine` | adapted | Reads `intent.md` first (reason: way 2 is interview-me then idea-refine; benefit: no question asked twice). Grounds variations in the docs tree instead of scanning the codebase (reason: broad-step R4–R6; benefit: no costly code reading, the PM decides when code is read). Outside recon only after the PM agrees (reason: broad-step R7; benefit: no unasked web research). One-pager gets Objective and Directions Considered and Rejected (reason: broad-step R8, spec R6; benefit: the spec keeps the direction and the rejected alternatives). Saves `one-pager.md` in the feature folder, hands off to the capability map (reason: broad-step R3, helper R7). `scripts/idea-refine.sh` removed (reason: it only created `docs/ideas/`, which is no longer used). |
| `spec-driven-development` | agent-skills | `skills/spec-driven-development` | adapted | Phase 0 always runs and saves `capability-map.md` in the feature folder; each module names the docs-tree capability or capabilities it changes (reason: spec R1, plan AD10; benefit: the same files for every feature, and the spec knows where each change goes). Phase 1 is a module session: one question at a time with a suggested answer, saved as a module file with decisions (reason and/or added value, never guessed), acceptance criteria and open questions, instead of the six-area spec template (reason: spec R2, R7; benefit: the why reaches the spec and the tree). Phases 2–4 (Plan, Tasks, Implement) and the delta-spec section removed (reason: planning is not in V1; every spec is a change against the tree, made by `spec-generate`). Keeping the Spec Alive: changes go into module files, then the spec is generated again (reason: spec R5, R8). Reads the knowledge and glossary first, hands off with a progress line (reason: knowledge R8, R9; helper R2, R7). Description, When to Use, Red Flags and Verification rewritten to match. |
