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
