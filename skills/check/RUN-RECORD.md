# Run record

`features/<band>/<ID>/material/check-<kind>-N.md`, `<kind>` one of `cross-effects`, `quality`, `lint`. `N` is the highest existing number of that kind plus one. The findings as reported; an earlier record is never changed.

```markdown
# Check quality 2 — F-12

Date: 2026-12-10
Spec as of: 2026-12-09 12:00
Tickets: 14

## Findings

### B-1 [Traceability] Refund rule has no decision

- Passage: "A refund is paid within 5 days"
- Finding: no active entry in `reasons.md` covers the 5 days
- Needed: a decision on the refund period
- Decision ticket: [14](../tickets/open/14-refund-period.md)
```

## Header

- `Spec as of:` the timestamp in the spec's header, copied exactly ([../to-spec/SPEC-TEMPLATE.md](../to-spec/SPEC-TEMPLATE.md), "Spec timestamp"); read by the next run and by `../ask-matt/scripts/status.py` to tell whether a check is due: change this line and the script together
- `Tickets:` the numbers of the decision tickets filed, for example `07, 08`; `none` when nothing was filed

## Finding, per kind

| Kind | Heading | Lines |
|---|---|---|
| `cross-effects` | `### 1 <title>` | What changes · Coupling · Confidence · Decision ticket |
| `quality` | `### B-1 [<category>] <title>` | Passage · Finding · Needed · Decision ticket |
| `lint` | `### 1 [<group>] <title>` | Where · Finding · Decision ticket |

- `Decision ticket:` a link, or `reported only` with the cause
- No findings → the Findings section holds the single line `No findings.`

## Lint

- A lint run writes one record in each feature it has findings for, holding that feature's findings only
- Repo-wide findings are reported in the conversation and recorded nowhere
