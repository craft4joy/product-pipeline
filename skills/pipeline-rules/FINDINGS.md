# Findings

One policy for what a step does with what it finds. `auto-build`, `check`, `code-review`, `implement`, `implement-spec` and `spec-test run` link here; none restates it.

A **finding** is one thing a step reports as not right against the spec: a spec deviation, a failed case, an unclear case, a check's objection.

```mermaid
flowchart TD
    F["a finding"] --> S{"spec right?"}
    S -->|"no, or not sure"| R["decision ticket filed; the run stops"]
    S -->|yes| C{"fix certain?"}
    C -->|"no, or not sure"| R
    C -->|yes| X["fixed in the run, on the fix list"]
    X --> T["the same test once more, in full, only if nothing was filed"]
    T -->|clean| N["the run goes on"]
    T -->|"anything found"| P["reported, never fixed again; a filed decision ticket stops the run"]
```

## Settle one finding

Two questions, in this order:

1. **Is the spec right?** The spec says it and the records agree. No, or not sure → the spec has to change.
2. **Is the fix certain?** One obvious change, nothing left to choose. No, or not sure → nothing to fix yet.

Both yes → fix it in the run, and put it on the fix list. Anything else → a decision ticket.

- Doubt counts as no: a finding is fixed only when nothing is left to decide.
- The spec is unclear → the decision ticket holds the precise question.
- A skill that cannot write code puts the fix on its fix list for whoever builds; the run's fix pass takes it from there.
- Who settles: the skill that finds settles, standalone or called by another skill. `code-review` settles its Spec findings in its own step, also when `implement` or `implement-spec` called it; the caller only applies the fix list and runs the retry

## Filing

- One decision ticket per finding, through [../wayfinder/FILING.md](../wayfinder/FILING.md): `Origin:` from its table.
- FILING's merge and link rules hold: several findings that are one question → one decision ticket, every finding links to it; an open decision ticket asking the same → linked, no second one.
- A `Frozen:` feature: the one frozen question, [../wayfinder/STATE.md](../wayfinder/STATE.md), "The frozen rule"; without a yes the finding is reported and files nothing.
- The run stops once decision tickets are filed, and stays stopped until the decision tickets it filed are resolved or ruled out of scope: no later step, no second attempt, no fix.
- The run files, it never answers: a decision ticket it files stays open for the PM.

## The retry

- The retry runs only if the pass fixed something and filed nothing: then the same test runs once more, in full
- In full, per test:
  - `check`: the same check kind again, over the whole spec
  - `code-review`: both axes over the whole diff
  - `spec-test`: a new `test-run-N` over the whole plan
- Never only the failed cases: the second run covers everything, so a regression a fix introduced shows too.
- Anything the second run finds → reported to the PM, never fixed again; a question it raises is filed as a decision ticket, and the run stops.
- One retry, never two; a pass that filed a decision ticket has none

## Done when

Every finding is fixed or in a decision ticket; a pass that fixed something and filed nothing was followed by its one full retry; a stop names the filed decision tickets by number and title.
