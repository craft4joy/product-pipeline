---
name: pipeline-rules
description: Shared rules of the product pipeline - core rules, profile, lifecycle markers, file layout, changelog triggers. Use when another pipeline skill needs them, or when the user asks how the pipeline is set up in this repo.
---

# Pipeline rules

The vocabulary and rules every pipeline skill works by. Read the part you need; do not restate it elsewhere.

- Profile, its keys and how to read it: [PROFILE.md](PROFILE.md)
- Lifecycle, the three markers, source of truth, state stamp: [LIFECYCLE.md](LIFECYCLE.md)
- Where every file lives: [LAYOUT.md](LAYOUT.md)
- When a changelog entry is written and what it holds: [CHANGELOG-RULES.md](CHANGELOG-RULES.md)
- What a step does with a finding (fix, retry once, a decision ticket): [FINDINGS.md](FINDINGS.md)

## Core rules

Fixed in every profile.

1. Every piece of knowledge has exactly one home; everything else links to it
2. The spec is generated from the records, never edited by hand
3. Every decision is recorded with its reason — unless no reason is given after the ask: no entry, the decision stands in its decision ticket's Answer, complete (see [REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md), "Entry")
4. Facts are looked up, decisions are asked
5. Knowledge is read back: the next question starts from what is already settled
6. One mechanism for every change: a decision ticket on the feature's map
7. The spec is the source of truth until the truth handover, the code after it
8. Status is derived from the files, never written by hand
9. Each skill does one task
10. Every decision of a feature with a PM-given reason is listed in its `reasons.md` with its reason; a decision still without one after the ask has no entry and stands in its decision ticket's Answer (see [REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md), "Entry"); what was decided lives in its decision ticket

## Next step

Every skill ends with one line, the next step: run `python3 ../ask-matt/scripts/status.py next <ID>` (path from the skill's folder, `--root` when not at the repo root) and print its line unchanged. A skill whose next step never varies may keep a static line instead; `status.py` owns every other.

## Terms

- **Idea**: an `enhancement` issue before it becomes a feature
- **Backlog**: the ranked list of ready ideas; never the tool that holds them
- **Feature**: the unit of work; one folder under `features/`
- **Decision ticket**: one open question on a feature's map; its resolution is a decision or a fact
- **Answer**: the `## Answer` section of a decision ticket, holding the decisions taken and the facts with their sources
- **Implementation ticket**: one slice of build work, cut from the finished spec by `to-tickets`
- **Target**: one value of a target type (customer, product part, ...) an idea or feature is specific to
- **Truth handover**: the moment the spec is frozen and the code becomes the source of truth
- Always say "decision ticket" or "implementation ticket", never a bare "ticket"
- Always say "reason"

## Outward writers

Only these write outside the repo's files: `publish`, `to-tickets` and `triage` (to the issue tracker), and the write-code skills (branches). Every other skill reads at most.

## Git

With the profile's `git.commits: by-hand` (the default) no skill stages, commits or pushes, and none offers to; it ends by naming the files it changed. Details: [PROFILE.md](PROFILE.md), "git".

## When the profile is missing

No `pipeline.yaml` at the repo root: work with the defaults in [PROFILE.md](PROFILE.md) and say once that `/setup-product-pipeline` writes one.
