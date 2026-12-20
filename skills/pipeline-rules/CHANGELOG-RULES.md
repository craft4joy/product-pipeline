# Changelog rules

`features/<band>/<ID>/CHANGELOG.md`. Written only by `to-spec`, when it regenerates the spec.

## When an entry is written

One entry per `to-spec` run, never one per decision ticket.

A decision ticket is due when either holds (this is the one definition of "due"; every other file links here):

1. Its `State:` is at or past `tracking-from` (state order: [LIFECYCLE.md](LIFECYCLE.md), "States"): the state it was **filed in**, not the state of the feature when it is resolved
2. It has a `Requested by:` line

A **candidate** is a due decision ticket with `Status: resolved` or `out-of-scope` whose `Resolved:` stamp is later than the `Generated` stamp of the previous spec. The entry lists every candidate: that is all "covered" means in this file.

- A decision ticket that is not due is never a candidate again
- The previous spec is the one on disk before this run overwrites it; no previous spec → every due resolved or out-of-scope decision ticket is a candidate
- An `out-of-scope` candidate enters through its `out-of-scope.md` entry
- A new `out-of-scope.md` item counts as a change of the spec, because the spec renders it
- A candidate with a `Requested by:` line is always shown in the entry
  - It changed the spec (the spec and the interaction spec count together): its item line is the change
  - It changed nothing: its line is `No change to the spec: <decision ticket name> — requested by <name>, <date>`
- No candidate has a requester and the spec did not change → no entry is written

## Entry

```markdown
## 2026-12-17 14:30 — requested by Dana, Lee

- Partial months are charged per full day, was per half month — requested by Dana, 2026-12-08 — [D-23](reasons.md), [decision ticket 07](tickets/closed/07-rounding-of-partial-months.md)
- No change to the spec: Export of draft invoices — requested by Lee, 2026-12-09
- Removed: export of draft invoices — [out-of-scope.md](out-of-scope.md#draft-invoices)
- Ruled out: yearly plans — [out-of-scope.md](out-of-scope.md#yearly-plans)
- Terms: "partial month" is now "partial period" — [GLOSSARY.md](../../../GLOSSARY.md)

Reversible: yes · Reach: invoices of mid-month starters
For whoever builds: recalculate open invoices
```

- Heading: the run's `Generated` stamp, the same string as in the spec header (`## 2026-12-17 14:30`)
- Requesters: when any candidate has a `Requested by:` line, the heading adds ` — requested by <names>`, every distinct requester once, comma-separated; none → the stamp alone
- A decision with no entry (no-reason marker) gets its line all the same, linking only the decision ticket: `- <new>, was <old> — [decision ticket 07](tickets/closed/07-….md)`
- An item line from a decision ticket with a `Requested by:` line ends with `— requested by <name>, <date>` before its links
- Order: newest first
- An entry is never rewritten; a correction is a new entry
- A link to a reason entry carries no anchor: `../domain-modeling/REASONS-FORMAT.md`, "Linking to an entry"

## Lines

One line per item, of one of four kinds:

| Line | For |
|---|---|
| no prefix | a changed behaviour: new, then old, then links to the reason entry and the decision ticket |
| `Removed:` | something that was in the spec and no longer is |
| `Ruled out:` | something excluded that was never in the spec |
| `Terms:` | a glossary change that altered the spec's wording |

## Reversible, Reach, For whoever builds

Required by the feature's state at the moment the entry is written, never by a decision ticket's `State:`.

| Line | Required when that state is |
|---|---|
| `Reversible`, `Reach` | at or past `finished` |
| `For whoever builds` | at or past `build-state` and `write-code` is `off` (a builder outside the pipeline reads it); the actions the change causes. With `write-code` on the builders read the spec and tickets: the line is written only when the decisions' `Consequences:` hold one |

- One line each per entry, merged from the `Consequences:` of the candidates' decisions: the entry's, or the no-reason marker's for a decision with no entry (`../domain-modeling/REASONS-FORMAT.md`)
- `Reversible: no` if any part is not
- `Reach`: the union
- Required and not on record, also for a run with no applied decision → `to-spec` asks the PM for exactly what is missing
