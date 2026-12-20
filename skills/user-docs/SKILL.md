---
name: user-docs
description: User documentation of a feature, one document per audience, written from the generated spec alone and organised by task. Use when the PM wants the documentation for the people who use or support a feature - to create it, patch it after the spec changed, or mark it ready.
argument-hint: '[create | update | status] <ID> [audience]'
disable-model-invocation: true
---

# User docs

Documentation for the people who use or support a feature: what they can do with it, step by step, in the glossary's terms.

Rules, profile and layout: [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md). Which feature when no id is given: [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md).

```mermaid
flowchart LR
    S["generated spec"] --> C["create: one document per audience"]
    C --> P["PM completes placeholders"]
    S2["spec regenerated"] --> U["update: old → new per passage"]
    U -->|PM confirms| D["document patched"]
```

## Reference

- Behaviour comes from the generated spec alone: `features/<band>/<ID>/<ID>-spec.md`, with the terms of the glossary
- Glossary: `GLOSSARY.md` in the docs home ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "Docs"); with a `GLOSSARY-MAP.md` at the root, the glossary of each context named in the feature's `map.md` or, when it names none, of every context
- Interaction spec: every file of the feature named `<ID>-interaction.md` or `<ID>-interaction-<page>.md`, when any exists; navigation paths, UI labels and what is shown on interaction come from there, quoted exactly
- The conversation, the build and a prototype are not sources; something said but not in the spec is not in the document
- Spec silent on a behaviour → a line in the report, never a guess; a placeholder stands only for a screenshot, a label, a path or a PM-supplied detail
- Reasons are not user documentation; no reason is written into a document
- Files written: `features/<band>/<ID>/user-docs/<audience>.md` only; publishing a document is the PM's step
- `Spec as of:` is the spec's `Generated` timestamp, copied exactly, the date and time only, without the word `Generated` or the final period ([../to-spec/SPEC-TEMPLATE.md](../to-spec/SPEC-TEMPLATE.md), "Spec timestamp"); on a frozen spec the `Generated` line, not the `True as of` line

## Before any mode

1. Read the profile; resolve the audiences: [AUDIENCES.md](AUDIENCES.md)
2. Read the feature's `map.md`: `State:` and `Frozen:`
3. No generated spec → say `/to-spec <ID>` comes first; stop
4. A decision ticket with `Status: resolved` or `out-of-scope` and a `Resolved:` stamp later than the spec's `Generated` stamp → say "the spec is behind its records, run `/to-spec <ID>` first"; stop ([../wayfinder/STATE.md](../wayfinder/STATE.md), "Resolved newer than the spec")
5. A `Frozen:` line → every write below first asks the one frozen question ([../wayfinder/STATE.md](../wayfinder/STATE.md), "The frozen rule"); no other variant

## Branches

