# Reasons format

`features/<ID>/reasons.md`. Every decision of the feature in one list, each with its reason. What was decided, in detail, is in the decision ticket's Answer; here only title, reason and status.

```markdown
# Reasons — F-12

Entries are never rewritten; only the status changes when superseded, and a `Rule:` line may be appended.

## D-23 Partial months are charged per full day — active · core
source: tickets/07-rounding-of-partial-months.md · 2026-12-10 · targets: product-part: B · topics: billing
- Reason: customers compare the invoice with the calendar

## D-24 Downgrade uses the same rounding — active
source: tickets/07-rounding-of-partial-months.md · 2026-12-10 · supersedes D-11 · topics: billing
- Reason: one rule for every partial period
- Rule: rules/billing.md#one-rounding-rule

## D-11 Downgrade is prorated per half month — superseded by D-24
source: tickets/03-downgrade.md · 2026-12-02 · topics: billing
- Reason: matched the old invoice layout
```

## Entry

- Heading: `## D-{n} {title} — {active | superseded by D-x}[ · core]`
- The title states the decision in one line, so the file reads as a list of what holds
- Ids count up per feature, never reused; an id that stands in an Answer without an entry here (reason not found) counts as used
- Meta line: `source: {decision ticket} · {date} · [supersedes D-x ·] [targets: … ·] topics: …`
  - `targets:` only when the decision is narrower than the feature's own targets
  - `topics:` required, 1..n; reuse a topic already used in `rules/` or in another feature before inventing one; the topic `interaction` marks a decision whose Answer describes navigation, an element or a screen state, and `to-spec` renders it in the interaction spec (`../to-spec/INTERACTION-TEMPLATE.md`)
- `Reason:` 1..n, required
  - None given → ask for it before moving on
  - "that is how it works today" is not a reason → ask for the original one
  - Still none → no entry; the answer stays in the decision ticket only
- `Rule:` optional — the product rule written from this reason, changed by this decision, or followed by it
- `Deviates:` optional — `rules/<file>.md#<section> — Reason: …` when the decision is a deliberate exception
- `Consequences:` optional — downstream effects that are not obvious; also the home of what a changelog entry needs: `Reversible: yes/no`, `Reach: …`, `For whoever builds: …`; when each is required: `../pipeline-rules/CHANGELOG-RULES.md`

Not here: rejected options, and facts. They are in the decision ticket's Answer.

## Linking to an entry

- `[D-23](reasons.md)`: the file, never an anchor
- The heading holds the status, so an anchor breaks when the entry is superseded
- Holds for every file that links here: changelog, review file, `out-of-scope.md`, another feature's records

## Core

Mark `· core` when all three hold:

1. Hard to reverse: changing it later has a real cost
2. Surprising without context: a later reader would expect the opposite
3. A real trade-off: there were alternatives and one was chosen for a stated reason

Core entries are what other features read first (see [CONTEXT-LOOKUP.md](CONTEXT-LOOKUP.md)).

## Known gaps

An entry with the decision "left as it is", its reason, and the topic `known-gap`. `to-spec` renders these under Known gaps. Two cases:

- A finding of a check that the PM accepts as it is
- A finding of a check ruled out of scope whose effect remains after release, and the PM confirms it is a known gap: this entry besides the `out-of-scope.md` entry; the decision ticket keeps `Status: out-of-scope` and gets the Answer heading for the id

## Superseding

- New decision reverses an old one: new entry with `supersedes D-x`; the old heading becomes `— superseded by D-y`; nothing else in the old entry changes
- The old decision ticket's Answer stays as written
- The old entry had `Rule:` → ask: keep, change or retire the rule
- The old entry had `Deviates:` → ask whether the exception is still needed
