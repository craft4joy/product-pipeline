# Map format

`features/<band>/<ID>/map.md`, where `<band>` is `open/` before `released` and `closed/` at `released`. The index of a feature, never a store: it gists and links, it does not restate.

```markdown
# <ID> <feature title>

State: specification
Order: spec-first
Spec weight: full
Interaction spec: required · pages: invoice-list, invoice
Targets: product-part: B · customer: Acme
Ideas: [0012](../../../ideas/closed/0012-partial-months.md), [0031](../../../ideas/closed/0031-proration.md)
Depends on: F-7
Spec issue: <URL or id, only with a published spec>
Wiki page: <URL, only with a published wiki copy>
Catch-up: <round id · date, only after a catch-up>

## Destination

### Problem
<the problem, from the user's side>

### Proposed solution
<the solution, from the user's side; what reaching the end of this map looks like>

## Notes

<domain; skills every session should consult; standing preferences for this feature>

## Rounds

| Round | Kind | State stamp | Opened | Status |
|---|---|---|---|---|
| step-1 | step | specification | 2026-12-01 | resolved |
| change-1 | change | review | 2026-12-09 | open |

## Decisions so far

<!-- one line per resolved decision ticket: enough to judge relevance, then follow the link -->

- [07 Rounding of partial months](tickets/closed/07-rounding-of-partial-months.md): per full day (D-23, D-24)

## Not yet specified

<!-- in-scope fog: suspected questions not yet sharp enough to be a decision ticket -->

## Out of scope

See [out-of-scope.md](out-of-scope.md).

## Implementation tickets

<!-- written by to-tickets, for every tracker: one line per implementation ticket, number, title, link; with the local tracker the link is to its banded path, implementation-ticket/<band>/<NN>-<slug>.md -->
```

## Header lines

| Line | Rule |
|---|---|
| `State:` | one of the fixed states or a `downstream` state of the profile; writers and the rule they follow: [STATE.md](STATE.md) |
| `Frozen:` | date, added at the truth handover; from then on no round opens |
| `Order:` | `spec-first` (default) or `build-first`; `build-first` only with `write-code` on |
| `Spec weight:` | `full` (default, also when the line is absent) or `light`; only on the PM's word; what each holds and when `light` is allowed: [../to-spec/SPEC-RULES.md](../to-spec/SPEC-RULES.md), "Spec weight" |
| `Interaction spec:` | `required` or `none`; absent reads as `none`; `required · pages: <slug>, <slug>` for a feature with several pages or screens; asked when the map is charted; changed on the PM's word, by `wayfinder` or `grill-with-docs`; when it is required: [../to-spec/SPEC-RULES.md](../to-spec/SPEC-RULES.md), "Interaction spec" |
| `Targets:` | `type: value` pairs from the profile's target types; empty = general |
| `Ideas:` | the ideas this feature picks up |
| `Depends on:` | features whose decisions this one builds on; read by the context lookup |
| `Spec issue:`, `Wiki page:` | written by `publish` when it first creates the copy; absent without one |
| `Catch-up:` | the round that carries the feature's catch-up, and the date it was opened; written once, by [CATCH-UP.md](CATCH-UP.md) |

## Sections

- **Destination**: named first; it fixes the scope. Two parts, problem and proposed solution. Redrafted only on the PM's word, old → new shown
- **Notes**: loaded by every session on this feature
- **Rounds**: one row per round; a round is resolved when all its decision tickets are resolved or ruled out of scope; the row is added by whoever opens the round ([ROUNDS.md](ROUNDS.md)), also a filing skill ([FILING.md](FILING.md))
- **Decisions so far**: one line per resolved decision ticket, gist + link + decision ids. Open decision tickets are not listed; they are found by scanning `tickets/open/`
  - The line stays an index: no per-id status is annotated on it
  - A superseded id's status is traced by following the line's link to the old decision ticket's header ([TICKET-FORMAT.md](TICKET-FORMAT.md), "Header lines")
- **Not yet specified**: fog toward the destination. A patch graduates into decision tickets once its question can be stated precisely
- **Out of scope**: a pointer only; the list is `out-of-scope.md`
- **Implementation tickets**: written by `to-tickets`, for every tracker; one line per ticket: number, title, link — with the local tracker, the link to its banded path (`implementation-ticket/<band>/<NN>-<slug>.md`); never their content
