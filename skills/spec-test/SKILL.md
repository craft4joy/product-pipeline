---
name: spec-test
description: Test plan from the spec alone, and a verdict per case against the delivered build - what is built as specified, where the build deviates, what the spec leaves unclear. Use when the spec is finished and a test plan is due, or when the build is delivered and the PM wants to know whether it matches the spec.
argument-hint: '[plan | run] F-12'
---

# Spec test

Verifies that the build does what the **spec** says, not what the implementation tickets cut from it say.

Read `../pipeline-rules/SKILL.md` for the rules, the profile and the layout, and [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md) for the rules every skill follows (no feature id, sub-agents, unattended runs). A step that needs the PM's pick, run unattended, stops and reports.

## Reference

- Expected results come from the generated spec alone: `features/<band>/<ID>/<ID>-spec.md`, its interaction spec files when the feature has them (`../to-spec/INTERACTION-TEMPLATE.md`), with `GLOSSARY.md` for the terms
- Implementation tickets, merge requests and developer notes point to where the code is; they are never an expectation
- Spec silent or contradicting itself → the case is SPEC UNCLEAR; the gap is never filled from the build
- The code is read, never written

## Before any mode

Read the feature's `map.md`:

- A `Frozen:` line → the one frozen question, [../wayfinder/STATE.md](../wayfinder/STATE.md), "The frozen rule"
- No generated spec → say `to-spec` comes first; stop

## Branches

- `/spec-test plan F-12` → [Plan](#plan)
- `/spec-test run F-12` → [Run](#run)
- `/spec-test F-12` → Plan when `tests/test-plan.md` is missing or not current ([TEST-PLAN-FORMAT.md](TEST-PLAN-FORMAT.md), "Rules"), else Run
- Any other mode word → say the modes are `plan` and `run`; write nothing
- No feature id → [SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Which feature is meant"

## Plan

1. Read the spec in full, and every interaction spec file
2. Derive the cases; walk the spec top to bottom, each of these yields one or more:
   - Every behaviour rule, with every condition it names
   - Every acceptance scenario, as written
   - Every role the spec allows or denies something
   - Every default, boundary and combination the spec states
   - Every Out of scope entry → "verify not built"
   - From each interaction spec file: every way in under Navigation, every screen state, every row under Click-through, every item under Shown on interaction
   - Every entry under "Spec rules without a case" in the newest `tests/test-run-N.md`
   - Expected result undefined → the case is kept, marked unclear, with the precise question
3. Write `features/<band>/<ID>/tests/test-plan.md`: [TEST-PLAN-FORMAT.md](TEST-PLAN-FORMAT.md)
   - A full rewrite each time the spec changed
   - A case whose rule is unchanged keeps its id
4. **File the unclear cases**: [../wayfinder/FILING.md](../wayfinder/FILING.md), origin `test`
   - One decision ticket per unclear case; its Context links the case in the plan
   - Each case gains `Decision ticket:` with the ticket's link, new or already open
5. **Check**: read the plan back. Every item from step 2 maps to a case id; every case has `Covers:` and one `Expected:`; every unclear case has a `Decision ticket:` link to a file that exists; `Unclear in the spec` lists exactly the unclear cases. A failure: stop and report which case and what is missing; no report of success
6. Report: number of cases, what changed against the previous plan, the unclear cases with their decision tickets; then offer `run`
7. Last line, the next step: [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step"

## Run

Needs read access to the code of the delivered build: the `write-code.repo` checkout, at the branch or commit the PM names. None → say so and stop.

1. **Snapshot**: `tests/test-plan.md` (not current → run Plan first), the spec, and per code repo (`write-code.repo`) its branch and newest commit
2. **Due cases**: when implementation tickets are readable, a case id listed in the acceptance criteria of an implementation ticket (`../to-tickets/SKILL.md`, local template) is covered by that ticket; a case whose covering tickets are all unfinished (`Status:` not `done`) is `not due` and gets no verdict; otherwise every case is due
3. **Fan out**: one read-only sub-agent per spec area, in parallel, started through the Agent tool, each with the prompt of [RUN-BRIEF.md](RUN-BRIEF.md) (sub-agent rules: [SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md)); no sub-agent tool → judge the areas here, one after the other, and say so in the report
4. **Verdict** per due case, exactly one: [VERDICTS.md](VERDICTS.md); an area that came back with verdicts lacking evidence is dispatched again
5. **Write** `features/<band>/<ID>/tests/test-run-N.md`, next free `N`: [TEST-RUN-FORMAT.md](TEST-RUN-FORMAT.md)
6. **Check**: read the run file back. One row per due case, each with its evidence (NOT TESTABLE: what was checked); the summary counts equal the rows; every `not due` case is listed. A failure: stop and report which case and what is missing; no report of success
7. **Settle**, with the PM, by [../pipeline-rules/FINDINGS.md](../pipeline-rules/FINDINGS.md); the table adds only what is specific to a test run.

| Verdict | PM picks | Then |
|---|---|---|
| FAIL | the spec is right | fix certain → listed under "For whoever builds" in the run file; with `issue-tracker: local`, a dated line under `## Test deviations` in the implementation ticket file that covers the case (`../to-tickets/SKILL.md`, local template). Fix not certain → decision ticket |
| FAIL | the build is right | decision ticket: spec passage, built behaviour, evidence |
| SPEC UNCLEAR | — | decision ticket with the precise question |
| NOT TESTABLE | — | listed with what a manual test must confirm |

- Decision tickets: [../wayfinder/FILING.md](../wayfinder/FILING.md), origin `test`; Context links the case in the run file
- The picks are appended to the run file's Outcome section; the verdicts above it stay as written
- An implementation ticket in a tracker other than `local` is never written; the list is handed to the PM
- A feature in catch-up: "the spec is right" stays out of it (`../wayfinder/CATCH-UP.md`)
- A FAIL on a rule ranked should or could gives the PM a third pick: leave it out, by a decision ticket that rules it out of scope ([../to-spec/SPEC-RULES.md](../to-spec/SPEC-RULES.md), "Requirement ranking"); a must has no such pick
- After whoever builds has worked the fix list, a new run is the retry: [../pipeline-rules/FINDINGS.md](../pipeline-rules/FINDINGS.md), "The retry"
- Last line, the next step: [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step"

Done when: every due case has one verdict with its evidence; every FAIL is on the fix list, links to a decision ticket, or is listed `undecided`; every SPEC UNCLEAR links to a decision ticket.
