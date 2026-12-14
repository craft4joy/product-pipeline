---
name: maintain
description: Change the pipeline itself - explore, shape, validate and implement a change to a skill or flow; migrate feature folders to the current layout; check the copied skills against upstream.
disable-model-invocation: true
---

# Maintain

The pipeline changes itself. Never a feature's spec, never product knowledge: a term, a decision or a product rule belongs to `domain-modeling`; say so and stop.

| Invocation | Mode | Runs in |
|---|---|---|
| `/maintain <problem or idea>` | `change` (default) | the plugin repo (`.claude-plugin/`, `skills/`, `hooks/`, `src/`, `UPSTREAM.md`, root `CHANGELOG.md`) |
| `/maintain migration [F-12]` | `migration` | a repo with `features/` |
| `/maintain upstream` | `upstream` | the pipeline's own repo |

- Pipeline files stay untouched until the PM says go; before that only the plan file is written
- Formats of the plan file, the changelog entry and a migration: [PLAN-FORMAT.md](PLAN-FORMAT.md)

## Change

```mermaid
flowchart TD
    IN["1 Intake"] --> EX["2 Explore"]
    EX --> SH["3 Shape"]
    SH -->|PM reacts| SH
    SH --> VA["4 Validate"]
    VA -->|gaps| SH
    VA -->|clean| GO{"5 PM says go"}
    GO -->|no| SH
    GO -->|yes| IM["6 Implement"]
```

### 1. Intake

- Source: the PM's problem or idea, or a finding from `retro` the PM picked
- Short `<slug>`; `.local/maintain/<slug>/plan.md` exists → resume from it
- Goal unclear → one open question

### 2. Explore

Read-only for pipeline files.

- Read `../pipeline-rules/SKILL.md` and every skill and file the topic touches, found by search across `skills/`, `hooks/`, `src/`, `.claude-plugin/` and the root docs, not from memory
- Write into the plan file: how the affected part works today (Mermaid), what each step reads and writes, gaps against the core rules, each with `file:line`
- A "how does X work" question is answered here, from the files

Done when every skill that names the affected file, skill or term is listed in the plan.

### 3. Shape

- Call the Skill tool with "writing-for-agents" before drafting any skill text
- Place the change: a new skill only when no existing skill's one task covers it; repeated deterministic work → a script in the owning skill's folder; a shared rule or format → its one home, linked from the rest
- A skill copied from upstream: an edit to a `verbatim` one makes it `adapted`; the edit and its reason go into its row in `UPSTREAM.md`
- Keep the plan file current: items with evidence and recommended fix, status per item, the PM's decisions with their reasons, files to change, tests, migration
- Per round in chat: what changed in the plan and what needs the PM; link the file
- Questions are open, each with a recommended answer
- Act as a peer: name the core rule or the neighbouring skill an idea would break, and propose an alternative
- A PM correction is recorded as a decision with its reason and stays settled in later rounds

### 4. Validate

Before asking for go, check the plan against:

- The core rules, one by one (`../pipeline-rules/SKILL.md` → Core rules); a rule the change bends is stated in the plan with its reason
- The profile: the change reads keys and markers and carries no state name, round kind or target type of its own (`../pipeline-rules/PROFILE.md`)
- The read-back: every file some skill writes is still read by the skills that read it before; the context lookup order is intact (`../domain-modeling/CONTEXT-LOOKUP.md`)
- Neighbours: every changed name or file searched across `skills/`, `hooks/`, `src/`, `.claude-plugin/`, `README.md`, `UPSTREAM.md`
- The main flow, retraced on paper against `../ask-matt/SKILL.md`
- Migration: does the change alter a file or folder convention that existing feature folders depend on? Yes → a migration is part of the plan

New gaps → back to Shape.

### 5. Go

The PM's explicit go on the plan file. Nothing outside `.local/maintain/<slug>/` is written before it.

### 6. Implement

1. Tests first: a script → run it on a representative input; skill text → 2 to 4 situations from the originating problem, each with the expected behaviour, re-derived by reading the new text fresh.
2. Make the change. A flow change also updates `../ask-matt/SKILL.md`, its `scripts/status.py` when a status rule moved, and the root docs that describe the flow.
3. Search again for every changed name; update or confirm each hit.
4. Run the tests.
5. Migration, when flagged: write the migration file and raise the layout version.
6. Bump versions on every change shipped (no silent content change):
   - `.claude-plugin/marketplace.json` → `version` on the marketplace and on every changed plugin entry (Claude plugins) — bump on any change
   - `package.json` → `version` (OpenCode plugin) — bump on any change
   - `skills/index.json` → bump `version` for each changed skill entry; keep the file in sync when skills/files are added or removed
7. One entry at the top of the root `CHANGELOG.md`.
8. Close: plan status `implemented`, the implementation record filled in; end with the list of changed files.

Done when: the PM said go before any write; tests exist and ran; every hit of the changed names is updated or confirmed; the main flow retraces; plugin/catalog versions are bumped; a skill added or removed is in the right `.claude-plugin/marketplace.json` plugin list and in `skills/index.json`; the changelog entry is written; a needed migration exists.

## Migration

Brings feature folders up to the current layout (`../pipeline-rules/LAYOUT.md`). Change mode writes migrations; this mode runs them. On the PM's call only.

- Every feature folder may carry `.layout-version`: one line, an integer; missing = `1`, the first layout
- Migrations ship with this skill: `migrations/<NN>-<slug>.md`, `<NN>` being the layout version it leads to; none exist while the layout is at `1`

1. List `migrations/`, ascending.
2. Scope: the named feature, or every folder under `features/`.
3. Per feature: read `.layout-version`; pending = every migration above it.
4. Show per feature what is pending and what each does; wait for the yes. A frozen feature is migrated like any other: its layout changes, its content does not.
5. Apply in order: the migration's script when it has one, else its steps. Every step detects its own done-state, so a second run changes nothing. Write the new `.layout-version`.
6. Report per feature: version before → after, what changed, what was skipped as ambiguous.

## Upstream

`/maintain upstream`. On demand only; nothing is fetched or applied at any other time.

1. Run `scripts/check_upstream.sh` from this skill's folder; it reads `UPSTREAM.md`, fetches upstream into a scratch folder and prints a report. It changes no file.
2. Work through the report with the PM: [UPSTREAM-CHECK.md](UPSTREAM-CHECK.md).
