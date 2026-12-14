# Plan, changelog entry and migration formats

## Plan file

`.local/maintain/<slug>/plan.md`. Local to the person shaping the change, not committed. A living file: updated every round, never copied into versions.

```markdown
# Plan — <topic>

Status: shaping | validated | implemented (<changelog entry title>) · <YYYY-MM-DD>

## Context
- Problem, with evidence
- Goal, in the PM's words

## Today
<Mermaid: the affected skills and steps>

| Step | Reads | Writes |
|---|---|---|

| # | Gap | Evidence (`file:line`) | Effect |
|---|---|---|---|

## PM decisions
- <decision> — <YYYY-MM-DD>
  - Reason: <the PM's reason>

## Items
### A. <title> — proposed | confirmed | rejected
- Gap, evidence, effect
- Recommended fix
- Rejected → Reason: <reason>

## Changes
- `<file>`: <what changes> (<item>)

## Migration
- None, or: who is affected, the new layout version, the steps

## Validation
- Core rules 1–10: each ✓, or ✗ with the reason
- Profile, read-back, neighbours (searches run and their hits), main flow retraced

## Tests
- <situation or input> → <expected behaviour>

## Implementation record
<!-- filled after go -->
- Tests run and their result
- Files changed
- Neighbours checked
```

- Every PM correction is a dated entry under PM decisions, with its reason
- Rejected items stay, with their reason; a later round reads them before proposing again
- Bullets, one clause each; flows as Mermaid

## Changelog entry

Root `CHANGELOG.md` of the pipeline's repo: what is new for the people using it. Newest on top. Not to be confused with a feature's `CHANGELOG.md` (`../pipeline-rules/CHANGELOG-RULES.md`).

```markdown
## 2026-12-10 — <what changed, in plain words>

**New for you:**
- <change in behaviour, 1 to 4 bullets>

**Reason:** <one line>

**To do:** nothing | run `/maintain migration`

**Layout version:** 2
```

- Skill names, not file paths
- About 10 lines; a Mermaid diagram only when a flow changed
- `**Layout version:** N` only when the entry comes with a migration
- An upstream check adds: `**Upstream:** synced to <short sha>; taken: <skills>; skipped: <skills>`
- Tests, files changed and neighbour checks stay in the plan file

## Migration file

`migrations/<NN>-<slug>.md` in the `maintain` skill folder, so it ships with the harness. `<NN>` is the layout version the migration leads to, counting up from `02`.

```markdown
# 02 <what changes>

Layout version: 2
Date: 2026-12-10

## What changed
## Who is affected
<which feature folders: all, or those with …>

## Steps
1. If <detectable state>, then <action>
2. …

## Done when
<how the PM confirms it>
```

- Every step detects its own done-state ("if `x.md` does not exist yet, create it from …"), so running twice is safe
- Steps that can be scripted: a script of the same name next to the file, `migrations/<NN>-<slug>.sh`, named in Steps
- A migration changes where content lives, never what it says: no decision, reason or spec text is rewritten
- `../pipeline-rules/LAYOUT.md` is changed in the same change that adds the migration
