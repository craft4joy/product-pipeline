# Quality checklist

The checklist for the generated spec, `features/<band>/<ID>/<ID>-spec.md`, and for the feature's interaction spec files when it has them (`<band>`: [../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md)). It holds the checks and their grades; the rules a spec follows are owned by `../to-spec/` and are linked, not repeated.

## Method

- Read the spec end to end before writing a finding
- Section names are those of `../to-spec/SPEC-TEMPLATE.md` and `../to-spec/INTERACTION-TEMPLATE.md`
- Besides the spec, read only what a category names: the map's header lines, `reasons.md`, resolved decision tickets' Answers (category C's marker lookup), `GLOSSARY.md`, `rules/`, `out-of-scope.md`, the tech-documentation, earlier `material/check-quality-*.md`
- Work through every category; grade each gap found
- Every finding quotes the passage that triggered it
- A claim about how the product behaves today is looked up (tech-documentation, code when available); not verified → say so in the finding
- A complete spec gets a clean report: a finding maps to a real gap, never to a checklist row for its own sake

## Grades

| Grade | Meaning | Id |
|---|---|---|
| BLOCKER | whoever builds or tests from this spec would have to guess | `B-1`, `B-2`, … |
| WARNING | likely to cause a question or a wrong reading | `W-1`, … |
| INFO | worth a look, no harm if left | `I-1`, … |

Ids count per grade within one run.

## A — Problem and solution

| Check | Grade |
|---|---|
| The spec says what does not work or does not exist today | WARNING |
| The spec says what the user can do afterwards | BLOCKER |
| "improve", "better", "handle properly" and the like come with an observable definition of done | BLOCKER |

## B — Behaviour rules

| Check | Grade |
|---|---|
| At least one behaviour rule exists | BLOCKER |
| Each rule names something observable in the running product, not "works correctly" | BLOCKER |
| A normal path and at least one error or edge case are described | WARNING |
| "Same as X" says what X does | WARNING |
| Defaults, limits and boundaries a rule depends on carry concrete values | WARNING |
| No storage, file or architecture detail stands in for behaviour | WARNING |
| When the feature changes who can see or do something, every affected role is stated | BLOCKER |

## C — Traceability

Read `reasons.md`, and the no-reason markers in the resolved Answers (marker per [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Facts"). Applies to Behaviour rules only; an Assumption carries a source, not an id.

| Check | Grade |
|---|---|
| Every behaviour rule traces to an active decision id | BLOCKER |
| No rule rests on a superseded decision | BLOCKER |
| Every active decision of the feature shows up in the spec or the interaction spec | WARNING |
| A rule whose decision carries a no-reason marker: no finding under any row here | — |
| A rule whose decision has neither a `reasons.md` entry nor a marker: no finding under the first row; the reason was not recovered | INFO, once |

## D — Terms

Read `GLOSSARY.md`.

| Check | Grade |
|---|---|
| Every domain term is in the glossary or defined in the spec | WARNING |
| No term the glossary lists under `_Avoid_` | WARNING |
| One name per thing throughout the spec | WARNING |

## E — Scope

Read `out-of-scope.md`.

| Check | Grade |
|---|---|
| The line between in scope and out of scope is clear | WARNING |
| Every `out-of-scope.md` entry appears in the spec's Out of scope section | WARNING |
| Related work a reader would expect is named as excluded | INFO |
| A dependency is named by feature id, not "the other feature" | WARNING |

## F — Acceptance scenarios

| Check | Grade |
|---|---|
| Every behaviour rule is covered by at least one acceptance scenario | BLOCKER |
| Each scenario has a starting situation, an action and one observable result | BLOCKER |
| A rule with numbers or boundaries has a scenario with worked values | WARNING |
| No scenario carries a number that no behaviour rule states | WARNING |
| New or changed screens have a prototype listed under Prototypes | WARNING |

## G — Product rules

Read `rules/README.md` and the rule files whose topic the spec covers; from `reasons.md` the `Deviates:` lines.

| Check | Grade |
|---|---|
| The spec agrees with every rule on a topic it covers; a recorded `Deviates:` is no finding | WARNING |
| With a tech-documentation in use: every claim about today's behaviour agrees with it | WARNING |

## H — Known gaps and assumptions

| Check | Grade |
|---|---|
| Each Known gaps item states what is accepted | INFO |
| No Assumption states how the product should behave; that is a decision | WARNING |
| An Assumption whose source is `stated by …` | no finding: a PM-stated fact stands as stated, with no further verification added |

## I — Interaction spec

Read the map's `Interaction spec:` and `Spec weight:` lines, the interaction spec files, `GLOSSARY.md`. With `Interaction spec: none`, or a light spec, only the last row applies.

| Check | Grade |
|---|---|
| The map requires an interaction spec: every file it calls for exists and carries the spec's timestamp string | BLOCKER |
| Every line traces to an active decision id | BLOCKER |
| Every screen state (empty, loading, error, no permission) is covered or stated as not applicable, per screen | WARNING |
| Labels and quoted texts agree with the glossary and are the same in both files | WARNING |
| The behaviour spec and the interaction spec do not contradict each other | BLOCKER |
| No limit, condition, permission or calculation is stated here that the behaviour spec does not hold | WARNING |
| Every way in under Navigation leads to a screen the file describes | WARNING |
| The spec describes screens or elements a user acts on, and the map does not require an interaction spec | WARNING |

## J — Spec rules

Read `../to-spec/SPEC-RULES.md` (the one owner of the rules: records, formatting, ranking, functional boundary, dependencies, language, spec weight), and `rules/spec.md` when the repo has it; the map's `Spec weight:` line.

| Check | Grade |
|---|---|
| The spec follows every rule of `SPEC-RULES.md` and every team rule in `rules/spec.md`; a recorded `Deviates:` is no finding | WARNING |
| A must rule depends on a rule ranked should or could, or a light spec on a feature that is not built first or touches an always-full case (`SPEC-RULES.md`, "Requirement ranking", "Spec weight") | BLOCKER |
| Every rule is a must, in a feature with more than a handful of rules: has the PM ranked at all? | INFO |

## After the run

- Each finding, INFO included, files a decision ticket ([../wayfinder/FILING.md](../wayfinder/FILING.md); INFO findings that ask one question share one decision ticket). Deciding it, or accepting it as a known gap, is grilling's job and is recorded there, never here
- A Known gaps item is no finding in a later run, unless the spec around it changed
- A PM-stated Assumption is never a finding for want of verification
- A marked rule's reason (no-reason marker) is consulted first; a marked id is never filed or re-filed
- A rule whose reason was not recovered (no entry, no marker) is named once as INFO, then only when the rule changed

## Completion criterion

Every category was applied to every section it bears on; every finding has a grade, an id, a quoted passage and what would resolve it.
