# Test plan format

`features/<band>/<ID>/tests/test-plan.md`. Written only by `spec-test plan`. Derived from the spec alone.

```markdown
# Test plan — F-12 Partial months

Spec as of: 2026-12-09 12:00
Changed against the previous plan: T2.3 new (D-24); T4.1 removed (draft invoices out of scope)

## 0 Setup

- Accounts: one on the monthly plan starting on day 1, one starting on day 16
- Roles: owner, bookkeeper

## 1 Partial months (Billing rules › Partial months)

### T1.1 Start mid-month is charged per day

- Covers: D-23
- Steps:
  1. Start a subscription on day 16 of a 30-day month
  2. Open the first invoice
- Expected: 15 days charged

### T1.2 Start on day 1 is charged in full

- Covers: D-23, scenario "Full month"
- Steps: start a subscription on day 1; open the first invoice
- Expected: one full month charged

### T1.3 Start day itself

- Covers: D-23
- Steps: start a subscription on day 16; open the first invoice
- Expected: unclear
- Decision ticket: [07 Start-day charge](../tickets/open/07-start-day-charge.md)

## 2 Out of scope — verify not built

### T2.1 Draft invoices keep the old rounding

- Covers: out-of-scope "Draft invoices"
- Steps: create a draft invoice for a mid-month start
- Expected: unchanged behaviour

## Unclear in the spec

- T1.3: is the start day itself charged?
```

## Rules

- One numbered section per spec area, named with the spec heading it derives from; `0 Setup` first
- Cases from an interaction spec file: one numbered section per file, after the spec areas and before the out-of-scope section, named with the file and its heading
- Case id `T<section>.<n>`; stable across rewrites while its rule is unchanged; an id is never reused for another rule
- `Covers:` the decision id, acceptance scenario, `out-of-scope.md` entry, or interaction spec line (heading › element or state, with its decision id); every case has one
- `Steps:` what a person does in the running product, one action per step
- `Expected:` one result, concrete: numbers, labels, roles; a worked example where the spec gives a formula
- A case with several conditions lists them as sub-bullets, one per line
- Roles: one case per role and action the spec allows or denies
- An unclear case stays in its section with `Expected: unclear` and is listed under "Unclear in the spec" with the precise question
- The "Unclear in the spec" section is always written; with no unclear case it holds the single line `None`
- A filed unclear case carries `Decision ticket: <link>` under the case
- `Spec as of:` the spec's timestamp, copied as [../to-spec/SPEC-TEMPLATE.md](../to-spec/SPEC-TEMPLATE.md), "Spec timestamp", says; the plan is current when its string equals the spec's; a plan that is not current is rewritten before a run
