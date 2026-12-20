# Pipeline change

How a change to the pipeline travels in this workspace. The pipeline's own skills carry the steps; this file carries only what is specific to changing the pipeline.

## The route

```mermaid
flowchart LR
    I["idea in ideas/"] --> T["/triage"]
    T --> W["/wayfinder — map + decision tickets"]
    W --> G["/grill-with-docs"]
    G --> S["/to-spec — full spec"]
    S --> V["Validate: five checks"]
    V -->|gap| G
    V -->|clean| K["/to-tickets"]
    K --> B["Build in repos/product-pipeline"]
    B --> R["Release: scripts/versions.sh"]
```

- A pipeline change is a feature like any other: idea → triage → map → decisions → full spec → check → finished → implementation tickets → build
  - Source: F-01 D-05
  - Since: 2026-12-14
- `State:` moves only through `wayfinder` and `auto-build`'s build move, on the PM's word
  - Source: `repos/product-pipeline/skills/pipeline-rules/LIFECYCLE.md`
  - Since: 2026-12-14
- A build never changes behaviour without a decision record
  - Source: [`repos/product-pipeline/skills/pipeline-rules/SKILL.md`](../../skills/pipeline-rules/SKILL.md), core rules
  - Since: 2026-12-14

## Shaping

- Explore read-only first: read every skill and file the topic touches, found by search across `repos/product-pipeline/skills/`, `hooks/`, `src/`, `.claude-plugin/` and root docs, not from memory
- Call the `writing-for-agents` skill before drafting any skill text
- Place the change:
  - A new skill only when no existing skill's one task covers it
  - Repeated deterministic work → a script (in the owning skill's folder in the plugin, or in this workspace's `scripts/` when only the maintainer runs it)
  - A shared rule or format → its one home, linked from the rest
  - Reason: each skill does one task; every piece of knowledge has exactly one home
  - Source: [`repos/product-pipeline/skills/pipeline-rules/SKILL.md`](../../skills/pipeline-rules/SKILL.md), core rules
  - Since: 2026-12-14
- A skill copied from upstream: an edit to a `verbatim` one makes it `adapted`
  - The edit and its reason go into its row in `repos/product-pipeline/UPSTREAM.md`
  - Source: `repos/product-pipeline/UPSTREAM.md`, "## Verbatim rule"
  - Since: 2026-12-14
- A PM correction is a decision with its reason, recorded in the decision ticket; it stays settled in later rounds
  - Source: [`repos/product-pipeline/skills/pipeline-rules/SKILL.md`](../../skills/pipeline-rules/SKILL.md), core rules
  - Since: 2026-12-14

## Validate — five checks before build

Run once the spec is finished and before its implementation tickets are built. Record the result; a gap sends the change back to shaping, not into the build.

- [ ] Core rules — checked one by one against [the core rules](../../skills/pipeline-rules/SKILL.md); a rule the change bends is stated with its reason
- [ ] Profile — the change reads keys and markers from `pipeline.yaml` and carries no state name or target type of its own (`repos/product-pipeline/skills/pipeline-rules/PROFILE.md`)
- [ ] Read-back — every file some skill writes is still read by the skills that read it before; the context lookup order is intact (`repos/product-pipeline/skills/domain-modeling/CONTEXT-LOOKUP.md`)
- [ ] Neighbour names — every changed name or file searched across `skills/`, `hooks/`, `src/`, `.claude-plugin/`, `README.md`, `UPSTREAM.md`
- [ ] Main-flow retrace — the flow retraced on paper against `repos/product-pipeline/skills/ask-matt/SKILL.md`

- Source: F-01 D-08 (carried over from the deleted `maintain` skill, step 4)
- Since: 2026-12-14

## Record of the validate pass

- The result is `features/<ID>/material/validate-<date>.md`, one line per check; `python3 scripts/maintainer-checks.py five-checks <ID>` counts the lines (F-11 D-29)
- Each line carries `✓`, or the gap that sends the change back
- No new skill, no new `check` kind, no new command runs this pass
  - Source: F-01 D-08
  - Since: 2026-12-14

## Go and implement

- Nothing outside the agreed change is written before the PM's explicit go on the plan (the map + resolved decisions + spec)
- Tests first:
  - A script → run it on a representative input
  - Skill text → 2 to 4 situations from the originating problem, each with the expected behaviour, re-derived by reading the new text fresh
- Make the change
  - A flow change also updates `ask-matt`'s `SKILL.md`, its `scripts/status.py` when a status rule moved, and the root docs that describe the flow
- Search again for every changed name; update or confirm each hit
- Run the tests
- Migration, when the change alters a file or folder convention: see `release.md`
- Version bumps: see `release.md`
- The record of a change: see `release.md`
- Close by naming the files changed (`git.commits: by-hand`)

Done when:
- The PM said go before any write outside the agreed change
- Tests exist and ran (script on a representative input; skill text re-derived fresh)
- Every hit of the changed names is updated or confirmed
- The main flow retraces against `ask-matt`
- Versions are bumped (`scripts/versions.sh`, see `release.md`) and `--check` passes
- A needed migration exists (`release.md`), when a folder convention changed
- The files changed are named
