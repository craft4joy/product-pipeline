---
name: documentation
description: Create and keep the tech-documentation - what the product does today, every fact with its source and an evidence tag. Use to document shipped behaviour of a product or product part, repair the tech-documentation after code changes, record answers to its open questions, or fold a frozen feature's spec into it.
argument-hint: '[create | update | answer | fold] [<product> | F-12]'
---

# Tech-documentation

`tech-documentation/<product>/` in the workspace (with `tech-documentation.home: code-repo`, or `docs.home: code-repo` and no `tech-documentation.home`: `docs/tech-documentation/` in the `write-code.repo` checkout, with no product subfolder, the code repo being the one product): what the product does today. Read by the context lookup (`../domain-modeling/CONTEXT-LOOKUP.md`) and by `triage` (already exists?).

- Optional: only with `tech-documentation.use: on` in the profile (`../pipeline-rules/PROFILE.md`). Off → say so, name `/setup-product-pipeline`, stop
- Layout, fact lines, evidence tags, `sources.md`, `open-questions.md`: [DOCUMENTATION-FORMAT.md](DOCUMENTATION-FORMAT.md). Read it first, every run
- **Sourced or absent**: a statement without a source is not written; what is unknown goes to `open-questions.md`
- **One home**: a fact lives in one topic file; every other place links to it
- Today only: plans and intent stay in `features/`; terms stay in `GLOSSARY.md`
- Working files of a run (fact bases: the files the research agents write; notes from observation) go to a scratch folder outside every repo: the session's scratchpad when the host names one, else a new temp folder. Give each agent the absolute path of its file ([sub-agents](../pipeline-rules/SKILL-RULES.md))
- Checks: every step that writes ends with a check of what it wrote; a check that fails stops the run and reports which one. Unattended: [unattended runs](../pipeline-rules/SKILL-RULES.md)
- Paths: commands run from the workspace root (where `pipeline.yaml` is) with absolute paths; "workspace" is that root, "code repo" a checkout under `repos/`

| Invocation | Mode | Needs |
|---|---|---|
| `/documentation create <product>` | new tech-documentation for a product or product part, once; the folder already exists → say so, offer `update`, stop | read access to the code |
| `/documentation update <product>` | repair after drift | read access to the code |
| `/documentation answer <product>` | record a person's answers to open questions | files only |
| `/documentation fold <feature>` | carry a frozen spec's behaviour rules in | files only |

A mode whose need is not met: say what is missing and stop. `fold` runs at a truth handover, `answer` when answers came back, `update` when drift shows, `create` once.

## Create

1. **Scope with the PM**, in one round of questions, each with a recommended answer: product or product part; which surfaces (service, each client, integrations); where the code is; whether a running system can be observed, as which roles, and whether writing there is allowed; language of labels. Write the answers into `sources.md` in the tech-documentation folder (the draft; step 7 completes it). Check: the file exists and holds every answer.
2. **Record source versions**: `git -C <repo> rev-parse --short HEAD` for every repo that will be cited, into `sources.md`. Check: one row per cited repo.
3. **Research**: one background agent per area, all at once, briefs in [RESEARCH-BRIEFS.md](RESEARCH-BRIEFS.md). Each writes a fact base. Done when every agent delivered one; re-run an agent that returned without. A fact base is a file of cited facts; the agent writes it to the path you gave.
4. **Observe in a running system when one is available**: walk the checklists the research agents left, per role. What is seen confirms a fact for that configuration; the general rule still comes from the code. Record what was observed, on which configuration, and what was not, in `sources.md`. Undo every write made while observing. No running system → every fact stays `[code]`; say so in `sources.md`.
5. **Write**: read every fact base in full, then write the topic files, `index.md` and `open-questions.md` per the format. Check in code yourself the claims the rest rests on. Check: every topic file has its row in `index.md`.
6. **Citation check**: `python3 <this skill's folder>/scripts/check_citations.py <tech-documentation folder> --root <workspace root>` (absolute paths) → 0 problems. Lines reported "not verified" are not problems but are not checked either: say how many.
7. **Audit** (a second read of the written files against the code by agents that did not write them): two independent agents with the audit brief, given the files and not your reasoning. Verify each finding in code yourself; then fix the fact or move it to `open-questions.md`. Run step 6 again, then finish `sources.md`.

Done when: the checker reports 0 problems; every audit finding is fixed or listed as an open question; `sources.md` is complete; no login, name of an account or token is in any file.

## Update

Repair only. A tech-documentation kept current (by `fold` with `tech-documentation.kept-current-by: spec`, or by the performer of `docs.kept-current-by`, builder or PM, with `docs`) needs it only when drift shows.

1. **Drift check** ([DOCUMENTATION-FORMAT.md](DOCUMENTATION-FORMAT.md) → Drift check): compare the recorded source versions with the code; list changed files per topic file, and changed files no topic file watches.
2. Per changed, watched file: read the diff, re-check every fact citing it, correct statement and line. Check: re-read each corrected line against the code.
3. Per unwatched change: judge "no effect on behaviour", or write the new fact and add the path to the watched paths.
4. Facts tagged `[spec: <ID>]` in a touched topic file: verify in code; confirmed → the tag becomes `[code]` with its code citation, the link to the spec stays; contradicted → `[conflict]`.
5. A changed flow a user sees: observe it again when a running system is available.
6. Citation check (as in Create, step 6), then one audit agent on the touched topic files.
7. New commits, dates and `Last checked:` into `sources.md`, then run the citation check again: every citation is re-resolved against the new recorded commit. Check: no row still holds the old commit.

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
- An answer that reveals a decision still to make (intended, or a bug?) is not tech-documentation content: tell the PM to capture it as an idea with `/triage`
- Done when every answered item is in its topic file or marked as conflict, and the checker reports 0 problems

## Fold

`/documentation fold F-12`. At a feature's truth handover, when the fold condition of `../pipeline-rules/LIFECYCLE.md` holds.

1. Preconditions: the feature's map has `Frozen:`; the fold condition holds. Otherwise say which one fails and stop.
2. Read the frozen spec. Take its behaviour rules: what the product does, for whom, under which condition. Leave out goals, reasons, exclusions, test cases.
3. Per rule, find its home through the product's `index.md`:
   - A fact on the same behaviour exists → replace it; the tech-documentation says what holds today, the old statement goes
   - None → add it to the topic file it belongs to; no fitting file → a new topic file plus its row in `index.md`
   - The existing fact is `[seen]`, `[api]` or `[code]` at a source version newer than the freeze date and says otherwise → `[conflict]`, both sides
4. Tag every folded fact `[spec: <ID>]` with a link to the spec section: from the spec, not yet verified in code.
5. Show the PM the list old → new per topic file; write after the yes.
6. Citation check (as in Create, step 6) → 0 problems; each folded fact is in the file the list named.

Done when every behaviour rule of the spec is in exactly one topic file, or listed to the PM as not folded with the reason.

## Next step

End with the one line of `python3 <ask-matt folder>/scripts/status.py next [<ID>]` ([Next step](../pipeline-rules/SKILL.md)), printed unchanged: the ID after `fold`, none after the other modes.
