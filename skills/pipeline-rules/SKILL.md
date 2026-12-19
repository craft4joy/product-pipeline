---
name: pipeline-rules
description: Shared rules of the product pipeline - core rules, profile, lifecycle markers, file layout, changelog triggers. Use when the user asks how the pipeline is set up in this repo, or when a task needs a rule, profile key, lifecycle marker, file location or changelog trigger the pipeline defines.
---

# Pipeline rules

The vocabulary and rules every pipeline skill works by. This skill is a reference to consult: it writes nothing and changes no files. Read the part that answers the question; do not restate it elsewhere. A question that no part answers: say so, do not guess.

- Profile, its keys and how to read it: [PROFILE.md](PROFILE.md)
- Lifecycle, the three markers, source of truth, state stamp: [LIFECYCLE.md](LIFECYCLE.md)
- Where every file lives: [LAYOUT.md](LAYOUT.md)
- When a changelog entry is written and what it holds: [CHANGELOG-RULES.md](CHANGELOG-RULES.md)
- What a step does with a finding (fix, retry once, a decision ticket): [FINDINGS.md](FINDINGS.md)
- Rules every skill follows (which feature with no argument, sub-agents, unattended runs, scripts): [SKILL-RULES.md](SKILL-RULES.md)

## Core rules

Fixed in every profile.

1. Every piece of knowledge has exactly one home; everything else links to it
2. The spec is generated from the records, never edited by hand
3. Every decision is recorded with its reason; a reason the PM did not give after one ask is never invented ([REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md), "Entry" says what is then written)
4. Facts are looked up, decisions are asked
5. Knowledge is read back: the next question starts from what is already settled
6. One mechanism for every change: a decision ticket on the feature's map
7. Which record is the source of truth depends on the phase of the feature: [LIFECYCLE.md](LIFECYCLE.md), "Source of truth"
8. Each skill does one task
9. What was decided lives in its decision ticket; `reasons.md` lists the decisions that have a reason (rule 3)

## Next step

Every skill ends with one line, the next step: run `python3 ../ask-matt/scripts/status.py next <ID>` (path from the skill's folder, `--root` when not at the workspace root) and print its line unchanged. A skill whose next step never varies may keep a static line instead; `status.py` owns every other.

## Terms

The vocabulary has one home: [docs/GLOSSARY.md](../../docs/GLOSSARY.md) in the code repo. Terms are defined there only; a skill that needs one links to it. Say "decision ticket" or "implementation ticket", never "ticket" alone; say "workspace" or "code repo", never "repo" alone; "reason" is the word for why a decision was taken.

## Outward writers

Only these write outside the workspace's files: `publish`, `to-tickets` and `triage` (to the issue tracker), and the write-code skills (branches). Every other skill reads at most.

## Git

Git is by-hand unless the profile says otherwise: `git.commits`, `write-code.branch` and `write-code.merge-request` bind every skill that commits or opens a merge request, and `git push` is always blocked. The one statement: [PROFILE.md](PROFILE.md), "git".

## When the profile is missing

No `pipeline.yaml` at the workspace root: work with the defaults in [PROFILE.md](PROFILE.md) and say once that `/setup-product-pipeline` writes one.

Next step: go back to the skill that called this one; with no caller, answer the user's question and name the files you read.
