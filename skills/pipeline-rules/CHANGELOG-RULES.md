# Changelog rules

`features/<band>/<ID>/CHANGELOG.md`. Written only by `to-spec`, when it regenerates the spec after a resolved round.

## When an entry is written

Either is enough:

1. The round's kind has `changelog: always` in the profile
2. The feature's state, when the round was opened, is at or past `tracking-from`

Otherwise the spec is regenerated without an entry.

- A round whose outcomes changed nothing in the spec (the spec and the interaction spec count together), while one of the two holds, gets an entry with the single line `No change to the spec.`, so that every round that needed an entry has one

## Entry

```markdown
## 2026-12-10 — change-3 · state: review

Requested by: Dana (only when the round kind records a requester)

- Partial months are charged per full day, was per half month — [D-23](reasons.md), [decision ticket 07](tickets/closed/07-rounding-of-partial-months.md)
- Removed: export of draft invoices — [out-of-scope.md](out-of-scope.md#draft-invoices)
- Ruled out: yearly plans — [out-of-scope.md](out-of-scope.md#yearly-plans)
- Terms: "partial month" is now "partial period" — [GLOSSARY.md](../../GLOSSARY.md)

Reversible: yes · Reach: invoices of mid-month starters
For whoever builds: recalculate open invoices
```

- Heading: the day the entry is written, round id (`{kind}-{n}`), the round's state stamp
- Order: newest first; two entries written the same day → the round opened later goes on top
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

Required by the feature's state at the moment the entry is written, never by the round's state stamp.

| Line | Required when that state is |
|---|---|
| `Reversible`, `Reach` | at or past `finished` |
| `For whoever builds` | at or past `build-state`; the actions the change causes |

- One line each per entry, merged from the `Consequences:` of the round's decisions (`../domain-modeling/REASONS-FORMAT.md`)
- `Reversible: no` if any part is not
- `Reach`: the union
- Required and not on record, also for a round with no applied decision → `to-spec` asks the PM for exactly what is missing
