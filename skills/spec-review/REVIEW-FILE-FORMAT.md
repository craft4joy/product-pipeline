# Review file format

`features/<band>/<ID>/material/review-<reviewer>.md`. One per reviewer, written only by that reviewer's `spec-review` session. Append-only. Holds open remarks only.

```markdown
# Review — F-12 — dana

## 2026-12-10

### dana-03 change on: "charged per full day"

> "Partial months are charged per full day."
> Billing rules › Partial months

- Ask: charge the first partial month in full when it starts before the 5th
- Record: [D-23](../reasons.md)
- Reviewer's reason: support gets questions about invoices of two or three days
- Decision ticket: [15](../tickets/open/15-first-partial-month.md)

### dana-04 unanswered on: "refund within 5 days"

> "A refund is paid within 5 days."
> Billing rules › Refunds

- Ask: working days or calendar days?
- Record: none
- Decision ticket: [16](../tickets/open/16-refund-days.md)
```

## Remark

- Heading: `### <reviewer>-<nn> <kind> on: "<short anchor>"`
- `<nn>`: one counter per file, never reused
- `<kind>`: `unanswered`, `objection`, `change`, `rule-conflict`, `re-raise`
- Quote block: the exact passage, then the heading path; the quote is the anchor
- `Ask:` one product ask per remark; a comment with several asks becomes several remarks
- `Record:` what the lookup found, as a link (decision id, rule section, `out-of-scope.md` entry, Known gaps item) or `none`; never the reason restated; a decision id links to `reasons.md` without an anchor; a decision with no entry (no-reason marker) links its decision ticket instead, e.g. `[D-24](../tickets/closed/07-….md)` (`../domain-modeling/REASONS-FORMAT.md`, "Linking to an entry")
- `Reviewer's reason:` required for `objection`, `change` and `re-raise`
- `Re:` the earlier remark's id, only on a follow-up after `status`
- `Decision ticket:` the link, written with the remark: the ticket is filed first, then the remark is appended
- File header: `# Review — <ID> — <reviewer>`; one `## <date>` heading (`YYYY-MM-DD`) per day with remarks, new day, new heading
- First remark of a file: `<nn>` is `01`

A remark is never edited after it was written, and it is written once, already with its `Decision ticket:` line; what became of it is read from its decision ticket.