- `/user-docs create <ID> [audience]` → [Create](#create); no audience → every audience of the profile
- `/user-docs update <ID>` → [Update](#update)
- `/user-docs status <ID>` → [Status](#status)
- `/user-docs <ID>` → Create when no document exists, else Status, then offer Update for each document that is not current
- No feature id → infer it ([../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md))
- An audience the profile does not name → list the valid ones; stop

## Create

A full write. A document that already exists → say that completed placeholders and the PM's own passages would be lost, offer Update instead; overwrite only on a yes.

1. **Read** in full, after checking the feature's `State:` (before `finished` → say so and stop): the spec, the glossary, the interaction spec files when present.
2. **Inventory.** Walk the spec top to bottom; each item lands in exactly one place of the document ([DOC-TEMPLATE.md](DOC-TEMPLATE.md)), or is left out with a stated ground:
   - Every user story → a task, named by what the reader wants to do
   - Every behaviour rule → a step, a "what you will see" or a limit of a task
   - Every acceptance scenario and every case of a rule with cases → a "what you will see", a limit, or a question
   - Every Permissions row of the audience's `roles` → the overview's "who can use it"; a task those roles cannot perform is left out for that audience
   - Every Out of Scope entry → "what it does not do", when a reader would look for it
   - Every Known gaps entry → an internal note with `internal-notes: on`; otherwise left out, ground "internal"
   - Left out on purpose, with that ground: Dependencies, Assumptions, Prototypes, anything the audience cannot observe
3. **Draft** per [DOC-TEMPLATE.md](DOC-TEMPLATE.md), in the audience's language.
   - Every place that needs a screenshot, an exact UI label or a path the sources do not give → a placeholder, as that file defines them
   - Every task and every question carries its trace comment
4. **Self-check**: [Quality check](#quality-check). A failed line is repaired before anything is written.
5. **Write** `features/<band>/<ID>/user-docs/<audience>.md` with `Spec as of:` and `Status: draft`.
6. **Check the file written**: read it back; the four header lines are there, `Spec as of:` equals the spec's string, every placeholder in the text is in the closing list. A failure → stop and report it; do not go on.
7. **Report**: files written, number of tasks, open placeholders by kind, spec items left out with their ground, questions the spec could not answer (each a possible decision ticket through `/wayfinder <ID>`).

Done when: every item from step 2 maps to a place in the document or to a stated ground; every line of the quality check holds.

## Update

Patches, never a rewrite: the PM's completed placeholders and own passages stay.

1. **Per document**, compare its `Spec as of:` with the spec's. Equal → "current", nothing to do for it.
2. **Collect the changes** since that stamp:
   - Entries of `features/<band>/<ID>/CHANGELOG.md` headed later than the stamp, or with the same stamp when the document does not yet show its change ([../pipeline-rules/CHANGELOG-RULES.md](../pipeline-rules/CHANGELOG-RULES.md))
   - Also, for changes no entry covers: decision ids in the document's trace comments that the spec no longer carries, and decision ids of the spec that no trace comment names
3. **Map each change to passages**:
   - Changed behaviour → every task, question and limit whose trace names the old or the new decision id, or whose text states the old behaviour
   - `Removed:` → the passage goes; a line in "what it does not do" when a reader would look for it
   - `Ruled out:` → a line in "what it does not do", when a reader would look for it
   - `Terms:` → every occurrence of the old term, and "Terms"
   - A new rule with no passage → a new task, or a step or limit of an existing one
   - `No change to the spec: ...` → nothing; the stamp only
4. **Show** per document, per passage: old → new, with the changelog entry or decision id it follows from. Ask once per document; the PM may drop single passages. No write before the yes.
5. **Patch** the confirmed passages only.
   - New gaps → new placeholders, added to the closing list
   - `Spec as of:` → the spec's current string, only when every change was applied or the PM dropped it knowingly
   - `Status: ready` falls back to `draft` when a placeholder was added
6. **Self-check** the patched passages: [Quality check](#quality-check).
7. **Check the file written**: as Create step 6. A failure → stop and report it.
8. **Report**, per document: passages changed, placeholders added and closed.

## Status

What is current and what is open is derived by `python3 ../ask-matt/scripts/status.py <ID>` (it owns that logic); run it and show its user-docs lines. A document for an audience the profile no longer names is listed as such.

The one write: the PM says a document is ready → set `Status: ready`; refused while a placeholder is open or the document is not current, listing what is in the way. Check the file after the write.

## Quality check

Before every write, on the whole document (Create) or the patched passages (Update):

- Every task traces to a behaviour rule or acceptance scenario of the spec
- No behaviour stated that the spec does not hold; numbers and limits as the spec writes them
- Glossary terms exactly as the glossary defines them; no synonym, no term from its `_Avoid_` lines
- Without `internal-notes: on`: no decision id or decision ticket number in the visible text; no internal note
- Every placeholder in the text is in the closing list, and the reverse
- Labels and paths quoted from the interaction spec match it character by character

## Lifecycle

States and markers: [../pipeline-rules/LIFECYCLE.md](../pipeline-rules/LIFECYCLE.md).

- Before `finished`: nothing is written; the spec is not finished
- From `finished` up to the truth handover: run Update after every `/to-spec` regeneration; `wayfinder` lists a document that is not current on its soft list, update it before the freeze
- Frozen feature: the one frozen question applies to every write; on a yes, a created document gets the template's "true as of" line with the `Frozen:` date. Status does not compare the stamp; the document describes shipped behaviour

## Next step

End with one line: run `python3 ../ask-matt/scripts/status.py next <ID>` and print its line unchanged ([../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step").
