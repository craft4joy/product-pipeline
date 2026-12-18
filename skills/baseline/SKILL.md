---
name: baseline
description: Create and keep the baseline - what the product does today, every fact with its source and an evidence tag. Use to document shipped behaviour of a product or product part, repair the baseline after code changes, record answers to its open questions, or fold a frozen feature's spec into it.
argument-hint: '[create | update | answer | fold] [<product> | F-12]'
---

# Baseline

`baseline/<product>/` (with `baseline.home: code-repo`, or `docs.home: code-repo` and no `baseline.home`: `docs/baseline/<product>/` in the `write-code.repo` checkout): what the product does today. Read by the context lookup (`../domain-modeling/CONTEXT-LOOKUP.md`) and by `triage` (already exists?).

- Optional: only with `baseline.use: on` in the profile (`../pipeline-rules/PROFILE.md`). Off → say so, name `/setup-product-pipeline`, stop
- Layout, fact lines, evidence tags, `sources.md`, `open-questions.md`: [BASELINE-FORMAT.md](BASELINE-FORMAT.md). Read it first, every run
- **Sourced or absent**: a statement without a source is not written; what is unknown goes to `open-questions.md`
- **One home**: a fact lives in one topic file; every other place links to it
- Today only: plans and intent stay in `features/`; terms stay in `GLOSSARY.md`
- Working files of a run (fact bases, notes from observation) go to a scratch folder outside the repo

| Invocation | Mode | Needs |
|---|---|---|
| `/baseline create <product>` | new baseline for a product or product part, once | read access to the code |
| `/baseline update <product>` | repair after drift | read access to the code |
| `/baseline answer <product>` | record a person's answers to open questions | files only |
| `/baseline fold <feature>` | carry a frozen spec's behaviour rules in | files only |

A mode whose need is not met: say what is missing and stop.

```mermaid
flowchart LR
    C["create<br/>once"] --> B["baseline/&lt;product&gt;/"]
    F["fold<br/>at a truth handover"] --> B
    A["answer"] --> B
    B --> D{"drift?"}
    D -->|yes| U["update<br/>repair"]
    U --> B
```

## Create

1. **Scope with the PM**, in one round of questions, each with a recommended answer: product or product part; which surfaces (service, each client, integrations); where the code is; whether a running system can be observed, as which roles, and whether writing there is allowed; language of labels. Done when every answer is noted in the draft `sources.md`.
2. **Record source versions**: `git -C <repo> rev-parse --short HEAD` for every repo that will be cited, into `sources.md`.
3. **Research**: one background agent per area, all at once, briefs in [RESEARCH-BRIEFS.md](RESEARCH-BRIEFS.md). Each writes a fact base. Done when every agent delivered one; re-run an agent that returned without.
4. **Observe in a running system when one is available**: walk the checklists the research agents left, per role. What is seen confirms a fact for that configuration; the general rule still comes from the code. Record what was observed, on which configuration, and what was not, in `sources.md`. Undo every write made while observing. No running system → every fact stays `[code]`; say so in `sources.md`.
5. **Write**: read every fact base in full, then write the topic files, `index.md` and `open-questions.md` per the format. Check in code yourself the claims the rest rests on.
6. **Citation check**: `python3 scripts/check_citations.py baseline/<product>` from this skill's folder → 0 problems.
7. **Audit**: two independent agents with the audit brief, given the files and not your reasoning. Verify each finding in code yourself; then fix the fact or move it to `open-questions.md`. Run step 6 again.

Done when: the checker reports 0 problems; every audit finding is fixed or listed as an open question; `sources.md` is complete; no login, name of an account or token is in any file.

## Update

Repair only. A baseline kept current (by `fold` with `baseline.kept-current-by: spec`, or by the performer of `docs.kept-current-by`, builder or PM, with `docs`) needs it only when drift shows.

1. **Drift check** ([BASELINE-FORMAT.md](BASELINE-FORMAT.md) → Drift check): compare the recorded source versions with the code; list changed files per topic file, and changed files no topic file watches.
2. Per changed, watched file: read the diff, re-check every fact citing it, correct statement and line.
3. Per unwatched change: judge "no effect on behaviour", or write the new fact and add the path to the watched paths.
4. Facts tagged `[spec: <ID>]` in a touched topic file: verify in code; confirmed → the tag becomes `[code]`, the link to the spec stays; contradicted → `[conflict]`.
5. A changed flow a user sees: observe it again when a running system is available.
6. Citation check, then one audit agent on the touched topic files.
7. New commits, dates and `Last checked:` into `sources.md`, then run the citation check again: every citation is re-resolved against the new recorded commit.

Done when: every changed path is watched or judged; checker 0 problems; `sources.md` carries the new versions.

## Answer

- Open questions are put to the person who knows with the `to-questionnaire` skill: tell the PM to run `/to-questionnaire` with `open-questions.md` as the gap. This mode records what comes back
- Per answered item, check the answer against the code first:

| Code | Then |
|---|---|
| agrees | write the fact into its topic file: `[person: <name>, <date>]` plus the code citation |
| silent (outside system, configuration, intent) | write it with `[person: <name>, <date>]` alone |
| disagrees | write both sides under one `[conflict]` fact; the item stays open |

- Answered → removed from `open-questions.md`; "don't know" → stays, with who was asked and when
- An answer that reveals a decision still to make (intended, or a bug?) is not baseline content: tell the PM to capture it as an idea with `/triage`
- Done when every answered item is in its topic file or marked as conflict, and the checker reports 0 problems

## Fold

`/baseline fold F-12`. At a feature's truth handover (`../pipeline-rules/LIFECYCLE.md`), with `baseline.kept-current-by: spec`.

1. Preconditions: the feature's map has `Frozen:`; `kept-current-by` is `spec`. Otherwise say which one fails and stop.
2. Read the frozen spec. Take its behaviour rules: what the product does, for whom, under which condition. Leave out goals, reasons, exclusions, test cases.
3. Per rule, find its home through the product's `index.md`:
   - A fact on the same behaviour exists → replace it; the baseline says what holds today, the old statement goes
   - None → add it to the topic file it belongs to; no fitting file → a new topic file plus its row in `index.md`
   - The existing fact is `[seen]`, `[api]` or `[code]` at a source version newer than the freeze date and says otherwise → `[conflict]`, both sides
4. Tag every folded fact `[spec: <ID>]` with a link to the spec section: from the spec, not yet verified in code.
5. Show the PM the list old → new per topic file; write after the yes.
6. Citation check → 0 problems.

Done when every behaviour rule of the spec is in exactly one topic file, or listed to the PM as not folded with the reason.
