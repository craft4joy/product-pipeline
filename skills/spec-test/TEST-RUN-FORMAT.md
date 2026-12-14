# Test run format

`features/<band>/<ID>/tests/test-run-N.md`. Written only by `spec-test run` and `spec-test change`. `N` is the highest existing number plus one; an earlier run is never changed.

```markdown
# Test run 3 — F-12

Date: 2026-12-10
Scope: full
State: <the feature's state at the run>
Spec as of: 2026-12-09 12:00
Code: billing @ main a1b2c3d (2026-12-10)

## Summary

| Area | PASS | FAIL | SPEC UNCLEAR | NOT TESTABLE | not due |
|---|---|---|---|---|---|
| 1 Partial months | 3 | 1 | 1 | 0 | 0 |

## Verdicts

| Case | Verdict | Evidence | Note |
|---|---|---|---|
| T1.1 | PASS | `billing/proration.py:41` | |
| T1.3 | FAIL (differs) | `billing/proration.py:58` | spec says 15 days, build charges 16 |
| T1.4 | SPEC UNCLEAR | `billing/proration.py:44` | is the start day itself charged? |

## Spec rules without a case

- <rule found in the spec that no case covers>

## Outcome

- T1.3: the spec is right → for whoever builds
- T1.4: decision ticket [19](../tickets/open/19-start-day-charged.md)

## For whoever builds

- T1.3: charge 15 days for a start on day 16 of 30 (`billing/proration.py:58`)
```

## Rules

- `Scope:` `full`, or `change <ref>` for a run of the `change` mode
- `Spec as of:` the timestamp in the spec's header, copied exactly ([../to-spec/SPEC-TEMPLATE.md](../to-spec/SPEC-TEMPLATE.md), "Spec timestamp"); the plan the run used carries the same string
- `Code:` per code location its branch, commit and commit date
- Verdicts and evidence: [VERDICTS.md](VERDICTS.md)
- One row per due case; `not due` cases are counted in the summary and listed by id below the table
- **Outcome** and **For whoever builds** are appended while settling with the PM; a FAIL without a pick is listed as `undecided`
- "Spec rules without a case" feeds the next `plan`
