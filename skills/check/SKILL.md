---
name: check
description: Check a feature's spec or the whole knowledge base and file the findings as decision tickets. Three kinds - cross-effects (hidden effects on other features, rules and the tech-documentation, reversed decisions), quality (the generated spec against a checklist), lint (contradictions, orphans, overtaken claims, retired and ambiguous terms across the repo). Use after to-spec regenerated a spec, before a feature moves on, or when the user asks whether the records still agree.
argument-hint: '[F-12] [cross-effects | quality | lint]'
---

# Check

Autonomous: no interview. Finds, records, files. Resolving a finding is `grill-with-docs`' job.

Read `../pipeline-rules/SKILL.md` for the rules, the profile and the layout, and [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md) for the rules every skill follows (no feature id, sub-agents, unattended runs).

- `<band>` in a path is `open` or `closed`, from the feature's `State:`: [../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md)
- Unattended (a sub-agent, `auto-build`): this skill asks nothing anyway, so a run never waits

## Kinds

| Argument | Looks at | Method |
|---|---|---|
| `cross-effects` | one feature's spec against other features, product rules, tech-documentation | [CROSS-EFFECTS.md](CROSS-EFFECTS.md) |
| `quality` | one feature's generated spec, and its interaction spec, against a checklist | [QUALITY-CHECKLIST.md](QUALITY-CHECKLIST.md) |
| `lint` | every feature, `rules/`, `GLOSSARY.md`, `ideas/open/`, `ideas/closed/`, tech-documentation | [LINT.md](LINT.md) |

- `cross-effects` and `quality` need a feature id and a generated spec (`features/<band>/<ID>/<ID>-spec.md`)
  - No feature id → infer it and state it, as SKILL-RULES.md, "Which feature is meant", says
  - No spec → say `to-spec` comes first and stop; no record, no decision ticket
- `lint` takes no feature id; one given is ignored

## No kind given

Derive what is due from the run records in `material/`:

- `cross-effects` is due: no `check-cross-effects-N.md`, or the spec changed since the newest one
- `quality` is due: no `check-quality-N.md`, or the spec changed since the newest one
- `lint` is never due on its own; offer it in the report
- "Spec changed since": the record's `Spec as of:` string differs from the timestamp in the spec's header ([../to-spec/SPEC-TEMPLATE.md](../to-spec/SPEC-TEMPLATE.md), "Spec timestamp")

Then:

- One kind due → run it
- Both due → run `cross-effects`, then `quality`; if `cross-effects` filed decision tickets the run stops there ([../pipeline-rules/FINDINGS.md](../pipeline-rules/FINDINGS.md), "Filing"), `quality` stays due, and the report says so
- None due → say so in one line and offer `lint`; this is no question to the PM

## Fresh reader

`cross-effects` and `quality` run in a fresh read-only sub-agent, not in the session that wrote the spec: the author's context hides what the spec leaves unsaid.

- Start one sub-agent per run through the Agent tool, a different model than the session where one is available. Pass it the feature id, the kind's method file and the file paths; no summary of the author's reasoning
- It reads only and writes nothing: it returns its findings, each naming the passage, entry or file it rests on
- This session writes the run record and files the decision tickets from what it returns (steps 3 to 5 below)
- No sub-agent tool in this session → run the method here and say in the report that no fresh reader was used
- `lint` is repo-wide and mechanical: it runs here
- This is not peer review: the profile's `peer-review` key concerns a human reader ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "Peer review"). The same fresh read-only sub-agent is available on request for any other result, in every profile; its findings go through this skill's filing

## Steps

1. Read the profile (`pipeline.yaml`); for `cross-effects` and `quality` also the feature's `map.md`. `lint` is repo-wide: it reads what [LINT.md](LINT.md) names, every feature included
2. Run the kind's method to its completion criterion (`cross-effects` and `quality`: in the fresh reader above)
3. Write the run record: [RUN-RECORD.md](RUN-RECORD.md)
4. File the findings: [../wayfinder/FILING.md](../wayfinder/FILING.md), origin `check`
5. Add each decision ticket's link to its finding in the run record
6. Verify what the run wrote: the record exists, every `Tickets:` number and every `Decision ticket:` link resolves to a file, the earlier records are unchanged. A failure stops the run and the report names it
7. Report: counts, one line per finding, the filed decision tickets by number and title, the files changed
8. End with the next step: [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step" (a `lint` run with no feature: no line, the report is the result)

## Record and tickets per case

"File nothing" in [../wayfinder/FILING.md](../wayfinder/FILING.md) means no decision ticket; it never means no record.

| Case | Run record | Decision tickets |
|---|---|---|
| Findings, feature not frozen | yes | one per finding, origin `check` |
| No findings | yes, the single line `No findings.`; the report says the spec is clean for this kind | none |
| `cross-effects` or `quality` on a frozen feature, FILING's frozen question not answered yes | yes, each finding marked `reported only (frozen)` | none |
| `lint` finding about one feature | yes, in that feature, its findings only | yes |
| `lint` finding listed as repo-wide or frozen in [LINT.md](LINT.md), "Where a finding goes" | no, the conversation only | none |

## Completion criterion

- Every finding names the passage, entry or file it rests on
- Every finding in a record links to a decision ticket or is marked `reported only`; a finding that has no record is in the report (table above)
- An earlier run record is unchanged
