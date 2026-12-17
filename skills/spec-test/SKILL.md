---
name: spec-test
description: Test plan from the spec alone, and a verdict per case against the delivered build or against one change - what is built as specified, where the build deviates, what the spec leaves unclear.
argument-hint: '[F-12] [plan | run | change <ref>]'
disable-model-invocation: true
---

# Spec test

Verifies that the build does what the **spec** says, not what the implementation tickets cut from it say.

Read `../pipeline-rules/SKILL.md` for the rules, the profile and the layout.

## Reference

- Expected results come from the generated spec alone: `features/<band>/<ID>/<ID>-spec.md`, its interaction spec files when the feature has them (`../to-spec/INTERACTION-TEMPLATE.md`), with `GLOSSARY.md` for the terms
- Implementation tickets, merge requests and developer notes point to where the code is; they are never an expectation
- Spec silent or contradicting itself → the case is SPEC UNCLEAR; the gap is never filled from the build
- The code is read, never written

## Before any mode

Read the feature's `map.md`:

- A `Frozen:` line → say: the spec is history since that date, the code is the source of truth (`../pipeline-rules/LIFECYCLE.md`); stop
- No generated spec → say `to-spec` comes first; stop

## Branches

- `/spec-test plan F-12` → [Plan](#plan)
- `/spec-test run F-12` → [Run](#run)
- `/spec-test change <ref> F-12` → [Change](#change)
- `/spec-test F-12` → Plan when `tests/test-plan.md` is missing or older than the spec (its `Spec as of:` differs from the spec's header, [TEST-PLAN-FORMAT.md](TEST-PLAN-FORMAT.md)), else Run
- No feature id → ask for it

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
4. **File the unclear cases**: [../wayfinder/FILING.md](../wayfinder/FILING.md), origin `test`, into a `check` round
   - One `grilling` decision ticket per unclear case; its Context links the case in the plan
   - Each case gains `Decision ticket:` with the ticket's link, new or already open
5. Report: number of cases, what changed against the previous plan, the unclear cases with their decision tickets; then offer `run`

Done when: every item from step 2 maps to a case id; every case names the rule or decision id it covers; every unclear case links its decision ticket; no expectation rests on anything but the spec.

## Run

Needs read access to the code of the delivered build. None → say so and stop.

1. **Snapshot**: `tests/test-plan.md` (older than the spec → run Plan first), the spec, and per code location its branch and newest commit
2. **Due cases**: when implementation tickets are readable, a case whose implementation tickets are all unfinished is `not due` and gets no verdict; otherwise every case is due
3. **Fan out**: one read-only sub-agent per spec area, in parallel, each with a fresh context window: [RUN-BRIEF.md](RUN-BRIEF.md)
4. **Verdict** per due case, exactly one: [VERDICTS.md](VERDICTS.md); an area that came back with verdicts lacking evidence is dispatched again
5. **Write** `features/<band>/<ID>/tests/test-run-N.md`, next free `N`: [TEST-RUN-FORMAT.md](TEST-RUN-FORMAT.md)
6. **Settle**, with the PM, by [../pipeline-rules/FINDINGS.md](../pipeline-rules/FINDINGS.md): a finding is fixed only when the spec is right and the fix is certain, anything else is a decision ticket in a round.

| Verdict | PM picks | Then |
|---|---|---|
| FAIL | the spec is right | fix certain → listed under "For whoever builds" in the run file; with `issue-tracker: local`, a dated line under `## Test deviations` in the implementation ticket file that covers the case (`../to-tickets/SKILL.md`, local template). Fix not certain → decision ticket |
| FAIL | the build is right | decision ticket in a `change` round: spec passage, built behaviour, evidence |
| SPEC UNCLEAR | — | decision ticket with the precise question |
| NOT TESTABLE | — | listed with what a manual test must confirm |

- Decision tickets: [../wayfinder/FILING.md](../wayfinder/FILING.md), origin `test`; Context links the case in the run file
- The picks are appended to the run file's Outcome section; the verdicts above it stay as written
- An implementation ticket in a tracker other than `local` is never written; the list is handed to the PM
- A feature in catch-up: the decision tickets land in its round, as FILING.md step 2 says; "the spec is right" stays out of it (`../wayfinder/CATCH-UP.md`)
- A FAIL on a rule ranked should or could gives the PM a third pick: leave it out, by a decision ticket that rules it out of scope ([../to-spec/SPEC-RULES.md](../to-spec/SPEC-RULES.md), "Requirement ranking"); a must has no such pick
- The retry is the whole plan: after a pass that fixed every finding, the next run is a new `test-run-N` over every case, never only the failed ones; anything still failing is reported and never fixed again ([../pipeline-rules/FINDINGS.md](../pipeline-rules/FINDINGS.md), "The retry")

Done when: every due case has one verdict with its evidence; every FAIL is on the fix list or links to a decision ticket; every SPEC UNCLEAR links to a decision ticket.

## Change

The same verdicts for one change, built by the pipeline or by anyone else.

1. **Pin the change**: a fixed point (`git diff --merge-base <ref>`), a branch, or a merge or pull request (read through `docs/agents/issue-tracker.md`). Confirm it resolves and is not empty; no access to it → say so and stop
2. **Touched rules**: map what the change does to the spec's behaviour rules and the plan's cases; no plan → run Plan first
3. **Verdict** per touched case: [VERDICTS.md](VERDICTS.md); behaviour the change adds that no rule covers → SPEC UNCLEAR, named
4. **Write** `tests/test-run-N.md` with `Scope: change <ref>`; cases the change does not touch are left out
5. **Settle** as in Run, step 6

Done when: every behaviour the change adds or alters is mapped to a case or named as uncovered; every touched case has one verdict with its evidence.
