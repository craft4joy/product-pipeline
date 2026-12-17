---
name: user-docs
description: User documentation of a feature, one document per audience (end users, administrators, internal teams), written from the generated spec alone and organised by task - create it, patch it after the spec changed, or see whether it is current.
argument-hint: '[F-12] [create | update | status] [audience]'
disable-model-invocation: true
---

# User docs

Documentation for the people who use or support a feature: what they can do with it, step by step, in the glossary's terms.

Read `../pipeline-rules/SKILL.md` for the rules, the profile and the layout.

```mermaid
flowchart LR
    S["generated spec"] --> C["create: one document per audience"]
    C --> P["PM completes placeholders"]
    S2["spec regenerated"] --> U["update: old → new per passage"]
    U -->|PM confirms| D["document patched + what-changed note"]
    D --> H["truth handover: document left as it is"]
```

## Reference

- Behaviour comes from the generated spec alone: `features/<band>/<ID>/<ID>-spec.md`, with `GLOSSARY.md` for its terms
- The conversation, the build and a prototype are not sources; something said but not in the spec is not in the document
- Spec silent on a behaviour → a line in the report, never a guess; a placeholder stands only for a screenshot, a label, a path or a PM-supplied detail
- With `features/<band>/<ID>/<ID>-interaction.md` present: navigation paths, UI labels and what is shown on interaction come from there, quoted exactly
- Reasons are not user documentation; they appear only where the audience has `reasons: on` ([AUDIENCES.md](AUDIENCES.md))
- Files written: `features/<band>/<ID>/user-docs/<audience>.md` only; publishing a document is the PM's step: the wiki of the `publish` skill (`../publish/SKILL.md`) is one possible place, and that skill does not carry these files

## Before any mode

1. Read the profile; resolve the audiences: [AUDIENCES.md](AUDIENCES.md)
2. Read the feature's `map.md`: `State:` and `Frozen:`
3. No generated spec → say `/to-spec <ID>` comes first; stop
4. The spec is older than the newest resolved decision ticket → say "the spec is behind its records, run `/to-spec <ID>` first"; stop

## Branches

