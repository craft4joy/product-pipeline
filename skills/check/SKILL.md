---
name: check
description: Check a feature's spec or the whole knowledge base and file the findings as decision tickets. Three kinds - cross-effects (hidden effects on other features, rules and the baseline, reversed decisions), quality (gate over the generated spec), lint (contradictions, orphans, overtaken claims, retired and ambiguous terms across the repo). Use after to-spec regenerated a spec, before a feature moves on, or when the user asks whether the records still agree.
argument-hint: '[F-12] [cross-effects | quality | lint]'
---

# Check

Autonomous: no interview. Finds, records, files. Resolving a finding is `grill-with-docs`' job.

Read `../pipeline-rules/SKILL.md` for the rules, the profile and the layout.

## Kinds

| Argument | Looks at | Method |
|---|---|---|
| `cross-effects` | one feature's spec against other features, product rules, baseline | [CROSS-EFFECTS.md](CROSS-EFFECTS.md) |
| `quality` | one feature's generated spec, and its interaction spec, against a checklist | [QUALITY-CHECKLIST.md](QUALITY-CHECKLIST.md) |
| `lint` | every feature, `rules/`, `GLOSSARY.md`, `ideas/open/`, `ideas/closed/`, baseline | [LINT.md](LINT.md) |

- `cross-effects` and `quality` need a feature id and a generated spec; no spec → say `to-spec` comes first and stop
- `lint` takes no feature id; one given is ignored

## No kind given

Derive what is due from the run records in `material/`:

- `cross-effects` is due: no `check-cross-effects-N.md`, or the spec changed since the newest one
- `quality` is due: no `check-quality-N.md`, or the spec changed since the newest one
- `lint` is never due on its own; offer it
- "Spec changed since": the record's `Spec as of:` string differs from the timestamp in the spec's header ([../to-spec/SPEC-TEMPLATE.md](../to-spec/SPEC-TEMPLATE.md), "Spec timestamp")

Then:

- One kind due → run it
- Both due → run `cross-effects`, then `quality`
- None due, or no feature id → ask which kind

## Steps

1. Read the profile; for `cross-effects` and `quality` also the feature's `map.md`. `lint` is repo-wide: it reads what [LINT.md](LINT.md) names, every feature included
2. Run the kind's method to its completion criterion
3. Write the run record: [RUN-RECORD.md](RUN-RECORD.md)
4. File the findings: [../wayfinder/FILING.md](../wayfinder/FILING.md), origin `check`
5. Add each decision ticket's link to its finding in the run record
6. Report: counts, one line per finding, the filed decision tickets by number and title, the files changed

A run without findings still writes its record, says the spec is clean for this kind, and files no decision ticket.

## Completion criterion

- Every finding names the passage, entry or file it rests on
- Every finding in the record links to a decision ticket, or is marked `reported only` (repo-wide lint finding, frozen feature)
- An earlier run record is unchanged
