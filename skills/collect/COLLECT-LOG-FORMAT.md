# Collect log format

`features/<band>/<ID>/material/collect-log.md`. Written only by `collect`. Append-only, newest section last. Holds the harvest point and what each source item became.

```markdown
# Collect log — F-12

## 2026-12-10

Harvested: 2026-12-10
Since: 2026-12-01
Tickets: 17, 18
Read: 6 implementation tickets, 3 merge requests, 4 comments

| Source | Item | Class | Decision ticket |
|---|---|---|---|
| issue 41, comment by Sam, 2026-12-08 | Downgrade on the last day charges nothing | contradicts | [17](../tickets/open/17-downgrade-on-last-day.md) |
| merge request 12, description | Invoice shows the number of days charged | new detail | [18](../tickets/open/18-days-on-invoice.md) |
| issue 39, description | Rounding per full day | matches | — |
| issue 40, comment by Sam, 2026-12-05 | Faster invoice job | tech only | — |
```

- `Harvested:` the date of the run; the newest one is the next run's harvest point
- `Since:` the harvest point this run used, or `all`
- `Tickets:` the numbers of the decision tickets filed, for example `17, 18`; `none` when no item needed one
- `Source`: enough to find the item again: issue or merge request id, part (description, comment with author and date); with the local issue tracker the file and the line's date
- `Item`: one behaviour, one line
- A source item already in an earlier section is not listed again, unless it changed after that section's `Harvested:` date (the rule is in `SKILL.md`, step 1); then it is listed again with `(changed)` after its Source