- `/user-docs create F-12 [audience]` → [Create](#create); no audience → every audience of the profile
- `/user-docs update F-12` → [Update](#update)
- `/user-docs status F-12` → [Status](#status)
- `/user-docs F-12` → Create when no document exists, else Status, then offer Update for each document that is not current
- No feature id → ask for it
- An audience the profile does not name → list the valid ones; stop

## Create

A full write. A document that already exists → say that completed placeholders and the PM's own passages would be lost, offer Update instead; overwrite only on a yes.

1. **Read** in full: the spec, `GLOSSARY.md`, the interaction spec when present. For an audience with `internal-notes: on` also the sources under [Internal sources](#internal-sources).
2. **Inventory.** Walk the spec top to bottom; each item lands in exactly one place of the document ([DOC-TEMPLATE.md](DOC-TEMPLATE.md)), or is left out with a stated ground:
   - Every user story → a task, named by what the reader wants to do
   - Every behaviour rule → a step, a "what you will see" or a limit of a task
   - Every acceptance scenario and every case of a rule with cases → a "what you will see", a limit, or a question
   - Every Permissions row → the overview's "who can use it"; a task the audience's roles cannot perform is left out for that audience
   - Every Out of Scope entry → "what it does not do", when a reader would look for it
   - Every Known gaps entry → an internal note, only with `internal-notes: on`
   - Left out on purpose: Dependencies, Assumptions, Prototypes, anything the audience cannot observe
3. **Draft** per [DOC-TEMPLATE.md](DOC-TEMPLATE.md), in the audience's language and tone.
   - Every place that needs a screenshot, an exact UI label or a path the sources do not give → a placeholder, as that file defines them
   - Every task and every question carries its trace comment
4. **Self-check**: [Quality check](#quality-check). A failed line is repaired before anything is written.
5. **Write** `features/<band>/<ID>/user-docs/<audience>.md`.
   - `Spec as of:` the timestamp in the spec's header, copied exactly (`../to-spec/SPEC-TEMPLATE.md`, "Spec timestamp")
   - `Status: draft`
   - Feature before `finished` → allowed, and the document carries the draft line of the template
6. **Report**: files written, number of tasks, open placeholders by kind, spec items left out with their ground, questions the spec could not answer (each a possible decision ticket through `/wayfinder <ID>`).

Done when: every item from step 2 maps to a place in the document or to a stated ground; every line of the quality check holds.

### Internal sources

Read only for an audience with `internal-notes: on`. They yield questions and reasons, never behaviour.

- `material/review-*.md` and `material/collect-log.md`, when present: what people asked or stumbled over → candidates for "Questions"; the answer comes from the spec, and a question the spec does not answer is left out and named in the report
- With `reasons: on`: the active entries of `reasons.md` for the decision ids the document traces to; reason in plain words, the id never shown

## Update

Patches, never a rewrite: the PM's completed placeholders and own passages stay. Refused on a frozen feature: [After the truth handover](#after-the-truth-handover).

1. **Per document**, compare its `Spec as of:` with the spec's header. Equal → "current", nothing to do for it.
2. **Collect the changes** since the stamp:
   - Entries of `features/<band>/<ID>/CHANGELOG.md` dated after the stamp's day; an entry of the same day counts when the document does not yet show its change (`../pipeline-rules/CHANGELOG-RULES.md`)
   - Decision ids in the document's trace comments that the spec no longer carries; decision ids of the spec that no trace comment names
   - The second line catches what no entry covers: rounds before `tracking-from` write none
3. **Map each change to passages**:

| Change | Passages |
|---|---|
| changed behaviour | every task, question and limit whose trace names the old or the new decision id, or whose text states the old behaviour |
| `Removed:` | the task or passage goes; a line in "what it does not do" when a reader would look for it |
| `Ruled out:` | a line in "what it does not do", when a reader would look for it |
| `Terms:` | every occurrence of the old term, and "Terms" |
| new rule without a passage | a new task, or a step or limit of an existing one |
| `No change to the spec.` | none; the stamp only |

4. **Show** per document, per passage: old → new, with the changelog entry or decision id it follows from. Ask once per document; the PM may drop single passages. No write before the yes.
5. **Patch** the confirmed passages only.
   - New gaps → new placeholders, added to the closing list
   - `Spec as of:` → the spec's current string, only when every change was applied or the PM dropped it knowingly
   - `Status: ready` falls back to `draft` when a placeholder was added
6. **Self-check** the patched passages: [Quality check](#quality-check).
7. **Report**, per document: passages changed, placeholders added and closed, and the **what-changed note**:
   - A short list the PM can send to the audience: what is different for the reader, in the audience's language and terms
   - One line per change the reader can notice; a change the audience cannot observe is left out
   - External audience: no internal vocabulary, no reasons
   - Shown in the answer, written to no file

## Status

Derived on every call, as in `/ask-matt <ID>`.

- Per audience of the profile: document exists or not
- Per document: `Status:`, current or not (`Spec as of:` against the spec's header; the two strings differ → not current), open placeholders by kind
- A document for an audience the profile no longer names → listed as such
- Frozen feature → the stamp is not compared; say that the document describes shipped behaviour
- The one write: the PM says a document is ready → set `Status: ready`; refused while a placeholder is open or the document is not current, listing what is in the way

## Quality check

Before every write, on the whole document (Create) or the patched passages (Update):

- Every task traces to a behaviour rule or acceptance scenario of the spec
- No behaviour stated that the spec does not hold; numbers and limits as the spec writes them
- Glossary terms exactly as `GLOSSARY.md` defines them; no synonym, no term from its `_Avoid_` lines
- External audience: no decision id, round id or decision ticket number in the visible text; no reason; no internal note
- Every placeholder in the text is in the closing list, and the reverse
- Labels and paths quoted from the interaction spec match it character by character

## Lifecycle

States and markers: `../pipeline-rules/LIFECYCLE.md`.

- Before `finished`: Create allowed, as a draft that says so
- From `finished` up to the truth handover: run Update after every `/to-spec` regeneration
- At the handover: `wayfinder` lists a document that is not current on its soft list (`../wayfinder/STATE.md`); update it before the freeze

### After the truth handover

A map with a `Frozen:` line.

- Update is refused: the document now describes shipped behaviour, and no round opens on this feature
- Create is still possible for an audience without a document: written from the frozen spec, with the template's "true as of" line
- The PM's part from here: keep the document where its readers find it; a correction of wording is a hand edit; a change of behaviour is a new idea
- With `baseline.use: on`, later changes to this behaviour come from the features that make them, each with its own user docs
- **Superseded tasks**: when this skill runs for a later feature whose map names a frozen feature (`Depends on:`, or an idea with `Related to:`), or the PM names one → per task of the frozen feature's documents that the later feature changes or replaces, same audience, offer a superseded note ([DOC-TEMPLATE.md](DOC-TEMPLATE.md), "Superseded note"); on a yes, add it. It is the only write this skill makes to a frozen feature's document
